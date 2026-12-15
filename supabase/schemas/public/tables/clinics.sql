CREATE TABLE "public"."clinics" (
  "id"                 uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "name"               text                     NOT NULL,
  "slug"               text,
  "created_at"         timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"         timestamp with time zone NOT NULL DEFAULT now(),
  "doctor_name"        text                     NOT NULL DEFAULT ''::text,
  "qualifications"     text                     DEFAULT ''::text,
  "reg_number"         text                     DEFAULT ''::text,
  "specialty"          text                     NOT NULL DEFAULT 'General Medicine'::text,
  "tagline"            text                     DEFAULT ''::text,
  "bio"                text                     DEFAULT ''::text,
  "phone"              text                     DEFAULT ''::text,
  "email"              text                     DEFAULT ''::text,
  "address"            text                     DEFAULT ''::text,
  "city"               text                     DEFAULT ''::text,
  "consultation_fee"   integer                  NOT NULL DEFAULT 500,
  "currency"           text                     NOT NULL DEFAULT 'INR'::text,
  "slot_duration_mins" integer                  NOT NULL DEFAULT 15,
  "working_hours"      jsonb                    NOT NULL DEFAULT '{"end": "19:00", "days": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], "start": "09:30"}'::jsonb,
  "required_fields"    jsonb                    NOT NULL DEFAULT '[]'::jsonb,
  "rx_templates"       jsonb                    NOT NULL DEFAULT '[]'::jsonb,
  "is_published"       boolean                  NOT NULL DEFAULT true,
  CONSTRAINT "clinics_pkey" PRIMARY KEY (id),
  CONSTRAINT "clinics_slug_key" UNIQUE (slug)
);

ALTER TABLE "public"."clinics"
  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "clinics_owner_update" ON "public"."clinics"
  FOR UPDATE
  TO PUBLIC
  USING ((id = public.current_clinic_id()))
  WITH CHECK ((id = public.current_clinic_id()));

CREATE POLICY "clinics_public_read" ON "public"."clinics"
  FOR SELECT
  TO PUBLIC
  USING (((is_published = true) OR (id = public.current_clinic_id())));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."clinics" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."clinics" TO "service_role";

REVOKE ALL ON TABLE "public"."clinics" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."clinics" TO "postgres";
