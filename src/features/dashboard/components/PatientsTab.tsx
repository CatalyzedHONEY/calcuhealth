import { useMemo, useState } from "react";
import {
  FileText,
  History,
  Plus,
  RotateCcw,
  Search,
  Stethoscope,
  UserPlus,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addPatientToQueue, createPatient } from "@/lib/calcuhealth-store";
import { formatFee } from "@/lib/slots";
import type {
  Clinic,
  Consultation,
  Patient,
  PrescriptionItem,
} from "@/types/calcuhealth";
import { toast } from "sonner";

interface PatientsTabProps {
  clinic: Clinic;
  patients: Patient[];
  consultations: Consultation[];
  onOpenConsult: (
    patientId: string,
    queueItemId?: string,
    appointmentId?: string,
    repeatRx?: PrescriptionItem[]
  ) => void;
}

export function PatientsTab({
  clinic,
  patients,
  consultations,
  onOpenConsult,
}: PatientsTabProps) {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedTimelinePatient, setSelectedTimelinePatient] =
    useState<Patient | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    gender: "Male" as Patient["gender"],
    age: "",
    bloodGroup: "",
    allergies: "",
    notes: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.allergies.toLowerCase().includes(q)
    );
  }, [patients, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      toast.error("Patient name and phone are required.");
      return;
    }

    setSaving(true);
    try {
      await createPatient(clinic.id, {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        gender: form.gender,
        age: form.age ? Number(form.age) : null,
        dateOfBirth: "",
        bloodGroup: form.bloodGroup.trim(),
        allergies: form.allergies.trim(),
        notes: form.notes.trim(),
      });
      toast.success("Patient registered");
      setShowForm(false);
      setForm({
        fullName: "",
        phone: "",
        email: "",
        gender: "Male",
        age: "",
        bloodGroup: "",
        allergies: "",
        notes: "",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save patient");
    } finally {
      setSaving(false);
    }
  };

  const handleQueue = async (p: Patient) => {
    const item = await addPatientToQueue({
      clinicId: clinic.id,
      patientId: p.id,
      patientName: p.fullName,
      patientPhone: p.phone,
      reason: "OPD Visit",
    });
    toast.success(`Added ${p.fullName} to queue (Token #${item.tokenNumber})`);
  };

  const timelineVisits = selectedTimelinePatient
    ? consultations.filter((c) => c.patientId === selectedTimelinePatient.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, phone, allergy..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Button
          onClick={() => setShowForm((v) => !v)}
          className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
        >
          <UserPlus className="mr-1.5 h-4 w-4" />
          {showForm ? "Close Form" : "Register New Patient"}
        </Button>
      </div>

      {showForm && (
        <Card className="rounded-2xl border-emerald-500/30 shadow-none">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-base">New Patient Registration</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Full Name *</Label>
                  <Input
                    required
                    placeholder="e.g., Priya Nair"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone *</Label>
                  <Input
                    required
                    placeholder="+91 98..."
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    placeholder="patient@example.com"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <select
                    value={form.gender}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        gender: e.target.value as Patient["gender"],
                      }))
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Age</Label>
                  <Input
                    type="number"
                    min={0}
                    max={120}
                    placeholder="32"
                    value={form.age}
                    onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Blood Group</Label>
                  <Input
                    placeholder="O+, B+, AB+"
                    value={form.bloodGroup}
                    onChange={(e) => setForm((p) => ({ ...p, bloodGroup: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Allergies</Label>
                  <Input
                    placeholder="Penicillin, Sulfa, None"
                    value={form.allergies}
                    onChange={(e) => setForm((p) => ({ ...p, allergies: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Chronic Conditions / Notes</Label>
                <Input
                  placeholder="e.g., Type 2 DM, Hypertension"
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  {saving ? "Saving..." : "Save Patient"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Patient Timeline Drawer */}
      {selectedTimelinePatient && (
        <Card className="rounded-2xl border-cyan-500/40 bg-card/95 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 py-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-cyan-400" />
              <div>
                <CardTitle className="text-base">
                  Clinical Timeline — {selectedTimelinePatient.fullName}
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {selectedTimelinePatient.gender}
                  {selectedTimelinePatient.age
                    ? ` · ${selectedTimelinePatient.age} yrs`
                    : ""}{" "}
                  · {selectedTimelinePatient.phone}
                  {selectedTimelinePatient.allergies
                    ? ` · Allergy: ${selectedTimelinePatient.allergies}`
                    : ""}
                </p>
              </div>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setSelectedTimelinePatient(null)}
              aria-label="Close timeline"
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>

          <CardContent className="space-y-3 p-5">
            {timelineVisits.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No consultations recorded yet for this patient.
              </p>
            ) : (
              timelineVisits.map((visit) => (
                <div
                  key={visit.id}
                  className="space-y-2.5 rounded-xl border border-border/70 bg-muted/20 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-sm font-semibold">
                        {visit.diagnosis || visit.chiefComplaint}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {new Date(visit.createdAt).toLocaleDateString("en-IN", {
                          dateStyle: "medium",
                        })}
                      </Badge>
                      <Badge variant="secondary" className="tabular-nums">
                        {formatFee(visit.feeCharged, clinic.currency)} · {visit.paymentMethod}
                      </Badge>
                      {visit.prescriptions.length > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px]"
                          onClick={() =>
                            onOpenConsult(
                              selectedTimelinePatient.id,
                              undefined,
                              undefined,
                              visit.prescriptions
                            )
                          }
                        >
                          <RotateCcw className="mr-1 h-3 w-3 text-emerald-400" />
                          Repeat Rx
                        </Button>
                      )}
                    </div>
                  </div>

                  <p className="tabular-nums text-muted-foreground">
                    <strong>Vitals:</strong> BP {visit.vitals.bp || "—"} · Pulse{" "}
                    {visit.vitals.pulse || "—"} · Temp {visit.vitals.temp || "—"} ·
                    SpO₂ {visit.vitals.spo2 || "—"}
                  </p>

                  {visit.prescriptions.length > 0 && (
                    <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
                      {visit.prescriptions.map((m, idx) => (
                        <p key={m.id} className="text-muted-foreground">
                          {idx + 1}. <span className="text-foreground">{m.medicine}</span>{" "}
                          ({m.dosage} · {m.frequency} · {m.duration})
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((patient) => {
          const patientVisits = consultations.filter(
            (c) => c.patientId === patient.id
          );
          const lastRx = patientVisits.find((v) => v.prescriptions.length > 0);

          return (
            <Card key={patient.id} className="rounded-2xl border-border/80 shadow-none">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold">{patient.fullName}</h3>
                    <p className="text-xs text-muted-foreground">
                      {patient.gender}
                      {patient.age ? ` · ${patient.age} yrs` : ""} · {patient.phone}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {patient.bloodGroup && (
                      <Badge variant="outline">{patient.bloodGroup}</Badge>
                    )}
                    <Badge variant="secondary">{patientVisits.length} visits</Badge>
                  </div>
                </div>

                {patient.allergies &&
                  patient.allergies.toLowerCase() !== "none known" && (
                    <p className="mt-2.5 text-xs font-medium text-rose-500">
                      Allergy: {patient.allergies}
                    </p>
                  )}
                {patient.notes && (
                  <p className="mt-1 text-xs text-muted-foreground">{patient.notes}</p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedTimelinePatient(patient)}
                  >
                    <History className="mr-1 h-3.5 w-3.5 text-cyan-400" />
                    Timeline
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleQueue(patient)}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Queue
                  </Button>
                  {lastRx && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onOpenConsult(
                          patient.id,
                          undefined,
                          undefined,
                          lastRx.prescriptions
                        )
                      }
                    >
                      <RotateCcw className="mr-1 h-3.5 w-3.5 text-emerald-400" />
                      Repeat Rx
                    </Button>
                  )}
                  <Button
                    size="sm"
                    className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                    onClick={() => onOpenConsult(patient.id)}
                  >
                    <Stethoscope className="mr-1 h-3.5 w-3.5" />
                    Consult
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
