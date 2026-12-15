import {
  DEFAULT_CLINICAL_FIELDS,
  SEED_APPOINTMENTS,
  SEED_CLINICS,
  SEED_CONSULTATIONS,
  SEED_PATIENTS,
  SEED_QUEUE,
} from "@/data/seedData";
import { canTransition } from "@/features/queue/utils/queue-machine";
import { slugifyClinicName } from "@/lib/slots";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type {
  Appointment,
  AppointmentStatus,
  AuthSessionUser,
  Clinic,
  ClinicPortfolio,
  Consultation,
  CustomClinicalField,
  CustomPortfolioRequest,
  Patient,
  QueueItem,
  QueueStatus,
  RxTemplateItem,
} from "@/types/calcuhealth";

const STORAGE_KEY = "calcuhealth_local_db_v2";
const SESSION_KEY = "calcuhealth_local_session_v1";
const STORE_EVENT = "calcuhealth:store-updated";

export const DEFAULT_PORTFOLIO: ClinicPortfolio = {
  avatarUrl: "",
  coverUrl: "",
  galleryUrls: [],
  experienceYears: "",
  languages: "English, Hindi",
  highlights: [],
  services: [],
  accentPreset: "emerald",
  mapsUrl: "",
  websiteUrl: "",
  instagramUrl: "",
  customPortfolioStatus: "none",
};

export function normalizePortfolio(raw?: unknown): ClinicPortfolio {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PORTFOLIO, galleryUrls: [], highlights: [], services: [] };
  }
  const obj = raw as Partial<ClinicPortfolio>;
  return {
    avatarUrl: typeof obj.avatarUrl === "string" ? obj.avatarUrl : "",
    coverUrl: typeof obj.coverUrl === "string" ? obj.coverUrl : "",
    galleryUrls: Array.isArray(obj.galleryUrls) ? obj.galleryUrls.filter(Boolean) : [],
    experienceYears: typeof obj.experienceYears === "string" ? obj.experienceYears : "",
    languages: typeof obj.languages === "string" ? obj.languages : "English, Hindi",
    highlights: Array.isArray(obj.highlights) ? obj.highlights.filter(Boolean) : [],
    services: Array.isArray(obj.services) ? obj.services : [],
    accentPreset: obj.accentPreset ?? "emerald",
    mapsUrl: typeof obj.mapsUrl === "string" ? obj.mapsUrl : "",
    websiteUrl: typeof obj.websiteUrl === "string" ? obj.websiteUrl : "",
    instagramUrl: typeof obj.instagramUrl === "string" ? obj.instagramUrl : "",
    customPortfolioStatus: obj.customPortfolioStatus ?? "none",
  };
}

interface LocalDatabase {
  clinics: Clinic[];
  patients: Patient[];
  appointments: Appointment[];
  queue: QueueItem[];
  consultations: Consultation[];
  portfolioRequests?: CustomPortfolioRequest[];
}

function createInitialDb(): LocalDatabase {
  return {
    clinics: structuredClone(SEED_CLINICS),
    patients: structuredClone(SEED_PATIENTS),
    appointments: structuredClone(SEED_APPOINTMENTS),
    queue: structuredClone(SEED_QUEUE),
    consultations: structuredClone(SEED_CONSULTATIONS),
    portfolioRequests: [],
  };
}

function readLocalDb(): LocalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDb();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as LocalDatabase;
  } catch {
    return createInitialDb();
  }
}

function writeLocalDb(db: LocalDatabase): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  window.dispatchEvent(new CustomEvent(STORE_EVENT));
}

export function subscribeStore(
  callback: () => void,
  clinicId?: string
): () => void {
  const onCustom = () => callback();
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === SESSION_KEY) callback();
  };
  window.addEventListener(STORE_EVENT, onCustom);
  window.addEventListener("storage", onStorage);

  let channel: ReturnType<NonNullable<typeof supabase>["channel"]> | null = null;
  if (isSupabaseConfigured && supabase && clinicId) {
    channel = supabase
      .channel(`clinic-${clinicId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "queue_items", filter: `clinic_id=eq.${clinicId}` },
        () => callback()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments", filter: `clinic_id=eq.${clinicId}` },
        () => callback()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "patients", filter: `clinic_id=eq.${clinicId}` },
        () => callback()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "consultations", filter: `clinic_id=eq.${clinicId}` },
        () => callback()
      )
      .subscribe();
  }

  return () => {
    window.removeEventListener(STORE_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
    if (channel && supabase) {
      supabase.removeChannel(channel);
    }
  };
}

function readLocalSession(): AuthSessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSessionUser) : null;
  } catch {
    return null;
  }
}

function writeLocalSession(user: AuthSessionUser | null): void {
  if (user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
  window.dispatchEvent(new CustomEvent(STORE_EVENT));
}

export function resetLocalDemoData(): void {
  const fresh = createInitialDb();
  writeLocalDb(fresh);
}

// ─── Auth & Onboarding ────────────────────────────────────────────────────────

export async function getActiveSession(): Promise<AuthSessionUser | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return null;
    const { data: profile } = await supabase
      .from("profiles")
      .select("clinic_id, role, full_name")
      .eq("id", user.id)
      .single();
    if (!profile) return null;
    return {
      id: user.id,
      email: user.email ?? "",
      fullName: profile.full_name,
      role: profile.role,
      clinicId: profile.clinic_id,
    };
  }
  return readLocalSession();
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthSessionUser> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error("Sign in failed.");
    const session = await getActiveSession();
    if (!session) throw new Error("Clinic profile not found for this account.");
    return session;
  }

  const db = readLocalDb();
  const matchedClinic =
    db.clinics.find((c) => c.email.toLowerCase() === email.trim().toLowerCase()) ??
    db.clinics[0];

  const user: AuthSessionUser = {
    id: `user-${matchedClinic.id}`,
    email: email.trim(),
    fullName: matchedClinic.doctorName,
    role: "owner",
    clinicId: matchedClinic.id,
  };
  writeLocalSession(user);
  return user;
}

export async function signInDemoClinic(clinicId = "clinic-mehta"): Promise<AuthSessionUser> {
  const db = readLocalDb();
  const clinic = db.clinics.find((c) => c.id === clinicId) ?? db.clinics[0];
  const user: AuthSessionUser = {
    id: `demo-${clinic.id}`,
    email: clinic.email,
    fullName: clinic.doctorName,
    role: "owner",
    clinicId: clinic.id,
  };
  writeLocalSession(user);
  return user;
}

export interface OnboardClinicInput {
  email: string;
  password: string;
  doctorName: string;
  qualifications: string;
  regNumber: string;
  clinicName: string;
  specialty: string;
  city: string;
  phone: string;
  consultationFee: number;
}

export async function signUpAndOnboardClinic(
  input: OnboardClinicInput
): Promise<{ user: AuthSessionUser; clinic: Clinic }> {
  const baseSlug = slugifyClinicName(input.clinicName || input.doctorName);

  if (isSupabaseConfigured && supabase) {
    const { data: authData, error: authErr } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
    });
    if (authErr) throw new Error(authErr.message);
    if (!authData.user) throw new Error("Could not create account.");

    const { data: clinicId, error: rpcErr } = await supabase.rpc("onboard_clinic", {
      p_clinic_name: input.clinicName.trim(),
      p_slug: `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`,
      p_doctor_name: input.doctorName.trim(),
      p_specialty: input.specialty,
      p_city: input.city.trim(),
      p_phone: input.phone.trim(),
      p_fee: input.consultationFee,
    });
    if (rpcErr) throw new Error(rpcErr.message);

    const session: AuthSessionUser = {
      id: authData.user.id,
      email: input.email.trim(),
      fullName: input.doctorName.trim(),
      role: "owner",
      clinicId,
    };
    const clinic = await getClinicById(clinicId);
    return { user: session, clinic: clinic! };
  }

  const db = readLocalDb();
  let slug = baseSlug || `clinic-${Date.now().toString(36)}`;
  if (db.clinics.some((c) => c.slug === slug)) {
    slug = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
  }

  const newClinic: Clinic = {
    id: `clinic-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    name: input.clinicName.trim(),
    doctorName: input.doctorName.trim(),
    qualifications: input.qualifications.trim(),
    regNumber: input.regNumber.trim(),
    specialty: input.specialty,
    tagline: `${input.specialty} consultation & outpatient care`,
    bio: "",
    phone: input.phone.trim(),
    email: input.email.trim(),
    address: "",
    city: input.city.trim(),
    consultationFee: input.consultationFee || 500,
    currency: "INR",
    slotDurationMins: 15,
    workingHours: {
      start: "09:30",
      end: "19:00",
      days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    },
    isPublished: true,
    acceptingOnlineBookings: true,
    requiredFields: structuredClone(DEFAULT_CLINICAL_FIELDS),
    rxTemplates: [],
    portfolio: normalizePortfolio(),
    createdAt: new Date().toISOString(),
  };

  db.clinics.unshift(newClinic);
  writeLocalDb(db);

  const user: AuthSessionUser = {
    id: `user-${newClinic.id}`,
    email: input.email.trim(),
    fullName: input.doctorName.trim(),
    role: "owner",
    clinicId: newClinic.id,
  };
  writeLocalSession(user);
  return { user, clinic: newClinic };
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
  writeLocalSession(null);
}

// ─── Clinics & Public Directory ───────────────────────────────────────────────

export async function listPublishedClinics(): Promise<Clinic[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("clinics")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapSupabaseClinic);
  }
  return readLocalDb().clinics.filter((c) => c.isPublished);
}

export async function getClinicBySlug(slug: string): Promise<Clinic | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("clinics")
      .select("*")
      .eq("slug", slug)
      .single();
    if (error) return null;
    return mapSupabaseClinic(data);
  }
  return readLocalDb().clinics.find((c) => c.slug === slug) ?? null;
}

export async function getClinicById(id: string): Promise<Clinic | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("clinics")
      .select("*")
      .eq("id", id)
      .single();
    if (error) return null;
    return mapSupabaseClinic(data);
  }
  return readLocalDb().clinics.find((c) => c.id === id) ?? null;
}

export async function updateClinic(
  clinicId: string,
  patch: Partial<Clinic>
): Promise<Clinic> {
  if (isSupabaseConfigured && supabase) {
    const payload: Record<string, unknown> = {};
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.slug !== undefined) payload.slug = patch.slug;
    if (patch.doctorName !== undefined) payload.doctor_name = patch.doctorName;
    if (patch.qualifications !== undefined) payload.qualifications = patch.qualifications;
    if (patch.regNumber !== undefined) payload.reg_number = patch.regNumber;
    if (patch.specialty !== undefined) payload.specialty = patch.specialty;
    if (patch.tagline !== undefined) payload.tagline = patch.tagline;
    if (patch.bio !== undefined) payload.bio = patch.bio;
    if (patch.phone !== undefined) payload.phone = patch.phone;
    if (patch.email !== undefined) payload.email = patch.email;
    if (patch.address !== undefined) payload.address = patch.address;
    if (patch.city !== undefined) payload.city = patch.city;
    if (patch.consultationFee !== undefined) payload.consultation_fee = patch.consultationFee;
    if (patch.slotDurationMins !== undefined) payload.slot_duration_mins = patch.slotDurationMins;
    if (patch.workingHours !== undefined) payload.working_hours = patch.workingHours;
    if (patch.isPublished !== undefined) payload.is_published = patch.isPublished;
    if (patch.requiredFields !== undefined) payload.required_fields = patch.requiredFields;
    if (patch.rxTemplates !== undefined) payload.rx_templates = patch.rxTemplates;
    if (patch.portfolio !== undefined) payload.portfolio = patch.portfolio;

    const { data, error } = await supabase
      .from("clinics")
      .update(payload)
      .eq("id", clinicId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    window.dispatchEvent(new CustomEvent(STORE_EVENT));
    return mapSupabaseClinic(data);
  }

  const db = readLocalDb();
  const idx = db.clinics.findIndex((c) => c.id === clinicId);
  if (idx === -1) throw new Error("Clinic not found.");

  if (patch.slug) {
    const cleanSlug = slugifyClinicName(patch.slug);
    const conflict = db.clinics.some(
      (c) => c.id !== clinicId && c.slug === cleanSlug
    );
    if (conflict) {
      throw new Error("That clinic URL slug is already taken.");
    }
    patch = { ...patch, slug: cleanSlug };
  }

  const updated: Clinic = { ...db.clinics[idx], ...patch };
  db.clinics[idx] = updated;
  writeLocalDb(db);
  return updated;
}

// ─── Portfolio Assets & Custom Design Requests ────────────────────────────────

export async function uploadClinicAsset(
  clinicId: string,
  file: File,
  folder: "avatar" | "cover" | "gallery"
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (PNG, JPG, or WebP).");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image must be smaller than 5 MB.");
  }

  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${clinicId}/${folder}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("clinic-assets")
      .upload(filePath, file, { upsert: true, contentType: file.type });
    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from("clinic-assets").getPublicUrl(filePath);
    return data.publicUrl;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

export async function listPortfolioRequests(
  clinicId: string
): Promise<CustomPortfolioRequest[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("portfolio_requests")
      .select("*")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false });
    if (error) return [];
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      clinicId: String(r.clinic_id),
      contactName: String(r.contact_name ?? ""),
      contactPhone: String(r.contact_phone ?? ""),
      preferredStyle: String(r.preferred_style ?? ""),
      customDomainWanted: String(r.custom_domain_wanted ?? ""),
      requirements: String(r.requirements ?? ""),
      status: (r.status as CustomPortfolioRequest["status"]) ?? "pending",
      createdAt: String(r.created_at),
    }));
  }
  return (readLocalDb().portfolioRequests ?? []).filter(
    (r) => r.clinicId === clinicId
  );
}

export async function submitPortfolioRequest(input: {
  clinicId: string;
  currentPortfolio: ClinicPortfolio;
  contactName: string;
  contactPhone: string;
  preferredStyle: string;
  customDomainWanted: string;
  requirements: string;
}): Promise<CustomPortfolioRequest> {
  const nextPortfolio: ClinicPortfolio = {
    ...input.currentPortfolio,
    customPortfolioStatus: "requested",
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("portfolio_requests")
      .insert({
        clinic_id: input.clinicId,
        contact_name: input.contactName.trim(),
        contact_phone: input.contactPhone.trim(),
        preferred_style: input.preferredStyle.trim(),
        custom_domain_wanted: input.customDomainWanted.trim(),
        requirements: input.requirements.trim(),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    await updateClinic(input.clinicId, { portfolio: nextPortfolio });

    return {
      id: String(data.id),
      clinicId: String(data.clinic_id),
      contactName: String(data.contact_name ?? ""),
      contactPhone: String(data.contact_phone ?? ""),
      preferredStyle: String(data.preferred_style ?? ""),
      customDomainWanted: String(data.custom_domain_wanted ?? ""),
      requirements: String(data.requirements ?? ""),
      status: (data.status as CustomPortfolioRequest["status"]) ?? "pending",
      createdAt: String(data.created_at),
    };
  }

  const db = readLocalDb();
  const req: CustomPortfolioRequest = {
    id: `preq-${crypto.randomUUID().slice(0, 8)}`,
    clinicId: input.clinicId,
    contactName: input.contactName.trim(),
    contactPhone: input.contactPhone.trim(),
    preferredStyle: input.preferredStyle.trim(),
    customDomainWanted: input.customDomainWanted.trim(),
    requirements: input.requirements.trim(),
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  db.portfolioRequests = [req, ...(db.portfolioRequests ?? [])];
  const cIdx = db.clinics.findIndex((c) => c.id === input.clinicId);
  if (cIdx !== -1) {
    db.clinics[cIdx] = { ...db.clinics[cIdx], portfolio: nextPortfolio };
  }
  writeLocalDb(db);
  return req;
}

// ─── Patients ─────────────────────────────────────────────────────────────────

export async function listPatients(clinicId: string): Promise<Patient[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("patients")
      .select("*")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((p: Record<string, unknown>) => ({
      id: String(p.id),
      clinicId: String(p.clinic_id),
      fullName: `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim(),
      phone: String(p.phone ?? ""),
      email: String(p.email ?? ""),
      gender: (p.gender as Patient["gender"]) || "Other",
      age: p.date_of_birth
        ? Math.max(
            0,
            new Date().getFullYear() - new Date(String(p.date_of_birth)).getFullYear()
          )
        : null,
      dateOfBirth: String(p.date_of_birth ?? ""),
      bloodGroup: String(p.blood_group ?? ""),
      allergies: String(p.allergies ?? ""),
      notes: String(p.notes ?? ""),
      createdAt: String(p.created_at),
    }));
  }
  return readLocalDb().patients.filter((p) => p.clinicId === clinicId);
}

export async function createPatient(
  clinicId: string,
  input: Omit<Patient, "id" | "clinicId" | "createdAt">
): Promise<Patient> {
  if (isSupabaseConfigured && supabase) {
    const parts = input.fullName.trim().split(/\s+/);
    const firstName = parts[0] ?? input.fullName;
    const lastName = parts.slice(1).join(" ");
    const { data, error } = await supabase
      .from("patients")
      .insert({
        clinic_id: clinicId,
        first_name: firstName,
        last_name: lastName,
        phone: input.phone,
        email: input.email,
        gender: input.gender,
        date_of_birth: input.dateOfBirth || null,
        blood_group: input.bloodGroup,
        allergies: input.allergies,
        notes: input.notes,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      ...input,
      id: data.id,
      clinicId,
      createdAt: data.created_at,
    };
  }

  const db = readLocalDb();
  const patient: Patient = {
    ...input,
    id: `pat-${crypto.randomUUID().slice(0, 8)}`,
    clinicId,
    createdAt: new Date().toISOString(),
  };
  db.patients.unshift(patient);
  writeLocalDb(db);
  return patient;
}

// ─── Appointments & Public Booking ────────────────────────────────────────────

export async function listAppointments(clinicId: string): Promise<Appointment[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("appointments")
      .select("*")
      .eq("clinic_id", clinicId)
      .order("start_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((a: Record<string, unknown>) => ({
      id: String(a.id),
      clinicId: String(a.clinic_id ?? a.tenant_id),
      patientId: String(a.patient_id),
      patientName: String(a.patient_name ?? "Patient"),
      patientPhone: String(a.patient_phone ?? ""),
      doctorName: "",
      startAt: String(a.start_at),
      endAt: String(a.end_at),
      status: a.status as AppointmentStatus,
      bookingSource: (a.booking_source as Appointment["bookingSource"]) || "dashboard",
      reason: String(a.reason ?? ""),
      notes: String(a.notes ?? ""),
      createdAt: String(a.created_at),
    }));
  }
  return readLocalDb()
    .appointments.filter((a) => a.clinicId === clinicId)
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
}

export async function bookPublicAppointment(input: {
  clinicSlug: string;
  patientName: string;
  patientPhone: string;
  startAt: string;
  reason: string;
}): Promise<Appointment> {
  if (isSupabaseConfigured && supabase) {
    const clinic = await getClinicBySlug(input.clinicSlug);
    if (!clinic) throw new Error("Clinic not found.");
    const { data: appointmentId, error } = await supabase.rpc(
      "book_public_appointment",
      {
        p_clinic_slug: input.clinicSlug,
        p_patient_name: input.patientName.trim(),
        p_patient_phone: input.patientPhone.trim(),
        p_start_at: input.startAt,
        p_reason: input.reason.trim() || "General Consultation",
      }
    );
    if (error) throw new Error(error.message);
    return {
      id: String(appointmentId),
      clinicId: clinic.id,
      patientId: "",
      patientName: input.patientName.trim(),
      patientPhone: input.patientPhone.trim(),
      doctorName: clinic.doctorName,
      startAt: input.startAt,
      endAt: new Date(
        new Date(input.startAt).getTime() + clinic.slotDurationMins * 60_000
      ).toISOString(),
      status: "scheduled",
      bookingSource: "online",
      reason: input.reason.trim() || "General Consultation",
      notes: "",
      createdAt: new Date().toISOString(),
    };
  }

  const db = readLocalDb();
  const clinic = db.clinics.find((c) => c.slug === input.clinicSlug);
  if (!clinic) throw new Error("Clinic not found.");
  if (!clinic.acceptingOnlineBookings) {
    throw new Error("This clinic is currently paused for online bookings.");
  }

  let patient = db.patients.find(
    (p) =>
      p.clinicId === clinic.id &&
      p.phone.replace(/\s+/g, "") === input.patientPhone.replace(/\s+/g, "")
  );
  if (!patient) {
    patient = {
      id: `pat-${crypto.randomUUID().slice(0, 8)}`,
      clinicId: clinic.id,
      fullName: input.patientName.trim(),
      phone: input.patientPhone.trim(),
      email: "",
      gender: "Other",
      age: null,
      dateOfBirth: "",
      bloodGroup: "",
      allergies: "",
      notes: "Booked online",
      createdAt: new Date().toISOString(),
    };
    db.patients.unshift(patient);
  }

  const endAt = new Date(
    new Date(input.startAt).getTime() + clinic.slotDurationMins * 60_000
  ).toISOString();

  const appointment: Appointment = {
    id: `apt-${crypto.randomUUID().slice(0, 8)}`,
    clinicId: clinic.id,
    patientId: patient.id,
    patientName: patient.fullName,
    patientPhone: patient.phone,
    doctorName: clinic.doctorName,
    startAt: input.startAt,
    endAt,
    status: "scheduled",
    bookingSource: "online",
    reason: input.reason.trim() || "General Consultation",
    notes: "",
    createdAt: new Date().toISOString(),
  };

  db.appointments.push(appointment);
  writeLocalDb(db);
  return appointment;
}

export async function createDashboardAppointment(input: {
  clinicId: string;
  patientId: string;
  startAt: string;
  reason: string;
  bookingSource?: "walk_in" | "dashboard";
  addToQueue?: boolean;
}): Promise<Appointment> {
  if (isSupabaseConfigured && supabase) {
    const clinic = await getClinicById(input.clinicId);
    const { data: userData } = await supabase.auth.getUser();
    const { data: patient } = await supabase
      .from("patients")
      .select("first_name, last_name, phone")
      .eq("id", input.patientId)
      .single();

    if (!clinic || !patient) throw new Error("Clinic or patient not found.");
    const endAt = new Date(
      new Date(input.startAt).getTime() + clinic.slotDurationMins * 60_000
    ).toISOString();
    const fullName = `${patient.first_name ?? ""} ${patient.last_name ?? ""}`.trim();

    const { data, error } = await supabase
      .from("appointments")
      .insert({
        tenant_id: clinic.id,
        clinic_id: clinic.id,
        patient_id: input.patientId,
        doctor_id: userData.user?.id,
        start_at: input.startAt,
        end_at: endAt,
        status: input.addToQueue ? "checked_in" : "scheduled",
        booking_source: input.bookingSource ?? "dashboard",
        patient_name: fullName,
        patient_phone: patient.phone ?? "",
        reason: input.reason.trim() || "Consultation",
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (input.addToQueue) {
      await addPatientToQueue({
        clinicId: clinic.id,
        patientId: input.patientId,
        patientName: fullName,
        patientPhone: String(patient.phone ?? ""),
        appointmentId: data.id,
        reason: input.reason.trim() || "Consultation",
      });
    }

    return {
      id: data.id,
      clinicId: clinic.id,
      patientId: input.patientId,
      patientName: fullName,
      patientPhone: String(patient.phone ?? ""),
      doctorName: clinic.doctorName,
      startAt: data.start_at,
      endAt: data.end_at,
      status: data.status,
      bookingSource: data.booking_source,
      reason: data.reason,
      notes: "",
      createdAt: data.created_at,
    };
  }

  const db = readLocalDb();
  const clinic = db.clinics.find((c) => c.id === input.clinicId);
  const patient = db.patients.find((p) => p.id === input.patientId);
  if (!clinic || !patient) throw new Error("Clinic or patient not found.");

  const endAt = new Date(
    new Date(input.startAt).getTime() + clinic.slotDurationMins * 60_000
  ).toISOString();

  const appointment: Appointment = {
    id: `apt-${crypto.randomUUID().slice(0, 8)}`,
    clinicId: clinic.id,
    patientId: patient.id,
    patientName: patient.fullName,
    patientPhone: patient.phone,
    doctorName: clinic.doctorName,
    startAt: input.startAt,
    endAt,
    status: input.addToQueue ? "checked_in" : "scheduled",
    bookingSource: input.bookingSource ?? "dashboard",
    reason: input.reason.trim() || "Consultation",
    notes: "",
    createdAt: new Date().toISOString(),
  };

  db.appointments.push(appointment);

  if (input.addToQueue) {
    enqueueInDb(db, {
      clinicId: clinic.id,
      patientId: patient.id,
      patientName: patient.fullName,
      patientPhone: patient.phone,
      appointmentId: appointment.id,
      reason: appointment.reason,
    });
  }

  writeLocalDb(db);
  return appointment;
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: AppointmentStatus
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("appointments")
      .update({ status })
      .eq("id", appointmentId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = readLocalDb();
  const appt = db.appointments.find((a) => a.id === appointmentId);
  if (!appt) return;
  appt.status = status;
  writeLocalDb(db);
}

// ─── Queue ────────────────────────────────────────────────────────────────────

function enqueueInDb(
  db: LocalDatabase,
  input: {
    clinicId: string;
    patientId: string;
    patientName: string;
    patientPhone: string;
    appointmentId?: string;
    reason: string;
  }
): QueueItem {
  const clinicQueue = db.queue.filter((q) => q.clinicId === input.clinicId);
  const maxPos = clinicQueue.reduce((max, item) => Math.max(max, item.position), 0);
  const maxToken = clinicQueue.reduce((max, item) => Math.max(max, item.tokenNumber), 0);

  const item: QueueItem = {
    id: `q-${crypto.randomUUID().slice(0, 8)}`,
    clinicId: input.clinicId,
    tokenNumber: maxToken + 1,
    position: maxPos + 1,
    patientId: input.patientId,
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    appointmentId: input.appointmentId,
    status: "waiting",
    reason: input.reason,
    queuedAt: new Date().toISOString(),
  };
  db.queue.push(item);
  return item;
}

export async function listQueue(clinicId: string): Promise<QueueItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("queue_items")
      .select("*, patients(first_name, last_name, phone)")
      .eq("clinic_id", clinicId)
      .order("position", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((q: Record<string, unknown>) => {
      const p = q.patients as Record<string, unknown> | null;
      return {
        id: String(q.id),
        clinicId: String(q.clinic_id),
        tokenNumber: Number(q.token_number ?? q.position),
        position: Number(q.position),
        patientId: String(q.patient_id),
        patientName: p ? `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() : "Patient",
        patientPhone: p ? String(p.phone ?? "") : "",
        appointmentId: q.appointment_id ? String(q.appointment_id) : undefined,
        status: q.status as QueueStatus,
        reason: String(q.notes ?? ""),
        queuedAt: String(q.queued_at),
        calledAt: q.called_at ? String(q.called_at) : undefined,
        checkedInAt: q.checked_in_at ? String(q.checked_in_at) : undefined,
        consultationStartedAt: q.consultation_started_at
          ? String(q.consultation_started_at)
          : undefined,
        completedAt: q.completed_at ? String(q.completed_at) : undefined,
      };
    });
  }
  return readLocalDb()
    .queue.filter((q) => q.clinicId === clinicId)
    .sort((a, b) => a.position - b.position);
}

export async function addPatientToQueue(input: {
  clinicId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  appointmentId?: string;
  reason: string;
}): Promise<QueueItem> {
  if (isSupabaseConfigured && supabase) {
    const { data: existing } = await supabase
      .from("queue_items")
      .select("*")
      .eq("clinic_id", input.clinicId)
      .eq("patient_id", input.patientId)
      .not("status", "in", "(completed,cancelled,no_show)")
      .limit(1)
      .maybeSingle();

    if (existing) {
      return {
        id: existing.id,
        clinicId: existing.clinic_id,
        tokenNumber: existing.token_number ?? existing.position,
        position: existing.position,
        patientId: existing.patient_id,
        patientName: input.patientName,
        patientPhone: input.patientPhone,
        appointmentId: existing.appointment_id ?? undefined,
        status: existing.status,
        reason: existing.notes ?? input.reason,
        queuedAt: existing.queued_at,
      };
    }

    if (input.appointmentId) {
      await supabase
        .from("appointments")
        .update({ status: "checked_in" })
        .eq("id", input.appointmentId);
    }

    const { data, error } = await supabase.rpc("enqueue_patient", {
      p_clinic_id: input.clinicId,
      p_patient_id: input.patientId,
      p_appointment_id: input.appointmentId ?? null,
      p_doctor_id: null,
      p_notes: input.reason,
    });
    if (error) throw new Error(error.message);

    return {
      id: data.id,
      clinicId: data.clinic_id,
      tokenNumber: data.token_number ?? data.position,
      position: data.position,
      patientId: data.patient_id,
      patientName: input.patientName,
      patientPhone: input.patientPhone,
      appointmentId: data.appointment_id ?? undefined,
      status: data.status,
      reason: data.notes ?? input.reason,
      queuedAt: data.queued_at,
    };
  }

  const db = readLocalDb();
  const alreadyActive = db.queue.find(
    (q) =>
      q.clinicId === input.clinicId &&
      q.patientId === input.patientId &&
      !["completed", "cancelled", "no_show"].includes(q.status)
  );
  if (alreadyActive) return alreadyActive;

  if (input.appointmentId) {
    const appt = db.appointments.find((a) => a.id === input.appointmentId);
    if (appt && appt.status === "scheduled") {
      appt.status = "checked_in";
    }
  }

  const created = enqueueInDb(db, input);
  writeLocalDb(db);
  return created;
}

export async function transitionQueueStatus(
  queueId: string,
  nextStatus: QueueStatus
): Promise<QueueItem> {
  if (isSupabaseConfigured && supabase) {
    const { data: current, error: fetchErr } = await supabase
      .from("queue_items")
      .select("*, patients(first_name, last_name, phone)")
      .eq("id", queueId)
      .single();
    if (fetchErr || !current) throw new Error("Queue item not found.");

    if (!canTransition(current.status as QueueStatus, nextStatus)) {
      throw new Error(`Invalid transition from ${current.status} to ${nextStatus}`);
    }

    const now = new Date().toISOString();
    const updates: Record<string, unknown> = { status: nextStatus, updated_at: now };
    if (nextStatus === "called") updates.called_at = now;
    if (nextStatus === "checked_in") updates.checked_in_at = now;
    if (nextStatus === "consulting") updates.consultation_started_at = now;
    if (nextStatus === "completed") updates.completed_at = now;
    if (nextStatus === "cancelled") updates.cancelled_at = now;
    if (nextStatus === "no_show") updates.no_show_at = now;

    const { data: updated, error: updateErr } = await supabase
      .from("queue_items")
      .update(updates)
      .eq("id", queueId)
      .select()
      .single();
    if (updateErr) throw new Error(updateErr.message);

    if (current.appointment_id) {
      const apptStatus =
        nextStatus === "consulting"
          ? "in_consultation"
          : nextStatus === "completed" || nextStatus === "cancelled" || nextStatus === "no_show"
            ? nextStatus
            : null;
      if (apptStatus) {
        await supabase
          .from("appointments")
          .update({ status: apptStatus })
          .eq("id", current.appointment_id);
      }
    }

    const p = current.patients as Record<string, unknown> | null;
    return {
      id: updated.id,
      clinicId: updated.clinic_id,
      tokenNumber: updated.token_number ?? updated.position,
      position: updated.position,
      patientId: updated.patient_id,
      patientName: p ? `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() : "Patient",
      patientPhone: p ? String(p.phone ?? "") : "",
      appointmentId: updated.appointment_id ?? undefined,
      status: updated.status,
      reason: updated.notes ?? "",
      queuedAt: updated.queued_at,
    };
  }

  const db = readLocalDb();
  const item = db.queue.find((q) => q.id === queueId);
  if (!item) throw new Error("Queue item not found.");

  if (!canTransition(item.status, nextStatus)) {
    throw new Error(`Invalid transition from ${item.status} to ${nextStatus}`);
  }

  const now = new Date().toISOString();
  item.status = nextStatus;
  if (nextStatus === "called") item.calledAt = now;
  if (nextStatus === "checked_in") item.checkedInAt = now;
  if (nextStatus === "consulting") item.consultationStartedAt = now;
  if (nextStatus === "completed") item.completedAt = now;

  if (item.appointmentId) {
    const appt = db.appointments.find((a) => a.id === item.appointmentId);
    if (appt) {
      if (nextStatus === "consulting") appt.status = "in_consultation";
      if (nextStatus === "completed") appt.status = "completed";
      if (nextStatus === "cancelled") appt.status = "cancelled";
      if (nextStatus === "no_show") appt.status = "no_show";
    }
  }

  writeLocalDb(db);
  return item;
}

// ─── Consultations & Prescriptions ────────────────────────────────────────────

export async function listConsultations(clinicId: string): Promise<Consultation[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("consultations")
      .select("*, patients(first_name, last_name)")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((c: Record<string, unknown>) => {
      const p = c.patients as Record<string, unknown> | null;
      return {
        id: String(c.id),
        clinicId: String(c.clinic_id),
        patientId: String(c.patient_id),
        patientName: p ? `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() : "Patient",
        doctorName: "",
        appointmentId: c.appointment_id ? String(c.appointment_id) : undefined,
        queueItemId: c.queue_item_id ? String(c.queue_item_id) : undefined,
        vitals: (c.vitals as Consultation["vitals"]) ?? {
          bp: "",
          pulse: "",
          temp: "",
          weight: "",
          spo2: "",
        },
        chiefComplaint: String(c.chief_complaint ?? ""),
        symptoms: String(c.symptoms ?? ""),
        diagnosis: String(c.diagnosis ?? ""),
        prescriptions: (c.prescriptions as Consultation["prescriptions"]) ?? [],
        advice: String(c.advice ?? ""),
        followUpDate: String(c.follow_up_date ?? ""),
        customFields: (c.custom_fields as Record<string, string>) ?? {},
        lineItems: (c.line_items as Consultation["lineItems"]) ?? [],
        feeCharged: Number(c.fee_charged ?? 0),
        paymentMethod: (c.payment_method as Consultation["paymentMethod"]) || "UPI",
        paymentStatus: (c.payment_status as Consultation["paymentStatus"]) || "paid",
        createdAt: String(c.created_at),
      };
    });
  }
  return readLocalDb()
    .consultations.filter((c) => c.clinicId === clinicId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function saveConsultation(
  input: Omit<Consultation, "id" | "createdAt">
): Promise<Consultation> {
  if (isSupabaseConfigured && supabase) {
    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("consultations")
      .insert({
        clinic_id: input.clinicId,
        patient_id: input.patientId,
        doctor_id: userData.user?.id ?? null,
        appointment_id: input.appointmentId ?? null,
        queue_item_id: input.queueItemId ?? null,
        vitals: input.vitals,
        chief_complaint: input.chiefComplaint,
        symptoms: input.symptoms,
        diagnosis: input.diagnosis,
        prescriptions: input.prescriptions,
        advice: input.advice,
        follow_up_date: input.followUpDate || null,
        custom_fields: input.customFields,
        line_items: input.lineItems,
        fee_charged: input.feeCharged,
        payment_method: input.paymentMethod,
        payment_status: input.paymentStatus,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (input.queueItemId) {
      await supabase
        .from("queue_items")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", input.queueItemId);
    }
    if (input.appointmentId) {
      await supabase
        .from("appointments")
        .update({ status: "completed" })
        .eq("id", input.appointmentId);
    }

    return {
      ...input,
      id: data.id,
      createdAt: data.created_at,
    };
  }

  const db = readLocalDb();
  const consultation: Consultation = {
    ...input,
    id: `cons-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  db.consultations.unshift(consultation);

  if (input.queueItemId) {
    const q = db.queue.find((item) => item.id === input.queueItemId);
    if (q && q.status !== "completed") {
      q.status = "completed";
      q.completedAt = new Date().toISOString();
    }
  }
  if (input.appointmentId) {
    const appt = db.appointments.find((a) => a.id === input.appointmentId);
    if (appt) appt.status = "completed";
  }

  writeLocalDb(db);
  return consultation;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mapSupabaseClinic(row: Record<string, unknown>): Clinic {
  return {
    id: String(row.id),
    slug: String(row.slug ?? row.id),
    name: String(row.name ?? ""),
    doctorName: String(row.doctor_name ?? ""),
    qualifications: String(row.qualifications ?? ""),
    regNumber: String(row.reg_number ?? ""),
    specialty: String(row.specialty ?? "General Medicine"),
    tagline: String(row.tagline ?? ""),
    bio: String(row.bio ?? ""),
    phone: String(row.phone ?? ""),
    email: String(row.email ?? ""),
    address: String(row.address ?? ""),
    city: String(row.city ?? ""),
    consultationFee: Number(row.consultation_fee ?? 500),
    currency: String(row.currency ?? "INR"),
    slotDurationMins: Number(row.slot_duration_mins ?? 15),
    workingHours: (row.working_hours as Clinic["workingHours"]) ?? {
      start: "09:30",
      end: "19:00",
      days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    },
    isPublished: Boolean(row.is_published ?? true),
    acceptingOnlineBookings: Boolean(row.is_published ?? true),
    requiredFields:
      (row.required_fields as CustomClinicalField[])?.length > 0
        ? (row.required_fields as CustomClinicalField[])
        : DEFAULT_CLINICAL_FIELDS,
    rxTemplates: (row.rx_templates as RxTemplateItem[]) ?? [],
    portfolio: normalizePortfolio(row.portfolio),
    createdAt: String(row.created_at),
  };
}
