import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SERVICE_CATEGORIES,
  type ServiceItem,
} from '../data/servicesData';
import { getCategoryProfileByNameOrId } from '../data/categoryFormProfiles';
import {
  WORLD_COUNTRIES,
  REFERRAL_SOURCE_OPTIONS,
  getStatesForCountry,
  findCountryByNameOrIso,
  getPhoneRuleForIso,
} from '../data/locations';
import SearchableSelect from '../components/SearchableSelect';
import {
  saveProjectEnquiry,
  type UploadedFileRecord,
} from '../lib/storage';
import {
  getDefaultConfigBundle,
  subscribeDynamicConfig,
} from '../lib/dynamicConfig';
import confetti from 'canvas-confetti';
import {
  generateEnquiryWhatsAppMessage,
  buildWhatsAppUrl,
  EWD_WHATSAPP_NUMBER,
  EWD_DISPLAY_PHONE,
  type NotificationFileSummary,
} from '../lib/whatsapp';
import {
  dispatchSubmissionNotifications,
  type NotificationDispatchResult,
} from '../lib/notifications';
import {
  isValidEmail,
  isValidName,
  isValidHttpUrl,
  getTodayIsoDate,
  isTodayOrFutureDate,
  hasAllowedFileExtension,
  validateMobileByCountryIso,
} from '../lib/validation';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  FileCheck,
  Send,
  Layers,
  Sparkles,
  Link2,
  ExternalLink,
  Copy,
  MessageCircle,
  Mail,
  ShieldCheck,
  Globe,
  MapPin,
} from 'lucide-react';

interface StagedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  category: 'raw_content' | 'reference_template' | 'additional_ref';
}

export const Submit: React.FC = () => {
  const [searchParams] = useSearchParams();
  const preSelectedService = searchParams.get('service');
  const preSelectedCategory = searchParams.get('cat');
  const submittingLockRef = useRef(false);

  // Dynamic Options state loaded from Supabase CMS / Admin settings
  const defaults = getDefaultConfigBundle();
  const [dynamicServices, setDynamicServices] = useState<ServiceItem[]>(defaults.services);
  const [customerTypes, setCustomerTypes] = useState<string[]>(defaults.customerTypes);
  const [formattingStyles, setFormattingStyles] = useState<string[]>(defaults.formattingStyles);
  const [outputFormats, setOutputFormats] = useState<string[]>(defaults.outputFormats);

  // Customer & Location Fields (All Required & Always Visible)
  const [fullName, setFullName] = useState('');
  const [phoneCountryIso, setPhoneCountryIso] = useState('IN');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [department, setDepartment] = useState('');
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [customerType, setCustomerType] = useState<string>(defaults.customerTypes[0] || 'Student');

  // Service & Category Fields
  const [selectedCategory, setSelectedCategory] = useState<string>(
    preSelectedCategory || 'Academic & Research Documentation'
  );
  const [selectedServices, setSelectedServices] = useState<string[]>(
    preSelectedService ? [preSelectedService] : []
  );

  // Project Specs Fields
  const [projectTitle, setProjectTitle] = useState('');
  const [requirements, setRequirements] = useState('');
  const [numberOfPages, setNumberOfPages] = useState('');
  const [formattingStyle, setFormattingStyle] = useState<string>(defaults.formattingStyles[0] || 'IEEE');
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [preferredOutputFormat, setPreferredOutputFormat] = useState<string>(defaults.outputFormats[0] || 'PDF & DOCX');
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  // Files & Attribution Fields
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [referenceLinks, setReferenceLinks] = useState('');
  const [budget, setBudget] = useState('');
  const [referralSource, setReferralSource] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Submission & Notification States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [generatedEnquiryId, setGeneratedEnquiryId] = useState('');
  const [submittedTimestamp, setSubmittedTimestamp] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState(false);
  const [fallbackWhatsAppUrl, setFallbackWhatsAppUrl] = useState('');
  const [notificationResult, setNotificationResult] = useState<NotificationDispatchResult | null>(null);

  const todayIso = getTodayIsoDate();
  const activeCategoryProfile = getCategoryProfileByNameOrId(selectedCategory);
  const activeStyleOptions = activeCategoryProfile.styleOptions || formattingStyles;
  const activeOutputOptions =
    activeCategoryProfile.outputOptions.length > 0
      ? activeCategoryProfile.outputOptions
      : outputFormats;

  const selectedPhoneCountry = useMemo(
    () => findCountryByNameOrIso(phoneCountryIso) || findCountryByNameOrIso('India')!,
    [phoneCountryIso]
  );

  const phoneRule = useMemo(() => getPhoneRuleForIso(phoneCountryIso), [phoneCountryIso]);

  const countryDropdownOptions = useMemo(
    () =>
      WORLD_COUNTRIES.map((c) => ({
        value: c.name,
        label: c.name,
        sublabel: `${c.code}`,
      })),
    []
  );

  const phoneCodeOptions = useMemo(
    () =>
      WORLD_COUNTRIES.map((c) => ({
        value: c.iso,
        label: `${c.code} (${c.name})`,
        sublabel: c.iso,
      })),
    []
  );

  const stateDropdownOptions = useMemo(() => {
    const list = getStatesForCountry(country);
    if (list.length === 0) {
      return [{ value: 'Other / National Region', label: 'Other / National Region' }];
    }
    return list.map((s) => ({ value: s, label: s }));
  }, [country]);

  const clearFieldError = (field: string) => {
    setErrorMessage('');
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const fieldBorderClass = (field: string, defaultBg = 'bg-[#F7F5F0]/40') =>
    fieldErrors[field] ? 'border-rose-400 bg-rose-50/40' : `border-gray-200 ${defaultBg}`;

  // Load live dynamic options from Supabase
  useEffect(() => {
    return subscribeDynamicConfig((cfg) => {
      setDynamicServices(cfg.services);
      setCustomerTypes(cfg.customerTypes);
      setFormattingStyles(cfg.formattingStyles);
      setOutputFormats(cfg.outputFormats);
      if (cfg.customerTypes.length > 0) {
        setCustomerType((prev) => (cfg.customerTypes.includes(prev) ? prev : cfg.customerTypes[0]));
      }
    });
  }, []);

  // Pre-fill handling from URL parameters
  useEffect(() => {
    if (preSelectedService && !selectedServices.includes(preSelectedService)) {
      setSelectedServices((prev) => [...prev, preSelectedService]);
    }
    if (preSelectedCategory) {
      const profile = getCategoryProfileByNameOrId(preSelectedCategory);
      setSelectedCategory(profile.categoryName);
      setFormattingStyle(
        profile.styleOptions ? profile.defaultStyle : formattingStyles[0] || profile.defaultStyle
      );
      setPreferredOutputFormat(profile.defaultOutput);
    }
  }, [preSelectedService, preSelectedCategory]);

  const handleCountryChange = (newCountry: string) => {
    setCountry(newCountry);
    setStateName('');
    clearFieldError('country');
    clearFieldError('state');
    const matched = findCountryByNameOrIso(newCountry);
    if (matched) {
      setPhoneCountryIso(matched.iso);
      clearFieldError('phone');
    }
  };

  const handlePhoneChange = (rawValue: string) => {
    // Reject non-digits immediately on error feedback while enforcing numeric-only value
    if (/[^0-9]/.test(rawValue)) {
      setFieldErrors((prev) => ({
        ...prev,
        phone: 'Only numeric digits (0–9) are allowed. Alphabets and special characters are not accepted.',
      }));
    } else {
      clearFieldError('phone');
    }

    const digitsOnly = rawValue.replace(/[^0-9]/g, '');
    const maxLen = phoneCountryIso === 'IN' ? 10 : phoneRule.maxDigits;
    if (digitsOnly.length > maxLen) {
      setPhone(digitsOnly.slice(0, maxLen));
      setFieldErrors((prev) => ({
        ...prev,
        phone:
          phoneCountryIso === 'IN'
            ? 'Indian mobile numbers cannot exceed 10 digits.'
            : `Maximum ${maxLen} digits allowed for selected country.`,
      }));
      return;
    }

    setPhone(digitsOnly);
  };

  const handleSelectCategory = (categoryName: string) => {
    const profile = getCategoryProfileByNameOrId(categoryName);
    setSelectedCategory(profile.categoryName);
    setFormattingStyle(
      profile.styleOptions ? profile.defaultStyle : formattingStyles[0] || profile.defaultStyle
    );
    setPreferredOutputFormat(profile.defaultOutput);
    clearFieldError('selectedCategory');
    clearFieldError('formattingStyle');
    clearFieldError('preferredOutputFormat');
  };

  const toggleRequirementChip = (chip: string) => {
    const line = `• ${chip}`;
    const currentLines = requirements
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const exists = currentLines.some(
      (l) => l === line || l.toLowerCase() === chip.toLowerCase()
    );
    const updated = exists
      ? currentLines.filter((l) => l !== line && l.toLowerCase() !== chip.toLowerCase()).join('\n')
      : [...currentLines, line].join('\n');

    setRequirements(updated);
    clearFieldError('requirements');
  };

  const categoryServices = dynamicServices.filter(
    (s) =>
      s.category.toLowerCase() === selectedCategory.toLowerCase() ||
      s.categoryId.toLowerCase() === selectedCategory.toLowerCase()
  );

  const toggleService = (serviceName: string) => {
    if (selectedServices.includes(serviceName)) {
      setSelectedServices(selectedServices.filter((s) => s !== serviceName));
    } else {
      setSelectedServices([...selectedServices, serviceName]);
    }
  };

  const handleFileDrop = (
    e: React.DragEvent<HTMLDivElement>,
    category: 'raw_content' | 'reference_template' | 'additional_ref'
  ) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      stageIncomingFiles(Array.from(e.dataTransfer.files), category);
    }
  };

  const handleFileBrowse = (
    e: React.ChangeEvent<HTMLInputElement>,
    category: 'raw_content' | 'reference_template' | 'additional_ref'
  ) => {
    if (e.target.files && e.target.files.length > 0) {
      stageIncomingFiles(Array.from(e.target.files), category);
    }
  };

  const stageIncomingFiles = (
    files: File[],
    category: 'raw_content' | 'reference_template' | 'additional_ref'
  ) => {
    const MAX_SIZE_MB = 50;
    const allowedByCategory: Record<'raw_content' | 'reference_template' | 'additional_ref', string[]> = {
      raw_content: ['.doc', '.docx', '.pdf', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.zip', '.png', '.jpg', '.jpeg'],
      reference_template: ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.jpg', '.jpeg', '.png'],
      additional_ref: [],
    };
    const newStaged: StagedFile[] = [];
    const fileErrors: string[] = [];

    files.forEach((file) => {
      if (file.size === 0) {
        fileErrors.push(`File "${file.name}" is empty (0 bytes).`);
        return;
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        fileErrors.push(`File "${file.name}" exceeds the maximum limit of ${MAX_SIZE_MB}MB.`);
        return;
      }
      const allowedExts = allowedByCategory[category];
      if (!hasAllowedFileExtension(file.name, allowedExts)) {
        fileErrors.push(
          `"${file.name}" has an unsupported format. Allowed: ${allowedExts.join(', ')}`
        );
        return;
      }
      const isDuplicate = stagedFiles.some(
        (existing) => existing.name === file.name && existing.size === file.size && existing.category === category
      );
      if (isDuplicate) {
        fileErrors.push(`"${file.name}" is already uploaded in this section.`);
        return;
      }

      newStaged.push({
        id: `STG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        category,
      });
    });

    if (fileErrors.length > 0) {
      setFieldErrors((prev) => ({ ...prev, files: fileErrors.join(' ') }));
    } else {
      clearFieldError('files');
    }

    if (newStaged.length > 0) {
      setStagedFiles((prev) => [...prev, ...newStaged]);
    }
  };

  const removeStagedFile = (id: string) => {
    setStagedFiles(stagedFiles.filter((f) => f.id !== id));
    clearFieldError('files');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  const failValidation = (message: string) => {
    setErrorMessage(message);
    window.scrollTo({ top: 140, behavior: 'smooth' });
  };

  const validateAllFields = (): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (!fullName.trim()) {
      errors.fullName = 'Full Name is required.';
    } else if (!isValidName(fullName)) {
      errors.fullName = 'Full Name must contain at least 2 letters.';
    }

    const phoneError = validateMobileByCountryIso(phone, phoneCountryIso);
    if (phoneError) {
      errors.phone = phoneError;
    }

    if (!email.trim()) {
      errors.email = 'Email Address is required.';
    } else if (!isValidEmail(email)) {
      errors.email = 'Please enter a valid email address (e.g. name@domain.com).';
    }

    if (!organization.trim() || organization.trim().length < 2) {
      errors.organization = 'College / Institution / Company is required (min 2 characters).';
    }

    if (!department.trim() || department.trim().length < 2) {
      errors.department = 'Department is required (e.g. CSE, ECE, Design, Marketing).';
    }

    if (!country.trim()) {
      errors.country = 'Please select your Country.';
    }

    if (!stateName.trim()) {
      errors.state = 'Please select your State / Province.';
    }

    if (!city.trim() || city.trim().length < 2) {
      errors.city = 'City is required.';
    }

    if (!customerType.trim()) {
      errors.customerType = 'Please choose your Customer Type.';
    }

    if (!selectedCategory.trim()) {
      errors.selectedCategory = 'Service Category is required.';
    }

    if (selectedServices.length === 0) {
      errors.selectedServices = 'Please select at least one Required Service.';
    }

    if (!projectTitle.trim() || projectTitle.trim().length < 3) {
      errors.projectTitle = 'Project Title is required (min 3 characters).';
    }

    if (!requirements.trim() || requirements.trim().length < 10) {
      errors.requirements = 'Project Description must be at least 10 characters.';
    }

    if (!numberOfPages.trim()) {
      errors.numberOfPages = 'Number of Pages / Slides / Designs is required.';
    }

    if (!expectedDelivery.trim()) {
      errors.expectedDelivery = 'Delivery Date is required.';
    } else if (!isTodayOrFutureDate(expectedDelivery)) {
      errors.expectedDelivery = 'Delivery Date cannot be in the past.';
    }

    if (stagedFiles.length === 0) {
      errors.files = 'Please upload at least one reference or draft file.';
    }

    if (!additionalInstructions.trim() || additionalInstructions.trim().length < 2) {
      errors.additionalInstructions = 'Additional Requirements is required (type "None" if no extra notes).';
    }

    if (!referralSource.trim() || !REFERRAL_SOURCE_OPTIONS.includes(referralSource)) {
      errors.referralSource = 'Please select how you found us.';
    }

    if (referenceLinks.trim().length > 0 && !isValidHttpUrl(referenceLinks)) {
      errors.referenceLinks = 'Reference link must be a valid URL starting with https:// or http://.';
    }

    if (!agreedToTerms) {
      errors.agreedToTerms = 'Please confirm that your details are accurate before submitting.';
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingLockRef.current || isSubmitting) return;

    setErrorMessage('');
    const errors = validateAllFields();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const count = Object.keys(errors).length;
      const firstMsg = Object.values(errors)[0];
      failValidation(`${count} required field${count > 1 ? 's need' : ' needs'} attention: ${firstMsg}`);
      return;
    }

    setFieldErrors({});
    submittingLockRef.current = true;
    setIsSubmitting(true);

    try {
      const stagedInput = stagedFiles.map((sf) => ({
        id: sf.id,
        file: sf.file,
        name: sf.name,
        size: sf.size,
        type: sf.type,
        category: sf.category,
      }));

      const uploadedRecordsPlaceholder: UploadedFileRecord[] = [];
      const enquiryData = {
        customerId: `CUST-${Date.now().toString().slice(-4)}`,
        customer: {
          id: `CUST-${Date.now().toString().slice(-4)}`,
          name: fullName.trim(),
          email: email.trim(),
          countryCode: selectedPhoneCountry.code,
          phone: phone.trim(),
          organization: organization.trim(),
          department: department.trim(),
          city: city.trim(),
          state: stateName.trim(),
          country: country.trim(),
          customerType: customerType as any,
          createdAt: new Date().toISOString(),
        },
        selectedCategory,
        selectedServices,
        projectTitle: projectTitle.trim(),
        requirements: requirements.trim(),
        numberOfPages: numberOfPages.trim(),
        formattingStyle,
        expectedDelivery,
        preferredOutputFormat,
        additionalInstructions: additionalInstructions.trim(),
        referenceLinks: referenceLinks.trim() || undefined,
        budget: budget.trim() || undefined,
        referralSource,
        files: uploadedRecordsPlaceholder,
      };

      const result = await saveProjectEnquiry(enquiryData, stagedInput);

      if (result.success && result.enquiryId) {
        const savedTimestamp = result.submissionDate || new Date().toISOString();
        setGeneratedEnquiryId(result.enquiryId);
        setSubmittedTimestamp(savedTimestamp);
        setSubmissionSuccess(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        const adminLink = `${window.location.origin}/admin?enquiry=${result.enquiryId}`;
        const fileSummaries: NotificationFileSummary[] = result.uploadedFiles.map((f) => ({
          fileName: f.fileName,
          fileSize: f.fileSize,
          fileCategory: f.fileCategory,
          storagePath: f.storagePath,
        }));

        const notificationPayload = {
          enquiryId: result.enquiryId,
          customerName: fullName.trim(),
          countryCode: selectedPhoneCountry.code,
          customerPhone: phone.trim(),
          customerEmail: email.trim(),
          organization: organization.trim(),
          department: department.trim(),
          city: city.trim(),
          state: stateName.trim(),
          country: country.trim(),
          customerType,
          selectedCategory,
          selectedServices,
          projectTitle: projectTitle.trim(),
          formattingStyle,
          preferredOutputFormat,
          expectedDelivery,
          budget: budget.trim() || undefined,
          numberOfPages: numberOfPages.trim(),
          referenceLinks: referenceLinks.trim() || undefined,
          referralSource,
          filesCount: fileSummaries.length,
          files: fileSummaries,
          adminLink,
          requirements: requirements.trim(),
          additionalInstructions: additionalInstructions.trim(),
          submissionDate: savedTimestamp,
        };

        const waMsg = generateEnquiryWhatsAppMessage(notificationPayload);
        setFallbackWhatsAppUrl(buildWhatsAppUrl(EWD_WHATSAPP_NUMBER, waMsg));

        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#20B6A3', '#17283C', '#F2A65A'],
        });

        const dispatchRes = await dispatchSubmissionNotifications(notificationPayload);
        setNotificationResult(dispatchRes);
      } else {
        failValidation(result.error || 'Could not save your enquiry. Your form inputs were preserved.');
      }
    } catch (err: any) {
      failValidation(err?.message || 'An unexpected error occurred. Your form inputs were preserved.');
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

  const resetForAnotherSubmission = () => {
    setSubmissionSuccess(false);
    setNotificationResult(null);
    setStagedFiles([]);
    setProjectTitle('');
    setRequirements('');
    setNumberOfPages('');
    setExpectedDelivery('');
    setAdditionalInstructions('');
    setReferenceLinks('');
    setBudget('');
    setReferralSource('');
    setSelectedServices([]);
    setAgreedToTerms(false);
    setFieldErrors({});
    setErrorMessage('');
  };

  const progressSteps = [
    {
      id: '1',
      label: 'Client & Location',
      done: Boolean(
        isValidName(fullName) &&
          !validateMobileByCountryIso(phone, phoneCountryIso) &&
          isValidEmail(email) &&
          organization.trim().length >= 2 &&
          department.trim().length >= 2 &&
          country &&
          stateName &&
          city.trim().length >= 2
      ),
    },
    {
      id: '2',
      label: 'Project Specs',
      done: Boolean(
        selectedServices.length > 0 &&
          projectTitle.trim().length >= 3 &&
          requirements.trim().length >= 10 &&
          numberOfPages.trim() &&
          isTodayOrFutureDate(expectedDelivery)
      ),
    },
    {
      id: '3',
      label: 'Files & Attribution',
      done: Boolean(
        stagedFiles.length > 0 &&
          additionalInstructions.trim().length >= 2 &&
          referralSource &&
          agreedToTerms
      ),
    },
  ];

  const completedStepsCount = progressSteps.filter((s) => s.done).length;

  return (
    <div className="space-y-10 pb-20">
      {/* Page Header */}
      <section className="bg-[#17283C] text-white py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-3">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full">
              Client Project Enquiry
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-['Poppins',sans-serif] tracking-tight">
              Submit Your Project Enquiry
            </h1>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
              Complete all required fields below so our documentation, design, and web development specialists can review your files and prepare an exact quotation.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {submissionSuccess ? (
          /* SUCCESS RECEIPT */
          <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-xl border border-gray-100 text-center space-y-7">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">
                Enquiry Saved Successfully
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-['Poppins',sans-serif] text-[#17283C]">
                Thank You, {fullName}!
              </h2>
              <p className="text-sm text-[#5C6E82] max-w-xl mx-auto">
                Your project requirements and uploaded files have been securely stored in our database. Our team will review your submission and contact you shortly.
              </p>
            </div>

            {/* Enquiry Reference Card */}
            <div className="bg-[#F7F5F0] rounded-2xl p-6 border border-gray-200 max-w-md mx-auto space-y-2">
              <span className="text-xs font-bold text-[#5C6E82] uppercase tracking-wider block">
                Your Tracking Enquiry ID
              </span>
              <div className="flex items-center justify-center gap-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#17283C] font-mono tracking-wider">
                  {generatedEnquiryId}
                </span>
                <button
                  type="button"
                  onClick={copyEnquiryId}
                  className="p-2 hover:bg-white rounded-lg transition-colors text-gray-500 hover:text-[#17283C]"
                  title="Copy Enquiry ID"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
              {copiedId && (
                <span className="text-xs text-emerald-600 font-semibold block">Copied to clipboard!</span>
              )}
              {submittedTimestamp && (
                <span className="text-[11px] text-[#5C6E82] block">
                  Submitted: {new Date(submittedTimestamp).toLocaleString()}
                </span>
              )}
            </div>

            {/* Real Backend Notification Delivery Telemetry */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-2xl mx-auto">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Saved in Supabase Database</span>
              </span>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                <FileCheck className="w-3.5 h-3.5" />
                <span>{stagedFiles.length} File(s) Stored Securely</span>
              </span>

              {notificationResult ? (
                <>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
                      notificationResult.adminEmailSent
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>
                      {notificationResult.adminEmailSent
                        ? 'Confirmation Email Sent'
                        : 'Email Notification Pending Backend Config'}
                    </span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
                      notificationResult.whatsappSent
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>
                      {notificationResult.whatsappSent
                        ? 'WhatsApp Alert Delivered'
                        : 'WhatsApp API Pending Credentials'}
                    </span>
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                  <span>Dispatching automated notifications...</span>
                </span>
              )}
            </div>

            {/* Summary */}
            <div className="text-left bg-gray-50 rounded-2xl p-6 border border-gray-100 max-w-md mx-auto space-y-2 text-xs">
              <div className="flex justify-between border-b border-gray-200/70 pb-2 gap-3">
                <span className="text-gray-500">Project Title:</span>
                <span className="font-semibold text-[#17283C] text-right truncate">{projectTitle}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200/70 pb-2 gap-3">
                <span className="text-gray-500">Location:</span>
                <span className="font-semibold text-[#17283C] text-right">
                  {city}, {stateName}, {country}
                </span>
              </div>
              <div className="flex justify-between border-b border-gray-200/70 pb-2 gap-3">
                <span className="text-gray-500">Services ({selectedServices.length}):</span>
                <span className="font-semibold text-[#17283C] text-right truncate">{selectedServices.join(', ')}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">How did you find us?:</span>
                <span className="font-semibold text-[#20B6A3]">{referralSource}</span>
              </div>
            </div>

            {/* Optional Direct WhatsApp Follow-Up Button if automated API isn't configured yet */}
            {fallbackWhatsAppUrl && (
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={fallbackWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-md transition-all"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                  <span>Send Copy on WhatsApp ({EWD_DISPLAY_PHONE})</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={resetForAnotherSubmission}
                  className="w-full sm:w-auto px-6 py-3 border border-gray-300 rounded-xl text-xs sm:text-sm font-semibold text-[#17283C] hover:bg-gray-100 transition-colors"
                >
                  Submit Another Project
                </button>
              </div>
            )}
          </div>
        ) : (
          /* COMPLETE VISIBLE FORM (ZERO HIDDEN OR COLLAPSED FIELDS) */
          <form onSubmit={handleSubmit} noValidate className="space-y-8">
            {/* Step Progress Summary */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#17283C] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#20B6A3]" />
                  <span>Enquiry Completion Progress</span>
                </span>
                <span className="font-semibold text-[#20B6A3]">
                  {completedStepsCount}/3 Sections Ready &bull; All fields marked <span className="text-rose-500">*</span> are mandatory
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {progressSteps.map((step) => (
                  <div
                    key={step.id}
                    className={`rounded-xl px-3 py-2 text-center border transition-all ${
                      step.done
                        ? 'bg-[#20B6A3]/10 border-[#20B6A3]/40 text-[#17283C]'
                        : 'bg-gray-50 border-gray-200/70 text-gray-500'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-bold">
                      {step.done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#20B6A3] shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-gray-200 text-[10px] inline-flex items-center justify-center font-bold shrink-0">
                          {step.id}
                        </span>
                      )}
                      <span className="truncate">{step.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {errorMessage && (
              <div
                id="submit-error-banner"
                className="bg-rose-50 border-2 border-rose-200 text-rose-700 px-5 py-4 rounded-2xl flex items-center gap-3 text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* SECTION 1: CLIENT, CONTACT & LOCATION DETAILS */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <span className="w-8 h-8 rounded-full bg-[#17283C] text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    Client &amp; Location Details
                  </h2>
                  <p className="text-xs text-[#5C6E82]">
                    Provide your accurate contact, institution, and location details.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Full Name */}
                <div>
                  <label htmlFor="fullName" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    placeholder="e.g. Dr. Rajesh Kumar / Sneha Reddy"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('fullName')}`}
                  />
                  {fieldErrors.fullName && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.fullName}</p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    placeholder="e.g. yourname@university.edu"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('email')}`}
                  />
                  {fieldErrors.email && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.email}</p>
                  )}
                </div>

                {/* Country Code + Mobile / WhatsApp Number */}
                <div className="md:col-span-2">
                  <label htmlFor="phone" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Mobile Number / WhatsApp Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <SearchableSelect
                        id="phoneCountryCode"
                        options={phoneCodeOptions}
                        value={phoneCountryIso}
                        onChange={(iso) => {
                          setPhoneCountryIso(iso);
                          clearFieldError('phone');
                        }}
                        placeholder="Select Country Code"
                        searchPlaceholder="Search country or +code..."
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <input
                        id="phone"
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={phoneCountryIso === 'IN' ? 10 : phoneRule.maxDigits}
                        placeholder={
                          phoneCountryIso === 'IN'
                            ? 'Enter exact 10 digits (e.g. 9884215538)'
                            : `Enter ${phoneRule.label} (e.g. ${phoneRule.example})`
                        }
                        value={phone}
                        onChange={(e) => handlePhoneChange(e.target.value)}
                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('phone')}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.phone ? (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.phone}</p>
                  ) : (
                    <span className="text-[10px] text-[#5C6E82] mt-1 block">
                      Selected: {selectedPhoneCountry.name} ({selectedPhoneCountry.code}) &bull; Expects {phoneRule.label}. Numeric digits only.
                    </span>
                  )}
                </div>

                {/* College / Institution / Company */}
                <div>
                  <label htmlFor="organization" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    College / Institution / Company <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="organization"
                    type="text"
                    required
                    placeholder="e.g. Anna University / ABC Technologies"
                    value={organization}
                    onChange={(e) => {
                      setOrganization(e.target.value);
                      clearFieldError('organization');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('organization')}`}
                  />
                  {fieldErrors.organization && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.organization}</p>
                  )}
                </div>

                {/* Department */}
                <div>
                  <label htmlFor="department" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Department <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="department"
                    type="text"
                    required
                    placeholder="e.g. Computer Science, ECE, MBA, Design"
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      clearFieldError('department');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('department')}`}
                  />
                  {fieldErrors.department && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.department}</p>
                  )}
                </div>

                {/* Country (Searchable Dropdown Worldwide) */}
                <div>
                  <label htmlFor="country" className="block text-xs font-semibold text-[#17283C] mb-1.5 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-[#20B6A3]" />
                    <span>Country <span className="text-rose-500">*</span></span>
                  </label>
                  <SearchableSelect
                    id="country"
                    options={countryDropdownOptions}
                    value={country}
                    onChange={handleCountryChange}
                    placeholder="Select Country..."
                    searchPlaceholder="Search country worldwide..."
                    hasError={Boolean(fieldErrors.country)}
                  />
                  {fieldErrors.country && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.country}</p>
                  )}
                </div>

                {/* State (Dynamic Searchable Dropdown by Country) */}
                <div>
                  <label htmlFor="state" className="block text-xs font-semibold text-[#17283C] mb-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#F2A65A]" />
                    <span>State / Union Territory <span className="text-rose-500">*</span></span>
                  </label>
                  <SearchableSelect
                    id="state"
                    options={stateDropdownOptions}
                    value={stateName}
                    onChange={(val) => {
                      setStateName(val);
                      clearFieldError('state');
                    }}
                    placeholder={`Select State in ${country}...`}
                    searchPlaceholder={`Search state in ${country}...`}
                    hasError={Boolean(fieldErrors.state)}
                  />
                  {fieldErrors.state && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.state}</p>
                  )}
                </div>

                {/* City */}
                <div>
                  <label htmlFor="city" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    City <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="city"
                    type="text"
                    required
                    placeholder="e.g. Chennai, Bengaluru, Coimbatore"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      clearFieldError('city');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('city')}`}
                  />
                  {fieldErrors.city && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.city}</p>
                  )}
                </div>

                {/* Customer Type */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Customer Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={customerType}
                    onChange={(e) => {
                      setCustomerType(e.target.value);
                      clearFieldError('customerType');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-white ${fieldBorderClass('customerType', 'bg-white')}`}
                  >
                    {customerTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.customerType && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.customerType}</p>
                  )}
                </div>
              </div>
            </div>

            {/* SECTION 2: SERVICE CATEGORY, REQUIRED SERVICE & PROJECT SPECIFICATIONS */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <span className="w-8 h-8 rounded-full bg-[#17283C] text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    Service &amp; Project Specifications
                  </h2>
                  <p className="text-xs text-[#5C6E82]">
                    Choose your Service Category, Required Service(s), and complete project specifications.
                  </p>
                </div>
              </div>

              {/* Service Category Cards */}
              <div>
                <label className="block text-xs font-semibold text-[#17283C] mb-2">
                  Service Category <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {SERVICE_CATEGORIES.map((cat) => {
                    const liveCount = dynamicServices.filter((s) => s.categoryId === cat.id).length;
                    const isSelected = activeCategoryProfile.categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectCategory(cat.name)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-[#20B6A3] bg-[#20B6A3]/10 ring-2 ring-[#20B6A3]/25'
                            : 'border-gray-200 bg-[#F7F5F0]/60 hover:bg-gray-100'
                        }`}
                      >
                        <span className="block text-xs font-bold text-[#17283C]">{cat.name}</span>
                        <span className="text-[10px] text-[#20B6A3] font-medium">
                          {liveCount} Services Available
                        </span>
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.selectedCategory && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.selectedCategory}</p>
                )}
              </div>

              {/* Required Service Multi-Select Checklist */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-[#17283C]">
                    Required Service(s) in {activeCategoryProfile.categoryName} ({selectedServices.length} Selected) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-[#20B6A3] font-medium">Select 1 or more</span>
                </div>

                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto p-2 border rounded-2xl ${
                    fieldErrors.selectedServices ? 'border-rose-400 bg-rose-50/30' : 'border-gray-100 bg-gray-50/50'
                  }`}
                >
                  {categoryServices.map((service) => {
                    const isChecked = selectedServices.includes(service.name);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => {
                          toggleService(service.name);
                          clearFieldError('selectedServices');
                        }}
                        className={`flex items-start gap-2 p-2.5 rounded-xl border text-left transition-all text-xs ${
                          isChecked
                            ? 'bg-white border-[#20B6A3] shadow-xs text-[#17283C] font-semibold'
                            : 'bg-white/80 border-gray-200 text-[#5C6E82] hover:border-gray-300'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 border ${
                            isChecked
                              ? 'bg-[#20B6A3] border-[#20B6A3] text-white'
                              : 'border-gray-300'
                          }`}
                        >
                          {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                        <span className="leading-snug">{service.name}</span>
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.selectedServices && (
                  <p className="text-[11px] text-rose-600 mt-1.5 font-medium">{fieldErrors.selectedServices}</p>
                )}
              </div>

              {/* Project Title & Quick Requirement Chips */}
              <div className="bg-[#F7F5F0]/80 rounded-2xl p-5 border border-[#20B6A3]/25 space-y-4">
                <div>
                  <span className="text-xs font-bold text-[#17283C] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#20B6A3]" />
                    <span>{activeCategoryProfile.helperTitle}</span>
                  </span>
                  <p className="text-[11px] text-[#5C6E82] mt-0.5">{activeCategoryProfile.helperDescription}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeCategoryProfile.requirementChips.map((chip) => {
                    const active = requirements.toLowerCase().includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleRequirementChip(chip)}
                        className={`text-[11px] font-semibold px-3 py-1.5 rounded-full border transition-all ${
                          active
                            ? 'bg-[#20B6A3] text-white border-[#20B6A3] shadow-xs'
                            : 'bg-white text-[#17283C] border-gray-200 hover:border-[#20B6A3]'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {chip}
                      </button>
                    );
                  })}
                </div>

                {/* Project Title */}
                <div>
                  <label htmlFor="projectTitle" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Project Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="projectTitle"
                    type="text"
                    required
                    placeholder={activeCategoryProfile.titlePlaceholder}
                    value={projectTitle}
                    onChange={(e) => {
                      setProjectTitle(e.target.value);
                      clearFieldError('projectTitle');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('projectTitle', 'bg-white')}`}
                  />
                  {fieldErrors.projectTitle && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.projectTitle}</p>
                  )}
                </div>

                {/* Project Description */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="projectDescription" className="block text-xs font-semibold text-[#17283C]">
                      Project Description <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-[#5C6E82]">{requirements.trim().length}/10 min chars</span>
                  </div>
                  <textarea
                    id="projectDescription"
                    required
                    rows={3}
                    placeholder={activeCategoryProfile.requirementsPlaceholder}
                    value={requirements}
                    onChange={(e) => {
                      setRequirements(e.target.value);
                      clearFieldError('requirements');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('requirements', 'bg-white')}`}
                  />
                  {fieldErrors.requirements && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.requirements}</p>
                  )}
                </div>
              </div>

              {/* Pages / Delivery Date / Style / Output Format — Always Visible */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="numberOfPages" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Number of Pages / Slides / Designs <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="numberOfPages"
                    type="text"
                    required
                    placeholder={activeCategoryProfile.pagesPlaceholder}
                    value={numberOfPages}
                    onChange={(e) => {
                      setNumberOfPages(e.target.value);
                      clearFieldError('numberOfPages');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('numberOfPages')}`}
                  />
                  {fieldErrors.numberOfPages && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.numberOfPages}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="expectedDelivery" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Delivery Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="expectedDelivery"
                    type="date"
                    required
                    min={todayIso}
                    value={expectedDelivery}
                    onChange={(e) => {
                      setExpectedDelivery(e.target.value);
                      clearFieldError('expectedDelivery');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('expectedDelivery', 'bg-white')}`}
                  />
                  {fieldErrors.expectedDelivery && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.expectedDelivery}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    {activeCategoryProfile.styleLabel} <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formattingStyle}
                    onChange={(e) => {
                      setFormattingStyle(e.target.value);
                      clearFieldError('formattingStyle');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-white cursor-pointer ${fieldBorderClass('formattingStyle', 'bg-white')}`}
                  >
                    {activeStyleOptions.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Preferred Output Format <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={preferredOutputFormat}
                    onChange={(e) => {
                      setPreferredOutputFormat(e.target.value);
                      clearFieldError('preferredOutputFormat');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-white cursor-pointer ${fieldBorderClass('preferredOutputFormat', 'bg-white')}`}
                  >
                    {activeOutputOptions.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION 3: REFERENCE FILES UPLOAD, ADDITIONAL REQUIREMENTS & REFERRAL SOURCE */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <span className="w-8 h-8 rounded-full bg-[#17283C] text-white text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    Reference Files, Additional Requirements &amp; Attribution
                  </h2>
                  <p className="text-xs text-[#5C6E82]">
                    Upload your reference documents or design assets and complete final submission details.
                  </p>
                </div>
              </div>

              {/* Reference Files Upload */}
              <div>
                <label className="block text-xs font-bold text-[#17283C] mb-2">
                  Reference Files Upload <span className="text-rose-500">*</span>
                </label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-[#17283C] flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#20B6A3]" />
                      <span>{activeCategoryProfile.primaryUploadTitle}</span>
                    </span>
                    <p className="text-[11px] text-[#5C6E82]">{activeCategoryProfile.primaryUploadDesc}</p>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleFileDrop(e, 'raw_content')}
                      className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all cursor-pointer relative ${
                        fieldErrors.files
                          ? 'border-rose-400 bg-rose-50/30'
                          : 'border-gray-200 hover:border-[#20B6A3] bg-[#F7F5F0]/50 hover:bg-[#20B6A3]/5'
                      }`}
                    >
                      <input
                        type="file"
                        multiple
                        accept=".doc,.docx,.pdf,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.png,.jpg,.jpeg"
                        onChange={(e) => handleFileBrowse(e, 'raw_content')}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <Upload className="w-6 h-6 text-[#20B6A3] mx-auto mb-1.5" />
                      <p className="text-xs font-semibold text-[#17283C]">
                        Drop project files or <span className="text-[#20B6A3] underline">Browse</span>
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">DOC, PDF, PPT, XLS, ZIP, Images &bull; Max 50MB</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-[#17283C] flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#F2A65A]" />
                      <span>{activeCategoryProfile.templateUploadTitle}</span>
                    </span>
                    <p className="text-[11px] text-[#5C6E82]">{activeCategoryProfile.templateUploadDesc}</p>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleFileDrop(e, 'reference_template')}
                      className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all cursor-pointer relative ${
                        fieldErrors.files
                          ? 'border-rose-400 bg-rose-50/30'
                          : 'border-gray-200 hover:border-[#F2A65A] bg-[#F7F5F0]/50 hover:bg-[#F2A65A]/5'
                      }`}
                    >
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileBrowse(e, 'reference_template')}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <Upload className="w-6 h-6 text-[#F2A65A] mx-auto mb-1.5" />
                      <p className="text-xs font-semibold text-[#17283C]">
                        Drop template/sample or <span className="text-[#F2A65A] underline">Browse</span>
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">PDF, DOCX, PPTX, JPG, PNG &bull; Max 50MB</p>
                    </div>
                  </div>
                </div>

                {fieldErrors.files && (
                  <p className="text-[11px] text-rose-600 mt-2 font-medium">{fieldErrors.files}</p>
                )}

                {stagedFiles.length > 0 && (
                  <div className="space-y-2 pt-4">
                    <span className="text-xs font-bold text-[#17283C] block">
                      Uploaded Files Ready ({stagedFiles.length})
                    </span>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {stagedFiles.map((sf) => (
                        <div
                          key={sf.id}
                          className="bg-gray-50 rounded-xl p-3 border border-gray-200 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <FileCheck className="w-4 h-4 text-[#20B6A3] shrink-0" />
                            <div className="truncate">
                              <span className="font-semibold text-[#17283C] truncate block">{sf.name}</span>
                              <span className="text-[10px] text-gray-500">
                                {formatFileSize(sf.size)} &bull; {sf.category.replace('_', ' ')}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeStagedFile(sf.id)}
                            className="text-gray-400 hover:text-rose-600 p-1 rounded-lg hover:bg-white transition-colors"
                            title="Remove file"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Additional Requirements */}
              <div>
                <label htmlFor="additionalInstructions" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                  Additional Requirements <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="additionalInstructions"
                  required
                  rows={2}
                  placeholder='e.g. Include plagiarism check, dark-mode responsive UI, or write "None"'
                  value={additionalInstructions}
                  onChange={(e) => {
                    setAdditionalInstructions(e.target.value);
                    clearFieldError('additionalInstructions');
                  }}
                  className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('additionalInstructions')}`}
                />
                {fieldErrors.additionalInstructions && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.additionalInstructions}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Mandatory Referral Source — Exact 11 Required Options, Always Visible */}
                <div>
                  <label htmlFor="referralSource" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    How did you find us? <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="referralSource"
                    required
                    value={referralSource}
                    onChange={(e) => {
                      setReferralSource(e.target.value);
                      clearFieldError('referralSource');
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-white cursor-pointer ${fieldBorderClass('referralSource', 'bg-white')}`}
                  >
                    <option value="">Select how you found us...</option>
                    {REFERRAL_SOURCE_OPTIONS.map((source) => (
                      <option key={source} value={source}>
                        {source}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.referralSource && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.referralSource}</p>
                  )}
                </div>

                {/* Expected Budget */}
                <div>
                  <label htmlFor="budget" className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Expected Budget <span className="text-gray-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    id="budget"
                    type="text"
                    placeholder="e.g. ₹1,500 – ₹5,000 or Flexible"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/40"
                  />
                </div>
              </div>

              {/* Optional Reference Drive / Cloud URL */}
              <div>
                <label htmlFor="referenceLinks" className="block text-xs font-semibold text-[#17283C] flex items-center gap-1.5 mb-1.5">
                  <Link2 className="w-3.5 h-3.5 text-gray-500" />
                  <span>Reference Drive / Figma / Cloud Link <span className="text-gray-400 font-normal">(Optional)</span></span>
                </label>
                <input
                  id="referenceLinks"
                  type="url"
                  placeholder="https://drive.google.com/... or https://www.figma.com/file/..."
                  value={referenceLinks}
                  onChange={(e) => {
                    setReferenceLinks(e.target.value);
                    clearFieldError('referenceLinks');
                  }}
                  className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm ${fieldBorderClass('referenceLinks')}`}
                />
                {fieldErrors.referenceLinks && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.referenceLinks}</p>
                )}
              </div>

              {/* Confirmation Checkbox */}
              <div className={fieldErrors.agreedToTerms ? 'p-3.5 rounded-xl bg-rose-50/40 border border-rose-300' : 'pt-2'}>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={agreedToTerms}
                    onChange={(e) => {
                      setAgreedToTerms(e.target.checked);
                      clearFieldError('agreedToTerms');
                    }}
                    className="mt-0.5 w-4 h-4 rounded text-[#20B6A3] focus:ring-[#20B6A3] border-gray-300 cursor-pointer"
                  />
                  <span className="text-xs text-[#263445] leading-relaxed select-none">
                    I confirm that all submitted information and uploaded files are accurate, and I agree to be contacted by Easy Way Documenting via phone, WhatsApp, or email. <span className="text-rose-500">*</span>
                  </span>
                </label>
                {fieldErrors.agreedToTerms && (
                  <p className="text-[11px] text-rose-600 mt-1.5 font-medium">{fieldErrors.agreedToTerms}</p>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="text-center pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto min-w-[300px] inline-flex items-center justify-center gap-3 bg-[#17283C] hover:bg-[#20B6A3] active:scale-95 text-white text-base font-bold px-10 py-4 rounded-2xl shadow-xl shadow-[#17283C]/20 hover:shadow-2xl hover:shadow-[#20B6A3]/30 hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none group"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    <span>Submitting Enquiry &amp; Files...</span>
                  </>
                ) : (
                  <>
                    <span>SUBMIT PROJECT ENQUIRY</span>
                    <Send className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
              <p className="text-[11px] text-[#5C6E82] mt-2.5">
                Saves securely in database and triggers instant operations alerts.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
export default Submit;
