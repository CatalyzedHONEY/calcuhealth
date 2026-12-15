import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateClinic } from "@/lib/calcuhealth-store";
import { slugifyClinicName } from "@/lib/slots";
import type {
  Clinic,
  CustomClinicalField,
  CustomFieldType,
  RxTemplateItem,
} from "@/types/calcuhealth";
import { toast } from "sonner";

interface ClinicSetupTabProps {
  clinic: Clinic;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function ClinicSetupTab({ clinic }: ClinicSetupTabProps) {
  const [form, setForm] = useState({
    name: clinic.name,
    slug: clinic.slug,
    doctorName: clinic.doctorName,
    qualifications: clinic.qualifications,
    regNumber: clinic.regNumber,
    specialty: clinic.specialty,
    tagline: clinic.tagline,
    bio: clinic.bio,
    phone: clinic.phone,
    address: clinic.address,
    city: clinic.city,
    consultationFee: String(clinic.consultationFee),
    slotDurationMins: String(clinic.slotDurationMins),
    start: clinic.workingHours.start,
    end: clinic.workingHours.end,
    days: clinic.workingHours.days,
    isPublished: clinic.isPublished,
    acceptingOnlineBookings: clinic.acceptingOnlineBookings,
  });

  const [fields, setFields] = useState<CustomClinicalField[]>(clinic.requiredFields);
  const [blockedDates, setBlockedDates] = useState<string[]>(
    clinic.workingHours.blockedDates ?? []
  );
  const [newBlockedDate, setNewBlockedDate] = useState("");
  const [rxTemplates, setRxTemplates] = useState<RxTemplateItem[]>(
    clinic.rxTemplates
  );
  const [tplName, setTplName] = useState("");
  const [tplDiagnosis, setTplDiagnosis] = useState("");
  const [tplAdvice, setTplAdvice] = useState("");
  const [tplMedName, setTplMedName] = useState("");
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldType, setNewFieldType] = useState<CustomFieldType>("text");
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const toggleDay = (day: string) => {
    setForm((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day],
    }));
  };

  const toggleFieldFlag = (id: string, prop: "enabled" | "required") => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [prop]: !f[prop] } : f))
    );
  };

  const addCustomField = () => {
    if (!newFieldLabel.trim()) {
      toast.error("Enter a label for your custom field.");
      return;
    }
    const key = slugifyClinicName(newFieldLabel).replace(/-/g, "_");
    setFields((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        key: `${key}_${Date.now().toString(36).slice(-3)}`,
        label: newFieldLabel.trim(),
        type: newFieldType,
        required: newFieldRequired,
        enabled: true,
        placeholder: `Enter ${newFieldLabel.trim().toLowerCase()}`,
        section: "custom",
      },
    ]);
    setNewFieldLabel("");
    setNewFieldRequired(false);
    toast.success("Custom field added—click Save All Changes to persist.");
  };

  const removeCustomField = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateClinic(clinic.id, {
        name: form.name.trim(),
        slug: slugifyClinicName(form.slug),
        doctorName: form.doctorName.trim(),
        qualifications: form.qualifications.trim(),
        regNumber: form.regNumber.trim(),
        specialty: form.specialty.trim(),
        tagline: form.tagline.trim(),
        bio: form.bio.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        consultationFee: Number(form.consultationFee) || 500,
        slotDurationMins: Number(form.slotDurationMins) || 15,
        workingHours: {
          ...clinic.workingHours,
          start: form.start,
          end: form.end,
          days: form.days,
          blockedDates,
        },
        isPublished: form.isPublished,
        acceptingOnlineBookings: form.acceptingOnlineBookings,
        requiredFields: fields,
        rxTemplates,
      });
      toast.success("Clinic profile & consultation fields updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const publicUrl = `${window.location.origin}/c/${slugifyClinicName(form.slug)}`;

  const copyLink = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success("Public clinic link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Public Presence Banner */}
      <Card className="rounded-2xl border-emerald-500/30 bg-emerald-500/5 shadow-none">
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Your Public CalcuHEALTH Presence
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">{publicUrl}</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={copyLink}>
              {copied ? (
                <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="mr-1.5 h-3.5 w-3.5" />
              )}
              {copied ? "Copied" : "Copy Link"}
            </Button>
            <Button type="button" size="sm" asChild>
              <Link to={`/c/${clinic.slug}`} target="_blank">
                Preview Public Page
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Doctor & Clinic Details */}
      <Card className="rounded-2xl shadow-none">
        <CardHeader className="border-b border-border py-4">
          <CardTitle className="text-base">Doctor &amp; Clinic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Doctor Full Name *</Label>
              <Input
                required
                value={form.doctorName}
                onChange={(e) => setForm((p) => ({ ...p, doctorName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Qualifications</Label>
              <Input
                value={form.qualifications}
                onChange={(e) =>
                  setForm((p) => ({ ...p, qualifications: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Medical Registration No.</Label>
              <Input
                value={form.regNumber}
                onChange={(e) => setForm((p) => ({ ...p, regNumber: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Clinic Name *</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Specialty</Label>
              <Input
                value={form.specialty}
                onChange={(e) => setForm((p) => ({ ...p, specialty: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Public URL Slug</Label>
              <Input
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Clinic Tagline (shown on public directory)</Label>
            <Input
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Doctor Bio / Experience</Label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Clinic Address</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Clinic Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Consultation Fee (₹)</Label>
              <Input
                type="number"
                min={0}
                value={form.consultationFee}
                onChange={(e) =>
                  setForm((p) => ({ ...p, consultationFee: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Slot Duration (mins)</Label>
              <Input
                type="number"
                min={5}
                max={120}
                value={form.slotDurationMins}
                onChange={(e) =>
                  setForm((p) => ({ ...p, slotDurationMins: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Opening Time</Label>
              <Input
                type="time"
                value={form.start}
                onChange={(e) => setForm((p) => ({ ...p, start: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Closing Time</Label>
              <Input
                type="time"
                value={form.end}
                onChange={(e) => setForm((p) => ({ ...p, end: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Working Days</Label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const active = form.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-border bg-background text-muted-foreground"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Holiday / Leave Dates (Blocked on Online Booking)</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="date"
                className="max-w-xs"
                value={newBlockedDate}
                onChange={(e) => setNewBlockedDate(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!newBlockedDate) return;
                  if (!blockedDates.includes(newBlockedDate)) {
                    setBlockedDates((prev) => [...prev, newBlockedDate].sort());
                  }
                  setNewBlockedDate("");
                }}
              >
                Block Date
              </Button>
            </div>
            {blockedDates.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {blockedDates.map((d) => (
                  <Badge key={d} variant="outline" className="gap-1.5">
                    {d}
                    <button
                      type="button"
                      onClick={() =>
                        setBlockedDates((prev) => prev.filter((item) => item !== d))
                      }
                      className="text-destructive"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-6 pt-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  setForm((p) => ({ ...p, isPublished: e.target.checked }))
                }
              />
              Show clinic in CalcuHEALTH public directory
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.acceptingOnlineBookings}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    acceptingOnlineBookings: e.target.checked,
                  }))
                }
              />
              Accept online slot bookings
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Required Fields Configurator */}
      <Card className="rounded-2xl shadow-none">
        <CardHeader className="border-b border-border py-4">
          <CardTitle className="text-base">
            Consultation Fields &amp; Required Rules
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Customize which fields appear in your Consult &amp; Rx form and which
            ones are mandatory.
          </p>
        </CardHeader>

        <CardContent className="space-y-4 p-6">
          <div className="divide-y divide-border rounded-xl border border-border">
            {fields.map((field) => (
              <div
                key={field.id}
                className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2.5">
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {field.section}
                  </Badge>
                  <span className="text-sm font-medium">{field.label}</span>
                </div>

                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={field.enabled}
                      onChange={() => toggleFieldFlag(field.id, "enabled")}
                    />
                    Visible
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={field.required}
                      disabled={!field.enabled}
                      onChange={() => toggleFieldFlag(field.id, "required")}
                    />
                    Required
                  </label>
                  {field.section === "custom" && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      onClick={() => removeCustomField(field.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 rounded-xl border border-dashed border-border p-4 sm:grid-cols-12">
            <Input
              className="sm:col-span-5"
              placeholder="Add custom field (e.g., Tooth #, Blood Sugar, LMP)"
              value={newFieldLabel}
              onChange={(e) => setNewFieldLabel(e.target.value)}
            />
            <select
              value={newFieldType}
              onChange={(e) => setNewFieldType(e.target.value as CustomFieldType)}
              className="flex h-9 rounded-md border border-input bg-background px-3 text-sm sm:col-span-3"
            >
              <option value="text">Short Text</option>
              <option value="number">Number</option>
              <option value="textarea">Long Note</option>
            </select>
            <label className="flex items-center gap-1.5 px-2 text-xs sm:col-span-2">
              <input
                type="checkbox"
                checked={newFieldRequired}
                onChange={(e) => setNewFieldRequired(e.target.checked)}
              />
              Required
            </label>
            <Button
              type="button"
              variant="outline"
              onClick={addCustomField}
              className="sm:col-span-2"
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Rx Templates Manager */}
      <Card className="rounded-2xl shadow-none">
        <CardHeader className="border-b border-border py-4">
          <CardTitle className="text-base">
            Saved Prescription (Rx) Templates
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Create 1-click consultation templates for common cases.
          </p>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          {rxTemplates.length > 0 && (
            <div className="divide-y divide-border rounded-xl border border-border">
              {rxTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{tpl.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {tpl.diagnosis} · {tpl.medicines.length} medicines
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() =>
                      setRxTemplates((prev) => prev.filter((t) => t.id !== tpl.id))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 rounded-xl border border-dashed border-border p-4 sm:grid-cols-12">
            <Input
              className="sm:col-span-3"
              placeholder="Template name (e.g. Migraine)"
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
            />
            <Input
              className="sm:col-span-3"
              placeholder="Diagnosis"
              value={tplDiagnosis}
              onChange={(e) => setTplDiagnosis(e.target.value)}
            />
            <Input
              className="sm:col-span-3"
              placeholder="Primary medicine"
              value={tplMedName}
              onChange={(e) => setTplMedName(e.target.value)}
            />
            <Input
              className="sm:col-span-2"
              placeholder="Advice"
              value={tplAdvice}
              onChange={(e) => setTplAdvice(e.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              className="sm:col-span-1"
              onClick={() => {
                if (!tplName.trim()) {
                  toast.error("Enter a template name.");
                  return;
                }
                setRxTemplates((prev) => [
                  ...prev,
                  {
                    id: `tpl-${Date.now()}`,
                    name: tplName.trim(),
                    diagnosis: tplDiagnosis.trim(),
                    advice: tplAdvice.trim(),
                    medicines: tplMedName.trim()
                      ? [
                          {
                            id: `m-${Date.now()}`,
                            medicine: tplMedName.trim(),
                            dosage: "1 tab",
                            frequency: "1-0-1",
                            duration: "5 days",
                            instructions: "After food",
                          },
                        ]
                      : [],
                  },
                ]);
                setTplName("");
                setTplDiagnosis("");
                setTplAdvice("");
                setTplMedName("");
                toast.success("Template added—click Save All Clinic Settings.");
              }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          type="submit"
          size="lg"
          disabled={saving}
          className="bg-emerald-600 text-white hover:bg-emerald-700"
        >
          <Save className="mr-2 h-4 w-4" />
          {saving ? "Saving..." : "Save All Clinic Settings"}
        </Button>
      </div>
    </form>
  );
}
