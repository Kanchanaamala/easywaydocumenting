import React, { useState } from 'react';
import type { AnalyticsOverviewSnapshot } from '../../lib/analyticsSelectors';
import {
  CAMPAIGN_PRESETS,
  buildTrackedCampaignUrl,
  type CampaignRecord,
  type GrowthRecommendationRecord,
  type RecommendationStatus,
  type AnalyticsGoalRecord,
} from '../../lib/biStorage';
import type { AnalyticsSettingsConfig } from '../../lib/dynamicConfig';
import type { AnalyticsErrorLogRecord } from '../../lib/analytics';
import { MetricCard, HorizontalBarList, EmptySectionBanner } from './AdminCharts';
import {
  Link2,
  Copy,
  Check,
  Trash2,
  Lightbulb,
  RefreshCw,
  IndianRupee,
  Download,
  ShieldCheck,
  AlertTriangle,
  Plus,
  Target,
  FlaskConical,
} from 'lucide-react';

export const AdminCampaignManagerSection: React.FC<{
  snapshot: AnalyticsOverviewSnapshot;
  campaigns: CampaignRecord[];
  onCreateCampaign: (input: {
    campaignName: string;
    source: string;
    medium: string;
    description?: string;
    targetPath: string;
    trackedUrl: string;
  }) => Promise<void>;
  onDeleteCampaign: (id: string) => Promise<void>;
}> = ({ snapshot, campaigns, onCreateCampaign, onDeleteCampaign }) => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [campaignName, setCampaignName] = useState('');
  const [source, setSource] = useState(CAMPAIGN_PRESETS[0].source);
  const [medium, setMedium] = useState(CAMPAIGN_PRESETS[0].medium);
  const [targetPath, setTargetPath] = useState('/submit');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://easywaydocumenting.easywaydocs.workers.dev';
  const previewUrl = buildTrackedCampaignUrl(origin, targetPath, source, medium, campaignName || 'promo_campaign');

  const handlePresetSelect = (idx: number) => {
    setPresetIdx(idx);
    const chosen = CAMPAIGN_PRESETS[idx];
    if (chosen) {
      setSource(chosen.source);
      setMedium(chosen.medium);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignName.trim()) return;
    setSaving(true);
    await onCreateCampaign({
      campaignName: campaignName.trim(),
      source,
      medium,
      description: description.trim() || undefined,
      targetPath,
      trackedUrl: previewUrl,
    });
    setSaving(false);
    setCampaignName('');
    setDescription('');
  };

  const copyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Campaign Link Generator */}
      <form
        onSubmit={handleGenerate}
        className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5"
      >
        <div>
          <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#20B6A3]" />
            UTM Campaign Link Generator
          </h3>
          <p className="text-xs text-[#5C6E82] mt-0.5">
            Create trackable links for WhatsApp Status, Groups, Instagram Bio/Stories, Email, Google, and College Outreach.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CAMPAIGN_PRESETS.map((p, idx) => (
            <button
              key={p.label}
              type="button"
              onClick={() => handlePresetSelect(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                presetIdx === idx
                  ? 'bg-[#17283C] text-white'
                  : 'bg-[#F7F5F0] text-[#5C6E82] hover:bg-gray-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#17283C] mb-1">Campaign Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Jan_IEEE_Offer"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/50"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#17283C] mb-1">utm_source *</label>
            <input
              type="text"
              required
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/50"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#17283C] mb-1">utm_medium *</label>
            <input
              type="text"
              required
              value={medium}
              onChange={(e) => setMedium(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/50"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#17283C] mb-1">Destination Page</label>
            <select
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/50"
            >
              <option value="/">Home Page (/)</option>
              <option value="/services">Services Catalog (/services)</option>
              <option value="/submit">Enquiry Form (/submit)</option>
              <option value="/contact">Contact Page (/contact)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end text-xs">
          <div className="md:col-span-2">
            <label className="block font-semibold text-[#17283C] mb-1">Description (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Final year department WhatsApp broadcast link"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/50"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-[#20B6A3] hover:bg-[#199e8d] text-white font-bold px-5 py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Generate & Save Tracking URL'}</span>
          </button>
        </div>

        <div className="bg-[#F7F5F0] rounded-xl p-3 flex items-center justify-between gap-3 text-xs border border-gray-200/80">
          <span className="font-mono text-[#17283C] truncate">{previewUrl}</span>
          <button
            type="button"
            onClick={() => copyUrl('preview', previewUrl)}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-100 font-semibold inline-flex items-center gap-1"
          >
            {copiedId === 'preview' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedId === 'preview' ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </form>

      {/* Saved Campaigns + Live Comparison */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h3 className="text-base font-bold text-[#17283C]">Saved Campaign Links &amp; Performance</h3>
        </div>
        {campaigns.length === 0 && snapshot.campaignComparison.length === 0 ? (
          <div className="p-8">
            <EmptySectionBanner
              title="No saved UTM campaigns yet"
              message="Generate a tracking link above to share across WhatsApp, Instagram, or Google and compare enquiries & confirmed customers here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#17283C] font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Campaign / Slug</th>
                  <th className="py-3 px-4">Source / Medium</th>
                  <th className="py-3 px-4">Clicks</th>
                  <th className="py-3 px-4">Unique Visitors</th>
                  <th className="py-3 px-4">Enquiries</th>
                  <th className="py-3 px-4">Confirmed</th>
                  <th className="py-3 px-4">Revenue</th>
                  <th className="py-3 px-4 text-right">Link / Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaigns.map((c) => {
                  const slug = c.campaignName
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '_')
                    .replace(/^_|_$/g, '');
                  const stats = snapshot.campaignComparison.find(
                    (row) => row.campaign.toLowerCase() === slug || row.campaign.toLowerCase() === c.campaignName.toLowerCase()
                  );
                  return (
                    <tr key={c.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4 font-bold text-[#17283C]">
                        {c.campaignName}
                        {c.description && <span className="block text-[10px] font-normal text-[#5C6E82]">{c.description}</span>}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-[#20B6A3]/10 text-[#17283C] font-semibold">
                          {c.source} / {c.medium}
                        </span>
                      </td>
                      <td className="py-3 px-4">{stats?.clicks || 0}</td>
                      <td className="py-3 px-4">{stats?.visitors || 0}</td>
                      <td className="py-3 px-4 font-semibold text-[#20B6A3]">{stats?.enquiries || 0}</td>
                      <td className="py-3 px-4 font-semibold text-emerald-700">{stats?.confirmedCustomers || 0}</td>
                      <td className="py-3 px-4 font-bold">₹{(stats?.revenue || 0).toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyUrl(c.id, c.trackedUrl)}
                            className="px-2.5 py-1 rounded-lg bg-[#17283C] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            {copiedId === c.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedId === c.id ? 'Copied' : 'Copy URL'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteCampaign(c.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            title="Delete campaign"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export const AdminGrowthInsightsSection: React.FC<{
  insights: GrowthRecommendationRecord[];
  insufficientData: boolean;
  onRefreshInsights: () => Promise<void>;
  onUpdateStatus: (id: string, status: RecommendationStatus) => Promise<void>;
}> = ({ insights, insufficientData, onRefreshInsights, onUpdateStatus }) => {
  const [refreshing, setRefreshing] = useState(false);

  const runAnalysis = async () => {
    setRefreshing(true);
    await onRefreshInsights();
    setRefreshing(false);
  };

  const priorityBadge = (p: string) => {
    if (p === 'High') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (p === 'Medium') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-[#F2A65A]" />
            Automated Business Growth Insights
          </h3>
          <p className="text-xs text-[#5C6E82] mt-0.5">
            Generated strictly from real website traffic, click behaviour, and conversion ratios — never synthetic placeholders.
          </p>
        </div>
        <button
          type="button"
          onClick={runAnalysis}
          disabled={refreshing}
          className="bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold px-4 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Analyzing Real Data...' : 'Analyze Latest Data'}</span>
        </button>
      </div>

      {insufficientData && insights.length === 0 ? (
        <EmptySectionBanner
          title="Insufficient real analytics volume for automated recommendations"
          message="Keep collecting genuine visitor sessions, clicks, and enquiries (at least 5 sessions or 2 enquiries in the selected window). Recommendations will appear automatically once meaningful patterns exist."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {insights.map((rec) => (
            <div
              key={rec.id}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${priorityBadge(rec.priority)}`}>
                    {rec.priority} Priority
                  </span>
                  <span className="text-[11px] text-[#5C6E82]">
                    Generated {new Date(rec.generatedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-[#17283C]">{rec.observation}</h4>
                <div className="text-xs bg-[#F7F5F0] px-3 py-2 rounded-xl font-semibold text-[#263445]">
                  Supporting Metric: {rec.supportingMetric}
                </div>
                <p className="text-xs text-[#5C6E82]">
                  <strong className="text-[#17283C]">Possible Reason:</strong> {rec.possibleReason}
                </p>
                <p className="text-xs text-[#263445]">
                  <strong className="text-[#20B6A3]">Recommended Action:</strong> {rec.recommendedAction}
                </p>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#5C6E82]">Recommendation Status:</span>
                <select
                  value={rec.status}
                  onChange={(e) => void onUpdateStatus(rec.id, e.target.value as RecommendationStatus)}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white font-semibold text-[#17283C]"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Dismissed">Dismissed</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AdminRevenueSection: React.FC<{ snapshot: AnalyticsOverviewSnapshot }> = ({
  snapshot,
}) => {
  const { pipeline } = snapshot;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <MetricCard
          label="Confirmed Revenue"
          value={`₹${pipeline.totalConfirmedRevenue.toLocaleString('en-IN')}`}
          sublabel="Only verified confirmed values"
          accent="navy"
        />
        <MetricCard label="Confirmed Orders" value={pipeline.confirmedOrdersCount} accent="teal" />
        <MetricCard
          label="Average Order Value"
          value={`₹${pipeline.averageOrderValue.toLocaleString('en-IN')}`}
          accent="amber"
        />
        <MetricCard label="Pending Quotations" value={pipeline.pendingQuotationsCount} accent="slate" />
        <MetricCard label="Completed Projects" value={pipeline.completedProjectsCount} accent="teal" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#17283C] flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#20B6A3]" />
            Revenue by Month
          </h3>
          <HorizontalBarList
            items={pipeline.revenueByMonth.map((m) => ({
              label: `${m.month} (${m.orders} orders)`,
              value: m.revenue,
              suffix: ' ₹',
            }))}
            emptyText="Enter confirmed order values in Enquiries & Leads to track monthly revenue."
          />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#17283C]">Revenue by Service Category</h3>
          <HorizontalBarList
            barColor="#17283C"
            items={pipeline.revenueByService.map((s) => ({
              label: `${s.service} (${s.orders})`,
              value: s.revenue,
              suffix: ' ₹',
            }))}
            emptyText="No confirmed order revenue entered per service yet."
          />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#17283C]">Revenue by Campaign / Source</h3>
          <HorizontalBarList
            barColor="#F2A65A"
            items={pipeline.revenueBySource.map((s) => ({
              label: `${s.source} (${s.orders})`,
              value: s.revenue,
              suffix: ' ₹',
            }))}
            emptyText="No source-attributed revenue entered yet."
          />
        </div>
      </div>
    </div>
  );
};

export const AdminExportReportsSection: React.FC<{
  snapshot: AnalyticsOverviewSnapshot;
  onExportEnquiriesCsv: () => void;
}> = ({ snapshot, onExportEnquiriesCsv }) => {
  const downloadCsvRows = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col justify-between space-y-4">
        <div>
          <h4 className="text-sm font-bold text-[#17283C]">1. Complete Leads &amp; Enquiries Ledger</h4>
          <p className="text-xs text-[#5C6E82] mt-1">
            Includes lead stage, confirmed order ₹, follow-up date, UTM source/campaign, and selected services.
          </p>
        </div>
        <button
          type="button"
          onClick={onExportEnquiriesCsv}
          className="bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold px-4 py-2.5 rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Leads CSV</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col justify-between space-y-4">
        <div>
          <h4 className="text-sm font-bold text-[#17283C]">2. Traffic Source &amp; ROI Report</h4>
          <p className="text-xs text-[#5C6E82] mt-1">
            Channel-wise sessions, unique visitors, enquiries, confirmed customers, conversion %, and revenue.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsvRows(
              `ewd_traffic_report_${todayStr}.csv`,
              ['Source', 'Sessions', 'Unique Visitors', 'Enquiries', 'Confirmed Customers', 'Conversion %', 'Revenue INR'],
              snapshot.trafficSources.map((r) => [
                r.source,
                r.sessions,
                r.visitors,
                r.enquiries,
                r.confirmedCustomers,
                r.conversionRate,
                r.revenue,
              ])
            )
          }
          className="bg-[#20B6A3] hover:bg-[#199e8d] text-white text-xs font-bold px-4 py-2.5 rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Traffic CSV</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col justify-between space-y-4">
        <div>
          <h4 className="text-sm font-bold text-[#17283C]">3. Service-Wise Performance Report</h4>
          <p className="text-xs text-[#5C6E82] mt-1">
            Breakdown across the 4 official categories: views, CTA clicks, form starts, enquiries, and revenue.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsvRows(
              `ewd_service_performance_${todayStr}.csv`,
              ['Category', 'Views', 'Visitors', 'CTA Clicks', 'Form Starts', 'Enquiries', 'Confirmed', 'Conversion %', 'Revenue INR'],
              snapshot.serviceStats.map((s) => [
                s.category,
                s.views,
                s.uniqueVisitors,
                s.ctaClicks,
                s.formStarts,
                s.enquiries,
                s.confirmedCustomers,
                s.conversionRate,
                s.revenue,
              ])
            )
          }
          className="bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold px-4 py-2.5 rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Services CSV</span>
        </button>
      </div>
    </div>
  );
};

export const AdminAnalyticsSettingsSection: React.FC<{
  settings: AnalyticsSettingsConfig;
  errorLogs: AnalyticsErrorLogRecord[];
  goals: AnalyticsGoalRecord[];
  onSaveSettings: (next: AnalyticsSettingsConfig) => Promise<void>;
  onCreateGoal: (g: { title: string; metricKey: string; targetValue: number; periodLabel: string }) => Promise<void>;
  onPurgeData: (mode: 'retention' | 'test_only' | 'all') => Promise<void>;
  onSendTestEventSuite: () => Promise<void>;
}> = ({
  settings,
  errorLogs,
  onSaveSettings,
  onCreateGoal,
  onPurgeData,
  onSendTestEventSuite,
}) => {
  const [localSettings, setLocalSettings] = useState<AnalyticsSettingsConfig>(settings);
  const [saving, setSaving] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalMetric, setGoalMetric] = useState('monthly_visitors');
  const [goalTarget, setGoalTarget] = useState('500');

  const handleSave = async () => {
    setSaving(true);
    await onSaveSettings(localSettings);
    setSaving(false);
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    await onCreateGoal({
      title: goalTitle.trim(),
      metricKey: goalMetric,
      targetValue: Number(goalTarget) || 100,
      periodLabel: 'Monthly',
    });
    setGoalTitle('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Privacy & Tracking Controls */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5">
          <h3 className="text-base font-bold text-[#17283C] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#20B6A3]" />
            Privacy &amp; Analytics Tracking Controls
          </h3>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#F7F5F0]/70 cursor-pointer">
              <div>
                <span className="font-bold text-[#17283C] block">Enable Website Analytics Tracking</span>
                <span className="text-[11px] text-[#5C6E82]">Record anonymous sessions, scroll depth, and clicks cleanly.</span>
              </div>
              <input
                type="checkbox"
                checked={localSettings.trackingEnabled}
                onChange={(e) => setLocalSettings({ ...localSettings, trackingEnabled: e.target.checked })}
                className="w-4 h-4 text-[#20B6A3]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[#F7F5F0]/70 cursor-pointer">
              <div>
                <span className="font-bold text-[#17283C] block">Require Explicit Cookie / Consent Banner</span>
                <span className="text-[11px] text-[#5C6E82]">Pause tracking until the visitor clicks Allow Anonymous Analytics.</span>
              </div>
              <input
                type="checkbox"
                checked={localSettings.requireExplicitConsent}
                onChange={(e) => setLocalSettings({ ...localSettings, requireExplicitConsent: e.target.checked })}
                className="w-4 h-4 text-[#20B6A3]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[#F7F5F0]/70 cursor-pointer">
              <div>
                <span className="font-bold text-[#17283C] block">Exclude Test Traffic by Default</span>
                <span className="text-[11px] text-[#5C6E82]">Automatically hide ?ewd_test=1 QA events from production KPIs.</span>
              </div>
              <input
                type="checkbox"
                checked={localSettings.excludeTestTrafficByDefault}
                onChange={(e) =>
                  setLocalSettings({ ...localSettings, excludeTestTrafficByDefault: e.target.checked })
                }
                className="w-4 h-4 text-[#20B6A3]"
              />
            </label>

            <div className="p-3 rounded-xl bg-[#F7F5F0]/70 flex items-center justify-between">
              <span className="font-bold text-[#17283C]">Data Retention Period</span>
              <select
                value={localSettings.retentionDays}
                onChange={(e) => setLocalSettings({ ...localSettings, retentionDays: Number(e.target.value) })}
                className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold"
              >
                <option value={30}>30 Days</option>
                <option value={90}>90 Days</option>
                <option value={180}>180 Days (6 Months)</option>
                <option value={365}>365 Days (1 Year)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-[#20B6A3] hover:bg-[#199e8d] text-white text-xs font-bold py-2.5 rounded-xl cursor-pointer"
          >
            {saving ? 'Saving Preferences...' : 'Save Privacy & Tracking Settings'}
          </button>
        </div>

        {/* Goals + QA Diagnostics */}
        <div className="space-y-6">
          <form onSubmit={handleAddGoal} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#17283C] flex items-center gap-2">
              <Target className="w-4 h-4 text-[#F2A65A]" />
              Add Analytics Goal
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Goal title (e.g. Monthly Leads)"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200"
              />
              <select
                value={goalMetric}
                onChange={(e) => setGoalMetric(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200"
              >
                <option value="monthly_visitors">Monthly Visitors</option>
                <option value="total_enquiries">Total Enquiries</option>
                <option value="confirmed_customers">Confirmed Customers</option>
                <option value="confirmed_revenue">Confirmed Revenue (₹)</option>
              </select>
              <input
                type="number"
                min={1}
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200"
              />
            </div>
            <button
              type="submit"
              className="bg-[#17283C] text-white font-bold px-4 py-2 rounded-xl cursor-pointer"
            >
              Save Goal
            </button>
          </form>

          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-3 text-xs">
            <h3 className="text-sm font-bold text-[#17283C]">Data Hygiene &amp; Verification</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void onSendTestEventSuite()}
                className="px-3.5 py-2 rounded-xl bg-[#20B6A3]/10 text-[#17283C] font-semibold inline-flex items-center gap-1.5 hover:bg-[#20B6A3]/20 cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5 text-[#20B6A3]" />
                <span>Send Tagged Test Session</span>
              </button>
              <button
                type="button"
                onClick={() => void onPurgeData('test_only')}
                className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-semibold cursor-pointer"
              >
                Purge Test Events Only
              </button>
              <button
                type="button"
                onClick={() => void onPurgeData('retention')}
                className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-semibold cursor-pointer"
              >
                Purge Older Than {localSettings.retentionDays}d
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tracking Error Logs */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#17283C] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#F2A65A]" />
          Tracking Error Logs ({errorLogs.length})
        </h3>
        {errorLogs.length === 0 ? (
          <p className="text-xs text-[#5C6E82]">No tracking errors recorded — all beacons healthy.</p>
        ) : (
          <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 text-xs">
            {errorLogs.map((log) => (
              <div key={log.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-rose-700">{log.errorSource}:</span>{' '}
                  <span className="text-[#263445]">{log.errorMessage}</span>
                  <span className="text-[11px] text-[#5C6E82] ml-2">({log.pageUrl})</span>
                </div>
                <span className="text-[10px] text-[#5C6E82] shrink-0">
                  {new Date(log.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
