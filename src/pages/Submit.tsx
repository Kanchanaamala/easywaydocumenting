import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SERVICE_CATEGORIES,
  type ServiceItem,
} from '../data/servicesData';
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
  normalizeWhatsAppPhone,
  EWD_WHATSAPP_NUMBER,
  EWD_DISPLAY_PHONE,
  EWD_ADMIN_EMAIL,
  type NotificationFileSummary,
} from '../lib/whatsapp';
import { dispatchSubmissionNotifications } from '../lib/notifications';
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
  ArrowRight,
  MessageCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Mail,
  ShieldCheck
} from 'lucide-react';

interface StagedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  category: 'raw_content' | 'reference_template' | 'additional_ref';
  progress: number;
}

export const Submit: React.FC = () => {
  const [searchParams] = useSearchParams();
  const preSelectedService = searchParams.get('service');
  const preSelectedCategory = searchParams.get('cat');

  // Dynamic Options state loaded from Supabase CMS / Admin settings
  const defaults = getDefaultConfigBundle();
  const [dynamicServices, setDynamicServices] = useState<ServiceItem[]>(defaults.services);
  const [customerTypes, setCustomerTypes] = useState<string[]>(defaults.customerTypes);
  const [formattingStyles, setFormattingStyles] = useState<string[]>(defaults.formattingStyles);
  const [outputFormats, setOutputFormats] = useState<string[]>(defaults.outputFormats);
  const [referralSources, setReferralSources] = useState<string[]>(defaults.referralSources);

  // Form State - Section A
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [customerType, setCustomerType] = useState<string>(defaults.customerTypes[0] || 'Student');

  // Form State - Section B
  const [selectedCategory, setSelectedCategory] = useState<string>(
    preSelectedCategory || 'Academic & Research Documentation'
  );
  const [selectedServices, setSelectedServices] = useState<string[]>(
    preSelectedService ? [preSelectedService] : []
  );

  // Form State - Section C
  const [projectTitle, setProjectTitle] = useState('');
  const [requirements, setRequirements] = useState('');
  const [numberOfPages, setNumberOfPages] = useState('');
  const [formattingStyle, setFormattingStyle] = useState<string>(defaults.formattingStyles[0] || 'IEEE');
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [preferredOutputFormat, setPreferredOutputFormat] = useState<string>(defaults.outputFormats[0] || 'PDF & DOCX');
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  // Form State - Section D (File Uploads)
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [referenceLinks, setReferenceLinks] = useState('');

  // Form State - Section E
  const [budget, setBudget] = useState('');
  const [referralSource, setReferralSource] = useState<string>(() => referralSources[0] || 'College');
  const [additionalComments, setAdditionalComments] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Status & Submission States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [generatedEnquiryId, setGeneratedEnquiryId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  // WhatsApp & Email Notification States
  const [autoOpenWhatsApp, setAutoOpenWhatsApp] = useState(true);
  const [generatedWhatsAppUrl, setGeneratedWhatsAppUrl] = useState('');
  const [whatsAppMsgText, setWhatsAppMsgText] = useState('');
  const [copiedWhatsAppMsg, setCopiedWhatsAppMsg] = useState(false);
  const [showMsgPreview, setShowMsgPreview] = useState(false);
  const [notificationEmail, setNotificationEmail] = useState<string>(
    defaults.notificationSettings?.email || EWD_ADMIN_EMAIL
  );
  const [notificationWhatsApp, setNotificationWhatsApp] = useState<string>(
    defaults.notificationSettings?.whatsappNumber || EWD_WHATSAPP_NUMBER
  );
  const [emailSentStatus, setEmailSentStatus] = useState<'idle' | 'sending' | 'sent' | 'fallback'>('idle');
  const [whatsappApiSent, setWhatsappApiSent] = useState(false);

  const activeWhatsAppDisplay =
    normalizeWhatsAppPhone(notificationWhatsApp) === EWD_WHATSAPP_NUMBER
      ? EWD_DISPLAY_PHONE
      : `+${normalizeWhatsAppPhone(notificationWhatsApp)}`;

  // Load live dynamic options from Supabase (and stay synced with Admin edits)
  useEffect(() => {
    return subscribeDynamicConfig((cfg) => {
      setDynamicServices(cfg.services);
      setCustomerTypes(cfg.customerTypes);
      setFormattingStyles(cfg.formattingStyles);
      setOutputFormats(cfg.outputFormats);
      setReferralSources(cfg.referralSources);
      if (cfg.notificationSettings?.email) {
        setNotificationEmail(cfg.notificationSettings.email);
      }
      if (cfg.notificationSettings?.whatsappNumber) {
        setNotificationWhatsApp(cfg.notificationSettings.whatsappNumber);
      }
      if (cfg.customerTypes.length > 0) setCustomerType((prev) => (cfg.customerTypes.includes(prev) ? prev : cfg.customerTypes[0]));
      if (cfg.formattingStyles.length > 0) setFormattingStyle((prev) => (cfg.formattingStyles.includes(prev) ? prev : cfg.formattingStyles[0]));
      if (cfg.outputFormats.length > 0) setPreferredOutputFormat((prev) => (cfg.outputFormats.includes(prev) ? prev : cfg.outputFormats[0]));
      if (cfg.referralSources.length > 0) setReferralSource((prev) => (cfg.referralSources.includes(prev) ? prev : cfg.referralSources[0]));
    });
  }, []);

  // Pre-fill handling from URL parameters
  useEffect(() => {
    if (preSelectedService && !selectedServices.includes(preSelectedService)) {
      setSelectedServices((prev) => [...prev, preSelectedService]);
    }
    if (preSelectedCategory) {
      const matchedCat = SERVICE_CATEGORIES.find(
        (c) =>
          c.name.toLowerCase() === preSelectedCategory.toLowerCase() ||
          c.id.toLowerCase() === preSelectedCategory.toLowerCase()
      );
      setSelectedCategory(matchedCat ? matchedCat.name : preSelectedCategory);
    }
  }, [preSelectedService, preSelectedCategory]);

  // Current category's available dynamic services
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

  // Drag and Drop file staging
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
    const newStaged: StagedFile[] = [];

    files.forEach((file) => {
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        alert(`File "${file.name}" exceeds the maximum limit of ${MAX_SIZE_MB}MB.`);
        return;
      }

      const item: StagedFile = {
        id: `STG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        category,
        progress: 100, // Instant local stage
      };
      newStaged.push(item);
    });

    setStagedFiles((prev) => [...prev, ...newStaged]);
  };

  const removeStagedFile = (id: string) => {
    setStagedFiles(stagedFiles.filter((f) => f.id !== id));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const failValidation = (message: string) => {
    setErrorMessage(message);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  // Form submission handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    // Validation checks
    if (!fullName.trim()) {
      failValidation('Please enter your full name in Section A.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      failValidation('Please provide a valid email address in Section A.');
      return;
    }
    if (!phone.trim()) {
      failValidation('Please enter your WhatsApp / Mobile number in Section A.');
      return;
    }
    if (selectedServices.length === 0) {
      failValidation('Please select at least one service in Section B.');
      return;
    }
    if (!projectTitle.trim()) {
      failValidation('Please provide your Project or Document Title in Section C.');
      return;
    }
    if (!requirements.trim()) {
      failValidation('Please describe your requirements in Section C.');
      return;
    }
    if (!agreedToTerms) {
      failValidation('Please accept the confirmation checkbox before submitting.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Map staged files to storage record
      const uploadedRecords: UploadedFileRecord[] = stagedFiles.map((sf) => ({
        id: sf.id,
        enquiryId: '', // populated in storage
        fileName: sf.name,
        fileSize: sf.size,
        fileType: sf.type,
        fileCategory: sf.category,
        uploadedAt: new Date().toISOString(),
      }));

      const enquiryData = {
        customerId: `CUST-${Date.now().toString().slice(-4)}`,
        customer: {
          id: `CUST-${Date.now().toString().slice(-4)}`,
          name: fullName,
          email,
          phone,
          organization: organization || undefined,
          customerType: customerType as any,
          createdAt: new Date().toISOString(),
        },
        selectedCategory,
        selectedServices,
        projectTitle,
        requirements,
        numberOfPages: numberOfPages || undefined,
        formattingStyle,
        expectedDelivery: expectedDelivery || 'Flexible / As soon as possible',
        preferredOutputFormat,
        additionalInstructions: additionalInstructions || undefined,
        referenceLinks: referenceLinks || undefined,
        budget: budget || undefined,
        referralSource,
        files: uploadedRecords,
      };

      const result = await saveProjectEnquiry(
        enquiryData,
        stagedFiles.map((sf) => ({
          id: sf.id,
          file: sf.file,
          name: sf.name,
          size: sf.size,
          type: sf.type,
          category: sf.category,
        }))
      );

      if (result.success && result.enquiryId) {
        setGeneratedEnquiryId(result.enquiryId);
        setSubmissionSuccess(true);
        setEmailSentStatus('sending');
        setWhatsappApiSent(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        const targetWhatsApp = normalizeWhatsAppPhone(notificationWhatsApp || EWD_WHATSAPP_NUMBER);
        const targetEmail = (notificationEmail || EWD_ADMIN_EMAIL).trim() || EWD_ADMIN_EMAIL;
        const adminLink = `${window.location.origin}/admin?enquiry=${result.enquiryId}`;
        const fileSummaries: NotificationFileSummary[] = uploadedRecords.map((f) => ({
          fileName: f.fileName,
          fileSize: f.fileSize,
          fileCategory: f.fileCategory,
          storagePath: f.storagePath,
        }));

        // Build WhatsApp & Email Notification Payload (with uploaded files + admin deep-link)
        const waPayload = {
          enquiryId: result.enquiryId,
          customerName: fullName,
          customerPhone: phone,
          customerEmail: email,
          organization: organization || undefined,
          customerType,
          selectedCategory,
          selectedServices,
          projectTitle,
          formattingStyle,
          preferredOutputFormat,
          expectedDelivery: expectedDelivery || 'Flexible / As soon as possible',
          budget: budget || undefined,
          numberOfPages: numberOfPages || undefined,
          referenceLinks: referenceLinks || undefined,
          filesCount: stagedFiles.length,
          files: fileSummaries,
          adminLink,
          requirements,
          additionalInstructions: additionalInstructions || undefined,
        };

        const waText = generateEnquiryWhatsAppMessage(waPayload);
        const waUrl = buildWhatsAppUrl(targetWhatsApp, waText);
        setWhatsAppMsgText(waText);
        setGeneratedWhatsAppUrl(waUrl);

        // Trigger celebratory confetti
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#20B6A3', '#17283C', '#25D366'],
        });

        // Dispatch direct Email & background API WhatsApp notification
        dispatchSubmissionNotifications(waPayload, {
          targetEmail,
          targetWhatsApp,
        }).then((status) => {
          setEmailSentStatus(status.emailSent ? 'sent' : 'fallback');
          setWhatsappApiSent(status.whatsappApiSent);
        });

        // Auto-launch WhatsApp Web/App with all details pre-filled
        if (autoOpenWhatsApp) {
          setTimeout(() => {
            window.open(waUrl, '_blank');
          }, 600);
        }
      } else {
        failValidation(result.error || 'Failed to submit enquiry. Please try again.');
      }
    } catch (err: any) {
      failValidation(err.message || 'An unexpected error occurred.');
    } finally {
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

  const copyWhatsAppMessage = () => {
    if (whatsAppMsgText) {
      navigator.clipboard.writeText(whatsAppMsgText);
      setCopiedWhatsAppMsg(true);
      setTimeout(() => setCopiedWhatsAppMsg(false), 2500);
    }
  };

  const progressSteps = [
    { id: 'A', label: 'Contact Info', done: Boolean(fullName.trim() && email.includes('@') && phone.trim()) },
    { id: 'B', label: 'Services', done: selectedServices.length > 0 },
    { id: 'C', label: 'Requirements', done: Boolean(projectTitle.trim() && requirements.trim()) },
    { id: 'D', label: stagedFiles.length > 0 ? `Files (${stagedFiles.length})` : 'Files (Optional)', done: stagedFiles.length > 0 || Boolean(referenceLinks.trim()) },
    { id: 'E', label: 'Confirm', done: agreedToTerms },
  ];

  const completedRequiredCount =
    (progressSteps[0].done ? 1 : 0) +
    (progressSteps[1].done ? 1 : 0) +
    (progressSteps[2].done ? 1 : 0) +
    (progressSteps[4].done ? 1 : 0);

  const backupMailtoHref = `mailto:${encodeURIComponent(notificationEmail || EWD_ADMIN_EMAIL)}?subject=${encodeURIComponent(
    `New Enquiry ${generatedEnquiryId}: ${projectTitle}`
  )}&body=${encodeURIComponent(whatsAppMsgText)}`;

  return (
    <div className="space-y-12 pb-24">
      {/* Page Header */}
      <section className="bg-[#17283C] text-white py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1 rounded-full">
            Project Submission Form
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-['Poppins',sans-serif] tracking-tight">
            Submit Your Project Enquiry
          </h1>
          <p className="text-gray-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Provide your requirements, upload raw drafts and reference guidelines. Our technical documentation and design specialists review every submission within hours.
          </p>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {submissionSuccess ? (
          /* SUCCESS STATE RECEIPT */
          <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-2xl border border-gray-100 text-center space-y-8 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">
                Submission Confirmed
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold font-['Poppins',sans-serif] text-[#17283C]">
                Thank You, {fullName}!
              </h2>
              <p className="text-sm sm:text-base text-[#5C6E82] max-w-xl mx-auto">
                Your project enquiry and files have been securely recorded in our database. An acknowledgement receipt has been prepared.
              </p>
            </div>

            {/* Generated Unique Enquiry ID Card */}
            <div className="bg-[#F7F5F0] rounded-2xl p-6 border border-gray-200/80 max-w-md mx-auto space-y-3">
              <span className="text-xs font-bold text-[#5C6E82] uppercase tracking-wider block">
                Your Unique Project Enquiry ID
              </span>
              <div className="flex items-center justify-center gap-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#17283C] font-mono tracking-wider">
                  {generatedEnquiryId}
                </span>
                <button
                  onClick={copyEnquiryId}
                  className="p-2 hover:bg-white rounded-lg transition-colors text-gray-500 hover:text-[#17283C]"
                  title="Copy Enquiry ID"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
              {copiedId && (
                <span className="text-xs text-emerald-600 font-semibold block animate-pulse">
                  Copied to clipboard!
                </span>
              )}
            </div>

            {/* Live Notification & Cloud Status Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-xl mx-auto">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Saved in Cloud DB</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                <FileCheck className="w-3.5 h-3.5" />
                <span>{stagedFiles.length} File(s) Uploaded</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
                  emailSentStatus === 'sent'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : emailSentStatus === 'sending'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>
                  {emailSentStatus === 'sent'
                    ? `Email Sent to ${notificationEmail}`
                    : emailSentStatus === 'sending'
                    ? `Sending Email to ${notificationEmail}...`
                    : `Email Backup Ready (${notificationEmail})`}
                </span>
              </span>
              {whatsappApiSent && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp API Alert Sent</span>
                </span>
              )}
            </div>

            {/* Summary Details */}
            <div className="text-left bg-gray-50 rounded-2xl p-6 border border-gray-100 max-w-md mx-auto space-y-2 text-xs">
              <div className="flex justify-between border-b border-gray-200/60 pb-2">
                <span className="text-gray-500">Project Title:</span>
                <span className="font-semibold text-[#17283C] text-right truncate max-w-[200px]">{projectTitle}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200/60 pb-2">
                <span className="text-gray-500">Selected Category:</span>
                <span className="font-semibold text-[#17283C]">{selectedCategory}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200/60 pb-2">
                <span className="text-gray-500">Services ({selectedServices.length}):</span>
                <span className="font-semibold text-[#17283C] text-right truncate max-w-[200px]">{selectedServices.join(', ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Uploaded Files:</span>
                <span className="font-semibold text-[#20B6A3]">{stagedFiles.length} Attachment(s)</span>
              </div>
            </div>

            {/* DIRECT WHATSAPP & EMAIL NOTIFICATION DESK */}
            <div className="bg-gradient-to-br from-[#128C7E]/10 via-[#25D366]/10 to-[#128C7E]/5 rounded-3xl p-6 sm:p-8 border-2 border-[#25D366]/40 max-w-xl mx-auto space-y-4 text-center">
              <div className="inline-flex items-center gap-2 bg-[#25D366] text-white px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm">
                <MessageCircle className="w-3.5 h-3.5 fill-current" />
                <span>Direct WhatsApp &amp; Email Notification Desk</span>
              </div>

              <div className="space-y-1">
                <h3 className="text-lg sm:text-xl font-bold font-['Poppins',sans-serif] text-[#17283C]">
                  Send Your Project Directly to WhatsApp
                </h3>
                <p className="text-xs text-[#5C6E82] max-w-md mx-auto">
                  Our official desk (<strong>{activeWhatsAppDisplay}</strong> &bull; <strong>{notificationEmail}</strong>) receives all your specs and uploaded file details for rapid quotation.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={generatedWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#25D366] hover:bg-[#20ba5a] text-white font-extrabold text-sm px-6 py-3.5 rounded-2xl shadow-lg shadow-[#25D366]/30 hover:scale-105 active:scale-95 transition-all"
                >
                  <MessageCircle className="w-5 h-5 fill-current" />
                  <span>Send to WhatsApp ({activeWhatsAppDisplay})</span>
                  <ExternalLink className="w-4 h-4" />
                </a>

                <a
                  href={backupMailtoHref}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#17283C] hover:bg-[#20B6A3] text-white font-semibold text-xs px-5 py-3.5 rounded-2xl transition-colors shadow-sm"
                >
                  <Mail className="w-4 h-4" />
                  <span>Send via Email App</span>
                </a>

                <button
                  type="button"
                  onClick={copyWhatsAppMessage}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-50 border border-gray-200 text-[#17283C] font-semibold text-xs px-5 py-3.5 rounded-2xl transition-colors shadow-sm"
                >
                  {copiedWhatsAppMsg ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-700 font-bold">Message Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-gray-400" />
                      <span>Copy Full Message</span>
                    </>
                  )}
                </button>
              </div>

              {/* Message Preview Accordion */}
              <div className="pt-2 text-left">
                <button
                  type="button"
                  onClick={() => setShowMsgPreview(!showMsgPreview)}
                  className="text-[11px] text-[#5C6E82] hover:text-[#17283C] font-semibold flex items-center justify-center gap-1 mx-auto"
                >
                  <span>{showMsgPreview ? 'Hide' : 'View'} pre-formatted WhatsApp text preview</span>
                  {showMsgPreview ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showMsgPreview && (
                  <pre className="mt-3 p-4 bg-white rounded-xl border border-gray-200 text-[11px] font-mono text-gray-700 whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed shadow-inner">
                    {whatsAppMsgText}
                  </pre>
                )}
              </div>
            </div>

            {/* Fast Next Steps */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => {
                  setSubmissionSuccess(false);
                  setStagedFiles([]);
                  setProjectTitle('');
                  setRequirements('');
                  setSelectedServices([]);
                }}
                className="w-full sm:w-auto px-6 py-3 border border-gray-300 rounded-xl text-xs font-semibold text-[#17283C] hover:bg-gray-100 transition-colors"
              >
                Submit Another Project
              </button>
            </div>
          </div>
        ) : (
          /* MULTI-SECTION FORM */
          <form onSubmit={handleSubmit} className="space-y-10">

            {/* User-Friendly Step Progress Bar */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#17283C] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#20B6A3]" />
                  <span>Quick Project Submission Steps</span>
                </span>
                <span className="font-semibold text-[#20B6A3]">
                  {completedRequiredCount}/4 Required Sections Ready
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {progressSteps.map((step) => (
                  <div
                    key={step.id}
                    className={`rounded-xl px-2 py-2 text-center border transition-all ${
                      step.done
                        ? 'bg-[#20B6A3]/10 border-[#20B6A3]/40 text-[#17283C]'
                        : 'bg-gray-50 border-gray-200/70 text-gray-500'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-[11px] font-bold">
                      {step.done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#20B6A3] shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-gray-200 text-[10px] inline-flex items-center justify-center font-bold shrink-0">
                          {step.id}
                        </span>
                      )}
                      <span className="hidden sm:inline truncate">{step.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Error Banner if any */}
            {errorMessage && (
              <div
                id="submit-error-banner"
                className="bg-rose-50 border-2 border-rose-200 text-rose-700 px-5 py-4 rounded-2xl flex items-center gap-3 text-sm animate-in fade-in"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* SECTION A: Customer Information */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <span className="w-8 h-8 rounded-full bg-[#17283C] text-white text-xs font-bold flex items-center justify-center">
                  A
                </span>
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    Customer Information
                  </h2>
                  <p className="text-xs text-[#5C6E82]">
                    Please provide your contact details so we can send quotations and project updates.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Rajesh Kumar / Sneha Reddy"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/40"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. yourname@university.edu / gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/40"
                  />
                </div>

                {/* WhatsApp / Mobile Number */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    WhatsApp / Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 98842 15538"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/40"
                  />
                  <span className="text-[10px] text-[#5C6E82] mt-1 block">
                    We use this for quick quotation delivery &amp; preview confirmations.
                  </span>
                </div>

                {/* College / Organization */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    College / University / Organization <span className="text-gray-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. IIT Madras, Anna University, Tech Corp"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/40"
                  />
                </div>
              </div>

              {/* Customer Type Selector (DYNAMIC from Admin Panel) */}
              <div>
                <label className="block text-xs font-semibold text-[#17283C] mb-2">
                  Customer Type <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {customerTypes.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setCustomerType(type)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all text-center ${
                        customerType === type
                          ? 'bg-[#17283C] text-white border-[#17283C] shadow-sm'
                          : 'bg-[#F7F5F0] text-[#5C6E82] border-transparent hover:border-gray-300'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* SECTION B: Select Your Service (DYNAMIC from Admin Panel) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <span className="w-8 h-8 rounded-full bg-[#17283C] text-white text-xs font-bold flex items-center justify-center">
                  B
                </span>
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    Select Your Service
                  </h2>
                  <p className="text-xs text-[#5C6E82]">
                    Choose the primary category and check all services required for this project.
                  </p>
                </div>
              </div>

              {/* Main Categories Tabs */}
              <div>
                <label className="block text-xs font-semibold text-[#17283C] mb-2">
                  Main Service Category
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {SERVICE_CATEGORIES.map((cat) => {
                    const liveCount = dynamicServices.filter((s) => s.categoryId === cat.id).length;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.name)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          selectedCategory === cat.name
                            ? 'border-[#20B6A3] bg-[#20B6A3]/5 ring-2 ring-[#20B6A3]/20'
                            : 'border-gray-200 bg-[#F7F5F0]/60 hover:bg-gray-100'
                        }`}
                      >
                        <span className="block text-xs font-bold text-[#17283C]">{cat.name}</span>
                        <span className="text-[10px] text-[#20B6A3] font-medium">
                          {liveCount} Specialized Services
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Corresponding Dynamic Services Checklist */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-[#17283C]">
                    Available Services in {selectedCategory} ({selectedServices.length} Selected)
                  </label>
                  <span className="text-[11px] text-[#20B6A3] font-medium">
                    Multiple selections allowed
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto p-1.5 border border-gray-100 rounded-2xl bg-gray-50/50">
                  {categoryServices.map((service) => {
                    const isChecked = selectedServices.includes(service.name);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => toggleService(service.name)}
                        className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all text-xs ${
                          isChecked
                            ? 'bg-white border-[#20B6A3] shadow-sm text-[#17283C] font-semibold'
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
              </div>
            </div>

            {/* SECTION C: Project Requirements (DYNAMIC Dropdowns from Admin Panel) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <span className="w-8 h-8 rounded-full bg-[#17283C] text-white text-xs font-bold flex items-center justify-center">
                  C
                </span>
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    Project Requirements
                  </h2>
                  <p className="text-xs text-[#5C6E82]">
                    Specify title, formatting standard, timeline, and output preferences.
                  </p>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                  Project / Document Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Design of High Efficiency Solar Inverter / National Symposium Poster Design"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/40"
                />
              </div>

              {/* Requirements Description */}
              <div>
                <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                  Brief Description of Your Requirements <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Provide any specific guidelines, target journal/conference, page counts, equations, theme colors, or key reviewer remarks..."
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {/* Number of Pages */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Number of Pages / Screens <span className="text-gray-400 font-normal">(if applicable)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 8 pages, 150 pages, 5 screens"
                    value={numberOfPages}
                    onChange={(e) => setNumberOfPages(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-[#F7F5F0]/40"
                  />
                </div>

                {/* Formatting Style (DYNAMIC from Admin Panel) */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Required Formatting Style
                  </label>
                  <select
                    value={formattingStyle}
                    onChange={(e) => setFormattingStyle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-white cursor-pointer"
                  >
                    {formattingStyles.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Expected Delivery Date */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Expected Delivery Date
                  </label>
                  <input
                    type="date"
                    value={expectedDelivery}
                    onChange={(e) => setExpectedDelivery(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Preferred Output Format (DYNAMIC from Admin Panel) */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Preferred Output Format
                  </label>
                  <select
                    value={preferredOutputFormat}
                    onChange={(e) => setPreferredOutputFormat(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-white cursor-pointer"
                  >
                    {outputFormats.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Additional Instructions */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Additional Instructions <span className="text-gray-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Include preliminary roman pages, double-sided margins"
                    value={additionalInstructions}
                    onChange={(e) => setAdditionalInstructions(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-[#F7F5F0]/40"
                  />
                </div>
              </div>
            </div>

            {/* SECTION D: File Uploads */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <span className="w-8 h-8 rounded-full bg-[#17283C] text-white text-xs font-bold flex items-center justify-center">
                  D
                </span>
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    File Uploads &amp; Reference Materials
                  </h2>
                  <p className="text-xs text-[#5C6E82]">
                    Drag and drop or browse your raw documents, university templates, and design references.
                  </p>
                </div>
              </div>

              {/* 1. Upload Raw Content */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#17283C] flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#20B6A3]" />
                    <span>1. Upload Raw Content</span>
                  </label>
                  <span className="text-[10px] text-gray-400">DOC, DOCX, PDF, PPT, PPTX, XLS, XLSX, TXT</span>
                </div>
                <p className="text-[11px] text-[#5C6E82]">
                  Upload your original document, research paper draft, project report, or content that needs formatting.
                </p>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleFileDrop(e, 'raw_content')}
                  className="border-2 border-dashed border-gray-200 hover:border-[#20B6A3] bg-[#F7F5F0]/50 hover:bg-[#20B6A3]/5 rounded-2xl p-6 text-center transition-all cursor-pointer relative"
                >
                  <input
                    type="file"
                    multiple
                    accept=".doc,.docx,.pdf,.ppt,.pptx,.xls,.xlsx,.txt"
                    onChange={(e) => handleFileBrowse(e, 'raw_content')}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className="w-8 h-8 text-[#20B6A3] mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#17283C]">
                    Drag &amp; drop your raw draft here, or <span className="text-[#20B6A3] underline">Browse files</span>
                  </p>
                  <p className="text-[10px] text-gray-400 mt-1">Maximum file size: 50MB</p>
                </div>
              </div>

              {/* 2. Upload Reference Template */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#17283C] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#F2A65A]" />
                    <span>2. Upload Reference Template</span>
                  </label>
                  <span className="text-[10px] text-gray-400">PDF, DOC, DOCX, PPT, PPTX, JPG, PNG</span>
                </div>
                <p className="text-[11px] text-[#5C6E82]">
                  Upload the university format, senior’s project report, journal template or sample document you want us to follow.
                </p>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleFileDrop(e, 'reference_template')}
                  className="border-2 border-dashed border-gray-200 hover:border-[#F2A65A] bg-[#F7F5F0]/50 hover:bg-[#F2A65A]/5 rounded-2xl p-6 text-center transition-all cursor-pointer relative"
                >
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileBrowse(e, 'reference_template')}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className="w-8 h-8 text-[#F2A65A] mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#17283C]">
                    Drag &amp; drop template file here, or <span className="text-[#F2A65A] underline">Browse files</span>
                  </p>
                  <p className="text-[10px] text-gray-400 mt-1">IEEE, Springer, or College Template guideline document</p>
                </div>
              </div>

              {/* 3. Upload Additional Reference Files */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#17283C] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#20B6A3]" />
                    <span>3. Upload Additional Reference Files (Multiple Files Allowed)</span>
                  </label>
                  <span className="text-[10px] text-gray-400">Images, Screenshots, Datasets, ZIP</span>
                </div>
                <p className="text-[11px] text-[#5C6E82]">
                  Upload screenshots, sample designs, high-res figures, sponsor logos, or other supporting assets.
                </p>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleFileDrop(e, 'additional_ref')}
                  className="border-2 border-dashed border-gray-200 hover:border-[#20B6A3] bg-[#F7F5F0]/50 hover:bg-[#20B6A3]/5 rounded-2xl p-6 text-center transition-all cursor-pointer relative"
                >
                  <input
                    type="file"
                    multiple
                    onChange={(e) => handleFileBrowse(e, 'additional_ref')}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#17283C]">
                    Drag &amp; drop additional references, or <span className="text-[#20B6A3] underline">Browse files</span>
                  </p>
                </div>
              </div>

              {/* Display Uploaded/Staged Files List with size, category, and removal */}
              {stagedFiles.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-gray-100">
                  <span className="text-xs font-bold text-[#17283C] block">
                    Staged Files Ready For Submission ({stagedFiles.length})
                  </span>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {stagedFiles.map((sf) => (
                      <div
                        key={sf.id}
                        className="bg-white rounded-xl p-3 border border-gray-200 shadow-sm flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <FileCheck className="w-4 h-4 text-[#20B6A3] shrink-0" />
                          <div className="truncate">
                            <span className="font-semibold text-[#17283C] truncate block">{sf.name}</span>
                            <div className="flex items-center gap-2 text-[10px] text-gray-400">
                              <span>{formatFileSize(sf.size)}</span>
                              <span>•</span>
                              <span className="capitalize text-[#20B6A3]">{sf.category.replace('_', ' ')}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeStagedFile(sf.id)}
                          className="text-gray-400 hover:text-rose-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
                          title="Remove file"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Reference File Links */}
              <div className="pt-2">
                <label className="text-xs font-bold text-[#17283C] flex items-center gap-2 mb-1.5">
                  <Link2 className="w-4 h-4 text-gray-500" />
                  <span>4. Reference File Links (Google Drive, Docs, Figma, OneDrive)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/drive/folders/... or https://www.figma.com/file/..."
                  value={referenceLinks}
                  onChange={(e) => setReferenceLinks(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-[#F7F5F0]/40"
                />
                <span className="text-[10px] text-gray-400 mt-1 block">
                  Ensure access permissions are set to "Anyone with the link can view".
                </span>
              </div>
            </div>

            {/* SECTION E: Additional Details */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <span className="w-8 h-8 rounded-full bg-[#17283C] text-white text-xs font-bold flex items-center justify-center">
                  E
                </span>
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    Additional Details
                  </h2>
                  <p className="text-xs text-[#5C6E82]">
                    Optional budget notes and referral confirmation.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Expected Budget */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Expected Budget <span className="text-gray-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹1,500 – ₹3,000 / Flexible"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-[#F7F5F0]/40"
                  />
                </div>

                {/* How did you find us? (DYNAMIC from Admin Panel) */}
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    How did you find us?
                  </label>
                  <select
                    value={referralSource}
                    onChange={(e) => setReferralSource(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-white cursor-pointer"
                  >
                    {referralSources.map((source) => (
                      <option key={source} value={source}>
                        {source}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Additional Comments */}
              <div>
                <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                  Additional Comments <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="Any extra preferences or notes for our team..."
                  value={additionalComments}
                  onChange={(e) => setAdditionalComments(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-[#F7F5F0]/40"
                />
              </div>

              {/* WhatsApp & Email Instant Notification Checkbox */}
              <div className="pt-3 border-t border-gray-100 bg-emerald-50/60 p-4 rounded-2xl border border-emerald-100">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoOpenWhatsApp}
                    onChange={(e) => setAutoOpenWhatsApp(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-[#25D366] focus:ring-[#25D366] border-gray-300 cursor-pointer"
                  />
                  <div className="text-xs text-[#17283C] select-none">
                    <span className="font-bold flex items-center gap-1.5 text-emerald-900">
                      <MessageCircle className="w-4 h-4 text-[#25D366] fill-current" />
                      <span>Instant WhatsApp &amp; Email Notification ({activeWhatsAppDisplay})</span>
                    </span>
                    <span className="text-[11px] text-gray-600 block mt-0.5">
                      Automatically emails {notificationEmail} and opens WhatsApp with your complete project specs &amp; uploaded file summary for rapid confirmation.
                    </span>
                  </div>
                </label>
              </div>

              {/* Confirmation Checkbox */}
              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-[#20B6A3] focus:ring-[#20B6A3] border-gray-300 cursor-pointer"
                  />
                  <span className="text-xs text-[#263445] leading-relaxed select-none">
                    I confirm that the information and files submitted are correct, and I agree to be contacted regarding my enquiry.
                  </span>
                </label>
              </div>
            </div>

            {/* FORM SUBMISSION BUTTON */}
            <div className="text-center pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto min-w-[280px] inline-flex items-center justify-center gap-3 bg-[#17283C] hover:bg-[#20B6A3] active:scale-95 text-white text-base font-bold px-10 py-4 rounded-2xl shadow-xl shadow-[#17283C]/20 hover:shadow-2xl hover:shadow-[#20B6A3]/30 hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none group"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    <span>Saving Enquiry &amp; Files...</span>
                  </>
                ) : (
                  <>
                    <span>SUBMIT PROJECT ENQUIRY</span>
                    <Send className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
              <p className="text-[11px] text-[#5C6E82] mt-3">
                Generates instant tracking Enquiry ID. Data is saved persistently to our database.
              </p>
            </div>

          </form>
        )}
      </div>
    </div>
  );
};
export default Submit;
