import { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  IndianRupee,
  MessageCircle,
  Play,
  Plus,
  Stethoscope,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sparkline,
  ThroughputChart,
} from "@/features/dashboard/components/ClinicalCharts";
import {
  addPatientToQueue,
  createPatient,
  transitionQueueStatus,
} from "@/lib/calcuhealth-store";
import { formatFee } from "@/lib/slots";
import { buildTurnAlertMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import type {
  Appointment,
  Clinic,
  Consultation,
  Patient,
  QueueItem,
} from "@/types/calcuhealth";
import { toast } from "sonner";

interface OverviewTabProps {
  clinic: Clinic;
  patients: Patient[];
  appointments: Appointment[];
  queue: QueueItem[];
  consultations: Consultation[];
  onOpenConsult: (
    patientId: string,
    queueItemId?: string,
    appointmentId?: string
  ) => void;
  onNavigateTab: (tab: string) => void;
}

export function OverviewTab({
  clinic,
  patients,
  appointments,
  queue,
  consultations,
  onOpenConsult,
  onNavigateTab,
}: OverviewTabProps) {
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInReason, setWalkInReason] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const todayStr = new Date().toDateString();
  const todayAppts = appointments.filter(
    (a) => new Date(a.startAt).toDateString() === todayStr
  );
  const activeQueue = queue.filter(
    (q) => !["completed", "cancelled", "no_show"].includes(q.status)
  );
  const consultingItem = queue.find((q) => q.status === "consulting");
  const nextWaitingItem = queue.find((q) => q.status === "waiting");
  const completedToday = consultations.filter(
    (c) => new Date(c.createdAt).toDateString() === todayStr
  );
  const todayRevenue = completedToday.reduce((sum, c) => sum + c.feeCharged, 0);

  const formatWaitElapsed = (iso: string) => {
    const mins = Math.max(
      0,
      Math.round((nowMs - new Date(iso).getTime()) / 60_000)
    );
    if (mins < 60) return `${mins}m wait`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m wait`;
  };

  const handleTransition = async (
    id: string,
    next:
      | "called"
      | "checked_in"
      | "consulting"
      | "completed"
      | "cancelled"
      | "no_show"
  ) => {
    setBusyId(id);
    try {
      await transitionQueueStatus(id, next);
      toast.success(`Queue updated: ${next.replace("_", " ")}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update queue");
    } finally {
      setBusyId(null);
    }
  };

  const handleAddWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let patient = patients.find((p) => p.id === selectedPatientId);
      if (!patient) {
        if (!walkInName.trim() || !walkInPhone.trim()) {
          toast.error("Select an existing patient or enter name & phone.");
          return;
        }
        patient = await createPatient(clinic.id, {
          fullName: walkInName.trim(),
          phone: walkInPhone.trim(),
          email: "",
          gender: "Other",
          age: null,
          dateOfBirth: "",
          bloodGroup: "",
          allergies: "",
          notes: "Walk-in patient",
        });
      }

      const item = await addPatientToQueue({
        clinicId: clinic.id,
        patientId: patient.id,
        patientName: patient.fullName,
        patientPhone: patient.phone,
        reason: walkInReason.trim() || "Walk-in Consultation",
      });
      toast.success(`Token #${item.tokenNumber} issued for ${patient.fullName}`);
      setWalkInOpen(false);
      setWalkInName("");
      setWalkInPhone("");
      setWalkInReason("");
      setSelectedPatientId("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add walk-in");
    }
  };

  const handleCheckInAppt = async (appt: Appointment) => {
    try {
      const q = await addPatientToQueue({
        clinicId: clinic.id,
        patientId: appt.patientId,
        patientName: appt.patientName,
        patientPhone: appt.patientPhone,
        appointmentId: appt.id,
        reason: appt.reason || "Scheduled Visit",
      });
      toast.success(`${appt.patientName} checked in (Token #${q.tokenNumber})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to check in");
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip with Sparklines & Colored Glows */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="hud-frame card-prism rounded-2xl border-cyan-500/25 bg-card/90 shadow-[0_12px_40px_-15px_rgba(34,211,238,0.22)]">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-400/30">
                <CalendarCheck className="h-4.5 w-4.5" />
              </div>
              <Sparkline data={[3, 5, 4, 7, 6, 8, Math.max(todayAppts.length, 4)]} stroke="#22d3ee" />
            </div>
            <p className="font-telemetry mt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              01 // TODAY&apos;S APPOINTMENTS
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <p className="tabular-nums text-2xl font-bold">{todayAppts.length}</p>
              <span className="font-telemetry text-[11px] text-cyan-400">
                {todayAppts.filter((a) => a.bookingSource === "online").length} ONLINE
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="hud-frame card-prism rounded-2xl border-emerald-500/25 bg-card/90 shadow-[0_12px_40px_-15px_rgba(52,211,153,0.22)]">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/30">
                <Users className="h-4.5 w-4.5" />
              </div>
              <Sparkline data={[2, 4, 3, 5, 4, 3, Math.max(activeQueue.length, 3)]} stroke="#34d399" />
            </div>
            <p className="font-telemetry mt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              02 // LIVE QUEUE
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <p className="tabular-nums text-2xl font-bold">{activeQueue.length}</p>
              <span className="font-telemetry text-[11px] text-emerald-400">
                {consultingItem
                  ? `TOKEN #${consultingItem.tokenNumber}`
                  : "ROOM READY"}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="hud-frame card-prism rounded-2xl border-fuchsia-500/25 bg-card/90 shadow-[0_12px_40px_-15px_rgba(217,70,239,0.22)]">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-400 ring-1 ring-fuchsia-400/30">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
              <Sparkline data={[10, 14, 12, 16, 15, 19, Math.max(completedToday.length + 8, 9)]} stroke="#e879f9" />
            </div>
            <p className="font-telemetry mt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              03 // COMPLETED TODAY
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <p className="tabular-nums text-2xl font-bold">{completedToday.length}</p>
              <span className="font-telemetry text-[11px] text-fuchsia-300">
                {patients.length} TOTAL
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="hud-frame card-prism rounded-2xl border-amber-500/25 bg-card/90 shadow-[0_12px_40px_-15px_rgba(251,191,36,0.22)]">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30">
                <IndianRupee className="h-4.5 w-4.5" />
              </div>
              <Sparkline data={[40, 65, 55, 80, 72, 95, Math.max(todayRevenue / 100, 30)]} stroke="#fbbf24" />
            </div>
            <p className="font-telemetry mt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              04 // COLLECTION
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <p className="tabular-nums text-2xl font-bold">
                {formatFee(todayRevenue, clinic.currency)}
              </p>
              <span className="font-telemetry text-[11px] text-amber-400">
                FEE {formatFee(clinic.consultationFee, clinic.currency)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Live Queue + Schedule + Analytics */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Live Queue */}
        <div className="space-y-6 xl:col-span-7">
          <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 px-6 py-4">
              <div>
                <CardTitle className="text-base font-semibold">
                  Live Consultation Queue
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Manage walk-ins &amp; checked-in tokens in real time
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {nextWaitingItem && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === nextWaitingItem.id}
                    onClick={() => handleTransition(nextWaitingItem.id, "called")}
                  >
                    Call Next (#{nextWaitingItem.tokenNumber})
                  </Button>
                )}
                <Button
                  size="sm"
                  className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                  onClick={() => setWalkInOpen((v) => !v)}
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Add Walk-In
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 p-6">
              {walkInOpen && (
                <form
                  onSubmit={handleAddWalkIn}
                  className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4"
                >
                  <p className="text-xs font-semibold text-emerald-500">
                    Quick Walk-In Token
                  </p>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">-- New Walk-In Patient --</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.phone})
                      </option>
                    ))}
                  </select>

                  {!selectedPatientId && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Input
                        placeholder="Patient Full Name *"
                        value={walkInName}
                        onChange={(e) => setWalkInName(e.target.value)}
                      />
                      <Input
                        placeholder="Mobile Number *"
                        value={walkInPhone}
                        onChange={(e) => setWalkInPhone(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Input
                      placeholder="Reason / Chief complaint"
                      value={walkInReason}
                      onChange={(e) => setWalkInReason(e.target.value)}
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="shrink-0 bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                    >
                      Issue Token
                    </Button>
                  </div>
                </form>
              )}

              {/* Active Consulting Banner */}
              {consultingItem && (
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-500/15 via-emerald-500/5 to-transparent p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-emerald-500 font-semibold text-slate-950">
                        In Room · Token #{consultingItem.tokenNumber}
                      </Badge>
                      <span className="text-sm font-semibold">
                        {consultingItem.patientName}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {consultingItem.reason} · {consultingItem.patientPhone}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                      onClick={() =>
                        onOpenConsult(
                          consultingItem.patientId,
                          consultingItem.id,
                          consultingItem.appointmentId
                        )
                      }
                    >
                      <Stethoscope className="mr-1.5 h-3.5 w-3.5" />
                      Open Consult &amp; Rx
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === consultingItem.id}
                      onClick={() =>
                        handleTransition(consultingItem.id, "completed")
                      }
                    >
                      Finish
                    </Button>
                  </div>
                </div>
              )}

              {/* Waiting List */}
              {activeQueue.filter((q) => q.status !== "consulting").length ===
              0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
                  No patients waiting in the queue right now.
                </div>
              ) : (
                <div className="divide-y divide-border/70 rounded-xl border border-border/70">
                  {activeQueue
                    .filter((q) => q.status !== "consulting")
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-start gap-3">
                          <div className="tabular-nums flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-xs font-bold">
                            #{item.tokenNumber}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold">
                                {item.patientName}
                              </p>
                              <Badge
                                variant="outline"
                                className="text-[10px] capitalize"
                              >
                                {item.status.replace("_", " ")}
                              </Badge>
                              <span className="font-telemetry text-[10px] text-amber-400">
                                {formatWaitElapsed(item.queuedAt)}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {item.reason} · {item.patientPhone}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.patientPhone && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-emerald-400 hover:text-emerald-300"
                              asChild
                              title="Send free WhatsApp turn alert"
                            >
                              <a
                                href={buildWhatsAppUrl(
                                  item.patientPhone,
                                  buildTurnAlertMessage(
                                    clinic,
                                    item.patientName,
                                    item.tokenNumber
                                  )
                                )}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          )}
                          {item.status === "waiting" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === item.id}
                              onClick={() => handleTransition(item.id, "called")}
                            >
                              Call
                            </Button>
                          )}
                          {item.status === "called" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === item.id}
                              onClick={() =>
                                handleTransition(item.id, "checked_in")
                              }
                            >
                              <UserCheck className="mr-1 h-3.5 w-3.5" />
                              Check In
                            </Button>
                          )}
                          {item.status === "checked_in" && (
                            <Button
                              size="sm"
                              className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                              disabled={busyId === item.id}
                              onClick={async () => {
                                await handleTransition(item.id, "consulting");
                                onOpenConsult(
                                  item.patientId,
                                  item.id,
                                  item.appointmentId
                                );
                              }}
                            >
                              <Play className="mr-1 h-3.5 w-3.5" />
                              Start Consult
                            </Button>
                          )}
                          {(item.status === "waiting" ||
                            item.status === "called") && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-muted-foreground hover:text-destructive"
                              disabled={busyId === item.id}
                              onClick={() => handleTransition(item.id, "no_show")}
                              title="Mark No-Show"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>

          <ThroughputChart
            todayPatients={completedToday.length + activeQueue.length}
            todayRevenue={todayRevenue}
            currency={clinic.currency}
          />
        </div>

        {/* Today's Appointments */}
        <div className="xl:col-span-5">
          <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 px-6 py-4">
              <div>
                <CardTitle className="text-base font-semibold">
                  Today&apos;s Schedule
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Online &amp; walk-in bookings
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigateTab("appointments")}
                className="text-xs text-emerald-500"
              >
                View all →
              </Button>
            </CardHeader>

            <CardContent className="p-4">
              {todayAppts.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No appointments scheduled for today.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {todayAppts.map((appt) => (
                    <div
                      key={appt.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 p-3.5 transition-colors hover:bg-muted/40"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums flex items-center gap-1 text-xs font-semibold text-emerald-500">
                            <Clock className="h-3 w-3" />
                            {new Date(appt.startAt).toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] capitalize"
                          >
                            {appt.bookingSource.replace("_", "-")}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold">
                          {appt.patientName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {appt.reason}
                        </p>
                      </div>

                      {appt.status === "scheduled" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCheckInAppt(appt)}
                        >
                          Check In
                        </Button>
                      ) : (
                        <Badge
                          variant="outline"
                          className="shrink-0 text-[10px] capitalize"
                        >
                          {appt.status.replace("_", " ")}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
