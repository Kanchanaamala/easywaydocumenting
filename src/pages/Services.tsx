import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  SERVICE_CATEGORIES,
  type ServiceItem,
} from '../data/servicesData';
import { getDefaultConfigBundle, subscribeDynamicConfig } from '../lib/dynamicConfig';
import { trackEvent } from '../lib/analytics';
import {
  Search,
  ArrowRight,
  Clock,
  CheckCircle2,
  X,
  HelpCircle,
} from 'lucide-react';

export const Services: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('cat') || 'all';

  const [servicesList, setServicesList] = useState<ServiceItem[]>(() => getDefaultConfigBundle().services);

  useEffect(() => {
    void trackEvent('service_section_view', {
      buttonId: 'services_catalog_page',
      dedupKey: `service_section_view:catalog:${new Date().toISOString().slice(0, 13)}`,
    });
    return subscribeDynamicConfig((cfg) => {
      setServicesList(cfg.services);
    });
  }, []);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeModalService, setActiveModalService] = useState<ServiceItem | null>(null);

  useEffect(() => {
    const cat = searchParams.get('cat');
    if (cat) {
      setSelectedCategory(cat);
    }
  }, [searchParams]);

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    if (catId === 'all') {
      searchParams.delete('cat');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ cat: catId });
    }
  };

  const filteredServices = useMemo(() => {
    return servicesList.filter((service) => {
      const matchesCategory =
        selectedCategory === 'all' || service.categoryId === selectedCategory;

      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        query === '' ||
        service.name.toLowerCase().includes(query) ||
        service.description.toLowerCase().includes(query) ||
        service.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [servicesList, selectedCategory, searchQuery]);

  return (
    <div className="space-y-12 pb-20">
      {/* Page Header */}
      <section className="bg-[#17283C] text-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#20B6A3] bg-white/10 px-3.5 py-1.5 rounded-full">
              Complete Service Catalog
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-['Poppins',sans-serif] tracking-tight">
              Our Professional Services
            </h1>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
              Browse all specialized solutions across Academic Documentation Formatting, Full-Stack Development, Graphic Design, and UI/UX &amp; Digital Product Design. Select any service to enquire or get a quote.
            </p>
          </div>
        </div>
      </section>

      {/* Control Bar: Categories & Search */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-gray-100 space-y-5">
          
          {/* Top row: Search input & stats */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative w-full md:max-w-md">
              <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search services (e.g., IEEE, Thesis, Poster, Figma, PDF)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-10 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] focus:border-transparent text-sm bg-[#F7F5F0]/50"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
              <span className="text-xs text-[#5C6E82] font-medium">
                Showing <strong className="text-[#17283C]">{filteredServices.length}</strong> of {servicesList.length} services
              </span>
              <Link
                to="/submit"
                onClick={() => void trackEvent('quotation_click', { buttonId: 'services_get_custom_quote' })}
                className="bg-[#20B6A3] hover:bg-[#1aa392] active:scale-95 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-all shrink-0"
              >
                Get a Custom Quote
              </Link>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none pt-2 border-t border-gray-100">
            <button
              onClick={() => handleCategoryChange('all')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-[#17283C] text-white shadow-md'
                  : 'bg-[#F7F5F0] text-[#5C6E82] hover:bg-gray-200 hover:text-[#17283C]'
              }`}
            >
              All Categories ({servicesList.length})
            </button>

            {SERVICE_CATEGORIES.map((cat) => {
              const count = servicesList.filter((s) => s.categoryId === cat.id).length;
              const isSelected = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 flex items-center gap-2 ${
                    isSelected
                      ? 'bg-[#17283C] text-white shadow-md'
                      : 'bg-[#F7F5F0] text-[#5C6E82] hover:bg-gray-200 hover:text-[#17283C]'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      isSelected ? 'bg-[#20B6A3] text-white' : 'bg-gray-200 text-[#17283C]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {filteredServices.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl p-8 border border-gray-100 space-y-4">
            <HelpCircle className="w-12 h-12 text-[#F2A65A] mx-auto" />
            <h3 className="text-lg font-bold text-[#17283C]">No services matched your query</h3>
            <p className="text-sm text-[#5C6E82]">
              Try clearing your search term or browsing all categories.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                handleCategoryChange('all');
              }}
              className="bg-[#17283C] text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => (
              <div
                key={service.id}
                className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl border border-gray-100 hover:border-[#20B6A3]/40 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Category badge & turnaround time */}
                  <div className="flex items-center justify-between mb-3 text-xs">
                    <span className="font-semibold text-[10px] uppercase tracking-wider text-[#20B6A3] bg-[#20B6A3]/10 px-2.5 py-1 rounded-md">
                      {service.category.split(' ')[0]}
                    </span>
                    <span className="text-gray-400 font-medium flex items-center gap-1 text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      {service.turnaround}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] group-hover:text-[#20B6A3] transition-colors mb-2">
                    {service.name}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-[#5C6E82] leading-relaxed mb-4 line-clamp-3">
                    {service.description}
                  </p>

                  {/* Quick Feature bullets */}
                  <ul className="space-y-1.5 mb-5 border-t border-gray-50 pt-3">
                    {service.features.map((feat, i) => (
                      <li key={i} className="text-[11px] text-[#263445] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#20B6A3] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bottom Buttons: Enquire & View Details */}
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      setActiveModalService(service);
                      void trackEvent('service_click', {
                        serviceCategory: service.category,
                        subservice: service.name,
                        buttonId: `view_details_${service.id}`,
                      });
                    }}
                    className="text-xs font-semibold text-[#5C6E82] hover:text-[#17283C] px-2 py-1.5 rounded hover:bg-gray-100 transition-colors"
                  >
                    View Details
                  </button>

                  <Link
                    to={`/submit?service=${encodeURIComponent(service.name)}&cat=${encodeURIComponent(service.category)}`}
                    onClick={() =>
                      void trackEvent('service_click', {
                        serviceCategory: service.category,
                        subservice: service.name,
                        buttonId: `enquire_${service.id}`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 bg-[#17283C] hover:bg-[#20B6A3] active:scale-95 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-sm group-hover:shadow"
                  >
                    <span>Enquire</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SERVICE DETAILS MODAL */}
      {activeModalService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative space-y-6">
            <button
              onClick={() => setActiveModalService(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#20B6A3] bg-[#20B6A3]/10 px-2.5 py-1 rounded-md">
                {activeModalService.category}
              </span>
              <h3 className="text-xl font-bold font-['Poppins',sans-serif] text-[#17283C] mt-2">
                {activeModalService.name}
              </h3>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-[#5C6E82] leading-relaxed">
              <p>{activeModalService.description}</p>

              <div className="bg-[#F7F5F0] rounded-xl p-4 space-y-2 border border-gray-200">
                <span className="text-xs font-bold text-[#17283C] block">Service Highlights &amp; Scope:</span>
                <ul className="space-y-1.5">
                  {activeModalService.features.map((f, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-[#263445]">
                      <CheckCircle2 className="w-4 h-4 text-[#20B6A3]" />
                      <span>{f}</span>
                    </li>
                  ))}
                  <li className="flex items-center gap-2 text-xs text-[#263445]">
                    <Clock className="w-4 h-4 text-[#F2A65A]" />
                    <span>Standard turnaround: <strong>{activeModalService.turnaround}</strong> (Express available)</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-gray-100">
              <button
                onClick={() => setActiveModalService(null)}
                className="px-4 py-2.5 text-xs font-semibold text-gray-600 hover:text-gray-800"
              >
                Close
              </button>
              <Link
                to={`/submit?service=${encodeURIComponent(activeModalService.name)}&cat=${encodeURIComponent(activeModalService.category)}`}
                className="inline-flex items-center gap-2 bg-[#20B6A3] hover:bg-[#1aa392] active:scale-95 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md transition-all"
              >
                <span>Proceed to Enquiry</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Need something custom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
              Need a custom package or combined services?
            </h3>
            <p className="text-xs text-[#5C6E82]">
              Select multiple services in our project submission form or contact us directly on WhatsApp for custom scoping.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/submit"
              onClick={() => void trackEvent('quotation_click', { buttonId: 'services_bottom_cta' })}
              className="bg-[#17283C] hover:bg-[#20B6A3] active:scale-95 text-white text-xs font-semibold px-5 py-3 rounded-xl transition-colors"
            >
              Multi-Service Form
            </Link>
            <a
              href="https://wa.me/919884215538"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void trackEvent('whatsapp_enquiry_click', { buttonId: 'services_bottom_whatsapp' })}
              className="bg-[#20B6A3] hover:bg-[#1aa392] active:scale-95 text-white text-xs font-semibold px-5 py-3 rounded-xl transition-colors"
            >
              WhatsApp Us
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
export default Services;
