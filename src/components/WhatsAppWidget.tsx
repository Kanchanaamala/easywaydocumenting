import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { EWD_WHATSAPP_NUMBER } from '../lib/whatsapp';
import { trackEvent } from '../lib/analytics';

export const WhatsAppWidget: React.FC = () => {
  const [showTooltip, setShowTooltip] = useState(true);

  const defaultMsg = encodeURIComponent(
    'Hello Easy Way Documenting! I would like to enquire about your documentation and design services.'
  );
  const whatsappUrl = `https://wa.me/${EWD_WHATSAPP_NUMBER}?text=${defaultMsg}`;

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2 group">
      {/* Interactive Tooltip Card */}
      {showTooltip && (
        <div className="bg-white rounded-2xl p-3.5 shadow-2xl border border-gray-100 flex items-center gap-3 max-w-xs animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="relative">
            <div className="w-9 h-9 rounded-full bg-[#25D366]/15 flex items-center justify-center text-[#25D366]">
              <MessageCircle className="w-5 h-5 fill-current" />
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
          </div>
          <div className="flex-1 pr-1">
            <span className="text-xs font-bold text-[#17283C] block leading-tight">
              Need Instant Help?
            </span>
            <span className="text-[11px] text-[#5C6E82] leading-tight block">
              Chat with our team on WhatsApp
            </span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowTooltip(false);
            }}
            className="text-gray-400 hover:text-gray-600 p-1"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main WhatsApp Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => void trackEvent('whatsapp_click', { buttonId: 'floating_whatsapp_widget' })}
        aria-label="Chat with Easy Way Documenting on WhatsApp"
        className="relative w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#20ba5a] text-white flex items-center justify-center shadow-xl shadow-[#25D366]/40 hover:scale-110 active:scale-95 transition-all duration-200"
      >
        <MessageCircle className="w-7 h-7 fill-current" />
        {/* Pulsing indicator ring */}
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-600 ring-2 ring-white"></span>
        </span>
      </a>
    </div>
  );
};

export default WhatsAppWidget;
