CREATE OR REPLACE FUNCTION public.current_clinic_id()
  RETURNS uuid
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  SELECT clinic_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$function$;

GRANT EXECUTE ON FUNCTION "public"."current_clinic_id"() TO PUBLIC, "anon", "authenticated";

GRANT EXECUTE ON FUNCTION "public"."current_clinic_id"() TO "service_role";

REVOKE ALL ON FUNCTION "public"."current_clinic_id"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."current_clinic_id"() TO "postgres";
