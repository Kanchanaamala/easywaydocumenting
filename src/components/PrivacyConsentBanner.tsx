import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';
import { getAnalyticsConsent, setAnalyticsConsent } from '../lib/analytics';

export const PrivacyConsentBanner: React.FC<{ requireConsent?: boolean }> = ({
  requireConsent = false,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const decision = getAnalyticsConsent();
    if (decision === 'unset' && requireConsent) {
      setVisible(true);
    }
  }, [requireConsent]);

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Analytics privacy notice"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-40 bg-white border border-gray-200 rounded-2xl shadow-xl p-4 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#17283C]">
          <ShieldCheck className="w-4 h-4 text-[#20B6A3] shrink-0" />
          <span>Anonymous Analytics &amp; Privacy</span>
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="text-gray-400 hover:text-gray-600 p-0.5"
          aria-label="Dismiss privacy notice"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-[11px] text-[#5C6E82] leading-relaxed">
        We use privacy-safe anonymous analytics to measure service popularity and campaign reach — no passwords, personal messages, or invasive tracking. Read our{' '}
        <Link to="/privacy-policy" className="text-[#20B6A3] underline font-medium">
          Privacy Policy
        </Link>
        .
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setAnalyticsConsent('granted');
            setVisible(false);
          }}
          className="bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
        >
          Allow Anonymous Analytics
        </button>
        <button
          type="button"
          onClick={() => {
            setAnalyticsConsent('denied');
            setVisible(false);
          }}
          className="bg-[#F7F5F0] hover:bg-gray-200 text-[#263445] text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
        >
          Opt Out
        </button>
      </div>
    </div>
  );
};

export default PrivacyConsentBanner;
