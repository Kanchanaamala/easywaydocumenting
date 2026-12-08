-- =============================================================================
-- Easy Way Documenting (EWD) - Complete Supabase Database & Storage Setup
-- Run this entire script once in:
-- Supabase Dashboard -> SQL Editor -> New Query -> Paste & Click "Run"
-- =============================================================================

-- 1. PROJECT ENQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.project_enquiries (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  country_code TEXT DEFAULT '+91',
  customer_phone TEXT NOT NULL,
  organization TEXT,
  department TEXT,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'India',
  customer_type TEXT NOT NULL,
  selected_category TEXT NOT NULL,
  selected_services TEXT[] NOT NULL DEFAULT '{}',
  project_title TEXT NOT NULL,
  requirements TEXT NOT NULL,
  number_of_pages TEXT,
  formatting_style TEXT NOT NULL,
  expected_delivery TEXT NOT NULL,
  preferred_format TEXT NOT NULL,
  additional_instructions TEXT,
  reference_links TEXT,
  budget TEXT,
  referral_source TEXT,
  files JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'New',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.project_enquiries ENABLE ROW LEVEL SECURITY;

-- Anyone visiting the website can submit a new enquiry
DROP POLICY IF EXISTS "Allow public insert project_enquiries" ON public.project_enquiries;
CREATE POLICY "Allow public insert project_enquiries"
  ON public.project_enquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only authenticated admins can view, update, or delete enquiries
DROP POLICY IF EXISTS "Allow admin read project_enquiries" ON public.project_enquiries;
CREATE POLICY "Allow admin read project_enquiries"
  ON public.project_enquiries
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow admin update project_enquiries" ON public.project_enquiries;
CREATE POLICY "Allow admin update project_enquiries"
  ON public.project_enquiries
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin delete project_enquiries" ON public.project_enquiries;
CREATE POLICY "Allow admin delete project_enquiries"
  ON public.project_enquiries
  FOR DELETE
  TO authenticated
  USING (true);


-- 2. CUSTOMER FEEDBACK & TESTIMONIALS TABLE
CREATE TABLE IF NOT EXISTS public.customer_feedback (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  service_used TEXT NOT NULL,
  overall_rating INTEGER NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  quality_rating INTEGER NOT NULL CHECK (quality_rating BETWEEN 1 AND 5),
  delivery_rating INTEGER NOT NULL CHECK (delivery_rating BETWEEN 1 AND 5),
  what_liked TEXT NOT NULL,
  suggestions TEXT,
  approval_status TEXT NOT NULL DEFAULT 'Pending',
  created_at DATE NOT NULL DEFAULT CURRENT_DATE
);

ALTER TABLE public.customer_feedback ENABLE ROW LEVEL SECURITY;

-- Public visitors can submit feedback
DROP POLICY IF EXISTS "Allow public insert customer_feedback" ON public.customer_feedback;
CREATE POLICY "Allow public insert customer_feedback"
  ON public.customer_feedback
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Public visitors can only read Approved testimonials
DROP POLICY IF EXISTS "Allow public read approved feedback" ON public.customer_feedback;
CREATE POLICY "Allow public read approved feedback"
  ON public.customer_feedback
  FOR SELECT
  TO anon
  USING (approval_status = 'Approved');

-- Authenticated admins can read, update, and delete all feedback
DROP POLICY IF EXISTS "Allow admin all customer_feedback" ON public.customer_feedback;
CREATE POLICY "Allow admin all customer_feedback"
  ON public.customer_feedback
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);


-- 3. CONTACT MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  service_of_interest TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert contact_messages" ON public.contact_messages;
CREATE POLICY "Allow public insert contact_messages"
  ON public.contact_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin manage contact_messages" ON public.contact_messages;
CREATE POLICY "Allow admin manage contact_messages"
  ON public.contact_messages
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);


-- 4. DYNAMIC CONFIGURATION (Services & Form Dropdowns managed in Admin)
CREATE TABLE IF NOT EXISTS public.dynamic_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.dynamic_config ENABLE ROW LEVEL SECURITY;

-- Public website reads services and dropdown options
DROP POLICY IF EXISTS "Allow public read dynamic_config" ON public.dynamic_config;
CREATE POLICY "Allow public read dynamic_config"
  ON public.dynamic_config
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Only authenticated admins can modify services and dropdowns
DROP POLICY IF EXISTS "Allow admin write dynamic_config" ON public.dynamic_config;
CREATE POLICY "Allow admin write dynamic_config"
  ON public.dynamic_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);


-- 5. WEBSITE VISITS & ANALYTICS TABLE
CREATE TABLE IF NOT EXISTS public.page_views (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  page_title TEXT NOT NULL,
  device TEXT NOT NULL,
  referrer TEXT NOT NULL,
  visitor_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert page_views" ON public.page_views;
CREATE POLICY "Allow public insert page_views"
  ON public.page_views
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin read page_views" ON public.page_views;
CREATE POLICY "Allow admin read page_views"
  ON public.page_views
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow admin delete page_views" ON public.page_views;
CREATE POLICY "Allow admin delete page_views"
  ON public.page_views
  FOR DELETE
  TO authenticated
  USING (true);


-- 6. PRIVATE STORAGE BUCKET FOR CUSTOMER FILE UPLOADS (50MB max per file)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('enquiry-files', 'enquiry-files', false, 52428800)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  DROP POLICY IF EXISTS "Allow public upload to enquiry-files" ON storage.objects;
  CREATE POLICY "Allow public upload to enquiry-files"
    ON storage.objects
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (bucket_id = 'enquiry-files');

  DROP POLICY IF EXISTS "Allow admin read enquiry-files" ON storage.objects;
  CREATE POLICY "Allow admin read enquiry-files"
    ON storage.objects
    FOR SELECT
    TO authenticated
    USING (bucket_id = 'enquiry-files');

  DROP POLICY IF EXISTS "Allow admin delete enquiry-files" ON storage.objects;
  CREATE POLICY "Allow admin delete enquiry-files"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (bucket_id = 'enquiry-files');
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipped storage.objects SQL policy (add policy in Storage -> Policies UI if needed).';
END $$;


-- 7. UPLOADED FILES METADATA TABLE (Linked to project_enquiries & enquiry-files bucket)
CREATE TABLE IF NOT EXISTS public.uploaded_files (
  id TEXT PRIMARY KEY,
  enquiry_id TEXT NOT NULL REFERENCES public.project_enquiries(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  file_type TEXT NOT NULL,
  file_category TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert uploaded_files" ON public.uploaded_files;
CREATE POLICY "Allow public insert uploaded_files"
  ON public.uploaded_files
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin read delete uploaded_files" ON public.uploaded_files;
CREATE POLICY "Allow admin read delete uploaded_files"
  ON public.uploaded_files
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);


-- 7B. TABLE-LEVEL GRANT PRIVILEGES (RLS above enforces row-level security)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT INSERT ON public.project_enquiries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_enquiries TO authenticated;

GRANT INSERT ON public.uploaded_files TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.uploaded_files TO authenticated;

GRANT SELECT, INSERT ON public.customer_feedback TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_feedback TO authenticated;

GRANT INSERT ON public.contact_messages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contact_messages TO authenticated;

GRANT SELECT ON public.dynamic_config TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dynamic_config TO authenticated;

GRANT INSERT ON public.page_views TO anon;
GRANT SELECT, INSERT, DELETE ON public.page_views TO authenticated;


-- 8. ENABLE REALTIME LIVE SYNC (Must run after all tables above exist)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['project_enquiries', 'customer_feedback', 'contact_messages', 'dynamic_config']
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
