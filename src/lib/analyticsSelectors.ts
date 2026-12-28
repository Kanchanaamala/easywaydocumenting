import type { AnalyticsEventRecord, AnalyticsSessionRecord } from './analytics';
import {
  normalizePipelineStage,
  PIPELINE_STAGES,
  type PipelineStage,
  type ProjectEnquiry,
} from './storage';
import { SERVICE_CATEGORIES } from '../data/servicesData';

export type DateRangePreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'last_90_days'
  | 'this_month'
  | 'previous_month'
  | 'custom';

export interface CustomDateRange {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export interface TrafficSourceRow {
  source: string;
  sessions: number;
  visitors: number;
  enquiries: number;
  confirmedCustomers: number;
  revenue: number;
  conversionRate: number;
}

export interface ServiceMetricRow {
  category: string;
  views: number;
  uniqueVisitors: number;
  ctaClicks: number;
  whatsappClicks: number;
  formStarts: number;
  enquiries: number;
  confirmedCustomers: number;
  revenue: number;
  conversionRate: number;
}

export interface TodayVisitorDetail {
  visitorId: string;
  sessionsCount: number;
  pageViewsCount: number;
  engagementSeconds: number;
  firstSeenAt: string;
  lastSeenAt: string;
  landingPage: string;
  currentPage: string;
  trafficSource: string;
  utmCampaign?: string;
  deviceType: string;
  browserFamily: string;
  regionBroad: string;
  isReturning: boolean;
  matchedEnquiry?: ProjectEnquiry;
}

export type VisitorDetailRecord = TodayVisitorDetail;

export interface AnalyticsOverviewSnapshot {
  periodStart: Date;
  periodEnd: Date;
  kpis: {
    totalUniqueVisitors: number;
    totalSessions: number;
    todayVisitors: number;
    yesterdayVisitors: number;
    last7DaysVisitors: number;
    last30DaysVisitors: number;
    monthlyVisitors: number;
    returningVisitors: number;
    newVisitors: number;
    totalPageViews: number;
    avgEngagementSeconds: number;
    engagedSessions: number;
    engagementRate: number;
    formSubmissions: number;
    whatsappClicks: number;
    totalEnquiries: number;
    confirmedCustomers: number;
    conversionRate: number;
  };
  todayVisitorsDetails: TodayVisitorDetail[];
  allVisitorsDetails: VisitorDetailRecord[];
  live: {
    activeLast5MinCount: number;
    activeLast2MinCount: number;
    sessions: AnalyticsSessionRecord[];
  };
  trafficSources: TrafficSourceRow[];
  campaignComparison: Array<{
    campaign: string;
    source: string;
    clicks: number;
    visitors: number;
    enquiries: number;
    confirmedCustomers: number;
    revenue: number;
  }>;
  clickStats: {
    countsByEvent: Record<string, number>;
    topButtons: { buttonId: string; eventName: string; count: number }[];
    recentEvents: AnalyticsEventRecord[];
  };
  serviceStats: ServiceMetricRow[];
  subserviceStats: { subservice: string; category: string; clicks: number; enquiries: number; revenue: number }[];
  behaviour: {
    mostVisitedPages: { page: string; count: number; pct: number }[];
    landingPages: { page: string; count: number; pct: number }[];
    exitPages: { page: string; count: number; pct: number }[];
    scrollMilestones: { depth: string; count: number; pct: number }[];
    formStarts: number;
    formSubmits: number;
    formAbandonmentRate: number;
    deviceBreakdown: { label: string; count: number; pct: number }[];
    browserBreakdown: { label: string; count: number; pct: number }[];
    regionBreakdown: { label: string; count: number; pct: number }[];
    peakHours: { hour: string; count: number }[];
    dailyTrend: { date: string; label: string; sessions: number; visitors: number; enquiries: number }[];
  };
  pipeline: {
    stageCounts: Record<PipelineStage, number>;
    pendingEnquiries: number;
    followUpsDue: number;
    lostEnquiries: number;
    totalConfirmedRevenue: number;
    confirmedOrdersCount: number;
    averageOrderValue: number;
    pendingQuotationsCount: number;
    completedProjectsCount: number;
    revenueByMonth: { month: string; revenue: number; orders: number }[];
    revenueByService: { service: string; revenue: number; orders: number }[];
    revenueBySource: { source: string; revenue: number; orders: number }[];
  };
}

const startOfLocalDay = (d: Date): Date => {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
};

const endOfLocalDay = (d: Date): Date => {
  const out = new Date(d);
  out.setHours(23, 59, 59, 999);
  return out;
};

export const resolveDateWindow = (
  preset: DateRangePreset,
  custom?: CustomDateRange
): { start: Date; end: Date } => {
  const now = new Date();
  const todayStart = startOfLocalDay(now);
  const todayEnd = endOfLocalDay(now);

  switch (preset) {
    case 'today':
      return { start: todayStart, end: todayEnd };
    case 'yesterday': {
      const y = new Date(todayStart);
      y.setDate(y.getDate() - 1);
      return { start: y, end: endOfLocalDay(y) };
    }
    case 'last_7_days': {
      const s = new Date(todayStart);
      s.setDate(s.getDate() - 6);
      return { start: s, end: todayEnd };
    }
    case 'last_30_days': {
      const s = new Date(todayStart);
      s.setDate(s.getDate() - 29);
      return { start: s, end: todayEnd };
    }
    case 'last_90_days': {
      const s = new Date(todayStart);
      s.setDate(s.getDate() - 89);
      return { start: s, end: todayEnd };
    }
    case 'this_month': {
      const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return { start: s, end: todayEnd };
    }
    case 'previous_month': {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return { start: s, end: e };
    }
    case 'custom': {
      const s = custom?.from ? startOfLocalDay(new Date(custom.from)) : todayStart;
      const e = custom?.to ? endOfLocalDay(new Date(custom.to)) : todayEnd;
      return { start: s, end: e };
    }
  }
};

export const matchesCanonicalCategory = (
  rawCategory: string | undefined,
  canonicalId: 'academic' | 'webdev' | 'graphic' | 'uiux'
): boolean => {
  const lower = (rawCategory || '').toLowerCase();
  if (!lower) return false;
  switch (canonicalId) {
    case 'academic':
      return lower.includes('academic');
    case 'webdev':
      return lower.includes('full-stack') || lower.includes('web');
    case 'graphic':
      return lower.includes('graphic');
    case 'uiux':
      return lower.includes('ui') || lower.includes('ux');
  }
};

export const isConfirmedCustomerStage = (stage: PipelineStage): boolean =>
  stage === 'Confirmed' || stage === 'Work in progress' || stage === 'Completed';

const countBreakdown = (items: string[]) => {
  const total = items.length;
  const counts: Record<string, number> = {};
  items.forEach((v) => {
    const label = v || 'Unspecified';
    counts[label] = (counts[label] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([label, count]) => ({
      label,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);
};

export interface AnalyticsFilterOptions {
  source?: string;
  device?: string;
  service?: string;
}

const normalizeSourceBucket = (raw?: string | null): string => {
  const lower = (raw || 'Direct').toLowerCase();
  if (lower.includes('whatsapp')) return 'WhatsApp';
  if (lower.includes('instagram')) return 'Instagram';
  if (lower.includes('facebook')) return 'Facebook';
  if (lower.includes('google')) return 'Google';
  if (lower.includes('email') || lower.includes('mail')) return 'Email';
  if (lower.includes('direct') || lower === 'website') return 'Direct';
  return 'External Referral';
};

const serviceNameToCanonicalId = (
  serviceName?: string
): 'academic' | 'webdev' | 'graphic' | 'uiux' | null => {
  const lower = (serviceName || '').toLowerCase();
  if (!lower || lower === 'all') return null;
  if (lower.includes('academic')) return 'academic';
  if (lower.includes('full-stack') || lower.includes('web')) return 'webdev';
  if (lower.includes('graphic')) return 'graphic';
  if (lower.includes('ui') || lower.includes('ux')) return 'uiux';
  return null;
};

export const computeBusinessIntelligenceSnapshot = (
  allSessions: AnalyticsSessionRecord[],
  allEvents: AnalyticsEventRecord[],
  allEnquiries: ProjectEnquiry[],
  preset: DateRangePreset,
  customRange?: CustomDateRange,
  includeTestTraffic = false,
  filters?: AnalyticsFilterOptions
): AnalyticsOverviewSnapshot => {
  const now = new Date();
  const { start, end } = resolveDateWindow(preset, customRange);
  const startMs = start.getTime();
  const endMs = end.getTime();

  const filterTest = <T extends { isTest?: boolean }>(arr: T[]) =>
    includeTestTraffic ? arr : arr.filter((x) => !x.isTest);

  const srcFilter = filters?.source && filters.source !== 'All' ? filters.source : null;
  const devFilter = filters?.device && filters.device !== 'All' ? filters.device : null;
  const svcCanonical = serviceNameToCanonicalId(filters?.service);

  let cleanSessions = filterTest(allSessions);
  let cleanEvents = filterTest(allEvents);
  let cleanEnquiries = filterTest(allEnquiries);

  if (srcFilter) {
    cleanSessions = cleanSessions.filter(
      (s) => normalizeSourceBucket(s.lastTouchSource) === srcFilter
    );
    cleanEvents = cleanEvents.filter(
      (e) => normalizeSourceBucket(e.trafficSource) === srcFilter
    );
    cleanEnquiries = cleanEnquiries.filter(
      (q) =>
        normalizeSourceBucket(q.lastTouchSource || q.firstTouchSource || q.referralSource) ===
        srcFilter
    );
  }

  if (devFilter) {
    cleanSessions = cleanSessions.filter((s) => s.deviceType === devFilter);
    cleanEvents = cleanEvents.filter((e) => e.deviceCategory === devFilter);
  }

  if (svcCanonical) {
    const matchingSessIds = new Set(
      cleanEvents
        .filter((e) => matchesCanonicalCategory(e.serviceCategory, svcCanonical))
        .map((e) => e.sessionId)
    );
    cleanEvents = cleanEvents.filter(
      (e) =>
        e.eventName === 'page_view' ||
        matchesCanonicalCategory(e.serviceCategory, svcCanonical)
    );
    cleanEnquiries = cleanEnquiries.filter((q) =>
      matchesCanonicalCategory(q.selectedCategory, svcCanonical)
    );
    if (matchingSessIds.size > 0) {
      cleanSessions = cleanSessions.filter((s) => matchingSessIds.has(s.sessionId));
    }
  }

  const inWindow = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= startMs && t <= endMs;
  };

  const sessions = cleanSessions.filter((s) => inWindow(s.startedAt));
  const events = cleanEvents.filter((e) => inWindow(e.createdAt));
  const enquiries = cleanEnquiries.filter((q) => inWindow(q.submissionDate));

  // Fixed reference visitor windows
  const todayStartMs = startOfLocalDay(now).getTime();
  const yesterdayStartMs = todayStartMs - 86400000;
  const last7StartMs = todayStartMs - 6 * 86400000;
  const last30StartMs = todayStartMs - 29 * 86400000;
  const monthStartMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const uniqueVisitorsIn = (fromMs: number, toMs = Date.now()) =>
    new Set(
      cleanSessions
        .filter((s) => {
          const t = new Date(s.startedAt).getTime();
          return t >= fromMs && t <= toMs;
        })
        .map((s) => s.visitorId)
    ).size;

  const uniqueVisitorSet = new Set(sessions.map((s) => s.visitorId));
  const returningVisitorSet = new Set(sessions.filter((s) => s.isReturning).map((s) => s.visitorId));
  const totalUniqueVisitors = uniqueVisitorSet.size;
  const returningVisitors = returningVisitorSet.size;
  const newVisitors = Math.max(0, totalUniqueVisitors - returningVisitors);

  const totalSessions = sessions.length;
  const engagedSessions = sessions.filter((s) => s.isEngaged).length;
  const engagementRate = totalSessions > 0 ? Math.round((engagedSessions / totalSessions) * 100) : 0;
  const avgEngagementSeconds =
    totalSessions > 0
      ? Math.round(
          sessions.reduce((acc, s) => acc + (s.engagementSeconds || 0), 0) / totalSessions
        )
      : 0;

  const pageViewEvents = events.filter((e) => e.eventName === 'page_view');
  const totalPageViews =
    pageViewEvents.length > 0
      ? pageViewEvents.length
      : sessions.reduce((acc, s) => acc + (s.pageViewsCount || 1), 0);

  const whatsappClicks = events.filter(
    (e) => e.eventName === 'whatsapp_click' || e.eventName === 'whatsapp_enquiry_click'
  ).length;
  const formSubmissions = events.filter((e) => e.eventName === 'form_submit').length;

  // Live active sessions (within 5 min heartbeat expiry)
  const fiveMinAgoMs = now.getTime() - 5 * 60 * 1000;
  const twoMinAgoMs = now.getTime() - 2 * 60 * 1000;
  const liveSessions = cleanSessions.filter(
    (s) => new Date(s.lastActiveAt).getTime() >= fiveMinAgoMs
  );
  const activeLast2MinCount = liveSessions.filter(
    (s) => new Date(s.lastActiveAt).getTime() >= twoMinAgoMs
  ).length;

  // Pipeline counts
  const stageCounts = PIPELINE_STAGES.reduce((acc, stage) => {
    acc[stage] = 0;
    return acc;
  }, {} as Record<PipelineStage, number>);

  let totalConfirmedRevenue = 0;
  let confirmedOrdersCount = 0;
  let followUpsDue = 0;
  const todayIso = now.toISOString().slice(0, 10);

  enquiries.forEach((enq) => {
    const stage = normalizePipelineStage(enq.status);
    stageCounts[stage] = (stageCounts[stage] || 0) + 1;
    if (stage === 'Follow-up required' || (enq.followUpDate && enq.followUpDate <= todayIso && !isConfirmedCustomerStage(stage) && stage !== 'Lost / Not interested')) {
      followUpsDue += 1;
    }
    if (isConfirmedCustomerStage(stage)) {
      confirmedOrdersCount += 1;
      if (enq.confirmedAmount && enq.confirmedAmount > 0) {
        totalConfirmedRevenue += enq.confirmedAmount;
      }
    }
  });

  const conversionRate =
    enquiries.length > 0 ? Math.round((confirmedOrdersCount / enquiries.length) * 100) : 0;

  // Traffic sources comparison (first/last touch)
  const sourceOrder = [
    'WhatsApp',
    'Instagram',
    'Facebook',
    'Google',
    'Direct',
    'Email',
    'External Referral',
    'Other',
  ];
  const sourceMap = new Map<
    string,
    { sessions: number; visitors: Set<string>; enquiries: number; confirmed: number; revenue: number }
  >();
  sourceOrder.forEach((src) =>
    sourceMap.set(src, { sessions: 0, visitors: new Set(), enquiries: 0, confirmed: 0, revenue: 0 })
  );

  sessions.forEach((s) => {
    const src = sourceMap.has(s.lastTouchSource) ? s.lastTouchSource : 'Other';
    const entry = sourceMap.get(src)!;
    entry.sessions += 1;
    entry.visitors.add(s.visitorId);
  });

  enquiries.forEach((enq) => {
    const rawSrc = enq.lastTouchSource || enq.firstTouchSource || enq.referralSource || 'Direct';
    let normalized = 'Other';
    const lower = rawSrc.toLowerCase();
    if (lower.includes('whatsapp')) normalized = 'WhatsApp';
    else if (lower.includes('instagram')) normalized = 'Instagram';
    else if (lower.includes('facebook')) normalized = 'Facebook';
    else if (lower.includes('google')) normalized = 'Google';
    else if (lower.includes('email')) normalized = 'Email';
    else if (lower.includes('direct') || lower === 'website') normalized = 'Direct';
    else normalized = 'External Referral';

    const entry = sourceMap.get(normalized)!;
    entry.enquiries += 1;
    const stage = normalizePipelineStage(enq.status);
    if (isConfirmedCustomerStage(stage)) {
      entry.confirmed += 1;
      entry.revenue += enq.confirmedAmount || 0;
    }
  });

  const trafficSources: TrafficSourceRow[] = Array.from(sourceMap.entries()).map(([source, d]) => ({
    source,
    sessions: d.sessions,
    visitors: d.visitors.size,
    enquiries: d.enquiries,
    confirmedCustomers: d.confirmed,
    revenue: d.revenue,
    conversionRate: d.visitors.size > 0 ? Math.round((d.enquiries / d.visitors.size) * 100) : 0,
  }));

  // Campaign comparison
  const campMap = new Map<
    string,
    { source: string; clicks: number; visitors: Set<string>; enquiries: number; confirmed: number; revenue: number }
  >();
  sessions.forEach((s) => {
    const c = s.utmCampaign || s.lastTouchCampaign;
    if (!c) return;
    if (!campMap.has(c)) {
      campMap.set(c, {
        source: s.utmSource || s.lastTouchSource,
        clicks: 0,
        visitors: new Set(),
        enquiries: 0,
        confirmed: 0,
        revenue: 0,
      });
    }
    const row = campMap.get(c)!;
    row.clicks += 1;
    row.visitors.add(s.visitorId);
  });
  enquiries.forEach((enq) => {
    const c = enq.utmCampaign;
    if (!c) return;
    if (!campMap.has(c)) {
      campMap.set(c, {
        source: enq.utmSource || enq.lastTouchSource || 'Campaign',
        clicks: 0,
        visitors: new Set(),
        enquiries: 0,
        confirmed: 0,
        revenue: 0,
      });
    }
    const row = campMap.get(c)!;
    row.enquiries += 1;
    if (isConfirmedCustomerStage(normalizePipelineStage(enq.status))) {
      row.confirmed += 1;
      row.revenue += enq.confirmedAmount || 0;
    }
  });

  const campaignComparison = Array.from(campMap.entries()).map(([campaign, d]) => ({
    campaign,
    source: d.source,
    clicks: d.clicks,
    visitors: d.visitors.size,
    enquiries: d.enquiries,
    confirmedCustomers: d.confirmed,
    revenue: d.revenue,
  }));

  // Click Events & Top Buttons
  const countsByEvent: Record<string, number> = {};
  const buttonCounts = new Map<string, { eventName: string; count: number }>();
  events.forEach((ev) => {
    countsByEvent[ev.eventName] = (countsByEvent[ev.eventName] || 0) + 1;
    if (ev.buttonId) {
      const cur = buttonCounts.get(ev.buttonId);
      if (cur) cur.count += 1;
      else buttonCounts.set(ev.buttonId, { eventName: ev.eventName, count: 1 });
    }
  });
  const topButtons = Array.from(buttonCounts.entries())
    .map(([buttonId, v]) => ({ buttonId, eventName: v.eventName, count: v.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  // Service-wise analytics across the 4 official pillars
  const serviceStats: ServiceMetricRow[] = SERVICE_CATEGORIES.map((cat) => {
    const catEvents = events.filter((e) =>
      matchesCanonicalCategory(e.serviceCategory, cat.id)
    );
    const catVisitors = new Set(catEvents.map((e) => e.visitorId)).size;
    const views = catEvents.filter((e) => e.eventName === 'service_click' || e.eventName === 'service_section_view').length;
    const ctaClicks = catEvents.filter((e) => e.eventName === 'service_click' || e.eventName === 'quotation_click').length;
    const waClicks = catEvents.filter((e) => e.eventName === 'whatsapp_click' || e.eventName === 'whatsapp_enquiry_click').length;
    const catFormStarts = catEvents.filter((e) => e.eventName === 'form_start').length;
    const catEnquiries = enquiries.filter((q) =>
      matchesCanonicalCategory(q.selectedCategory, cat.id)
    );
    const confirmed = catEnquiries.filter((q) =>
      isConfirmedCustomerStage(normalizePipelineStage(q.status))
    );
    const revenue = confirmed.reduce((sum, q) => sum + (q.confirmedAmount || 0), 0);
    return {
      category: cat.name,
      views,
      uniqueVisitors: catVisitors,
      ctaClicks,
      whatsappClicks: waClicks,
      formStarts: catFormStarts,
      enquiries: catEnquiries.length,
      confirmedCustomers: confirmed.length,
      revenue,
      conversionRate:
        catEnquiries.length > 0 ? Math.round((confirmed.length / catEnquiries.length) * 100) : 0,
    };
  });

  // Individual subservice breakdown
  const subMap = new Map<string, { category: string; clicks: number; enquiries: number; revenue: number }>();
  events.forEach((e) => {
    if (!e.subservice) return;
    const cur = subMap.get(e.subservice) || {
      category: e.serviceCategory || 'General',
      clicks: 0,
      enquiries: 0,
      revenue: 0,
    };
    cur.clicks += 1;
    subMap.set(e.subservice, cur);
  });
  enquiries.forEach((enq) => {
    const stage = normalizePipelineStage(enq.status);
    const isConf = isConfirmedCustomerStage(stage);
    enq.selectedServices.forEach((sub) => {
      const cur = subMap.get(sub) || {
        category: enq.selectedCategory,
        clicks: 0,
        enquiries: 0,
        revenue: 0,
      };
      cur.enquiries += 1;
      if (isConf) cur.revenue += enq.confirmedAmount || 0;
      subMap.set(sub, cur);
    });
  });
  const subserviceStats = Array.from(subMap.entries())
    .map(([subservice, d]) => ({ subservice, ...d }))
    .sort((a, b) => b.enquiries - a.enquiries || b.clicks - a.clicks)
    .slice(0, 24);

  // Visitor behaviour
  const mostVisitedPagesRaw = countBreakdown(pageViewEvents.map((e) => e.pageUrl));
  const landingPagesRaw = countBreakdown(sessions.map((s) => s.landingPage));
  const exitPagesRaw = countBreakdown(sessions.map((s) => s.exitPage));
  const scrollMilestones = ['scroll_25', 'scroll_50', 'scroll_75', 'scroll_90'].map((depth) => {
    const count = events.filter((e) => e.eventName === depth).length;
    return {
      depth: depth.replace('scroll_', '') + '%',
      count,
      pct: totalSessions > 0 ? Math.min(100, Math.round((count / totalSessions) * 100)) : 0,
    };
  });

  const formStarts = events.filter((e) => e.eventName === 'form_start').length;
  const formSubmits = formSubmissions;
  const formAbandonmentRate =
    formStarts > 0 ? Math.max(0, Math.round(((formStarts - formSubmits) / formStarts) * 100)) : 0;

  // Peak visiting hours (0..23)
  const hourBuckets = Array.from({ length: 24 }, (_, h) => ({
    hour: `${h % 12 || 12}${h >= 12 ? 'PM' : 'AM'}`,
    count: 0,
  }));
  sessions.forEach((s) => {
    const hr = new Date(s.startedAt).getHours();
    if (hourBuckets[hr]) hourBuckets[hr].count += 1;
  });

  // Daily trend across last 14 days within selected period (or up to 14 days)
  const dailyTrend: { date: string; label: string; sessions: number; visitors: number; enquiries: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const daySess = cleanSessions.filter((s) => s.startedAt.slice(0, 10) === iso);
    const dayEnq = cleanEnquiries.filter((q) => q.submissionDate.slice(0, 10) === iso);
    dailyTrend.push({
      date: iso,
      label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      sessions: daySess.length,
      visitors: new Set(daySess.map((s) => s.visitorId)).size,
      enquiries: dayEnq.length,
    });
  }

  // Revenue Reports
  const monthRevMap = new Map<string, { revenue: number; orders: number }>();
  const serviceRevMap = new Map<string, { revenue: number; orders: number }>();
  const sourceRevMap = new Map<string, { revenue: number; orders: number }>();

  enquiries.forEach((enq) => {
    const stage = normalizePipelineStage(enq.status);
    if (!isConfirmedCustomerStage(stage)) return;
    const amt = enq.confirmedAmount || 0;
    const monthKey = new Date(enq.submissionDate).toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });
    const m = monthRevMap.get(monthKey) || { revenue: 0, orders: 0 };
    m.revenue += amt;
    m.orders += 1;
    monthRevMap.set(monthKey, m);

    const sv = serviceRevMap.get(enq.selectedCategory) || { revenue: 0, orders: 0 };
    sv.revenue += amt;
    sv.orders += 1;
    serviceRevMap.set(enq.selectedCategory, sv);

    const src = enq.lastTouchSource || enq.firstTouchSource || enq.referralSource || 'Direct';
    const sr = sourceRevMap.get(src) || { revenue: 0, orders: 0 };
    sr.revenue += amt;
    sr.orders += 1;
    sourceRevMap.set(src, sr);
  });

  const pendingEnquiries =
    (stageCounts['New enquiry'] || 0) +
    (stageCounts['Contacted'] || 0) +
    (stageCounts['Follow-up required'] || 0) +
    (stageCounts['Quotation sent'] || 0) +
    (stageCounts['Negotiation'] || 0);

  const buildVisitorDetailList = (
    sessionList: AnalyticsSessionRecord[]
  ): VisitorDetailRecord[] => {
    const vMap = new Map<string, AnalyticsSessionRecord[]>();
    sessionList.forEach((s) => {
      const arr = vMap.get(s.visitorId) || [];
      arr.push(s);
      vMap.set(s.visitorId, arr);
    });

    return Array.from(vMap.entries())
      .map(([visitorId, sessArr]) => {
        const sorted = [...sessArr].sort(
          (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
        );
        const first = sorted[0];
        const latest = sorted[sorted.length - 1];
        const sessIds = new Set(sorted.map((s) => s.sessionId));

        const matchedEnquiry = cleanEnquiries.find(
          (q) =>
            (q.visitorId && q.visitorId === visitorId) ||
            (q.sessionId && sessIds.has(q.sessionId))
        );

        return {
          visitorId,
          sessionsCount: sorted.length,
          pageViewsCount: sorted.reduce((acc, s) => acc + (s.pageViewsCount || 1), 0),
          engagementSeconds: sorted.reduce((acc, s) => acc + (s.engagementSeconds || 0), 0),
          firstSeenAt: first.startedAt,
          lastSeenAt: latest.lastActiveAt,
          landingPage: first.landingPage || '/',
          currentPage: latest.currentPage || latest.exitPage || '/',
          trafficSource: latest.lastTouchSource || first.firstTouchSource || 'Direct',
          utmCampaign: latest.utmCampaign || first.utmCampaign,
          deviceType: latest.deviceType || 'Desktop',
          browserFamily: latest.browserFamily || 'Other',
          regionBroad: latest.regionBroad || 'Unspecified',
          isReturning: sorted.some((s) => s.isReturning),
          matchedEnquiry,
        };
      })
      .sort((a, b) => {
        if (Boolean(a.matchedEnquiry) !== Boolean(b.matchedEnquiry)) {
          return a.matchedEnquiry ? -1 : 1;
        }
        return new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime();
      });
  };

  // Detailed list for Today's Visitors AND Total Unique Visitors (in selected period)
  const todaySessList = cleanSessions.filter(
    (s) =>
      new Date(s.startedAt).getTime() >= todayStartMs ||
      new Date(s.lastActiveAt).getTime() >= todayStartMs
  );
  const todayVisitorsDetails = buildVisitorDetailList(todaySessList);
  const allVisitorsDetails = buildVisitorDetailList(sessions);

  return {
    periodStart: start,
    periodEnd: end,
    kpis: {
      totalUniqueVisitors,
      totalSessions,
      todayVisitors: uniqueVisitorsIn(todayStartMs),
      yesterdayVisitors: uniqueVisitorsIn(yesterdayStartMs, todayStartMs - 1),
      last7DaysVisitors: uniqueVisitorsIn(last7StartMs),
      last30DaysVisitors: uniqueVisitorsIn(last30StartMs),
      monthlyVisitors: uniqueVisitorsIn(monthStartMs),
      returningVisitors,
      newVisitors,
      totalPageViews,
      avgEngagementSeconds,
      engagedSessions,
      engagementRate,
      formSubmissions,
      whatsappClicks,
      totalEnquiries: enquiries.length,
      confirmedCustomers: confirmedOrdersCount,
      conversionRate,
    },
    todayVisitorsDetails,
    allVisitorsDetails,
    live: {
      activeLast5MinCount: liveSessions.length,
      activeLast2MinCount,
      sessions: liveSessions,
    },
    trafficSources,
    campaignComparison,
    clickStats: {
      countsByEvent,
      topButtons,
      recentEvents: events.slice(0, 60),
    },
    serviceStats,
    subserviceStats,
    behaviour: {
      mostVisitedPages: mostVisitedPagesRaw.map((p) => ({ page: p.label, count: p.count, pct: p.pct })).slice(0, 8),
      landingPages: landingPagesRaw.map((p) => ({ page: p.label, count: p.count, pct: p.pct })).slice(0, 8),
      exitPages: exitPagesRaw.map((p) => ({ page: p.label, count: p.count, pct: p.pct })).slice(0, 8),
      scrollMilestones,
      formStarts,
      formSubmits,
      formAbandonmentRate,
      deviceBreakdown: countBreakdown(sessions.map((s) => s.deviceType)),
      browserBreakdown: countBreakdown(sessions.map((s) => s.browserFamily)),
      regionBreakdown: countBreakdown(sessions.map((s) => s.regionBroad || 'Unspecified')),
      peakHours: hourBuckets,
      dailyTrend,
    },
    pipeline: {
      stageCounts,
      pendingEnquiries,
      followUpsDue,
      lostEnquiries: stageCounts['Lost / Not interested'] || 0,
      totalConfirmedRevenue,
      confirmedOrdersCount,
      averageOrderValue:
        confirmedOrdersCount > 0 ? Math.round(totalConfirmedRevenue / confirmedOrdersCount) : 0,
      pendingQuotationsCount: stageCounts['Quotation sent'] || 0,
      completedProjectsCount: stageCounts['Completed'] || 0,
      revenueByMonth: Array.from(monthRevMap.entries()).map(([month, v]) => ({ month, ...v })),
      revenueByService: Array.from(serviceRevMap.entries()).map(([service, v]) => ({ service, ...v })),
      revenueBySource: Array.from(sourceRevMap.entries()).map(([source, v]) => ({ source, ...v })),
    },
  };
};
