import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SERVICE_CATEGORIES, type ServiceItem } from '../data/servicesData';
import { REFERRAL_SOURCE_OPTIONS } from '../data/locations';
import { saveProjectEnquiry } from '../lib/storage';
import { getDefaultConfigBundle, subscribeDynamicConfig } from '../lib/dynamicConfig';
import {
  generateEnquiryWhatsAppMessage,
  buildWhatsAppUrl,
  EWD_WHATSAPP_NUMBER,
  EWD_DISPLAY_PHONE,
} from '../lib/whatsapp';
import {
  dispatchSubmissionNotifications,
  type NotificationDispatchResult,
} from '../lib/notifications';
import { isValidEmail, isValidName } from '../lib/validation';
import { getCurrentAttribution, trackEvent } from '../lib/analytics';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  AlertCircle,
  Send,
  Copy,
  MessageCircle,
  Mail,
  ShieldCheck,
  Sparkles,
  Check,
  ChevronRight,
} from 'lucide-react';

const normalizeCategoryParam = (rawCat: string | null): string => {
  if (!rawCat) return '';
  const trimmed = rawCat.trim();
  const lower = trimmed.toLowerCase();

  const exactMatch = SERVICE_CATEGORIES.find(
    (c) => c.id.toLowerCase() === lower || c.name.toLowerCase() === lower
  );
  if (exactMatch) return exactMatch.name;

  if (lower.includes('academic')) return 'Academic Documentation Formatting';
  if (lower.includes('full-stack') || lower.includes('web')) return 'Full-Stack Development';
  if (lower.includes('graphic')) return 'Graphic Design';
  if (lower.includes('ui') || lower.includes('ux')) return 'UI/UX & Digital Product Design';

  return '';
};

export const Submit: React.FC = () => {
  const [searchParams] = useSearchParams();
  const preSelectedService = searchParams.get('service');
  const preSelectedCategory = normalizeCategoryParam(searchParams.get('cat'));
  const submittingLockRef = useRef(false);

  const defaults = getDefaultConfigBundle();
  const [dynamicServices, setDynamicServices] = useState<ServiceItem[]>(defaults.services);
  const [customerTypes, setCustomerTypes] = useState<string[]>(defaults.customerTypes);

  // Core Simplified Fields
  const [fullName, setFullName] = useState('');
  const [customerType, setCustomerType] = useState<string>(defaults.customerTypes[0] || 'Student');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(preSelectedCategory);
  const [selectedServices, setSelectedServices] = useState<string[]>(
    preSelectedService ? [preSelectedService] : []
  );
  const [requirementNote, setRequirementNote] = useState('');
  const [referralSource, setReferralSource] = useState('');

  // Submission & Feedback State
  const formStartTrackedRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [generatedEnquiryId, setGeneratedEnquiryId] = useState('');
  const [submittedTimestamp, setSubmittedTimestamp] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState(false);
  const [fallbackWhatsAppUrl, setFallbackWhatsAppUrl] = useState('');
  const [notificationResult, setNotificationResult] = useState<NotificationDispatchResult | null>(null);

  useEffect(() => {
    return subscribeDynamicConfig((cfg) => {
      if (cfg.services.length > 0) setDynamicServices(cfg.services);
      if (cfg.customerTypes.length > 0) {
        setCustomerTypes(cfg.customerTypes);
      }
    });
  }, []);

  // Sync URL preselection when navigating from /services cards
  useEffect(() => {
    if (preSelectedService) {
      const matched = dynamicServices.find(
        (s) => s.name.toLowerCase() === preSelectedService.toLowerCase()
      );
      if (matched) {
        setSelectedCategory(matched.category);
        setSelectedServices([matched.name]);
      }
    } else if (preSelectedCategory) {
      setSelectedCategory(preSelectedCategory);
    }
  }, [preSelectedService, preSelectedCategory, dynamicServices]);

  const markFormStarted = () => {
    if (formStartTrackedRef.current) return;
    formStartTrackedRef.current = true;
    const attr = getCurrentAttribution();
    void trackEvent('form_start', {
      serviceCategory: selectedCategory || undefined,
      subservice: selectedServices[0] || undefined,
      buttonId: 'enquiry_form_start',
      dedupKey: `form_start:${attr.sessionId}`,
    });
  };

  const clearFieldError = (field: string) => {
    setErrorMessage('');
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Subservices belonging to the chosen category
  const categorySubservices = useMemo(() => {
    if (!selectedCategory) return [];
    return dynamicServices.filter(
      (s) => s.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [dynamicServices, selectedCategory]);

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    setSelectedServices([]);
    clearFieldError('selectedCategory');
  };

  const toggleSubservice = (serviceName: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceName)
        ? prev.filter((item) => item !== serviceName)
        : [...prev, serviceName]
    );
  };

  const handlePhoneChange = (rawValue: string) => {
    if (/[^0-9]/.test(rawValue)) {
      const digitsOnly = rawValue.replace(/[^0-9]/g, '').slice(0, 10);
      setPhone(digitsOnly);
      setFieldErrors((prev) => ({
        ...prev,
        phone: 'Enter numbers only (exactly 10 digits required).',
      }));
      return;
    }

    if (rawValue.length > 10) {
      setPhone(rawValue.slice(0, 10));
      setFieldErrors((prev) => ({
        ...prev,
        phone: 'Mobile number must be exactly 10 digits.',
      }));
      return;
    }

    setPhone(rawValue);
    clearFieldError('phone');
  };

  const validateForm = (): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (!fullName.trim()) {
      errors.fullName = 'Full Name is required.';
    } else if (!isValidName(fullName)) {
      errors.fullName = 'Please enter a valid Full Name (at least 2 letters).';
    }

    if (!customerType.trim()) {
      errors.customerType = 'Please select your Customer Type.';
    }

    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      errors.phone = 'Mobile Number is required.';
    } else if (!/^\d{10}$/.test(cleanPhone)) {
      errors.phone = 'Mobile Number must be exactly 10 digits (e.g. 9876543210).';
    }

    if (!email.trim()) {
      errors.email = 'Email Address is required.';
    } else if (!isValidEmail(email)) {
      errors.email = 'Please enter a valid Email Address.';
    }

    if (!selectedCategory.trim()) {
      errors.selectedCategory = 'Please select a Service.';
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingLockRef.current || isSubmitting) return;

    setErrorMessage('');
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage(Object.values(errors)[0]);
      void trackEvent('form_error', {
        serviceCategory: selectedCategory || undefined,
        buttonId: 'enquiry_form_validation',
        metadata: {
          errorCount: Object.keys(errors).length,
          firstField: Object.keys(errors)[0],
        },
      });
      window.scrollTo({ top: 120, behavior: 'smooth' });
      return;
    }

    setFieldErrors({});
    submittingLockRef.current = true;
    setIsSubmitting(true);

    try {
      const attr = getCurrentAttribution();
      const effectiveServices =
        selectedServices.length > 0 ? selectedServices : [selectedCategory];
      const projectTitleSummary =
        selectedServices.length > 0
          ? `${selectedCategory} - ${selectedServices.join(', ')}`
          : `${selectedCategory} Enquiry`;
      const trimmedRequirement = requirementNote.trim();

      const enquiryData = {
        customerId: `CUST-${Date.now().toString().slice(-4)}`,
        customer: {
          id: `CUST-${Date.now().toString().slice(-4)}`,
          name: fullName.trim(),
          email: email.trim(),
          countryCode: '+91',
          phone: phone.trim(),
          customerType: customerType as any,
          createdAt: new Date().toISOString(),
        },
        selectedCategory,
        selectedServices: effectiveServices,
        projectTitle: projectTitleSummary,
        requirements: trimmedRequirement || 'No additional requirement details provided.',
        formattingStyle: 'Standard',
        expectedDelivery: 'To be discussed',
        preferredOutputFormat: 'Standard Delivery',
        referralSource: referralSource.trim() || undefined,
        files: [],
        visitorId: attr.visitorId,
        sessionId: attr.sessionId,
        utmSource: attr.utmSource,
        utmMedium: attr.utmMedium,
        utmCampaign: attr.utmCampaign,
        utmContent: attr.utmContent,
        utmTerm: attr.utmTerm,
        firstTouchSource: attr.firstTouchSource,
        lastTouchSource: attr.lastTouchSource,
        isTest: attr.isTest,
      };

      const result = await saveProjectEnquiry(enquiryData, []);

      if (result.success && result.enquiryId) {
        const savedTimestamp = result.submissionDate || new Date().toISOString();
        setGeneratedEnquiryId(result.enquiryId);
        setSubmittedTimestamp(savedTimestamp);
        setSubmissionSuccess(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        void trackEvent('form_submit', {
          serviceCategory: selectedCategory,
          subservice: effectiveServices[0],
          buttonId: 'enquiry_form_submit_success',
          dedupKey: `form_submit:${result.enquiryId}`,
          metadata: {
            customerType,
            hasReferral: Boolean(referralSource.trim()),
            servicesCount: effectiveServices.length,
          },
        });

        const adminLink = `${window.location.origin}/admin?enquiry=${result.enquiryId}`;
        const notificationPayload = {
          enquiryId: result.enquiryId,
          customerName: fullName.trim(),
          countryCode: '+91',
          customerPhone: phone.trim(),
          customerEmail: email.trim(),
          customerType,
          selectedCategory,
          selectedServices: effectiveServices,
          projectTitle: projectTitleSummary,
          formattingStyle: 'Standard',
          preferredOutputFormat: 'Standard Delivery',
          expectedDelivery: 'To be discussed',
          referralSource: referralSource.trim() || undefined,
          filesCount: 0,
          files: [],
          adminLink,
          requirements: trimmedRequirement,
          submissionDate: savedTimestamp,
        };

        const waMsg = generateEnquiryWhatsAppMessage(notificationPayload);
        setFallbackWhatsAppUrl(buildWhatsAppUrl(EWD_WHATSAPP_NUMBER, waMsg));

        confetti({
          particleCount: 80,
          spread: 65,
          origin: { y: 0.6 },
          colors: ['#20B6A3', '#17283C', '#F2A65A'],
        });

        const dispatchRes = await dispatchSubmissionNotifications(notificationPayload);
        setNotificationResult(dispatchRes);
      } else {
        setErrorMessage(
          result.error || 'Could not save your enquiry. Your details have been kept on this form.'
        );
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'An unexpected error occurred. Your details have been kept on this form.'
      );
    } finally {
      submittingLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const copyEnquiryId = () => {
    if (generatedEnquiryId) {
      navigator.clipboard.writeText(generatedEnquiryId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2500);
    }
  };

  const handleResetForm = () => {
    setSubmissionSuccess(false);
    setNotificationResult(null);
    setGeneratedEnquiryId('');
    setSubmittedTimestamp('');
    setFullName('');
    setCustomerType(defaults.customerTypes[0] || 'Student');
    setPhone('');
    setEmail('');
    setSelectedCategory('');
    setSelectedServices([]);
    setRequirementNote('');
    setReferralSource('');
    setFieldErrors({});
    setErrorMessage('');
  };

  // SUCCESS VIEW
  if (submissionSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-[#20B6A3]/30 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#20B6A3] bg-[#20B6A3]/10 px-3 py-1 rounded-full">
              Enquiry Submitted
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-['Poppins',sans-serif] text-[#17283C]">
              Thank You, {fullName}!
            </h1>
            <p className="text-sm text-[#5C6E82] max-w-lg mx-auto leading-relaxed">
              We have received your enquiry cleanly. Our team will review your requirement and connect with you shortly via WhatsApp or Email.
            </p>
          </div>

          {/* Reference Card */}
          <div className="bg-[#F7F5F0] rounded-2xl p-5 border border-gray-200/80 max-w-md mx-auto space-y-3 text-left text-xs">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2.5">
              <span className="font-semibold text-[#5C6E82] uppercase tracking-wider">Enquiry ID</span>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#17283C] font-mono text-sm">
                  {generatedEnquiryId}
                </span>
                <button
                  type="button"
                  onClick={copyEnquiryId}
                  className="p-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-100 text-[#17283C] transition-colors"
                  title="Copy Enquiry ID"
                >
                  {copiedId ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-[#263445]">
              <p>
                <span className="font-semibold text-[#5C6E82]">Service Category:</span>{' '}
                <strong>{selectedCategory}</strong>
              </p>
              {selectedServices.length > 0 && (
                <p>
                  <span className="font-semibold text-[#5C6E82]">Specific Service(s):</span>{' '}
                  {selectedServices.join(', ')}
                </p>
              )}
              <p>
                <span className="font-semibold text-[#5C6E82]">Customer Type:</span> {customerType}
              </p>
              <p>
                <span className="font-semibold text-[#5C6E82]">Mobile:</span> +91 {phone}
              </p>
              {referralSource && (
                <p>
                  <span className="font-semibold text-[#5C6E82]">Source:</span> {referralSource}
                </p>
              )}
              {submittedTimestamp && (
                <p className="text-[11px] text-[#5C6E82] pt-1">
                  Submitted: {new Date(submittedTimestamp).toLocaleString('en-IN')}
                </p>
              )}
            </div>
          </div>

          {/* Notification Status Badges */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved in Database
            </span>
            {notificationResult?.adminEmailSent && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                <Mail className="w-3.5 h-3.5" />
                Email Sent
              </span>
            )}
            {notificationResult?.whatsappSent && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Alert Sent
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {fallbackWhatsAppUrl && (
              <a
                href={fallbackWhatsAppUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  void trackEvent('whatsapp_enquiry_click', {
                    serviceCategory: selectedCategory,
                    subservice: selectedServices[0],
                    buttonId: 'submit_success_whatsapp',
                  })
                }
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl shadow-md transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat on WhatsApp ({EWD_DISPLAY_PHONE})</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleResetForm}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#17283C] hover:bg-[#263445] text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl transition-all"
            >
              <span>Submit Another Enquiry</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16">
      {/* Compact Header Banner */}
      <section className="bg-[#17283C] text-white py-10 sm:py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            Quick Project Enquiry
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-['Poppins',sans-serif] tracking-tight">
            Tell Us What You Need
          </h1>
          <p className="text-gray-300 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            Fill out this quick form in under a minute. Our team will contact you with a clear timeline and quotation.
          </p>
        </div>
      </section>

      {/* Main Simplified Form */}
      <section className="max-w-2xl mx-auto px-4 sm:px-6 -mt-6">
        <form
          onSubmit={handleSubmit}
          onFocusCapture={markFormStarted}
          noValidate
          className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-gray-100 space-y-6"
        >
          {/* Top Error Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3 text-rose-700 text-xs sm:text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
              <div className="font-medium">{errorMessage}</div>
            </div>
          )}

          {/* 1. Full Name */}
          <div>
            <label
              htmlFor="enquiry-fullname"
              className="block text-xs sm:text-sm font-semibold text-[#17283C] mb-1.5"
            >
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="enquiry-fullname"
              type="text"
              required
              autoComplete="name"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearFieldError('fullName');
              }}
              className={`w-full px-4 py-3 rounded-xl border text-sm bg-[#F7F5F0]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#20B6A3] transition-all ${
                fieldErrors.fullName ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200'
              }`}
            />
            {fieldErrors.fullName && (
              <p className="text-xs text-rose-600 mt-1 font-medium">{fieldErrors.fullName}</p>
            )}
          </div>

          {/* 2. Customer Type */}
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-[#17283C] mb-2">
              Customer Type <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {customerTypes.map((typeOption) => {
                const isSelected = customerType === typeOption;
                return (
                  <button
                    key={typeOption}
                    type="button"
                    onClick={() => {
                      setCustomerType(typeOption);
                      clearFieldError('customerType');
                    }}
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold border text-center transition-all ${
                      isSelected
                        ? 'bg-[#17283C] text-white border-[#17283C] shadow-sm'
                        : 'bg-[#F7F5F0]/60 text-[#263445] border-gray-200 hover:border-[#20B6A3]'
                    }`}
                  >
                    {typeOption}
                  </button>
                );
              })}
            </div>
            {fieldErrors.customerType && (
              <p className="text-xs text-rose-600 mt-1 font-medium">{fieldErrors.customerType}</p>
            )}
          </div>

          {/* 3. Mobile Number (10 digits) & 4. Email Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="enquiry-mobile"
                className="block text-xs sm:text-sm font-semibold text-[#17283C] mb-1.5"
              >
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-xs font-bold text-[#5C6E82] select-none border-r border-gray-200 pr-2.5">
                  +91
                </span>
                <input
                  id="enquiry-mobile"
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  autoComplete="tel-national"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className={`w-full pl-14 pr-4 py-3 rounded-xl border text-sm bg-[#F7F5F0]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#20B6A3] transition-all ${
                    fieldErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200'
                  }`}
                />
              </div>
              {fieldErrors.phone ? (
                <p className="text-xs text-rose-600 mt-1 font-medium">{fieldErrors.phone}</p>
              ) : (
                <p className="text-[11px] text-[#5C6E82] mt-1">Enter exact 10 digits (WhatsApp preferred).</p>
              )}
            </div>

            <div>
              <label
                htmlFor="enquiry-email"
                className="block text-xs sm:text-sm font-semibold text-[#17283C] mb-1.5"
              >
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                id="enquiry-email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                className={`w-full px-4 py-3 rounded-xl border text-sm bg-[#F7F5F0]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#20B6A3] transition-all ${
                  fieldErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200'
                }`}
              />
              {fieldErrors.email && (
                <p className="text-xs text-rose-600 mt-1 font-medium">{fieldErrors.email}</p>
              )}
            </div>
          </div>

          {/* 5. Select Service (Main Category Dropdown) */}
          <div>
            <label
              htmlFor="enquiry-service-category"
              className="block text-xs sm:text-sm font-semibold text-[#17283C] mb-1.5"
            >
              Select Service <span className="text-rose-500">*</span>
            </label>
            <select
              id="enquiry-service-category"
              required
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl border text-sm bg-[#F7F5F0]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#20B6A3] font-medium text-[#17283C] transition-all cursor-pointer ${
                fieldErrors.selectedCategory ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200'
              }`}
            >
              <option value="">-- Select a Service Category --</option>
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
            {fieldErrors.selectedCategory && (
              <p className="text-xs text-rose-600 mt-1 font-medium">
                {fieldErrors.selectedCategory}
              </p>
            )}
          </div>

          {/* 5b. Dynamic Subservices (Appears cleanly when a Main Category is selected) */}
          {selectedCategory && categorySubservices.length > 0 && (
            <div className="bg-[#F7F5F0]/80 rounded-2xl p-4 sm:p-5 border border-gray-200/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-bold text-[#17283C]">
                  Choose Specific Service (Optional)
                </label>
                {selectedServices.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#20B6A3]">
                    {selectedServices.length} selected
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {categorySubservices.map((sub) => {
                  const isChecked = selectedServices.includes(sub.name);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => toggleSubservice(sub.name)}
                      className={`px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium flex items-center justify-between gap-2 transition-all ${
                        isChecked
                          ? 'bg-[#20B6A3]/10 border-[#20B6A3] text-[#17283C] font-semibold shadow-xs'
                          : 'bg-white border-gray-200 text-[#263445] hover:border-[#20B6A3]/50'
                      }`}
                    >
                      <span className="leading-snug">{sub.name}</span>
                      <span
                        className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                          isChecked
                            ? 'bg-[#20B6A3] border-[#20B6A3] text-white'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. Briefly Describe Your Requirement (Optional) */}
          <div>
            <label
              htmlFor="enquiry-requirements"
              className="block text-xs sm:text-sm font-semibold text-[#17283C] mb-1.5"
            >
              Briefly Describe Your Requirement{' '}
              <span className="text-xs font-normal text-[#5C6E82]">(Optional)</span>
            </label>
            <textarea
              id="enquiry-requirements"
              rows={3}
              placeholder="Share topic, expected timeline, page count, design notes, or reference link..."
              value={requirementNote}
              onChange={(e) => setRequirementNote(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm bg-[#F7F5F0]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#20B6A3] transition-all resize-y"
            />
          </div>

          {/* 7. How Did You Find Us? (Optional Dropdown) */}
          <div>
            <label
              htmlFor="enquiry-referral"
              className="block text-xs sm:text-sm font-semibold text-[#17283C] mb-1.5"
            >
              How Did You Find Us?{' '}
              <span className="text-xs font-normal text-[#5C6E82]">(Optional)</span>
            </label>
            <select
              id="enquiry-referral"
              value={referralSource}
              onChange={(e) => setReferralSource(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm bg-[#F7F5F0]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-[#17283C] transition-all cursor-pointer"
            >
              <option value="">Select an option (optional)</option>
              {REFERRAL_SOURCE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          {/* Submit Action */}
          <div className="pt-2 space-y-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#20B6A3] hover:bg-[#199e8d] active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Submitting Enquiry...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Enquiry</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-center text-[#5C6E82] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#20B6A3] shrink-0" />
              <span>Your information is confidential and used only to respond to your enquiry.</span>
            </p>
          </div>
        </form>

        <div className="text-center mt-6">
          <Link
            to="/services"
            className="text-xs font-semibold text-[#5C6E82] hover:text-[#20B6A3] transition-colors"
          >
            Browse all services and turnaround times →
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Submit;
