import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { recordPageView } from '../lib/analytics';

interface SEOProps {
  title?: string;
  description?: string;
}

const PAGE_SEO: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Easy Way Documenting | Your Ideas. Our Expertise. Perfectly Presented.',
    description: 'Transform your raw research, thesis, and creative drafts into professional, publication-ready results. Academic formatting, graphic design, and UI/UX solutions.',
  },
  '/about': {
    title: 'About Us | Easy Way Documenting – Academic & Creative Partner',
    description: 'Learn about our mission, precision standards, and how Easy Way Documenting bridges the gap between raw research and publication-grade perfection.',
  },
  '/services': {
    title: 'Our Services | Documentation, Web Development & Design Solutions',
    description: 'Explore specialized services across Academic Documentation Formatting, Website Development, Graphic Design, and UI/UX & Digital Design.',
  },
  '/how-it-works': {
    title: 'How It Works | 4 Simple Steps to Publication-Ready Work',
    description: 'Discover our transparent 4-step workflow: choose your service, upload your raw files & templates, receive quotation, and get final delivery.',
  },
  '/submit': {
    title: 'Submit Your Project Enquiry | Easy Way Documenting',
    description: 'Submit your research paper, thesis, poster, or digital design requirements with our multi-section form and secure drag-and-drop file uploader.',
  },
  '/feedback': {
    title: 'Client Feedback & Reviews | Easy Way Documenting',
    description: 'Read verified testimonials from scholars, students, and businesses who trust Easy Way Documenting. Submit your own review and rating.',
  },
  '/contact': {
    title: 'Contact Us | Easy Way Documenting – Phone, WhatsApp & Telegram',
    description: 'Get in touch directly with our service coordination desk via WhatsApp (+91 98842 15538), Phone, Email, or Telegram for fast project quotations.',
  },
  '/admin': {
    title: 'Admin Operations & Analytics Dashboard | Easy Way Documenting',
    description: 'Secure admin portal to manage enquiries, track real-time analytics, review attachments, and moderate client feedback.',
  },
};

export const SEO: React.FC<SEOProps> = ({ title, description }) => {
  const { pathname } = useLocation();

  useEffect(() => {
    const pageData = PAGE_SEO[pathname] || PAGE_SEO['/'];
    const activeTitle = title || pageData.title;
    const activeDesc = description || pageData.description;

    document.title = activeTitle;

    // Update meta description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', activeDesc);
    } else {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      metaDesc.setAttribute('content', activeDesc);
      document.head.appendChild(metaDesc);
    }

    // Update OG title & description
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', activeTitle);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', activeDesc);

    // Record visitor page view
    recordPageView(pathname, activeTitle);
  }, [pathname, title, description]);

  return null;
};
export default SEO;
