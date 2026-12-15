CREATE TABLE "public"."consultations" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "clinic_id"       uuid                     NOT NULL,
  "patient_id"      uuid                     NOT NULL,
  "doctor_id"       uuid,
  "appointment_id"  uuid,
  "queue_item_id"   uuid,
  "vitals"          jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "chief_complaint" text                     NOT NULL DEFAULT ''::text,
  "symptoms"        text                     DEFAULT ''::text,
  "diagnosis"       text                     NOT NULL DEFAULT ''::text,
  "prescriptions"   jsonb                    NOT NULL DEFAULT '[]'::jsonb,
  "advice"          text                     DEFAULT ''::text,
  "follow_up_date"  date,
  "custom_fields"   jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "line_items"      jsonb                    NOT NULL DEFAULT '[]'::jsonb,
  "fee_charged"     integer                  NOT NULL DEFAULT 0,
  "payment_method"  text                     NOT NULL DEFAULT 'UPI'::text,
  "payment_status"  text                     NOT NULL DEFAULT 'paid'::text,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "consultations_appointment_id_fkey" FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL,
  CONSTRAINT "consultations_clinic_id_fkey" FOREIGN KEY (clinic_id) REFERENCES public.clinics(id) ON DELETE CASCADE,
  CONSTRAINT "consultations_payment_method_check" CHECK ((payment_method = ANY (ARRAY['UPI'::text, 'Cash'::text, 'Card'::text]))),
  CONSTRAINT "consultations_payment_status_check" CHECK ((payment_status = ANY (ARRAY['paid'::text, 'pending'::text]))),
  CONSTRAINT "consultations_pkey" PRIMARY KEY (id),
  CONSTRAINT "consultations_patient_id_fkey" FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE,
  CONSTRAINT "consultations_doctor_id_fkey" FOREIGN KEY (doctor_id) REFERENCES public.profiles(id),
  CONSTRAINT "consultations_queue_item_id_fkey" FOREIGN KEY (queue_item_id) REFERENCES public.queue_items(id) ON DELETE SET NULL
);

ALTER TABLE "public"."consultations"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_consultations_clinic ON public.consultations USING btree (clinic_id, created_at DESC);

CREATE INDEX idx_consultations_patient ON public.consultations USING btree (patient_id, created_at DESC);

CREATE POLICY "consultations_tenant_all" ON "public"."consultations"
  FOR ALL
  TO PUBLIC
  USING ((clinic_id = public.current_clinic_id()))
  WITH CHECK ((clinic_id = public.current_clinic_id()));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."consultations" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."consultations" TO "service_role";

REVOKE ALL ON TABLE "public"."consultations" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."consultations" TO "postgres";
