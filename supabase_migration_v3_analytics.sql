-- =============================================================================
-- Easy Way Documenting (EWD) - Complete Analytics, Attribution & BI Migration v3
-- Safe, additive migration preserving all existing tables, rows, files & auth.
-- Run in Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

-- 1. EXTEND EXISTING project_enquiries FOR ATTRIBUTION, PIPELINE & REVENUE
ALTER TABLE public.project_enquiries
  ADD COLUMN IF NOT EXISTS visitor_id TEXT,
  ADD COLUMN IF NOT EXISTS session_id TEXT,
  ADD COLUMN IF NOT EXISTS utm_source TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign TEXT,
  ADD COLUMN IF NOT EXISTS utm_content TEXT,
  ADD COLUMN IF NOT EXISTS utm_term TEXT,
  ADD COLUMN IF NOT EXISTS first_touch_source TEXT,
  ADD COLUMN IF NOT EXISTS last_touch_source TEXT,
  ADD COLUMN IF NOT EXISTS confirmed_amount NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS follow_up_date DATE,
  ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false;

-- Replace status CHECK constraint safely (NOT VALID preserves all legacy rows)
ALTER TABLE public.project_enquiries DROP CONSTRAINT IF EXISTS chk_enquiry_status_valid;
ALTER TABLE public.project_enquiries
  ADD CONSTRAINT chk_enquiry_status_valid
  CHECK (
    status IN (
      'New',
      'New enquiry',
      'Contacted',
      'Follow-up required',
      'Under Review',
      'Quotation Sent',
      'Quotation sent',
      'Negotiation',
      'Confirmed',
      'In Progress',
      'Work in progress',
      'Completed',
      'Cancelled',
      'Lost / Not interested'
    )
  ) NOT VALID;

CREATE INDEX IF NOT EXISTS idx_project_enquiries_utm_source
  ON public.project_enquiries (utm_source);
CREATE INDEX IF NOT EXISTS idx_project_enquiries_utm_campaign
  ON public.project_enquiries (utm_campaign);
CREATE INDEX IF NOT EXISTS idx_project_enquiries_visitor
  ON public.project_enquiries (visitor_id);

-- Update public insert policy to allow 'New' or 'New enquiry'
DROP POLICY IF EXISTS "Allow public insert project_enquiries" ON public.project_enquiries;
CREATE POLICY "Allow public insert project_enquiries"
  ON public.project_enquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(customer_name)) >= 2
    AND position('@' in customer_email) > 1
    AND char_length(trim(project_title)) >= 2
    AND status IN ('New', 'New enquiry')
  );

-- 2. ANALYTICS SESSIONS TABLE (First/Last Touch, Engagement, Heartbeat)
CREATE TABLE IF NOT EXISTS public.analytics_sessions (
  session_id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  is_returning BOOLEAN NOT NULL DEFAULT false,
  first_touch_source TEXT NOT NULL DEFAULT 'Direct',
  first_touch_medium TEXT,
  first_touch_campaign TEXT,
  last_touch_source TEXT NOT NULL DEFAULT 'Direct',
  last_touch_medium TEXT,
  last_touch_campaign TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  referrer_host TEXT NOT NULL DEFAULT 'Direct',
  landing_page TEXT NOT NULL DEFAULT '/',
  exit_page TEXT NOT NULL DEFAULT '/',
  current_page TEXT NOT NULL DEFAULT '/',
  device_type TEXT NOT NULL DEFAULT 'Desktop',
  browser_family TEXT NOT NULL DEFAULT 'Other',
  region_broad TEXT,
  engagement_seconds INTEGER NOT NULL DEFAULT 0 CHECK (engagement_seconds >= 0 AND engagement_seconds <= 86400),
  is_engaged BOOLEAN NOT NULL DEFAULT false,
  max_scroll_depth INTEGER NOT NULL DEFAULT 0 CHECK (max_scroll_depth >= 0 AND max_scroll_depth <= 100),
  page_views_count INTEGER NOT NULL DEFAULT 1 CHECK (page_views_count >= 1),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_test BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started_at
  ON public.analytics_sessions (started_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_last_active
  ON public.analytics_sessions (last_active_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_visitor_id
  ON public.analytics_sessions (visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_last_source
  ON public.analytics_sessions (last_touch_source);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_campaign
  ON public.analytics_sessions (utm_campaign);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_is_test
  ON public.analytics_sessions (is_test);

ALTER TABLE public.analytics_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert analytics_sessions" ON public.analytics_sessions;
CREATE POLICY "Allow public insert analytics_sessions"
  ON public.analytics_sessions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(session_id)) >= 8
    AND char_length(trim(visitor_id)) >= 8
  );

DROP POLICY IF EXISTS "Allow admin manage analytics_sessions" ON public.analytics_sessions;
CREATE POLICY "Allow admin manage analytics_sessions"
  ON public.analytics_sessions
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Hardened RPC allowing anonymous clients to update ONLY their own session heartbeat/metrics
-- without granting anon SELECT or unrestricted UPDATE privileges on analytics_sessions.
CREATE OR REPLACE FUNCTION public.upsert_analytics_session(
  p_session_id TEXT,
  p_visitor_id TEXT,
  p_is_returning BOOLEAN DEFAULT false,
  p_first_touch_source TEXT DEFAULT 'Direct',
  p_first_touch_medium TEXT DEFAULT NULL,
  p_first_touch_campaign TEXT DEFAULT NULL,
  p_last_touch_source TEXT DEFAULT 'Direct',
  p_last_touch_medium TEXT DEFAULT NULL,
  p_last_touch_campaign TEXT DEFAULT NULL,
  p_utm_source TEXT DEFAULT NULL,
  p_utm_medium TEXT DEFAULT NULL,
  p_utm_campaign TEXT DEFAULT NULL,
  p_utm_content TEXT DEFAULT NULL,
  p_utm_term TEXT DEFAULT NULL,
  p_referrer_host TEXT DEFAULT 'Direct',
  p_landing_page TEXT DEFAULT '/',
  p_current_page TEXT DEFAULT '/',
  p_device_type TEXT DEFAULT 'Desktop',
  p_browser_family TEXT DEFAULT 'Other',
  p_region_broad TEXT DEFAULT NULL,
  p_engagement_seconds INTEGER DEFAULT 0,
  p_is_engaged BOOLEAN DEFAULT false,
  p_max_scroll_depth INTEGER DEFAULT 0,
  p_page_views_count INTEGER DEFAULT 1,
  p_is_test BOOLEAN DEFAULT false
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF char_length(trim(coalesce(p_session_id, ''))) < 8 OR char_length(trim(coalesce(p_visitor_id, ''))) < 8 THEN
    RETURN;
  END IF;

  INSERT INTO public.analytics_sessions (
    session_id, visitor_id, is_returning,
    first_touch_source, first_touch_medium, first_touch_campaign,
    last_touch_source, last_touch_medium, last_touch_campaign,
    utm_source, utm_medium, utm_campaign, utm_content, utm_term,
    referrer_host, landing_page, exit_page, current_page,
    device_type, browser_family, region_broad,
    engagement_seconds, is_engaged, max_scroll_depth, page_views_count,
    started_at, last_active_at, is_test
  )
  VALUES (
    p_session_id, p_visitor_id, coalesce(p_is_returning, false),
    coalesce(nullif(trim(p_first_touch_source), ''), 'Direct'), p_first_touch_medium, p_first_touch_campaign,
    coalesce(nullif(trim(p_last_touch_source), ''), 'Direct'), p_last_touch_medium, p_last_touch_campaign,
    p_utm_source, p_utm_medium, p_utm_campaign, p_utm_content, p_utm_term,
    coalesce(nullif(trim(p_referrer_host), ''), 'Direct'),
    coalesce(nullif(trim(p_landing_page), ''), '/'),
    coalesce(nullif(trim(p_current_page), ''), '/'),
    coalesce(nullif(trim(p_current_page), ''), '/'),
    coalesce(nullif(trim(p_device_type), ''), 'Desktop'),
    coalesce(nullif(trim(p_browser_family), ''), 'Other'),
    p_region_broad,
    greatest(0, least(86400, coalesce(p_engagement_seconds, 0))),
    coalesce(p_is_engaged, false),
    greatest(0, least(100, coalesce(p_max_scroll_depth, 0))),
    greatest(1, coalesce(p_page_views_count, 1)),
    NOW(), NOW(), coalesce(p_is_test, false)
  )
  ON CONFLICT (session_id) DO UPDATE SET
    last_touch_source = COALESCE(NULLIF(trim(EXCLUDED.last_touch_source), ''), analytics_sessions.last_touch_source),
    last_touch_medium = COALESCE(EXCLUDED.last_touch_medium, analytics_sessions.last_touch_medium),
    last_touch_campaign = COALESCE(EXCLUDED.last_touch_campaign, analytics_sessions.last_touch_campaign),
    current_page = EXCLUDED.current_page,
    exit_page = EXCLUDED.current_page,
    engagement_seconds = GREATEST(analytics_sessions.engagement_seconds, EXCLUDED.engagement_seconds),
    is_engaged = analytics_sessions.is_engaged OR EXCLUDED.is_engaged,
    max_scroll_depth = GREATEST(analytics_sessions.max_scroll_depth, EXCLUDED.max_scroll_depth),
    page_views_count = GREATEST(analytics_sessions.page_views_count, EXCLUDED.page_views_count),
    last_active_at = NOW(),
    is_test = analytics_sessions.is_test OR EXCLUDED.is_test
  WHERE analytics_sessions.visitor_id = EXCLUDED.visitor_id;
END;
$$;

-- 3. ANALYTICS EVENTS TABLE (Click, Scroll, Funnel, Service Views)
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id TEXT PRIMARY KEY,
  dedup_key TEXT,
  event_name TEXT NOT NULL,
  session_id TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  page_url TEXT NOT NULL,
  service_category TEXT,
  subservice TEXT,
  button_id TEXT,
  traffic_source TEXT NOT NULL DEFAULT 'Direct',
  campaign TEXT,
  device_category TEXT NOT NULL DEFAULT 'Desktop',
  browser_category TEXT NOT NULL DEFAULT 'Other',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_test BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_analytics_events_dedup_key
  ON public.analytics_events (dedup_key) WHERE dedup_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_event_name
  ON public.analytics_events (event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_visitor_id
  ON public.analytics_events (visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session_id
  ON public.analytics_events (session_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_source
  ON public.analytics_events (traffic_source);
CREATE INDEX IF NOT EXISTS idx_analytics_events_campaign
  ON public.analytics_events (campaign);
CREATE INDEX IF NOT EXISTS idx_analytics_events_service_category
  ON public.analytics_events (service_category);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert analytics_events" ON public.analytics_events;
CREATE POLICY "Allow public insert analytics_events"
  ON public.analytics_events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(event_name)) >= 2
    AND char_length(trim(session_id)) >= 8
    AND char_length(trim(visitor_id)) >= 8
  );

DROP POLICY IF EXISTS "Allow admin manage analytics_events" ON public.analytics_events;
CREATE POLICY "Allow admin manage analytics_events"
  ON public.analytics_events
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Safe deduplicated event insert RPC (ignores conflict on dedup_key cleanly without 409 errors)
CREATE OR REPLACE FUNCTION public.record_analytics_event(
  p_id TEXT,
  p_dedup_key TEXT DEFAULT NULL,
  p_event_name TEXT DEFAULT 'page_view',
  p_session_id TEXT DEFAULT '',
  p_visitor_id TEXT DEFAULT '',
  p_page_url TEXT DEFAULT '/',
  p_service_category TEXT DEFAULT NULL,
  p_subservice TEXT DEFAULT NULL,
  p_button_id TEXT DEFAULT NULL,
  p_traffic_source TEXT DEFAULT 'Direct',
  p_campaign TEXT DEFAULT NULL,
  p_device_category TEXT DEFAULT 'Desktop',
  p_browser_category TEXT DEFAULT 'Other',
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_is_test BOOLEAN DEFAULT false
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF char_length(trim(coalesce(p_session_id, ''))) < 8 OR char_length(trim(coalesce(p_visitor_id, ''))) < 8 THEN
    RETURN;
  END IF;

  INSERT INTO public.analytics_events (
    id, dedup_key, event_name, session_id, visitor_id,
    page_url, service_category, subservice, button_id,
    traffic_source, campaign, device_category, browser_category,
    metadata, is_test, created_at
  )
  VALUES (
    p_id, p_dedup_key, p_event_name, p_session_id, p_visitor_id,
    coalesce(nullif(trim(p_page_url), ''), '/'),
    p_service_category, p_subservice, p_button_id,
    coalesce(nullif(trim(p_traffic_source), ''), 'Direct'),
    p_campaign,
    coalesce(nullif(trim(p_device_category), ''), 'Desktop'),
    coalesce(nullif(trim(p_browser_category), ''), 'Other'),
    coalesce(p_metadata, '{}'::jsonb),
    coalesce(p_is_test, false),
    NOW()
  )
  ON CONFLICT DO NOTHING;
END;
$$;

-- 4. ANALYTICS CAMPAIGNS TABLE (Admin Campaign Link Generator)
CREATE TABLE IF NOT EXISTS public.analytics_campaigns (
  id TEXT PRIMARY KEY,
  campaign_name TEXT NOT NULL,
  source TEXT NOT NULL,
  medium TEXT NOT NULL,
  description TEXT,
  target_path TEXT NOT NULL DEFAULT '/',
  tracked_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_campaigns_created
  ON public.analytics_campaigns (created_at DESC);

ALTER TABLE public.analytics_campaigns ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow admin manage analytics_campaigns" ON public.analytics_campaigns;
CREATE POLICY "Allow admin manage analytics_campaigns"
  ON public.analytics_campaigns
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 5. ANALYTICS GOALS TABLE
CREATE TABLE IF NOT EXISTS public.analytics_goals (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  metric_key TEXT NOT NULL,
  target_value NUMERIC(12, 2) NOT NULL DEFAULT 0,
  period_label TEXT NOT NULL DEFAULT 'Monthly',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.analytics_goals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow admin manage analytics_goals" ON public.analytics_goals;
CREATE POLICY "Allow admin manage analytics_goals"
  ON public.analytics_goals
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 6. ANALYTICS DAILY SUMMARY TABLE (Rollup Cache)
CREATE TABLE IF NOT EXISTS public.analytics_daily_summary (
  summary_date DATE PRIMARY KEY,
  unique_visitors INTEGER NOT NULL DEFAULT 0,
  total_sessions INTEGER NOT NULL DEFAULT 0,
  page_views INTEGER NOT NULL DEFAULT 0,
  form_submissions INTEGER NOT NULL DEFAULT 0,
  whatsapp_clicks INTEGER NOT NULL DEFAULT 0,
  enquiries_count INTEGER NOT NULL DEFAULT 0,
  confirmed_customers INTEGER NOT NULL DEFAULT 0,
  confirmed_revenue NUMERIC(12, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.analytics_daily_summary ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow admin manage analytics_daily_summary" ON public.analytics_daily_summary;
CREATE POLICY "Allow admin manage analytics_daily_summary"
  ON public.analytics_daily_summary
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 7. GROWTH RECOMMENDATIONS TABLE (Persisted Statuses)
CREATE TABLE IF NOT EXISTS public.growth_recommendations (
  id TEXT PRIMARY KEY,
  rule_key TEXT NOT NULL UNIQUE,
  observation TEXT NOT NULL,
  supporting_metric TEXT NOT NULL,
  possible_reason TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Dismissed')),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.growth_recommendations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow admin manage growth_recommendations" ON public.growth_recommendations;
CREATE POLICY "Allow admin manage growth_recommendations"
  ON public.growth_recommendations
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 8. LEAD ACTIVITY TIMELINE TABLE (Status, Follow-Up Notes & Confirmed Order Value History)
CREATE TABLE IF NOT EXISTS public.lead_activity (
  id TEXT PRIMARY KEY,
  enquiry_id TEXT NOT NULL REFERENCES public.project_enquiries(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  old_status TEXT,
  new_status TEXT,
  confirmed_amount NUMERIC(12, 2),
  follow_up_date DATE,
  note TEXT,
  actor_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lead_activity_enquiry_id
  ON public.lead_activity (enquiry_id, created_at DESC);

ALTER TABLE public.lead_activity ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow admin manage lead_activity" ON public.lead_activity;
CREATE POLICY "Allow admin manage lead_activity"
  ON public.lead_activity
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 8B. ANALYTICS TRACKING ERROR LOGS (Safe non-PII diagnostic log for failed tracking beacons)
CREATE TABLE IF NOT EXISTS public.analytics_error_logs (
  id TEXT PRIMARY KEY,
  error_source TEXT NOT NULL,
  error_message TEXT NOT NULL,
  page_url TEXT NOT NULL DEFAULT '/',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_error_logs_created
  ON public.analytics_error_logs (created_at DESC);

ALTER TABLE public.analytics_error_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert analytics_error_logs" ON public.analytics_error_logs;
CREATE POLICY "Allow public insert analytics_error_logs"
  ON public.analytics_error_logs
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (char_length(trim(error_message)) >= 2);

DROP POLICY IF EXISTS "Allow admin manage analytics_error_logs" ON public.analytics_error_logs;
CREATE POLICY "Allow admin manage analytics_error_logs"
  ON public.analytics_error_logs
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

GRANT INSERT ON public.analytics_error_logs TO anon;
GRANT SELECT, INSERT, DELETE ON public.analytics_error_logs TO authenticated;

-- 9. EXPLICIT GRANTS (RLS strictly governs row visibility)
GRANT INSERT ON public.analytics_sessions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.analytics_sessions TO authenticated;

GRANT INSERT ON public.analytics_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.analytics_events TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.analytics_campaigns TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.analytics_goals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.analytics_daily_summary TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.growth_recommendations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lead_activity TO authenticated;

GRANT EXECUTE ON FUNCTION public.upsert_analytics_session TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_analytics_event TO anon, authenticated;

-- 10. ENABLE REALTIME SYNC ON NEW ANALYTICS TABLES
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['analytics_sessions', 'analytics_events', 'lead_activity', 'growth_recommendations']
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
