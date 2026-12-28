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
    name: 'Full-Stack Development',
    badge: '7 Core Services',
    description:
      'End-to-end websites, full-stack web apps, e-commerce platforms, frontend & backend engineering, database/cloud setup, and maintenance.',
    iconName: 'Code2',
  },
  {
    id: 'graphic',
    name: 'Graphic Design',
    badge: '8 Core Services',
    description:
      'Social media design, marketing & advertising graphics, print publications, academic graphics, presentations, business branding, and event invitations.',
    iconName: 'Palette',
  },
  {
    id: 'uiux',
    name: 'UI/UX & Digital Product Design',
    badge: '7 Core Services',
    description:
      'User-centered website & mobile app UI/UX design, dashboard interfaces, UX research, wireframing, visual UI systems, and UX audits.',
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

  // 2. Full-Stack Development (7)
  {
    id: 'fs-website-dev',
    name: 'Website Development',
    category: 'Full-Stack Development',
    categoryId: 'webdev',
    description:
      'Custom responsive websites engineered for businesses, institutions, portfolios, and academic showcases.',
    features: ['Mobile-first architecture', 'Fast static/edge loading', 'Enquiry & SEO setup'],
    turnaround: '5–10 Days',
    popular: true,
  },
  {
    id: 'fs-webapp-dev',
    name: 'Full-Stack Web Application Development',
    category: 'Full-Stack Development',
    categoryId: 'webdev',
    description:
      'Complete web applications with frontend interfaces, backend APIs, user authentication, and admin dashboards.',
    features: ['Frontend + Backend APIs', 'Role-based authentication', 'Cloud DB integration'],
    turnaround: '7–14 Days',
    popular: true,
  },
  {
    id: 'fs-ecommerce-dev',
    name: 'E-Commerce Development',
    category: 'Full-Stack Development',
    categoryId: 'webdev',
    description:
      'Scalable online storefronts with product catalogs, cart flows, order management, and checkout integration.',
    features: ['Catalog & filter UX', 'Cart & order management', 'WhatsApp / payment workflows'],
    turnaround: '7–14 Days',
  },
  {
    id: 'fs-frontend-dev',
    name: 'Frontend Development',
    category: 'Full-Stack Development',
    categoryId: 'webdev',
    description:
      'Clean, interactive React, TypeScript, and Tailwind CSS interfaces built with pixel accuracy and accessibility.',
    features: ['Component architecture', 'Responsive breakpoints', 'Clean state management'],
    turnaround: '3–7 Days',
  },
  {
    id: 'fs-backend-dev',
    name: 'Backend Development',
    category: 'Full-Stack Development',
    categoryId: 'webdev',
    description:
      'Secure REST APIs, serverless edge functions, validation pipelines, webhooks, and email/WhatsApp automation.',
    features: ['REST API & Worker endpoints', 'Input validation & auth', 'Webhook integrations'],
    turnaround: '3–7 Days',
  },
  {
    id: 'fs-database-cloud',
    name: 'Database & Cloud Services',
    category: 'Full-Stack Development',
    categoryId: 'webdev',
    description:
      'PostgreSQL / Supabase schema architecture, Row Level Security policies, cloud storage buckets, and Cloudflare deployments.',
    features: ['Relational DB & RLS design', 'Private file storage', 'Cloudflare / Vercel hosting'],
    turnaround: '2–5 Days',
  },
  {
    id: 'fs-maintenance-support',
    name: 'Website Maintenance & Support',
    category: 'Full-Stack Development',
    categoryId: 'webdev',
    description:
      'Ongoing content updates, bug fixes, UI refinements, performance checks, and security updates.',
    features: ['Bug & layout repairs', 'Content & media updates', 'Uptime & speed tuning'],
    turnaround: '24–48 Hours',
  },

  // 3. Graphic Design (8)
  {
    id: 'gfx-social-media',
    name: 'Social Media Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Scroll-stopping Instagram posts, stories, reels covers, carousels, and WhatsApp promotional creatives.',
    features: ['Platform-exact dimensions', 'Brand-aligned typography', 'High-res PNG/JPG exports'],
    turnaround: '24 Hours',
    popular: true,
  },
  {
    id: 'gfx-marketing-ad',
    name: 'Marketing & Advertising Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Conversion-focused promotional banners, campaign ads, hoardings, standees, and seasonal offer visuals.',
    features: ['Clear headline hierarchy', 'Print & digital formats', 'Ad platform sizing'],
    turnaround: '24–48 Hours',
  },
  {
    id: 'gfx-print-publication',
    name: 'Print & Publication Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Print-ready flyers, multi-fold brochures, booklets, magazine spreads, and book cover layouts in 300 DPI CMYK.',
    features: ['Bleed & trim marks included', 'CMYK press-ready PDF', 'Balanced grid spreads'],
    turnaround: '2–4 Days',
  },
  {
    id: 'gfx-academic-edu',
    name: 'Academic & Educational Graphic Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Symposium posters, conference graphical abstracts, research infographics, lab manuals, and educational charts.',
    features: ['Clear technical diagrams', 'A0/A1 symposium sizing', 'Vector illustrations'],
    turnaround: '24–48 Hours',
    popular: true,
  },
  {
    id: 'gfx-presentation-doc',
    name: 'Presentation & Document Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Polished PowerPoint pitch decks, thesis defense slides, company profiles, and formatted PDF brochures.',
    features: ['Custom slide masters', 'Clean chart & icon styling', 'PPTX & PDF delivery'],
    turnaround: '24–48 Hours',
    popular: true,
  },
  {
    id: 'gfx-business-corp',
    name: 'Business & Corporate Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Professional logos, visiting cards, letterheads, ID cards, email signatures, and brand identity kits.',
    features: ['Vector logo assets', 'Brand stationery suite', 'Editable source options'],
    turnaround: '2–4 Days',
  },
  {
    id: 'gfx-digital-visual',
    name: 'Digital & Visual Content Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Custom YouTube thumbnails, blog headers, digital e-book graphics, icons, and web campaign banners.',
    features: ['Crisp retina exports', 'Custom visual compositing', 'Consistent style tokens'],
    turnaround: '24–48 Hours',
  },
  {
    id: 'gfx-event-invitation',
    name: 'Event & Invitation Design',
    category: 'Graphic Design',
    categoryId: 'graphic',
    description:
      'Bespoke college fest passes, workshop certificates, formal invitations, event schedules, and digital WhatsApp invites.',
    features: ['Digital & print layouts', 'QR code & badge ready', 'Quick revision cycles'],
    turnaround: '24 Hours',
  },

  // 4. UI/UX & Digital Product Design (7)
  {
    id: 'uiux-website',
    name: 'Website UI/UX Design',
    category: 'UI/UX & Digital Product Design',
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
    category: 'UI/UX & Digital Product Design',
    categoryId: 'uiux',
    description:
      'Intuitive iOS and Android app interfaces crafted around thumb-friendly ergonomics and seamless screen-to-screen flows.',
    features: ['Complete app user flows', 'Consistent UI components', 'Interactive prototype'],
    turnaround: '3–6 Days',
    popular: true,
  },
  {
    id: 'uiux-webapp-dashboard',
    name: 'Web Application & Dashboard Design',
    category: 'UI/UX & Digital Product Design',
    categoryId: 'uiux',
    description:
      'Data-rich SaaS, analytics, CRM, and admin dashboard UI focused on scannable KPIs, filters, and clean table hierarchy.',
    features: ['KPI & chart layouts', 'Clear filter controls', 'Light & dark theme support'],
    turnaround: '3–5 Days',
    popular: true,
  },
  {
    id: 'uiux-research-strategy',
    name: 'UX Research & Strategy',
    category: 'UI/UX & Digital Product Design',
    categoryId: 'uiux',
    description:
      'User persona mapping, journey flow architecture, competitor benchmarking, and product information architecture.',
    features: ['User journey mapping', 'Information architecture', 'Feature prioritization'],
    turnaround: '2–4 Days',
  },
  {
    id: 'uiux-wireframing-prototyping',
    name: 'Wireframing & Prototyping',
    category: 'UI/UX & Digital Product Design',
    categoryId: 'uiux',
    description:
      'Low-to-high fidelity structural wireframes and clickable Figma prototypes to validate flows before coding begins.',
    features: ['Rapid structural flows', 'Clickable user journeys', 'Fast iteration feedback'],
    turnaround: '24–48 Hours',
  },
  {
    id: 'uiux-ui-visual',
    name: 'UI Design & Visual Design',
    category: 'UI/UX & Digital Product Design',
    categoryId: 'uiux',
    description:
      'High-craft visual systems, color palettes, typography scales, responsive frames, and reusable Figma design tokens.',
    features: ['Design system tokens', 'Auto-layout frames', 'Developer-ready Figma handoff'],
    turnaround: '2–4 Days',
  },
  {
    id: 'uiux-audit-redesign',
    name: 'UX Audit & Redesign',
    category: 'UI/UX & Digital Product Design',
    categoryId: 'uiux',
    description:
      'Comprehensive usability review and visual modernization of existing websites or apps to boost clarity and conversions.',
    features: ['Usability bottleneck report', 'Accessibility & contrast check', 'Modern screen redesign'],
    turnaround: '2–5 Days',
  },
];
