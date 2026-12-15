import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Lock,
  MapPin,
  MessageCircle,
  Mic,
  Receipt,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Stethoscope,
  Tv,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { BioTelemetryCanvas } from "@/components/BioTelemetryCanvas";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseClinicalShorthand } from "@/lib/ai-scribe";
import {
  listAppointments,
  listPublishedClinics,
  signInDemoClinic,
  subscribeStore,
} from "@/lib/calcuhealth-store";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatFee, generateDaySlots } from "@/lib/slots";
import type { Appointment, Clinic } from "@/types/calcuhealth";
import { toast } from "sonner";

type SuiteTab = "scribe" | "rx-fields" | "queue" | "billing";

const SUITE_FEATURES: {
  id: SuiteTab;
  tag: string;
  title: string;
  subtitle: string;
  bullets: string[];
  mockHeader: string;
  mockRows: { label: string; value: string; accent?: string }[];
}[] = [
  {
    id: "scribe",
    tag: "01 // VOICE & SHORTHAND",
    title: "AI Smart Scribe & DocAssist Brief",
    subtitle:
      "Dictate with your browser mic or type rapid clinical shorthand. CalcuHEALTH structures vitals, diagnosis, and medications in real time—plus summarizes every patient's past history before they walk in.",
    bullets: [
      "Built-in browser voice dictation (zero external API fees)",
      "Instant DocAssist allergy & previous BP alert banner",
      "30+ pre-loaded OPD medicines with dosage auto-fill",
    ],
    mockHeader: "DOCASSIST // LIVE CONSULTATION BRIEF",
    mockRows: [
      { label: "Patient Context", value: "Vikram Malhotra · 54y M · 4 prior visits" },
      { label: "Allergy Alert", value: "Penicillin (Flagged Red)", accent: "text-rose-400" },
      { label: "Previous Vitals", value: "BP 134/84 · HR 78 · SpO₂ 98%" },
      { label: "Parsed Rx Draft", value: "Tab. Telmisartan 40mg · 1-0-0 · 30d", accent: "text-emerald-300" },
    ],
  },
  {
    id: "rx-fields",
    tag: "02 // CUSTOMIZABLE EMR",
    title: "Doctor-Defined Required Fields & Rx Templates",
    subtitle:
      "Every specialty works differently. Toggle which vitals are mandatory, add custom clinical fields (Tooth #, LMP, HbA1c, Lesion Site), and save 1-click Rx templates.",
    bullets: [
      "Enable/disable or require any vital or clinical note field",
      "Create unlimited specialty-specific custom fields",
      "1-click printable & WhatsApp-ready PDF prescriptions",
    ],
    mockHeader: "FIELDS STUDIO // CONFIGURED RULES",
    mockRows: [
      { label: "Blood Pressure (mmHg)", value: "VISIBLE · MANDATORY", accent: "text-emerald-300" },
      { label: "Chief Complaint", value: "VISIBLE · MANDATORY", accent: "text-emerald-300" },
      { label: "Tooth Number / Quadrant", value: "CUSTOM · DENTAL", accent: "text-cyan-300" },
      { label: "Template: Viral URI", value: "2 meds + saline advice ready" },
    ],
  },
  {
    id: "queue",
    tag: "03 // REALTIME QMS",
    title: "Unified Walk-In + Online Token Queue & Lobby TV",
    subtitle:
      "Eliminate crowded waiting rooms. Online slots and walk-in tokens merge into one live queue with elapsed wait timers, 1-click Call Next, and a dedicated Lobby TV screen.",
    bullets: [
      "Live `/queue/your-clinic` waiting-room display link",
      "1-click WhatsApp 'Your turn is next' turn alert",
      "Consistent token status transitions for reception & doctor",
    ],
    mockHeader: "QUEUE ENGINE // LIVE OPD FLOW",
    mockRows: [
      { label: "In Consultation", value: "Token #01 · Riya Deshmukh", accent: "text-emerald-300" },
      { label: "Checked In", value: "Token #02 · Vikram M. (8m wait)" },
      { label: "Waiting Online", value: "Token #03 · Ananya Iyer (14m wait)" },
      { label: "Lobby TV Sync", value: "Realtime · Est. Wait ~15 mins", accent: "text-cyan-300" },
    ],
  },
  {
    id: "billing",
    tag: "04 // BILLING & RETENTION",
    title: "Itemized Receipts, Patient Timeline & Repeat Rx",
    subtitle:
      "Add consultation fees plus ECG, nebulization, dressing, or lab charges in seconds. Track UPI/Cash/Card collections and repeat any patient's last prescription in 1 click.",
    bullets: [
      "Itemized consultation + procedure billing & PDF receipt",
      "Full chronological patient timeline with vitals history",
      "1-click Repeat Last Rx for chronic follow-ups",
    ],
    mockHeader: "BILLING & TIMELINE // EXAMPLE",
    mockRows: [
      { label: "Consultation + ECG", value: "Itemized Line Items Ready", accent: "text-emerald-300" },
      { label: "Payment Mode", value: "UPI · Cash · Card Tracking" },
      { label: "Repeat Rx Action", value: "Clone previous medicines in 1 click" },
      { label: "WhatsApp Receipt", value: "Formatted summary ready to send", accent: "text-cyan-300" },
    ],
  },
];

const SPECIALTY_SUITES = [
  {
    name: "General Physician",
    color: "from-emerald-400 to-cyan-400",
    glow: "hover:border-emerald-400/50 hover:shadow-[0_20px_50px_-15px_rgba(52,211,153,0.28)]",
    iconColor: "text-emerald-400",
    fields: ["BP & Temp Required", "SpO₂", "Viral URI & Gastritis Templates"],
    sampleDx: "Acute Viral Pharyngitis · Type 2 DM Review",
  },
  {
    name: "Dentistry",
    color: "from-cyan-400 to-sky-500",
    glow: "hover:border-cyan-400/50 hover:shadow-[0_20px_50px_-15px_rgba(34,211,238,0.28)]",
    iconColor: "text-cyan-400",
    fields: ["Tooth # / Quadrant", "Procedure Charge", "Post-Extraction Care"],
    sampleDx: "Acute Apical Periodontitis · RCT Sitting 1",
  },
  {
    name: "Pediatrics",
    color: "from-amber-400 to-orange-500",
    glow: "hover:border-amber-400/50 hover:shadow-[0_20px_50px_-15px_rgba(251,191,36,0.28)]",
    iconColor: "text-amber-400",
    fields: ["Weight (kg) Required", "Temp (°F)", "Weight-Based Syrup Dosing"],
    sampleDx: "Acute Otitis Media · Immunization Check",
  },
  {
    name: "Dermatology",
    color: "from-pink-400 to-rose-500",
    glow: "hover:border-pink-400/50 hover:shadow-[0_20px_50px_-15px_rgba(244,114,182,0.28)]",
    iconColor: "text-pink-400",
    fields: ["Lesion / Skin Area", "Topical Regimen", "Follow-Up Photo Note"],
    sampleDx: "Acne Vulgaris Grade II · Melasma Protocol",
  },
  {
    name: "Gynecology",
    color: "from-violet-400 to-fuchsia-500",
    glow: "hover:border-fuchsia-400/50 hover:shadow-[0_20px_50px_-15px_rgba(217,70,239,0.28)]",
    iconColor: "text-fuchsia-400",
    fields: ["LMP / Gestational Week", "BP & Weight", "Antenatal Checklist"],
    sampleDx: "PCOS Metabolic Plan · 14w ANC Review",
  },
  {
    name: "Orthopedics",
    color: "from-indigo-400 to-cyan-400",
    glow: "hover:border-indigo-400/50 hover:shadow-[0_20px_50px_-15px_rgba(129,140,248,0.28)]",
    iconColor: "text-indigo-400",
    fields: ["Joint / Pain Score", "Physio Advice", "X-Ray / MRI Follow-Up"],
    sampleDx: "Lumbar Strain · Grade I Medial Meniscus",
  },
];

const COMPARISON_ROWS = [
  {
    feature: "Clinic Web Portfolio & Brand Presence",
    legacy: "Basic directory listing with generic layout",
    calcuhealth: "Dedicated personal clinic portfolio + custom option",
  },
  {
    feature: "Online Appointment Booking",
    legacy: "Locked behind higher tiers or forced marketplace",
    calcuhealth: "Included direct booking link (/c/your-clinic)",
  },
  {
    feature: "Custom Required Clinical Fields",
    legacy: "Fixed forms across all specialties",
    calcuhealth: "Configurable vitals, notes & custom fields per doctor",
  },
  {
    feature: "Voice & Shorthand Clinical Note Helper",
    legacy: "Often missing or extra add-on",
    calcuhealth: "Built-in browser mic dictation + shorthand parser",
  },
  {
    feature: "Patient App Download Required",
    legacy: "Often pushes patients to install an app",
    calcuhealth: "Works in mobile browser + WhatsApp link sharing",
  },
  {
    feature: "Data Ownership & Tenant Isolation",
    legacy: "Closed vendor lock-in",
    calcuhealth: "PostgreSQL Row-Level Security per clinic",
  },
];

const PORTFOLIO_OFFERINGS = [
  {
    badge: "DEFAULT EXPERIENCE",
    title: "Self-Serve Clinic Portfolio",
    subtitle:
      "Included for every practice that creates a workspace on CalcuHEALTH.",
    points: [
      "Upload doctor portrait, clinic cover photo & clinic gallery",
      "Showcase qualifications, years of experience, languages & treatments",
      "Select a clean theme palette & share your /c/your-clinic link",
      "Integrated slot booking, waiting-room TV (/queue/your-clinic) & dashboard",
    ],
    ctaLabel: "Create Your Clinic Portfolio",
    ctaTo: "/signup",
    accent: "border-cyan-400/35 bg-[#070b14]",
  },
  {
    badge: "PREMIUM SERVICE",
    title: "Personalized Clinic Dashboard & Portfolio",
    subtitle:
      "Need a custom-tailored design, custom domain setup, or workflow built specifically for your clinic?",
    points: [
      "Bespoke portfolio layout crafted around your specialty & brand",
      "Personalized dashboard modules & specialty prescription templates",
      "Custom domain onboarding & hands-on setup assistance",
      "Request directly from your Clinic Portfolio settings anytime",
    ],
    ctaLabel: "Sign In to Request Custom Build",
    ctaTo: "/login",
    accent: "border-fuchsia-400/40 bg-gradient-to-b from-[#110a1f] to-[#070a12]",
  },
];

const FAQS = [
  {
    q: "What does every clinic get with CalcuHEALTH?",
    a: "Every practice gets a personal clinic portfolio page (/c/your-clinic) with photos, services, credentials, online slot booking, a live waiting-room display (/queue/your-clinic), and a doctor cockpit for appointments, queue tokens, prescriptions, and receipts.",
  },
  {
    q: "Can doctors upload their own photos, bio, and treatments?",
    a: "Yes. Inside the Clinic Portfolio tab of the dashboard, you can upload your doctor portrait, cover banner, and clinic interior photos, add services/treatments, set your accent theme, and update everything live.",
  },
  {
    q: "What is the Personalized Clinic Portfolio premium option?",
    a: "While every doctor gets our standard portfolio and dashboard automatically, clinics that want a custom-designed portfolio layout, custom domain, or tailored practice dashboard can submit a personalized build request inside their dashboard.",
  },
  {
    q: "Can doctors choose which fields are required during consultations?",
    a: "Yes. Inside Clinic & Fields Settings, doctors can toggle any vital or clinical field on or off, mark fields mandatory, and create custom specialty fields.",
  },
  {
    q: "Do patients need to install an app to book or check the queue?",
    a: "No. Patients book directly from your clinic portfolio link in any mobile browser and can view live waiting-room tokens from their phone.",
  },
  {
    q: "How is clinic data kept separate?",
    a: "All clinic data in Supabase (clinics, profiles, patients, appointments, queue_items, consultations, audit_logs) is scoped by clinic_id and protected with PostgreSQL Row-Level Security (RLS).",
  },
];

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function LandingDirectoryPage() {
  const navigate = useNavigate();
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState<string>("");
  const [clinicAppts, setClinicAppts] = useState<Appointment[]>([]);
  const [query, setQuery] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("All");
  const [loadingDemo, setLoadingDemo] = useState(false);

  const [activeSuite, setActiveSuite] = useState<SuiteTab>("scribe");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState(
    "BP 126/80 pulse 84 temp 100.8F fever sore throat, viral pharyngitis, para 650 sos, cetirizine"
  );

  useEffect(() => {
    const load = () => {
      listPublishedClinics()
        .then((list) => {
          setClinics(list);
          if (list.length > 0 && !selectedClinicId) {
            setSelectedClinicId(list[0].id);
          }
        })
        .catch(console.error);
    };
    load();
    return subscribeStore(load);
  }, [selectedClinicId]);

  const specialties = useMemo(() => {
    const set = new Set(clinics.map((c) => c.specialty).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [clinics]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clinics.filter((c) => {
      const matchesSpec =
        selectedSpecialty === "All" || c.specialty === selectedSpecialty;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.doctorName.toLowerCase().includes(q) ||
        c.specialty.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q);
      return matchesSpec && matchesQuery;
    });
  }, [clinics, query, selectedSpecialty]);

  const activeClinic =
    filtered.find((c) => c.id === selectedClinicId) ?? filtered[0] ?? clinics[0] ?? null;

  useEffect(() => {
    if (!activeClinic) return;
    listAppointments(activeClinic.id).then(setClinicAppts).catch(console.error);
  }, [activeClinic]);

  const activeSlots = useMemo(() => {
    if (!activeClinic) return [];
    return generateDaySlots(
      todayStr(),
      activeClinic.workingHours,
      activeClinic.slotDurationMins,
      clinicAppts
    ).slice(0, 6);
  }, [activeClinic, clinicAppts]);

  const liveAiParsed = useMemo(() => parseClinicalShorthand(aiInput), [aiInput]);
  const currentSuite =
    SUITE_FEATURES.find((s) => s.id === activeSuite) ?? SUITE_FEATURES[0];

  const handleTryDemo = async () => {
    setLoadingDemo(true);
    try {
      await signInDemoClinic("clinic-mehta");
      toast.success("Cockpit unlocked — Dr. Arjun Mehta");
      navigate("/dashboard");
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020306] text-white">
      {/* Top Bar */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-[#020306]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-10">
          <BrandMark />

          <nav className="hidden items-center gap-8 font-telemetry text-[11px] uppercase tracking-[0.2em] text-white/60 lg:flex">
            <a href="#suite" className="transition-colors hover:text-white">
              Platform
            </a>
            <a href="#specialties" className="transition-colors hover:text-white">
              Specialties
            </a>
            <a href="#directory" className="transition-colors hover:text-white">
              Live Clinics
            </a>
            <a href="#compare" className="transition-colors hover:text-white">
              vs Legacy
            </a>
            <Link to="/login" className="transition-colors hover:text-white">
              Doctor Sign In
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              size="sm"
              className="btn-prism h-9 rounded-full border-0 px-5 font-telemetry text-[11px] font-semibold uppercase tracking-[0.14em] text-white"
              asChild
            >
              <Link to="/signup">Request Access</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* STAGE 1: Balanced Above-The-Fold Kinetic Hero */}
      <section className="relative flex min-h-[92vh] items-center overflow-hidden bg-[#020306] pt-20 pb-12">
        <div className="absolute inset-0 z-0">
          <BioTelemetryCanvas />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-full bg-gradient-to-r from-[#020306]/95 via-[#020306]/55 to-transparent lg:w-3/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-t from-[#020306] to-transparent"
        />

        <div className="relative z-20 mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-10 px-5 sm:px-10 lg:grid-cols-12">
          {/* Left Hero Copy (Immediately visible above the fold) */}
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1 font-telemetry text-[10px] uppercase tracking-[0.2em] text-cyan-300">
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
              CLINIC PORTFOLIO &amp; PRACTICE PLATFORM FOR DOCTORS
            </div>

            <h1 className="text-5xl font-bold leading-[0.96] tracking-[-0.04em] text-white sm:text-6xl xl:text-[4.6rem]">
              Your clinic&apos;s digital{" "}
              <span className="font-editorial text-prism font-normal italic">
                presence, unified.
              </span>
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
              Give your practice a personal clinic portfolio with photos,
              treatments, online slot booking, live waiting-room token queues,
              voice &amp; shorthand notes, customizable fields, and itemized
              receipts—all from one dashboard.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                className="btn-prism h-11 rounded-full border-0 px-7 font-telemetry text-xs font-semibold uppercase tracking-[0.14em] text-white"
                asChild
              >
                <Link to="/signup">
                  Launch Your Clinic Portfolio
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>

              {isSupabaseConfigured ? (
                <Button
                  size="lg"
                  variant="outline"
                  className="h-11 rounded-full border-white/20 bg-white/[0.05] px-6 font-telemetry text-xs uppercase tracking-[0.14em] text-white backdrop-blur-md hover:bg-white/10"
                  asChild
                >
                  <Link to="/login">
                    Doctor Sign In
                    <ArrowUpRight className="ml-2 h-3.5 w-3.5 text-cyan-300" />
                  </Link>
                </Button>
              ) : (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={handleTryDemo}
                  disabled={loadingDemo}
                  className="h-11 rounded-full border-white/20 bg-white/[0.05] px-6 font-telemetry text-xs uppercase tracking-[0.14em] text-white backdrop-blur-md hover:bg-white/10"
                >
                  {loadingDemo ? "Opening..." : "Open Local Sandbox"}
                  <ArrowUpRight className="ml-2 h-3.5 w-3.5 text-cyan-300" />
                </Button>
              )}
            </div>

            {/* Realistic Platform Highlights */}
            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
              <div>
                <p className="tabular-nums text-2xl font-bold text-white">Portfolio</p>
                <p className="text-xs text-white/55">Photos, bio &amp; treatments</p>
              </div>
              <div>
                <p className="tabular-nums text-2xl font-bold text-emerald-400">
                  {clinics.length} {clinics.length === 1 ? "Clinic" : "Clinics"}
                </p>
                <p className="text-xs text-white/55">Published in live directory</p>
              </div>
              <div>
                <p className="tabular-nums text-2xl font-bold text-cyan-300">Live QMS</p>
                <p className="text-xs text-white/55">Booking, Queue TV &amp; Rx</p>
              </div>
            </div>
          </div>

          {/* Right Foreground Live AI Pill / Sandbox */}
          <div className="flex flex-col items-start justify-end gap-3 lg:col-span-6 lg:items-end lg:self-end">
            {aiOpen && (
              <div className="hud-frame w-full max-w-md rounded-2xl border border-cyan-400/35 bg-[#060913]/92 p-4 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span className="font-telemetry flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-cyan-300">
                    <Sparkles className="h-3 w-3" />
                    LIVE AI SCRIBE SANDBOX
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiOpen(false)}
                    className="text-white/50 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  className="mt-2.5 h-9 border-white/15 bg-black/50 font-telemetry text-xs text-white"
                  placeholder="Type shorthand: BP 120/80 fever para 650..."
                />
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                    <p className="font-telemetry text-[9px] text-white/45">VITALS</p>
                    <p className="tabular-nums mt-0.5 text-emerald-300">
                      {liveAiParsed.vitals.bp || "—"} ·{" "}
                      {liveAiParsed.vitals.temp ? `${liveAiParsed.vitals.temp}°F` : "—"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                    <p className="font-telemetry text-[9px] text-white/45">DIAGNOSIS</p>
                    <p className="mt-0.5 truncate text-white">
                      {liveAiParsed.diagnosis || "Ready to parse"}
                    </p>
                  </div>
                </div>
                {liveAiParsed.prescriptions.length > 0 && (
                  <p className="font-telemetry mt-2 text-[11px] text-cyan-200">
                    Rx ({liveAiParsed.prescriptions.length}):{" "}
                    {liveAiParsed.prescriptions.map((m) => m.medicine).join(" + ")}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setAiOpen((v) => !v)}
              className="group flex items-center gap-3 rounded-full border border-cyan-400/35 bg-[#060913]/85 px-5 py-2.5 backdrop-blur-xl transition-all hover:border-cyan-300 hover:bg-cyan-400/10"
            >
              <Wand2 className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-telemetry text-[11px] uppercase tracking-[0.18em] text-white">
                {aiOpen ? "Hide AI Scribe Sandbox" : "Test Live AI Scribe Here"}
              </span>
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            </button>
          </div>
        </div>
      </section>

      {/* Live Capability Strip */}
      <div className="border-y border-white/[0.07] bg-[#06080f] py-4">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 font-telemetry text-[11px] uppercase tracking-[0.16em] text-white/55 sm:px-10">
          <span className="flex items-center gap-2">
            <Mic className="h-3.5 w-3.5 text-cyan-400" />
            Voice-to-Rx Dictation
          </span>
          <span className="flex items-center gap-2">
            <Sliders className="h-3.5 w-3.5 text-emerald-400" />
            Custom Required Fields
          </span>
          <span className="flex items-center gap-2">
            <Tv className="h-3.5 w-3.5 text-violet-400" />
            Live Waiting Room TV
          </span>
          <span className="flex items-center gap-2">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
            1-Click WhatsApp Turn Alerts
          </span>
          <span className="flex items-center gap-2">
            <Receipt className="h-3.5 w-3.5 text-amber-300" />
            Itemized Billing &amp; Rx PDF
          </span>
        </div>
      </div>

      {/* STAGE 2: Interactive 4-Pillar Platform Suite (Rich Deep Dive) */}
      <section id="suite" className="bg-[#03050a] bg-void-grid py-20">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
          <div className="max-w-2xl">
            <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-cyan-400">
              PLATFORM CAPABILITIES // CORE MODULES
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
              Everything your practice needs,{" "}
              <span className="font-editorial font-normal italic text-emerald-300">
                without the enterprise clutter.
              </span>
            </h2>
          </div>

          {/* Suite Tabs */}
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-5">
              {SUITE_FEATURES.map((item) => {
                const active = item.id === activeSuite;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSuite(item.id)}
                    className={`w-full rounded-2xl border p-5 text-left transition-all ${
                      active
                        ? "border-cyan-400/50 bg-[#080d18] shadow-lg shadow-cyan-950/30"
                        : "border-white/[0.07] bg-white/[0.02] hover:border-white/20"
                    }`}
                  >
                    <p className="font-telemetry text-[10px] uppercase tracking-[0.18em] text-cyan-400">
                      {item.tag}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-white">
                      {item.title}
                    </h3>
                  </button>
                );
              })}
            </div>

            {/* Active Suite Deep View */}
            <div className="hud-frame flex flex-col justify-between rounded-3xl border border-white/10 bg-[#070b14] p-7 sm:p-9 lg:col-span-7">
              <div>
                <span className="font-telemetry text-[11px] uppercase tracking-[0.2em] text-emerald-400">
                  {currentSuite.tag}
                </span>
                <h3 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  {currentSuite.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">
                  {currentSuite.subtitle}
                </p>

                <ul className="mt-5 space-y-2 text-sm text-white/85">
                  {currentSuite.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 rounded-2xl border border-white/10 bg-[#03050a] p-5">
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                  <span className="font-telemetry text-[10px] tracking-[0.16em] text-cyan-300">
                    {currentSuite.mockHeader}
                  </span>
                  <span className="font-telemetry text-[10px] text-emerald-400">
                    LIVE READY
                  </span>
                </div>
                <div className="mt-3 divide-y divide-white/[0.06] text-xs">
                  {currentSuite.mockRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-4 py-2.5"
                    >
                      <span className="text-white/55">{row.label}</span>
                      <span
                        className={`font-telemetry text-right font-medium ${
                          row.accent ?? "text-white"
                        }`}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 3: Specialty-Ready Clinical Workflows */}
      <section
        id="specialties"
        className="border-t border-white/[0.07] bg-[#020306] py-20"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-violet-400">
                BUILT FOR EVERY PRACTICE
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
                Adaptive templates across 6+ specialties
              </h2>
            </div>
            <p className="max-w-md text-sm text-white/60">
              Start with smart defaults for your specialty and customize every
              clinical field inside your dashboard settings.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SPECIALTY_SUITES.map((sp) => (
              <div
                key={sp.name}
                className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#080716] p-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 ${sp.glow}`}
              >
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${sp.color} opacity-80`} />
                <div className="flex items-center justify-between">
                  <Stethoscope className={`h-5 w-5 ${sp.iconColor}`} />
                  <Badge
                    variant="outline"
                    className="border-white/15 font-telemetry text-[10px] text-white/70"
                  >
                    CONFIGURABLE
                  </Badge>
                </div>
                <h3 className="mt-4 text-lg font-semibold">{sp.name}</h3>
                <p className="mt-1 text-xs text-white/50">{sp.sampleDx}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {sp.fields.map((f) => (
                    <span
                      key={f}
                      className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/75"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STAGE 4: Split-Stage Live Clinic Directory + Interactive Phone Frame */}
      <section
        id="directory"
        className="border-t border-white/[0.07] bg-[#04060c] bg-void-grid py-24"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            {/* Left: Searchable Clinic Directory */}
            <div className="space-y-6 lg:col-span-7">
              <div>
                <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-cyan-400">
                  LIVE NETWORK // {clinics.length} PUBLISHED PRACTICES
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
                  Every clinic gets a{" "}
                  <span className="font-editorial font-normal italic text-emerald-300">
                    living storefront.
                  </span>
                </h2>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter by doctor, clinic, or city..."
                    className="h-10 rounded-full border-white/15 bg-white/[0.03] pl-10 text-white placeholder:text-white/40"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {specialties.map((spec) => (
                    <button
                      key={spec}
                      onClick={() => setSelectedSpecialty(spec)}
                      className={`rounded-full border px-3 py-1 font-telemetry text-[10px] uppercase tracking-[0.12em] transition-all ${
                        selectedSpecialty === spec
                          ? "border-cyan-400 bg-cyan-400 font-semibold text-[#030407]"
                          : "border-white/10 bg-white/[0.02] text-white/60 hover:text-white"
                      }`}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {filtered.length === 0 ? (
                  <div className="space-y-3 py-10 text-center">
                    <p className="text-sm text-white/65">
                      {clinics.length === 0
                        ? "No clinics have published their portfolio yet. Register your practice to launch the first live clinic page."
                        : `No clinics matched “${query}”.`}
                    </p>
                    {clinics.length === 0 && (
                      <Button size="sm" className="btn-prism rounded-full border-0 text-white" asChild>
                        <Link to="/signup">Create Clinic Portfolio</Link>
                      </Button>
                    )}
                  </div>
                ) : (
                  filtered.map((clinic, idx) => {
                    const isSelected = activeClinic?.id === clinic.id;
                    return (
                      <div
                        key={clinic.id}
                        onMouseEnter={() => setSelectedClinicId(clinic.id)}
                        onClick={() => setSelectedClinicId(clinic.id)}
                        className={`group flex cursor-pointer flex-col justify-between gap-4 py-4 transition-all sm:flex-row sm:items-center ${
                          isSelected ? "pl-3" : "opacity-75 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <span className="font-telemetry mt-1 text-xs text-cyan-400">
                            0{idx + 1}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-semibold tracking-tight text-white">
                                {clinic.doctorName}
                              </h3>
                              <ShieldCheck className="h-4 w-4 text-emerald-400" />
                              {isSelected && (
                                <span className="font-telemetry rounded-full bg-cyan-400/15 px-2 py-0.5 text-[9px] text-cyan-300">
                                  PREVIEWING
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-white/60">
                              {clinic.name} · {clinic.specialty} · {clinic.city}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 self-end sm:self-center">
                          <span className="tabular-nums font-telemetry text-sm font-semibold text-emerald-300">
                            {formatFee(clinic.consultationFee, clinic.currency)}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full border-white/15 bg-transparent text-xs text-white hover:border-cyan-300 hover:bg-cyan-400/10"
                            asChild
                          >
                            <Link to={`/c/${clinic.slug}`}>
                              Book
                              <ArrowUpRight className="ml-1 h-3 w-3" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right: Floating Interactive Mobile Clinic Preview */}
            <div className="flex justify-center lg:col-span-5">
              {activeClinic ? (
                <div className="animate-float-slow relative w-full max-w-[370px] rounded-[2.6rem] border border-fuchsia-400/30 bg-[#090717] p-3 shadow-[0_25px_80px_-15px_rgba(168,85,247,0.4)]">
                  <div className="mx-auto mb-3 h-5 w-24 rounded-full bg-black" />

                  <div className="space-y-4 rounded-[2rem] border border-white/[0.06] bg-gradient-to-b from-[#0b101d] to-[#05070c] p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-telemetry text-[10px] text-cyan-300">
                        /c/{activeClinic.slug}
                      </span>
                      <span className="flex items-center gap-1 font-telemetry text-[10px] text-emerald-400">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        LIVE
                      </span>
                    </div>

                    <div>
                      <p className="font-telemetry text-[10px] uppercase tracking-wider text-white/50">
                        {activeClinic.specialty}
                      </p>
                      <h4 className="mt-1 text-xl font-bold text-white">
                        {activeClinic.doctorName}
                      </h4>
                      <p className="text-xs text-white/60">
                        {activeClinic.qualifications}
                      </p>
                      <p className="font-editorial mt-2 text-lg italic leading-snug text-cyan-200">
                        &ldquo;{activeClinic.tagline || activeClinic.name}&rdquo;
                      </p>
                    </div>

                    <div className="space-y-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-[11px] text-white/65">
                      <div className="flex items-center justify-between">
                        <span>Consultation Fee</span>
                        <span className="tabular-nums font-semibold text-emerald-300">
                          {formatFee(
                            activeClinic.consultationFee,
                            activeClinic.currency
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-cyan-400" />
                        <span className="truncate">{activeClinic.city || "Online / Local"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3 w-3 text-cyan-400" />
                        <span className="tabular-nums">
                          {activeClinic.workingHours.start} –{" "}
                          {activeClinic.workingHours.end}
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="font-telemetry mb-2 text-[10px] uppercase tracking-wider text-white/45">
                        NEXT SLOTS TODAY
                      </p>
                      {activeSlots.length === 0 ? (
                        <p className="text-xs text-white/45">
                          Check upcoming dates on the clinic portfolio.
                        </p>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5">
                          {activeSlots.map((slot) => (
                            <Link
                              key={slot.isoStart}
                              to={`/c/${activeClinic.slug}`}
                              className={`tabular-nums rounded-lg border py-1.5 text-center text-[11px] font-medium transition-colors ${
                                slot.booked
                                  ? "border-white/5 bg-white/[0.02] text-white/25 line-through"
                                  : "border-white/15 bg-white/[0.04] text-white hover:border-cyan-400 hover:bg-cyan-400/15"
                              }`}
                            >
                              {slot.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <Button
                        size="sm"
                        className="flex-1 rounded-full bg-white text-xs font-semibold text-[#030407] hover:bg-cyan-300"
                        asChild
                      >
                        <Link to={`/c/${activeClinic.slug}`}>
                          <CalendarCheck className="mr-1.5 h-3.5 w-3.5" />
                          View Portfolio &amp; Book
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full border-white/15 bg-transparent text-xs text-white hover:bg-white/10"
                        asChild
                      >
                        <Link to={`/queue/${activeClinic.slug}`}>
                          <Tv className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="hud-frame w-full max-w-[370px] rounded-[2rem] border border-cyan-400/25 bg-[#080c17] p-6 text-left">
                  <span className="font-telemetry text-[10px] uppercase tracking-[0.2em] text-cyan-300">
                    PORTFOLIO PREVIEW // /C/YOUR-CLINIC
                  </span>
                  <h4 className="mt-3 text-xl font-bold text-white">
                    Your Personal Clinic Portfolio
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-white/65">
                    Add your portrait, clinic photos, qualifications, treatment list,
                    timings, and gallery inside your dashboard to publish your
                    living clinic page here.
                  </p>
                  <div className="mt-5 space-y-2 rounded-xl border border-white/10 bg-black/30 p-3.5 text-xs text-white/75">
                    <p className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Doctor portrait &amp; clinic cover photo
                    </p>
                    <p className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Treatments &amp; clinic photo gallery
                    </p>
                    <p className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Direct slot booking &amp; live Queue TV
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="btn-prism mt-5 w-full rounded-full border-0 text-xs font-semibold text-white"
                    asChild
                  >
                    <Link to="/signup">Publish Your Clinic Page</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 5: Comparison vs Legacy + Portfolio Offerings */}
      <section id="compare" className="border-t border-white/[0.07] bg-[#020306] py-20">
        <div className="mx-auto max-w-[1440px] space-y-20 px-5 sm:px-10">
          <div>
            <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-amber-300">
              PRACTICE PRESENCE &amp; CONTROL
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
              Why independent doctors choose CalcuHEALTH
            </h2>

            <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#070a12]">
              <div className="grid grid-cols-3 border-b border-white/10 bg-white/[0.03] px-6 py-4 font-telemetry text-[11px] uppercase tracking-[0.16em] text-white/60">
                <span>Capability</span>
                <span>Conventional Portals</span>
                <span className="text-emerald-300">CalcuHEALTH</span>
              </div>
              <div className="divide-y divide-white/[0.07]">
                {COMPARISON_ROWS.map((row) => (
                  <div
                    key={row.feature}
                    className="grid grid-cols-1 gap-2 px-6 py-4 text-sm sm:grid-cols-3 sm:items-center"
                  >
                    <span className="font-medium text-white">{row.feature}</span>
                    <span className="text-white/45">{row.legacy}</span>
                    <span className="font-medium text-emerald-300">
                      {row.calcuhealth}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Personal Clinic Portfolio + Custom Premium Service */}
          <div id="portfolio-plans">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-cyan-400">
                  CLINIC PORTFOLIO OPTIONS
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  Start with our default portfolio, or request a personalized build
                </h2>
              </div>
              <Badge variant="outline" className="border-white/15 text-xs text-white/65">
                Custom design option available inside dashboard
              </Badge>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {PORTFOLIO_OFFERINGS.map((plan) => (
                <div
                  key={plan.title}
                  className={`flex flex-col justify-between rounded-3xl border p-7 ${plan.accent}`}
                >
                  <div>
                    <span className="font-telemetry inline-block rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-cyan-300">
                      {plan.badge}
                    </span>
                    <h3 className="mt-4 text-2xl font-bold text-white">
                      {plan.title}
                    </h3>
                    <p className="mt-2 text-sm text-white/65">{plan.subtitle}</p>
                    <ul className="mt-5 space-y-2.5 text-sm text-white/85">
                      {plan.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 pt-4">
                    <Button
                      className="btn-prism h-10 rounded-full border-0 px-6 font-telemetry text-xs font-semibold uppercase tracking-[0.12em] text-white"
                      asChild
                    >
                      <Link to={plan.ctaTo}>
                        {plan.ctaLabel}
                        <ArrowRight className="ml-2 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 6: Security Architecture + FAQ + Full Footer */}
      <section className="border-t border-white/[0.07] bg-[#04060c] py-20">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 sm:px-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-emerald-400">
              SECURITY &amp; ARCHITECTURE
            </p>
            <h2 className="text-3xl font-bold tracking-tight">
              Built with multi-tenant PostgreSQL Row-Level Security
            </h2>
            <p className="text-sm leading-relaxed text-white/65">
              Each clinic workspace is isolated at the database policy level so
              every practice controls its own patients, appointments,
              consultations, and portfolio assets.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <Lock className="h-4 w-4 text-cyan-400" />
                <p className="mt-2 font-semibold">Tenant RLS Policies</p>
                <p className="mt-1 text-white/50">Per-clinic isolation on all tables</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <Activity className="h-4 w-4 text-emerald-400" />
                <p className="mt-2 font-semibold">Atomic Queue RPCs</p>
                <p className="mt-1 text-white/50">Zero token collision under load</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <FileText className="h-4 w-4 text-violet-400" />
                <p className="mt-2 font-semibold">Audit Trail Table</p>
                <p className="mt-1 text-white/50">Ready for compliance logging</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <Users className="h-4 w-4 text-amber-300" />
                <p className="mt-2 font-semibold">Role Permissions</p>
                <p className="mt-1 text-white/50">Owner, Doctor &amp; Receptionist</p>
              </div>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div className="space-y-3 lg:col-span-7">
            <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-cyan-400">
              FREQUENTLY ASKED QUESTIONS
            </p>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-white/10 bg-[#070a12]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-semibold text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-white/50 transition-transform ${
                        isOpen ? "rotate-180 text-cyan-400" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.06] px-6 py-4 text-sm leading-relaxed text-white/65">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Multi-Column Footer */}
      <footer className="border-t border-white/[0.08] bg-[#020306] py-14">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="space-y-3 md:col-span-2">
              <BrandMark />
              <p className="max-w-sm text-xs leading-relaxed text-white/55">
                CalcuHEALTH helps independent clinics launch a personal online
                portfolio, slot booking, live patient queue, and consultation
                workflow from one unified dashboard.
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-telemetry text-[10px] uppercase tracking-[0.18em] text-white/45">
                Platform
              </p>
              <div className="flex flex-col space-y-2 text-white/70">
                <a href="#suite" className="hover:text-white">Core Modules</a>
                <a href="#specialties" className="hover:text-white">Specialties</a>
                <a href="#directory" className="hover:text-white">Live Clinics</a>
                <a href="#portfolio-plans" className="hover:text-white">Portfolio Options</a>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-telemetry text-[10px] uppercase tracking-[0.18em] text-white/45">
                Workspaces
              </p>
              <div className="flex flex-col space-y-2 text-white/70">
                <Link to="/signup" className="hover:text-white">Register New Clinic</Link>
                <Link to="/login" className="hover:text-white">Doctor Sign In</Link>
                <a href="#compare" className="hover:text-white">Why CalcuHEALTH</a>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-white/40 sm:flex-row sm:items-center">
            <span>© {new Date().getFullYear()} CalcuHEALTH. Built for independent medicine.</span>
            <span className="font-telemetry text-[10px] uppercase tracking-[0.16em]">
              REACT 19 · TYPESCRIPT · SUPABASE RLS
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
