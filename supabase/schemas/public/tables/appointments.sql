CREATE TABLE "public"."appointments" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"  uuid                     NOT NULL,
  "patient_id" uuid                     NOT NULL,
  "doctor_id"  uuid                     NOT NULL,
  "start_at"   timestamp with time zone NOT NULL,
  "end_at"     timestamp with time zone NOT NULL,
  CONSTRAINT "appointments_pkey" PRIMARY KEY (id),
  CONSTRAINT "appointments_tenant_id_fkey" FOREIGN KEY (tenant_id) REFERENCES public.clinics(id) ON DELETE CASCADE,
  CONSTRAINT "appointments_patient_id_fkey" FOREIGN KEY (patient_id) REFERENCES public.patients(id),
  CONSTRAINT "appointments_doctor_id_fkey" FOREIGN KEY (doctor_id) REFERENCES public.profiles(id)
);

ALTER TABLE "public"."appointments"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."appointments"
  ADD COLUMN "status" public.appointment_status NOT NULL DEFAULT 'scheduled'::public.appointment_status;

ALTER TABLE "public"."appointments"
  ADD COLUMN "reason" text;

ALTER TABLE "public"."appointments"
  ADD COLUMN "notes" text;

ALTER TABLE "public"."appointments"
  ADD COLUMN "created_by" uuid;

ALTER TABLE "public"."appointments"
  ADD COLUMN "created_at" timestamp WITH time zone DEFAULT now();

ALTER TABLE "public"."appointments"
  ADD COLUMN "updated_at" timestamp WITH time zone DEFAULT now();

ALTER TABLE "public"."appointments"
  ADD COLUMN "clinic_id" uuid;

ALTER TABLE "public"."appointments"
  ADD COLUMN "booking_source" text NOT NULL DEFAULT 'dashboard'::text;

ALTER TABLE "public"."appointments"
  ADD COLUMN "patient_name" text;

ALTER TABLE "public"."appointments"
  ADD COLUMN "patient_phone" text;

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_booking_source_check" CHECK ((booking_source = ANY (ARRAY['online'::text, 'walk_in'::text, 'dashboard'::text])));

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_clinic_id_fkey" FOREIGN KEY (clinic_id) REFERENCES public.clinics(id) ON DELETE CASCADE;

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_created_by_fkey" FOREIGN KEY (created_by) REFERENCES public.profiles(id);

CREATE INDEX idx_appointments_doctor ON public.appointments USING btree (doctor_id);

CREATE INDEX idx_appointments_start ON public.appointments USING btree (start_at);

CREATE INDEX idx_appointments_status ON public.appointments USING btree (status);

CREATE INDEX idx_appointments_tenant ON public.appointments USING btree (tenant_id);

CREATE POLICY "appointments_tenant_all" ON "public"."appointments"
  FOR ALL
  TO PUBLIC
  USING ((COALESCE(clinic_id, tenant_id) = public.current_clinic_id()))
  WITH CHECK ((COALESCE(clinic_id, tenant_id) = public.current_clinic_id()));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointments" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointments" TO "service_role";

REVOKE ALL ON TABLE "public"."appointments" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointments" TO "postgres";
