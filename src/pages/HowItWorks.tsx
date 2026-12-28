import React from 'react';
import { Link } from 'react-router-dom';
import {
  MousePointerClick,
  UploadCloud,
  CheckCheck,
  Send,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      number: '01',
      title: 'Choose Your Service',
      desc: 'Select from our specialized services across Academic Documentation Formatting, Full-Stack Development, Graphic Design, and UI/UX & Digital Product Design.',
      icon: <MousePointerClick className="w-7 h-7 text-[#20B6A3]" />,
      actionText: 'Explore Service Catalog',
      actionLink: '/services',
      tips: 'You can choose multiple services in a single enquiry if your project spans documentation, design, and website development.',
    },
    {
      number: '02',
      title: 'Upload Your Files',
      desc: 'Submit your raw content (Word doc, rough manuscript, handwritten scans) along with your university or journal reference template.',
      icon: <UploadCloud className="w-7 h-7 text-[#F2A65A]" />,
      actionText: 'Go to File Uploader',
      actionLink: '/submit',
      tips: 'Attach IEEE/Springer templates, previous senior project samples, or high-res images to help us match your vision 100%.',
    },
    {
      number: '03',
      title: 'Review & Confirmation',
      desc: 'Our technical editing and design team analyzes your requirements, confirms page count and deadlines, and sends a transparent quote via WhatsApp or Email.',
      icon: <CheckCheck className="w-7 h-7 text-[#20B6A3]" />,
      actionText: 'Connect on WhatsApp',
      actionLink: 'https://wa.me/919884215538',
      tips: 'We provide immediate acknowledgment within 30–60 minutes and discuss any specific reviewer remarks or formatting constraints.',
    },
    {
      number: '04',
      title: 'Final Delivery',
      desc: 'Receive your completed, publication-grade work digitally (Print-ready PDF, editable DOCX, PPTX, or Figma link) on or before your deadline.',
      icon: <Send className="w-7 h-7 text-[#17283C]" />,
      actionText: 'Submit Your Project',
      actionLink: '/submit',
      tips: 'Includes post-delivery fine-tuning and minor adjustments to ensure complete satisfaction and university acceptance.',
    },
  ];

  const faqs = [
    {
      q: 'How fast can you deliver an urgent research paper or thesis formatting?',
      a: 'We offer express delivery turnaround ranging from 12 to 24 hours for urgent papers and conference deadlines. Standard timelines are 24–48 hours depending on page count.',
    },
    {
      q: 'Do you follow exact university or journal guidelines?',
      a: 'Yes. Simply upload your target university guidelines, journal template (IEEE, Springer, Elsevier, etc.) or sample PDF, and we will strictly replicate the exact styles, font sizes, margins, headers, and equation numbering.',
    },
    {
      q: 'Is my research content and unpublished data kept confidential?',
      a: 'Strictly 100% confidential. Your draft manuscripts, research datasets, and personal contact details are stored securely and never shared or republished under any circumstances.',
    },
    {
      q: 'What if my guide or reviewers ask for formatting revisions?',
      a: 'We provide post-delivery adjustment support. If any reviewer comments on layout or styling arise, we update the document promptly.',
    },
  ];

  return (
    <div className="space-y-16 pb-20">
      {/* Header */}
      <section className="bg-[#17283C] text-white py-14 sm:py-16 text-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto space-y-4">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full">
              Transparent Workflow
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-['Poppins',sans-serif] tracking-tight">
              How It Works
            </h1>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
              From initial submission to final digital delivery, our 4-step streamlined process makes working with Easy Way Documenting effortless.
            </p>
          </div>
        </div>
      </section>

      {/* 4-Step Process Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {steps.map((s, idx) => (
            <div
              key={s.number}
              className="bg-white rounded-3xl p-7 shadow-sm hover:shadow-xl border border-gray-100 transition-all duration-300 flex flex-col justify-between relative group hover:-translate-y-1"
            >
              <div>
                {/* Step number badge */}
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-[#F7F5F0] group-hover:bg-[#17283C]/5 flex items-center justify-center transition-colors">
                    {s.icon}
                  </div>
                  <span className="text-3xl font-extrabold font-['Poppins',sans-serif] text-gray-200 group-hover:text-[#20B6A3] transition-colors">
                    {s.number}
                  </span>
                </div>

                <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] mb-2">
                  {s.title}
                </h3>
                <p className="text-xs text-[#5C6E82] leading-relaxed mb-4">
                  {s.desc}
                </p>

                {/* Pro Tip */}
                <div className="bg-[#F7F5F0] rounded-xl p-3 border border-gray-200/60 mb-5 text-[11px] text-[#263445] leading-normal">
                  <strong className="text-[#17283C] block mb-0.5">Tip:</strong>
                  {s.tips}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100">
                {s.actionLink.startsWith('http') ? (
                  <a
                    href={s.actionLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => void trackEvent('whatsapp_enquiry_click', { buttonId: 'how_it_works_whatsapp' })}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#20B6A3] hover:text-[#17283C] transition-colors"
                  >
                    <span>{s.actionText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <Link
                    to={s.actionLink}
                    onClick={() =>
                      void trackEvent(s.actionLink === '/submit' ? 'quotation_click' : 'service_click', {
                        buttonId: `how_it_works_step_${s.number}`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#20B6A3] hover:text-[#17283C] transition-colors"
                  >
                    <span>{s.actionText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">Got Questions?</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-['Poppins',sans-serif] text-[#17283C] mt-1">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-2">
              <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#20B6A3] shrink-0" />
                <span>{faq.q}</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#5C6E82] leading-relaxed pl-6">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Ready to start CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#17283C] to-[#1E3652] rounded-3xl p-8 sm:p-12 text-white text-center space-y-5">
          <h3 className="text-2xl sm:text-3xl font-bold font-['Poppins',sans-serif]">
            Ready to experience effortless documentation?
          </h3>
          <p className="text-gray-300 text-sm max-w-xl mx-auto">
            Take 2 minutes to fill out our project enquiry form. Upload your raw drafts and guidelines to get started.
          </p>
          <div className="pt-2">
            <Link
              to="/submit"
              className="inline-flex items-center gap-2 bg-[#20B6A3] hover:bg-[#1aa392] text-white text-sm font-bold px-8 py-3.5 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <span>Submit Your Project Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
export default HowItWorks;
