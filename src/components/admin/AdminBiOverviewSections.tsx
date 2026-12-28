import React from 'react';
import type { AnalyticsOverviewSnapshot } from '../../lib/analyticsSelectors';
import type { AnalyticsGoalRecord } from '../../lib/biStorage';
import {
  MetricCard,
  HorizontalBarList,
  DailyTrendLineChart,
  DonutBreakdownCard,
  EmptySectionBanner,
} from './AdminCharts';
import {
  Activity,
  MousePointerClick,
  Globe,
  Clock,
  Layers,
  TrendingUp,
  Target,
} from 'lucide-react';

export const AdminOverviewSection: React.FC<{
  snapshot: AnalyticsOverviewSnapshot;
  goals: AnalyticsGoalRecord[];
  onViewTotalVisitors?: () => void;
  onViewTodayVisitors?: () => void;
}> = ({ snapshot, goals, onViewTotalVisitors, onViewTodayVisitors }) => {
  const { kpis } = snapshot;

  const goalMetricValue = (key: string) => {
    switch (key) {
      case 'monthly_visitors':
        return kpis.monthlyVisitors;
      case 'total_enquiries':
        return kpis.totalEnquiries;
      case 'confirmed_customers':
        return kpis.confirmedCustomers;
      case 'confirmed_revenue':
        return snapshot.pipeline.totalConfirmedRevenue;
      default:
        return 0;
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Grid (18 live metrics connected directly to observed sessions/events/enquiries) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <MetricCard
          label="Total Unique Visitors"
          value={kpis.totalUniqueVisitors}
          accent="navy"
          onClick={onViewTotalVisitors}
          interactiveHint={onViewTotalVisitors ? 'View visitor & email IDs →' : undefined}
        />
        <MetricCard label="Total Sessions" value={kpis.totalSessions} accent="teal" />
        <MetricCard
          label="Today's Visitors"
          value={kpis.todayVisitors}
          accent="amber"
          onClick={onViewTodayVisitors}
          interactiveHint={onViewTodayVisitors ? 'View visitor & email details →' : undefined}
        />
        <MetricCard label="Yesterday's Visitors" value={kpis.yesterdayVisitors} accent="slate" />
        <MetricCard label="Last 7 Days Visitors" value={kpis.last7DaysVisitors} accent="navy" />
        <MetricCard label="Last 30 Days Visitors" value={kpis.last30DaysVisitors} accent="teal" />

        <MetricCard label="Monthly Visitors" value={kpis.monthlyVisitors} accent="navy" />
        <MetricCard label="Returning Visitors" value={kpis.returningVisitors} accent="teal" />
        <MetricCard label="New Visitors" value={kpis.newVisitors} accent="amber" />
        <MetricCard label="Total Page Views" value={kpis.totalPageViews} accent="navy" />
        <MetricCard
          label="Avg Engagement"
          value={`${kpis.avgEngagementSeconds}s`}
          sublabel={`${kpis.engagedSessions} engaged sessions`}
          accent="teal"
        />
        <MetricCard label="Engagement Rate" value={`${kpis.engagementRate}%`} accent="navy" />

        <MetricCard label="Form Submissions" value={kpis.formSubmissions} accent="teal" />
        <MetricCard label="WhatsApp Clicks" value={kpis.whatsappClicks} accent="amber" />
        <MetricCard label="Total Enquiries" value={kpis.totalEnquiries} accent="navy" />
        <MetricCard label="Confirmed Customers" value={kpis.confirmedCustomers} accent="teal" />
        <MetricCard
          label="Conversion Rate"
          value={`${kpis.conversionRate}%`}
          sublabel="Confirmed / Total Enquiries"
          accent="amber"
        />
        <MetricCard
          label="Confirmed Revenue"
          value={`₹${snapshot.pipeline.totalConfirmedRevenue.toLocaleString('en-IN')}`}
          accent="navy"
        />
      </div>

      {/* Daily Trend Chart + Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#20B6A3]" />
                Daily Visitor, Session &amp; Enquiry Trend
              </h3>
              <p className="text-xs text-[#5C6E82]">Actual 14-day timeline ending at selected period</p>
            </div>
          </div>
          <DailyTrendLineChart data={snapshot.behaviour.dailyTrend} />
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C]">
            Visitor → Customer Funnel
          </h3>
          <HorizontalBarList
            barColor="#17283C"
            items={[
              { label: '1. Unique Visitors', value: kpis.totalUniqueVisitors },
              { label: '2. Engaged Sessions', value: kpis.engagedSessions },
              { label: '3. Form Starts', value: snapshot.behaviour.formStarts },
              { label: '4. Enquiries Saved', value: kpis.totalEnquiries },
              { label: '5. Confirmed Customers', value: kpis.confirmedCustomers },
            ]}
          />
        </div>
      </div>

      {/* Goals Tracker (when goals exist) */}
      {goals.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
            <Target className="w-4 h-4 text-[#F2A65A]" />
            Business Goals Progress
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {goals.map((g) => {
              const current = goalMetricValue(g.metricKey);
              const pct = g.targetValue > 0 ? Math.min(100, Math.round((current / g.targetValue) * 100)) : 0;
              return (
                <div key={g.id} className="bg-[#F7F5F0]/70 rounded-2xl p-4 border border-gray-200/70 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#17283C]">
                    <span>{g.title}</span>
                    <span className="text-[#20B6A3]">{pct}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-[#20B6A3]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#5C6E82]">
                    <span>Actual: {current.toLocaleString('en-IN')}</span>
                    <span>Target: {g.targetValue.toLocaleString('en-IN')} ({g.periodLabel})</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminLiveVisitorsSection: React.FC<{ snapshot: AnalyticsOverviewSnapshot }> = ({
  snapshot,
}) => {
  const { live } = snapshot;

  return (
    <div className="space-y-6">
      <div className="bg-[#17283C] text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-bold font-['Poppins',sans-serif] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Estimated Live Visitors</span>
            </h2>
            <p className="text-xs text-gray-300 mt-0.5">
              Heartbeat-based estimates (sessions expire automatically after 5 minutes of inactivity). Individual identities and IPs are never exposed.
            </p>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider bg-white/10 text-[#F2A65A] px-3 py-1.5 rounded-full">
            Live Estimate
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
            <span className="text-[11px] text-gray-300 uppercase">Estimated Active (Last 5 min)</span>
            <span className="text-3xl font-extrabold text-[#20B6A3] block mt-1">
              ~{live.activeLast5MinCount}
            </span>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
            <span className="text-[11px] text-gray-300 uppercase">Estimated Active (Last 2 min)</span>
            <span className="text-3xl font-extrabold text-white block mt-1">
              ~{live.activeLast2MinCount}
            </span>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
            <span className="text-[11px] text-gray-300 uppercase">Top Active Page Now</span>
            <span className="text-lg font-bold text-[#F2A65A] block mt-2 truncate">
              {live.sessions[0]?.currentPage || 'None'}
            </span>
          </div>
        </div>
      </div>

      {live.sessions.length === 0 ? (
        <EmptySectionBanner
          title="No active visitors estimated right now"
          message="Anonymous visitor sessions appear here when visitors open public pages and send 25-second activity heartbeats."
        />
      ) : (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#17283C] font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3.5 px-5">Current Page</th>
                  <th className="py-3.5 px-5">Traffic Source</th>
                  <th className="py-3.5 px-5">Device &amp; Browser</th>
                  <th className="py-3.5 px-5">Engagement</th>
                  <th className="py-3.5 px-5">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {live.sessions.map((s) => (
                  <tr key={s.sessionId} className="hover:bg-[#F7F5F0]/50">
                    <td className="py-3 px-5 font-semibold text-[#17283C]">{s.currentPage}</td>
                    <td className="py-3 px-5">
                      <span className="px-2 py-0.5 rounded-md bg-[#20B6A3]/10 text-[#17283C] font-semibold">
                        {s.lastTouchSource}
                      </span>
                      {s.utmCampaign && (
                        <span className="text-[10px] text-[#5C6E82] ml-1.5">({s.utmCampaign})</span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-[#263445]">
                      {s.deviceType} • {s.browserFamily}
                    </td>
                    <td className="py-3 px-5 text-[#5C6E82]">{s.engagementSeconds}s</td>
                    <td className="py-3 px-5 text-[#5C6E82]">
                      {new Date(s.lastActiveAt).toLocaleTimeString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminTrafficSection: React.FC<{ snapshot: AnalyticsOverviewSnapshot }> = ({
  snapshot,
}) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
        <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#20B6A3]" />
          Traffic by Channel (Sessions)
        </h3>
        <HorizontalBarList
          items={snapshot.trafficSources
            .filter((s) => s.sessions > 0 || s.enquiries > 0)
            .map((s) => ({
              label: s.source,
              value: s.sessions,
              suffix: ' sessions',
            }))}
        />
      </div>

      <DonutBreakdownCard
        title="Visitors Share by Source"
        items={snapshot.trafficSources
          .filter((s) => s.visitors > 0)
          .map((s) => {
            const totalVis = snapshot.kpis.totalUniqueVisitors || 1;
            return {
              label: s.source,
              count: s.visitors,
              pct: Math.round((s.visitors / totalVis) * 100),
            };
          })}
      />
    </div>

    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-gray-100">
        <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C]">
          Source Performance Comparison
        </h3>
        <p className="text-xs text-[#5C6E82]">
          First/last-touch attribution linked to sessions, enquiries, confirmed orders, and revenue
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F5F0] text-[#17283C] font-bold uppercase text-[11px]">
            <tr>
              <th className="py-3.5 px-5">Source</th>
              <th className="py-3.5 px-5">Sessions</th>
              <th className="py-3.5 px-5">Unique Visitors</th>
              <th className="py-3.5 px-5">Enquiries</th>
              <th className="py-3.5 px-5">Confirmed</th>
              <th className="py-3.5 px-5">Visitor→Enquiry %</th>
              <th className="py-3.5 px-5 text-right">Confirmed Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {snapshot.trafficSources.map((row) => (
              <tr key={row.source} className="hover:bg-[#F7F5F0]/50">
                <td className="py-3 px-5 font-bold text-[#17283C]">{row.source}</td>
                <td className="py-3 px-5">{row.sessions}</td>
                <td className="py-3 px-5">{row.visitors}</td>
                <td className="py-3 px-5 font-semibold text-[#20B6A3]">{row.enquiries}</td>
                <td className="py-3 px-5 font-semibold text-emerald-700">{row.confirmedCustomers}</td>
                <td className="py-3 px-5">{row.conversionRate}%</td>
                <td className="py-3 px-5 text-right font-bold text-[#17283C]">
                  ₹{row.revenue.toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

export const AdminClickEventsSection: React.FC<{ snapshot: AnalyticsOverviewSnapshot }> = ({
  snapshot,
}) => {
  const { countsByEvent, topButtons, recentEvents } = snapshot.clickStats;
  const requiredEvents = [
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
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        {requiredEvents.map((ev) => (
          <MetricCard key={ev} label={ev} value={countsByEvent[ev] || 0} accent="navy" />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
            <MousePointerClick className="w-4 h-4 text-[#20B6A3]" />
            Most Clicked Buttons &amp; Links
          </h3>
          <HorizontalBarList
            items={topButtons.map((b) => ({
              label: `${b.buttonId} (${b.eventName})`,
              value: b.count,
            }))}
          />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C]">
            Recent Recorded Events
          </h3>
          {recentEvents.length === 0 ? (
            <p className="text-xs text-[#5C6E82] py-6 text-center">No click or scroll events yet.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 text-xs">
              {recentEvents.slice(0, 30).map((ev) => (
                <div key={ev.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-[#17283C]">{ev.eventName}</span>
                    {ev.buttonId && (
                      <span className="text-[11px] text-[#20B6A3] ml-2">#{ev.buttonId}</span>
                    )}
                    <div className="text-[11px] text-[#5C6E82] truncate">
                      {ev.pageUrl} • {ev.trafficSource} • {ev.deviceCategory}
                    </div>
                  </div>
                  <span className="text-[10px] text-[#5C6E82] shrink-0">
                    {new Date(ev.createdAt).toLocaleTimeString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const AdminServiceAnalyticsSection: React.FC<{ snapshot: AnalyticsOverviewSnapshot }> = ({
  snapshot,
}) => (
  <div className="space-y-6">
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-gray-100">
        <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C] flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#20B6A3]" />
          Four Core Service Categories — Interest, Leads &amp; Revenue
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F5F0] text-[#17283C] font-bold uppercase text-[11px]">
            <tr>
              <th className="py-3.5 px-5">Service Category</th>
              <th className="py-3.5 px-5">Views</th>
              <th className="py-3.5 px-5">Unique Visitors</th>
              <th className="py-3.5 px-5">CTA Clicks</th>
              <th className="py-3.5 px-5">Form Starts</th>
              <th className="py-3.5 px-5">Enquiries</th>
              <th className="py-3.5 px-5">Confirmed</th>
              <th className="py-3.5 px-5">Conv %</th>
              <th className="py-3.5 px-5 text-right">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {snapshot.serviceStats.map((row) => (
              <tr key={row.category} className="hover:bg-[#F7F5F0]/50">
                <td className="py-3.5 px-5 font-bold text-[#17283C]">{row.category}</td>
                <td className="py-3.5 px-5">{row.views}</td>
                <td className="py-3.5 px-5">{row.uniqueVisitors}</td>
                <td className="py-3.5 px-5">{row.ctaClicks}</td>
                <td className="py-3.5 px-5">{row.formStarts}</td>
                <td className="py-3.5 px-5 font-semibold text-[#20B6A3]">{row.enquiries}</td>
                <td className="py-3.5 px-5 font-semibold text-emerald-700">{row.confirmedCustomers}</td>
                <td className="py-3.5 px-5">{row.conversionRate}%</td>
                <td className="py-3.5 px-5 text-right font-bold text-[#17283C]">
                  ₹{row.revenue.toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
        <h3 className="text-sm font-bold font-['Poppins',sans-serif] text-[#17283C]">
          Category Comparison by Enquiries
        </h3>
        <HorizontalBarList
          items={snapshot.serviceStats.map((s) => ({
            label: s.category,
            value: s.enquiries,
            suffix: ' enquiries',
          }))}
        />
      </div>

      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
        <h3 className="text-sm font-bold font-['Poppins',sans-serif] text-[#17283C]">
          Individual Subservices Demand &amp; Revenue
        </h3>
        <HorizontalBarList
          barColor="#17283C"
          items={snapshot.subserviceStats.slice(0, 10).map((s) => ({
            label: `${s.subservice} (${s.clicks} clicks)`,
            value: s.enquiries,
            suffix: s.revenue > 0 ? ` enq • ₹${s.revenue.toLocaleString('en-IN')}` : ' enq',
          }))}
        />
      </div>
    </div>
  </div>
);

export const AdminBehaviourSection: React.FC<{ snapshot: AnalyticsOverviewSnapshot }> = ({
  snapshot,
}) => {
  const { behaviour } = snapshot;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Form Starts" value={behaviour.formStarts} accent="navy" />
        <MetricCard label="Form Submissions" value={behaviour.formSubmits} accent="teal" />
        <MetricCard
          label="Form Abandonment Rate"
          value={`${behaviour.formAbandonmentRate}%`}
          sublabel="Started without submitting"
          accent="amber"
        />
        <MetricCard
          label="Returning Visitor Share"
          value={
            snapshot.kpis.totalUniqueVisitors > 0
              ? `${Math.round((snapshot.kpis.returningVisitors / snapshot.kpis.totalUniqueVisitors) * 100)}%`
              : '0%'
          }
          accent="slate"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#17283C]">Most Visited Pages</h3>
          <HorizontalBarList
            items={behaviour.mostVisitedPages.map((p) => ({
              label: p.page,
              value: p.count,
              pct: p.pct,
            }))}
          />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#17283C]">Top Landing Pages</h3>
          <HorizontalBarList
            barColor="#17283C"
            items={behaviour.landingPages.map((p) => ({
              label: p.page,
              value: p.count,
              pct: p.pct,
            }))}
          />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#17283C]">Exit Pages &amp; Scroll Depth</h3>
          <HorizontalBarList
            barColor="#F2A65A"
            items={behaviour.scrollMilestones.map((m) => ({
              label: `Scrolled ${m.depth}`,
              value: m.count,
              pct: m.pct,
            }))}
          />
          {behaviour.exitPages.length > 0 && (
            <div className="pt-3 border-t border-gray-100 text-xs text-[#5C6E82]">
              Top Exit Page: <strong className="text-[#17283C]">{behaviour.exitPages[0]?.page}</strong> ({behaviour.exitPages[0]?.count} sessions)
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <DonutBreakdownCard title="Device Breakdown" items={behaviour.deviceBreakdown} />
        <DonutBreakdownCard title="Browser Breakdown" items={behaviour.browserBreakdown} />
        <DonutBreakdownCard title="Broad Geographic Distribution" items={behaviour.regionBreakdown} />
      </div>

      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-[#17283C] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#20B6A3]" />
          Peak Visiting Hours (24h Distribution)
        </h3>
        <div className="grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-24 gap-1.5 items-end h-28 pt-2">
          {behaviour.peakHours.map((slot) => {
            const maxHr = Math.max(1, ...behaviour.peakHours.map((h) => h.count));
            const hPct = Math.round((slot.count / maxHr) * 100);
            return (
              <div key={slot.hour} className="flex flex-col items-center gap-1 h-full justify-end">
                <div
                  title={`${slot.hour}: ${slot.count} sessions`}
                  className="w-full bg-[#20B6A3]/80 hover:bg-[#17283C] rounded-t transition-all"
                  style={{ height: `${Math.max(slot.count > 0 ? 12 : 4, hPct)}%` }}
                />
                <span className="text-[9px] text-[#5C6E82] rotate-0 truncate">{slot.hour}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
