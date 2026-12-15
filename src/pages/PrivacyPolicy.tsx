import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getAnalyticsConsent, setAnalyticsConsent } from '../lib/analytics';

export const PrivacyPolicy: React.FC = () => {
  const [consent, setConsentState] = useState(() => getAnalyticsConsent());

  const handleToggleConsent = (decision: 'granted' | 'denied') => {
    setAnalyticsConsent(decision);
    setConsentState(decision);
  };

  return (
    <div className="pb-16">
      <section className="bg-[#17283C] text-white py-12 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Privacy &amp; Data Protection
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-['Poppins',sans-serif]">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-gray-300">
            Last Updated: December 2026 &bull; Easy Way Documenting
          </p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 mt-10 space-y-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-5 text-sm text-[#263445] leading-relaxed">
          <div>
            <h2 className="text-lg font-bold text-[#17283C] mb-1.5">1. Information We Collect</h2>
            <p className="text-xs sm:text-sm text-[#5C6E82]">
              When you submit a project enquiry on Easy Way Documenting, we collect your name, customer category, 10-digit mobile number, email address, selected service category, optional requirement description, and optional referral source solely to prepare your quotation and communicate regarding your project.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#17283C] mb-1.5">2. Confidentiality of Manuscripts &amp; Files</h2>
            <p className="text-xs sm:text-sm text-[#5C6E82]">
              All project briefs, research drafts, templates, and reference files shared with us are treated as strictly confidential. Customer documents are never published, resold, or shared with third parties outside project delivery.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#17283C] mb-1.5">3. Privacy-First Website Analytics</h2>
            <p className="text-xs sm:text-sm text-[#5C6E82]">
              We measure anonymous website visits, campaign referrals (such as WhatsApp, Instagram, or search), device category, scroll progress, and button interactions using anonymous browser identifiers. We never record passwords, form text inputs, keystrokes, full IP addresses, or precise GPS coordinates as analytics events.
            </p>
          </div>

          <div className="bg-[#F7F5F0] rounded-2xl p-4 border border-gray-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#17283C]">
              <span>Your Browser Analytics Preference</span>
              <span className="text-[#20B6A3] uppercase">
                {consent === 'denied' ? 'Opted Out' : 'Anonymous Tracking Enabled'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleToggleConsent('granted')}
                className="px-3.5 py-2 rounded-xl bg-[#17283C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#20B6A3]" />
                <span>Allow Anonymous Analytics</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleConsent('denied')}
                className="px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-[#263445] text-xs font-semibold"
              >
                Opt Out on This Browser
              </button>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#17283C] mb-1.5">4. Contact &amp; Data Deletion Requests</h2>
            <p className="text-xs sm:text-sm text-[#5C6E82]">
              To request updates or deletion of an enquiry record, email{' '}
              <a href="mailto:easywaydocumenting@gmail.com" className="text-[#20B6A3] underline font-semibold">
                easywaydocumenting@gmail.com
              </a>{' '}
              or contact our desk on WhatsApp at +91 98842 15538.
            </p>
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
            <Link to="/terms" className="text-[#20B6A3] font-semibold hover:underline">
              Read Terms of Service →
            </Link>
            <Link to="/submit" className="text-[#17283C] font-semibold hover:underline">
              Back to Enquiry Form
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PrivacyPolicy;
