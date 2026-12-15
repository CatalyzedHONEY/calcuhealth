CREATE OR REPLACE FUNCTION public.book_public_appointment (
  p_clinic_slug   text,
  p_patient_name  text,
  p_patient_phone text,
  p_start_at      timestamp with time zone,
  p_reason        text                     DEFAULT 'General Consultation'::text
)
  RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
DECLARE
    v_clinic public.clinics;
    v_doctor_id UUID;
    v_patient_id UUID;
    v_appointment_id UUID;
BEGIN
    SELECT * INTO v_clinic FROM public.clinics
    WHERE slug = p_clinic_slug AND is_published = true
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Clinic not found or not accepting online bookings';
    END IF;

    SELECT id INTO v_doctor_id FROM public.profiles
    WHERE clinic_id = v_clinic.id
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_doctor_id IS NULL THEN
        RAISE EXCEPTION 'No active doctor profile configured for this clinic';
    END IF;

    SELECT id INTO v_patient_id FROM public.patients
    WHERE clinic_id = v_clinic.id AND phone = p_patient_phone
    LIMIT 1;

    IF v_patient_id IS NULL THEN
        INSERT INTO public.patients (clinic_id, first_name, phone)
        VALUES (v_clinic.id, p_patient_name, p_patient_phone)
        RETURNING id INTO v_patient_id;
    END IF;

    INSERT INTO public.appointments (
        tenant_id, clinic_id, patient_id, doctor_id,
        start_at, end_at, status, booking_source,
        patient_name, patient_phone, reason
    )
    VALUES (
        v_clinic.id, v_clinic.id, v_patient_id, v_doctor_id,
        p_start_at, p_start_at + make_interval(mins => v_clinic.slot_duration_mins),
        'scheduled', 'online',
        p_patient_name, p_patient_phone, p_reason
    )
    RETURNING id INTO v_appointment_id;

    RETURN v_appointment_id;
END;
$function$;

GRANT EXECUTE ON FUNCTION "public"."book_public_appointment"(text, text, text, timestamp WITH time zone, text) TO PUBLIC, "anon", "authenticated";

GRANT EXECUTE ON FUNCTION "public"."book_public_appointment"(text, text, text, timestamp WITH time zone, text) TO "service_role";

REVOKE ALL ON FUNCTION "public"."book_public_appointment"(text, text, text, timestamp WITH time zone, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."book_public_appointment"(text, text, text, timestamp WITH time zone, text) TO "postgres";
