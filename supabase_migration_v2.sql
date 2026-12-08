-- =============================================================================
-- Easy Way Documenting (EWD) - Safe Additive Migration v2
-- Run in Supabase Dashboard -> SQL Editor -> New Query
-- Preserves all existing tables, rows, files, and auth users.
-- =============================================================================

-- 1. Safely add new customer/location/referral columns to project_enquiries
ALTER TABLE public.project_enquiries
  ADD COLUMN IF NOT EXISTS country_code TEXT DEFAULT '+91',
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'India';

-- 2. Helpful indexes for Admin Panel search & filtering (name, mobile, category, status, created_at)
CREATE INDEX IF NOT EXISTS idx_project_enquiries_created_at
  ON public.project_enquiries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_enquiries_status
  ON public.project_enquiries (status);

CREATE INDEX IF NOT EXISTS idx_project_enquiries_category
  ON public.project_enquiries (selected_category);

CREATE INDEX IF NOT EXISTS idx_project_enquiries_phone
  ON public.project_enquiries (customer_phone);

CREATE INDEX IF NOT EXISTS idx_project_enquiries_country_state
  ON public.project_enquiries (country, state);

-- 3. Strengthen constraints safely for future inserts without rejecting legacy rows (NOT VALID)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_enquiry_status_valid'
  ) THEN
    ALTER TABLE public.project_enquiries
      ADD CONSTRAINT chk_enquiry_status_valid
      CHECK (
        status IN (
          'New',
          'Contacted',
          'Under Review',
          'Quotation Sent',
          'In Progress',
          'Completed',
          'Cancelled'
        )
      ) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_enquiry_non_empty_core'
  ) THEN
    ALTER TABLE public.project_enquiries
      ADD CONSTRAINT chk_enquiry_non_empty_core
      CHECK (
        char_length(trim(customer_name)) >= 2 AND
        position('@' in customer_email) > 1 AND
        char_length(regexp_replace(customer_phone, '[^0-9]', '', 'g')) >= 7 AND
        char_length(trim(project_title)) >= 2
      ) NOT VALID;
  END IF;
END $$;

-- 4. Ensure RLS remains strictly enforced: public can INSERT only, authenticated admins manage all
ALTER TABLE public.project_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dynamic_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert project_enquiries" ON public.project_enquiries;
CREATE POLICY "Allow public insert project_enquiries"
  ON public.project_enquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(customer_name)) >= 2
    AND position('@' in customer_email) > 1
    AND char_length(trim(project_title)) >= 2
    AND status = 'New'
  );

-- 5. Keep page_views admin delete policy present
DROP POLICY IF EXISTS "Allow admin delete page_views" ON public.page_views;
CREATE POLICY "Allow admin delete page_views"
  ON public.page_views
  FOR DELETE
  TO authenticated
  USING (true);

-- 6. Ensure private enquiry-files storage bucket enforces non-public access and 50MB file limit
UPDATE storage.buckets
SET public = false, file_size_limit = 52428800
WHERE id = 'enquiry-files';
