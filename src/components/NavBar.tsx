import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from './Logo';
import { trackEvent } from '../lib/analytics';
import { Menu, X, ArrowRight } from 'lucide-react';

export const NavBar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Clean navigation menu (About Us, Feedback, Contact Us removed per instruction)
  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Our Services', path: '/services' },
    { name: 'How It Works', path: '/how-it-works' },
    { name: 'Submit Your Project', path: '/submit' },
  ];

  const isActive = (path: string) => {
    if (path === '/' && location.pathname !== '/') return false;
    return location.pathname.startsWith(path);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 border-b border-gray-200/80 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-md shadow-black/5 py-3'
          : 'bg-white py-3.5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Logo variant="dark" size="md" />

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2 lg:gap-4">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'text-[#20B6A3] bg-[#20B6A3]/10'
                      : 'text-[#17283C] hover:text-[#20B6A3] hover:bg-[#17283C]/5'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/submit"
              onClick={() => void trackEvent('quotation_click', { buttonId: 'navbar_get_started' })}
              className="inline-flex items-center gap-2 bg-[#20B6A3] hover:bg-[#1aa392] active:scale-95 text-white text-sm font-bold px-6 py-2.5 rounded-full shadow-md shadow-[#20B6A3]/20 hover:shadow-lg hover:shadow-[#20B6A3]/30 hover:-translate-y-0.5 transition-all duration-200 group"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex items-center gap-2 md:hidden shrink-0">
            <Link
              to="/submit"
              className="hidden sm:inline-flex bg-[#20B6A3] active:scale-95 text-white text-xs font-bold px-3.5 py-2 rounded-full shadow-xs whitespace-nowrap"
            >
              Get Started
            </Link>

            <button
              onClick={() => setIsOpen(!isOpen)}
              type="button"
              className="p-2 rounded-lg text-[#17283C] hover:bg-gray-100 focus:outline-none transition-colors shrink-0"
              aria-label="Toggle Navigation Menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 pt-4 pb-6 space-y-2 shadow-2xl animate-in slide-in-from-top-2 duration-200">
          {navLinks.map((link) => {
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`block px-4 py-3 rounded-xl text-base font-semibold transition-colors ${
                  active
                    ? 'bg-[#20B6A3] text-white font-bold'
                    : 'text-[#17283C] hover:bg-gray-50 hover:text-[#20B6A3]'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
          <div className="pt-3 border-t border-gray-100 flex items-center justify-between px-2 text-xs text-[#5C6E82]">
            <span>Easy Way Documenting</span>
            <a
              href="https://wa.me/919884215538"
              target="_blank"
              rel="noreferrer"
              onClick={() => void trackEvent('whatsapp_click', { buttonId: 'mobile_drawer_whatsapp' })}
              className="text-[#20B6A3] font-semibold hover:underline"
            >
              WhatsApp: +91 98842 15538
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
export default NavBar;
