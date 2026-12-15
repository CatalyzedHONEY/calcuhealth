-- Add clinic personal portfolio JSONB metadata, custom portfolio request table,
-- and Storage UPDATE/DELETE policies for clinic-assets uploads.

ALTER TABLE public.clinics
  ADD COLUMN IF NOT EXISTS portfolio JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.portfolio_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  preferred_style TEXT NOT NULL DEFAULT '',
  custom_domain_wanted TEXT NOT NULL DEFAULT '',
  requirements TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_portfolio_requests_clinic
  ON public.portfolio_requests(clinic_id, created_at DESC);

ALTER TABLE public.portfolio_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "portfolio_requests_tenant_all" ON public.portfolio_requests;
CREATE POLICY "portfolio_requests_tenant_all" ON public.portfolio_requests
  FOR ALL USING (clinic_id = public.current_clinic_id())
  WITH CHECK (clinic_id = public.current_clinic_id());

GRANT SELECT, INSERT ON public.portfolio_requests TO authenticated;

DROP POLICY IF EXISTS "clinic_assets_tenant_update" ON storage.objects;
CREATE POLICY "clinic_assets_tenant_update" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'clinic-assets'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

DROP POLICY IF EXISTS "clinic_assets_tenant_delete" ON storage.objects;
CREATE POLICY "clinic_assets_tenant_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'clinic-assets'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = public.current_clinic_id()::text
  );
