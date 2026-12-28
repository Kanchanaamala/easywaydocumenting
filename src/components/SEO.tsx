import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  recordPageView,
  trackScrollMilestonesForPage,
  setCachedAnalyticsSettings,
} from '../lib/analytics';
import { subscribeDynamicConfig } from '../lib/dynamicConfig';

interface SEOProps {
  title?: string;
  description?: string;
}

const PAGE_SEO: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Easy Way Documenting | Your Ideas. Our Expertise. Perfectly Presented.',
    description: 'Transform your raw research, thesis, and creative drafts into professional, publication-ready results. Academic formatting, web development, graphic design, and UI/UX solutions.',
  },
  '/about': {
    title: 'About Us | Easy Way Documenting – Academic & Creative Partner',
    description: 'Learn about our mission, precision standards, and how Easy Way Documenting bridges the gap between raw research and publication-grade perfection.',
  },
  '/services': {
    title: 'Our Services | Documentation, Full-Stack & Design Solutions',
    description: 'Explore specialized services across Academic Documentation Formatting, Full-Stack Development, Graphic Design, and UI/UX & Digital Product Design.',
  },
  '/how-it-works': {
    title: 'How It Works | 4 Simple Steps to Publication-Ready Work',
    description: 'Discover our transparent 4-step workflow: choose your service, submit requirements, receive quotation, and get final delivery.',
  },
  '/submit': {
    title: 'Submit Your Project Enquiry | Easy Way Documenting',
    description: 'Submit your academic formatting, website development, graphic design, or UI/UX enquiry in under a minute.',
  },
  '/feedback': {
    title: 'Client Feedback & Reviews | Easy Way Documenting',
    description: 'Read verified testimonials from scholars, students, and businesses who trust Easy Way Documenting. Submit your own review and rating.',
  },
  '/contact': {
    title: 'Contact Us | Easy Way Documenting – Phone, WhatsApp & Email',
    description: 'Get in touch directly with our service coordination desk via WhatsApp (+91 98842 15538), Phone, Email, or Instagram for fast project quotations.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Easy Way Documenting',
    description: 'Learn how Easy Way Documenting handles customer enquiries, uploaded manuscripts, and privacy-first website analytics safely.',
  },
  '/terms': {
    title: 'Terms of Service | Easy Way Documenting',
    description: 'Read the service scope, confidentiality commitments, revision policy, and delivery terms for Easy Way Documenting.',
  },
  '/admin': {
    title: 'Admin Operations & Analytics Dashboard | Easy Way Documenting',
    description: 'Secure admin portal to manage enquiries, track real-time analytics, review leads, and view business intelligence.',
  },
};

export const SEO: React.FC<SEOProps> = ({ title, description }) => {
  const { pathname } = useLocation();

  useEffect(() => {
    return subscribeDynamicConfig((cfg) => {
      setCachedAnalyticsSettings(cfg.analyticsSettings);
    });
  }, []);

  useEffect(() => {
    const pageData = PAGE_SEO[pathname] || PAGE_SEO['/'];
    const activeTitle = title || pageData.title;
    const activeDesc = description || pageData.description;

    document.title = activeTitle;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', activeDesc);
    } else {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      metaDesc.setAttribute('content', activeDesc);
      document.head.appendChild(metaDesc);
    }

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', activeTitle);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', activeDesc);

    void recordPageView(pathname, activeTitle);
    const cleanupScroll = trackScrollMilestonesForPage(pathname);
    return () => {
      cleanupScroll();
    };
  }, [pathname, title, description]);

  return null;
};
export default SEO;
