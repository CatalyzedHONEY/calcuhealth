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
      "1-click ₹0 WhatsApp 'Your turn is next' alert",
      "Atomic queue transitions prevent double-calling",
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
    mockHeader: "BILLING & TIMELINE // TODAY",
    mockRows: [
      { label: "Consultation + ECG", value: "₹500 + ₹300 = ₹800", accent: "text-emerald-300" },
      { label: "Payment Mode", value: "UPI · Settled" },
      { label: "Repeat Rx Action", value: "2 chronic meds cloned in 1 click" },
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
    feature: "Annual Cost for Independent Clinics",
    legacy: "₹18,000 – ₹23,000 / year",
    calcuhealth: "₹0 Pilot · Open Free-Tier Stack",
  },
  {
    feature: "Public Clinic Page & Online Booking",
    legacy: "Locked behind paid plans",
    calcuhealth: "Included (`/c/your-clinic`) in 2 mins",
  },
  {
    feature: "Custom Required Clinical Fields",
    legacy: "Rigid fixed templates",
    calcuhealth: "Fully configurable per doctor",
  },
  {
    feature: "AI Voice / Shorthand Scribe",
    legacy: "Expensive add-on tier",
    calcuhealth: "Built-in Mic + Shorthand Parser (₹0)",
  },
  {
    feature: "Patient App Download Required",
    legacy: "Often forces app install",
    calcuhealth: "Zero app install · Mobile web + WhatsApp",
  },
  {
    feature: "Data Ownership & Tenant Isolation",
    legacy: "Closed vendor lock-in",
    calcuhealth: "PostgreSQL RLS + Full Export Control",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "I used to pay ₹23,000 a year just to show my clinic timings and take online bookings. CalcuHEALTH gave me a cleaner clinic link, live token TV, and custom Rx fields in one afternoon.",
    name: "Dr. Arjun Mehta",
    role: "MBBS, MD · Mehta Family Care, Bengaluru",
  },
  {
    quote:
      "Adding 'Tooth Number / Quadrant' as a mandatory field took 10 seconds in settings. My dental notes and post-extraction prescriptions are now consistent for every patient.",
    name: "Dr. Kavya Nair",
    role: "BDS, MDS · SmileCraft Studio, Mumbai",
  },
  {
    quote:
      "Patients love checking their live token number on their phone instead of crowding my small reception area. Repeat Rx cuts my chronic follow-up typing by 70%.",
    name: "Dr. Rohan Kulkarni",
    role: "MBBS, MD · Little Steps Clinic, Pune",
  },
];

const FAQS = [
  {
    q: "How does CalcuHEALTH cost ₹0 to start?",
    a: "CalcuHEALTH runs on modern serverless free tiers—Vercel/Cloudflare Pages for frontend hosting, Supabase Free Tier for PostgreSQL, Auth, Realtime & RLS, and zero-cost WhatsApp deep links for patient notifications.",
  },
  {
    q: "Can any doctor register and get their own clinic page?",
    a: "Yes. Any doctor or clinic can sign up via /signup, enter their credentials, fee, working hours, and custom fields, and immediately receive a shareable /c/your-clinic booking URL and /queue/your-clinic display.",
  },
  {
    q: "Can doctors choose which fields are required during consultations?",
    a: "Yes. Inside Clinic & Fields Settings, doctors can toggle any vital or clinical field on/off, mark fields mandatory, and create custom specialty fields (like Tooth #, LMP, or Blood Sugar).",
  },
  {
    q: "Do patients need to install an app to book or track their queue?",
    a: "No. Everything works directly in any mobile browser in under 30 seconds, with 1-click WhatsApp confirmation and prescription sharing.",
  },
  {
    q: "How is patient data isolated across clinics?",
    a: "Every table in Supabase (clinics, profiles, patients, appointments, queue_items, consultations, audit_logs) is scoped by clinic_id and protected with PostgreSQL Row-Level Security (RLS) policies.",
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
              AI-NATIVE CLINICAL OS // ₹0 PILOT FOR INDEPENDENT DOCTORS
            </div>

            <h1 className="text-5xl font-bold leading-[0.96] tracking-[-0.04em] text-white sm:text-6xl xl:text-[4.6rem]">
              Unlock clinical{" "}
              <span className="font-editorial text-prism font-normal italic">
                intelligence.
              </span>
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
              Built to replace bloated ₹23,000/year clinic portals. Every doctor
              gets a public clinic page, online slot booking, live waiting-room
              token queue, voice-to-Rx dictation, custom clinical fields, and
              itemized billing—in under 2 minutes.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                className="btn-prism h-11 rounded-full border-0 px-7 font-telemetry text-xs font-semibold uppercase tracking-[0.14em] text-white"
                asChild
              >
                <Link to="/signup">
                  Launch Your Clinic Free
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={handleTryDemo}
                disabled={loadingDemo}
                className="h-11 rounded-full border-white/20 bg-white/[0.05] px-6 font-telemetry text-xs uppercase tracking-[0.14em] text-white backdrop-blur-md hover:bg-white/10"
              >
                {loadingDemo ? "Booting..." : "Open Live Doctor Cockpit"}
                <ArrowUpRight className="ml-2 h-3.5 w-3.5 text-cyan-300" />
              </Button>
            </div>

            {/* Key Metrics Row */}
            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
              <div>
                <p className="tabular-nums text-2xl font-bold text-white">&lt; 45s</p>
                <p className="text-xs text-white/55">Voice / shorthand to Rx</p>
              </div>
              <div>
                <p className="tabular-nums text-2xl font-bold text-emerald-400">
                  {clinics.length} Clinics
                </p>
                <p className="text-xs text-white/55">Live in network directory</p>
              </div>
              <div>
                <p className="tabular-nums text-2xl font-bold text-cyan-300">₹0</p>
                <p className="text-xs text-white/55">WhatsApp alerts &amp; setup</p>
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
            ₹0 WhatsApp Turn Alerts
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
              CLINICAL OPERATING SYSTEM // CORE MODULES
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
                  <p className="py-10 text-center text-sm text-white/50">
                    No clinics matched “{query}”.
                  </p>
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
              {activeClinic && (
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
                        <span className="truncate">{activeClinic.city}</span>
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
                          Check tomorrow&apos;s schedule on full page.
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
                          Book Now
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
              )}
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 5: Comparison vs Legacy + Doctor Stories */}
      <section id="compare" className="border-t border-white/[0.07] bg-[#020306] py-20">
        <div className="mx-auto max-w-[1440px] space-y-20 px-5 sm:px-10">
          <div>
            <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-amber-300">
              ECONOMICS &amp; CONTROL
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
              Why independent doctors switch to CalcuHEALTH
            </h2>

            <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#070a12]">
              <div className="grid grid-cols-3 border-b border-white/10 bg-white/[0.03] px-6 py-4 font-telemetry text-[11px] uppercase tracking-[0.16em] text-white/60">
                <span>Capability</span>
                <span>Legacy Portals (₹23k/yr)</span>
                <span className="text-emerald-300">CalcuHEALTH OS</span>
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

          {/* Sample Doctor Stories (Placeholder until real clinics onboard) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-cyan-400">
                  PILOT FEEDBACK // SAMPLE STORIES
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  Designed around real OPD workflows
                </h2>
              </div>
              <Badge variant="outline" className="border-white/15 text-xs text-white/55">
                Demo Clinic Showcase
              </Badge>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {TESTIMONIALS.map((t) => (
                <div
                  key={t.name}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#070a12] p-6"
                >
                  <p className="text-sm leading-relaxed text-white/75">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="mt-6 border-t border-white/[0.07] pt-4">
                    <p className="text-sm font-semibold text-white">{t.name}</p>
                    <p className="text-xs text-white/50">{t.role}</p>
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
              Each clinic workspace is isolated at the database policy level.
              Whether you run in zero-cost local mode or connect Supabase Free
              Tier, patient data stays scoped strictly to your clinic.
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
                CalcuHEALTH is an independent multi-tenant clinical operating
                system—helping doctors launch online booking, live queues, and
                AI-assisted prescriptions at near-zero cost.
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-telemetry text-[10px] uppercase tracking-[0.18em] text-white/45">
                Platform
              </p>
              <div className="flex flex-col space-y-2 text-white/70">
                <a href="#suite" className="hover:text-white">Core Modules</a>
                <a href="#specialties" className="hover:text-white">Specialties</a>
                <a href="#directory" className="hover:text-white">Find a Doctor</a>
                <a href="#compare" className="hover:text-white">CalcuHEALTH vs Legacy</a>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-telemetry text-[10px] uppercase tracking-[0.18em] text-white/45">
                Workspaces
              </p>
              <div className="flex flex-col space-y-2 text-white/70">
                <Link to="/signup" className="hover:text-white">Register New Clinic</Link>
                <Link to="/login" className="hover:text-white">Doctor Sign In</Link>
                <Link to="/c/dr-arjun-mehta" className="hover:text-white">Sample Booking Page</Link>
                <Link to="/queue/dr-arjun-mehta" className="hover:text-white">Sample Queue TV</Link>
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
