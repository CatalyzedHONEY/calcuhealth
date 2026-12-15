CREATE TABLE "public"."queue_items" (
  "id"                      uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "clinic_id"               uuid                     NOT NULL,
  "patient_id"              uuid                     NOT NULL,
  "appointment_id"          uuid,
  "doctor_id"               uuid,
  "position"                integer                  NOT NULL,
  "status"                  text                     NOT NULL DEFAULT 'waiting'::text,
  "queued_at"               timestamp with time zone NOT NULL DEFAULT now(),
  "called_at"               timestamp with time zone,
  "checked_in_at"           timestamp with time zone,
  "consultation_started_at" timestamp with time zone,
  "completed_at"            timestamp with time zone,
  "cancelled_at"            timestamp with time zone,
  "created_at"              timestamp with time zone DEFAULT now(),
  "updated_at"              timestamp with time zone DEFAULT now(),
  "no_show_at"              timestamp with time zone,
  "token_number"            integer,
  "notes"                   text                     DEFAULT ''::text,
  CONSTRAINT "queue_items_appointment_id_fkey" FOREIGN KEY (appointment_id) REFERENCES public.appointments(id),
  CONSTRAINT "queue_items_clinic_id_fkey" FOREIGN KEY (clinic_id) REFERENCES public.clinics(id) ON DELETE CASCADE,
  CONSTRAINT "queue_items_doctor_id_fkey" FOREIGN KEY (doctor_id) REFERENCES public.profiles(id),
  CONSTRAINT "queue_items_patient_id_fkey" FOREIGN KEY (patient_id) REFERENCES public.patients(id),
  CONSTRAINT "queue_items_pkey" PRIMARY KEY (id),
  CONSTRAINT "queue_status_check"
    CHECK ((status = ANY (ARRAY['waiting'::text, 'called'::text, 'checked_in'::text, 'consulting'::text, 'completed'::text, 'cancelled'::text, 'no_show'::text])))
);

ALTER TABLE "public"."queue_items"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_queue_clinic ON public.queue_items USING btree (clinic_id);

CREATE INDEX idx_queue_doctor ON public.queue_items USING btree (doctor_id, status);

CREATE INDEX idx_queue_status ON public.queue_items USING btree (status);

CREATE INDEX idx_queue_waiting ON public.queue_items USING btree (clinic_id, status, queued_at);

CREATE UNIQUE INDEX uq_queue_position ON public.queue_items USING btree (clinic_id, "position")
  WHERE (status <> ALL (ARRAY['completed'::text, 'cancelled'::text, 'no_show'::text]));

CREATE POLICY "queue_insert" ON "public"."queue_items"
  FOR INSERT
  TO PUBLIC
  WITH CHECK ((clinic_id = ( SELECT profiles.clinic_id
   FROM public.profiles
  WHERE (profiles.id = auth.uid()))));

CREATE POLICY "queue_select" ON "public"."queue_items"
  FOR SELECT
  TO PUBLIC
  USING ((clinic_id = ( SELECT profiles.clinic_id
   FROM public.profiles
  WHERE (profiles.id = auth.uid()))));

CREATE POLICY "queue_update" ON "public"."queue_items"
  FOR UPDATE
  TO PUBLIC
  USING ((clinic_id = ( SELECT profiles.clinic_id
   FROM public.profiles
  WHERE (profiles.id = auth.uid()))));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."queue_items" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."queue_items" TO "service_role";

REVOKE ALL ON TABLE "public"."queue_items" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."queue_items" TO "postgres";
