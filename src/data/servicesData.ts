export type ServiceCategoryId = 'academic' | 'webdev' | 'graphic' | 'uiux';

export interface ServiceItem {
  id: string;
  name: string;
  category: string;
  categoryId: ServiceCategoryId;
  description: string;
  features: string[];
  turnaround: string;
  popular?: boolean;
}

export interface ServiceCategory {
  id: ServiceCategoryId;
  name: string;
  badge: string;
  description: string;
  iconName: string;
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: 'academic',
    name: 'Academic Documentation Formatting',
    badge: '6 Core Services',
    description:
      'Publication-ready formatting for project reports, theses, dissertations, research papers, journals, and IEEE / Springer templates.',
    iconName: 'GraduationCap',
  },
  {
    id: 'webdev',
    name: 'Website Development',
    badge: '6 Core Services',
    description:
      'Modern, responsive business, portfolio, landing page, and educational websites with ongoing maintenance support.',
    iconName: 'Code2',
  },
  {
    id: 'graphic',
    name: 'Graphic Design',
    badge: '6 Core Services',
    description:
      'Clean posters, flyers, brochures, social media creatives, book covers, certificates, and presentation graphics.',
    iconName: 'Palette',
  },
  {
    id: 'uiux',
    name: 'UI/UX & Digital Design',
    badge: '6 Core Services',
    description:
      'User-focused website and mobile UI/UX design, dashboards, wireframes, responsive layouts, and Figma developer handoff.',
    iconName: 'Layout',
  },
];

export const ALL_SERVICES: ServiceItem[] = [
  // 1. Academic Documentation Formatting (6)
  {
    id: 'acad-project-report',
    name: 'Project Report Formatting',
    category: 'Academic Documentation Formatting',
    categoryId: 'academic',
    description:
      'Structured mini-project and final-year academic reports with clean headings, figures, tables, and automated TOC.',
    features: ['Heading hierarchy & numbering', 'Automated TOC, LOF & LOT', 'Print-ready PDF & DOCX'],
    turnaround: '24–48 Hours',
    popular: true,
  },
  {
    id: 'acad-thesis-dissertation',
    name: 'Thesis & Dissertation Formatting',
    category: 'Academic Documentation Formatting',
    categoryId: 'academic',
    description:
      'Complete formatting of masters and doctoral theses adhering strictly to university front-matter and binding guidelines.',
    features: ['University template compliance', 'Chapter & appendix alignment', 'Citation & margin verification'],
    turnaround: '2–4 Days',
    popular: true,
  },
  {
    id: 'acad-research-paper',
    name: 'Research Paper Formatting',
    category: 'Academic Documentation Formatting',
    categoryId: 'academic',
    description:
      'Manuscript layout styling for academic papers including equations, tables, citations, and bibliography formatting.',
    features: ['Column & margin alignment', 'Citation & reference styling', 'Clean figure placement'],
    turnaround: '24–48 Hours',
    popular: true,
  },
  {
    id: 'acad-journal-conference',
    name: 'Journal & Conference Paper Formatting',
    category: 'Academic Documentation Formatting',
    categoryId: 'academic',
    description:
      'Accurate manuscript preparation tailored to peer-reviewed journal and international conference submission rules.',
    features: ['Target author guidelines', 'Page-limit optimization', 'High-res figure formatting'],
    turnaround: '24–48 Hours',
  },
  {
    id: 'acad-ieee-springer',
    name: 'IEEE / Springer Formatting',
    category: 'Academic Documentation Formatting',
    categoryId: 'academic',
    description:
      'Precision layout in official IEEE double-column and Springer LNCS / journal templates in Word or LaTeX.',
    features: ['Official template strictness', 'Author blocks & bios', 'Reference schema compliance'],
    turnaround: '24 Hours',
    popular: true,
  },
  {
    id: 'acad-proofreading-pdf',
    name: 'Proofreading & PDF Editing',
    category: 'Academic Documentation Formatting',
    categoryId: 'academic',
    description:
      'Thorough grammar refinement, spelling cleanup, layout polish, and clean PDF edits for ready-to-submit documents.',
    features: ['Grammar & clarity polish', 'Typographical consistency', 'Clean PDF text & page edits'],
    turnaround: '12–24 Hours',
  },

  // 2. Website Development (6)
  {
    id: 'web-business-website',
    name: 'Business Website Development',
    category: 'Website Development',
    categoryId: 'webdev',
    description:
      'Professional multi-page company websites built for speed, clarity, lead capture, and strong brand credibility.',
    features: ['Clean modern UI', 'Enquiry & contact integration', 'SEO-ready structure'],
    turnaround: '5–10 Days',
    popular: true,
  },
  {
    id: 'web-portfolio-website',
    name: 'Portfolio Website Development',
    category: 'Website Development',
    categoryId: 'webdev',
    description:
      'Personal, academic, or creative portfolio websites that showcase your projects, publications, and credentials cleanly.',
    features: ['Custom project showcase', 'Resume & contact links', 'Fast mobile performance'],
    turnaround: '3–5 Days',
  },
  {
    id: 'web-landing-page',
    name: 'Landing Page Development',
    category: 'Website Development',
    categoryId: 'webdev',
    description:
      'Focused high-conversion single-page websites for events, product launches, workshops, or service campaigns.',
    features: ['Clear CTA hierarchy', 'Fast load speed', 'Mobile-first layout'],
    turnaround: '2–4 Days',
    popular: true,
  },
  {
    id: 'web-educational-website',
    name: 'Educational Website Development',
    category: 'Website Development',
    categoryId: 'webdev',
    description:
      'Dedicated portals for academic departments, courses, workshops, symposiums, and student resource hubs.',
    features: ['Course & event schedules', 'Registration & enquiry flows', 'Accessible navigation'],
    turnaround: '5–10 Days',
  },
  {
    id: 'web-responsive-design',
    name: 'Responsive Website Design',
    category: 'Website Development',
    categoryId: 'webdev',
    description:
      'Adaptive website frontends engineered to look crisp and function smoothly across desktop, tablet, and mobile screens.',
    features: ['Fluid grid breakpoints', 'Touch-friendly controls', 'Cross-browser testing'],
    turnaround: '3–6 Days',
  },
  {
    id: 'web-maintenance',
    name: 'Website Maintenance',
    category: 'Website Development',
    categoryId: 'webdev',
    description:
      'Reliable content updates, UI fixes, speed optimization, broken link repairs, and ongoing website upkeep.',
    features: ['Content & asset updates', 'Layout & responsive fixes', 'Performance checks'],
    turnaround: '24–48 Hours',
  },

  // 3. Graphic Design (6)
  {
    id: 'gfx-poster-flyer',
    name: 'Poster & Flyer Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Eye-catching posters and flyers for technical symposiums, college fests, academic conferences, and promotions.',
    features: ['Print-ready 300 DPI PDF', 'Clear visual hierarchy', 'Custom dimensions (A3/A4)'],
    turnaround: '24–48 Hours',
    popular: true,
  },
  {
    id: 'gfx-brochure',
    name: 'Brochure Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Bi-fold, tri-fold, and multi-page event or company brochures designed with structured typography and clean layouts.',
    features: ['Print & digital spreads', 'Brand-aligned palette', 'High-resolution export'],
    turnaround: '2–3 Days',
  },
  {
    id: 'gfx-social-media',
    name: 'Social Media Creatives',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Consistent posts, stories, announcements, and campaign banners sized cleanly for Instagram, LinkedIn, and WhatsApp.',
    features: ['Platform-exact aspect ratios', 'Readable typography', 'Fast turnaround'],
    turnaround: '24 Hours',
    popular: true,
  },
  {
    id: 'gfx-book-cover',
    name: 'Book Cover Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Custom front, spine, and back covers for academic textbooks, monographs, project volumes, and digital e-books.',
    features: ['Print spine calculation', 'E-book & print ready', 'Clean title composition'],
    turnaround: '2–3 Days',
  },
  {
    id: 'gfx-certificate',
    name: 'Certificate Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Elegant participation, merit, workshop, and appreciation certificates with balanced borders, seals, and signatures.',
    features: ['Print & PDF ready', 'Custom border & seal layout', 'Editable template option'],
    turnaround: '24 Hours',
  },
  {
    id: 'gfx-presentation',
    name: 'Presentation Graphics',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Polished slide decks, custom diagrams, infographics, and clean data visuals for thesis defenses and pitches.',
    features: ['Consistent slide masters', 'Custom vector diagrams', 'PPTX & PDF delivery'],
    turnaround: '24–48 Hours',
    popular: true,
  },

  // 4. UI/UX & Digital Design (6)
  {
    id: 'uiux-website',
    name: 'Website UI/UX Design',
    category: 'UI/UX & Digital Design',
    categoryId: 'uiux',
    description:
      'Clean, conversion-friendly website interfaces designed with structured spacing, typography, and intuitive user journeys.',
    features: ['Desktop & mobile views', 'Modern component library', 'Interactive preview'],
    turnaround: '2–5 Days',
    popular: true,
  },
  {
    id: 'uiux-mobile-app',
    name: 'Mobile App UI/UX Design',
    category: 'UI/UX & Digital Design',
    categoryId: 'uiux',
    description:
      'Intuitive iOS and Android app interfaces crafted around thumb-friendly ergonomics and seamless screen-to-screen flows.',
    features: ['Complete app user flows', 'Consistent UI components', 'Interactive prototype'],
    turnaround: '3–6 Days',
    popular: true,
  },
  {
    id: 'uiux-dashboard',
    name: 'Dashboard Design',
    category: 'UI/UX & Digital Design',
    categoryId: 'uiux',
    description:
      'Data-rich SaaS, analytics, and admin dashboard UI focused on scannable KPIs, filters, and clean table hierarchy.',
    features: ['KPI & chart layouts', 'Clear filter controls', 'Light & dark themes'],
    turnaround: '3–5 Days',
  },
  {
    id: 'uiux-wireframing',
    name: 'Wireframing & Prototyping',
    category: 'UI/UX & Digital Design',
    categoryId: 'uiux',
    description:
      'Low-to-high fidelity structural wireframes and clickable prototypes to validate flows before development begins.',
    features: ['Information architecture', 'Clickable user journeys', 'Fast iteration feedback'],
    turnaround: '24–48 Hours',
  },
  {
    id: 'uiux-responsive',
    name: 'Responsive UI Design',
    category: 'UI/UX & Digital Design',
    categoryId: 'uiux',
    description:
      'Consistent interface adaptation across mobile, tablet, and desktop viewports with clean auto-layout rules.',
    features: ['Multi-breakpoint frames', 'Auto-layout alignment', 'Consistent spacing tokens'],
    turnaround: '2–4 Days',
  },
  {
    id: 'uiux-figma-handoff',
    name: 'Figma Design & Developer Handoff',
    category: 'UI/UX & Digital Design',
    categoryId: 'uiux',
    description:
      'Organized Figma files with design tokens, reusable variants, typography scales, and exportable assets for developers.',
    features: ['Structured Figma layers', 'Design system tokens', 'Ready-to-inspect components'],
    turnaround: '2–4 Days',
    popular: true,
  },
];
