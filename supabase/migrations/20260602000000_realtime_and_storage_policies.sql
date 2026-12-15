-- Enable Supabase Realtime on live clinic queue & appointments tables
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'queue_items'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.queue_items;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'appointments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
  END IF;
END $$;

-- Storage buckets (idempotent for both local and hosted)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('clinic-assets', 'clinic-assets', true),
  ('patient-records', 'patient-records', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies scoped by clinic_id folder prefix: <clinic_id>/filename
DROP POLICY IF EXISTS "clinic_assets_public_read" ON storage.objects;
CREATE POLICY "clinic_assets_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'clinic-assets');

DROP POLICY IF EXISTS "clinic_assets_tenant_write" ON storage.objects;
CREATE POLICY "clinic_assets_tenant_write" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'clinic-assets'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

DROP POLICY IF EXISTS "patient_records_tenant_read" ON storage.objects;
CREATE POLICY "patient_records_tenant_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'patient-records'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

DROP POLICY IF EXISTS "patient_records_tenant_write" ON storage.objects;
CREATE POLICY "patient_records_tenant_write" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'patient-records'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = public.current_clinic_id()::text
  );
