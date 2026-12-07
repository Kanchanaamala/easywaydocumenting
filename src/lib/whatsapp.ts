/**
 * Easy Way Documenting (EWD) - WhatsApp Direct Notification Utility
 * Default Submission Notification Number: +91 86675 39573
 */

export const EWD_WHATSAPP_NUMBER = '918667539573';
export const EWD_DISPLAY_PHONE = '+91 86675 39573';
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
  customerPhone: string;
  customerEmail: string;
  organization?: string;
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
  filesCount: number;
  files?: NotificationFileSummary[];
  adminLink?: string;
  requirements: string;
  additionalInstructions?: string;
}

/**
 * Generates formatted WhatsApp notification message sent to EWD Admin (8667539573)
 */
export const generateEnquiryWhatsAppMessage = (data: WhatsAppNotificationPayload): string => {
  const servicesList =
    data.selectedServices.length > 0
      ? data.selectedServices.map((s) => `  • ${s}`).join('\n')
      : '  • Custom Documentation Service';

  const fileDetailsList =
    data.files && data.files.length > 0
      ? data.files
          .map(
            (f, idx) =>
              `  ${idx + 1}. ${f.fileName} (${(f.fileSize / 1024).toFixed(1)} KB • ${f.fileCategory.replace('_', ' ')})`
          )
          .join('\n')
      : '  • No direct files uploaded';

  const lines = [
    `✨ *NEW PROJECT ENQUIRY — EASY WAY DOCUMENTING* ✨`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `📋 *Enquiry ID:* \`${data.enquiryId}\``,
    `👤 *Client Name:* ${data.customerName}`,
    `📞 *Client Phone:* ${data.customerPhone}`,
    `✉️ *Client Email:* ${data.customerEmail}`,
    data.organization ? `🏛️ *Institution/Org:* ${data.organization}` : null,
    `🎓 *Client Type:* ${data.customerType}`,
    ``,
    `🏷️ *Category:* ${data.selectedCategory}`,
    `🎯 *Selected Services:*`,
    servicesList,
    ``,
    `📝 *Project Title:* ${data.projectTitle}`,
    `📐 *Formatting Style:* ${data.formattingStyle}`,
    `📦 *Output Format:* ${data.preferredOutputFormat}`,
    `📅 *Target Delivery:* ${data.expectedDelivery}`,
    data.numberOfPages ? `📄 *Volume / Pages:* ${data.numberOfPages}` : null,
    data.budget ? `💰 *Budget:* ${data.budget}` : null,
    ``,
    `📂 *Uploaded Files (${data.filesCount}):*`,
    fileDetailsList,
    data.referenceLinks ? `🔗 *Drive/Cloud Link:* ${data.referenceLinks}` : null,
    ``,
    `💬 *Requirements & Brief:*`,
    `"${data.requirements.trim()}"`,
    data.additionalInstructions ? `\n📌 *Extra Notes:* ${data.additionalInstructions.trim()}` : null,
    data.adminLink ? `\n🔐 *Download Files in Admin Panel:*\n${data.adminLink}` : null,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `⚡ *Submitted via Easy Way Documenting Web Portal*`,
  ];

  return lines.filter((line) => line !== null).join('\n');
};

/**
 * Builds direct WhatsApp URL ensuring country code if 10-digit Indian number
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

/**
 * Pre-formatted templates for Admin replying to Client via WhatsApp
 */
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
        `Hello ${clientName}! 👋`,
        `Thank you for reaching out to *Easy Way Documenting*.`,
        ``,
        `We have reviewed your project enquiry *${enquiryId}* for:`,
        `📄 *"${projectTitle}"*`,
        ``,
        extra?.quotationAmount
          ? `💰 *Estimated Quotation:* ₹${extra.quotationAmount}`
          : `💰 We have prepared your customized quotation.`,
        extra?.notes ? `📌 *Notes:* ${extra.notes}` : '',
        ``,
        `Shall we proceed with allocating our senior documentation specialist? Let us know your confirmation.`,
        ``,
        `Best regards,\n*Easy Way Documenting Team*\n📞 86675 39573`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'confirmation':
      return [
        `Hello ${clientName}! ✅`,
        `Your order for *${enquiryId}* ("${projectTitle}") has been successfully confirmed and scheduled with our expert team.`,
        ``,
        `We will adhere strictly to your required formatting guidelines and timeline.`,
        `We will keep you updated on progress!`,
        ``,
        `Warm regards,\n*Easy Way Documenting Team*`,
      ].join('\n');

    case 'in_progress':
      return [
        `Hello ${clientName}! ⏳`,
        `Quick update regarding your project *${enquiryId}* ("${projectTitle}"):`,
        `Our specialists are actively drafting and formatting your documentation according to the required standards.`,
        extra?.notes ? `\n📌 *Status Update:* ${extra.notes}` : '',
        ``,
        `Everything is on track for your requested delivery.`,
        `Warm regards,\n*Easy Way Documenting Team*`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'needs_info':
      return [
        `Hello ${clientName}! 📋`,
        `Regarding your enquiry *${enquiryId}* ("${projectTitle}"):`,
        `Our review team needs a quick clarification or additional reference files to proceed with exact accuracy.`,
        extra?.notes ? `\n📌 *Needed:* ${extra.notes}` : '',
        ``,
        `Could you please share the details here on WhatsApp?`,
        `Thank you!\n*Easy Way Documenting Team*`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'completed':
      return [
        `Hello ${clientName}! 🎉`,
        `Great news! Your project *${enquiryId}* ("${projectTitle}") is completed and verified against all quality checks.`,
        ``,
        `The finalized document and source files have been prepared for delivery.`,
        `Please let us know if you require any minor adjustments or additions.`,
        ``,
        `Thank you for trusting *Easy Way Documenting*!`,
      ].join('\n');

    default:
      return `Hello ${clientName}, regarding your Easy Way Documenting enquiry ${enquiryId}:`;
  }
};
