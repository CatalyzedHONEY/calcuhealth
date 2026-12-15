CREATE OR REPLACE FUNCTION public.onboard_clinic (
  p_clinic_name text,
  p_slug        text,
  p_doctor_name text,
  p_specialty   text    DEFAULT 'General Medicine'::text,
  p_city        text    DEFAULT ''::text,
  p_phone       text    DEFAULT ''::text,
  p_fee         integer DEFAULT 500
)
  RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
DECLARE
    v_clinic_id UUID;
    v_user_id UUID := auth.uid();
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    INSERT INTO public.clinics (name, slug, doctor_name, specialty, city, phone, consultation_fee, is_published)
    VALUES (p_clinic_name, p_slug, p_doctor_name, p_specialty, p_city, p_phone, p_fee, true)
    RETURNING id INTO v_clinic_id;

    INSERT INTO public.profiles (id, clinic_id, role, full_name, specialty)
    VALUES (v_user_id, v_clinic_id, 'owner', p_doctor_name, p_specialty)
    ON CONFLICT (id) DO UPDATE SET
        clinic_id = EXCLUDED.clinic_id,
        full_name = EXCLUDED.full_name,
        specialty = EXCLUDED.specialty;

    RETURN v_clinic_id;
END;
$function$;

GRANT EXECUTE ON FUNCTION "public"."onboard_clinic"(text, text, text, text, text, text, integer) TO PUBLIC, "anon", "authenticated";

GRANT EXECUTE ON FUNCTION "public"."onboard_clinic"(text, text, text, text, text, text, integer) TO "service_role";

REVOKE ALL ON FUNCTION "public"."onboard_clinic"(text, text, text, text, text, text, integer) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."onboard_clinic"(text, text, text, text, text, text, integer) TO "postgres";
