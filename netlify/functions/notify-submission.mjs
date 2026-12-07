// Optional Netlify Serverless Function for Background Email & WhatsApp API Delivery
// Reads secrets strictly from Netlify Environment Variables (never exposed to browser)

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const {
      enquiryId,
      customerName,
      customerPhone,
      customerEmail,
      projectTitle,
      selectedCategory,
      selectedServices = [],
      formattingStyle,
      preferredOutputFormat,
      expectedDelivery,
      budget,
      requirements,
      files = [],
      adminLink,
      targetEmail,
      targetWhatsApp,
      whatsappText,
    } = body;

    const notifyEmail = (process.env.NOTIFY_EMAIL || targetEmail || 'easywaydocumenting@gmail.com').trim();
    const notifyPhone = (process.env.WHATSAPP_NOTIFY_PHONE || targetWhatsApp || '918667539573').replace(/[^0-9]/g, '');

    const results = {
      whatsappApi: false,
      webhook: false,
      emailApi: false,
    };

    // 1. Optional CallMeBot Free WhatsApp API (Set CALLMEBOT_API_KEY in Netlify Env Vars)
    if (process.env.CALLMEBOT_API_KEY && whatsappText) {
      try {
        const cbUrl = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
          notifyPhone
        )}&text=${encodeURIComponent(whatsappText)}&apikey=${encodeURIComponent(
          process.env.CALLMEBOT_API_KEY
        )}`;
        const cbRes = await fetch(cbUrl);
        results.whatsappApi = cbRes.ok;
      } catch (err) {
        console.warn('CallMeBot WhatsApp API failed:', err);
      }
    }

    // 2. Optional Custom WhatsApp / Automation Webhook (Meta Cloud API / Twilio / Make / Zapier)
    if (process.env.WHATSAPP_WEBHOOK_URL) {
      try {
        const whRes = await fetch(process.env.WHATSAPP_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: notifyPhone,
            message: whatsappText,
            payload: body,
          }),
        });
        results.webhook = whRes.ok;
      } catch (err) {
        console.warn('Webhook API failed:', err);
      }
    }

    // 3. Optional Resend Email API (Set RESEND_API_KEY in Netlify Env Vars)
    if (process.env.RESEND_API_KEY) {
      try {
        const fileRows = files.length
          ? files
              .map(
                (f) =>
                  `<li><strong>${f.fileName}</strong> (${(f.fileSize / 1024).toFixed(1)} KB — ${f.fileCategory})</li>`
              )
              .join('')
          : '<li>No files attached</li>';

        const htmlBody = `
          <div style="font-family: Arial, sans-serif; max-width: 640px; color: #17283C;">
            <h2 style="color: #20B6A3;">New Project Enquiry: ${enquiryId}</h2>
            <p><strong>Client:</strong> ${customerName} (${customerPhone} | ${customerEmail})</p>
            <p><strong>Category:</strong> ${selectedCategory}</p>
            <p><strong>Services:</strong> ${selectedServices.join(', ')}</p>
            <p><strong>Project Title:</strong> ${projectTitle}</p>
            <p><strong>Formatting:</strong> ${formattingStyle} | <strong>Output:</strong> ${preferredOutputFormat}</p>
            <p><strong>Target Delivery:</strong> ${expectedDelivery} ${budget ? `| <strong>Budget:</strong> ${budget}` : ''}</p>
            <p><strong>Requirements:</strong><br/>${requirements}</p>
            <h4>Uploaded Files (${files.length}):</h4>
            <ul>${fileRows}</ul>
            <p style="margin-top: 16px;">
              <a href="${adminLink}" style="background:#17283C;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold;">
                Open Enquiry &amp; Download Files in Admin Panel
              </a>
            </p>
          </div>
        `;

        const emailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM_EMAIL || 'Easy Way Documenting <onboarding@resend.dev>',
            to: [notifyEmail],
            subject: `New Project Enquiry [${enquiryId}] - ${projectTitle}`,
            html: htmlBody,
          }),
        });
        results.emailApi = emailRes.ok;
      } catch (err) {
        console.warn('Resend Email API failed:', err);
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, results }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ ok: false, error: err?.message || 'Server notification error' }),
    };
  }
};
