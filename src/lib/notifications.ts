import {
  EWD_ADMIN_EMAIL,
  EWD_WHATSAPP_NUMBER,
  generateEnquiryWhatsAppMessage,
  type WhatsAppNotificationPayload,
} from './whatsapp';

export interface NotificationDispatchResult {
  emailSent: boolean;
  whatsappApiSent: boolean;
  emailNote: string;
}

/**
 * Dispatches real background notifications on Project Enquiry submission:
 * 1. Netlify Serverless Function (/.netlify/functions/notify-submission) -> Resend Email API / CallMeBot WhatsApp API / Webhook (secrets stay on server)
 * 2. FormSubmit AJAX Email API directly to easywaydocumenting@gmail.com (works out-of-the-box with zero API keys)
 */
export const dispatchSubmissionNotifications = async (
  payload: WhatsAppNotificationPayload,
  options?: { targetEmail?: string; targetWhatsApp?: string }
): Promise<NotificationDispatchResult> => {
  const targetEmail = (options?.targetEmail || EWD_ADMIN_EMAIL).trim();
  const targetWhatsApp = (options?.targetWhatsApp || EWD_WHATSAPP_NUMBER).trim();
  const whatsappText = generateEnquiryWhatsAppMessage(payload);

  let emailSent = false;
  let whatsappApiSent = false;
  let emailNote = '';

  // 1. Try Netlify Serverless Function (when deployed on Netlify)
  try {
    const fnRes = await fetch('/.netlify/functions/notify-submission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        targetEmail,
        targetWhatsApp,
        whatsappText,
      }),
    });
    if (fnRes.ok) {
      const json = await fnRes.json();
      if (json?.results?.emailApi) emailSent = true;
      if (json?.results?.whatsappApi || json?.results?.webhook) whatsappApiSent = true;
    }
  } catch {
    // Expected on localhost without `netlify dev`
  }

  // 2. Direct Email via FormSubmit AJAX API if server Resend Email API wasn't configured
  if (!emailSent) {
    try {
      const filesSummary =
        payload.files && payload.files.length > 0
          ? payload.files
              .map(
                (f, i) =>
                  `${i + 1}. ${f.fileName} (${(f.fileSize / 1024).toFixed(1)} KB - ${f.fileCategory})`
              )
              .join(' | ')
          : 'No files attached';

      const fsRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(targetEmail)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `New EWD Project Enquiry [${payload.enquiryId}] - ${payload.projectTitle}`,
          _template: 'table',
          _captcha: 'false',
          _replyto: payload.customerEmail,
          Enquiry_ID: payload.enquiryId,
          Customer_Name: payload.customerName,
          Customer_Email: payload.customerEmail,
          Customer_Phone: payload.customerPhone,
          Organization: payload.organization || 'Not specified',
          Customer_Type: payload.customerType,
          Category: payload.selectedCategory,
          Services_Selected: payload.selectedServices.join(', '),
          Project_Title: payload.projectTitle,
          Formatting_Style: payload.formattingStyle,
          Preferred_Output: payload.preferredOutputFormat,
          Expected_Delivery: payload.expectedDelivery,
          Budget: payload.budget || 'Not specified',
          Pages_or_Screens: payload.numberOfPages || 'Not specified',
          Uploaded_Files: filesSummary,
          Reference_Links: payload.referenceLinks || 'None',
          Requirements: payload.requirements,
          Additional_Instructions: payload.additionalInstructions || 'None',
          Admin_Download_Link: payload.adminLink || '',
        }),
      });

      if (fsRes.ok) {
        const fsJson = await fsRes.json();
        emailSent = fsJson?.success === 'true' || fsJson?.success === true;
        emailNote = fsJson?.message || '';
      }
    } catch (err) {
      console.warn('FormSubmit email dispatch skipped:', err);
    }
  }

  return { emailSent, whatsappApiSent, emailNote };
};
