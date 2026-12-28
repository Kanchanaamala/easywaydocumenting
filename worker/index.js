/**
 * Cloudflare Worker backend for Easy Way Documenting
 * Handles server-side validation, Supabase verification/signed URLs,
 * Official WhatsApp Business Cloud API, and Resend / Brevo Email APIs.
 * Secrets are read ONLY from Cloudflare Worker environment bindings (never exposed to browser).
 */

const ALLOWED_SERVICE_CATEGORIES = new Set([
  'Academic Documentation Formatting',
  'Full-Stack Development',
  'Graphic Design',
  'UI/UX & Digital Product Design',
]);

const ALLOWED_TRACK_EVENTS = new Set([
  'page_view',
  'whatsapp_click',
  'whatsapp_enquiry_click',
  'instagram_click',
  'facebook_click',
  'phone_click',
  'email_click',
  'service_click',
  'service_section_view',
  'contact_section_view',
  'form_start',
  'form_submit',
  'form_error',
  'quotation_click',
  'file_download',
  'scroll_25',
  'scroll_50',
  'scroll_75',
  'scroll_90',
]);

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const validateEnquiryPayload = (body) => {
  const errors = {};
  const name = String(body.customerName || '').trim();
  const email = String(body.customerEmail || '').trim();
  const rawPhone = String(body.customerPhone || '').trim();
  const category = String(body.selectedCategory || '').trim();

  if (name.length < 2 || !/[a-zA-Z]/.test(name)) {
    errors.fullName = 'Valid full name is required.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = 'Valid email address is required.';
  }
  if (!/^\d{10}$/.test(rawPhone)) {
    errors.phone = 'Mobile number must be exactly 10 numeric digits.';
  }
  if (!category || !ALLOWED_SERVICE_CATEGORIES.has(category)) {
    errors.selectedCategory = 'Please select one of the four valid service categories.';
  }

  return errors;
};

/**
 * Verifies the enquiry row exists in Supabase
 * and generates 7-day signed URLs for attached files using SUPABASE_SERVICE_ROLE_KEY.
 */
const verifySupabaseAndSignFiles = async (env, enquiryId, files) => {
  const supabaseUrl = (env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      verifiedInDb: false,
      signedFiles: (files || []).map((f) => ({ ...f, signedUrl: null })),
      reason: 'Supabase service role secret is not configured on backend.',
    };
  }

  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    'Content-Type': 'application/json',
  };

  const checkRes = await fetch(
    `${supabaseUrl}/rest/v1/project_enquiries?id=eq.${encodeURIComponent(enquiryId)}&select=id,created_at`,
    { headers }
  );
  if (!checkRes.ok) {
    return {
      verifiedInDb: false,
      signedFiles: [],
      reason: `Supabase verification HTTP ${checkRes.status}`,
    };
  }
  const rows = await checkRes.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      verifiedInDb: false,
      signedFiles: [],
      reason: 'Enquiry was not found in Supabase database.',
    };
  }

  const signedFiles = await Promise.all(
    (files || []).map(async (file) => {
      if (!file?.storagePath) return { ...file, signedUrl: null };
      try {
        const cleanPath = String(file.storagePath).replace(/^\/+/, '');
        const signRes = await fetch(
          `${supabaseUrl}/storage/v1/object/sign/enquiry-files/${cleanPath}`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({ expiresIn: 604800 }),
          }
        );
        if (signRes.ok) {
          const signJson = await signRes.json();
          const signedPath = signJson?.signedURL || signJson?.signedUrl;
          const fullUrl = signedPath
            ? `${supabaseUrl}/storage/v1${signedPath.startsWith('/') ? '' : '/'}${signedPath}`
            : null;
          return { ...file, signedUrl: fullUrl };
        }
      } catch {
        // Fallback cleanly to admin panel link
      }
      return { ...file, signedUrl: null };
    })
  );

  return { verifiedInDb: true, signedFiles, reason: null };
};

/**
 * Official Meta WhatsApp Business Cloud API dispatch
 */
const sendWhatsAppCloudNotification = async (env, payload) => {
  const token = (env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const recipient = (env.WHATSAPP_NOTIFY_PHONE || '919884215538').replace(/[^0-9]/g, '');

  if (!token || !phoneNumberId) {
    return {
      sent: false,
      reason: 'Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID.',
    };
  }

  const fullPhone = `${payload.countryCode || '+91'} ${payload.customerPhone}`.trim();
  const servicesList =
    Array.isArray(payload.selectedServices) && payload.selectedServices.length > 0
      ? payload.selectedServices.join(', ')
      : payload.selectedCategory;
  const requirementText = String(payload.requirements || '').trim() || 'Not specified';
  const referralText = String(payload.referralSource || '').trim() || 'Not specified';

  const formattedMessage = [
    'NEW CUSTOMER ENQUIRY – EASYWAY DOCUMENTING',
    '',
    `Enquiry ID: ${payload.enquiryId}`,
    `Name: ${payload.customerName}`,
    `Customer Type: ${payload.customerType || 'Student'}`,
    `Mobile: ${fullPhone}`,
    `Email: ${payload.customerEmail}`,
    `Category: ${payload.selectedCategory}`,
    `Service(s): ${servicesList}`,
    `Requirement: ${requirementText}`,
    `How did you find us?: ${referralText}`,
    '',
    'Please check the admin panel for full details.',
  ].join('\n');

  const templateName = (env.WHATSAPP_TEMPLATE_NAME || '').trim();
  const requestBody = templateName
    ? {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'template',
        template: {
          name: templateName,
          language: { code: (env.WHATSAPP_TEMPLATE_LANG || 'en_US').trim() },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: String(payload.customerName).slice(0, 60) },
                { type: 'text', text: fullPhone.slice(0, 30) },
                { type: 'text', text: String(payload.customerEmail).slice(0, 60) },
                { type: 'text', text: String(payload.customerType || 'Student').slice(0, 30) },
                { type: 'text', text: String(payload.selectedCategory).slice(0, 60) },
                { type: 'text', text: servicesList.slice(0, 120) },
                { type: 'text', text: requirementText.slice(0, 120) },
                { type: 'text', text: referralText.slice(0, 40) },
              ],
            },
          ],
        },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'text',
        text: {
          preview_url: false,
          body: formattedMessage,
        },
      };

  const waRes = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  if (!waRes.ok) {
    const errText = await waRes.text();
    return {
      sent: false,
      reason: `WhatsApp API error (${waRes.status}): ${errText.slice(0, 220)}`,
    };
  }

  return { sent: true, reason: null };
};

/**
 * Send Email via Resend or Brevo (auto-detected from EMAIL_PROVIDER or key prefix)
 */
const sendSingleEmail = async (env, { to, subject, html, text, replyTo }) => {
  const apiKey = (env.EMAIL_API_KEY || '').trim();
  if (!apiKey) {
    return { sent: false, reason: 'Missing EMAIL_API_KEY secret.' };
  }

  const provider =
    (env.EMAIL_PROVIDER || '').trim().toLowerCase() ||
    (apiKey.startsWith('xkeysib-') ? 'brevo' : 'resend');

  const fromHeader = (
    env.EMAIL_FROM || 'Easy Way Documenting <onboarding@resend.dev>'
  ).trim();

  if (provider === 'brevo') {
    const senderMatch = fromHeader.match(/^(.*?)<([^>]+)>$/);
    const sender = senderMatch
      ? { name: senderMatch[1].trim(), email: senderMatch[2].trim() }
      : { name: 'Easy Way Documenting', email: env.ADMIN_EMAIL || 'easywaydocumenting@gmail.com' };

    const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        replyTo: replyTo ? { email: replyTo } : undefined,
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });

    if (!brevoRes.ok) {
      return { sent: false, reason: `Brevo error (${brevoRes.status})` };
    }
    return { sent: true, reason: null };
  }

  const resendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromHeader,
      to: [to],
      reply_to: replyTo || undefined,
      subject,
      html,
      text,
    }),
  });

  if (!resendRes.ok) {
    const errText = await resendRes.text();
    return { sent: false, reason: `Resend error (${resendRes.status}): ${errText.slice(0, 180)}` };
  }

  return { sent: true, reason: null };
};

const sendAdminAndCustomerEmails = async (env, payload, signedFiles) => {
  const adminEmail = (env.ADMIN_EMAIL || 'easywaydocumenting@gmail.com').trim();
  const fullPhone = `${payload.countryCode || '+91'} ${payload.customerPhone}`.trim();
  const submittedAt = new Date(payload.submissionDate || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const selectedServicesText =
    Array.isArray(payload.selectedServices) && payload.selectedServices.length > 0
      ? payload.selectedServices.join(', ')
      : payload.selectedCategory;
  const requirementText = String(payload.requirements || '').trim() || 'Not specified';
  const referralText = String(payload.referralSource || '').trim() || 'Not specified';

  const fileItemsHtml =
    signedFiles.length > 0
      ? signedFiles
          .map((f) => {
            const kb = (Number(f.fileSize || 0) / 1024).toFixed(1);
            const downloadAnchor = f.signedUrl
              ? ` — <a href="${escapeHtml(f.signedUrl)}" style="color:#20B6A3;font-weight:bold;">Secure Download Link</a>`
              : ' — <em>Open Admin Panel to download</em>';
            return `<li style="margin-bottom:6px;"><strong>${escapeHtml(f.fileName)}</strong> (${kb} KB)${downloadAnchor}</li>`;
          })
          .join('')
      : '';

  const adminHtml = `
    <div style="font-family:Inter,Arial,sans-serif;background:#F7F5F0;padding:24px;color:#263445;">
      <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
        <div style="background:#17283C;color:#FFFFFF;padding:20px 24px;">
          <h2 style="margin:0;font-size:20px;">New Customer Enquiry – Easyway Documenting</h2>
          <p style="margin:6px 0 0;font-size:12px;color:#20B6A3;">Enquiry ID: ${escapeHtml(payload.enquiryId)} &bull; Submitted: ${escapeHtml(submittedAt)} IST</p>
        </div>
        <div style="padding:24px;font-size:13px;line-height:1.6;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:6px 0;color:#5C6E82;width:160px;"><strong>Full Name:</strong></td><td>${escapeHtml(payload.customerName)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Customer Type:</strong></td><td>${escapeHtml(payload.customerType || 'Student')}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Mobile Number:</strong></td><td>${escapeHtml(fullPhone)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Email Address:</strong></td><td>${escapeHtml(payload.customerEmail)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Service Category:</strong></td><td>${escapeHtml(payload.selectedCategory)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Specific Service(s):</strong></td><td>${escapeHtml(selectedServicesText)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>How did you find us?:</strong></td><td>${escapeHtml(referralText)}</td></tr>
          </table>
          <div style="margin-top:16px;padding:12px 14px;background:#F7F5F0;border-radius:10px;">
            <strong>Requirement Details:</strong><br/>${escapeHtml(requirementText).replace(/\n/g, '<br/>')}
          </div>
          ${
            fileItemsHtml
              ? `<div style="margin-top:16px;"><strong>Uploaded Files (${signedFiles.length}):</strong><ul style="padding-left:18px;margin-top:6px;">${fileItemsHtml}</ul></div>`
              : ''
          }
          ${
            payload.adminLink
              ? `<p style="margin-top:20px;"><a href="${escapeHtml(payload.adminLink)}" style="display:inline-block;background:#20B6A3;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold;">Open Enquiry in Admin Panel</a></p>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  const customerHtml = `
    <div style="font-family:Inter,Arial,sans-serif;background:#F7F5F0;padding:24px;color:#263445;">
      <div style="max-width:580px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
        <div style="background:#17283C;color:#FFFFFF;padding:20px 24px;">
          <h2 style="margin:0;font-size:19px;">Thank you for contacting Easy Way Documenting!</h2>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.7;">
          <p>Dear ${escapeHtml(payload.customerName)},</p>
          <p>We have successfully received your enquiry. Our team will review your requirement and contact you shortly.</p>
          <div style="background:#F7F5F0;padding:14px;border-radius:10px;font-size:13px;margin:16px 0;">
            <strong>Reference ID:</strong> ${escapeHtml(payload.enquiryId)}<br/>
            <strong>Service Category:</strong> ${escapeHtml(payload.selectedCategory)}<br/>
            <strong>Selected Service(s):</strong> ${escapeHtml(selectedServicesText)}
          </div>
          <p style="margin-top:18px;font-weight:bold;color:#17283C;">Simplifying Documents. Amplifying Creativity.</p>
          <p style="font-size:12px;color:#5C6E82;margin-top:6px;">Easy Way Documenting &bull; WhatsApp: +91 98842 15538 &bull; easywaydocumenting@gmail.com</p>
        </div>
      </div>
    </div>
  `;

  const adminResult = await sendSingleEmail(env, {
    to: adminEmail,
    subject: 'New Customer Enquiry – Easyway Documenting',
    html: adminHtml,
    replyTo: payload.customerEmail,
  });

  const customerResult = await sendSingleEmail(env, {
    to: payload.customerEmail,
    subject: `Enquiry Received [${payload.enquiryId}] – Easyway Documenting`,
    html: customerHtml,
  });

  return { adminResult, customerResult };
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return jsonResponse({
        ok: true,
        services: {
          supabaseAdmin: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
          whatsappCloud: Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
          emailService: Boolean(env.EMAIL_API_KEY),
        },
      });
    }

    if (url.pathname === '/api/track') {
      if (request.method !== 'POST') {
        return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);
      }

      try {
        const body = await request.json();
        const eventName = String(body.eventName || '').trim();
        const sessionId = String(body.sessionId || '').trim();
        const visitorId = String(body.visitorId || '').trim();

        if (!ALLOWED_TRACK_EVENTS.has(eventName) || sessionId.length < 8 || visitorId.length < 8) {
          return jsonResponse({ ok: false, error: 'Invalid analytics event payload.' }, 400);
        }

        const supabaseUrl = (env.SUPABASE_URL || '').trim().replace(/\/$/, '');
        const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
        if (!supabaseUrl || !serviceRoleKey) {
          return jsonResponse({ ok: true, mode: 'validated-noop' });
        }

        const insertRes = await fetch(`${supabaseUrl}/rest/v1/rpc/record_analytics_event`, {
          method: 'POST',
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            p_id: `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
            p_dedup_key: body.dedupKey ? String(body.dedupKey).slice(0, 120) : null,
            p_event_name: eventName,
            p_session_id: sessionId.slice(0, 64),
            p_visitor_id: visitorId.slice(0, 64),
            p_page_url: String(body.pageUrl || '/').slice(0, 200),
            p_service_category: body.serviceCategory ? String(body.serviceCategory).slice(0, 80) : null,
            p_subservice: body.subservice ? String(body.subservice).slice(0, 80) : null,
            p_button_id: body.buttonId ? String(body.buttonId).slice(0, 80) : null,
            p_traffic_source: String(body.trafficSource || 'Direct').slice(0, 60),
            p_campaign: body.campaign ? String(body.campaign).slice(0, 100) : null,
            p_device_category: String(body.deviceCategory || 'Desktop').slice(0, 20),
            p_browser_category: String(body.browserCategory || 'Other').slice(0, 30),
            p_metadata: {},
            p_is_test: Boolean(body.isTest),
          }),
        });

        return jsonResponse({ ok: insertRes.ok }, insertRes.ok ? 200 : 502);
      } catch {
        return jsonResponse({ ok: false, error: 'Malformed analytics payload.' }, 400);
      }
    }

    if (url.pathname === '/api/submit-enquiry') {
      if (request.method !== 'POST') {
        return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);
      }

      try {
        const body = await request.json();
        const errors = validateEnquiryPayload(body);
        if (Object.keys(errors).length > 0) {
          return jsonResponse(
            { ok: false, error: 'Validation failed on one or more fields.', fieldErrors: errors },
            400
          );
        }

        const enquiryId = String(body.enquiryId || '').trim();
        if (!enquiryId) {
          return jsonResponse({ ok: false, error: 'Missing saved enquiryId.' }, 400);
        }

        const { verifiedInDb, signedFiles, reason: dbReason } = await verifySupabaseAndSignFiles(
          env,
          enquiryId,
          Array.isArray(body.files) ? body.files : []
        );

        const hasServiceRole = Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
        if (hasServiceRole && !verifiedInDb) {
          return jsonResponse(
            { ok: false, error: dbReason || 'Enquiry verification failed in Supabase.' },
            409
          );
        }

        const whatsapp = await sendWhatsAppCloudNotification(env, body);
        const { adminResult, customerResult } = await sendAdminAndCustomerEmails(
          env,
          body,
          signedFiles
        );

        return jsonResponse({
          ok: true,
          enquiryId,
          verifiedInDb,
          whatsapp,
          adminEmail: adminResult,
          customerEmail: customerResult,
        });
      } catch (err) {
        return jsonResponse(
          { ok: false, error: err?.message || 'Unexpected server notification error.' },
          500
        );
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
