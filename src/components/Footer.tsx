import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import { Phone, Mail, Send, ExternalLink, Heart } from 'lucide-react';
import { trackEvent } from '../lib/analytics';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white text-[#263445] pt-16 pb-12 border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-gray-200">
          
          {/* Column 1: Brand Info (2 cols on lg) */}
          <div className="lg:col-span-2 space-y-4">
            <Logo variant="dark" size="lg" />
            <p className="text-[#5C6E82] text-sm leading-relaxed max-w-sm pt-2">
              Your one-stop documentation and creative design partner, providing academic documentation, research paper formatting, graphic design, UI/UX design and digital document support services.
            </p>
            <div className="pt-2">
              <span className="inline-block bg-[#20B6A3]/10 border border-[#20B6A3]/30 text-[#17283C] text-xs font-semibold px-3 py-1.5 rounded-full">
                Your Ideas. Our Expertise. Perfectly Presented.
              </span>
            </div>

            {/* Social & Messaging Icons */}
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://wa.me/919884215538"
                target="_blank"
                rel="noopener noreferrer"
                title="Chat on WhatsApp"
                onClick={() => void trackEvent('whatsapp_click', { buttonId: 'footer_whatsapp_icon' })}
                className="w-10 h-10 rounded-xl bg-[#F7F5F0] hover:bg-[#20B6A3] border border-gray-200 flex items-center justify-center transition-all duration-200 text-[#17283C] hover:text-white"
              >
                <Phone className="w-5 h-5" />
              </a>
              <a
                href="https://www.instagram.com/easy_way_documenting/"
                target="_blank"
                rel="noopener noreferrer"
                title="Follow on Instagram"
                onClick={() => void trackEvent('instagram_click', { buttonId: 'footer_instagram_icon' })}
                className="w-10 h-10 rounded-xl bg-[#F7F5F0] hover:bg-[#E1306C] border border-gray-200 flex items-center justify-center transition-all duration-200 text-[#17283C] hover:text-white"
              >
                <InstagramIcon className="w-5 h-5" />
              </a>
              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noopener noreferrer"
                title="Follow on Facebook"
                onClick={() => void trackEvent('facebook_click', { buttonId: 'footer_facebook_icon' })}
                className="w-10 h-10 rounded-xl bg-[#F7F5F0] hover:bg-[#1877F2] border border-gray-200 flex items-center justify-center transition-all duration-200 text-[#17283C] hover:text-white font-bold text-sm"
              >
                f
              </a>
              <a
                href="https://t.me/EasyWayDocumenting"
                target="_blank"
                rel="noopener noreferrer"
                title="Join Telegram Channel"
                onClick={() => void trackEvent('service_click', { buttonId: 'footer_telegram_icon' })}
                className="w-10 h-10 rounded-xl bg-[#F7F5F0] hover:bg-[#0088cc] border border-gray-200 flex items-center justify-center transition-all duration-200 text-[#17283C] hover:text-white"
              >
                <Send className="w-5 h-5" />
              </a>
              <a
                href="mailto:easywaydocumenting@gmail.com"
                title="Email Us"
                onClick={() => void trackEvent('email_click', { buttonId: 'footer_email_icon' })}
                className="w-10 h-10 rounded-xl bg-[#F7F5F0] hover:bg-[#F2A65A] border border-gray-200 flex items-center justify-center transition-all duration-200 text-[#17283C] hover:text-white"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="space-y-4">
            <h4 className="text-base font-semibold font-['Poppins',sans-serif] text-[#17283C] tracking-wide">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/services" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  Our Services
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/submit" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  Submit Project
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  Client Feedback
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Service Categories */}
          <div className="space-y-4">
            <h4 className="text-base font-semibold font-['Poppins',sans-serif] text-[#17283C] tracking-wide">
              Service Pillars
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/services?cat=academic" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  Academic Documentation Formatting
                </Link>
              </li>
              <li>
                <Link to="/services?cat=webdev" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  Full-Stack Development
                </Link>
              </li>
              <li>
                <Link to="/services?cat=graphic" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  Graphic Design
                </Link>
              </li>
              <li>
                <Link to="/services?cat=uiux" className="text-[#5C6E82] hover:text-[#20B6A3] transition-colors">
                  UI/UX &amp; Digital Product Design
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Direct Contacts */}
          <div className="space-y-4">
            <h4 className="text-base font-semibold font-['Poppins',sans-serif] text-[#17283C] tracking-wide">
              Connect With Us
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href="tel:+919884215538"
                  onClick={() => void trackEvent('phone_click', { buttonId: 'footer_phone_link' })}
                  className="flex items-center gap-2.5 text-[#5C6E82] hover:text-[#20B6A3] transition-colors group"
                >
                  <Phone className="w-4 h-4 text-[#20B6A3] shrink-0" />
                  <span>+91 98842 15538</span>
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/919884215538"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void trackEvent('whatsapp_click', { buttonId: 'footer_whatsapp_text' })}
                  className="flex items-center gap-2.5 text-[#5C6E82] hover:text-[#20B6A3] transition-colors"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>WhatsApp: +91 98842 15538</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:easywaydocumenting@gmail.com"
                  onClick={() => void trackEvent('email_click', { buttonId: 'footer_email_link' })}
                  className="flex items-center gap-2 text-[#5C6E82] hover:text-[#20B6A3] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#20B6A3] shrink-0" />
                  <span className="text-[11px] lg:text-xs whitespace-nowrap">easywaydocumenting@gmail.com</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/easy_way_documenting/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void trackEvent('instagram_click', { buttonId: 'footer_instagram_text' })}
                  className="flex items-center gap-2.5 text-[#5C6E82] hover:text-[#20B6A3] transition-colors text-xs"
                >
                  <InstagramIcon className="w-4 h-4 text-[#E1306C] shrink-0" />
                  <span>@easy_way_documenting</span>
                  <ExternalLink className="w-3 h-3 text-gray-400" />
                </a>
              </li>
              <li>
                <a
                  href="https://t.me/EasyWayDocumenting"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-[#5C6E82] hover:text-[#20B6A3] transition-colors text-xs"
                >
                  <Send className="w-4 h-4 text-[#0088cc] shrink-0" />
                  <span>@EasyWayDocumenting</span>
                  <ExternalLink className="w-3 h-3 text-gray-400" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 pb-6 sm:pb-2 sm:pr-20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5C6E82]">
          <p>© 2026 Easy Way Documenting. All Rights Reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacy-policy" className="hover:text-[#17283C] transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-[#17283C] transition-colors">Terms of Service</Link>
            <span className="flex items-center gap-1 text-[#5C6E82]">
              Crafted with <Heart className="w-3.5 h-3.5 text-[#F2A65A] fill-current" /> for researchers &amp; creators
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
