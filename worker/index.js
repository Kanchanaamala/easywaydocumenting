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

const getSupabaseConfig = (env) => {
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/(?:rest|auth)\/v1.*$/i, '')
    .replace(/\/+$/, '');
  const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const authVerifyKey = (
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  return { supabaseUrl, serviceRoleKey, authVerifyKey };
};

const getEmailConfig = (env) => {
  const apiKey = (env.EMAIL_API_KEY || env.RESEND_API_KEY || env.BREVO_API_KEY || '').trim();
  const provider =
    (env.EMAIL_PROVIDER || '').trim().toLowerCase() ||
    (apiKey.startsWith('xkeysib-') ? 'brevo' : 'resend');
  let fromHeader = (
    env.EMAIL_FROM || 'Easy Way Documenting <onboarding@resend.dev>'
  ).trim();
  if (/^<[^>]+>$/.test(fromHeader)) {
    fromHeader = `Easy Way Documenting ${fromHeader}`;
  }
  return { apiKey, provider, fromHeader, hasCustomFrom: Boolean((env.EMAIL_FROM || '').trim()) };
};

const parseBrevoSender = (fromHeader, fallbackEmail) => {
  const cleaned = String(fromHeader || '').trim();
  const angleMatch = cleaned.match(/^(.*?)<([^>]+)>$/);
  if (angleMatch) {
    return {
      name: angleMatch[1].trim() || 'Easy Way Documenting',
      email: angleMatch[2].trim(),
    };
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
    return { name: 'Easy Way Documenting', email: cleaned };
  }
  return {
    name: 'Easy Way Documenting',
    email: String(fallbackEmail || 'easywaydocumenting@gmail.com').trim(),
  };
};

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
  const { supabaseUrl, serviceRoleKey } = getSupabaseConfig(env);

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
  const { apiKey, provider, fromHeader } = getEmailConfig(env);
  if (!apiKey) {
    return { sent: false, reason: 'Missing EMAIL_API_KEY secret.' };
  }

  if (provider === 'brevo') {
    const sender = parseBrevoSender(fromHeader, env.ADMIN_EMAIL || 'easywaydocumenting@gmail.com');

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

/**
 * Verifies Supabase Admin JWT via Supabase Auth `/auth/v1/user` endpoint.
 * Prevents unauthorized public abuse of the bulk email marketing API.
 */
const verifyAdminAuthToken = async (request, env) => {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return { ok: false, status: 401, error: 'Missing admin Authorization Bearer token. Please sign in to the Admin Panel.' };
  }

  const { supabaseUrl, authVerifyKey } = getSupabaseConfig(env);
  const { apiKey: emailKey } = getEmailConfig(env);
  if (!supabaseUrl || !authVerifyKey) {
    const missingParts = [];
    if (!supabaseUrl) missingParts.push('SUPABASE_URL (or VITE_SUPABASE_URL)');
    if (!authVerifyKey) missingParts.push('SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY)');
    if (!emailKey) missingParts.push('EMAIL_API_KEY (Resend or Brevo API key)');
    return {
      ok: false,
      status: 503,
      error: `Cloudflare Worker Runtime Variables & Secrets are missing: ${missingParts.join(', ')}. Add them in Cloudflare Dashboard → Workers & Pages → easywaydocumenting → Settings → Variables and Secrets (not Build variables), then redeploy.`,
    };
  }
  if (/^https?:\/\//i.test(authVerifyKey)) {
    return {
      ok: false,
      status: 503,
      error: 'SUPABASE_SERVICE_ROLE_KEY is currently set to a URL (https://...) instead of an API key. Paste your sb_secret_... key from Supabase → Project Settings → API Keys → Secret keys.',
    };
  }

  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: authVerifyKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!userRes.ok) {
      return { ok: false, status: 401, error: 'Invalid or expired admin session. Please sign in again.' };
    }
    const user = await userRes.json();
    if (!user?.id) {
      return { ok: false, status: 401, error: 'Unable to verify administrator account.' };
    }
    return { ok: true, email: user.email || null };
  } catch (err) {
    return { ok: false, status: 502, error: err?.message || 'Auth verification request failed.' };
  }
};

const renderMarketingEmailHtml = ({ recipientName, subject, messageBody, ctaLabel, ctaUrl }) => {
  const personalizedBody = escapeHtml(
    String(messageBody || '').replace(/\{\{\s*name\s*\}\}/gi, recipientName || 'Valued Client')
  ).replace(/\r?\n/g, '<br/>');

  const safeCtaUrl =
    ctaUrl && /^https?:\/\//i.test(String(ctaUrl).trim()) ? String(ctaUrl).trim() : null;
  const safeCtaLabel = ctaLabel ? escapeHtml(String(ctaLabel).trim()) : 'Explore Services';

  return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;background:#ffffff;">
      <div style="background:#17283C;color:#ffffff;padding:24px 28px;">
        <h1 style="margin:0;font-size:20px;color:#20B6A3;">Easy Way Documenting</h1>
        <p style="margin:6px 0 0;font-size:13px;color:#e5e7eb;">${escapeHtml(subject)}</p>
      </div>
      <div style="padding:26px 28px;color:#263445;font-size:14px;line-height:1.7;">
        ${personalizedBody}
        ${
          safeCtaUrl
            ? `<div style="margin:24px 0 8px;">
                 <a href="${escapeHtml(safeCtaUrl)}" style="display:inline-block;background:#20B6A3;color:#ffffff;font-weight:700;font-size:13px;text-decoration:none;padding:12px 22px;border-radius:10px;">
                   ${safeCtaLabel}
                 </a>
               </div>`
            : ''
        }
      </div>
      <div style="background:#F7F5F0;padding:16px 28px;font-size:12px;color:#5C6E82;border-top:1px solid #e5e7eb;">
        <strong style="color:#17283C;">Easy Way Documenting</strong> — Academic Formatting • Full-Stack Development • Graphic &amp; UI/UX Design<br/>
        Need help? Reply to this email or WhatsApp us at +91 98842 15538.
      </div>
    </div>
  `;
};

const chunkArray = (arr, size) => {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

/**
 * Sends individualized marketing emails to up to 500 recipients per request using
 * Resend Batch API (/emails/batch, 100/request) or Brevo Batch API (/v3/smtp/email messageVersions, 100/request).
 */
const sendBulkEmailBatch = async (env, { recipients, subject, messageBody, ctaLabel, ctaUrl, replyTo }) => {
  const { apiKey, provider, fromHeader } = getEmailConfig(env);

  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      provider,
      error: 'Missing EMAIL_API_KEY (or RESEND_API_KEY / BREVO_API_KEY) secret in Cloudflare Worker environment.',
    };
  }
  const resolvedReplyTo = (replyTo || env.ADMIN_EMAIL || 'easywaydocumenting@gmail.com').trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const seen = new Set();
  const validRecipients = [];
  const invalidEmails = [];

  for (const item of recipients) {
    const rawEmail = typeof item === 'string' ? item : item?.email;
    const rawName = typeof item === 'string' ? '' : item?.name;
    const cleanEmail = String(rawEmail || '').trim().toLowerCase();
    if (!cleanEmail) continue;
    if (!emailRegex.test(cleanEmail)) {
      invalidEmails.push(cleanEmail);
      continue;
    }
    if (!seen.has(cleanEmail)) {
      seen.add(cleanEmail);
      validRecipients.push({
        email: cleanEmail,
        name: String(rawName || '').trim() || 'Valued Client',
      });
    }
  }

  if (validRecipients.length === 0) {
    return {
      ok: false,
      status: 400,
      provider,
      error: 'No valid email addresses found in recipients list.',
      invalidEmails,
    };
  }

  if (validRecipients.length > 500) {
    return {
      ok: false,
      status: 400,
      provider,
      error: 'Maximum 500 recipients allowed per single API request. Split into multiple batches.',
    };
  }

  const batches = chunkArray(validRecipients, 100);
  let sentCount = 0;
  let failedCount = 0;
  const batchErrors = [];

  for (let bIdx = 0; bIdx < batches.length; bIdx++) {
    const batch = batches[bIdx];

    if (provider === 'brevo') {
      const sender = parseBrevoSender(fromHeader, resolvedReplyTo);
      let brevoPayload;

      if (batch.length === 1) {
        const r = batch[0];
        const subj = String(subject).replace(/\{\{\s*name\s*\}\}/gi, r.name);
        const text = String(messageBody).replace(/\{\{\s*name\s*\}\}/gi, r.name);
        const html = renderMarketingEmailHtml({
          recipientName: r.name,
          subject: subj,
          messageBody,
          ctaLabel,
          ctaUrl,
        });
        brevoPayload = {
          sender,
          to: [{ email: r.email, name: r.name }],
          replyTo: { email: resolvedReplyTo },
          subject: subj,
          htmlContent: html,
          textContent: text,
        };
      } else {
        const defaultSubj = String(subject).replace(/\{\{\s*name\s*\}\}/gi, 'Valued Client');
        const defaultText = String(messageBody).replace(/\{\{\s*name\s*\}\}/gi, 'Valued Client');
        const messageVersions = batch.map((r) => {
          const subj = String(subject).replace(/\{\{\s*name\s*\}\}/gi, r.name);
          const text = String(messageBody).replace(/\{\{\s*name\s*\}\}/gi, r.name);
          const html = renderMarketingEmailHtml({
            recipientName: r.name,
            subject: subj,
            messageBody,
            ctaLabel,
            ctaUrl,
          });
          return {
            to: [{ email: r.email, name: r.name }],
            subject: subj,
            htmlContent: html,
            textContent: text,
          };
        });
        brevoPayload = {
          sender,
          replyTo: { email: resolvedReplyTo },
          subject: defaultSubj,
          htmlContent: renderMarketingEmailHtml({
            recipientName: 'Valued Client',
            subject: defaultSubj,
            messageBody,
            ctaLabel,
            ctaUrl,
          }),
          textContent: defaultText,
          messageVersions,
        };
      }

      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(brevoPayload),
      });

      if (brevoRes.ok) {
        sentCount += batch.length;
      } else {
        failedCount += batch.length;
        const errText = await brevoRes.text();
        batchErrors.push(`Batch ${bIdx + 1}: Brevo (${brevoRes.status}) ${errText.slice(0, 260)}`);
      }
      continue;
    }

    // Default: Resend official `/emails/batch` endpoint (up to 100 individualized emails per call)
    const resendBatchPayload = batch.map((r) => {
      const subj = String(subject).replace(/\{\{\s*name\s*\}\}/gi, r.name);
      const text = String(messageBody).replace(/\{\{\s*name\s*\}\}/gi, r.name);
      const html = renderMarketingEmailHtml({
        recipientName: r.name,
        subject: subj,
        messageBody,
        ctaLabel,
        ctaUrl,
      });
      return {
        from: fromHeader,
        to: [r.email],
        reply_to: resolvedReplyTo,
        subject: subj,
        html,
        text,
      };
    });

    const resendRes = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(resendBatchPayload),
    });

    if (resendRes.ok) {
      sentCount += batch.length;
    } else {
      failedCount += batch.length;
      const errText = await resendRes.text();
      batchErrors.push(`Batch ${bIdx + 1}: Resend (${resendRes.status}) ${errText.slice(0, 180)}`);
    }
  }

  return {
    ok: sentCount > 0,
    status: sentCount > 0 ? 200 : 502,
    provider,
    totalRequested: recipients.length,
    uniqueValid: validRecipients.length,
    invalidEmails,
    sentCount,
    failedCount,
    batchErrors,
    error: sentCount === 0 ? batchErrors[0] : undefined,
  };
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      const { apiKey, provider, hasCustomFrom } = getEmailConfig(env);
      const { supabaseUrl, serviceRoleKey, authVerifyKey } = getSupabaseConfig(env);
      return jsonResponse({
        ok: true,
        services: {
          supabaseAdmin: Boolean(supabaseUrl && serviceRoleKey),
          whatsappCloud: Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
          emailService: Boolean(apiKey),
          emailProvider: apiKey ? provider : null,
          hasSupabaseUrl: Boolean(supabaseUrl),
          hasSupabaseAuthKey: Boolean(authVerifyKey),
          hasEmailApiKey: Boolean(apiKey),
          hasEmailFrom: hasCustomFrom,
          bulkEmailReady: Boolean(apiKey && supabaseUrl && authVerifyKey),
          maxBatchPerCall: 500,
        },
      });
    }

    if (url.pathname === '/api/admin/bulk-email') {
      if (request.method !== 'POST') {
        return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);
      }

      const authCheck = await verifyAdminAuthToken(request, env);
      if (!authCheck.ok) {
        return jsonResponse({ ok: false, error: authCheck.error }, authCheck.status);
      }

      try {
        const body = await request.json();
        const subject = String(body.subject || '').trim();
        const messageBody = String(body.messageBody || '').trim();
        const recipients = Array.isArray(body.recipients) ? body.recipients : [];

        if (subject.length < 2) {
          return jsonResponse({ ok: false, error: 'Email subject is required (min 2 characters).' }, 400);
        }
        if (messageBody.length < 5) {
          return jsonResponse({ ok: false, error: 'Marketing message content is required.' }, 400);
        }
        if (recipients.length === 0) {
          return jsonResponse({ ok: false, error: 'Please select or enter at least 1 recipient email.' }, 400);
        }

        const result = await sendBulkEmailBatch(env, {
          recipients,
          subject,
          messageBody,
          ctaLabel: body.ctaLabel,
          ctaUrl: body.ctaUrl,
          replyTo: body.replyTo,
        });

        return jsonResponse(result, result.status || 200);
      } catch (err) {
        return jsonResponse(
          { ok: false, error: err?.message || 'Unexpected error processing bulk email batch.' },
          500
        );
      }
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

        const { supabaseUrl, serviceRoleKey } = getSupabaseConfig(env);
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
