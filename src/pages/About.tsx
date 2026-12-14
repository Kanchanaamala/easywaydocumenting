import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Target,
  Sparkles,
  Users,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  Headphones,
  Laptop
} from 'lucide-react';

export const About: React.FC = () => {
  return (
    <div className="space-y-16 pb-16">
      {/* Hero Banner */}
      <section className="bg-[#17283C] text-white py-14 sm:py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full">
              About Easy Way Documenting
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-['Poppins',sans-serif] tracking-tight leading-tight">
              Making Documentation Simple and Design Exceptional.
            </h1>
            <p className="text-gray-300 text-base sm:text-lg leading-relaxed">
              Your dedicated one-stop documentation, creative design, and web development partner providing academic formatting, UI/UX design, custom websites, and document support services.
            </p>
          </div>
        </div>
      </section>

      {/* Main Narrative */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#20B6A3]">Who We Are</span>
            <h2 className="text-2xl sm:text-3xl font-bold font-['Poppins',sans-serif] text-[#17283C]">
              Bridging the gap between raw research and publication-grade perfection.
            </h2>
            <div className="space-y-4 text-[#5C6E82] text-sm sm:text-base leading-relaxed">
              <p>
                Founded to solve the persistent challenges that students, researchers, faculty, and institutions encounter during document preparation, <strong className="text-[#17283C]">Easy Way Documenting</strong> combines rigorous academic formatting protocols with cutting-edge visual creativity.
              </p>
              <p>
                Whether it is standardizing complex mathematical equations for IEEE/Springer transactions, aligning a 250-page doctoral dissertation according to university guidelines, or crafting high-impact symposium posters and UI prototypes, we ensure every detail is immaculate.
              </p>
              <p>
                Our philosophy is simple: <em className="text-[#17283C] font-medium">Your Ideas. Our Expertise. Perfectly Presented.</em>
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100 space-y-6">
            <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C] border-b border-gray-100 pb-3">
              Our Core Commitments
            </h3>

            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#20B6A3]/10 text-[#20B6A3] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#17283C]">Precision &amp; Guideline Compliance</h4>
                  <p className="text-xs text-[#5C6E82] mt-0.5">Strict adherence to publisher templates (IEEE, Springer, Elsevier, APA, Harvard) and institution guidelines.</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#F2A65A]/10 text-[#F2A65A] flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#17283C]">Student &amp; Scholar Affordability</h4>
                  <p className="text-xs text-[#5C6E82] mt-0.5">Transparent pricing structures designed to make high-quality professional documentation accessible to all learners.</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#17283C]/10 text-[#17283C] flex items-center justify-center shrink-0">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#17283C]">End-to-End Digital Ecosystem</h4>
                  <p className="text-xs text-[#5C6E82] mt-0.5">From raw handwritten or typed content to final printable PDFs, Word documents, PowerPoint decks, and interactive Figma links.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-white py-12 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <span className="block text-3xl sm:text-4xl font-extrabold text-[#17283C] font-['Poppins',sans-serif]">24</span>
              <span className="text-xs sm:text-sm text-[#5C6E82] font-medium mt-1 block">Core Specialized Services</span>
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-extrabold text-[#20B6A3] font-['Poppins',sans-serif]">99.8%</span>
              <span className="text-xs sm:text-sm text-[#5C6E82] font-medium mt-1 block">Format Acceptance Rate</span>
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-extrabold text-[#F2A65A] font-['Poppins',sans-serif]">100%</span>
              <span className="text-xs sm:text-sm text-[#5C6E82] font-medium mt-1 block">Original &amp; Confidential</span>
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-extrabold text-[#17283C] font-['Poppins',sans-serif]">24/7</span>
              <span className="text-xs sm:text-sm text-[#5C6E82] font-medium mt-1 block">WhatsApp Assistance</span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Box */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#17283C] rounded-3xl p-8 sm:p-12 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold font-['Poppins',sans-serif]">
              Have a project or urgent paper formatting requirement?
            </h3>
            <p className="text-gray-300 text-xs sm:text-sm mt-1">
              Submit your document or chat with our team on WhatsApp for an immediate quotation.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/submit"
              className="bg-[#20B6A3] hover:bg-[#1aa392] text-white text-xs sm:text-sm font-semibold px-6 py-3 rounded-xl transition-all shadow-md"
            >
              Submit Project
            </Link>
            <a
              href="https://wa.me/919884215538"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold px-5 py-3 rounded-xl transition-all"
            >
              WhatsApp Us
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
export default About;
