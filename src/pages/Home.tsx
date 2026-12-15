import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Palette,
  Layout,
  Code2,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  Send,
  ArrowRight,
  Star,
  Users,
  Award,
  ChevronRight
} from 'lucide-react';
import { SERVICE_CATEGORIES, type ServiceItem } from '../data/servicesData';
import { subscribeApprovedFeedback, type CustomerFeedback } from '../lib/storage';
import { getDefaultConfigBundle, subscribeDynamicConfig } from '../lib/dynamicConfig';
import { trackEvent } from '../lib/analytics';

export const Home: React.FC = () => {
  const [testimonials, setTestimonials] = useState<CustomerFeedback[]>([]);
  const [servicesList, setServicesList] = useState<ServiceItem[]>(() => getDefaultConfigBundle().services);
  const serviceSectionRef = useRef<HTMLElement | null>(null);
  const contactSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const unsubFeedback = subscribeApprovedFeedback((items) => {
      setTestimonials(items.slice(0, 3));
    });
    const unsubConfig = subscribeDynamicConfig((cfg) => {
      setServicesList(cfg.services);
    });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      const seen = new Set<string>();
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            if (entry.target === serviceSectionRef.current && !seen.has('service')) {
              seen.add('service');
              void trackEvent('service_section_view', {
                buttonId: 'home_four_pillars',
                dedupKey: `service_section_view:home:${new Date().toISOString().slice(0, 13)}`,
              });
            }
            if (entry.target === contactSectionRef.current && !seen.has('contact')) {
              seen.add('contact');
              void trackEvent('contact_section_view', {
                buttonId: 'home_bottom_cta',
                dedupKey: `contact_section_view:home:${new Date().toISOString().slice(0, 13)}`,
              });
            }
          });
        },
        { threshold: 0.25 }
      );
      if (serviceSectionRef.current) observer.observe(serviceSectionRef.current);
      if (contactSectionRef.current) observer.observe(contactSectionRef.current);
    }

    return () => {
      unsubFeedback();
      unsubConfig();
      observer?.disconnect();
    };
  }, []);

  const popularServices = (
    servicesList.filter((s) => s.popular).length > 0
      ? servicesList.filter((s) => s.popular)
      : servicesList
  ).slice(0, 6);

  return (
    <div className="space-y-20 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-8 pb-16 md:pt-16 md:pb-24 bg-gradient-to-b from-[#17283C]/5 via-[#F7F5F0] to-[#F7F5F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Column: Heading & CTAs */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#20B6A3]/10 border border-[#20B6A3]/30 text-[#17283C] text-xs font-semibold tracking-wide shadow-xs animate-float-smooth">
                <Sparkles className="w-4 h-4 text-[#20B6A3]" />
                <span>Your Ideas. Our Expertise. Perfectly Presented.</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-['Poppins',sans-serif] text-[#17283C] tracking-tight leading-[1.15]">
                Your Academic &amp; Creative Work,{' '}
                <span className="text-[#20B6A3] relative inline-block">
                  Made Professional.
                  <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 250 12" fill="none">
                    <path d="M3 9C60 3 190 3 247 9" stroke="#F2A65A" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#5C6E82] leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
                From research paper formatting and project reports to creative designs and digital solutions, we help transform your raw content into professional, polished results.
              </p>

              {/* CTAs with micro-interactions */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Link
                  to="/submit"
                  onClick={() => void trackEvent('quotation_click', { buttonId: 'hero_submit_project' })}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#17283C] hover:bg-[#20B6A3] active:scale-95 text-white text-base font-semibold px-7 py-3.5 rounded-xl shadow-lg shadow-[#17283C]/20 hover:shadow-xl hover:shadow-[#20B6A3]/30 hover:-translate-y-0.5 transition-all duration-200 group"
                >
                  <span>Submit Your Project</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  to="/services"
                  onClick={() => void trackEvent('service_click', { buttonId: 'hero_explore_services' })}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-50 active:scale-95 text-[#17283C] border-2 border-[#17283C]/15 hover:border-[#17283C] text-base font-semibold px-7 py-3.5 rounded-xl shadow-xs hover:shadow transition-all duration-200"
                >
                  <span>Explore Our Services</span>
                </Link>
              </div>

              {/* Trust badges */}
              <div className="pt-6 border-t border-[#17283C]/10 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-[#5C6E82]">
                <div className="flex items-center gap-1.5 transition-transform hover:scale-105">
                  <CheckCircle2 className="w-4 h-4 text-[#20B6A3]" />
                  <span>100% University &amp; Journal Guidelines</span>
                </div>
                <div className="flex items-center gap-1.5 transition-transform hover:scale-105">
                  <CheckCircle2 className="w-4 h-4 text-[#20B6A3]" />
                  <span>Confidential &amp; Secure Handling</span>
                </div>
                <div className="flex items-center gap-1.5 transition-transform hover:scale-105">
                  <CheckCircle2 className="w-4 h-4 text-[#20B6A3]" />
                  <span>Fast Turnaround Available</span>
                </div>
              </div>
            </div>

            {/* Right Column: Premium Digital Vector Illustration with Floating Micro-Animation */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Decorative background glow */}
                <div className="absolute -inset-4 bg-gradient-to-r from-[#20B6A3]/20 via-[#F2A65A]/20 to-[#17283C]/10 rounded-3xl blur-2xl opacity-70 animate-pulse-glow"></div>

                {/* Creative Agency Glass Showcase Card */}
                <div className="relative bg-white/90 backdrop-blur-md rounded-2xl p-6 sm:p-8 shadow-2xl border border-white/60 space-y-6 hover-lift">
                  {/* Top Bar simulating agency workbench */}
                  <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-rose-400"></div>
                      <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                      <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                    </div>
                    <span className="text-xs font-semibold text-[#20B6A3] bg-[#20B6A3]/10 px-2.5 py-0.5 rounded-full">
                      Editorial Excellence
                    </span>
                  </div>

                  {/* Visual Document & Design Artifact */}
                  <div className="space-y-4">
                    {/* Academic Document Preview Card */}
                    <div className="bg-[#F7F5F0] rounded-xl p-4 border border-gray-200/80 shadow-xs flex items-start gap-3.5 hover:shadow-md transition-all hover:scale-[1.02]">
                      <div className="w-10 h-10 rounded-lg bg-[#17283C] text-[#20B6A3] flex items-center justify-center shrink-0 shadow-xs">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#17283C]">IEEE / Springer Formatting</span>
                          <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">Ready</span>
                        </div>
                        <p className="text-[11px] text-[#5C6E82] truncate mt-0.5">Two-column layout, Eqns &amp; Harvard citations</p>
                      </div>
                    </div>

                    {/* Creative Design Preview Card */}
                    <div className="bg-gradient-to-r from-[#17283C] to-[#1E3652] rounded-xl p-4 text-white shadow-md flex items-start gap-3.5 hover:scale-[1.02] transition-transform">
                      <div className="w-10 h-10 rounded-lg bg-[#20B6A3] text-white flex items-center justify-center shrink-0">
                        <Palette className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">Creative Poster &amp; UI Prototype</span>
                          <span className="text-[10px] text-[#F2A65A] bg-white/10 px-2 py-0.5 rounded-full font-medium">Vector</span>
                        </div>
                        <p className="text-[11px] text-gray-300 truncate mt-0.5">High-impact typography &amp; Figma handoff</p>
                      </div>
                    </div>

                    {/* Floating Status Badge */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="bg-white rounded-xl p-3 border border-gray-100 shadow-xs text-center hover:border-[#20B6A3]/30 transition-colors">
                        <span className="block text-xl font-extrabold text-[#17283C] font-['Poppins',sans-serif]">99.8%</span>
                        <span className="text-[10px] font-medium text-[#5C6E82]">Acceptance Ratio</span>
                      </div>
                      <div className="bg-white rounded-xl p-3 border border-gray-100 shadow-xs text-center hover:border-[#20B6A3]/30 transition-colors">
                        <span className="block text-xl font-extrabold text-[#20B6A3] font-['Poppins',sans-serif]">{servicesList.length}</span>
                        <span className="text-[10px] font-medium text-[#5C6E82]">Specialized Services</span>
                      </div>
                    </div>
                  </div>

                  {/* Micro Quick Submit CTA inside illustration card */}
                  <div className="bg-[#20B6A3]/10 border border-[#20B6A3]/30 rounded-xl p-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#17283C]">Have a deadline approaching?</span>
                    <Link to="/submit" className="text-xs font-bold text-[#20B6A3] hover:underline flex items-center gap-1 group">
                      <span>Upload Raw Content</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. TRUST SECTION: Four Service Highlights */}
      <section ref={serviceSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">What We Specialize In</span>
          <h2 className="text-2xl sm:text-3xl font-bold font-['Poppins',sans-serif] text-[#17283C] mt-1">
            Four Core Pillars of Documentation, Web &amp; Design
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICE_CATEGORIES.map((cat) => {
            const catCount = servicesList.filter((s) => s.categoryId === cat.id).length;
            const icons = {
              academic: <GraduationCap className="w-6 h-6 text-[#20B6A3]" />,
              webdev: <Code2 className="w-6 h-6 text-[#F2A65A]" />,
              graphic: <Palette className="w-6 h-6 text-[#20B6A3]" />,
              uiux: <Layout className="w-6 h-6 text-[#F2A65A]" />,
            };

            return (
              <div
                key={cat.id}
                className="group relative bg-white rounded-2xl p-6 shadow-xs hover-lift border border-gray-100 flex flex-col justify-between h-full"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#F7F5F0] group-hover:bg-[#17283C] flex items-center justify-center transition-colors duration-300 mb-5 group-hover:scale-105">
                    {icons[cat.id]}
                  </div>
                  <span className="text-[11px] font-semibold text-[#20B6A3] tracking-wide uppercase">
                    {catCount} Specialized Services
                  </span>
                  <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] mt-1 mb-2 group-hover:text-[#20B6A3] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#5C6E82] leading-relaxed">
                    {cat.description}
                  </p>
                </div>

                <div className="pt-5 mt-4 border-t border-gray-100">
                  <Link
                    to={`/services?cat=${cat.id}`}
                    onClick={() =>
                      void trackEvent('service_click', {
                        serviceCategory: cat.name,
                        buttonId: `home_pillar_${cat.id}`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17283C] group-hover:text-[#20B6A3] transition-colors"
                  >
                    <span>Browse All Services</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. ABOUT US SECTION */}
      <section className="bg-white py-16 sm:py-20 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Visual Column */}
            <div className="lg:col-span-5 relative">
              <div className="rounded-2xl bg-gradient-to-br from-[#17283C] via-[#1E3652] to-[#17283C] p-8 text-white shadow-xl relative overflow-hidden hover-lift">
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#20B6A3]/10 rounded-full blur-3xl pointer-events-none"></div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#20B6A3]">Our Identity</span>
                <h3 className="text-2xl font-bold font-['Poppins',sans-serif] mt-2 mb-4 leading-snug">
                  Easy Way Documenting
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed mb-6">
                  “Your Ideas. Our Expertise. Perfectly Presented.”
                </p>

                <div className="space-y-4 pt-2">
                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-[#20B6A3]/20 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4 h-4 text-[#20B6A3]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Academic Precision</h4>
                      <p className="text-[11px] text-gray-300">Format strictly according to university and publisher standards.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-[#F2A65A]/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4 text-[#F2A65A]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Creative Impact</h4>
                      <p className="text-[11px] text-gray-300">Modern visual aesthetics that elevate your presentations and posters.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-[#20B6A3]/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4 text-[#20B6A3]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Reliable Speed</h4>
                      <p className="text-[11px] text-gray-300">Guaranteed turnaround times tailored to tight university deadlines.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Content Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#17283C]/5 text-[#17283C] text-xs font-semibold">
                <span>About Us</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold font-['Poppins',sans-serif] text-[#17283C] tracking-tight leading-tight">
                Making Documentation Simple and Design Exceptional.
              </h2>
              <div className="space-y-4 text-[#5C6E82] text-base leading-relaxed">
                <p>
                  <strong className="text-[#17283C]">Easy Way Documenting</strong> is a professional documentation and creative design service provider dedicated to helping students, researchers, institutions and businesses.
                </p>
                <p>
                  We focus on quality, accuracy, professional presentation and affordable solutions to make every project easier. Whether you are dealing with challenging thesis guidelines, IEEE paper rejection due to formatting, complex symposium poster requirements, or need high-converting digital design, our experienced team provides perfection on demand.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-4">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#20B6A3] hover:text-[#17283C] transition-colors group"
                >
                  <span>Learn more about our methodology</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE US? SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">Uncompromised Standards</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-['Poppins',sans-serif] text-[#17283C] mt-2">
            Why Choose Easy Way Documenting?
          </h2>
          <p className="text-[#5C6E82] text-sm mt-3">
            Designed specifically to take the stress and formatting frustration off researchers, students, and businesses.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          
          {/* Card 1 */}
          <div className="bg-white rounded-2xl p-7 shadow-xs hover-lift border border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-[#20B6A3]/10 text-[#20B6A3] flex items-center justify-center mb-5">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] mb-2">
              Professional Quality
            </h3>
            <p className="text-xs sm:text-sm text-[#5C6E82] leading-relaxed">
              Every document and graphic is formatted with extreme precision, adhering to exact publisher, university, or corporate guidelines.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-2xl p-7 shadow-xs hover-lift border border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-[#F2A65A]/10 text-[#F2A65A] flex items-center justify-center mb-5">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] mb-2">
              Affordable Pricing
            </h3>
            <p className="text-xs sm:text-sm text-[#5C6E82] leading-relaxed">
              Student-friendly pricing models, transparent estimates, and zero hidden charges designed to fit within academic and research budgets.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-2xl p-7 shadow-xs hover-lift border border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-[#17283C]/10 text-[#17283C] flex items-center justify-center mb-5">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] mb-2">
              Customer-Focused Approach
            </h3>
            <p className="text-xs sm:text-sm text-[#5C6E82] leading-relaxed">
              Personalized direct WhatsApp and email communication ensuring your reviewer comments or specific revisions are addressed promptly.
            </p>
          </div>

          {/* Card 4 */}
          <div className="bg-white rounded-2xl p-7 shadow-xs hover-lift border border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-[#20B6A3]/10 text-[#20B6A3] flex items-center justify-center mb-5">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] mb-2">
              On-Time Delivery
            </h3>
            <p className="text-xs sm:text-sm text-[#5C6E82] leading-relaxed">
              We respect submission deadlines. Express delivery options (12–24 hours) ensure you submit your work on time without stress.
            </p>
          </div>

          {/* Card 5 */}
          <div className="bg-white rounded-2xl p-7 shadow-xs hover-lift border border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-[#F2A65A]/10 text-[#F2A65A] flex items-center justify-center mb-5">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] mb-2">
              Multiple Service Solutions
            </h3>
            <p className="text-xs sm:text-sm text-[#5C6E82] leading-relaxed">
              From academic writing, similarity reductions, and poster printing files to UI/UX design and Excel model formatting in one place.
            </p>
          </div>

          {/* Card 6 */}
          <div className="bg-white rounded-2xl p-7 shadow-xs hover-lift border border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-[#17283C]/10 text-[#17283C] flex items-center justify-center mb-5">
              <Send className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] mb-2">
              Easy Online Submission
            </h3>
            <p className="text-xs sm:text-sm text-[#5C6E82] leading-relaxed">
              Simple multi-section enquiry form with dedicated drag-and-drop file upload for raw drafts, reference templates, and guidelines.
            </p>
          </div>

        </div>
      </section>

      {/* 5. POPULAR SERVICES HIGHLIGHT */}
      <section className="bg-white py-16 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">Most Requested</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-['Poppins',sans-serif] text-[#17283C] mt-1">
                Featured Documentation &amp; Design Services
              </h2>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#20B6A3] hover:text-[#17283C] transition-colors group"
            >
              <span>View all {servicesList.length} services</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularServices.map((service) => (
              <div
                key={service.id}
                className="bg-[#F7F5F0] rounded-2xl p-6 border border-gray-200/70 hover:border-[#20B6A3] hover-lift flex flex-col justify-between h-full"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#17283C] bg-white px-2.5 py-1 rounded-md border border-gray-200">
                      {service.category.split(' ')[0]}
                    </span>
                    <span className="text-[11px] font-semibold text-[#20B6A3] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {service.turnaround}
                    </span>
                  </div>

                  <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] mb-2">
                    {service.name}
                  </h3>
                  <p className="text-xs text-[#5C6E82] leading-relaxed mb-4">
                    {service.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-gray-200/80 flex items-center justify-between">
                  <Link
                    to={`/submit?service=${encodeURIComponent(service.name)}&cat=${encodeURIComponent(service.category)}`}
                    onClick={() =>
                      void trackEvent('service_click', {
                        serviceCategory: service.category,
                        subservice: service.name,
                        buttonId: `home_popular_${service.id}`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 bg-[#17283C] hover:bg-[#20B6A3] active:scale-95 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors group"
                  >
                    <span>Enquire Now</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>

                  <Link
                    to="/services"
                    className="text-xs font-medium text-[#5C6E82] hover:text-[#17283C]"
                  >
                    Details &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TESTIMONIAL PREVIEW WITH MICRO-ANIMATIONS */}
      {testimonials.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">Real Client Stories</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-['Poppins',sans-serif] text-[#17283C] mt-1">
              Endorsed by Researchers &amp; Creators
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl p-6 shadow-xs border border-gray-100 hover-lift flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 text-amber-400 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm text-[#263445] italic leading-relaxed mb-4">
                    “{t.whatLiked}”
                  </p>
                </div>
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs">
                  <div>
                    <h4 className="font-bold text-[#17283C]">{t.customerName}</h4>
                    <span className="text-[11px] text-[#5C6E82]">{t.serviceUsed}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. BOTTOM BANNER CTA */}
      <section ref={contactSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-[#17283C] via-[#1E3652] to-[#17283C] text-white p-8 sm:p-12 lg:p-16 relative overflow-hidden shadow-2xl hover-lift">
          <div className="relative z-10 max-w-3xl space-y-5 text-center sm:text-left">
            <span className="inline-block px-3 py-1 rounded-full bg-[#20B6A3]/20 border border-[#20B6A3]/40 text-[#20B6A3] text-xs font-bold uppercase tracking-wider animate-pulse-glow">
              Ready to elevate your documentation?
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-['Poppins',sans-serif] text-white tracking-tight leading-tight">
              Let’s Make Your Next Project Professional &amp; Flawless.
            </h2>
            <p className="text-sm sm:text-base text-gray-300">
              Submit your raw manuscript, rough outline, or creative brief. Our team reviews your requirements and contacts you with transparent pricing within hours.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4 justify-center sm:justify-start">
              <Link
                to="/submit"
                onClick={() => void trackEvent('quotation_click', { buttonId: 'home_bottom_submit' })}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#20B6A3] hover:bg-[#1aa392] active:scale-95 text-white font-bold text-sm px-7 py-3.5 rounded-xl shadow-lg shadow-[#20B6A3]/30 hover:-translate-y-0.5 transition-all"
              >
                <span>Submit Your Project Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://wa.me/919884215538"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void trackEvent('whatsapp_enquiry_click', { buttonId: 'home_bottom_whatsapp' })}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white font-semibold text-sm px-6 py-3.5 rounded-xl border border-white/20 transition-all"
              >
                <span>WhatsApp: +91 98842 15538</span>
              </a>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
export default Home;
