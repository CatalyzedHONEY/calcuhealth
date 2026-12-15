import { useState } from "react";
import { CalendarPlus, Clock, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addPatientToQueue,
  createDashboardAppointment,
  updateAppointmentStatus,
} from "@/lib/calcuhealth-store";
import { buildBookingConfirmMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import type { Appointment, Clinic, Patient } from "@/types/calcuhealth";
import { toast } from "sonner";

interface AppointmentsTabProps {
  clinic: Clinic;
  patients: Patient[];
  appointments: Appointment[];
}

export function AppointmentsTab({
  clinic,
  patients,
  appointments,
}: AppointmentsTabProps) {
  const [filter, setFilter] = useState<string>("all");
  const [showNew, setShowNew] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id ?? "");
  const [startAt, setStartAt] = useState(() => {
    const d = new Date(Date.now() + 60 * 60_000);
    d.setMinutes(0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 16);
  });
  const [reason, setReason] = useState("");
  const [addToQueue, setAddToQueue] = useState(false);

  const visible = appointments.filter((a) =>
    filter === "all" ? true : a.status === filter
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !startAt) {
      toast.error("Please choose a patient and time.");
      return;
    }
    try {
      await createDashboardAppointment({
        clinicId: clinic.id,
        patientId,
        startAt: new Date(startAt).toISOString(),
        reason: reason.trim() || "Consultation",
        bookingSource: "dashboard",
        addToQueue,
      });
      toast.success("Appointment booked");
      setShowNew(false);
      setReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not book");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {["all", "scheduled", "checked_in", "in_consultation", "completed", "cancelled"].map(
            (st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  filter === st
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-border bg-background text-muted-foreground hover:bg-muted"
                }`}
              >
                {st.replace("_", " ")}
              </button>
            )
          )}
        </div>

        <Button
          className="bg-emerald-600 text-white hover:bg-emerald-700"
          onClick={() => setShowNew((v) => !v)}
        >
          <CalendarPlus className="mr-1.5 h-4 w-4" />
          New Appointment
        </Button>
      </div>

      {showNew && (
        <Card className="rounded-2xl border-emerald-500/30 shadow-none">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-base">Book Clinic Appointment</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Patient *</Label>
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Date &amp; Time *</Label>
                <Input
                  type="datetime-local"
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Reason</Label>
                <Input
                  placeholder="Consultation reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between sm:col-span-3">
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={addToQueue}
                    onChange={(e) => setAddToQueue(e.target.checked)}
                  />
                  Check in &amp; issue queue token immediately
                </label>

                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowNew(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-emerald-600 text-white hover:bg-emerald-700">
                    Save Appointment
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="rounded-2xl shadow-none">
        <CardContent className="divide-y divide-border p-0">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No appointments in this view.
            </p>
          ) : (
            visible.map((appt) => (
              <div
                key={appt.id}
                className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(appt.startAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <Badge variant="outline" className="text-[10px] capitalize">
                      {appt.bookingSource.replace("_", "-")}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px] capitalize">
                      {appt.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{appt.patientName}</p>
                  <p className="text-xs text-muted-foreground">
                    {appt.patientPhone} · {appt.reason}
                  </p>
                </div>

                <div className="flex gap-2">
                  {appt.patientPhone && appt.status !== "cancelled" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-emerald-400 hover:text-emerald-300"
                      asChild
                      title="Send WhatsApp confirmation"
                    >
                      <a
                        href={buildWhatsAppUrl(
                          appt.patientPhone,
                          buildBookingConfirmMessage(
                            clinic,
                            appt.patientName,
                            appt.startAt
                          )
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}
                  {appt.status === "scheduled" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await addPatientToQueue({
                            clinicId: clinic.id,
                            patientId: appt.patientId,
                            patientName: appt.patientName,
                            patientPhone: appt.patientPhone,
                            appointmentId: appt.id,
                            reason: appt.reason,
                          });
                          toast.success(`${appt.patientName} checked in`);
                        }}
                      >
                        Check In
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={async () => {
                          await updateAppointmentStatus(appt.id, "cancelled");
                          toast.info("Appointment cancelled");
                        }}
                      >
                        Cancel
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
