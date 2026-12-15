import type {
  Consultation,
  Patient,
  PrescriptionItem,
  Vitals,
} from "../types/calcuhealth.ts";

export interface DocAssistSummary {
  headline: string;
  allergyAlert: string | null;
  latestVitals: string;
  lastDiagnosis: string;
  visitCount: number;
}

export function buildDocAssistSummary(
  patient: Patient | undefined,
  pastVisits: Consultation[]
): DocAssistSummary | null {
  if (!patient) return null;
  const sorted = [...pastVisits].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const latest = sorted[0];
  const allergy =
    patient.allergies &&
    patient.allergies.trim().length > 0 &&
    patient.allergies.toLowerCase() !== "none known" &&
    patient.allergies.toLowerCase() !== "none"
      ? patient.allergies
      : null;

  const latestVitals = latest
    ? [
        latest.vitals.bp ? `BP ${latest.vitals.bp}` : "",
        latest.vitals.pulse ? `HR ${latest.vitals.pulse}` : "",
        latest.vitals.temp ? `${latest.vitals.temp}°F` : "",
      ]
        .filter(Boolean)
        .join(" · ") || "No vitals logged"
    : "First recorded visit";

  const lastDiagnosis = latest?.diagnosis || latest?.chiefComplaint || "No prior diagnosis";

  return {
    headline: `${patient.fullName} · ${patient.gender}${patient.age ? `, ${patient.age}y` : ""} · ${sorted.length} prior visit${sorted.length === 1 ? "" : "s"}`,
    allergyAlert: allergy,
    latestVitals,
    lastDiagnosis,
    visitCount: sorted.length,
  };
}

export interface ParsedClinicalNote {
  vitals: Partial<Vitals>;
  chiefComplaint?: string;
  diagnosis?: string;
  advice?: string;
  prescriptions: PrescriptionItem[];
}

export function parseClinicalShorthand(raw: string): ParsedClinicalNote {
  const text = raw.trim();
  const vitals: Partial<Vitals> = {};

  const bpMatch = text.match(/bp\s*[:=]?\s*(\d{2,3}\/\d{2,3})/i);
  if (bpMatch) vitals.bp = bpMatch[1];

  const pulseMatch = text.match(/(?:pulse|hr|pr)\s*[:=]?\s*(\d{2,3})/i);
  if (pulseMatch) vitals.pulse = pulseMatch[1];

  const tempMatch = text.match(/(?:temp|t)\s*[:=]?\s*(\d{2,3}(?:\.\d)?)\s*(?:°?f|f)?/i);
  if (tempMatch) vitals.temp = tempMatch[1];

  const spo2Match = text.match(/(?:spo2|o2)\s*[:=]?\s*(\d{2,3})%?/i);
  if (spo2Match) vitals.spo2 = spo2Match[1];

  const weightMatch = text.match(/(?:wt|weight)\s*[:=]?\s*(\d{1,3}(?:\.\d)?)\s*(?:kg)?/i);
  if (weightMatch) vitals.weight = weightMatch[1];

  const prescriptions: PrescriptionItem[] = [];
  const lower = text.toLowerCase();

  if (lower.includes("para") || lower.includes("dolo")) {
    prescriptions.push({
      id: `ai-${Date.now()}-1`,
      medicine: "Tab. Paracetamol 650mg",
      dosage: "1 tab",
      frequency: lower.includes("sos") ? "SOS (max 3/day)" : "1-0-1",
      duration: "3 days",
      instructions: "After food for fever/pain",
    });
  }

  if (lower.includes("cetirizine") || lower.includes("cetz")) {
    prescriptions.push({
      id: `ai-${Date.now()}-2`,
      medicine: "Tab. Cetirizine 10mg",
      dosage: "1 tab",
      frequency: "0-0-1",
      duration: "5 days",
      instructions: "At bedtime",
    });
  }

  if (lower.includes("panto") || lower.includes("pan 40") || lower.includes("acidity")) {
    prescriptions.push({
      id: `ai-${Date.now()}-3`,
      medicine: "Cap. Pantoprazole 40mg + Domperidone",
      dosage: "1 cap",
      frequency: "1-0-0",
      duration: "14 days",
      instructions: "30 mins before breakfast",
    });
  }

  if (lower.includes("amox") || lower.includes("augmentin")) {
    prescriptions.push({
      id: `ai-${Date.now()}-4`,
      medicine: "Tab. Amoxicillin 500mg + Clavulanate 125mg",
      dosage: "1 tab",
      frequency: "1-0-1",
      duration: "5 days",
      instructions: "After food",
    });
  }

  if (lower.includes("telmi") || lower.includes("telmisartan")) {
    prescriptions.push({
      id: `ai-${Date.now()}-5`,
      medicine: "Tab. Telmisartan 40mg",
      dosage: "1 tab",
      frequency: "1-0-0",
      duration: "30 days",
      instructions: "Morning after breakfast",
    });
  }

  let diagnosis = "";
  if (lower.includes("pharyngitis") || lower.includes("sore throat")) {
    diagnosis = "Acute Viral Pharyngitis / URI";
  } else if (lower.includes("gastritis") || lower.includes("acidity")) {
    diagnosis = "Acid Peptic Disease / Acute Gastritis";
  } else if (lower.includes("hypertension") || lower.includes("htn")) {
    diagnosis = "Essential Hypertension — Review";
  } else if (lower.includes("viral") || lower.includes("fever")) {
    diagnosis = "Acute Viral Febrile Illness";
  }

  let chiefComplaint = "";
  const complaintParts: string[] = [];
  if (lower.includes("fever")) complaintParts.push("Fever");
  if (lower.includes("throat")) complaintParts.push("Sore throat");
  if (lower.includes("cough")) complaintParts.push("Cough");
  if (lower.includes("acidity") || lower.includes("gastritis")) {
    complaintParts.push("Epigastric discomfort / acidity");
  }
  if (lower.includes("bp") && lower.includes("review")) {
    complaintParts.push("Routine BP review");
  }
  if (complaintParts.length > 0) {
    chiefComplaint = complaintParts.join(", ");
  }

  let advice = "";
  if (lower.includes("gargle") || lower.includes("throat")) {
    advice = "Warm saline gargles twice daily, adequate hydration, rest.";
  } else if (lower.includes("gastritis") || lower.includes("acidity")) {
    advice = "Avoid spicy/oily foods and empty-stomach caffeine. Small frequent meals.";
  }

  return {
    vitals,
    chiefComplaint: chiefComplaint || undefined,
    diagnosis: diagnosis || undefined,
    advice: advice || undefined,
    prescriptions,
  };
}
