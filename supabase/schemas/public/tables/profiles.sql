CREATE TABLE "public"."profiles" (
  "id"             uuid                     NOT NULL,
  "clinic_id"      uuid                     NOT NULL,
  "role"           text                     NOT NULL DEFAULT 'doctor'::text,
  "full_name"      text                     NOT NULL,
  "email"          text,
  "created_at"     timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"     timestamp with time zone NOT NULL DEFAULT now(),
  "qualifications" text                     DEFAULT ''::text,
  "reg_number"     text                     DEFAULT ''::text,
  "specialty"      text                     DEFAULT ''::text,
  CONSTRAINT "profiles_clinic_id_fkey" FOREIGN KEY (clinic_id) REFERENCES public.clinics(id) ON DELETE CASCADE,
  CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT "profiles_pkey" PRIMARY KEY (id),
  CONSTRAINT "profiles_role_check" CHECK ((role = ANY (ARRAY['owner'::text, 'doctor'::text, 'receptionist'::text])))
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_profiles_clinic ON public.profiles USING btree (clinic_id);

CREATE POLICY "profiles_self_update" ON "public"."profiles"
  FOR UPDATE
  TO PUBLIC
  USING ((id = auth.uid()))
  WITH CHECK ((id = auth.uid()));

CREATE POLICY "profiles_tenant_select" ON "public"."profiles"
  FOR SELECT
  TO PUBLIC
  USING (((clinic_id = public.current_clinic_id()) OR (id = auth.uid())));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "service_role";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";
