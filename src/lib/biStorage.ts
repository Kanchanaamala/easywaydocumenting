import { supabase, isSupabaseConfigured } from './supabaseClient';
import type { AnalyticsOverviewSnapshot } from './analyticsSelectors';

export interface CampaignRecord {
  id: string;
  campaignName: string;
  source: string;
  medium: string;
  description?: string;
  targetPath: string;
  trackedUrl: string;
  createdAt: string;
}

export interface AnalyticsGoalRecord {
  id: string;
  title: string;
  metricKey: string;
  targetValue: number;
  periodLabel: string;
  createdAt: string;
}

export type RecommendationPriority = 'High' | 'Medium' | 'Low';
export type RecommendationStatus = 'Pending' | 'In Progress' | 'Completed' | 'Dismissed';

export interface GrowthRecommendationRecord {
  id: string;
  ruleKey: string;
  observation: string;
  supportingMetric: string;
  possibleReason: string;
  recommendedAction: string;
  priority: RecommendationPriority;
  status: RecommendationStatus;
  generatedAt: string;
  updatedAt: string;
}

export const CAMPAIGN_PRESETS: { label: string; source: string; medium: string }[] = [
  { label: 'WhatsApp Status', source: 'whatsapp_status', medium: 'whatsapp' },
  { label: 'WhatsApp Groups', source: 'whatsapp_group', medium: 'whatsapp' },
  { label: 'WhatsApp Direct Marketing', source: 'whatsapp_direct', medium: 'whatsapp' },
  { label: 'Instagram Bio', source: 'instagram_bio', medium: 'social' },
  { label: 'Instagram Stories', source: 'instagram_story', medium: 'social' },
  { label: 'Instagram Posts', source: 'instagram_post', medium: 'social' },
  { label: 'Facebook Campaign', source: 'facebook', medium: 'social' },
  { label: 'Email Campaign', source: 'email', medium: 'email' },
  { label: 'Google Campaign', source: 'google', medium: 'cpc' },
  { label: 'College & Faculty Outreach', source: 'college_outreach', medium: 'referral' },
];

export const buildTrackedCampaignUrl = (
  baseOrigin: string,
  targetPath: string,
  source: string,
  medium: string,
  campaignName: string,
  content?: string
): string => {
  const cleanBase = baseOrigin.replace(/\/$/, '');
  const cleanPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  const slugCampaign = campaignName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const params = new URLSearchParams({
    utm_source: source.trim(),
    utm_medium: medium.trim(),
    utm_campaign: slugCampaign || 'campaign',
  });
  if (content?.trim()) {
    params.set('utm_content', content.trim());
  }
  return `${cleanBase}${cleanPath}?${params.toString()}`;
};

export const fetchAnalyticsCampaigns = async (): Promise<CampaignRecord[]> => {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('analytics_campaigns')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data.map((row: any) => ({
    id: row.id,
    campaignName: row.campaign_name,
    source: row.source,
    medium: row.medium,
    description: row.description || undefined,
    targetPath: row.target_path || '/',
    trackedUrl: row.tracked_url,
    createdAt: row.created_at || new Date().toISOString(),
  }));
};

export const createAnalyticsCampaign = async (input: {
  campaignName: string;
  source: string;
  medium: string;
  description?: string;
  targetPath: string;
  trackedUrl: string;
}): Promise<{ ok: boolean; record?: CampaignRecord; error?: string }> => {
  if (!isSupabaseConfigured) return { ok: false, error: 'Database not configured.' };

  const id = `cmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const { error } = await supabase.from('analytics_campaigns').insert([
    {
      id,
      campaign_name: input.campaignName.trim(),
      source: input.source.trim(),
      medium: input.medium.trim(),
      description: input.description?.trim() || null,
      target_path: input.targetPath.trim() || '/',
      tracked_url: input.trackedUrl,
      created_at: now,
    },
  ]);

  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    record: {
      id,
      ...input,
      createdAt: now,
    },
  };
};

export const deleteAnalyticsCampaign = async (id: string): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;
  const { error } = await supabase.from('analytics_campaigns').delete().eq('id', id);
  return !error;
};

export const fetchGrowthRecommendations = async (): Promise<GrowthRecommendationRecord[]> => {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('growth_recommendations')
    .select('*')
    .order('generated_at', { ascending: false });

  if (error || !data) return [];
  return data.map((row: any) => ({
    id: row.id,
    ruleKey: row.rule_key,
    observation: row.observation,
    supportingMetric: row.supporting_metric,
    possibleReason: row.possible_reason,
    recommendedAction: row.recommended_action,
    priority: (row.priority as RecommendationPriority) || 'Medium',
    status: (row.status as RecommendationStatus) || 'Pending',
    generatedAt: row.generated_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  }));
};

export const updateGrowthRecommendationStatus = async (
  id: string,
  status: RecommendationStatus
): Promise<{ ok: boolean; error?: string }> => {
  if (!isSupabaseConfigured) return { ok: false, error: 'Database not configured.' };
  const { error } = await supabase
    .from('growth_recommendations')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
};

/**
 * Generates rule-driven recommendations strictly from real observed analytics data.
 * Never produces fabricated numbers when insufficient volume exists.
 */
export const evaluateAndSyncGrowthRecommendations = async (
  snapshot: AnalyticsOverviewSnapshot
): Promise<{ insights: GrowthRecommendationRecord[]; insufficientData: boolean }> => {
  const existing = await fetchGrowthRecommendations();
  const statusByRule = new Map<string, GrowthRecommendationRecord>();
  existing.forEach((rec) => statusByRule.set(rec.ruleKey, rec));

  const minSessionsThreshold = 5;
  if (snapshot.kpis.totalSessions < minSessionsThreshold && snapshot.kpis.totalEnquiries < 2) {
    return { insights: existing, insufficientData: existing.length === 0 };
  }

  const candidates: Array<{
    ruleKey: string;
    observation: string;
    supportingMetric: string;
    possibleReason: string;
    recommendedAction: string;
    priority: RecommendationPriority;
  }> = [];

  const ig = snapshot.trafficSources.find((s) => s.source === 'Instagram');
  if (ig && ig.visitors >= 5 && (ig.enquiries === 0 || ig.conversionRate < 5)) {
    candidates.push({
      ruleKey: 'ig_traffic_low_conversion',
      observation: 'Instagram visitors are arriving on the site, but few convert into enquiries.',
      supportingMetric: `${ig.visitors} Instagram visitors → ${ig.enquiries} enquiries (${ig.conversionRate}% conversion)`,
      possibleReason:
        'Instagram users often browse quickly on mobile and need clearer first-screen service clarity and a faster call-to-action.',
      recommendedAction:
        'Point Instagram bio/story campaign links directly to /submit or the relevant category on /services with clear turnaround expectations.',
      priority: 'High',
    });
  }

  if (snapshot.kpis.whatsappClicks >= 5 && snapshot.kpis.confirmedCustomers === 0) {
    candidates.push({
      ruleKey: 'whatsapp_clicks_low_confirmed',
      observation: 'Visitors click WhatsApp buttons frequently, but confirmed orders remain low.',
      supportingMetric: `${snapshot.kpis.whatsappClicks} WhatsApp clicks vs ${snapshot.kpis.confirmedCustomers} confirmed customers`,
      possibleReason:
        'Visitors may ask initial questions on WhatsApp without timely follow-up quotes or stage tracking in the CRM.',
      recommendedAction:
        'Standardize a fast 15-minute quotation reply template and log WhatsApp leads manually into the pipeline for follow-up tracking.',
      priority: 'High',
    });
  }

  const topService = snapshot.serviceStats[0];
  if (topService && (topService.views >= 3 || topService.enquiries >= 2)) {
    candidates.push({
      ruleKey: `top_service_${topService.category.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      observation: `"${topService.category}" shows the strongest visitor demand among your four service pillars.`,
      supportingMetric: `${topService.views} category/service views, ${topService.ctaClicks} CTA clicks, ${topService.enquiries} enquiries`,
      possibleReason:
        'Current audience intent leans heavily toward this discipline compared to other categories.',
      recommendedAction: `Feature "${topService.category}" case notes in WhatsApp statuses, college outreach campaigns, and hero highlights to capture more high-intent leads.`,
      priority: 'Medium',
    });
  }

  const mobileStat = snapshot.behaviour.deviceBreakdown.find((d) => d.label === 'Mobile');
  if (mobileStat && mobileStat.pct >= 60 && snapshot.kpis.totalSessions >= 5) {
    candidates.push({
      ruleKey: 'high_mobile_share',
      observation: 'Over 60% of website sessions originate from mobile devices.',
      supportingMetric: `${mobileStat.pct}% Mobile (${mobileStat.count} of ${snapshot.kpis.totalSessions} sessions)`,
      possibleReason:
        'Most students, faculty, and WhatsApp/Instagram referrals open links directly on smartphones.',
      recommendedAction:
        'Prioritize concise above-the-fold mobile buttons, quick subservice tapping, and WhatsApp one-tap outreach.',
      priority: 'Medium',
    });
  }

  if (snapshot.behaviour.formStarts >= 3 && snapshot.behaviour.formAbandonmentRate >= 45) {
    candidates.push({
      ruleKey: 'high_form_abandonment',
      observation: 'A large share of visitors start the enquiry form but exit before submitting.',
      supportingMetric: `${snapshot.behaviour.formStarts} form starts vs ${snapshot.behaviour.formSubmits} submissions (${snapshot.behaviour.formAbandonmentRate}% abandonment)`,
      possibleReason:
        'Visitors may hesitate at phone/email validation or abandon if unclear what happens after submission.',
      recommendedAction:
        'Add clear response-time reassurance near the Submit Enquiry button and offer direct WhatsApp fallback for users in a hurry.',
      priority: 'High',
    });
  }

  if (snapshot.kpis.totalSessions >= 8 && snapshot.kpis.engagementRate < 40) {
    candidates.push({
      ruleKey: 'low_session_engagement',
      observation: 'Overall visitor engagement rate is below 40%.',
      supportingMetric: `${snapshot.kpis.engagementRate}% engaged sessions (${snapshot.kpis.avgEngagementSeconds}s average engagement)`,
      possibleReason:
        'Landing pages may not immediately answer visitor needs within the first 10 seconds.',
      recommendedAction:
        'Tighten above-the-fold headlines, highlight sample turnaround times, and link hero CTAs directly to concrete services.',
      priority: 'Medium',
    });
  }

  if (snapshot.kpis.totalEnquiries >= 4 && snapshot.kpis.conversionRate < 20) {
    candidates.push({
      ruleKey: 'high_enquiries_low_confirmed',
      observation: 'Enquiries are arriving cleanly, but confirmed customer conversion rate is under 20%.',
      supportingMetric: `${snapshot.kpis.confirmedCustomers} confirmed out of ${snapshot.kpis.totalEnquiries} enquiries (${snapshot.kpis.conversionRate}%)`,
      possibleReason:
        'Leads in "Quotation sent" or "Follow-up required" stages may stall without a scheduled second reminder.',
      recommendedAction:
        'Set explicit Follow-Up Dates on every quotation sent and review negotiation leads weekly.',
      priority: 'High',
    });
  }

  const mergedInsights: GrowthRecommendationRecord[] = [];
  const nowIso = new Date().toISOString();

  for (const cand of candidates) {
    const existingRec = statusByRule.get(cand.ruleKey);
    const rec: GrowthRecommendationRecord = existingRec
      ? {
          ...existingRec,
          observation: cand.observation,
          supportingMetric: cand.supportingMetric,
          possibleReason: cand.possibleReason,
          recommendedAction: cand.recommendedAction,
          priority: cand.priority,
          updatedAt: nowIso,
        }
      : {
          id: `rec-${cand.ruleKey}`,
          ruleKey: cand.ruleKey,
          observation: cand.observation,
          supportingMetric: cand.supportingMetric,
          possibleReason: cand.possibleReason,
          recommendedAction: cand.recommendedAction,
          priority: cand.priority,
          status: 'Pending',
          generatedAt: nowIso,
          updatedAt: nowIso,
        };
    mergedInsights.push(rec);

    if (isSupabaseConfigured) {
      await supabase.from('growth_recommendations').upsert(
        {
          id: rec.id,
          rule_key: rec.ruleKey,
          observation: rec.observation,
          supporting_metric: rec.supportingMetric,
          possible_reason: rec.possibleReason,
          recommended_action: rec.recommendedAction,
          priority: rec.priority,
          status: rec.status,
          generated_at: rec.generatedAt,
          updated_at: rec.updatedAt,
        },
        { onConflict: 'rule_key' }
      );
    }
  }

  // Keep any persisted manual/completed recommendations that aren't in current active triggers
  for (const oldRec of existing) {
    if (!mergedInsights.some((m) => m.ruleKey === oldRec.ruleKey)) {
      mergedInsights.push(oldRec);
    }
  }

  return {
    insights: mergedInsights,
    insufficientData: mergedInsights.length === 0,
  };
};

export const fetchAnalyticsGoals = async (): Promise<AnalyticsGoalRecord[]> => {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('analytics_goals')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map((row: any) => ({
    id: row.id,
    title: row.title,
    metricKey: row.metric_key,
    targetValue: Number(row.target_value) || 0,
    periodLabel: row.period_label || 'Monthly',
    createdAt: row.created_at || new Date().toISOString(),
  }));
};

export const saveAnalyticsGoal = async (goal: {
  title: string;
  metricKey: string;
  targetValue: number;
  periodLabel: string;
}): Promise<{ ok: boolean; record?: AnalyticsGoalRecord; error?: string }> => {
  if (!isSupabaseConfigured) return { ok: false, error: 'Database not configured.' };
  const id = `goal-${Date.now().toString(36)}`;
  const now = new Date().toISOString();
  const { error } = await supabase.from('analytics_goals').insert([
    {
      id,
      title: goal.title.trim(),
      metric_key: goal.metricKey,
      target_value: goal.targetValue,
      period_label: goal.periodLabel,
      created_at: now,
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return { ok: true, record: { id, ...goal, createdAt: now } };
};
