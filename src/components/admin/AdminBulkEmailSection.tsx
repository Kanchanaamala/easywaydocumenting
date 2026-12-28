import React, { useEffect, useMemo, useState } from 'react';
import {
  fetchBackendEmailHealth,
  parseBulkRecipientText,
  sendAdminBulkEmail,
  type BackendEmailHealth,
  type BulkEmailBatchResult,
  type BulkEmailRecipient,
} from '../../lib/biStorage';
import { supabase } from '../../lib/supabaseClient';
import type { ContactMessageRecord, ProjectEnquiry } from '../../lib/storage';
import { SERVICE_CATEGORIES } from '../../data/servicesData';
import {
  Send,
  Mail,
  Users,
  CheckCircle2,
  AlertCircle,
  Upload,
  Trash2,
  Sparkles,
  Eye,
  FlaskConical,
} from 'lucide-react';

const MARKETING_TEMPLATES = [
  {
    id: 'general_promo',
    label: 'All-Services Promo',
    subject: 'Fast, Professional Documentation, Websites & Design – Easy Way Documenting',
    body: `Hi {{name}},

Need help completing an Academic Report, Thesis/IEEE Paper, Full-Stack Website, Graphic Design, or UI/UX Project on schedule?

At Easy Way Documenting, our specialists deliver polished, publication-ready & production-ready work with quick turnaround and direct WhatsApp support.

Share your requirements in 60 seconds and get a fast quote today!`,
    ctaLabel: 'Submit Your Requirement',
    ctaUrl:
      'https://easywaydocumenting.easywaydocs.workers.dev/submit?utm_source=email&utm_medium=bulk_campaign&utm_campaign=all_services_promo',
  },
  {
    id: 'academic_offer',
    label: 'Academic Formatting Offer',
    subject: 'Hassle-Free Thesis, Project Report & IEEE Paper Formatting',
    body: `Hi {{name}},

Final submissions and conference deadlines approaching?

We handle complete IEEE / Springer / University formatting, Table of Contents, figures & equations alignment, plagiarism-safe editing, and print-ready PDF delivery so you can submit with confidence.`,
    ctaLabel: 'Book Formatting Slot',
    ctaUrl:
      'https://easywaydocumenting.easywaydocs.workers.dev/submit?utm_source=email&utm_medium=bulk_campaign&utm_campaign=academic_formatting',
  },
  {
    id: 'web_dev_offer',
    label: 'Full-Stack Web & UI/UX',
    body: `Hi {{name}},

Looking to launch a Business Website, Full-Stack Web App, E-Commerce Platform, or UI/UX Prototype?

Our engineering & UI/UX design team builds fast, responsive websites and custom dashboards tailored to your brand and budget.`,
    subject: 'Launch Your Business Website or Web App with Easy Way Documenting',
    ctaLabel: 'Get a Project Quote',
    ctaUrl:
      'https://easywaydocumenting.easywaydocs.workers.dev/submit?utm_source=email&utm_medium=bulk_campaign&utm_campaign=fullstack_web_promo',
  },
];

export const AdminBulkEmailSection: React.FC<{
  enquiries: ProjectEnquiry[];
  contactMessages: ContactMessageRecord[];
  visitorMatchedIds: Set<string>;
  preselectedRecipients: BulkEmailRecipient[];
  onClearPreselected: () => void;
  adminEmail: string;
  onToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}> = ({
  enquiries,
  contactMessages,
  visitorMatchedIds,
  preselectedRecipients,
  onClearPreselected,
  adminEmail,
  onToast,
}) => {
  const [recipients, setRecipients] = useState<BulkEmailRecipient[]>([]);
  const [manualInput, setManualInput] = useState('');
  const [subject, setSubject] = useState(MARKETING_TEMPLATES[0].subject);
  const [messageBody, setMessageBody] = useState(MARKETING_TEMPLATES[0].body);
  const [ctaLabel, setCtaLabel] = useState(MARKETING_TEMPLATES[0].ctaLabel);
  const [ctaUrl, setCtaUrl] = useState(MARKETING_TEMPLATES[0].ctaUrl);
  const [replyTo, setReplyTo] = useState('easywaydocumenting@gmail.com');
  const [serviceFilter, setServiceFilter] = useState<string>('All');
  const [showPreview, setShowPreview] = useState(false);

  const [health, setHealth] = useState<BackendEmailHealth | null>(null);
  const [sending, setSending] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [lastResult, setLastResult] = useState<BulkEmailBatchResult | null>(null);

  useEffect(() => {
    fetchBackendEmailHealth().then(setHealth);
  }, []);

  // Sync any emails sent over from Total Visitors / Today's Visitors drill-down
  useEffect(() => {
    if (preselectedRecipients.length === 0) return;
    setRecipients((prev) => {
      const map = new Map<string, BulkEmailRecipient>();
      [...prev, ...preselectedRecipients].forEach((r) => {
        const key = r.email.trim().toLowerCase();
        if (key && !map.has(key)) map.set(key, { ...r, email: key });
      });
      return Array.from(map.values());
    });
    onClearPreselected();
  }, [preselectedRecipients, onClearPreselected]);

  // Unique captured emails across enquiries & contact inbox
  const emailPools = useMemo(() => {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const addUnique = (map: Map<string, BulkEmailRecipient>, email?: string, name?: string, source?: string) => {
      const clean = (email || '').trim().toLowerCase();
      if (!emailRe.test(clean) || map.has(clean)) return;
      map.set(clean, { email: clean, name: (name || '').trim() || undefined, source });
    };

    const allMap = new Map<string, BulkEmailRecipient>();
    const visitorMap = new Map<string, BulkEmailRecipient>();
    const confirmedMap = new Map<string, BulkEmailRecipient>();
    const pendingMap = new Map<string, BulkEmailRecipient>();

    enquiries.forEach((e) => {
      addUnique(allMap, e.customer.email, e.customer.name, e.selectedCategory);
      if (e.visitorId && visitorMatchedIds.has(e.visitorId)) {
        addUnique(visitorMap, e.customer.email, e.customer.name, 'Website Visitor');
      }
      if (['Confirmed', 'Work in progress', 'Completed'].includes(e.status)) {
        addUnique(confirmedMap, e.customer.email, e.customer.name, 'Confirmed Client');
      } else if (e.status !== 'Lost / Not interested') {
        addUnique(pendingMap, e.customer.email, e.customer.name, 'Active Enquiry');
      }
    });

    contactMessages.forEach((m) => {
      addUnique(allMap, m.email, m.name, 'Contact Inbox');
    });

    return {
      all: Array.from(allMap.values()),
      visitors: Array.from(visitorMap.values()),
      confirmed: Array.from(confirmedMap.values()),
      pending: Array.from(pendingMap.values()),
    };
  }, [enquiries, contactMessages, visitorMatchedIds]);

  const mergeRecipients = (incoming: BulkEmailRecipient[], replace = false) => {
    const map = new Map<string, BulkEmailRecipient>();
    const base = replace ? [] : recipients;
    [...base, ...incoming].forEach((r) => {
      const key = r.email.trim().toLowerCase();
      if (key && !map.has(key)) map.set(key, { ...r, email: key });
    });
    const list = Array.from(map.values());
    setRecipients(list);
    return list.length;
  };

  const handleLoadByService = (catName: string) => {
    setServiceFilter(catName);
    if (catName === 'All') {
      const count = mergeRecipients(emailPools.all, true);
      onToast(`Loaded ${count} captured email(s) across all services.`, 'info');
      return;
    }
    const filtered: BulkEmailRecipient[] = [];
    const seen = new Set<string>();
    enquiries.forEach((e) => {
      const email = (e.customer.email || '').trim().toLowerCase();
      if (!email || seen.has(email)) return;
      if (e.selectedCategory.toLowerCase().includes(catName.toLowerCase().split(' ')[0])) {
        seen.add(email);
        filtered.push({ email, name: e.customer.name, source: e.selectedCategory });
      }
    });
    const count = mergeRecipients(filtered, true);
    onToast(`Loaded ${count} email(s) for ${catName}.`, 'info');
  };

  const handleAddManualEmails = () => {
    if (!manualInput.trim()) return;
    const { valid, invalid } = parseBulkRecipientText(manualInput);
    if (valid.length === 0) {
      onToast(
        invalid.length > 0
          ? `No valid email addresses found (${invalid.length} invalid ignored).`
          : 'Enter at least one valid email address.',
        'error'
      );
      return;
    }
    const total = mergeRecipients(valid);
    setManualInput('');
    onToast(
      `Added ${valid.length} recipient(s) (Total queue: ${total})${
        invalid.length > 0 ? ` • Skipped ${invalid.length} invalid` : ''
      }.`,
      'success'
    );
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { valid, invalid } = parseBulkRecipientText(text);
    e.target.value = '';
    if (valid.length === 0) {
      onToast('No valid emails found inside the uploaded CSV/TXT file.', 'error');
      return;
    }
    const total = mergeRecipients(valid);
    onToast(
      `Imported ${valid.length} email(s) from "${file.name}" (Total: ${total}${
        invalid.length > 0 ? `, ${invalid.length} invalid skipped` : ''
      }).`,
      'success'
    );
  };

  const getAccessToken = async (): Promise<string | null> => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  };

  const handleSendTest = async () => {
    const target = (adminEmail || replyTo).trim();
    if (!target) {
      onToast('Enter a valid test recipient email in Reply-To first.', 'error');
      return;
    }
    const token = await getAccessToken();
    if (!token) {
      onToast('Admin session expired. Sign in again to send emails.', 'error');
      return;
    }
    setSendingTest(true);
    const res = await sendAdminBulkEmail({
      accessToken: token,
      recipients: [{ email: target, name: 'Admin Preview' }],
      subject: `[TEST] ${subject}`,
      messageBody,
      ctaLabel,
      ctaUrl,
      replyTo,
    });
    setSendingTest(false);
    setLastResult(res);
    if (res.ok) {
      onToast(`Test marketing email sent cleanly to ${target} via ${res.provider || 'API'}!`, 'success');
    } else {
      onToast(res.error || res.batchErrors[0] || 'Test email dispatch failed.', 'error');
    }
  };

  const handleSendBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recipients.length === 0) {
      onToast('Add or load at least 1 recipient email before sending.', 'error');
      return;
    }
    if (!subject.trim() || !messageBody.trim()) {
      onToast('Both Email Subject and Marketing Message are required.', 'error');
      return;
    }
    const confirmed = window.confirm(
      `Send this marketing email now to ${recipients.length} recipient(s) in automated batches (up to 500 per request)?`
    );
    if (!confirmed) return;

    const token = await getAccessToken();
    if (!token) {
      onToast('Admin session expired. Please sign in again.', 'error');
      return;
    }

    setSending(true);
    setProgress({ done: 0, total: recipients.length });
    const res = await sendAdminBulkEmail({
      accessToken: token,
      recipients,
      subject: subject.trim(),
      messageBody: messageBody.trim(),
      ctaLabel: ctaLabel.trim() || undefined,
      ctaUrl: ctaUrl.trim() || undefined,
      replyTo: replyTo.trim() || undefined,
      onProgress: (done, total) => setProgress({ done, total }),
    });
    setSending(false);
    setProgress(null);
    setLastResult(res);

    if (res.ok && res.failedCount === 0) {
      onToast(`Successfully dispatched bulk email to ${res.sentCount} recipient(s)!`, 'success');
    } else if (res.sentCount > 0) {
      onToast(
        `Partially sent: ${res.sentCount} delivered, ${res.failedCount} failed. Check error details below.`,
        'info'
      );
    } else {
      onToast(res.error || res.batchErrors[0] || 'Bulk email sending failed.', 'error');
    }
  };

  const previewHtmlBody = messageBody
    .replace(/\{\{\s*name\s*\}\}/gi, recipients[0]?.name || 'Valued Client')
    .split('\n');

  return (
    <div className="space-y-6">
      {/* Backend API Readiness Banner */}
      <div
        className={`rounded-2xl p-4 border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          health?.bulkEmailReady
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            : 'bg-amber-50/80 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {health?.bulkEmailReady ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#F2A65A] shrink-0 mt-0.5" />
          )}
          <div className="space-y-2">
            <strong className="font-bold block">
              {health?.bulkEmailReady
                ? `Bulk Email API Connected (${(health.emailProvider || 'resend').toUpperCase()} Batch Engine • Up to ${health.maxBatchPerCall} per request)`
                : 'Cloudflare Worker Secrets Required to Send Emails'}
            </strong>
            <p className="opacity-90">
              {health?.bulkEmailReady
                ? 'Emails are sent individually in parallel API batches of 100 (500+ in one click) without exposing recipients to each other.'
                : 'Add the missing items below in Cloudflare Dashboard → Workers & Pages → easywaydocumenting → Settings → Variables and Secrets, then redeploy:'}
            </p>
            {health && !health.bulkEmailReady && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className={health.hasSupabaseUrl ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                    {health.hasSupabaseUrl ? '✓' : '✕'}
                  </span>
                  <span>
                    <code>SUPABASE_URL</code> (or <code>VITE_SUPABASE_URL</code>)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={health.hasSupabaseAuthKey ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                    {health.hasSupabaseAuthKey ? '✓' : '✕'}
                  </span>
                  <span>
                    <code>SUPABASE_SERVICE_ROLE_KEY</code> or <code>SUPABASE_ANON_KEY</code>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={health.hasEmailApiKey ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                    {health.hasEmailApiKey ? '✓' : '✕'}
                  </span>
                  <span>
                    <code>EMAIL_API_KEY</code> (or <code>RESEND_API_KEY</code> / <code>BREVO_API_KEY</code>)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={health.hasEmailFrom ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                    {health.hasEmailFrom ? '✓' : '•'}
                  </span>
                  <span>
                    <code>EMAIL_FROM</code> (verified domain needed for 500 external emails)
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => fetchBackendEmailHealth().then(setHealth)}
          className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 font-semibold text-[#17283C] hover:bg-gray-50 shrink-0 cursor-pointer"
        >
          Check API Status
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Audience & 500+ Recipient List Loader */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#20B6A3]" />
                <span>Recipients Queue ({recipients.length})</span>
              </h3>
              <p className="text-[11px] text-[#5C6E82] mt-0.5">
                Load captured visitor/lead emails or paste/import CSV (supports 500+ recipients at once).
              </p>
            </div>
            {recipients.length > 0 && (
              <button
                type="button"
                onClick={() => setRecipients([])}
                className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Quick Audience Buttons */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                const count = mergeRecipients(emailPools.all, true);
                onToast(`Loaded all ${count} captured emails.`, 'info');
              }}
              className="px-3 py-2 rounded-xl bg-[#17283C] hover:bg-[#20B6A3] text-white font-semibold transition-colors cursor-pointer text-left"
            >
              All Leads &amp; Inbox ({emailPools.all.length})
            </button>
            <button
              type="button"
              onClick={() => {
                const count = mergeRecipients(emailPools.visitors, true);
                onToast(`Loaded ${count} visitor-matched email(s).`, 'info');
              }}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] hover:bg-gray-200 text-[#17283C] font-semibold transition-colors cursor-pointer text-left"
            >
              Visitor Emails ({emailPools.visitors.length})
            </button>
            <button
              type="button"
              onClick={() => {
                const count = mergeRecipients(emailPools.pending, true);
                onToast(`Loaded ${count} pending lead email(s).`, 'info');
              }}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] hover:bg-gray-200 text-[#17283C] font-semibold transition-colors cursor-pointer text-left"
            >
              Pending Follow-ups ({emailPools.pending.length})
            </button>
            <button
              type="button"
              onClick={() => {
                const count = mergeRecipients(emailPools.confirmed, true);
                onToast(`Loaded ${count} confirmed client email(s).`, 'info');
              }}
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] hover:bg-gray-200 text-[#17283C] font-semibold transition-colors cursor-pointer text-left"
            >
              Past Customers ({emailPools.confirmed.length})
            </button>
          </div>

          <label className="block text-xs">
            <span className="text-[11px] font-bold text-[#5C6E82] block mb-1">
              Filter Captured Audience by Service:
            </span>
            <select
              value={serviceFilter}
              onChange={(e) => handleLoadByService(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#F7F5F0]/60 text-xs font-semibold text-[#17283C]"
            >
              <option value="All">All Service Categories</option>
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          {/* Paste / CSV Bulk Import (up to 500+) */}
          <div className="pt-2 border-t border-gray-100 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#17283C]">Paste or Upload 500+ Emails</span>
              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#20B6A3]/10 text-[#17283C] hover:bg-[#20B6A3]/20 font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#20B6A3]" />
                <span>Import CSV/TXT</span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={3}
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Paste emails separated by comma, newline, or CSV (`Name <email@domain.com>`, `student@college.edu`...)"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-[#F7F5F0]/50 focus:outline-none focus:ring-2 focus:ring-[#20B6A3]/40"
            />
            <button
              type="button"
              onClick={handleAddManualEmails}
              className="w-full py-2 rounded-xl bg-[#20B6A3] hover:bg-[#199e8d] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Add Pasted Emails to Queue
            </button>
          </div>

          {/* Scrollable Queue Preview */}
          <div className="pt-2 border-t border-gray-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6E82] block mb-2">
              Queued Recipients Preview ({recipients.length})
            </span>
            {recipients.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#5C6E82] bg-[#F7F5F0]/50 rounded-xl border border-dashed border-gray-200">
                No recipients selected yet. Click an audience preset or paste emails above.
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 rounded-xl border border-gray-100 bg-[#F7F5F0]/30">
                {recipients.slice(0, 200).map((r) => (
                  <div
                    key={r.email}
                    className="px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="truncate">
                      <span className="font-semibold text-[#17283C]">{r.email}</span>
                      {r.name && <span className="text-[11px] text-[#5C6E82] ml-1.5">({r.name})</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => setRecipients((prev) => prev.filter((x) => x.email !== r.email))}
                      className="text-gray-400 hover:text-rose-600 shrink-0 cursor-pointer"
                      aria-label={`Remove ${r.email}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
                {recipients.length > 200 && (
                  <div className="px-3 py-2 text-[11px] font-semibold text-[#5C6E82] text-center bg-white">
                    + {recipients.length - 200} more queued recipients (all {recipients.length} will send)
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Campaign Composer */}
        <form
          onSubmit={handleSendBulk}
          className="lg:col-span-7 bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#20B6A3]" />
                <span>Marketing Email Composer</span>
              </h3>
              <p className="text-[11px] text-[#5C6E82]">
                Use <code className="bg-gray-100 px-1 rounded">{'{{name}}'}</code> to personalize automatically per visitor.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] hover:bg-gray-200 text-xs font-semibold text-[#17283C] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#20B6A3]" />
              <span>{showPreview ? 'Edit Message' : 'Preview Email'}</span>
            </button>
          </div>

          {/* Starter Templates */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#5C6E82] inline-flex items-center gap-1 mr-1">
              <Sparkles className="w-3 h-3 text-[#F2A65A]" />
              Templates:
            </span>
            {MARKETING_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSubject(tpl.subject);
                  setMessageBody(tpl.body);
                  setCtaLabel(tpl.ctaLabel);
                  setCtaUrl(tpl.ctaUrl);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] hover:bg-[#17283C] hover:text-white text-[11px] font-semibold text-[#17283C] transition-colors cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          {showPreview ? (
            <div className="rounded-2xl border border-gray-200 overflow-hidden bg-white">
              <div className="bg-[#17283C] text-white px-6 py-4">
                <span className="text-base font-bold text-[#20B6A3] block">Easy Way Documenting</span>
                <span className="text-xs text-gray-200 mt-1 block">{subject}</span>
              </div>
              <div className="p-6 text-xs text-[#263445] space-y-3 leading-relaxed">
                {previewHtmlBody.map((line, idx) => (
                  <p key={idx}>{line || <br />}</p>
                ))}
                {ctaUrl && (
                  <div className="pt-2">
                    <span className="inline-block bg-[#20B6A3] text-white font-bold px-4 py-2 rounded-lg">
                      {ctaLabel || 'Explore Services'}
                    </span>
                  </div>
                )}
              </div>
              <div className="bg-[#F7F5F0] px-6 py-3 text-[11px] text-[#5C6E82] border-t border-gray-200">
                Reply-To: {replyTo} • WhatsApp: +91 98842 15538
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-[#17283C] block mb-1">Email Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter an engaging subject line..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/50 font-semibold text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3]/40"
                />
              </div>

              <div>
                <label className="font-bold text-[#17283C] block mb-1">Marketing Message *</label>
                <textarea
                  rows={8}
                  required
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Write your marketing offer or announcement..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/50 text-[#17283C] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#20B6A3]/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-[#17283C] block mb-1">CTA Button Label</label>
                  <input
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    placeholder="e.g. Submit Requirement"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#F7F5F0]/50"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#17283C] block mb-1">Tracked Link (UTM URL)</label>
                  <input
                    type="url"
                    value={ctaUrl}
                    onChange={(e) => setCtaUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#F7F5F0]/50"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#17283C] block mb-1">Reply-To Email</label>
                  <input
                    type="email"
                    value={replyTo}
                    onChange={(e) => setReplyTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#F7F5F0]/50"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Batch Progress Bar */}
          {progress && (
            <div className="bg-[#F7F5F0] rounded-2xl p-3 border border-gray-200 space-y-1.5 text-xs">
              <div className="flex justify-between font-bold text-[#17283C]">
                <span>Sending Bulk Email Batches...</span>
                <span>
                  {progress.done} / {progress.total}
                </span>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#20B6A3] transition-all"
                  style={{
                    width: `${progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Dispatch Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <button
              type="button"
              disabled={sending || sendingTest}
              onClick={handleSendTest}
              className="px-4 py-2.5 rounded-xl bg-[#F7F5F0] hover:bg-gray-200 text-[#17283C] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#F2A65A]" />
              <span>{sendingTest ? 'Sending Test...' : 'Send Test to Admin'}</span>
            </button>

            <button
              type="submit"
              disabled={sending || sendingTest || recipients.length === 0}
              className="px-5 py-2.5 rounded-xl bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {sending
                  ? 'Sending Batch...'
                  : `Send Bulk Email (${recipients.length} Recipient${recipients.length === 1 ? '' : 's'})`}
              </span>
            </button>
          </div>

          {/* Real Observed Delivery Summary */}
          {lastResult && (() => {
            const uniqueErrors = Array.from(
              new Set(
                [lastResult.error, ...lastResult.batchErrors].filter(Boolean) as string[]
              )
            );
            return (
              <div
                className={`rounded-2xl p-4 border text-xs space-y-1 ${
                  lastResult.sentCount > 0 && lastResult.failedCount === 0
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
                }`}
              >
                <div className="font-bold">
                  Batch Report ({(lastResult.provider || 'email').toUpperCase()}):{' '}
                  {lastResult.sentCount} Sent • {lastResult.failedCount} Failed
                </div>
                {uniqueErrors.map((err, i) => (
                  <p key={i} className="text-[11px] leading-relaxed">
                    {err}
                  </p>
                ))}
              </div>
            );
          })()}
        </form>
      </div>
    </div>
  );
};
