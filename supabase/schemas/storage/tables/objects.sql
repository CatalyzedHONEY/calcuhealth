CREATE POLICY "clinic_assets_public_read" ON "storage"."objects"
  FOR SELECT
  TO PUBLIC
  USING ((bucket_id = 'clinic-assets'::text));

CREATE POLICY "clinic_assets_tenant_write" ON "storage"."objects"
  FOR INSERT
  TO PUBLIC
  WITH CHECK (((bucket_id = 'clinic-assets'::text) AND (auth.role() = 'authenticated'::text) AND ((storage.foldername(name))[1] = (public.current_clinic_id())::text)));

CREATE POLICY "patient_records_tenant_read" ON "storage"."objects"
  FOR SELECT
  TO PUBLIC
  USING (((bucket_id = 'patient-records'::text) AND (auth.role() = 'authenticated'::text) AND ((storage.foldername(name))[1] = (public.current_clinic_id())::text)));

CREATE POLICY "patient_records_tenant_write" ON "storage"."objects"
  FOR INSERT
  TO PUBLIC
  WITH CHECK (((bucket_id = 'patient-records'::text) AND (auth.role() = 'authenticated'::text) AND ((storage.foldername(name))[1] = (public.current_clinic_id())::text)));
