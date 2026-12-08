import { type WhatsAppNotificationPayload } from './whatsapp';

export interface NotificationDispatchResult {
  backendReachable: boolean;
  verifiedInDb: boolean;
  whatsappSent: boolean;
  whatsappReason?: string;
  adminEmailSent: boolean;
  adminEmailReason?: string;
  customerEmailSent: boolean;
  customerEmailReason?: string;
}

/**
 * Triggers the secure Cloudflare Worker backend (/api/submit-enquiry) after Supabase save.
 * Never exposes API credentials or private keys in browser code.
 */
export const dispatchSubmissionNotifications = async (
  payload: WhatsAppNotificationPayload
): Promise<NotificationDispatchResult> => {
  try {
    const res = await fetch('/api/submit-enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      return {
        backendReachable: true,
        verifiedInDb: false,
        whatsappSent: false,
        whatsappReason: errBody?.error || `Server responded HTTP ${res.status}`,
        adminEmailSent: false,
        customerEmailSent: false,
      };
    }

    const json = await res.json();
    return {
      backendReachable: true,
      verifiedInDb: Boolean(json?.verifiedInDb),
      whatsappSent: Boolean(json?.whatsapp?.sent),
      whatsappReason: json?.whatsapp?.reason || undefined,
      adminEmailSent: Boolean(json?.adminEmail?.sent),
      adminEmailReason: json?.adminEmail?.reason || undefined,
      customerEmailSent: Boolean(json?.customerEmail?.sent),
      customerEmailReason: json?.customerEmail?.reason || undefined,
    };
  } catch {
    return {
      backendReachable: false,
      verifiedInDb: false,
      whatsappSent: false,
      whatsappReason: 'Backend API endpoint is unavailable in local static dev mode.',
      adminEmailSent: false,
      adminEmailReason: 'Backend API endpoint is unavailable in local static dev mode.',
      customerEmailSent: false,
    };
  }
};
