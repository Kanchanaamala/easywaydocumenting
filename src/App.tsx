import React, { useEffect, useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar';
import Footer from './components/Footer';
import SEO from './components/SEO';
import WhatsAppWidget from './components/WhatsAppWidget';
import PrivacyConsentBanner from './components/PrivacyConsentBanner';
import Home from './pages/Home';
import { getDefaultConfigBundle, subscribeDynamicConfig } from './lib/dynamicConfig';

// Lazy-load secondary routes & admin BI dashboard for fast initial mobile load
const About = lazy(() => import('./pages/About'));
const Services = lazy(() => import('./pages/Services'));
const HowItWorks = lazy(() => import('./pages/HowItWorks'));
const Submit = lazy(() => import('./pages/Submit'));
const Feedback = lazy(() => import('./pages/Feedback'));
const Contact = lazy(() => import('./pages/Contact'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const PageLoader = () => (
  <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-3">
    <div className="w-8 h-8 border-2 border-[#20B6A3]/30 border-t-[#20B6A3] rounded-full animate-spin mx-auto" />
    <p className="text-xs font-medium text-[#5C6E82]">Loading page...</p>
  </div>
);

function AppLayout() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');
  const [requireConsent, setRequireConsent] = useState(
    () => getDefaultConfigBundle().analyticsSettings.requireExplicitConsent
  );

  useEffect(() => {
    return subscribeDynamicConfig((cfg) => {
      setRequireConsent(cfg.analyticsSettings.requireExplicitConsent);
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#263445] font-['Inter',sans-serif] selection:bg-[#20B6A3]/20 selection:text-[#17283C]">
      {!isAdminRoute && <NavBar />}
      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/services" element={<Services />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/submit" element={<Submit />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </main>
      {!isAdminRoute && <PrivacyConsentBanner requireConsent={requireConsent} />}
      {!isAdminRoute && <WhatsAppWidget />}
      {!isAdminRoute && <Footer />}
    </div>
  );
}

export function App() {
  return (
    <Router>
      <ScrollToTop />
      <SEO />
      <AppLayout />
    </Router>
  );
}

export default App;
