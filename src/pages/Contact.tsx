import React, { useState, useEffect } from 'react';
import {
  Phone,
  Mail,
  Send,
  ExternalLink,
  MessageCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { saveContactMessage } from '../lib/storage';
import { isValidEmail, isValidName, isValidPhone } from '../lib/validation';
import { trackEvent } from '../lib/analytics';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

export const Contact: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceOfInterest, setServiceOfInterest] = useState('Academic Documentation Formatting');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    void trackEvent('contact_section_view', {
      buttonId: 'contact_page',
      dedupKey: `contact_section_view:contact:${new Date().toISOString().slice(0, 13)}`,
    });
  }, []);

  const clearFieldError = (field: string) => {
    setSubmitError('');
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!name.trim()) {
      errors.name = 'Please enter your name.';
    } else if (!isValidName(name)) {
      errors.name = 'Name must be at least 2 characters and contain letters.';
    }

    if (!email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!isValidEmail(email)) {
      errors.email = 'Please enter a valid email address (e.g. name@domain.com).';
    }

    if (!phone.trim()) {
      errors.phone = 'Please enter your WhatsApp or phone number.';
    } else if (!isValidPhone(phone)) {
      errors.phone = 'Please enter a valid 10 to 15 digit phone number.';
    }

    if (!serviceOfInterest.trim()) {
      errors.serviceOfInterest = 'Please choose an area of interest.';
    }

    if (!message.trim()) {
      errors.message = 'Please enter your message or project query.';
    } else if (message.trim().length < 10) {
      errors.message = 'Please provide at least 10 characters describing your query.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError('Please fix the highlighted fields below before sending.');
      return;
    }

    setFieldErrors({});
    setSubmitError('');
    setIsSubmitting(true);
    const result = await saveContactMessage({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      serviceOfInterest,
      message: message.trim(),
    });

    setIsSubmitting(false);
    if (result.success) {
      setSubmitted(true);
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#20B6A3', '#17283C'],
      });
    } else {
      setSubmitError(result.error || 'Could not send your message. Please try again or reach us on WhatsApp.');
    }
  };

  return (
    <div className="space-y-16 pb-20">
      {/* Header */}
      <section className="bg-[#17283C] text-white py-14 sm:py-16 text-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto space-y-3">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full">
              Direct Assistance
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-['Poppins',sans-serif] tracking-tight">
              Let's Make Your Next Project Professional.
            </h1>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
              Have questions about formatting styles, pricing, or turnaround times? Reach out directly via WhatsApp, Phone, Email, Instagram, or Telegram.
            </p>
          </div>
        </div>
      </section>

      {/* Main Grid: Channels & Form */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Left Column: Direct Communication Cards (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">
                Official Contact Directory
              </span>
              <h2 className="text-2xl font-bold font-['Poppins',sans-serif] text-[#17283C] mt-1">
                Easy Way Documenting
              </h2>
              <p className="text-xs text-[#5C6E82] mt-1">
                Your Ideas. Our Expertise. Perfectly Presented.
              </p>
            </div>

            {/* Direct Channel Cards */}
            <div className="space-y-3.5">
              
              {/* WhatsApp Card */}
              <a
                href="https://wa.me/919884215538"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void trackEvent('whatsapp_enquiry_click', { buttonId: 'contact_whatsapp_card' })}
                className="bg-white rounded-2xl p-5 border border-emerald-100 hover:border-emerald-400 shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <MessageCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#17283C]">WhatsApp Enquiry</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    </div>
                    <span className="text-sm font-semibold text-[#17283C] block">+91 98842 15538</span>
                    <span className="text-[11px] text-[#5C6E82]">Instant response for quotes &amp; files</span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-emerald-600" />
              </a>

              {/* Click-to-call Card */}
              <a
                href="tel:+919884215538"
                onClick={() => void trackEvent('phone_click', { buttonId: 'contact_phone_card' })}
                className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-[#17283C] shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#17283C]/5 text-[#17283C] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Phone className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#17283C] block">Direct Phone Call</span>
                    <span className="text-sm font-semibold text-[#17283C] block">+91 98842 15538</span>
                    <span className="text-[11px] text-[#5C6E82]">Click to call our service desk</span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-[#17283C]" />
              </a>

              {/* Email Card */}
              <a
                href="mailto:easywaydocumenting@gmail.com"
                onClick={() => void trackEvent('email_click', { buttonId: 'contact_email_card' })}
                className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-[#F2A65A] shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#F2A65A]/10 text-[#F2A65A] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Mail className="w-6 h-6" />
                  </div>
                  <div className="truncate">
                    <span className="text-xs font-bold text-[#17283C] block">Official Email</span>
                    <span className="text-sm font-semibold text-[#17283C] block truncate">
                      easywaydocumenting@gmail.com
                    </span>
                    <span className="text-[11px] text-[#5C6E82]">Send bulk manuscripts &amp; institutional RFPs</span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-[#F2A65A]" />
              </a>

              {/* Instagram Profile */}
              <a
                href="https://www.instagram.com/easy_way_documenting/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void trackEvent('instagram_click', { buttonId: 'contact_instagram_card' })}
                className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-[#E1306C] shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#E1306C]/10 text-[#E1306C] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <InstagramIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#17283C] block">Instagram</span>
                    <span className="text-sm font-semibold text-[#17283C] block">@easy_way_documenting</span>
                    <span className="text-[11px] text-[#5C6E82]">See sample designs &amp; student reels</span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-[#E1306C]" />
              </a>

              {/* Telegram Channel */}
              <a
                href="https://t.me/EasyWayDocumenting"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-[#0088cc] shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#0088cc]/10 text-[#0088cc] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Send className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#17283C] block">Telegram</span>
                    <span className="text-sm font-semibold text-[#17283C] block">@EasyWayDocumenting</span>
                    <span className="text-[11px] text-[#5C6E82]">Document templates &amp; academic alerts</span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-[#0088cc]" />
              </a>
            </div>

            {/* Hours note */}
            <div className="bg-[#F7F5F0] rounded-2xl p-4 border border-gray-200/60 flex items-center gap-3 text-xs text-[#5C6E82]">
              <Clock className="w-4 h-4 text-[#20B6A3] shrink-0" />
              <span>We operate 7 days a week to support urgent research and submission deadlines.</span>
            </div>
          </div>

          {/* Right Column: Contact Enquiry Form (7 cols) */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-gray-100 space-y-6">
              <div className="border-b border-gray-100 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">
                  Direct Message
                </span>
                <h2 className="text-2xl font-bold font-['Poppins',sans-serif] text-[#17283C] mt-1">
                  Send Us a Quick Message
                </h2>
                <p className="text-xs text-[#5C6E82] mt-0.5">
                  Have a question before submitting? Leave a note and we will reply promptly.
                </p>
              </div>

              {submitted ? (
                <div className="text-center py-12 space-y-4 bg-[#20B6A3]/10 rounded-2xl p-6 border border-[#20B6A3]/30 animate-in zoom-in-95">
                  <div className="w-16 h-16 bg-[#20B6A3] text-white rounded-full flex items-center justify-center mx-auto shadow-md">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-[#17283C]">Message Received!</h3>
                  <p className="text-xs sm:text-sm text-[#5C6E82] max-w-sm mx-auto">
                    Thank you, {name}. Our coordination team will review your note and contact you on WhatsApp / Email shortly.
                  </p>
                  <div className="pt-2">
                    <a
                      href="https://wa.me/919884215538"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-[#20B6A3] text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow"
                    >
                      <span>Need instant reply? WhatsApp +91 98842 15538</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {submitError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Your Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Anand S."
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          clearFieldError('name');
                        }}
                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm ${
                          fieldErrors.name ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-[#F7F5F0]/40'
                        }`}
                      />
                      {fieldErrors.name && (
                        <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. anand@gmail.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearFieldError('email');
                        }}
                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm ${
                          fieldErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-[#F7F5F0]/40'
                        }`}
                      />
                      {fieldErrors.email && (
                        <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.email}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        WhatsApp / Phone <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 86675 39573"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          clearFieldError('phone');
                        }}
                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm ${
                          fieldErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-[#F7F5F0]/40'
                        }`}
                      />
                      {fieldErrors.phone && (
                        <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.phone}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Area of Interest <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={serviceOfInterest}
                        onChange={(e) => {
                          setServiceOfInterest(e.target.value);
                          clearFieldError('serviceOfInterest');
                        }}
                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-white ${
                          fieldErrors.serviceOfInterest ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200'
                        }`}
                      >
                        <option value="Academic Documentation Formatting">Academic Documentation Formatting</option>
                        <option value="Full-Stack Development">Full-Stack Development</option>
                        <option value="Graphic Design">Graphic Design</option>
                        <option value="UI/UX & Digital Product Design">UI/UX &amp; Digital Product Design</option>
                        <option value="General Question / Quotation">General Question / Quotation</option>
                      </select>
                      {fieldErrors.serviceOfInterest && (
                        <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.serviceOfInterest}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      Your Message or Project Query <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Ask about guidelines, pricing, rush deliveries, or special formatting requirements..."
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        clearFieldError('message');
                      }}
                      className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm ${
                        fieldErrors.message ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-[#F7F5F0]/40'
                      }`}
                    />
                    {fieldErrors.message && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#17283C] hover:bg-[#20B6A3] text-white text-sm font-bold py-3.5 rounded-xl shadow-md transition-all duration-200"
                  >
                    {isSubmitting ? (
                      <span>Sending Message...</span>
                    ) : (
                      <>
                        <span>Send Message</span>
                        <Send className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
export default Contact;
