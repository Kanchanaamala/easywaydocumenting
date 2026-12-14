/**
 * Easy Way Documenting (EWD) - WhatsApp Notification & Reply Templates Utility
 * Official Business WhatsApp Number: +91 98842 15538
 */

export const EWD_WHATSAPP_NUMBER = '919884215538';
export const EWD_DISPLAY_PHONE = '+91 98842 15538';
export const EWD_ADMIN_EMAIL = 'easywaydocumenting@gmail.com';

export interface NotificationFileSummary {
  fileName: string;
  fileSize: number;
  fileCategory: string;
  storagePath?: string;
}

export interface WhatsAppNotificationPayload {
  enquiryId: string;
  customerName: string;
  countryCode?: string;
  customerPhone: string;
  customerEmail: string;
  organization?: string;
  department?: string;
  city?: string;
  state?: string;
  country?: string;
  customerType: string;
  selectedCategory: string;
  selectedServices: string[];
  projectTitle: string;
  formattingStyle: string;
  preferredOutputFormat: string;
  expectedDelivery: string;
  budget?: string;
  numberOfPages?: string;
  referenceLinks?: string;
  referralSource?: string;
  filesCount: number;
  files?: NotificationFileSummary[];
  adminLink?: string;
  requirements: string;
  additionalInstructions?: string;
  submissionDate?: string;
}

/**
 * Generates exact formatted WhatsApp notification message for Admin (+91 98842 15538)
 */
export const generateEnquiryWhatsAppMessage = (data: WhatsAppNotificationPayload): string => {
  const servicesLabel =
    data.selectedServices.length > 0 ? data.selectedServices.join(', ') : data.selectedCategory;

  const fullPhone = data.countryCode
    ? `${data.countryCode} ${data.customerPhone}`.trim()
    : data.customerPhone;

  const lines = [
    `NEW CUSTOMER ENQUIRY – EASYWAY DOCUMENTING`,
    ``,
    `Enquiry ID: ${data.enquiryId}`,
    `Name: ${data.customerName}`,
    `Customer Type: ${data.customerType}`,
    `Mobile: ${fullPhone}`,
    `Email: ${data.customerEmail}`,
    `Service Category: ${data.selectedCategory}`,
    data.selectedServices.length > 0 && data.selectedServices.join(', ') !== data.selectedCategory
      ? `Selected Service(s): ${servicesLabel}`
      : null,
    data.requirements?.trim() ? `Requirement: ${data.requirements.trim()}` : null,
    data.referralSource?.trim() ? `How did you find us?: ${data.referralSource.trim()}` : null,
    data.organization?.trim() ? `College/Org: ${data.organization.trim()}` : null,
    data.city?.trim() || data.state?.trim() || data.country?.trim()
      ? `Location: ${[data.city, data.state, data.country].filter(Boolean).join(', ')}`
      : null,
    data.expectedDelivery?.trim() && data.expectedDelivery !== 'To be discussed'
      ? `Deadline: ${data.expectedDelivery}`
      : null,
    ``,
    `Please check the admin panel for complete enquiry details.`,
    data.adminLink ? `Admin Panel: ${data.adminLink}` : null,
  ];

  return lines.filter((line) => line !== null).join('\n');
};

/**
 * Normalizes a phone number to international digits without '+' for WhatsApp links/API
 */
export const normalizeWhatsAppPhone = (phone: string): string => {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

export const buildWhatsAppUrl = (phone: string, message: string): string => {
  const cleanPhone = normalizeWhatsAppPhone(phone);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encoded}`;
};

export type AdminWhatsAppTemplateType =
  | 'quotation'
  | 'confirmation'
  | 'in_progress'
  | 'needs_info'
  | 'completed';

export const generateAdminReplyMessage = (
  type: AdminWhatsAppTemplateType,
  clientName: string,
  enquiryId: string,
  projectTitle: string,
  extra?: { quotationAmount?: string; notes?: string }
): string => {
  switch (type) {
    case 'quotation':
      return [
        `Hello ${clientName}!`,
        `Thank you for reaching out to *Easy Way Documenting*.`,
        ``,
        `We have reviewed your project enquiry *${enquiryId}* for:`,
        `*"${projectTitle}"*`,
        ``,
        extra?.quotationAmount
          ? `Estimated Quotation: Rs.${extra.quotationAmount}`
          : `We have prepared your customized quotation.`,
        extra?.notes ? `Notes: ${extra.notes}` : '',
        ``,
        `Shall we proceed with allocating our specialist? Let us know your confirmation.`,
        ``,
        `Best regards,\n*Easy Way Documenting Team*\n+91 98842 15538`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'confirmation':
      return [
        `Hello ${clientName}!`,
        `Your order for *${enquiryId}* ("${projectTitle}") has been confirmed and scheduled with our team.`,
        ``,
        `We will follow your guidelines and target timeline strictly and keep you updated.`,
        ``,
        `Warm regards,\n*Easy Way Documenting Team*`,
      ].join('\n');

    case 'in_progress':
      return [
        `Hello ${clientName}!`,
        `Quick update regarding your project *${enquiryId}* ("${projectTitle}"):`,
        `Our specialists are actively working on your project according to the required standards.`,
        extra?.notes ? `\nStatus Update: ${extra.notes}` : '',
        ``,
        `Warm regards,\n*Easy Way Documenting Team*`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'needs_info':
      return [
        `Hello ${clientName}!`,
        `Regarding your enquiry *${enquiryId}* ("${projectTitle}"):`,
        `Our review team needs a quick clarification or reference file to proceed accurately.`,
        extra?.notes ? `\nNeeded: ${extra.notes}` : '',
        ``,
        `Please share the details here.\n*Easy Way Documenting Team*`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'completed':
      return [
        `Hello ${clientName}!`,
        `Great news! Your project *${enquiryId}* ("${projectTitle}") is completed and ready for delivery.`,
        ``,
        `Please let us know if you need any final adjustments.`,
        ``,
        `Thank you for choosing *Easy Way Documenting*!`,
      ].join('\n');

    default:
      return `Hello ${clientName}, regarding your Easy Way Documenting enquiry ${enquiryId}:`;
  }
};
