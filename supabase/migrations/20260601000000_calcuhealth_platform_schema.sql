-- CalcuHEALTH Multi-Tenant SaaS Upgrade:
-- Public directory & booking, configurable doctor/clinic fields, consultations & Rx, complete RLS, and atomic RPCs.

-- 1. Extend clinics for public representation & configurable clinical fields
ALTER TABLE public.clinics
    ADD COLUMN IF NOT EXISTS doctor_name TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS qualifications TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS reg_number TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS specialty TEXT NOT NULL DEFAULT 'General Medicine',
    ADD COLUMN IF NOT EXISTS tagline TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS email TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS city TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS consultation_fee INTEGER NOT NULL DEFAULT 500,
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'INR',
    ADD COLUMN IF NOT EXISTS slot_duration_mins INTEGER NOT NULL DEFAULT 15,
    ADD COLUMN IF NOT EXISTS working_hours JSONB NOT NULL DEFAULT '{"start":"09:30","end":"19:00","days":["Mon","Tue","Wed","Thu","Fri","Sat"]}'::jsonb,
    ADD COLUMN IF NOT EXISTS required_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS rx_templates JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true;

-- 2. Extend profiles & patients
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS qualifications TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS reg_number TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS specialty TEXT DEFAULT '';

ALTER TABLE public.patients
    ADD COLUMN IF NOT EXISTS blood_group TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS allergies TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT '';

-- 3. Standardize appointments with clinic_id + public booking metadata & enable RLS
ALTER TABLE public.appointments
    ADD COLUMN IF NOT EXISTS clinic_id UUID REFERENCES public.clinics(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS booking_source TEXT NOT NULL DEFAULT 'dashboard' CHECK (booking_source IN ('online', 'walk_in', 'dashboard')),
    ADD COLUMN IF NOT EXISTS patient_name TEXT,
    ADD COLUMN IF NOT EXISTS patient_phone TEXT;

UPDATE public.appointments
SET clinic_id = tenant_id
WHERE clinic_id IS NULL AND tenant_id IS NOT NULL;

ALTER TABLE public.queue_items
    ADD COLUMN IF NOT EXISTS no_show_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS token_number INTEGER,
    ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT '';

-- 4. Consultations & Prescriptions (EMR core)
CREATE TABLE IF NOT EXISTS public.consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES public.profiles(id),
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    queue_item_id UUID REFERENCES public.queue_items(id) ON DELETE SET NULL,
    vitals JSONB NOT NULL DEFAULT '{}'::jsonb,
    chief_complaint TEXT NOT NULL DEFAULT '',
    symptoms TEXT DEFAULT '',
    diagnosis TEXT NOT NULL DEFAULT '',
    prescriptions JSONB NOT NULL DEFAULT '[]'::jsonb,
    advice TEXT DEFAULT '',
    follow_up_date DATE,
    custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
    line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    fee_charged INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'UPI' CHECK (payment_method IN ('UPI', 'Cash', 'Card')),
    payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consultations_clinic ON public.consultations(clinic_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_consultations_patient ON public.consultations(patient_id, created_at DESC);

-- 5. Audit logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_clinic ON public.audit_logs(clinic_id, created_at DESC);

-- 6. Helper function for current user's clinic_id
CREATE OR REPLACE FUNCTION public.current_clinic_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT clinic_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- 7. Complete Row-Level Security Policies
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "clinics_public_read" ON public.clinics;
CREATE POLICY "clinics_public_read" ON public.clinics
    FOR SELECT USING (is_published = true OR id = public.current_clinic_id());

DROP POLICY IF EXISTS "clinics_owner_update" ON public.clinics;
CREATE POLICY "clinics_owner_update" ON public.clinics
    FOR UPDATE USING (id = public.current_clinic_id())
    WITH CHECK (id = public.current_clinic_id());

DROP POLICY IF EXISTS "profiles_tenant_select" ON public.profiles;
CREATE POLICY "profiles_tenant_select" ON public.profiles
    FOR SELECT USING (clinic_id = public.current_clinic_id() OR id = auth.uid());

DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
CREATE POLICY "profiles_self_update" ON public.profiles
    FOR UPDATE USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "patients_tenant_all" ON public.patients;
CREATE POLICY "patients_tenant_all" ON public.patients
    FOR ALL USING (clinic_id = public.current_clinic_id())
    WITH CHECK (clinic_id = public.current_clinic_id());

DROP POLICY IF EXISTS "appointments_tenant_all" ON public.appointments;
CREATE POLICY "appointments_tenant_all" ON public.appointments
    FOR ALL USING (COALESCE(clinic_id, tenant_id) = public.current_clinic_id())
    WITH CHECK (COALESCE(clinic_id, tenant_id) = public.current_clinic_id());

DROP POLICY IF EXISTS "consultations_tenant_all" ON public.consultations;
CREATE POLICY "consultations_tenant_all" ON public.consultations
    FOR ALL USING (clinic_id = public.current_clinic_id())
    WITH CHECK (clinic_id = public.current_clinic_id());

DROP POLICY IF EXISTS "audit_logs_tenant_select" ON public.audit_logs;
CREATE POLICY "audit_logs_tenant_select" ON public.audit_logs
    FOR SELECT USING (clinic_id = public.current_clinic_id());

-- 8. Atomic Clinic Onboarding RPC (for new doctor/clinic signups)
CREATE OR REPLACE FUNCTION public.onboard_clinic(
    p_clinic_name TEXT,
    p_slug TEXT,
    p_doctor_name TEXT,
    p_specialty TEXT DEFAULT 'General Medicine',
    p_city TEXT DEFAULT '',
    p_phone TEXT DEFAULT '',
    p_fee INTEGER DEFAULT 500
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

-- 9. Atomic Queue Enqueue RPC (prevents uq_queue_position race conditions)
CREATE OR REPLACE FUNCTION public.enqueue_patient(
    p_clinic_id UUID,
    p_patient_id UUID,
    p_appointment_id UUID DEFAULT NULL,
    p_doctor_id UUID DEFAULT NULL,
    p_notes TEXT DEFAULT ''
)
RETURNS public.queue_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

-- 10. Public Online Booking RPC (allows unauthenticated patients to book on published clinics)
CREATE OR REPLACE FUNCTION public.book_public_appointment(
    p_clinic_slug TEXT,
    p_patient_name TEXT,
    p_patient_phone TEXT,
    p_start_at TIMESTAMPTZ,
    p_reason TEXT DEFAULT 'General Consultation'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;
