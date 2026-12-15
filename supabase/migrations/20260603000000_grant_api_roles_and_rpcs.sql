-- Ensure API roles (`anon`, `authenticated`) have table/function privileges;
-- row-level access remains strictly enforced by RLS policies.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.clinics TO anon, authenticated;
GRANT INSERT, UPDATE ON public.clinics TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.patients,
  public.appointments,
  public.queue_items,
  public.consultations
TO authenticated;

GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

GRANT EXECUTE ON FUNCTION public.book_public_appointment(TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.onboard_clinic(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_patient(UUID, UUID, UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_clinic_id() TO authenticated;
