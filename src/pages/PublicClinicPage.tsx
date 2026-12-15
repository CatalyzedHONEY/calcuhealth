import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Languages,
  Link2,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
  Sunrise,
  Sunset,
  Tv,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  bookPublicAppointment,
  getClinicBySlug,
  listAppointments,
  normalizePortfolio,
  subscribeStore,
} from "@/lib/calcuhealth-store";
import { formatFee, generateDaySlots, type TimeSlot } from "@/lib/slots";
import type {
  Appointment,
  Clinic,
  PortfolioAccentPreset,
} from "@/types/calcuhealth";
import { toast } from "sonner";

const ACCENT_THEMES: Record<
  PortfolioAccentPreset,
  {
    banner: string;
    badge: string;
    text: string;
    button: string;
    ring: string;
    slotActive: string;
  }
> = {
  emerald: {
    banner: "from-emerald-600/35 via-teal-500/20 to-cyan-500/25",
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    text: "text-emerald-400",
    button: "bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-emerald-500/20",
    ring: "ring-emerald-500/35",
    slotActive: "border-emerald-500 bg-emerald-500 text-slate-950 shadow-emerald-500/20",
  },
  cyan: {
    banner: "from-cyan-600/35 via-sky-500/20 to-indigo-500/25",
    badge: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    text: "text-cyan-400",
    button: "bg-cyan-400 text-slate-950 hover:bg-cyan-300 shadow-cyan-500/20",
    ring: "ring-cyan-400/35",
    slotActive: "border-cyan-400 bg-cyan-400 text-slate-950 shadow-cyan-400/20",
  },
  indigo: {
    banner: "from-indigo-600/35 via-violet-500/20 to-fuchsia-500/25",
    badge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    text: "text-indigo-400",
    button: "bg-indigo-500 text-white hover:bg-indigo-400 shadow-indigo-500/25",
    ring: "ring-indigo-400/35",
    slotActive: "border-indigo-500 bg-indigo-500 text-white shadow-indigo-500/25",
  },
  rose: {
    banner: "from-rose-600/35 via-pink-500/20 to-orange-500/20",
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    text: "text-rose-400",
    button: "bg-rose-500 text-white hover:bg-rose-400 shadow-rose-500/25",
    ring: "ring-rose-400/35",
    slotActive: "border-rose-500 bg-rose-500 text-white shadow-rose-500/25",
  },
  amber: {
    banner: "from-amber-600/35 via-orange-500/20 to-yellow-500/20",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    text: "text-amber-400",
    button: "bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-amber-500/20",
    ring: "ring-amber-400/35",
    slotActive: "border-amber-400 bg-amber-400 text-slate-950 shadow-amber-400/20",
  },
};

function todayDateInput(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function PublicClinicPage() {
  const { slug = "" } = useParams();
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState(todayDateInput);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedAppt, setConfirmedAppt] = useState<Appointment | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const c = await getClinicBySlug(slug);
        setClinic(c);
        if (c) {
          const appts = await listAppointments(c.id);
          setAppointments(appts);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
    return subscribeStore(load);
  }, [slug]);

  const slots = useMemo(() => {
    if (!clinic) return [];
    return generateDaySlots(
      selectedDate,
      clinic.workingHours,
      clinic.slotDurationMins,
      appointments
    );
  }, [clinic, selectedDate, appointments]);

  const groupedSlots = useMemo(() => {
    const morning: TimeSlot[] = [];
    const afternoon: TimeSlot[] = [];
    const evening: TimeSlot[] = [];
    for (const s of slots) {
      const hour = new Date(s.isoStart).getHours();
      if (hour < 12) morning.push(s);
      else if (hour < 17) afternoon.push(s);
      else evening.push(s);
    }
    return { morning, afternoon, evening };
  }, [slots]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinic || !selectedSlot) return;
    if (!patientName.trim() || !patientPhone.trim()) {
      toast.error("Please enter your full name and phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const appt = await bookPublicAppointment({
        clinicSlug: clinic.slug,
        patientName,
        patientPhone,
        startAt: selectedSlot,
        reason,
      });
      setConfirmedAppt(appt);
      toast.success("Appointment confirmed!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading clinic portfolio...
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-xl font-semibold">Clinic portfolio not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          This clinic page may have moved or is not published yet.
        </p>
        <Button className="mt-4" asChild>
          <Link to="/">Back to CalcuHEALTH Directory</Link>
        </Button>
      </div>
    );
  }

  const portfolio = normalizePortfolio(clinic.portfolio);
  const theme = ACCENT_THEMES[portfolio.accentPreset] ?? ACCENT_THEMES.emerald;

  const initials = clinic.doctorName
    .replace(/^Dr\.\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  const renderSlotGroup = (
    title: string,
    icon: React.ReactNode,
    items: TimeSlot[]
  ) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {icon}
          {title}
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {items.map((slot) => {
            const active = selectedSlot === slot.isoStart;
            return (
              <button
                key={slot.isoStart}
                type="button"
                disabled={slot.booked}
                onClick={() => setSelectedSlot(slot.isoStart)}
                className={`tabular-nums rounded-xl border px-2.5 py-2 text-xs font-medium transition-all ${
                  slot.booked
                    ? "cursor-not-allowed border-border/40 bg-muted/40 text-muted-foreground/40 line-through"
                    : active
                      ? `${theme.slotActive} font-semibold shadow-md`
                      : "border-border bg-background hover:border-foreground/30 hover:bg-muted/50"
                }`}
              >
                {slot.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background bg-grid-pattern text-foreground">
      {/* Gallery Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Close image preview"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Clinic gallery enlarged"
            className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* Portfolio Header */}
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden items-center text-xs text-muted-foreground hover:text-foreground sm:inline-flex"
            >
              <ArrowLeft className="mr-1 h-3.5 w-3.5" />
              Directory
            </Link>
            <span className="hidden text-border sm:inline">|</span>
            <span className="truncate text-sm font-bold tracking-tight">
              {clinic.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="outline" size="sm" asChild>
              <Link to={`/queue/${clinic.slug}`}>
                <Tv className={`mr-1.5 h-3.5 w-3.5 ${theme.text}`} />
                Live Queue
              </Link>
            </Button>
            <Button size="sm" className={`font-semibold shadow-sm ${theme.button}`} asChild>
              <a href="#book-appointment">Book Slot</a>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        {/* Hero Portfolio Showcase */}
        <section className="overflow-hidden rounded-3xl border border-border/80 bg-card/95 shadow-2xl shadow-black/5">
          {/* Cover Image or Ambient Banner */}
          <div className="relative h-44 w-full overflow-hidden sm:h-60">
            {portfolio.coverUrl ? (
              <img
                src={portfolio.coverUrl}
                alt={`${clinic.name} cover`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className={`h-full w-full bg-gradient-to-br ${theme.banner}`}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/30 to-transparent" />
            <div className="absolute right-4 top-4 flex gap-2">
              <Badge variant="outline" className={`backdrop-blur-md ${theme.badge}`}>
                {clinic.specialty}
              </Badge>
            </div>
          </div>

          {/* Doctor & Clinic Identity */}
          <div className="relative -mt-14 px-6 pb-6 sm:-mt-16 sm:px-8 sm:pb-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div
                  className={`flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-4 border-background bg-card text-2xl font-bold shadow-xl ring-2 ${theme.ring} ${theme.text}`}
                >
                  {portfolio.avatarUrl ? (
                    <img
                      src={portfolio.avatarUrl}
                      alt={clinic.doctorName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials || "DR"
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                      {clinic.doctorName}
                    </h1>
                    <ShieldCheck className={`h-5 w-5 ${theme.text}`} />
                  </div>
                  {clinic.qualifications && (
                    <p className="text-sm font-medium text-muted-foreground">
                      {clinic.qualifications}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-foreground/90">
                    {clinic.name}
                    {clinic.city ? ` · ${clinic.city}` : ""}
                  </p>
                  {clinic.regNumber && (
                    <p className={`font-telemetry text-[11px] font-medium ${theme.text}`}>
                      REG NO // {clinic.regNumber}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {clinic.phone && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={`tel:${clinic.phone.replace(/\s+/g, "")}`}>
                      <Phone className="mr-1.5 h-3.5 w-3.5" />
                      Call Clinic
                    </a>
                  </Button>
                )}
                {portfolio.mapsUrl && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={portfolio.mapsUrl} target="_blank" rel="noreferrer">
                      <MapPin className="mr-1.5 h-3.5 w-3.5" />
                      Directions
                    </a>
                  </Button>
                )}
                <Button size="sm" className={`font-semibold ${theme.button}`} asChild>
                  <a href="#book-appointment">Book Consultation</a>
                </Button>
              </div>
            </div>

            {clinic.tagline && (
              <p className="font-editorial mt-5 text-xl italic leading-snug text-foreground/90 sm:text-2xl">
                &ldquo;{clinic.tagline}&rdquo;
              </p>
            )}

            {/* Quick Facts Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border/70 pt-5 sm:grid-cols-4">
              <div className="rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5">
                <p className="text-[11px] text-muted-foreground">Consultation Fee</p>
                <p className={`tabular-nums mt-0.5 text-base font-bold ${theme.text}`}>
                  {formatFee(clinic.consultationFee, clinic.currency)}
                </p>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5">
                <p className="text-[11px] text-muted-foreground">Clinic Hours</p>
                <p className="tabular-nums mt-0.5 text-sm font-semibold">
                  {clinic.workingHours.start} – {clinic.workingHours.end}
                </p>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5">
                <p className="text-[11px] text-muted-foreground">Experience</p>
                <p className="mt-0.5 text-sm font-semibold">
                  {portfolio.experienceYears || "Specialist Care"}
                </p>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5">
                <p className="text-[11px] text-muted-foreground">Languages</p>
                <p className="mt-0.5 truncate text-sm font-semibold">
                  {portfolio.languages || "English, Hindi"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Portfolio Content + Sticky Slot Booking */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Story, Highlights, Services, Gallery, Location */}
          <div className="space-y-6 lg:col-span-7">
            {/* About & Highlights */}
            {(clinic.bio || portfolio.highlights.length > 0) && (
              <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
                <CardHeader className="border-b border-border/70 py-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Award className={`h-4 w-4 ${theme.text}`} />
                    About {clinic.doctorName}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 p-6">
                  {clinic.bio && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {clinic.bio}
                    </p>
                  )}

                  {portfolio.highlights.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {portfolio.highlights.map((h, i) => (
                        <Badge
                          key={`${h}-${i}`}
                          variant="outline"
                          className="gap-1.5 border-border bg-muted/30 px-3 py-1 text-xs"
                        >
                          <Sparkles className={`h-3 w-3 ${theme.text}`} />
                          {h}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Services & Treatments */}
            {portfolio.services.length > 0 && (
              <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
                <CardHeader className="border-b border-border/70 py-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Stethoscope className={`h-4 w-4 ${theme.text}`} />
                    Treatments &amp; Services
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
                  {portfolio.services.map((srv) => (
                    <div
                      key={srv.id}
                      className="rounded-xl border border-border/70 bg-muted/25 p-4"
                    >
                      <p className="text-sm font-semibold">{srv.title}</p>
                      {srv.description && (
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {srv.description}
                        </p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Clinic Photo Gallery */}
            {portfolio.galleryUrls.length > 0 && (
              <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
                <CardHeader className="border-b border-border/70 py-4">
                  <CardTitle className="text-base">Clinic Gallery</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 p-6 sm:grid-cols-3">
                  {portfolio.galleryUrls.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="group aspect-video overflow-hidden rounded-xl border border-border bg-muted focus:outline-none"
                    >
                      <img
                        src={url}
                        alt={`${clinic.name} photo ${idx + 1}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Clinic Address, Timings & Links */}
            <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
              <CardHeader className="border-b border-border/70 py-4">
                <CardTitle className="text-base">Visit &amp; Contact Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-6 text-sm text-muted-foreground">
                <div className="flex items-start gap-2.5">
                  <Clock className={`mt-0.5 h-4 w-4 shrink-0 ${theme.text}`} />
                  <span>
                    <strong className="text-foreground">Timings:</strong>{" "}
                    {clinic.workingHours.start} – {clinic.workingHours.end} (
                    {clinic.workingHours.days.join(", ")})
                  </span>
                </div>

                {(clinic.address || clinic.city) && (
                  <div className="flex items-start gap-2.5">
                    <MapPin className={`mt-0.5 h-4 w-4 shrink-0 ${theme.text}`} />
                    <span>
                      <strong className="text-foreground">Address:</strong>{" "}
                      {[clinic.address, clinic.city].filter(Boolean).join(", ")}
                    </span>
                  </div>
                )}

                {clinic.phone && (
                  <div className="flex items-center gap-2.5">
                    <Phone className={`h-4 w-4 shrink-0 ${theme.text}`} />
                    <span className="tabular-nums">{clinic.phone}</span>
                  </div>
                )}

                {portfolio.languages && (
                  <div className="flex items-center gap-2.5">
                    <Languages className={`h-4 w-4 shrink-0 ${theme.text}`} />
                    <span>{portfolio.languages}</span>
                  </div>
                )}

                {(portfolio.mapsUrl || portfolio.websiteUrl || portfolio.instagramUrl) && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {portfolio.mapsUrl && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={portfolio.mapsUrl} target="_blank" rel="noreferrer">
                          <MapPin className="mr-1.5 h-3.5 w-3.5" />
                          Open Google Maps
                          <ExternalLink className="ml-1 h-3 w-3" />
                        </a>
                      </Button>
                    )}
                    {portfolio.websiteUrl && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={portfolio.websiteUrl} target="_blank" rel="noreferrer">
                          <Globe className="mr-1.5 h-3.5 w-3.5" />
                          Website
                        </a>
                      </Button>
                    )}
                    {portfolio.instagramUrl && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={portfolio.instagramUrl} target="_blank" rel="noreferrer">
                          <Link2 className="mr-1.5 h-3.5 w-3.5" />
                          Instagram
                        </a>
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Sticky Online Appointment Booking */}
          <div id="book-appointment" className="lg:sticky lg:top-20 lg:col-span-5">
            <Card className="rounded-2xl border-border/80 bg-card/95 shadow-xl shadow-black/5 backdrop-blur-md">
              <CardHeader className="border-b border-border/70 pb-4">
                <CardTitle className="flex items-center justify-between text-lg">
                  <span className="flex items-center gap-2">
                    <Calendar className={`h-5 w-5 ${theme.text}`} />
                    Book Appointment
                  </span>
                  <span className={`tabular-nums text-sm font-bold ${theme.text}`}>
                    {formatFee(clinic.consultationFee, clinic.currency)}
                  </span>
                </CardTitle>
              </CardHeader>

              <CardContent className="p-6">
                {confirmedAppt ? (
                  <div className="space-y-5 py-4 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">Appointment Confirmed</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {confirmedAppt.patientName}, your slot with{" "}
                        {clinic.doctorName} is reserved.
                      </p>
                    </div>

                    <div className="space-y-1.5 rounded-2xl border border-border bg-muted/40 p-4 text-left text-sm">
                      <p className="flex justify-between">
                        <span className="text-muted-foreground">When</span>
                        <span className="tabular-nums font-semibold">
                          {new Date(confirmedAppt.startAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-muted-foreground">Clinic</span>
                        <span className="font-semibold">{clinic.name}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-muted-foreground">Consultation Fee</span>
                        <span className={`tabular-nums font-semibold ${theme.text}`}>
                          {formatFee(clinic.consultationFee, clinic.currency)}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setConfirmedAppt(null);
                          setSelectedSlot("");
                          setReason("");
                        }}
                      >
                        Book Another Slot
                      </Button>
                      <Button size="sm" className={theme.button} asChild>
                        <Link to={`/queue/${clinic.slug}`}>View Live Queue</Link>
                      </Button>
                    </div>
                  </div>
                ) : !clinic.acceptingOnlineBookings ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    Online booking is temporarily paused. Please call{" "}
                    {clinic.phone || "the clinic"} directly.
                  </div>
                ) : (
                  <form onSubmit={handleBook} className="space-y-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                      <div className="space-y-1.5">
                        <Label htmlFor="booking-date">Select Date</Label>
                        <div className="relative w-48">
                          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            id="booking-date"
                            type="date"
                            min={todayDateInput()}
                            value={selectedDate}
                            onChange={(e) => {
                              setSelectedDate(e.target.value);
                              setSelectedSlot("");
                            }}
                            className="pl-9"
                          />
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {clinic.slotDurationMins} min slots
                      </span>
                    </div>

                    {slots.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                        No remaining slots on this date. Try selecting tomorrow.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-4 overflow-y-auto pr-1">
                        {renderSlotGroup(
                          "Morning",
                          <Sunrise className="h-3.5 w-3.5 text-amber-400" />,
                          groupedSlots.morning
                        )}
                        {renderSlotGroup(
                          "Afternoon",
                          <Sun className="h-3.5 w-3.5 text-orange-400" />,
                          groupedSlots.afternoon
                        )}
                        {renderSlotGroup(
                          "Evening",
                          <Sunset className="h-3.5 w-3.5 text-indigo-400" />,
                          groupedSlots.evening
                        )}
                      </div>
                    )}

                    <div className="space-y-3 border-t border-border/70 pt-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="patient-name">Patient Full Name *</Label>
                        <Input
                          id="patient-name"
                          required
                          placeholder="e.g., Rahul Sharma"
                          value={patientName}
                          onChange={(e) => setPatientName(e.target.value)}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="patient-phone">Mobile Number *</Label>
                        <Input
                          id="patient-phone"
                          required
                          placeholder="e.g., +91 98765 43210"
                          value={patientPhone}
                          onChange={(e) => setPatientPhone(e.target.value)}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="visit-reason">Reason for Visit</Label>
                        <Input
                          id="visit-reason"
                          placeholder="e.g., Fever, follow-up, routine checkup"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={submitting || !selectedSlot}
                      className={`h-11 w-full font-semibold shadow-lg ${theme.button}`}
                    >
                      {submitting
                        ? "Confirming Slot..."
                        : selectedSlot
                          ? "Confirm Instant Appointment"
                          : "Choose a Time Slot Above"}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Footer attribution */}
        <footer className="flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row">
          <span>
            © {new Date().getFullYear()} {clinic.name}. All rights reserved.
          </span>
          <div className="flex items-center gap-2">
            <span>Clinic portfolio powered by</span>
            <BrandMark compact />
          </div>
        </footer>
      </main>
    </div>
  );
}
