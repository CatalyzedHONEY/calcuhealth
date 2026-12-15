import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  Sun,
  Sunrise,
  Sunset,
  Tv,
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
  subscribeStore,
} from "@/lib/calcuhealth-store";
import { formatFee, generateDaySlots, type TimeSlot } from "@/lib/slots";
import type { Appointment, Clinic } from "@/types/calcuhealth";
import { toast } from "sonner";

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
        Loading clinic page...
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-xl font-semibold">Clinic not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          This clinic page may have moved or is not published yet.
        </p>
        <Button className="mt-4" asChild>
          <Link to="/">Browse CalcuHEALTH Directory</Link>
        </Button>
      </div>
    );
  }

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
                      ? "border-emerald-500 bg-emerald-500 font-semibold text-slate-950 shadow-md shadow-emerald-500/20"
                      : "border-border bg-background hover:border-emerald-500/60 hover:bg-emerald-500/10"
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
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandMark />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Directory
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to={`/queue/${clinic.slug}`}>
                <Tv className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                Live Queue
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Doctor & Clinic Profile */}
          <div className="space-y-4 lg:col-span-5">
            <Card className="overflow-hidden rounded-2xl border-border/80 bg-card/90 shadow-xl shadow-black/5 backdrop-blur-md">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 text-lg font-bold text-emerald-500 ring-1 ring-emerald-500/30">
                    {initials || "DR"}
                  </div>
                  <div>
                    <Badge className="mb-1.5 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/20">
                      {clinic.specialty}
                    </Badge>
                    <h1 className="flex items-center gap-1.5 text-2xl font-bold tracking-tight">
                      {clinic.doctorName}
                      <ShieldCheck className="h-5 w-5 text-emerald-500" />
                    </h1>
                    <p className="text-sm text-muted-foreground">
                      {clinic.qualifications}
                    </p>
                    {clinic.regNumber && (
                      <p className="font-telemetry mt-1 text-[11px] font-medium text-cyan-400">
                        VERIFIED REG // {clinic.regNumber}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-border/70 bg-muted/35 p-4">
                  <p className="text-sm font-semibold">{clinic.name}</p>
                  {clinic.tagline && (
                    <p className="font-editorial mt-1 text-base italic leading-snug text-muted-foreground">
                      &ldquo;{clinic.tagline}&rdquo;
                    </p>
                  )}
                </div>

                {clinic.bio && (
                  <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                    {clinic.bio}
                  </p>
                )}

                <div className="mt-5 space-y-3 border-t border-border/70 pt-4 text-sm">
                  <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      Consultation Fee
                    </span>
                    <span className="tabular-nums text-base font-bold text-emerald-500">
                      {formatFee(clinic.consultationFee, clinic.currency)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="tabular-nums">
                      {clinic.workingHours.start} – {clinic.workingHours.end} (
                      {clinic.workingHours.days.join(", ")})
                    </span>
                  </div>
                  {(clinic.address || clinic.city) && (
                    <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>
                        {[clinic.address, clinic.city].filter(Boolean).join(", ")}
                      </span>
                    </div>
                  )}
                  {clinic.phone && (
                    <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                      <Phone className="h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="tabular-nums">{clinic.phone}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: 30-Second Online Booking */}
          <div className="lg:col-span-7">
            <Card className="rounded-2xl border-border/80 bg-card/90 shadow-xl shadow-black/5 backdrop-blur-md">
              <CardHeader className="border-b border-border/70 pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Stethoscope className="h-5 w-5 text-emerald-500" />
                  Book Your Appointment
                </CardTitle>
              </CardHeader>

              <CardContent className="p-6">
                {confirmedAppt ? (
                  <div className="space-y-5 py-6 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">Slot Confirmed</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {confirmedAppt.patientName}, you&apos;re booked with{" "}
                        {clinic.doctorName}.
                      </p>
                    </div>

                    <div className="mx-auto max-w-sm space-y-1.5 rounded-2xl border border-border bg-muted/40 p-5 text-left text-sm">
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
                        <span className="text-muted-foreground">Pay at clinic</span>
                        <span className="tabular-nums font-semibold text-emerald-500">
                          {formatFee(clinic.consultationFee, clinic.currency)}
                        </span>
                      </p>
                    </div>

                    <div className="flex justify-center gap-3 pt-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setConfirmedAppt(null);
                          setSelectedSlot("");
                          setReason("");
                        }}
                      >
                        Book Another Slot
                      </Button>
                      <Button
                        className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                        asChild
                      >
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
                  <form onSubmit={handleBook} className="space-y-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div className="space-y-1.5">
                        <Label htmlFor="booking-date">Select Date</Label>
                        <div className="relative w-52">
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
                        {clinic.slotDurationMins}-minute consultation slots
                      </span>
                    </div>

                    {slots.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                        No remaining slots on this date. Try selecting tomorrow.
                      </p>
                    ) : (
                      <div className="space-y-4">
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

                    <div className="grid grid-cols-1 gap-4 border-t border-border/70 pt-5 sm:grid-cols-2">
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

                    <Button
                      type="submit"
                      disabled={submitting || !selectedSlot}
                      className="h-11 w-full bg-emerald-500 font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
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
      </main>
    </div>
  );
}
