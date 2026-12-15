import assert from "node:assert/strict";
import test from "node:test";
import { canTransition } from "../src/features/queue/utils/queue-machine.ts";
import {
  buildDocAssistSummary,
  parseClinicalShorthand,
} from "../src/lib/ai-scribe.ts";
import {
  formatFee,
  generateDaySlots,
  slugifyClinicName,
} from "../src/lib/slots.ts";
import { buildWhatsAppUrl } from "../src/lib/whatsapp.ts";
import type { Appointment, WorkingHours } from "../src/types/calcuhealth.ts";

test("slugifyClinicName creates clean URL slugs", () => {
  assert.equal(
    slugifyClinicName("  Dr. Arjun Mehta's Care Clinic! "),
    "dr-arjun-mehta-s-care-clinic"
  );
  assert.equal(slugifyClinicName("SmileCraft & Dental"), "smilecraft-dental");
});

test("formatFee formats INR and USD currencies cleanly", () => {
  assert.equal(formatFee(500, "INR"), "₹500");
  assert.equal(formatFee(1500, "INR"), "₹1,500");
  assert.equal(formatFee(75, "USD"), "$75");
});

test("generateDaySlots respects working days, break hours, and booked slots", () => {
  const hours: WorkingHours = {
    start: "09:00",
    end: "12:00",
    breakStart: "10:00",
    breakEnd: "11:00",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  };

  // Monday 2026-12-21
  const now = new Date(2026, 11, 21, 8, 0, 0);
  const existing: Appointment[] = [
    {
      id: "a1",
      clinicId: "c1",
      patientId: "p1",
      patientName: "Test",
      patientPhone: "999",
      doctorName: "Dr. Test",
      startAt: new Date(2026, 11, 21, 9, 30, 0).toISOString(),
      endAt: new Date(2026, 11, 21, 10, 0, 0).toISOString(),
      status: "scheduled",
      bookingSource: "online",
      reason: "Checkup",
      notes: "",
      createdAt: now.toISOString(),
    },
    {
      id: "a2",
      clinicId: "c1",
      patientId: "p2",
      patientName: "Cancelled",
      patientPhone: "888",
      doctorName: "Dr. Test",
      startAt: new Date(2026, 11, 21, 11, 0, 0).toISOString(),
      endAt: new Date(2026, 11, 21, 11, 30, 0).toISOString(),
      status: "cancelled",
      bookingSource: "online",
      reason: "Checkup",
      notes: "",
      createdAt: now.toISOString(),
    },
  ];

  const slots = generateDaySlots("2026-12-21", hours, 30, existing, now);
  // 09:00, 09:30 (booked), [10:00-11:00 break], 11:00 (open because cancelled), 11:30 (open)
  assert.equal(slots.length, 4);
  assert.equal(slots[0].booked, false);
  assert.equal(slots[1].booked, true);
  assert.equal(slots[2].booked, false);
  assert.equal(slots[3].booked, false);

  // Sunday 2026-12-20 is closed
  const closedSlots = generateDaySlots("2026-12-20", hours, 30, existing, now);
  assert.equal(closedSlots.length, 0);

  // Blocked holiday date returns 0 slots
  const holidaySlots = generateDaySlots(
    "2026-12-21",
    { ...hours, blockedDates: ["2026-12-21"] },
    30,
    existing,
    now
  );
  assert.equal(holidaySlots.length, 0);
});

test("queue state machine enforces valid clinical flow", () => {
  assert.equal(canTransition("waiting", "called"), true);
  assert.equal(canTransition("called", "checked_in"), true);
  assert.equal(canTransition("checked_in", "consulting"), true);
  assert.equal(canTransition("consulting", "completed"), true);

  assert.equal(canTransition("waiting", "completed"), false);
  assert.equal(canTransition("completed", "waiting"), false);
  assert.equal(canTransition("cancelled", "called"), false);
});

test("parseClinicalShorthand extracts vitals, diagnosis, and prescriptions", () => {
  const parsed = parseClinicalShorthand(
    "BP 126/80 pulse 84 temp 100.8F fever sore throat, viral pharyngitis, para 650 sos, cetirizine, warm gargles"
  );
  assert.equal(parsed.vitals.bp, "126/80");
  assert.equal(parsed.vitals.pulse, "84");
  assert.equal(parsed.vitals.temp, "100.8");
  assert.equal(parsed.diagnosis, "Acute Viral Pharyngitis / URI");
  assert.equal(parsed.prescriptions.length, 2);
});

test("buildWhatsAppUrl normalizes 10-digit Indian phone numbers cleanly", () => {
  const url = buildWhatsAppUrl("98450 21345", "Token #2 ready");
  assert.equal(
    url,
    "https://wa.me/919845021345?text=Token%20%232%20ready"
  );
});

test("buildDocAssistSummary summarizes allergies and latest visit", () => {
  const summary = buildDocAssistSummary(
    {
      id: "p1",
      clinicId: "c1",
      fullName: "Vikram Malhotra",
      phone: "9900166789",
      email: "",
      gender: "Male",
      age: 54,
      dateOfBirth: "1972-09-20",
      bloodGroup: "B+",
      allergies: "Penicillin",
      notes: "",
      createdAt: new Date().toISOString(),
    },
    [
      {
        id: "cons-1",
        clinicId: "c1",
        patientId: "p1",
        patientName: "Vikram Malhotra",
        doctorName: "Dr. Mehta",
        vitals: { bp: "134/84", pulse: "78", temp: "98.4", weight: "78", spo2: "98" },
        chiefComplaint: "Follow up",
        symptoms: "",
        diagnosis: "Type 2 DM",
        prescriptions: [],
        advice: "",
        followUpDate: "",
        customFields: {},
        lineItems: [],
        feeCharged: 500,
        paymentMethod: "UPI",
        paymentStatus: "paid",
        createdAt: new Date().toISOString(),
      },
    ]
  );

  assert.ok(summary);
  assert.equal(summary.allergyAlert, "Penicillin");
  assert.equal(summary.lastDiagnosis, "Type 2 DM");
  assert.equal(summary.visitCount, 1);
  assert.ok(summary.latestVitals.includes("BP 134/84"));
});
