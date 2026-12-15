export type UserRole = "owner" | "doctor" | "receptionist";

export type AppointmentStatus =
  | "scheduled"
  | "checked_in"
  | "in_consultation"
  | "completed"
  | "cancelled"
  | "no_show";

export type QueueStatus =
  | "waiting"
  | "called"
  | "checked_in"
  | "consulting"
  | "completed"
  | "cancelled"
  | "no_show";

export type BookingSource = "online" | "walk_in" | "dashboard";

export type CustomFieldType = "text" | "number" | "textarea" | "select";

export interface CustomClinicalField {
  id: string;
  key: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  enabled: boolean;
  placeholder?: string;
  options?: string[];
  section: "vitals" | "clinical" | "custom";
}

export interface RxTemplateItem {
  id: string;
  name: string;
  diagnosis: string;
  advice: string;
  medicines: PrescriptionItem[];
}

export interface WorkingHours {
  start: string; // e.g. "09:30"
  end: string;   // e.g. "19:30"
  breakStart?: string;
  breakEnd?: string;
  days: string[];
  blockedDates?: string[]; // YYYY-MM-DD holidays/leave dates
}

export type PortfolioAccentPreset = "emerald" | "cyan" | "indigo" | "rose" | "amber";

export interface PortfolioServiceItem {
  id: string;
  title: string;
  description: string;
}

export interface ClinicPortfolio {
  avatarUrl: string;
  coverUrl: string;
  galleryUrls: string[];
  experienceYears: string;
  languages: string;
  highlights: string[];
  services: PortfolioServiceItem[];
  accentPreset: PortfolioAccentPreset;
  mapsUrl: string;
  websiteUrl: string;
  instagramUrl: string;
  customPortfolioStatus: "none" | "requested" | "custom_active";
}

export interface CustomPortfolioRequest {
  id: string;
  clinicId: string;
  contactName: string;
  contactPhone: string;
  preferredStyle: string;
  customDomainWanted: string;
  requirements: string;
  status: "pending" | "in_progress" | "completed";
  createdAt: string;
}

export interface Clinic {
  id: string;
  slug: string;
  name: string;
  doctorName: string;
  qualifications: string;
  regNumber: string;
  specialty: string;
  tagline: string;
  bio: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  consultationFee: number;
  currency: string;
  slotDurationMins: number;
  workingHours: WorkingHours;
  isPublished: boolean;
  acceptingOnlineBookings: boolean;
  requiredFields: CustomClinicalField[];
  rxTemplates: RxTemplateItem[];
  portfolio?: ClinicPortfolio;
  createdAt: string;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  clinicId: string;
}

export interface Patient {
  id: string;
  clinicId: string;
  fullName: string;
  phone: string;
  email: string;
  gender: "Male" | "Female" | "Other";
  age: number | null;
  dateOfBirth: string;
  bloodGroup: string;
  allergies: string;
  notes: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  clinicId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  doctorName: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  bookingSource: BookingSource;
  reason: string;
  notes: string;
  createdAt: string;
}

export interface QueueItem {
  id: string;
  clinicId: string;
  tokenNumber: number;
  position: number;
  patientId: string;
  patientName: string;
  patientPhone: string;
  appointmentId?: string;
  status: QueueStatus;
  reason: string;
  queuedAt: string;
  calledAt?: string;
  checkedInAt?: string;
  consultationStartedAt?: string;
  completedAt?: string;
}

export interface Vitals {
  bp: string;
  pulse: string;
  temp: string;
  weight: string;
  spo2: string;
}

export interface PrescriptionItem {
  id: string;
  medicine: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface BillingLineItem {
  id: string;
  label: string;
  amount: number;
}

export interface Consultation {
  id: string;
  clinicId: string;
  patientId: string;
  patientName: string;
  doctorName: string;
  appointmentId?: string;
  queueItemId?: string;
  vitals: Vitals;
  chiefComplaint: string;
  symptoms: string;
  diagnosis: string;
  prescriptions: PrescriptionItem[];
  advice: string;
  followUpDate: string;
  customFields: Record<string, string>;
  lineItems: BillingLineItem[];
  feeCharged: number;
  paymentMethod: "UPI" | "Cash" | "Card";
  paymentStatus: "paid" | "pending";
  createdAt: string;
}
