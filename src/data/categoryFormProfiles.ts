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
  /** When null, uses dynamic admin formatting styles list */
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
    categoryName: 'Academic & Research Documentation',
    helperTitle: 'Academic & Research Requirements',
    helperDescription:
      'Tap quick items below or describe your university/journal rules, target citation standard, and chapters needed.',
    requirementChips: [
      'Two-column IEEE / Springer layout',
      'Automated TOC, List of Figures & Tables',
      'Plagiarism check & paraphrasing',
      'Citation & bibliography formatting',
      'Equations, tables & flowcharts cleanup',
    ],
    titleLabel: 'Paper / Thesis / Project Title',
    titlePlaceholder: 'e.g. Design of High-Efficiency Solar Inverter (IEEE Paper / M.E. Thesis)',
    requirementsPlaceholder:
      'Mention target journal/university guidelines, font/margin rules, plagiarism target, or specific chapters to format...',
    styleLabel: 'Formatting / Citation Style',
    styleOptions: null, // Uses dynamic formattingStyles managed in Admin Dashboard
    defaultStyle: 'IEEE',
    outputOptions: ['PDF & DOCX', 'PDF Only', 'DOCX Only', 'LaTeX + PDF'],
    defaultOutput: 'PDF & DOCX',
    pagesLabel: 'Estimated Pages',
    pagesPlaceholder: 'e.g. 8 pages / 65 pages',
    primaryUploadTitle: '1. Raw Manuscript / Draft',
    primaryUploadDesc: 'Upload your Word draft, paper, or project report chapters.',
    templateUploadTitle: '2. University / Journal Template',
    templateUploadDesc: 'Upload college format PDF, IEEE sample, or guideline document.',
  },
  graphic: {
    categoryId: 'graphic',
    categoryName: 'Graphic Design Services',
    helperTitle: 'Creative & Print Design Requirements',
    helperDescription:
      'Let us know where the design will be used (print or social media), preferred colors, and exact text to include.',
    requirementChips: [
      'Print-ready 300 DPI CMYK PDF',
      'Social media post / Instagram sizes',
      'Custom brand color palette & typography',
      'Editable Canva / PSD / AI source file',
      'QR code, sponsor logos & event details',
    ],
    titleLabel: 'Poster / Flyer / Brand Design Title',
    titlePlaceholder: 'e.g. National Tech Symposium Poster / Startup Logo & Brand Kit',
    requirementsPlaceholder:
      'Mention exact text/headlines, preferred theme colors, target audience, or print dimensions (A3, A4, Banner)...',
    styleLabel: 'Design Style / Theme',
    styleOptions: [
      'Modern Minimalist',
      'Bold Promotional',
      'Corporate Branded',
      'Academic / Event Poster',
      'Custom Theme',
    ],
    defaultStyle: 'Modern Minimalist',
    outputOptions: ['Print PDF + PNG/JPG', 'PNG / JPG (High-Res)', 'Editable Source (Canva/AI/PSD) + PDF'],
    defaultOutput: 'Print PDF + PNG/JPG',
    pagesLabel: 'Dimensions / Quantity',
    pagesPlaceholder: 'e.g. A3 Poster, 1080x1080 Post, 3 variants',
    primaryUploadTitle: '1. Text Content / Logos / Photos',
    primaryUploadDesc: 'Upload event text, sponsor logos, or photos to include in the design.',
    templateUploadTitle: '2. Sample Style / Inspiration',
    templateUploadDesc: 'Upload any sample poster, color palette, or reference image.',
  },
  uiux: {
    categoryId: 'uiux',
    categoryName: 'UI/UX & Digital Design Services',
    helperTitle: 'UI/UX & Prototype Requirements',
    helperDescription:
      'Tell us the target platform, core user screens needed, and whether you need interactive Figma prototypes.',
    requirementChips: [
      'Low-fidelity wireframes & user flow',
      'High-fidelity Figma UI screens',
      'Interactive clickable prototype',
      'Light / Dark responsive design system',
      'Developer handoff components & icons',
    ],
    titleLabel: 'App / Website UI Project Title',
    titlePlaceholder: 'e.g. Campus Attendance Mobile App UI / SaaS Analytics Dashboard',
    requirementsPlaceholder:
      'Describe your app/website concept, key user screens (Login, Dashboard, Profile), and brand style...',
    styleLabel: 'Target Platform / Screen Standard',
    styleOptions: [
      'Responsive Web App',
      'Mobile App (iOS & Android)',
      'Admin / SaaS Dashboard',
      'Landing Page UI',
      'Full Figma Design System',
    ],
    defaultStyle: 'Responsive Web App',
    outputOptions: ['Figma Link + Prototype', 'Figma File + PNG/PDF Exports', 'Prototype Review Link Only'],
    defaultOutput: 'Figma Link + Prototype',
    pagesLabel: 'Approx. Screens / Flows',
    pagesPlaceholder: 'e.g. 8–12 screens',
    primaryUploadTitle: '1. Feature List / Rough Sketch',
    primaryUploadDesc: 'Upload app flow notes, rough hand sketches, or feature doc.',
    templateUploadTitle: '2. Brand Kit / UI Inspiration',
    templateUploadDesc: 'Upload logo, brand guidelines, or reference UI screenshots.',
  },
  webdev: {
    categoryId: 'webdev',
    categoryName: 'Website Development Services',
    helperTitle: 'Website & Full-Stack Requirements',
    helperDescription:
      'Select the features your website needs (pages, forms, database, admin panel, or domain/hosting setup).',
    requirementChips: [
      'Mobile-responsive modern UI',
      'Contact / Enquiry form + Email & WhatsApp alert',
      'Admin dashboard + Cloud database (Supabase)',
      'User login / authentication & file uploads',
      'E-Commerce cart & WhatsApp/payment checkout',
      'Domain, SSL & Netlify/Vercel live deployment',
    ],
    titleLabel: 'Website / Web Application Name',
    titlePlaceholder: 'e.g. Clinic Appointment Website / Final-Year Full-Stack Student Portal',
    requirementsPlaceholder:
      'Describe pages needed (Home, About, Services, Contact), key features, database needs, or existing site bugs to fix...',
    styleLabel: 'Website Type / Tech Stack',
    styleOptions: [
      'React + TypeScript Web App',
      'Full-Stack + Cloud Database',
      'Business / Portfolio Website',
      'E-Commerce Online Store',
      'Landing Page',
      'Bug Fix / Redesign / Hosting',
    ],
    defaultStyle: 'React + TypeScript Web App',
    outputOptions: [
      'Live Hosted URL + Source Code',
      'GitHub Repo + Netlify Deploy',
      'ZIP Source Code Package',
      'Live Site Fixes & Updates',
    ],
    defaultOutput: 'Live Hosted URL + Source Code',
    pagesLabel: 'Pages / Modules Scope',
    pagesPlaceholder: 'e.g. 5 pages + Admin Dashboard',
    primaryUploadTitle: '1. Site Content, Logos or Existing Code',
    primaryUploadDesc: 'Upload page text, logo, images, or ZIP code/error screenshots.',
    templateUploadTitle: '2. UI Design / Reference Screenshot',
    templateUploadDesc: 'Upload Figma screenshots or sample website layouts you like.',
  },
  support: {
    categoryId: 'support',
    categoryName: 'Digital & Document Support Services',
    helperTitle: 'Document Support & Conversion Requirements',
    helperDescription:
      'Specify file conversion targets, KB/MB portal limits, presentation slide counts, or formatting issues to fix.',
    requirementChips: [
      'PDF to editable Word / Excel conversion',
      'Exact KB / MB file size optimization',
      'Executive PowerPoint slide deck design',
      'MS Word section breaks, headers & tables fix',
      'Excel formula check & print area setup',
    ],
    titleLabel: 'Document / Task Title',
    titlePlaceholder: 'e.g. Scholarship Portal PDF Compression / Company Pitch PPTX',
    requirementsPlaceholder:
      'Specify exact file limits (e.g. under 200 KB), slide count, conversion needs, or spreadsheet formulas...',
    styleLabel: 'Document Tool / Standard',
    styleOptions: [
      'MS Word Formatting',
      'PowerPoint Presentation',
      'Excel Spreadsheet',
      'PDF Conversion / Portal Size Limit',
      'Digital Portfolio / Resume',
    ],
    defaultStyle: 'MS Word Formatting',
    outputOptions: ['PDF & DOCX', 'PPTX Presentation', 'XLSX Spreadsheet', 'Compressed Portal PDF/JPG'],
    defaultOutput: 'PDF & DOCX',
    pagesLabel: 'Pages / Slides / Files',
    pagesPlaceholder: 'e.g. 20 slides / 10 certificates',
    primaryUploadTitle: '1. Source Files to Process',
    primaryUploadDesc: 'Upload PDFs, scanned notes, Excel sheets, or raw slides.',
    templateUploadTitle: '2. Sample Format / Portal Spec',
    templateUploadDesc: 'Upload target template or portal specification screenshot.',
  },
};

export const getCategoryProfileByNameOrId = (
  categoryNameOrId: string
): CategoryFormProfile => {
  const lower = categoryNameOrId.trim().toLowerCase();
  const matched = Object.values(CATEGORY_FORM_PROFILES).find(
    (profile) =>
      profile.categoryId.toLowerCase() === lower ||
      profile.categoryName.toLowerCase() === lower
  );
  return matched || CATEGORY_FORM_PROFILES.academic;
};
