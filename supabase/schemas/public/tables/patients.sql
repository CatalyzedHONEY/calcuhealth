CREATE TABLE "public"."patients" (
  "id"            uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "clinic_id"     uuid                     NOT NULL,
  "first_name"    text                     NOT NULL,
  "last_name"     text                     NOT NULL DEFAULT ''::text,
  "phone"         text,
  "email"         text,
  "gender"        text,
  "date_of_birth" date,
  "created_at"    timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"    timestamp with time zone NOT NULL DEFAULT now(),
  "blood_group"   text                     DEFAULT ''::text,
  "allergies"     text                     DEFAULT ''::text,
  "notes"         text                     DEFAULT ''::text,
  CONSTRAINT "patients_clinic_id_fkey" FOREIGN KEY (clinic_id) REFERENCES public.clinics(id) ON DELETE CASCADE,
  CONSTRAINT "patients_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."patients"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_patients_clinic ON public.patients USING btree (clinic_id);

CREATE INDEX idx_patients_phone ON public.patients USING btree (clinic_id, phone);

CREATE POLICY "patients_tenant_all" ON "public"."patients"
  FOR ALL
  TO PUBLIC
  USING ((clinic_id = public.current_clinic_id()))
  WITH CHECK ((clinic_id = public.current_clinic_id()));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patients" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patients" TO "service_role";

REVOKE ALL ON TABLE "public"."patients" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patients" TO "postgres";
