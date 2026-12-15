import React from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2 } from 'lucide-react';

export const TermsOfService: React.FC = () => {
  return (
    <div className="pb-16">
      <section className="bg-[#17283C] text-white py-12 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full">
            <FileCheck2 className="w-3.5 h-3.5" />
            Service Guidelines
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-['Poppins',sans-serif]">
            Terms of Service
          </h1>
          <p className="text-xs sm:text-sm text-gray-300">
            Last Updated: December 2026 &bull; Easy Way Documenting
          </p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 mt-10">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-5 text-sm text-[#263445] leading-relaxed">
          <div>
            <h2 className="text-lg font-bold text-[#17283C] mb-1.5">1. Scope of Services</h2>
            <p className="text-xs sm:text-sm text-[#5C6E82]">
              Easy Way Documenting provides formatting, editing, website development, graphic design, and UI/UX design services based on the requirements and source materials supplied by clients.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#17283C] mb-1.5">2. Quotations, Timelines &amp; Confirmations</h2>
            <p className="text-xs sm:text-sm text-[#5C6E82]">
              Submitting an enquiry does not automatically bind either party until project scope, delivery timeline, and pricing are mutually confirmed via WhatsApp or Email.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#17283C] mb-1.5">3. Revisions &amp; Deliverables</h2>
            <p className="text-xs sm:text-sm text-[#5C6E82]">
              Post-delivery formatting or layout adjustments within the originally agreed scope are addressed promptly so submitted documents or designs match client expectations.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#17283C] mb-1.5">4. Intellectual Property</h2>
            <p className="text-xs sm:text-sm text-[#5C6E82]">
              Clients retain full ownership of all raw manuscripts, logos, content, and final deliverables prepared specifically for their confirmed project orders.
            </p>
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
            <Link to="/privacy-policy" className="text-[#20B6A3] font-semibold hover:underline">
              Read Privacy Policy →
            </Link>
            <Link to="/contact" className="text-[#17283C] font-semibold hover:underline">
              Contact Coordination Desk
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TermsOfService;
