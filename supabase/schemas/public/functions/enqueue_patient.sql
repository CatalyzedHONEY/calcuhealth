CREATE OR REPLACE FUNCTION public.enqueue_patient (
  p_clinic_id      uuid,
  p_patient_id     uuid,
  p_appointment_id uuid DEFAULT NULL::uuid,
  p_doctor_id      uuid DEFAULT NULL::uuid,
  p_notes          text DEFAULT ''::text
)
  RETURNS public.queue_items
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
DECLARE
    v_next_pos INTEGER;
    v_item public.queue_items;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext(p_clinic_id::text));

    SELECT COALESCE(MAX(position), 0) + 1 INTO v_next_pos
    FROM public.queue_items
    WHERE clinic_id = p_clinic_id
      AND status NOT IN ('completed', 'cancelled', 'no_show');

    INSERT INTO public.queue_items (
        clinic_id, patient_id, appointment_id, doctor_id, position, token_number, status, notes
    )
    VALUES (
        p_clinic_id, p_patient_id, p_appointment_id, p_doctor_id, v_next_pos, v_next_pos, 'waiting', p_notes
    )
    RETURNING * INTO v_item;

    RETURN v_item;
END;
$function$;

GRANT EXECUTE ON FUNCTION "public"."enqueue_patient"(uuid, uuid, uuid, uuid, text) TO PUBLIC, "anon", "authenticated";

GRANT EXECUTE ON FUNCTION "public"."enqueue_patient"(uuid, uuid, uuid, uuid, text) TO "service_role";

REVOKE ALL ON FUNCTION "public"."enqueue_patient"(uuid, uuid, uuid, uuid, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."enqueue_patient"(uuid, uuid, uuid, uuid, text) TO "postgres";
