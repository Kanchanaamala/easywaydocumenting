import type { ServiceCategoryId } from './servicesData';

export interface CategoryFormProfile {
  categoryId: ServiceCategoryId;
  categoryName: string;
  helperTitle: string;
  helperDescription: string;
  requirementChips: string[];
  titleLabel: string;
  titlePlaceholder: string;
  requirementsPlaceholder: string;
  styleLabel: string;
  styleOptions: string[] | null;
  defaultStyle: string;
  outputOptions: string[];
  defaultOutput: string;
  pagesLabel: string;
  pagesPlaceholder: string;
  primaryUploadTitle: string;
  primaryUploadDesc: string;
  templateUploadTitle: string;
  templateUploadDesc: string;
}

export const CATEGORY_FORM_PROFILES: Record<ServiceCategoryId, CategoryFormProfile> = {
  academic: {
    categoryId: 'academic',
    categoryName: 'Academic Documentation Formatting',
    helperTitle: 'Academic Documentation Formatting',
    helperDescription: 'Select one or more formatting services below and share your brief requirement.',
    requirementChips: [
      'IEEE / Springer formatting',
      'University thesis guidelines',
      'Automated TOC & references',
      'Proofreading & PDF cleanup',
    ],
    titleLabel: 'Project / Paper Title',
    titlePlaceholder: 'e.g. Final Year Project Report / IEEE Paper',
    requirementsPlaceholder: 'Mention university/journal rules, page count, or target deadline (optional)...',
    styleLabel: 'Formatting Style',
    styleOptions: null,
    defaultStyle: 'IEEE',
    outputOptions: ['PDF & DOCX', 'PDF Only', 'DOCX Only'],
    defaultOutput: 'PDF & DOCX',
    pagesLabel: 'Estimated Pages',
    pagesPlaceholder: 'e.g. 10 pages',
    primaryUploadTitle: 'Manuscript / Draft',
    primaryUploadDesc: 'Upload draft document',
    templateUploadTitle: 'Reference Template',
    templateUploadDesc: 'Upload guideline PDF',
  },
  webdev: {
    categoryId: 'webdev',
    categoryName: 'Full-Stack Development',
    helperTitle: 'Full-Stack Development',
    helperDescription: 'Pick the website, API, or full-stack service you need and describe your goals briefly.',
    requirementChips: [
      'Mobile-responsive pages',
      'Contact / enquiry form',
      'Modern landing page',
      'Existing site fixes',
    ],
    titleLabel: 'Website Project Title',
    titlePlaceholder: 'e.g. Business Website / Personal Portfolio',
    requirementsPlaceholder: 'Briefly mention pages needed, style preference, or live URL (optional)...',
    styleLabel: 'Website Type',
    styleOptions: ['Business Website', 'Portfolio', 'Landing Page', 'Educational Portal'],
    defaultStyle: 'Business Website',
    outputOptions: ['Live Website + Source Code'],
    defaultOutput: 'Live Website + Source Code',
    pagesLabel: 'Estimated Pages',
    pagesPlaceholder: 'e.g. 5 pages',
    primaryUploadTitle: 'Content / Logo',
    primaryUploadDesc: 'Upload logo or text',
    templateUploadTitle: 'Reference Site',
    templateUploadDesc: 'Upload inspiration',
  },
  graphic: {
    categoryId: 'graphic',
    categoryName: 'Graphic Design',
    helperTitle: 'Graphic Design',
    helperDescription: 'Select the design deliverable you need and share key text or theme preferences.',
    requirementChips: [
      'Print-ready 300 DPI PDF',
      'Social media sizes',
      'Custom color palette',
      'Editable source file',
    ],
    titleLabel: 'Design Title',
    titlePlaceholder: 'e.g. Symposium Poster / Event Certificate',
    requirementsPlaceholder: 'Share dimensions, theme colors, or text to include (optional)...',
    styleLabel: 'Design Style',
    styleOptions: ['Modern Minimalist', 'Bold Promotional', 'Corporate Branded'],
    defaultStyle: 'Modern Minimalist',
    outputOptions: ['Print PDF + PNG/JPG'],
    defaultOutput: 'Print PDF + PNG/JPG',
    pagesLabel: 'Quantity / Size',
    pagesPlaceholder: 'e.g. A3 Poster',
    primaryUploadTitle: 'Logos / Text',
    primaryUploadDesc: 'Upload design assets',
    templateUploadTitle: 'Sample Design',
    templateUploadDesc: 'Upload reference',
  },
  uiux: {
    categoryId: 'uiux',
    categoryName: 'UI/UX & Digital Product Design',
    helperTitle: 'UI/UX & Digital Product Design',
    helperDescription: 'Choose the UI/UX capability you need and tell us a little about your product or screens.',
    requirementChips: [
      'Figma screens & prototype',
      'Mobile app user flows',
      'Dashboard UI layout',
      'Developer handoff kit',
    ],
    titleLabel: 'UI/UX Project Title',
    titlePlaceholder: 'e.g. Mobile App UI / SaaS Dashboard',
    requirementsPlaceholder: 'Briefly describe target platform, key screens, or Figma needs (optional)...',
    styleLabel: 'Target Platform',
    styleOptions: ['Responsive Web App', 'Mobile App', 'Admin Dashboard'],
    defaultStyle: 'Responsive Web App',
    outputOptions: ['Figma Link + Prototype'],
    defaultOutput: 'Figma Link + Prototype',
    pagesLabel: 'Approx. Screens',
    pagesPlaceholder: 'e.g. 8 screens',
    primaryUploadTitle: 'Feature Notes',
    primaryUploadDesc: 'Upload feature doc',
    templateUploadTitle: 'UI Reference',
    templateUploadDesc: 'Upload reference UI',
  },
};

export const getCategoryProfileByNameOrId = (categoryNameOrId: string): CategoryFormProfile => {
  const normalized = (categoryNameOrId || '').trim().toLowerCase();

  if (normalized.includes('web')) {
    return CATEGORY_FORM_PROFILES.webdev;
  }
  if (normalized.includes('graphic')) {
    return CATEGORY_FORM_PROFILES.graphic;
  }
  if (normalized.includes('ui') || normalized.includes('ux')) {
    return CATEGORY_FORM_PROFILES.uiux;
  }
  return CATEGORY_FORM_PROFILES.academic;
};
