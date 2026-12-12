import type { TimeSlot } from "@/types/models";
import type { MockDbState } from "./seed";

const ACTIVE_BOOKING_STATUSES = new Set(["PENDING", "CONFIRMED", "IN_PROGRESS"]);

function toDayOfWeekMondayZero(date: Date): number {
  const jsDay = date.getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 6 : jsDay - 1;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Generates real-time 30-min candidate booking slots checking hours, shifts, time-off, and existing locks. */
export function generateSalonSlots(
  db: MockDbState,
  salonId: number,
  dateStr: string,
  serviceIds: number[],
  requestedStaffId?: number | null,
): TimeSlot[] {
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return [];

  const targetDate = new Date(year, month - 1, day, 0, 0, 0, 0);
  const dow = toDayOfWeekMondayZero(targetDate);

  const hours = db.operatingHours.find(
    (h) => h.salon_id === salonId && h.day_of_week === dow,
  );
  if (!hours || hours.is_closed) {
    return [];
  }

  const chosenServices = db.services.filter(
    (s) => s.salon_id === salonId && serviceIds.includes(s.id) && s.is_active,
  );
  const durationMinutes = chosenServices.reduce((acc, s) => acc + s.duration_minutes, 0) || 30;

  let candidateStaff = db.staffProfiles.filter(
    (sp) =>
      sp.salon_id === salonId &&
      sp.is_active &&
      serviceIds.every((id) => sp.service_ids.includes(id)),
  );
  if (requestedStaffId) {
    candidateStaff = candidateStaff.filter((sp) => sp.id === requestedStaffId);
  }
  if (candidateStaff.length === 0) {
    return [];
  }

  const openMin = parseMinutes(hours.open_time);
  const closeMin = parseMinutes(hours.close_time);
  const slots: TimeSlot[] = [];
  const nowMs = Date.now();

  for (let startMin = openMin; startMin + durationMinutes <= closeMin; startMin += 30) {
    const endMin = startMin + durationMinutes;
    const slotStart = new Date(year, month - 1, day, Math.floor(startMin / 60), startMin % 60, 0, 0);
    const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60 * 1000);
    const slotStartMs = slotStart.getTime();
    if (slotStartMs <= nowMs) {
      continue;
    }
    const slotEndMs = slotEnd.getTime();

    const availableStaffIds: number[] = [];

    for (const sp of candidateStaff) {
      const shift = db.staffShifts.find((sh) => sh.staff_id === sp.id && sh.day_of_week === dow);
      if (!shift) continue;
      if (startMin < parseMinutes(shift.start_time) || endMin > parseMinutes(shift.end_time)) {
        continue;
      }

      const blockedByTimeOff = db.staffTimeOff.some((to) => {
        if (to.staff_id !== sp.id) return false;
        const toStart = new Date(to.start_datetime).getTime();
        const toEnd = new Date(to.end_datetime).getTime();
        return slotStartMs < toEnd && slotEndMs > toStart;
      });
      if (blockedByTimeOff) continue;

      const blockedByBooking = db.appointments.some((appt) => {
        if (appt.staff_id !== sp.id || !ACTIVE_BOOKING_STATUSES.has(appt.status)) return false;
        const apptStart = new Date(appt.start_datetime).getTime();
        const apptEnd = new Date(appt.end_datetime).getTime();
        return slotStartMs < apptEnd && slotEndMs > apptStart;
      });
      if (blockedByBooking) continue;

      availableStaffIds.push(sp.id);
    }

    slots.push({
      start_datetime: slotStart.toISOString(),
      end_datetime: slotEnd.toISOString(),
      start_time: formatHHMM(startMin),
      end_time: formatHHMM(endMin),
      available_staff_ids: availableStaffIds,
      available: availableStaffIds.length > 0,
    });
  }

  return slots;
}
