import type { Clinic, Consultation } from "@/types/calcuhealth";
import { formatFee } from "./slots.ts";

function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const target = normalizePhoneForWhatsApp(phone);
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function buildTurnAlertMessage(
  clinic: Clinic,
  patientName: string,
  tokenNumber: number
): string {
  return `Hello ${patientName}, your turn is coming up soon at ${clinic.name} (${clinic.doctorName}). Your Token is #${tokenNumber}. Please be ready near the consultation room.`;
}

export function buildBookingConfirmMessage(
  clinic: Clinic,
  patientName: string,
  startAtIso: string
): string {
  const when = new Date(startAtIso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return `Hello ${patientName}, your appointment with ${clinic.doctorName} at ${clinic.name} is confirmed for ${when}. Fee: ${formatFee(clinic.consultationFee, clinic.currency)}.`;
}

export function buildRxSummaryMessage(
  clinic: Clinic,
  consultation: Consultation
): string {
  const meds =
    consultation.prescriptions.length > 0
      ? consultation.prescriptions
          .map(
            (m, i) =>
              `${i + 1}. ${m.medicine} (${m.dosage}, ${m.frequency}, ${m.duration})`
          )
          .join("\n")
      : "No medicines prescribed.";

  return [
    `*${clinic.name}* — ${clinic.doctorName}`,
    `Patient: ${consultation.patientName}`,
    `Diagnosis: ${consultation.diagnosis || "—"}`,
    "",
    `*Rx:*`,
    meds,
    consultation.advice ? `\n*Advice:* ${consultation.advice}` : "",
    consultation.followUpDate
      ? `\n*Follow-up:* ${new Date(consultation.followUpDate).toLocaleDateString("en-IN")}`
      : "",
    `\nBill: ${formatFee(consultation.feeCharged, clinic.currency)} (${consultation.paymentStatus})`,
  ]
    .filter(Boolean)
    .join("\n");
}
