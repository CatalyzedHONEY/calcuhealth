import { useState } from "react";
import {
  Activity,
  CheckCircle2,
  FileText,
  MessageCircle,
  Mic,
  MicOff,
  Plus,
  Printer,
  Receipt,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { CalcuHealthEmblem } from "@/components/BrandMark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COMMON_MEDICINES } from "@/data/medicines";
import { useVoiceDictation } from "@/hooks/useVoiceDictation";
import {
  buildDocAssistSummary,
  parseClinicalShorthand,
} from "@/lib/ai-scribe";
import { saveConsultation } from "@/lib/calcuhealth-store";
import { formatFee } from "@/lib/slots";
import { buildRxSummaryMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import type {
  BillingLineItem,
  Clinic,
  Consultation,
  Patient,
  PrescriptionItem,
  RxTemplateItem,
  Vitals,
} from "@/types/calcuhealth";
import { toast } from "sonner";

interface ConsultationTabProps {
  clinic: Clinic;
  patients: Patient[];
  consultations: Consultation[];
  initialPatientId?: string;
  initialQueueItemId?: string;
  initialAppointmentId?: string;
  initialMedicines?: PrescriptionItem[];
}

const EMPTY_VITALS: Vitals = {
  bp: "",
  pulse: "",
  temp: "",
  weight: "",
  spo2: "",
};

export function ConsultationTab({
  clinic,
  patients,
  consultations,
  initialPatientId,
  initialQueueItemId,
  initialAppointmentId,
  initialMedicines,
}: ConsultationTabProps) {
  const [selectedPatientId, setSelectedPatientId] = useState(
    initialPatientId || patients[0]?.id || ""
  );
  const [shorthand, setShorthand] = useState("");
  const [vitals, setVitals] = useState<Vitals>(EMPTY_VITALS);
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [advice, setAdvice] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [medicines, setMedicines] = useState<PrescriptionItem[]>(() =>
    initialMedicines && initialMedicines.length > 0
      ? initialMedicines.map((m, idx) => ({ ...m, id: `rx-${Date.now()}-${idx}` }))
      : [
          {
            id: "rx-1",
            medicine: "",
            dosage: "1 tab",
            frequency: "1-0-1",
            duration: "5 days",
            instructions: "After food",
          },
        ]
  );

  const [lineItems, setLineItems] = useState<BillingLineItem[]>([
    {
      id: "bill-1",
      label: "Consultation Fee",
      amount: clinic.consultationFee,
    },
  ]);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Cash" | "Card">("UPI");
  const [paymentStatus, setPaymentStatus] = useState<"paid" | "pending">("paid");
  const [saving, setSaving] = useState(false);
  const [savedRecord, setSavedRecord] = useState<Consultation | null>(null);

  const patient = patients.find((p) => p.id === selectedPatientId);
  const pastVisits = consultations.filter((c) => c.patientId === selectedPatientId);
  const docAssist = buildDocAssistSummary(patient, pastVisits);
  const totalBill = lineItems.reduce((sum, li) => sum + (Number(li.amount) || 0), 0);

  const voice = useVoiceDictation((transcript) => {
    setShorthand(transcript);
  });

  const enabledFields = clinic.requiredFields.filter((f) => f.enabled);
  const vitalsFields = enabledFields.filter((f) => f.section === "vitals");
  const clinicalFields = enabledFields.filter((f) => f.section === "clinical");
  const customFields = enabledFields.filter((f) => f.section === "custom");

  const getFieldValue = (key: string): string => {
    if (key in vitals) return vitals[key as keyof Vitals];
    if (key === "chiefComplaint") return chiefComplaint;
    if (key === "symptoms") return symptoms;
    if (key === "diagnosis") return diagnosis;
    if (key === "advice") return advice;
    return customValues[key] ?? "";
  };

  const setFieldValue = (key: string, value: string) => {
    if (key in vitals) {
      setVitals((prev) => ({ ...prev, [key]: value }));
    } else if (key === "chiefComplaint") {
      setChiefComplaint(value);
    } else if (key === "symptoms") {
      setSymptoms(value);
    } else if (key === "diagnosis") {
      setDiagnosis(value);
    } else if (key === "advice") {
      setAdvice(value);
    } else {
      setCustomValues((prev) => ({ ...prev, [key]: value }));
    }
  };

  const handleAiParse = (inputOverride?: string) => {
    const text = inputOverride ?? shorthand;
    if (!text.trim()) {
      toast.error("Enter clinical shorthand first (e.g., BP 120/80 temp 100.4F fever para 650 sos).");
      return;
    }
    const parsed = parseClinicalShorthand(text);
    setVitals((prev) => ({ ...prev, ...parsed.vitals }));
    if (parsed.chiefComplaint) setChiefComplaint(parsed.chiefComplaint);
    if (parsed.diagnosis) setDiagnosis(parsed.diagnosis);
    if (parsed.advice) setAdvice(parsed.advice);
    if (parsed.prescriptions.length > 0) setMedicines(parsed.prescriptions);
    toast.success("AI Scribe structured your vitals, diagnosis & Rx!");
  };

  const applyTemplate = (tpl: RxTemplateItem) => {
    setDiagnosis(tpl.diagnosis);
    setAdvice(tpl.advice);
    setMedicines(
      tpl.medicines.map((m, idx) => ({
        ...m,
        id: `rx-${Date.now()}-${idx}`,
      }))
    );
    toast.success(`Applied template: ${tpl.name}`);
  };

  const addMedicineRow = () => {
    setMedicines((prev) => [
      ...prev,
      {
        id: `rx-${Date.now()}`,
        medicine: "",
        dosage: "1 tab",
        frequency: "1-0-1",
        duration: "5 days",
        instructions: "After food",
      },
    ]);
  };

  const updateMedicine = (
    id: string,
    field: keyof PrescriptionItem,
    value: string
  ) => {
    setMedicines((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        if (field === "medicine") {
          const catalogMatch = COMMON_MEDICINES.find(
            (item) => item.name.toLowerCase() === value.trim().toLowerCase()
          );
          if (catalogMatch) {
            return {
              ...m,
              medicine: catalogMatch.name,
              dosage: catalogMatch.defaultDosage,
              frequency: catalogMatch.defaultFrequency,
              duration: catalogMatch.defaultDuration,
              instructions: catalogMatch.defaultInstructions,
            };
          }
        }
        return { ...m, [field]: value };
      })
    );
  };

  const removeMedicine = (id: string) => {
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  };

  const addBillItem = (presetLabel = "", presetAmount = 0) => {
    setLineItems((prev) => [
      ...prev,
      {
        id: `bill-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label: presetLabel,
        amount: presetAmount,
      },
    ]);
  };

  const updateBillItem = (
    id: string,
    field: "label" | "amount",
    value: string
  ) => {
    setLineItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: field === "amount" ? Number(value) || 0 : value,
            }
          : item
      )
    );
  };

  const removeBillItem = (id: string) => {
    setLineItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) {
      toast.error("Please select a patient first.");
      return;
    }

    for (const field of enabledFields) {
      if (field.required && !getFieldValue(field.key).trim()) {
        toast.error(`Required field missing: ${field.label}`);
        return;
      }
    }

    const cleanMeds = medicines.filter((m) => m.medicine.trim().length > 0);
    const cleanLineItems = lineItems.filter((li) => li.label.trim().length > 0);
    setSaving(true);
    try {
      const record = await saveConsultation({
        clinicId: clinic.id,
        patientId: patient.id,
        patientName: patient.fullName,
        doctorName: clinic.doctorName,
        appointmentId: initialAppointmentId,
        queueItemId: initialQueueItemId,
        vitals,
        chiefComplaint: chiefComplaint.trim(),
        symptoms: symptoms.trim(),
        diagnosis: diagnosis.trim(),
        prescriptions: cleanMeds,
        advice: advice.trim(),
        followUpDate,
        customFields: customValues,
        lineItems: cleanLineItems,
        feeCharged: totalBill,
        paymentMethod,
        paymentStatus,
      });
      setSavedRecord(record);
      toast.success("Consultation, Rx & Bill saved!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Left 2 cols: Clinical Form & Rx Builder */}
      <div className="space-y-5 xl:col-span-2">
        {savedRecord ? (
          <Card className="rounded-2xl border-emerald-500/40 shadow-none">
            <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-border print:hidden">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <CardTitle className="text-base">
                  Rx &amp; Receipt Ready — {savedRecord.patientName}
                </CardTitle>
              </div>
              <div className="flex flex-wrap gap-2">
                {patient?.phone && (
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={buildWhatsAppUrl(
                        patient.phone,
                        buildRxSummaryMessage(clinic, savedRecord)
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                      Share on WhatsApp
                    </a>
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="mr-1.5 h-3.5 w-3.5" />
                  Print / Save PDF
                </Button>
                <Button
                  size="sm"
                  className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                  onClick={() => {
                    setSavedRecord(null);
                    setVitals(EMPTY_VITALS);
                    setChiefComplaint("");
                    setSymptoms("");
                    setDiagnosis("");
                    setAdvice("");
                    setShorthand("");
                    setCustomValues({});
                  }}
                >
                  Start Next Consult
                </Button>
              </div>
            </CardHeader>

            {/* Printable Prescription & Receipt Sheet */}
            <CardContent className="space-y-5 p-8">
              <div className="flex flex-col justify-between border-b border-border pb-4 sm:flex-row">
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    {clinic.name}
                  </h2>
                  <p className="text-sm font-medium text-emerald-500">
                    {clinic.doctorName} · {clinic.qualifications}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {clinic.specialty}
                    {clinic.regNumber ? ` · Reg: ${clinic.regNumber}` : ""}
                  </p>
                </div>
                <div className="mt-2 text-xs text-muted-foreground sm:mt-0 sm:text-right">
                  <p>{[clinic.address, clinic.city].filter(Boolean).join(", ")}</p>
                  <p>{clinic.phone}</p>
                  <p>
                    Date:{" "}
                    {new Date(savedRecord.createdAt).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-muted/40 px-4 py-2.5 text-xs">
                <span>
                  <strong>Patient:</strong> {savedRecord.patientName}
                </span>
                <span className="tabular-nums">
                  <strong>BP:</strong> {savedRecord.vitals.bp || "—"} |{" "}
                  <strong>Pulse:</strong> {savedRecord.vitals.pulse || "—"} |{" "}
                  <strong>Temp:</strong> {savedRecord.vitals.temp || "—"}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <p>
                  <strong>Chief Complaint:</strong> {savedRecord.chiefComplaint || "—"}
                </p>
                <p>
                  <strong>Diagnosis:</strong> {savedRecord.diagnosis || "—"}
                </p>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Rx — Prescribed Medications
                </h3>
                {savedRecord.prescriptions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No medications listed.</p>
                ) : (
                  <div className="divide-y divide-border rounded-xl border border-border">
                    {savedRecord.prescriptions.map((med, i) => (
                      <div
                        key={med.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                      >
                        <span className="font-medium">
                          {i + 1}. {med.medicine}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {med.dosage} · {med.frequency} · {med.duration} (
                          {med.instructions})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {savedRecord.advice && (
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 text-xs">
                  <strong>Advice:</strong> {savedRecord.advice}
                </div>
              )}

              {/* Itemized Bill Receipt */}
              {savedRecord.lineItems.length > 0 && (
                <div className="rounded-xl border border-border p-4 text-xs">
                  <p className="mb-2 font-bold uppercase tracking-wider text-muted-foreground">
                    Billing Receipt ({savedRecord.paymentMethod} ·{" "}
                    {savedRecord.paymentStatus.toUpperCase()})
                  </p>
                  <div className="space-y-1">
                    {savedRecord.lineItems.map((li) => (
                      <div key={li.id} className="flex justify-between">
                        <span>{li.label}</span>
                        <span className="tabular-nums font-medium">
                          {formatFee(li.amount, clinic.currency)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-border pt-1.5 text-sm font-bold">
                      <span>Total</span>
                      <span className="tabular-nums">
                        {formatFee(savedRecord.feeCharged, clinic.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                <span>
                  Follow-up:{" "}
                  {savedRecord.followUpDate
                    ? new Date(savedRecord.followUpDate).toLocaleDateString("en-IN")
                    : "As needed"}
                </span>
                <span className="flex items-center gap-1.5">
                  <CalcuHealthEmblem className="h-4 w-4" />
                  Powered by CalcuHEALTH
                </span>
              </div>
            </CardContent>
          </Card>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            {/* Medicine Autocomplete Datalist */}
            <datalist id="calcuhealth-medicine-catalog">
              {COMMON_MEDICINES.map((m) => (
                <option key={m.name} value={m.name} />
              ))}
            </datalist>

            {/* DocAssist Patient Context Brief */}
            {docAssist && (
              <div className="hud-frame flex flex-col justify-between gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/[0.06] px-5 py-3.5 sm:flex-row sm:items-center">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Activity className="h-3.5 w-3.5 text-cyan-400" />
                    <span className="font-telemetry text-[10px] uppercase tracking-[0.16em] text-cyan-400">
                      DOCASSIST BRIEF
                    </span>
                    <span className="text-xs font-semibold text-foreground">
                      {docAssist.headline}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <strong>Last Dx:</strong> {docAssist.lastDiagnosis} ·{" "}
                    <span className="tabular-nums">
                      <strong>Prev Vitals:</strong> {docAssist.latestVitals}
                    </span>
                  </p>
                </div>
                {docAssist.allergyAlert && (
                  <Badge className="shrink-0 bg-rose-500/20 text-rose-400 hover:bg-rose-500/25">
                    Allergy: {docAssist.allergyAlert}
                  </Badge>
                )}
              </div>
            )}

            {/* AI Smart Scribe Bar (Voice + Shorthand) */}
            <Card className="overflow-hidden rounded-2xl border-emerald-500/35 bg-gradient-to-br from-emerald-500/10 via-card to-card shadow-none">
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-500">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Smart Scribe — Voice or Shorthand to Rx
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const sample =
                        "BP 126/80 pulse 84 temp 100.8F fever sore throat, viral pharyngitis, para 650 sos, cetirizine, warm gargles";
                      setShorthand(sample);
                      handleAiParse(sample);
                    }}
                    className="rounded-md border border-border bg-background/60 px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    Try Viral Fever Sample
                  </button>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={shorthand}
                    onChange={(e) => setShorthand(e.target.value)}
                    placeholder="Speak or type: BP 130/84 pulse 80 temp 101F fever sore throat, para 650 sos"
                    className="bg-background/80"
                  />
                  <div className="flex gap-2">
                    {voice.supported && (
                      <Button
                        type="button"
                        variant={voice.listening ? "destructive" : "outline"}
                        onClick={voice.toggle}
                        className="shrink-0"
                        title="Dictate clinical notes using browser microphone (₹0)"
                      >
                        {voice.listening ? (
                          <>
                            <MicOff className="mr-1.5 h-3.5 w-3.5 animate-pulse" />
                            Stop Mic
                          </>
                        ) : (
                          <>
                            <Mic className="mr-1.5 h-3.5 w-3.5 text-emerald-400" />
                            Dictate
                          </>
                        )}
                      </Button>
                    )}
                    <Button
                      type="button"
                      onClick={() => handleAiParse()}
                      className="shrink-0 bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                    >
                      <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                      Auto-Fill Note
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Patient Selector + Quick Templates */}
            <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
              <CardContent className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Select Patient *</Label>
                    <select
                      value={selectedPatientId}
                      onChange={(e) => setSelectedPatientId(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName} ({p.phone})
                        </option>
                      ))}
                    </select>
                  </div>

                  {clinic.rxTemplates.length > 0 && (
                    <div className="space-y-1.5">
                      <Label className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                        Quick Rx Templates
                      </Label>
                      <div className="flex flex-wrap gap-1.5">
                        {clinic.rxTemplates.map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => applyTemplate(tpl)}
                            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-500 hover:bg-emerald-500/20"
                          >
                            {tpl.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {patient &&
                  patient.allergies &&
                  patient.allergies.toLowerCase() !== "none known" && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-500">
                      Allergy Alert: {patient.allergies}
                    </div>
                  )}
              </CardContent>
            </Card>

            {/* Vitals */}
            {vitalsFields.length > 0 && (
              <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
                <CardHeader className="border-b border-border/60 py-3.5">
                  <CardTitle className="text-sm font-semibold">Vitals</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-5">
                  {vitalsFields.map((field) => (
                    <div key={field.id} className="space-y-1">
                      <Label className="text-xs">
                        {field.label}
                        {field.required && <span className="text-rose-500"> *</span>}
                      </Label>
                      <Input
                        placeholder={field.placeholder}
                        value={getFieldValue(field.key)}
                        onChange={(e) => setFieldValue(field.key, e.target.value)}
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Clinical & Custom Fields */}
            <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
              <CardHeader className="border-b border-border/60 py-3.5">
                <CardTitle className="text-sm font-semibold">
                  Clinical Notes &amp; Required Fields
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                {[...clinicalFields, ...customFields].map((field) => (
                  <div key={field.id} className="space-y-1.5">
                    <Label className="text-xs">
                      {field.label}
                      {field.required && <span className="text-rose-500"> *</span>}
                    </Label>
                    {field.type === "textarea" ? (
                      <textarea
                        rows={2}
                        placeholder={field.placeholder}
                        value={getFieldValue(field.key)}
                        onChange={(e) => setFieldValue(field.key, e.target.value)}
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      />
                    ) : (
                      <Input
                        type={field.type === "number" ? "number" : "text"}
                        placeholder={field.placeholder}
                        value={getFieldValue(field.key)}
                        onChange={(e) => setFieldValue(field.key, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Prescription Builder with Autocomplete */}
            <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 py-3.5">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    Prescription (Rx)
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground">
                    Type to autocomplete common drugs &amp; auto-fill dosages
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={addMedicineRow}>
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add Medicine
                </Button>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                {medicines.map((med) => (
                  <div
                    key={med.id}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-border/70 p-3 sm:grid-cols-12"
                  >
                    <Input
                      list="calcuhealth-medicine-catalog"
                      className="sm:col-span-4"
                      placeholder="Start typing drug name..."
                      value={med.medicine}
                      onChange={(e) =>
                        updateMedicine(med.id, "medicine", e.target.value)
                      }
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder="Dosage"
                      value={med.dosage}
                      onChange={(e) =>
                        updateMedicine(med.id, "dosage", e.target.value)
                      }
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder="1-0-1"
                      value={med.frequency}
                      onChange={(e) =>
                        updateMedicine(med.id, "frequency", e.target.value)
                      }
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder="Duration"
                      value={med.duration}
                      onChange={(e) =>
                        updateMedicine(med.id, "duration", e.target.value)
                      }
                    />
                    <div className="flex gap-1 sm:col-span-2">
                      <Input
                        placeholder="Notes"
                        value={med.instructions}
                        onChange={(e) =>
                          updateMedicine(med.id, "instructions", e.target.value)
                        }
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => removeMedicine(med.id)}
                        aria-label="Remove medicine"
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}

                <div className="space-y-1 pt-2">
                  <Label className="text-xs">Follow-up Date</Label>
                  <Input
                    type="date"
                    className="max-w-xs"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Itemized Billing */}
            <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
              <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 py-3.5">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Receipt className="h-4 w-4 text-amber-400" />
                  Itemized Billing &amp; Receipt
                </CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "ECG", amount: 300 },
                    { label: "Nebulization", amount: 200 },
                    { label: "Dressing", amount: 250 },
                    { label: "RBS Sugar", amount: 100 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => addBillItem(preset.label, preset.amount)}
                      className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      + {preset.label}
                    </button>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => addBillItem("", 0)}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Item
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 p-5">
                {lineItems.map((li) => (
                  <div key={li.id} className="flex items-center gap-2">
                    <Input
                      className="flex-1"
                      placeholder="Charge label (e.g., Consultation, ECG)"
                      value={li.label}
                      onChange={(e) =>
                        updateBillItem(li.id, "label", e.target.value)
                      }
                    />
                    <Input
                      type="number"
                      min={0}
                      className="w-28 tabular-nums"
                      value={li.amount}
                      onChange={(e) =>
                        updateBillItem(li.id, "amount", e.target.value)
                      }
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => removeBillItem(li.id)}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                ))}

                <div className="grid grid-cols-1 gap-4 border-t border-border/60 pt-3 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Bill</p>
                    <p className="tabular-nums text-xl font-bold text-emerald-400">
                      {formatFee(totalBill, clinic.currency)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Payment Mode</Label>
                    <select
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(
                          e.target.value as "UPI" | "Cash" | "Card"
                        )
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Payment Status</Label>
                    <select
                      value={paymentStatus}
                      onChange={(e) =>
                        setPaymentStatus(e.target.value as "paid" | "pending")
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="paid">Paid</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Button
              type="submit"
              disabled={saving}
              className="h-11 w-full bg-emerald-500 font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
            >
              {saving ? "Saving..." : "Save Consultation, Rx & Receipt"}
            </Button>
          </form>
        )}
      </div>

      {/* Right column: Past Visits */}
      <div className="space-y-4">
        <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
          <CardHeader className="border-b border-border/60 py-3.5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <FileText className="h-4 w-4 text-emerald-500" />
              Patient Visit History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-4">
            {pastVisits.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No prior consultations recorded for this patient.
              </p>
            ) : (
              pastVisits.map((visit) => (
                <div
                  key={visit.id}
                  className="space-y-1.5 rounded-xl border border-border/70 bg-muted/20 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      {visit.diagnosis || visit.chiefComplaint}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {new Date(visit.createdAt).toLocaleDateString("en-IN")}
                    </Badge>
                  </div>
                  <p className="tabular-nums text-muted-foreground">
                    BP: {visit.vitals.bp || "—"} ·{" "}
                    {visit.prescriptions.length} medicines ·{" "}
                    {formatFee(visit.feeCharged, clinic.currency)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
