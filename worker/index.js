/**
 * Cloudflare Worker backend for Easy Way Documenting
 * Handles server-side validation, Supabase verification/signed URLs,
 * Official WhatsApp Business Cloud API, and Resend / Brevo Email APIs.
 * Secrets are read ONLY from Cloudflare Worker environment bindings (never exposed to browser).
 */

const ALLOWED_REFERRAL_SOURCES = new Set([
  'Instagram',
  'Facebook',
  'WhatsApp',
  'WhatsApp Channel',
  'Telegram',
  'Google Search',
  'Website',
  'LinkedIn',
  'Friend / Referral',
  'College / Campus',
  'Other',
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
  const countryCode = String(body.countryCode || '+91').trim();
  const rawPhone = String(body.customerPhone || '').trim();
  const phoneDigits = rawPhone.replace(/[^0-9]/g, '');
  const organization = String(body.organization || '').trim();
  const department = String(body.department || '').trim();
  const city = String(body.city || '').trim();
  const state = String(body.state || '').trim();
  const country = String(body.country || '').trim();
  const category = String(body.selectedCategory || '').trim();
  const services = Array.isArray(body.selectedServices) ? body.selectedServices : [];
  const projectTitle = String(body.projectTitle || '').trim();
  const requirements = String(body.requirements || '').trim();
  const numberOfPages = String(body.numberOfPages || '').trim();
  const expectedDelivery = String(body.expectedDelivery || '').trim();
  const referralSource = String(body.referralSource || '').trim();

  if (name.length < 2 || !/[a-zA-Z]/.test(name)) {
    errors.fullName = 'Valid full name is required.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = 'Valid email address is required.';
  }
  if (!/^\d+$/.test(rawPhone)) {
    errors.phone = 'Phone must contain numeric digits only.';
  } else if (countryCode === '+91' && !/^[6-9]\d{9}$/.test(phoneDigits)) {
    errors.phone = 'Indian mobile number must be exactly 10 digits starting with 6-9.';
  } else if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    errors.phone = 'Valid mobile number is required.';
  }
  if (organization.length < 2) errors.organization = 'Institution / Company is required.';
  if (department.length < 2) errors.department = 'Department is required.';
  if (city.length < 2) errors.city = 'City is required.';
  if (state.length < 2) errors.state = 'State is required.';
  if (country.length < 2) errors.country = 'Country is required.';
  if (!category) errors.selectedCategory = 'Service category is required.';
  if (services.length === 0) errors.selectedServices = 'At least one service is required.';
  if (projectTitle.length < 3) errors.projectTitle = 'Project title is required.';
  if (requirements.length < 10) errors.requirements = 'Project description must be at least 10 characters.';
  if (!numberOfPages) errors.numberOfPages = 'Number of pages / slides / designs is required.';
  if (!expectedDelivery) errors.expectedDelivery = 'Delivery date is required.';
  if (!ALLOWED_REFERRAL_SOURCES.has(referralSource)) {
    errors.referralSource = 'Please select a valid referral source.';
  }

  return errors;
};

/**
 * Verifies the enquiry row exists in Supabase (or inserts if sent from server path)
 * and generates 7-day signed URLs for attached files using SUPABASE_SERVICE_ROLE_KEY.
 */
const verifySupabaseAndSignFiles = async (env, enquiryId, files) => {
  const supabaseUrl = (env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      verifiedInDb: false,
      signedFiles: files.map((f) => ({ ...f, signedUrl: null })),
      reason: 'Supabase service role secret is not configured on backend.',
    };
  }

  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    'Content-Type': 'application/json',
  };

  // Confirm row actually exists in project_enquiries before sending notifications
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

  // Generate short-lived signed download URLs (7 days = 604800 seconds) for Admin Email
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
  const servicesText = Array.isArray(payload.selectedServices)
    ? payload.selectedServices.join(', ')
    : payload.selectedCategory;

  const formattedMessage = [
    'NEW CUSTOMER ENQUIRY – EASYWAY DOCUMENTING',
    '',
    `Name: ${payload.customerName}`,
    `Mobile: ${fullPhone}`,
    `Email: ${payload.customerEmail}`,
    `College: ${payload.organization}`,
    `City: ${payload.city}`,
    `State: ${payload.state}`,
    `Country: ${payload.country}`,
    `Service: ${servicesText}`,
    `Project: ${payload.projectTitle}`,
    `Deadline: ${payload.expectedDelivery}`,
    `How did you find us?: ${payload.referralSource}`,
    '',
    'Please check the admin panel for complete details and uploaded files.',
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
                { type: 'text', text: String(payload.organization).slice(0, 60) },
                { type: 'text', text: String(payload.city).slice(0, 40) },
                { type: 'text', text: String(payload.state).slice(0, 40) },
                { type: 'text', text: String(payload.country).slice(0, 40) },
                { type: 'text', text: servicesText.slice(0, 120) },
                { type: 'text', text: String(payload.projectTitle).slice(0, 100) },
                { type: 'text', text: String(payload.expectedDelivery).slice(0, 30) },
                { type: 'text', text: String(payload.referralSource).slice(0, 40) },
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
      : '<li>No files attached</li>';

  const adminHtml = `
    <div style="font-family:Inter,Arial,sans-serif;background:#F7F5F0;padding:24px;color:#263445;">
      <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
        <div style="background:#17283C;color:#FFFFFF;padding:20px 24px;">
          <h2 style="margin:0;font-size:20px;">New Customer Enquiry – Easyway Documenting</h2>
          <p style="margin:6px 0 0;font-size:12px;color:#20B6A3;">Enquiry ID: ${escapeHtml(payload.enquiryId)} &bull; Submitted: ${escapeHtml(submittedAt)} IST</p>
        </div>
        <div style="padding:24px;font-size:13px;line-height:1.6;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:6px 0;color:#5C6E82;width:170px;"><strong>Full Name:</strong></td><td>${escapeHtml(payload.customerName)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Mobile / WhatsApp:</strong></td><td>${escapeHtml(fullPhone)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Email:</strong></td><td>${escapeHtml(payload.customerEmail)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Institution / Company:</strong></td><td>${escapeHtml(payload.organization)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Department:</strong></td><td>${escapeHtml(payload.department)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Location:</strong></td><td>${escapeHtml(payload.city)}, ${escapeHtml(payload.state)}, ${escapeHtml(payload.country)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Service Category:</strong></td><td>${escapeHtml(payload.selectedCategory)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Selected Service(s):</strong></td><td>${escapeHtml((payload.selectedServices || []).join(', '))}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Project Title:</strong></td><td>${escapeHtml(payload.projectTitle)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Pages / Slides / Designs:</strong></td><td>${escapeHtml(payload.numberOfPages)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>Delivery Date:</strong></td><td>${escapeHtml(payload.expectedDelivery)}</td></tr>
            <tr><td style="padding:6px 0;color:#5C6E82;"><strong>How did you find us?:</strong></td><td><strong>${escapeHtml(payload.referralSource)}</strong></td></tr>
          </table>
          <div style="margin-top:16px;padding:12px 14px;background:#F7F5F0;border-radius:10px;">
            <strong>Project Description:</strong><br/>${escapeHtml(payload.requirements).replace(/\n/g, '<br/>')}
          </div>
          <div style="margin-top:12px;padding:12px 14px;background:#F7F5F0;border-radius:10px;">
            <strong>Additional Requirements:</strong><br/>${escapeHtml(payload.additionalInstructions || 'None')}
          </div>
          <div style="margin-top:16px;">
            <strong>Uploaded Files (${signedFiles.length}):</strong>
            <ul style="padding-left:18px;margin-top:6px;">${fileItemsHtml}</ul>
          </div>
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
          <p>We have successfully received your requirements. Our team will review your enquiry and contact you shortly.</p>
          <div style="background:#F7F5F0;padding:14px;border-radius:10px;font-size:13px;margin:16px 0;">
            <strong>Reference ID:</strong> ${escapeHtml(payload.enquiryId)}<br/>
            <strong>Project Title:</strong> ${escapeHtml(payload.projectTitle)}<br/>
            <strong>Selected Service(s):</strong> ${escapeHtml((payload.selectedServices || []).join(', '))}<br/>
            <strong>Requested Deadline:</strong> ${escapeHtml(payload.expectedDelivery)}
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

        // Verify enquiry saved in Supabase & sign file download links before sending notifications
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
