import React, { useState, useMemo, useEffect } from 'react';
import {
  getPublicApprovedFeedback,
  subscribeApprovedFeedback,
  saveCustomerFeedback,
  type CustomerFeedback,
} from '../lib/storage';
import { getDefaultConfigBundle, subscribeDynamicConfig } from '../lib/dynamicConfig';
import { isValidEmail, isValidName } from '../lib/validation';
import type { ServiceItem } from '../data/servicesData';
import {
  Star,
  CheckCircle2,
  Send,
  ShieldCheck,
  Sparkles,
  Filter,
  ThumbsUp,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const Feedback: React.FC = () => {
  const [feedbackList, setFeedbackList] = useState<CustomerFeedback[]>([]);
  const [servicesList, setServicesList] = useState<ServiceItem[]>(() => getDefaultConfigBundle().services);

  const [filterRating, setFilterRating] = useState<number | 'all'>('all');

  // Form fields
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [serviceUsed, setServiceUsed] = useState(() => getDefaultConfigBundle().services[0]?.name || '');
  const [overallRating, setOverallRating] = useState(5);
  const [qualityRating, setQualityRating] = useState(5);
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [whatLiked, setWhatLiked] = useState('');
  const [suggestions, setSuggestions] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  const clearFieldError = (field: string) => {
    setSubmitError('');
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  useEffect(() => {
    const unsubFeedback = subscribeApprovedFeedback((items) => {
      setFeedbackList(items);
    });
    const unsubConfig = subscribeDynamicConfig((cfg) => {
      if (cfg.services.length > 0) {
        setServicesList(cfg.services);
      }
    });
    return () => {
      unsubFeedback();
      unsubConfig();
    };
  }, []);

  const filteredFeed = useMemo(() => {
    if (filterRating === 'all') return feedbackList;
    return feedbackList.filter(f => f.overallRating === filterRating);
  }, [feedbackList, filterRating]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!customerName.trim()) {
      errors.customerName = 'Please enter your name.';
    } else if (!isValidName(customerName)) {
      errors.customerName = 'Name must be at least 2 characters and contain letters.';
    }

    if (!email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!isValidEmail(email)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!serviceUsed.trim()) {
      errors.serviceUsed = 'Please select the service used.';
    }

    if (!whatLiked.trim()) {
      errors.whatLiked = 'Please share what you liked about our service.';
    } else if (whatLiked.trim().length < 10) {
      errors.whatLiked = 'Please write at least 10 characters in your review.';
    }

    if (suggestions.trim().length > 0 && suggestions.trim().length < 3) {
      errors.suggestions = 'Suggestions must be at least 3 characters if entered.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError('Please fix the highlighted fields below before submitting.');
      return;
    }

    setFieldErrors({});
    setSubmitError('');
    setIsSubmitting(true);
    const result = await saveCustomerFeedback({
      customerName: customerName.trim(),
      email: email.trim(),
      serviceUsed,
      overallRating,
      qualityRating,
      deliveryRating,
      whatLiked: whatLiked.trim(),
      suggestions: suggestions.trim() || undefined,
    }, 'Pending');

    setIsSubmitting(false);
    if (result.success) {
      setSubmitted(true);
      confetti({
        particleCount: 75,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#20B6A3', '#F2A65A', '#17283C'],
      });
      const updated = await getPublicApprovedFeedback();
      setFeedbackList(updated);
    } else {
      setSubmitError(result.error || 'Failed to submit feedback. Please try again.');
    }
  };

  const renderStarSelector = (
    label: string,
    rating: number,
    setRating: (val: number) => void
  ) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F5F0]/60 border border-gray-100 transition-all hover:border-[#20B6A3]/30">
      <span className="text-xs font-semibold text-[#17283C]">{label}</span>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            className="p-1 text-gray-300 hover:text-amber-400 focus:outline-none transition-transform hover:scale-110 active:scale-95"
          >
            <Star
              className={`w-6 h-6 transition-colors duration-150 ${
                star <= rating
                  ? 'text-amber-400 fill-amber-400 drop-shadow-sm'
                  : 'text-gray-300'
              }`}
            />
          </button>
        ))}
        <span className="text-xs font-bold text-[#17283C] ml-2 w-6 text-right">
          {rating}/5
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-16 pb-20">
      {/* Header with gentle floating pill */}
      <section className="bg-[#17283C] text-white py-14 sm:py-16 text-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full animate-float-smooth">
              <Sparkles className="w-3.5 h-3.5 text-[#F2A65A]" />
              <span>Customer Experience &amp; Reviews</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-['Poppins',sans-serif] tracking-tight">
              Your Feedback Helps Us Improve.
            </h1>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
              We value your honest opinion. Share your experience with our formatting, design, or turnaround time to help us elevate our standards.
            </p>
          </div>
        </div>
      </section>

      {/* Grid: Form on Left/Top, Testimonials on Right/Bottom */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Feedback Submission Form (5 cols on lg) */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6 sticky top-24 hover-lift">
              <div className="border-b border-gray-100 pb-4">
                <h2 className="text-xl font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-[#20B6A3]" />
                  <span>Share Your Review</span>
                </h2>
                <p className="text-xs text-[#5C6E82] mt-0.5">
                  Your feedback helps scholars and professionals choose Easy Way Documenting with confidence.
                </p>
              </div>

              {submitted ? (
                <div className="text-center py-10 space-y-4 bg-emerald-50/50 rounded-2xl p-6 border border-emerald-100 animate-feed-card">
                  <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-pulse-glow">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-[#17283C]">Feedback Submitted!</h3>
                  <p className="text-xs text-[#5C6E82]">
                    Thank you for sharing your experience. Approved testimonials are published publicly without disclosing email or personal contact details.
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setWhatLiked('');
                      setSuggestions('');
                    }}
                    className="text-xs font-bold text-[#20B6A3] hover:underline"
                  >
                    Submit another response
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {submitError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl flex items-center gap-2 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* Name */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      Customer Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Rajesh / Priya Mohan"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        clearFieldError('customerName');
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm transition-shadow ${
                        fieldErrors.customerName ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-[#F7F5F0]/40'
                      }`}
                    />
                    {fieldErrors.customerName && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.customerName}</p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      Email Address <span className="text-rose-500">*</span>
                      <span className="text-[10px] text-gray-400 font-normal ml-1">(Private, never displayed)</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. yourname@university.edu"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError('email');
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm transition-shadow ${
                        fieldErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-[#F7F5F0]/40'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.email}</p>
                    )}
                  </div>

                  {/* Service Used */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      Service Used <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={serviceUsed}
                      onChange={(e) => {
                        setServiceUsed(e.target.value);
                        clearFieldError('serviceUsed');
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm bg-white ${
                        fieldErrors.serviceUsed ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200'
                      }`}
                    >
                      {servicesList.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} ({s.category.split(' ')[0]})
                        </option>
                      ))}
                    </select>
                    {fieldErrors.serviceUsed && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.serviceUsed}</p>
                    )}
                  </div>

                  {/* Rating 1: Overall Experience */}
                  {renderStarSelector('Overall Experience', overallRating, setOverallRating)}

                  {/* Rating 2: Quality of Work */}
                  {renderStarSelector('Quality of Work', qualityRating, setQualityRating)}

                  {/* Rating 3: Delivery Satisfaction */}
                  {renderStarSelector('Delivery Satisfaction', deliveryRating, setDeliveryRating)}

                  {/* What Did You Like */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      What Did You Like About Our Service? <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="e.g. Turnaround was super fast, IEEE formatting was accepted on first submission, excellent WhatsApp responsiveness..."
                      value={whatLiked}
                      onChange={(e) => {
                        setWhatLiked(e.target.value);
                        clearFieldError('whatLiked');
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm transition-shadow ${
                        fieldErrors.whatLiked ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-[#F7F5F0]/40'
                      }`}
                    />
                    {fieldErrors.whatLiked && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.whatLiked}</p>
                    )}
                  </div>

                  {/* Suggestions for Improvement */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      Suggestions for Improvement <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Any features or formats you'd like us to offer..."
                      value={suggestions}
                      onChange={(e) => {
                        setSuggestions(e.target.value);
                        clearFieldError('suggestions');
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-xs sm:text-sm transition-shadow ${
                        fieldErrors.suggestions ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-[#F7F5F0]/40'
                      }`}
                    />
                    {fieldErrors.suggestions && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.suggestions}</p>
                    )}
                  </div>

                  {/* Submit Button with micro-press animation */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#17283C] hover:bg-[#20B6A3] active:scale-95 text-white text-sm font-bold py-3.5 rounded-xl shadow-md transition-all duration-200 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <span>Submitting...</span>
                    ) : (
                      <>
                        <span>Submit Feedback</span>
                        <Send className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <p className="text-[10px] text-gray-400 text-center flex items-center justify-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#20B6A3]" />
                    <span>Customer email addresses and phone numbers are never publicly disclosed.</span>
                  </p>
                </form>
              )}
            </div>
          </div>

          {/* Testimonials List Feed (7 cols on lg) with Animated Cards */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">
                  Verified Client Reviews
                </span>
                <h2 className="text-2xl font-bold font-['Poppins',sans-serif] text-[#17283C] mt-0.5">
                  Client Endorsements Feed
                </h2>
              </div>

              {/* Feed Rating Filter Buttons */}
              <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-gray-200 shadow-sm text-xs">
                <button
                  type="button"
                  onClick={() => setFilterRating('all')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    filterRating === 'all'
                      ? 'bg-[#17283C] text-white shadow-xs'
                      : 'text-[#5C6E82] hover:bg-gray-100'
                  }`}
                >
                  All ({feedbackList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterRating(5)}
                  className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${
                    filterRating === 5
                      ? 'bg-[#20B6A3] text-white shadow-xs'
                      : 'text-[#5C6E82] hover:bg-gray-100'
                  }`}
                >
                  <Star className="w-3 h-3 fill-current" />
                  <span>5 Stars</span>
                </button>
              </div>
            </div>

            {/* The Animated Feed Cards */}
            <div className="space-y-4">
              {filteredFeed.map((feedback, idx) => (
                <div
                  key={feedback.id}
                  className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover-lift space-y-4 animate-feed-card relative group overflow-hidden"
                  style={{ animationDelay: `${idx * 0.08}s` }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#17283C]/5 text-[#17283C] flex items-center justify-center font-bold text-sm font-['Poppins',sans-serif] group-hover:scale-110 transition-transform">
                        {feedback.customerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#17283C] flex items-center gap-1.5">
                          <span>{feedback.customerName}</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        </h4>
                        <span className="text-xs text-[#20B6A3] font-medium block">
                          {feedback.serviceUsed}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[...Array(feedback.overallRating)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current transition-transform group-hover:scale-110" />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#263445] leading-relaxed italic bg-[#F7F5F0]/50 p-4 rounded-xl border border-gray-100/80">
                    “{feedback.whatLiked}”
                  </p>

                  {/* Micro metric breakdown */}
                  <div className="flex flex-wrap items-center justify-between text-[11px] text-[#5C6E82] pt-1 border-t border-gray-50">
                    <div className="flex items-center gap-4">
                      <span>Quality: <strong className="text-[#17283C]">{feedback.qualityRating}/5</strong></span>
                      <span>Delivery: <strong className="text-[#17283C]">{feedback.deliveryRating}/5</strong></span>
                    </div>
                    <span className="text-gray-400">{feedback.submissionDate}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
export default Feedback;
