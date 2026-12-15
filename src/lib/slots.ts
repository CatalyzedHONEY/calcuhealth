import type { Appointment, WorkingHours } from "@/types/calcuhealth";

export function slugifyClinicName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function formatFee(amount: number, currency = "INR"): string {
  if (currency === "INR") {
    return `₹${amount.toLocaleString("en-IN")}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface TimeSlot {
  isoStart: string;
  isoEnd: string;
  label: string;
  booked: boolean;
}

function parseHHMM(hhmm: string): { h: number; m: number } {
  const [hStr, mStr] = hhmm.split(":");
  return {
    h: Number(hStr) || 0,
    m: Number(mStr) || 0,
  };
}

export function generateDaySlots(
  dateStr: string, // YYYY-MM-DD
  workingHours: WorkingHours,
  slotDurationMins: number,
  existingAppointments: Appointment[],
  now: Date = new Date()
): TimeSlot[] {
  const [y, mo, d] = dateStr.split("-").map(Number);
  if (!y || !mo || !d) return [];

  if (workingHours.blockedDates?.includes(dateStr)) {
    return [];
  }

  const targetDate = new Date(y, mo - 1, d);
  const weekday = targetDate.toLocaleDateString("en-US", { weekday: "short" });
  if (!workingHours.days.includes(weekday)) {
    return [];
  }

  const startTime = parseHHMM(workingHours.start);
  const endTime = parseHHMM(workingHours.end);
  const breakStart = workingHours.breakStart ? parseHHMM(workingHours.breakStart) : null;
  const breakEnd = workingHours.breakEnd ? parseHHMM(workingHours.breakEnd) : null;

  const startMins = startTime.h * 60 + startTime.m;
  const endMins = endTime.h * 60 + endTime.m;
  const breakStartMins = breakStart ? breakStart.h * 60 + breakStart.m : null;
  const breakEndMins = breakEnd ? breakEnd.h * 60 + breakEnd.m : null;
  const step = Math.max(5, slotDurationMins || 15);

  const activeBookedStarts = new Set(
    existingAppointments
      .filter((a) => a.status !== "cancelled" && a.status !== "no_show")
      .map((a) => {
        const dt = new Date(a.startAt);
        return `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}-${dt.getHours()}-${dt.getMinutes()}`;
      })
  );

  const slots: TimeSlot[] = [];
  for (let mins = startMins; mins + step <= endMins; mins += step) {
    if (
      breakStartMins !== null &&
      breakEndMins !== null &&
      mins >= breakStartMins &&
      mins < breakEndMins
    ) {
      continue;
    }

    const slotStart = new Date(y, mo - 1, d, Math.floor(mins / 60), mins % 60, 0, 0);
    const slotEnd = new Date(slotStart.getTime() + step * 60_000);

    // Skip slots already in the past
    if (slotStart.getTime() <= now.getTime() - 5 * 60_000) {
      continue;
    }

    const key = `${slotStart.getFullYear()}-${slotStart.getMonth()}-${slotStart.getDate()}-${slotStart.getHours()}-${slotStart.getMinutes()}`;
    const label = slotStart.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    slots.push({
      isoStart: slotStart.toISOString(),
      isoEnd: slotEnd.toISOString(),
      label,
      booked: activeBookedStarts.has(key),
    });
  }

  return slots;
}
