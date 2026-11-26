import { supabase, isSupabaseConfigured } from './supabaseClient';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  organization?: string;
  customerType: 'Student' | 'Research Scholar' | 'Faculty' | 'Institution' | 'Business' | 'Individual';
  createdAt: string;
}

export interface UploadedFileRecord {
  id: string;
  enquiryId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileCategory: 'raw_content' | 'reference_template' | 'additional_ref';
  dataUrl?: string; // base64 or object URL
  uploadedAt: string;
}

export type EnquiryStatus = 'New' | 'Under Review' | 'Quotation Sent' | 'In Progress' | 'Completed' | 'Cancelled';

export interface ProjectEnquiry {
  id: string; // e.g. EWD-2026-8942
  customerId: string;
  customer: Customer;
  selectedCategory: string;
  selectedServices: string[];
  projectTitle: string;
  requirements: string;
  numberOfPages?: string;
  formattingStyle: string;
  expectedDelivery: string;
  preferredOutputFormat: string;
  additionalInstructions?: string;
  referenceLinks?: string;
  budget?: string;
  referralSource?: string;
  files: UploadedFileRecord[];
  submissionDate: string;
  status: EnquiryStatus;
  adminNotes?: string;
}

export interface CustomerFeedback {
  id: string;
  customerName: string;
  email: string;
  serviceUsed: string;
  overallRating: number; // 1-5
  qualityRating: number; // 1-5
  deliveryRating: number; // 1-5
  whatLiked: string;
  suggestions?: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  submissionDate: string;
}

const STORAGE_KEYS = {
  ENQUIRIES: 'ewd_project_enquiries_v1',
  FEEDBACK: 'ewd_customer_feedback_v1',
};

// Seed initial realistic data for demonstration
const INITIAL_ENQUIRIES: ProjectEnquiry[] = [
  {
    id: 'EWD-2026-1042',
    customerId: 'CUST-001',
    customer: {
      id: 'CUST-001',
      name: 'Dr. Arunkumar Rajendran',
      email: 'arunkumar.phd@annauniv.edu',
      phone: '+91 98402 44321',
      organization: 'Anna University, Chennai',
      customerType: 'Research Scholar',
      createdAt: '2026-11-20T10:15:00Z',
    },
    selectedCategory: 'Academic & Research Documentation',
    selectedServices: ['IEEE / Springer / Elsevier Template Formatting', 'References & Bibliography Formatting'],
    projectTitle: 'Deep Neural Architecture for Edge Photovoltaic Monitoring',
    requirements: 'Need IEEE Transactions on Industrial Informatics format. Convert 32 references to IEEE style with active DOIs. 8 pages two-column.',
    numberOfPages: '8 Pages',
    formattingStyle: 'IEEE',
    expectedDelivery: '2026-11-25',
    preferredOutputFormat: 'PDF & DOCX',
    additionalInstructions: 'Double check figure 4 resolution and ensure equations (1)-(14) fit neatly without column clipping.',
    referenceLinks: 'https://drive.google.com/sample-ieee-draft',
    budget: '₹2,500 – ₹4,000',
    referralSource: 'College',
    files: [
      {
        id: 'FILE-101',
        enquiryId: 'EWD-2026-1042',
        fileName: 'Draft_Manuscript_v3_Final.docx',
        fileSize: 3450000,
        fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        fileCategory: 'raw_content',
        uploadedAt: '2026-11-20T10:15:00Z',
      },
      {
        id: 'FILE-102',
        enquiryId: 'EWD-2026-1042',
        fileName: 'IEEE_Transactions_Template.pdf',
        fileSize: 820000,
        fileType: 'application/pdf',
        fileCategory: 'reference_template',
        uploadedAt: '2026-11-20T10:15:00Z',
      }
    ],
    submissionDate: '2026-11-20T10:15:00Z',
    status: 'In Progress',
    adminNotes: 'Assigned to senior academic editor. Formatting 90% completed.',
  },
  {
    id: 'EWD-2026-1043',
    customerId: 'CUST-002',
    customer: {
      id: 'CUST-002',
      name: 'Priyanka Sharma',
      email: 'priyanka.s@srmist.edu.in',
      phone: '+91 97890 12890',
      organization: 'SRM Institute of Science and Technology',
      customerType: 'Student',
      createdAt: '2026-11-22T14:30:00Z',
    },
    selectedCategory: 'Graphic Design Services',
    selectedServices: ['College Symposium & Workshop Creatives', 'Instagram Story & Carousel Design', 'Standee Design'],
    projectTitle: 'National Techfest "INNOVA-2027" Complete Branding Bundle',
    requirements: 'Complete branding for 2-day national symposium. Need 1 main event poster, 4 Instagram carousels, 2 vertical roll-up standees.',
    numberOfPages: '7 Designs',
    formattingStyle: 'University-Specific Template',
    expectedDelivery: '2026-11-26',
    preferredOutputFormat: 'PNG / JPG & PDF',
    additionalInstructions: 'Theme colors are Cyber Neon & Navy Blue. Logos of all 5 sponsors must be arranged along the bottom footer.',
    budget: '₹4,000 – ₹7,000',
    referralSource: 'Instagram',
    files: [
      {
        id: 'FILE-201',
        enquiryId: 'EWD-2026-1043',
        fileName: 'Sponsor_Logos_HighRes.zip',
        fileSize: 7890000,
        fileType: 'application/zip',
        fileCategory: 'additional_ref',
        uploadedAt: '2026-11-22T14:30:00Z',
      }
    ],
    submissionDate: '2026-11-22T14:30:00Z',
    status: 'Quotation Sent',
    adminNotes: 'Sent quotation of ₹5,500 via WhatsApp. Awaiting advance confirmation.',
  },
  {
    id: 'EWD-2026-1044',
    customerId: 'CUST-003',
    customer: {
      id: 'CUST-003',
      name: 'Venkatesh Murthy',
      email: 'venkat@nexustechlabs.com',
      phone: '+91 94441 55678',
      organization: 'Nexus Tech Labs Pvt Ltd',
      customerType: 'Business',
      createdAt: '2026-11-23T09:00:00Z',
    },
    selectedCategory: 'UI/UX & Digital Design Services',
    selectedServices: ['Dashboard UI Design', 'Interactive Prototyping', 'Developer-Ready Figma Handoff'],
    projectTitle: 'B2B Logistics Analytics Web Portal',
    requirements: '12 responsive dashboard screens with shipment tracking, fleet telemetry graphs, driver payout modules, and role-based permissions.',
    numberOfPages: '12 Screens',
    formattingStyle: 'Not Applicable',
    expectedDelivery: '2026-11-30',
    preferredOutputFormat: 'Figma Link',
    additionalInstructions: 'Design system must be clean and minimal. Include dark mode variant for night logistics operators.',
    budget: '₹25,000+',
    referralSource: 'Friends / Referral',
    files: [],
    submissionDate: '2026-11-23T09:00:00Z',
    status: 'New',
    adminNotes: 'High priority business lead. Schedule introductory consultation call.',
  }
];

const INITIAL_FEEDBACK: CustomerFeedback[] = [
  {
    id: 'FB-001',
    customerName: 'Dr. K. Swaminathan',
    email: 'k.swami@iitm.ac.in',
    serviceUsed: 'Springer LNCS Paper Formatting & Reference Check',
    overallRating: 5,
    qualityRating: 5,
    deliveryRating: 5,
    whatLiked: 'Flawless compliance with Springer LNCS! My conference paper was accepted without a single formatting revision from the reviewers. Highly recommended!',
    suggestions: 'Keep up this standard. The turn-around time was even faster than promised.',
    approvalStatus: 'Approved',
    submissionDate: '2026-11-18',
  },
  {
    id: 'FB-002',
    customerName: 'Aishwarya R.',
    email: 'aishu.designer@gmail.com',
    serviceUsed: 'Thesis & Dissertation Formatting',
    overallRating: 5,
    qualityRating: 5,
    deliveryRating: 5,
    whatLiked: 'They converted my 220-page messy Word thesis into an immaculately organized document with Roman numbering for preliminary pages and automatic table of contents.',
    suggestions: 'The WhatsApp support response is extraordinarily quick.',
    approvalStatus: 'Approved',
    submissionDate: '2026-11-19',
  },
  {
    id: 'FB-003',
    customerName: 'Mohamed Farhan',
    email: 'farhan.mech@crescent.education',
    serviceUsed: 'College Symposium & Workshop Creatives',
    overallRating: 5,
    qualityRating: 5,
    deliveryRating: 4,
    whatLiked: 'The poster and Instagram reels graphics they crafted for our mechanical symposium got huge reach. Every single design was crisp and modern.',
    suggestions: 'Offering printed delivery would be an extra perk, but digital files were 100% print-ready.',
    approvalStatus: 'Approved',
    submissionDate: '2026-11-21',
  },
  {
    id: 'FB-004',
    customerName: 'Sneha Patel',
    email: 'sneha@finpulse.io',
    serviceUsed: 'Dashboard UI Design & Figma Handoff',
    overallRating: 5,
    qualityRating: 5,
    deliveryRating: 5,
    whatLiked: 'The Figma components with auto-layout saved our frontend developers days of work. Clean typography, perfect color contrast, and thoughtful UX.',
    suggestions: 'Looking forward to working with Easy Way Documenting on our mobile app redesign as well.',
    approvalStatus: 'Approved',
    submissionDate: '2026-11-22',
  }
];

// Helpers
export const getStoredEnquiries = (): ProjectEnquiry[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ENQUIRIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.ENQUIRIES, JSON.stringify(INITIAL_ENQUIRIES));
      return INITIAL_ENQUIRIES;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load enquiries', err);
    return INITIAL_ENQUIRIES;
  }
};

export const saveProjectEnquiry = async (
  enquiryData: Omit<ProjectEnquiry, 'id' | 'submissionDate' | 'status'>
): Promise<{ success: boolean; enquiryId: string; error?: string }> => {
  try {
    const timestamp = Date.now().toString().slice(-4);
    const randomHex = Math.floor(1000 + Math.random() * 9000);
    const generatedId = `EWD-${new Date().getFullYear()}-${timestamp || randomHex}`;

    const newEnquiry: ProjectEnquiry = {
      ...enquiryData,
      id: generatedId,
      submissionDate: new Date().toISOString(),
      status: 'New',
    };

    // Save locally
    const current = getStoredEnquiries();
    const updated = [newEnquiry, ...current];
    localStorage.setItem(STORAGE_KEYS.ENQUIRIES, JSON.stringify(updated));

    // Also attempt Supabase sync if credentials are configured
    if (isSupabaseConfigured) {
      try {
        await supabase.from('project_enquiries').insert([
          {
            id: generatedId,
            customer_name: newEnquiry.customer.name,
            customer_email: newEnquiry.customer.email,
            customer_phone: newEnquiry.customer.phone,
            organization: newEnquiry.customer.organization,
            customer_type: newEnquiry.customer.customerType,
            selected_category: newEnquiry.selectedCategory,
            selected_services: newEnquiry.selectedServices,
            project_title: newEnquiry.projectTitle,
            requirements: newEnquiry.requirements,
            formatting_style: newEnquiry.formattingStyle,
            expected_delivery: newEnquiry.expectedDelivery,
            preferred_format: newEnquiry.preferredOutputFormat,
            budget: newEnquiry.budget,
            status: 'New',
            created_at: newEnquiry.submissionDate,
          }
        ]);
      } catch (sbError) {
        console.warn('Supabase sync skipped, stored safely in persistent local storage:', sbError);
      }
    }

    return { success: true, enquiryId: generatedId };
  } catch (error: any) {
    console.error('Error saving project enquiry:', error);
    return { success: false, enquiryId: '', error: error?.message || 'Failed to submit' };
  }
};

export const updateEnquiryStatus = (id: string, newStatus: EnquiryStatus, adminNotes?: string): boolean => {
  try {
    const list = getStoredEnquiries();
    const index = list.findIndex(e => e.id === id);
    if (index !== -1) {
      list[index].status = newStatus;
      if (adminNotes !== undefined) {
        list[index].adminNotes = adminNotes;
      }
      localStorage.setItem(STORAGE_KEYS.ENQUIRIES, JSON.stringify(list));
      return true;
    }
    return false;
  } catch (e) {
    console.error(e);
    return false;
  }
};

export const getStoredFeedback = (): CustomerFeedback[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FEEDBACK);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.FEEDBACK, JSON.stringify(INITIAL_FEEDBACK));
      return INITIAL_FEEDBACK;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load feedback', err);
    return INITIAL_FEEDBACK;
  }
};

export const saveCustomerFeedback = async (
  feedbackData: Omit<CustomerFeedback, 'id' | 'submissionDate' | 'approvalStatus'>
): Promise<{ success: boolean; id: string }> => {
  try {
    const id = `FB-${Date.now().toString().slice(-5)}`;
    const newRecord: CustomerFeedback = {
      ...feedbackData,
      id,
      approvalStatus: 'Approved', // Auto-approved for realistic responsive demo; can be toggled in admin
      submissionDate: new Date().toISOString().split('T')[0],
    };
    const list = getStoredFeedback();
    const updated = [newRecord, ...list];
    localStorage.setItem(STORAGE_KEYS.FEEDBACK, JSON.stringify(updated));
    return { success: true, id };
  } catch (e) {
    console.error(e);
    return { success: false, id: '' };
  }
};

export const updateFeedbackApproval = (id: string, status: 'Approved' | 'Rejected' | 'Pending'): boolean => {
  try {
    const list = getStoredFeedback();
    const index = list.findIndex(f => f.id === id);
    if (index !== -1) {
      list[index].approvalStatus = status;
      localStorage.setItem(STORAGE_KEYS.FEEDBACK, JSON.stringify(list));
      return true;
    }
    return false;
  } catch (e) {
    console.error(e);
    return false;
  }
};

export const deleteCustomerFeedback = (id: string): boolean => {
  try {
    const list = getStoredFeedback();
    const updated = list.filter(f => f.id !== id);
    localStorage.setItem(STORAGE_KEYS.FEEDBACK, JSON.stringify(updated));
    return true;
  } catch (e) {
    console.error('Failed to delete feedback:', e);
    return false;
  }
};
