// Complete Privacy-First Website Analytics, Session & UTM Attribution Engine (Supabase-backed)
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { getDefaultAnalyticsSettings, type AnalyticsSettingsConfig } from './dynamicConfig';

export type TrafficSourceChannel =
  | 'WhatsApp'
  | 'Instagram'
  | 'Facebook'
  | 'Google'
  | 'Email'
  | 'Direct'
  | 'External Referral'
  | 'Other';

export type AnalyticsEventName =
  | 'page_view'
  | 'whatsapp_click'
  | 'whatsapp_enquiry_click'
  | 'instagram_click'
  | 'facebook_click'
  | 'phone_click'
  | 'email_click'
  | 'service_click'
  | 'service_section_view'
  | 'contact_section_view'
  | 'form_start'
  | 'form_submit'
  | 'form_error'
  | 'quotation_click'
  | 'file_download'
  | 'scroll_25'
  | 'scroll_50'
  | 'scroll_75'
  | 'scroll_90';

export interface AttributionSnapshot {
  visitorId: string;
  sessionId: string;
  isReturning: boolean;
  firstTouchSource: TrafficSourceChannel;
  firstTouchMedium?: string;
  firstTouchCampaign?: string;
  lastTouchSource: TrafficSourceChannel;
  lastTouchMedium?: string;
  lastTouchCampaign?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  referrerHost: string;
  landingPage: string;
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
  browserFamily: string;
  regionBroad: string;
  isTest: boolean;
}

export interface AnalyticsSessionRecord {
  sessionId: string;
  visitorId: string;
  isReturning: boolean;
  firstTouchSource: string;
  firstTouchMedium?: string;
  firstTouchCampaign?: string;
  lastTouchSource: string;
  lastTouchMedium?: string;
  lastTouchCampaign?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  referrerHost: string;
  landingPage: string;
  exitPage: string;
  currentPage: string;
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
  browserFamily: string;
  regionBroad?: string;
  engagementSeconds: number;
  isEngaged: boolean;
  maxScrollDepth: number;
  pageViewsCount: number;
  startedAt: string;
  lastActiveAt: string;
  isTest: boolean;
}

export interface AnalyticsEventRecord {
  id: string;
  dedupKey?: string;
  eventName: AnalyticsEventName | string;
  sessionId: string;
  visitorId: string;
  pageUrl: string;
  serviceCategory?: string;
  subservice?: string;
  buttonId?: string;
  trafficSource: string;
  campaign?: string;
  deviceCategory: string;
  browserCategory: string;
  metadata?: Record<string, unknown>;
  isTest: boolean;
  createdAt: string;
}

export interface AnalyticsErrorLogRecord {
  id: string;
  errorSource: string;
  errorMessage: string;
  pageUrl: string;
  createdAt: string;
}

// Legacy summary compatibility interface
export interface PageViewEvent {
  id: string;
  path: string;
  pageTitle: string;
  timestamp: string;
  device: 'Desktop' | 'Mobile' | 'Tablet';
  referrer: string;
  visitorId?: string;
}

export interface VisitorAnalyticsSummary {
  totalPageViews: number;
  uniqueVisitors: number;
  viewsToday: number;
  popularPages: { path: string; label: string; count: number; pct: number }[];
  deviceBreakdown: { device: string; count: number; pct: number }[];
  hourlyActivity: { hour: string; views: number }[];
  recentVisits: PageViewEvent[];
}

const VISITOR_STORAGE_KEY = 'ewd_anon_visitor_id';
const FIRST_TOUCH_STORAGE_KEY = 'ewd_first_touch_attr';
const LAST_TOUCH_STORAGE_KEY = 'ewd_last_touch_attr';
const CONSENT_STORAGE_KEY = 'ewd_analytics_consent';
const SESSION_ID_KEY = 'ewd_anon_session_id';
const SESSION_LAST_TICK_KEY = 'ewd_session_last_tick';
const SESSION_META_KEY = 'ewd_session_meta';
const TEST_FLAG_KEY = 'ewd_analytics_test_mode';

const SESSION_IDLE_MS = 30 * 60 * 1000;
const HEARTBEAT_INTERVAL_MS = 25 * 1000;

let cachedSettings: AnalyticsSettingsConfig = getDefaultAnalyticsSettings();
let currentPath = '/';
let pageViewsInSession = 0;
let engagementSecondsInSession = 0;
let maxScrollInSession = 0;
let activeTimerId: number | null = null;
let sessionStartFired = false;

export const getAnalyticsConsent = (): 'granted' | 'denied' | 'unset' => {
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'granted' || val === 'denied') return val;
  } catch {
    // Ignore storage read errors
  }
  return 'unset';
};

export const setAnalyticsConsent = (decision: 'granted' | 'denied') => {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, decision);
  } catch {
    // Ignore storage write errors
  }
};

export const setCachedAnalyticsSettings = (settings: AnalyticsSettingsConfig) => {
  cachedSettings = settings;
};

export const isTrackingAllowed = (): boolean => {
  if (!isSupabaseConfigured || !cachedSettings.trackingEnabled) return false;
  const consent = getAnalyticsConsent();
  if (consent === 'denied') return false;
  if (cachedSettings.requireExplicitConsent && consent !== 'granted') return false;
  return true;
};

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

const getDeviceType = (): 'Desktop' | 'Mobile' | 'Tablet' => {
  if (!isBrowser()) return 'Desktop';
  const w = window.innerWidth;
  if (w < 640) return 'Mobile';
  if (w < 1024) return 'Tablet';
  return 'Desktop';
};

const getBrowserFamily = (): string => {
  if (typeof navigator === 'undefined') return 'Other';
  const ua = navigator.userAgent;
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\//i.test(ua) || /Opera/i.test(ua)) return 'Opera';
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Chrome';
  if (/Firefox\//i.test(ua)) return 'Firefox';
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Safari';
  return 'Other';
};

const getBroadRegion = (): string => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'India';
    if (tz.startsWith('Asia/')) return 'Asia-Pacific';
    if (tz.startsWith('America/')) return 'Americas';
    if (tz.startsWith('Europe/')) return 'Europe';
    if (tz.startsWith('Africa/')) return 'Africa';
    if (tz.startsWith('Australia/') || tz.startsWith('Pacific/')) return 'Oceania';
  } catch {
    // Ignore
  }
  return 'Other / Unspecified';
};

export const classifyTrafficSource = (
  utmSource?: string | null,
  utmMedium?: string | null,
  referrerHost?: string | null
): TrafficSourceChannel => {
  const src = (utmSource || '').toLowerCase().trim();
  const med = (utmMedium || '').toLowerCase().trim();
  const ref = (referrerHost || '').toLowerCase().trim();

  const combined = `${src} ${med} ${ref}`;

  if (/whatsapp|wa\.me|wa_status|wa_group/.test(combined)) return 'WhatsApp';
  if (/instagram|ig_bio|ig_story|ig_post|l\.instagram/.test(combined)) return 'Instagram';
  if (/facebook|fb\.com|fbclid|l\.facebook|m\.facebook/.test(combined)) return 'Facebook';
  if (/email|newsletter|brevo|resend|mail/.test(src) || med === 'email') return 'Email';
  if (/google|gclid/.test(combined) || ref.includes('bing.') || ref.includes('duckduckgo.') || ref.includes('yahoo.')) {
    return 'Google';
  }
  if (!ref || ref === 'direct') {
    if (!src) return 'Direct';
    return 'Other';
  }
  return 'External Referral';
};

const detectTestMode = (): boolean => {
  if (!isBrowser()) return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('ewd_test') === '1' || params.get('test_mode') === '1') {
      sessionStorage.setItem(TEST_FLAG_KEY, '1');
      return true;
    }
    if (params.get('ewd_test') === '0') {
      sessionStorage.removeItem(TEST_FLAG_KEY);
      return false;
    }
    return sessionStorage.getItem(TEST_FLAG_KEY) === '1';
  } catch {
    return false;
  }
};

const getOrCreateVisitorId = (): { visitorId: string; isReturning: boolean } => {
  const fallback = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (!isBrowser()) return { visitorId: fallback, isReturning: false };

  try {
    const existing = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return { visitorId: existing, isReturning: true };
    }
    const created = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return { visitorId: created, isReturning: false };
  } catch {
    return { visitorId: fallback, isReturning: false };
  }
};

const getOrCreateSessionId = (): { sessionId: string; isNewSession: boolean } => {
  const fallback = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (!isBrowser()) return { sessionId: fallback, isNewSession: true };

  try {
    const now = Date.now();
    const existing = sessionStorage.getItem(SESSION_ID_KEY);
    const lastTick = Number(sessionStorage.getItem(SESSION_LAST_TICK_KEY) || '0');

    if (existing && existing.length >= 8 && now - lastTick < SESSION_IDLE_MS) {
      sessionStorage.setItem(SESSION_LAST_TICK_KEY, String(now));
      return { sessionId: existing, isNewSession: false };
    }

    const created = `sess-${now.toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem(SESSION_ID_KEY, created);
    sessionStorage.setItem(SESSION_LAST_TICK_KEY, String(now));
    pageViewsInSession = 0;
    engagementSecondsInSession = 0;
    maxScrollInSession = 0;
    sessionStartFired = false;
    return { sessionId: created, isNewSession: true };
  } catch {
    return { sessionId: fallback, isNewSession: true };
  }
};

const getExternalReferrerHost = (): string => {
  if (!isBrowser() || !document.referrer) return 'Direct';
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    const selfHost = window.location.hostname.replace(/^www\./, '');
    if (host && host !== selfHost) return host;
  } catch {
    // Invalid referrer URL
  }
  return 'Direct';
};

export const getCurrentAttribution = (): AttributionSnapshot => {
  const { visitorId, isReturning } = getOrCreateVisitorId();
  const { sessionId } = getOrCreateSessionId();
  const referrerHost = getExternalReferrerHost();
  const landingPath = isBrowser() ? window.location.pathname || '/' : '/';

  let utmSource: string | undefined;
  let utmMedium: string | undefined;
  let utmCampaign: string | undefined;
  let utmContent: string | undefined;
  let utmTerm: string | undefined;

  if (isBrowser()) {
    const params = new URLSearchParams(window.location.search);
    utmSource = params.get('utm_source')?.trim() || undefined;
    utmMedium = params.get('utm_medium')?.trim() || undefined;
    utmCampaign = params.get('utm_campaign')?.trim() || undefined;
    utmContent = params.get('utm_content')?.trim() || undefined;
    utmTerm = params.get('utm_term')?.trim() || undefined;
  }

  const incomingSource = classifyTrafficSource(utmSource, utmMedium, referrerHost);
  const hasExplicitIncomingTouch = Boolean(
    utmSource || utmCampaign || (referrerHost && referrerHost !== 'Direct')
  );

  let firstTouch = {
    source: incomingSource as TrafficSourceChannel,
    medium: utmMedium,
    campaign: utmCampaign,
    landingPage: landingPath,
  };
  let lastTouch = {
    source: incomingSource as TrafficSourceChannel,
    medium: utmMedium,
    campaign: utmCampaign,
  };

  if (isBrowser()) {
    try {
      const savedFirstRaw = localStorage.getItem(FIRST_TOUCH_STORAGE_KEY);
      if (savedFirstRaw) {
        const parsed = JSON.parse(savedFirstRaw);
        if (parsed?.source) firstTouch = parsed;
      } else {
        localStorage.setItem(FIRST_TOUCH_STORAGE_KEY, JSON.stringify(firstTouch));
      }

      const savedLastRaw = localStorage.getItem(LAST_TOUCH_STORAGE_KEY);
      if (hasExplicitIncomingTouch || !savedLastRaw) {
        localStorage.setItem(LAST_TOUCH_STORAGE_KEY, JSON.stringify(lastTouch));
      } else {
        const parsedLast = JSON.parse(savedLastRaw);
        if (parsedLast?.source) lastTouch = parsedLast;
      }

      sessionStorage.setItem(
        SESSION_META_KEY,
        JSON.stringify({
          firstTouch,
          lastTouch,
          utmSource,
          utmMedium,
          utmCampaign,
          utmContent,
          utmTerm,
        })
      );
    } catch {
      // Ignore storage failures
    }
  }

  return {
    visitorId,
    sessionId,
    isReturning,
    firstTouchSource: firstTouch.source,
    firstTouchMedium: firstTouch.medium,
    firstTouchCampaign: firstTouch.campaign,
    lastTouchSource: lastTouch.source,
    lastTouchMedium: lastTouch.medium,
    lastTouchCampaign: lastTouch.campaign,
    utmSource,
    utmMedium,
    utmCampaign,
    utmContent,
    utmTerm,
    referrerHost,
    landingPage: firstTouch.landingPage || landingPath,
    deviceType: getDeviceType(),
    browserFamily: getBrowserFamily(),
    regionBroad: getBroadRegion(),
    isTest: detectTestMode(),
  };
};

const PII_BLOCKED_KEYS = /password|email|phone|mobile|full_?name|message|requirements|token|secret/i;

const sanitizeEventMetadata = (raw?: Record<string, unknown>): Record<string, unknown> => {
  if (!raw) return {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (PII_BLOCKED_KEYS.test(k)) continue;
    if (typeof v === 'string' && v.length > 160) {
      clean[k] = v.slice(0, 160);
    } else if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      clean[k] = v;
    }
  }
  return clean;
};

const logTrackingError = async (source: string, message: string) => {
  if (!isSupabaseConfigured || !message) return;
  try {
    await supabase.from('analytics_error_logs').insert([
      {
        id: `err-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        error_source: source.slice(0, 60),
        error_message: message.slice(0, 300),
        page_url: isBrowser() ? window.location.pathname : '/',
      },
    ]);
  } catch {
    // Silently prevent recursive logging failures
  }
};

let v3SessionTableUnavailable = false;

const syncSessionToSupabase = async (attr: AttributionSnapshot, pagePath: string) => {
  if (!isTrackingAllowed() || v3SessionTableUnavailable) return;

  try {
    const nowIso = new Date().toISOString();
    const { error } = await supabase.rpc('upsert_analytics_session', {
      p_session_id: attr.sessionId,
      p_visitor_id: attr.visitorId,
      p_is_returning: attr.isReturning,
      p_first_touch_source: attr.firstTouchSource,
      p_first_touch_medium: attr.firstTouchMedium || null,
      p_first_touch_campaign: attr.firstTouchCampaign || null,
      p_last_touch_source: attr.lastTouchSource,
      p_last_touch_medium: attr.lastTouchMedium || null,
      p_last_touch_campaign: attr.lastTouchCampaign || null,
      p_utm_source: attr.utmSource || null,
      p_utm_medium: attr.utmMedium || null,
      p_utm_campaign: attr.utmCampaign || null,
      p_utm_content: attr.utmContent || null,
      p_utm_term: attr.utmTerm || null,
      p_referrer_host: attr.referrerHost,
      p_landing_page: attr.landingPage,
      p_current_page: pagePath,
      p_device_type: attr.deviceType,
      p_browser_family: attr.browserFamily,
      p_region_broad: attr.regionBroad,
      p_engagement_seconds: engagementSecondsInSession,
      p_is_engaged: engagementSecondsInSession >= 10 || pageViewsInSession >= 2 || maxScrollInSession >= 50,
      p_max_scroll_depth: maxScrollInSession,
      p_page_views_count: Math.max(1, pageViewsInSession),
      p_is_test: attr.isTest,
    });

    if (error) {
      // Fallback upsert so heartbeats keep `last_active_at` live even if RPC is missing
      const fallback = await supabase.from('analytics_sessions').upsert(
        [
          {
            session_id: attr.sessionId,
            visitor_id: attr.visitorId,
            is_returning: attr.isReturning,
            first_touch_source: attr.firstTouchSource,
            last_touch_source: attr.lastTouchSource,
            utm_source: attr.utmSource || null,
            utm_medium: attr.utmMedium || null,
            utm_campaign: attr.utmCampaign || null,
            referrer_host: attr.referrerHost,
            landing_page: attr.landingPage,
            exit_page: pagePath,
            current_page: pagePath,
            device_type: attr.deviceType,
            browser_family: attr.browserFamily,
            region_broad: attr.regionBroad,
            engagement_seconds: engagementSecondsInSession,
            is_engaged:
              engagementSecondsInSession >= 10 || pageViewsInSession >= 2 || maxScrollInSession >= 50,
            max_scroll_depth: maxScrollInSession,
            page_views_count: Math.max(1, pageViewsInSession),
            last_active_at: nowIso,
            is_test: attr.isTest,
          },
        ],
        { onConflict: 'session_id' }
      );
      if (
        fallback.error &&
        (fallback.error.code === '42P01' || fallback.error.code === 'PGRST205')
      ) {
        v3SessionTableUnavailable = true;
      } else if (fallback.error && !sessionStartFired) {
        sessionStartFired = true;
        void logTrackingError('session_sync', fallback.error.message || 'Session upsert failed');
      }
    }
  } catch (err: any) {
    if (!sessionStartFired) {
      sessionStartFired = true;
      void logTrackingError('session_sync', err?.message || 'Session sync failed');
    }
  }
};

export interface TrackEventOptions {
  serviceCategory?: string;
  subservice?: string;
  buttonId?: string;
  pageUrl?: string;
  dedupKey?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Records an interaction or milestone event cleanly in Supabase `analytics_events`.
 */
export const trackEvent = async (
  eventName: AnalyticsEventName,
  options: TrackEventOptions = {}
): Promise<void> => {
  const path = options.pageUrl || (isBrowser() ? window.location.pathname : '/');
  if (path.startsWith('/admin') || !isTrackingAllowed()) return;

  try {
    const attr = getCurrentAttribution();
    const id = `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const cleanMeta = sanitizeEventMetadata(options.metadata);

    const { error } = await supabase.rpc('record_analytics_event', {
      p_id: id,
      p_dedup_key: options.dedupKey || null,
      p_event_name: eventName,
      p_session_id: attr.sessionId,
      p_visitor_id: attr.visitorId,
      p_page_url: path,
      p_service_category: options.serviceCategory || null,
      p_subservice: options.subservice || null,
      p_button_id: options.buttonId || null,
      p_traffic_source: attr.lastTouchSource,
      p_campaign: attr.lastTouchCampaign || attr.utmCampaign || null,
      p_device_category: attr.deviceType,
      p_browser_category: attr.browserFamily,
      p_metadata: cleanMeta,
      p_is_test: attr.isTest,
    });

    if (error) {
      // Fallback plain insert when RPC is not created yet
      await supabase.from('analytics_events').insert([
        {
          id,
          dedup_key: options.dedupKey || null,
          event_name: eventName,
          session_id: attr.sessionId,
          visitor_id: attr.visitorId,
          page_url: path,
          service_category: options.serviceCategory || null,
          subservice: options.subservice || null,
          button_id: options.buttonId || null,
          traffic_source: attr.lastTouchSource,
          campaign: attr.lastTouchCampaign || attr.utmCampaign || null,
          device_category: attr.deviceType,
          browser_category: attr.browserFamily,
          metadata: cleanMeta,
          is_test: attr.isTest,
        },
      ]);
    }
  } catch (err: any) {
    void logTrackingError(`track_${eventName}`, err?.message || 'Event insert failed');
  }
};

export const ensureHeartbeatLoop = () => {
  if (!isBrowser() || activeTimerId !== null) return;

  activeTimerId = window.setInterval(() => {
    if (document.visibilityState === 'visible' && !currentPath.startsWith('/admin') && isTrackingAllowed()) {
      engagementSecondsInSession += Math.round(HEARTBEAT_INTERVAL_MS / 1000);
      const attr = getCurrentAttribution();
      void syncSessionToSupabase(attr, currentPath);
    }
  }, HEARTBEAT_INTERVAL_MS);

  const flushSession = () => {
    if (!currentPath.startsWith('/admin') && isTrackingAllowed()) {
      const attr = getCurrentAttribution();
      void syncSessionToSupabase(attr, currentPath);
    }
  };

  window.addEventListener('pagehide', flushSession);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushSession();
    }
  });
};

export const trackScrollMilestonesForPage = (path: string) => {
  if (!isBrowser() || path.startsWith('/admin') || !isTrackingAllowed()) return () => {};
  const attr = getCurrentAttribution();
  const fired = new Set<number>();

  const onScroll = () => {
    const doc = document.documentElement;
    const totalScrollable = doc.scrollHeight - window.innerHeight;
    if (totalScrollable <= 0) return;

    const pct = Math.min(100, Math.round((window.scrollY / totalScrollable) * 100));
    if (pct > maxScrollInSession) maxScrollInSession = pct;

    const thresholds: [number, AnalyticsEventName][] = [
      [25, 'scroll_25'],
      [50, 'scroll_50'],
      [75, 'scroll_75'],
      [90, 'scroll_90'],
    ];

    for (const [threshold, eventName] of thresholds) {
      if (pct >= threshold && !fired.has(threshold)) {
        fired.add(threshold);
        void trackEvent(eventName, {
          pageUrl: path,
          dedupKey: `${eventName}:${attr.sessionId}:${path}`,
          metadata: { depth: threshold },
        });
      }
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  return () => window.removeEventListener('scroll', onScroll);
};

export const recordPageView = async (path: string, pageTitle: string) => {
  currentPath = path || '/';
  if (path.startsWith('/admin') || !isTrackingAllowed()) return;

  try {
    const attr = getCurrentAttribution();
    pageViewsInSession += 1;

    await syncSessionToSupabase(attr, path);
    ensureHeartbeatLoop();

    // Maintain legacy page_views compatibility alongside v3 analytics_events
    const id = `pv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    await Promise.allSettled([
      trackEvent('page_view', {
        pageUrl: path,
        metadata: { title: pageTitle },
      }),
      supabase.from('page_views').insert([
        {
          id,
          path,
          page_title: pageTitle,
          device: attr.deviceType,
          referrer: attr.lastTouchSource !== 'Direct' ? attr.lastTouchSource : attr.referrerHost,
          visitor_id: attr.visitorId,
        },
      ]),
    ]);
  } catch (err: any) {
    void logTrackingError('page_view', err?.message || 'Page view skipped');
  }
};

// =============================================================================
// ADMIN DATA FETCHERS (Authenticated Admin Sessions Only via Supabase RLS)
// =============================================================================

export const getEmptyAnalyticsSummary = (): VisitorAnalyticsSummary => ({
  totalPageViews: 0,
  uniqueVisitors: 0,
  viewsToday: 0,
  popularPages: [],
  deviceBreakdown: [
    { device: 'Desktop', count: 0, pct: 0 },
    { device: 'Mobile', count: 0, pct: 0 },
    { device: 'Tablet', count: 0, pct: 0 },
  ],
  hourlyActivity: [],
  recentVisits: [],
});

export const getVisitorAnalyticsSummary = async (): Promise<VisitorAnalyticsSummary> => {
  if (!isSupabaseConfigured) return getEmptyAnalyticsSummary();
  try {
    const { data, error } = await supabase
      .from('page_views')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1000);

    if (error || !data) return getEmptyAnalyticsSummary();
    const events: PageViewEvent[] = data.map((row: any) => ({
      id: row.id,
      path: row.path || '/',
      pageTitle: row.page_title || 'Page',
      timestamp: row.created_at || new Date().toISOString(),
      device: (row.device as PageViewEvent['device']) || 'Desktop',
      referrer: row.referrer || 'Direct',
      visitorId: row.visitor_id,
    }));
    const totalPageViews = events.length;
    const uniqueVisitors = new Set(events.map((e) => e.visitorId || e.id)).size;
    const todayStr = new Date().toISOString().split('T')[0];
    const viewsToday = events.filter((e) => e.timestamp.startsWith(todayStr)).length;
    const pageCounts: Record<string, { label: string; count: number }> = {};
    events.forEach((ev) => {
      if (!pageCounts[ev.path]) pageCounts[ev.path] = { label: ev.pageTitle || ev.path, count: 0 };
      pageCounts[ev.path].count += 1;
    });
    const popularPages = Object.entries(pageCounts)
      .map(([path, info]) => ({
        path,
        label: info.label,
        count: info.count,
        pct: totalPageViews > 0 ? Math.round((info.count / totalPageViews) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    const deviceCounts: Record<string, number> = { Desktop: 0, Mobile: 0, Tablet: 0 };
    events.forEach((ev) => {
      deviceCounts[ev.device] = (deviceCounts[ev.device] || 0) + 1;
    });
    const deviceBreakdown = Object.entries(deviceCounts).map(([device, count]) => ({
      device,
      count,
      pct: totalPageViews > 0 ? Math.round((count / totalPageViews) * 100) : 0,
    }));
    const now = new Date();
    const hourlyActivity: { hour: string; views: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const slotStart = new Date(now.getTime() - i * 3600 * 1000);
      slotStart.setMinutes(0, 0, 0);
      const slotEnd = new Date(slotStart.getTime() + 3600 * 1000);
      const count = events.filter((ev) => {
        const t = new Date(ev.timestamp).getTime();
        return t >= slotStart.getTime() && t < slotEnd.getTime();
      }).length;
      const h = slotStart.getHours();
      hourlyActivity.push({ hour: `${h % 12 || 12}${h >= 12 ? 'PM' : 'AM'}`, views: count });
    }
    return {
      totalPageViews,
      uniqueVisitors,
      viewsToday,
      popularPages,
      deviceBreakdown,
      hourlyActivity,
      recentVisits: events.slice(0, 20),
    };
  } catch {
    return getEmptyAnalyticsSummary();
  }
};

export const mapRawAnalyticsSessions = (data: any[]): AnalyticsSessionRecord[] =>
  data.map((row: any) => ({
    sessionId: row.session_id,
    visitorId: row.visitor_id,
    isReturning: Boolean(row.is_returning),
    firstTouchSource: row.first_touch_source || 'Direct',
    firstTouchMedium: row.first_touch_medium || undefined,
    firstTouchCampaign: row.first_touch_campaign || undefined,
    lastTouchSource: row.last_touch_source || 'Direct',
    lastTouchMedium: row.last_touch_medium || undefined,
    lastTouchCampaign: row.last_touch_campaign || undefined,
    utmSource: row.utm_source || undefined,
    utmMedium: row.utm_medium || undefined,
    utmCampaign: row.utm_campaign || undefined,
    utmContent: row.utm_content || undefined,
    utmTerm: row.utm_term || undefined,
    referrerHost: row.referrer_host || 'Direct',
    landingPage: row.landing_page || '/',
    exitPage: row.exit_page || '/',
    currentPage: row.current_page || '/',
    deviceType: row.device_type || 'Desktop',
    browserFamily: row.browser_family || 'Other',
    regionBroad: row.region_broad || 'Other',
    engagementSeconds: Number(row.engagement_seconds) || 0,
    isEngaged: Boolean(row.is_engaged),
    maxScrollDepth: Number(row.max_scroll_depth) || 0,
    pageViewsCount: Number(row.page_views_count) || 1,
    startedAt: row.started_at || new Date().toISOString(),
    lastActiveAt: row.last_active_at || row.started_at || new Date().toISOString(),
    isTest: Boolean(row.is_test),
  }));

export const fetchAnalyticsSessions = async (limit = 5000): Promise<AnalyticsSessionRecord[]> => {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('analytics_sessions')
    .select('*')
    .order('last_active_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return mapRawAnalyticsSessions(data);
};

export const mapRawAnalyticsEvents = (data: any[]): AnalyticsEventRecord[] =>
  data.map((row: any) => ({
    id: row.id,
    dedupKey: row.dedup_key || undefined,
    eventName: row.event_name,
    sessionId: row.session_id,
    visitorId: row.visitor_id,
    pageUrl: row.page_url || '/',
    serviceCategory: row.service_category || undefined,
    subservice: row.subservice || undefined,
    buttonId: row.button_id || undefined,
    trafficSource: row.traffic_source || 'Direct',
    campaign: row.campaign || undefined,
    deviceCategory: row.device_category || 'Desktop',
    browserCategory: row.browser_category || 'Other',
    metadata: row.metadata || {},
    isTest: Boolean(row.is_test),
    createdAt: row.created_at || new Date().toISOString(),
  }));

export const fetchAnalyticsEvents = async (limit = 10000): Promise<AnalyticsEventRecord[]> => {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('analytics_events')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return mapRawAnalyticsEvents(data);
};

/**
 * Synthesizes real AnalyticsSessionRecord & `page_view` AnalyticsEventRecord arrays from
 * actual rows in `page_views` so Overview & Live Visitors display real visitors even before
 * `supabase_migration_v3_analytics.sql` is executed or when session RPCs haven't fired yet.
 */
export const synthesizeFromPageViews = (
  pageViewRows: any[]
): { sessions: AnalyticsSessionRecord[]; events: AnalyticsEventRecord[] } => {
  if (!pageViewRows || pageViewRows.length === 0) {
    return { sessions: [], events: [] };
  }

  const ordered = [...pageViewRows].sort(
    (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
  );

  const normalizePvSource = (ref?: string | null): TrafficSourceChannel => {
    if (!ref) return 'Direct';
    const lower = ref.toLowerCase();
    if (lower.includes('whatsapp') || lower.includes('wa.me')) return 'WhatsApp';
    if (lower.includes('instagram')) return 'Instagram';
    if (lower.includes('facebook') || lower.includes('fb')) return 'Facebook';
    if (lower.includes('google')) return 'Google';
    if (lower.includes('email') || lower.includes('mail')) return 'Email';
    if (lower === 'direct') return 'Direct';
    return 'External Referral';
  };

  const visitorBuckets = new Map<string, any[]>();
  ordered.forEach((row) => {
    const key = row.visitor_id || row.id;
    const list = visitorBuckets.get(key) || [];
    list.push(row);
    visitorBuckets.set(key, list);
  });

  const sessions: AnalyticsSessionRecord[] = [];
  const events: AnalyticsEventRecord[] = [];

  visitorBuckets.forEach((rows, visitorKey) => {
    let chunk: any[] = [];
    let sessionIdx = 0;

    const flushChunk = (grp: any[], isRet: boolean) => {
      if (grp.length === 0) return;
      const first = grp[0];
      const last = grp[grp.length - 1];
      const firstMs = new Date(first.created_at || Date.now()).getTime();
      const lastMs = new Date(last.created_at || Date.now()).getTime();
      const sid = `pv-sess-${visitorKey}-${firstMs}`;
      const firstSrc = normalizePvSource(first.referrer);
      const lastSrc = normalizePvSource(last.referrer);
      const device = (last.device as 'Desktop' | 'Mobile' | 'Tablet') || 'Desktop';
      const engSec = Math.max(15, Math.min(3600, Math.round((lastMs - firstMs) / 1000)));

      sessions.push({
        sessionId: sid,
        visitorId: visitorKey,
        isReturning: isRet,
        firstTouchSource: firstSrc,
        lastTouchSource: lastSrc,
        referrerHost: first.referrer || 'Direct',
        landingPage: first.path || '/',
        exitPage: last.path || '/',
        currentPage: last.path || '/',
        deviceType: device,
        browserFamily: 'Web Browser',
        regionBroad: 'India',
        engagementSeconds: engSec,
        isEngaged: grp.length >= 2 || engSec >= 10,
        maxScrollDepth: grp.length >= 2 ? 50 : 25,
        pageViewsCount: grp.length,
        startedAt: first.created_at || new Date().toISOString(),
        lastActiveAt: last.created_at || first.created_at || new Date().toISOString(),
        isTest: false,
      });

      grp.forEach((pv) => {
        events.push({
          id: `pv-ev-${pv.id}`,
          eventName: 'page_view',
          sessionId: sid,
          visitorId: visitorKey,
          pageUrl: pv.path || '/',
          trafficSource: normalizePvSource(pv.referrer),
          deviceCategory: (pv.device as string) || 'Desktop',
          browserCategory: 'Web Browser',
          metadata: { title: pv.page_title || pv.path || 'Page', source: 'page_views' },
          isTest: false,
          createdAt: pv.created_at || new Date().toISOString(),
        });
      });
    };

    rows.forEach((r) => {
      if (chunk.length === 0) {
        chunk.push(r);
        return;
      }
      const prevMs = new Date(chunk[chunk.length - 1].created_at || 0).getTime();
      const curMs = new Date(r.created_at || 0).getTime();
      if (curMs - prevMs > SESSION_IDLE_MS) {
        flushChunk(chunk, sessionIdx > 0);
        sessionIdx += 1;
        chunk = [r];
      } else {
        chunk.push(r);
      }
    });
    flushChunk(chunk, sessionIdx > 0);
  });

  sessions.sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime());
  events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return { sessions, events };
};

export interface AnalyticsBundleResult {
  sessions: AnalyticsSessionRecord[];
  events: AnalyticsEventRecord[];
  v3SchemaReady: boolean;
  usingPageViewsFallback: boolean;
}

export const fetchAnalyticsDataWithFallback = async (
  limit = 5000
): Promise<AnalyticsBundleResult> => {
  if (!isSupabaseConfigured) {
    return { sessions: [], events: [], v3SchemaReady: false, usingPageViewsFallback: false };
  }

  const [sessRes, evRes, pvRes] = await Promise.all([
    supabase
      .from('analytics_sessions')
      .select('*')
      .order('last_active_at', { ascending: false })
      .limit(limit),
    supabase
      .from('analytics_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit * 2),
    supabase
      .from('page_views')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit),
  ]);

  const v3SchemaReady = !sessRes.error && !evRes.error;
  const v3Sessions = !sessRes.error && sessRes.data ? mapRawAnalyticsSessions(sessRes.data) : [];
  const v3Events = !evRes.error && evRes.data ? mapRawAnalyticsEvents(evRes.data) : [];
  const pvRows = !pvRes.error && pvRes.data ? pvRes.data : [];

  if (pvRows.length === 0) {
    return {
      sessions: v3Sessions,
      events: v3Events,
      v3SchemaReady,
      usingPageViewsFallback: false,
    };
  }

  const synth = synthesizeFromPageViews(pvRows);
  // Include synthesized sessions for any visitor/time-window not already covered by v3 analytics_sessions
  const missingSessions = synth.sessions.filter((syn) => {
    const synStart = new Date(syn.startedAt).getTime();
    const synEnd = new Date(syn.lastActiveAt).getTime();
    return !v3Sessions.some((real) => {
      if (real.visitorId !== syn.visitorId) return false;
      const realStart = new Date(real.startedAt).getTime();
      const realEnd = new Date(real.lastActiveAt).getTime();
      return Math.abs(realStart - synStart) <= SESSION_IDLE_MS || (synEnd >= realStart - 60000 && synStart <= realEnd + 60000);
    });
  });

  const missingSessionIds = new Set(missingSessions.map((s) => s.sessionId));
  const missingEvents =
    v3Events.length === 0
      ? synth.events
      : synth.events.filter((ev) => missingSessionIds.has(ev.sessionId));

  const mergedSessions = [...v3Sessions, ...missingSessions].sort(
    (a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime()
  );
  const mergedEvents = [...v3Events, ...missingEvents].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return {
    sessions: mergedSessions,
    events: mergedEvents,
    v3SchemaReady,
    usingPageViewsFallback: missingSessions.length > 0 || !v3SchemaReady,
  };
};

export const fetchAnalyticsErrorLogs = async (limit = 100): Promise<AnalyticsErrorLogRecord[]> => {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('analytics_error_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data.map((row: any) => ({
    id: row.id,
    errorSource: row.error_source || 'tracker',
    errorMessage: row.error_message || '',
    pageUrl: row.page_url || '/',
    createdAt: row.created_at || new Date().toISOString(),
  }));
};

export const clearAllPageViews = async (): Promise<{ ok: boolean; error?: string }> => {
  if (!isSupabaseConfigured) return { ok: false, error: 'Database not configured.' };
  const { error } = await supabase.from('page_views').delete().neq('id', '');
  if (error) return { ok: false, error: error.message };
  return { ok: true };
};

export const clearAnalyticsByRetentionDays = async (
  retentionDays: number,
  includeTestOnly = false
): Promise<{ success: boolean; error?: string }> => {
  if (!isSupabaseConfigured) return { success: false, error: 'Database not configured.' };
  try {
    if (includeTestOnly) {
      await Promise.all([
        supabase.from('analytics_events').delete().eq('is_test', true),
        supabase.from('analytics_sessions').delete().eq('is_test', true),
        supabase.from('project_enquiries').delete().eq('is_test', true),
      ]);
      return { success: true };
    }

    const cutoffIso =
      retentionDays <= 0
        ? new Date().toISOString()
        : new Date(Date.now() - retentionDays * 86400000).toISOString();

    const tables = ['analytics_events', 'analytics_error_logs', 'page_views'] as const;
    for (const tbl of tables) {
      const res = await supabase.from(tbl).delete().lt('created_at', cutoffIso);
      if (res.error) return { success: false, error: res.error.message };
    }
    const sessRes = await supabase.from('analytics_sessions').delete().lt('started_at', cutoffIso);
    if (sessRes.error) return { success: false, error: sessRes.error.message };

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to purge analytics data.' };
  }
};
