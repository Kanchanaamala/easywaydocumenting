// Analytics & Visitor Traffic Tracker for Easy Way Documenting (Supabase-backed)
import { supabase, isSupabaseConfigured } from './supabaseClient';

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

const SESSION_VISITOR_KEY = 'ewd_visitor_session_id';

const getVisitorSessionId = (): string => {
  try {
    let vid = sessionStorage.getItem(SESSION_VISITOR_KEY);
    if (!vid) {
      vid = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(SESSION_VISITOR_KEY, vid);
    }
    return vid;
  } catch {
    return `vis-${Math.random().toString(36).slice(2, 8)}`;
  }
};

export const recordPageView = async (path: string, pageTitle: string) => {
  // Avoid tracking admin panel internal pages as customer visits
  if (path.startsWith('/admin') || !isSupabaseConfigured) return;

  try {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const device: 'Desktop' | 'Mobile' | 'Tablet' =
      width < 640 ? 'Mobile' : width < 1024 ? 'Tablet' : 'Desktop';

    let referrer = 'Direct';
    if (typeof document !== 'undefined' && document.referrer) {
      try {
        const host = new URL(document.referrer).hostname;
        if (host && host !== window.location.hostname) {
          referrer = host;
        }
      } catch {
        referrer = 'Direct';
      }
    }

    const id = `pv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const visitorId = getVisitorSessionId();

    await supabase.from('page_views').insert([
      {
        id,
        path,
        page_title: pageTitle,
        device,
        referrer,
        visitor_id: visitorId,
      },
    ]);
  } catch (err) {
    console.warn('Analytics tracking skipped:', err);
  }
};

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

    if (error || !data) {
      return getEmptyAnalyticsSummary();
    }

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
    const uniqueSet = new Set(events.map((e) => e.visitorId || e.id));
    const uniqueVisitors = uniqueSet.size;

    const todayStr = new Date().toISOString().split('T')[0];
    const viewsToday = events.filter((e) => e.timestamp.startsWith(todayStr)).length;

    const pageLabels: Record<string, string> = {
      '/': 'Home Page',
      '/services': 'Our Services',
      '/submit': 'Project Submission Form',
      '/how-it-works': 'How It Works',
      '/contact': 'Contact Us',
      '/feedback': 'Feedback & Reviews',
      '/about': 'About Us',
    };

    const pageCounts: Record<string, { label: string; count: number }> = {};
    events.forEach((ev) => {
      const label = pageLabels[ev.path] || ev.pageTitle || ev.path;
      if (!pageCounts[ev.path]) {
        pageCounts[ev.path] = { label, count: 0 };
      }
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

    // Real hourly activity for the last 8 hours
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
      const label = `${h % 12 || 12}${h >= 12 ? 'PM' : 'AM'}`;
      hourlyActivity.push({ hour: label, views: count });
    }

    return {
      totalPageViews,
      uniqueVisitors,
      viewsToday,
      popularPages,
      deviceBreakdown,
      hourlyActivity,
      recentVisits: events.slice(0, 10),
    };
  } catch (err) {
    console.warn('Analytics summary load error:', err);
    return getEmptyAnalyticsSummary();
  }
};

export const clearAllPageViews = async (): Promise<{ ok: boolean; error?: string }> => {
  if (!isSupabaseConfigured) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('page_views').delete().neq('id', '');
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
};
