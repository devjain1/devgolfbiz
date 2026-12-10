import { randomUUID } from "node:crypto";
import type { TrackerDatabase } from "./tracker-db";

export type BookingLessonType = {
  key: string;
  label: string;
  price: number;
  minutes: number;
  active: number;
};

export type Booking = {
  id: string;
  date: string;
  start_time: string;
  lesson_type: string;
  lesson_label: string;
  price: number;
  minutes: number;
  student_name: string;
  email: string;
  phone: string;
  notes: string;
  status: "pending" | "confirmed" | "cancelled";
  created_at: string;
  updated_at: string;
};

export type BookingSlot = { time: string; available: boolean };

export function getPacificToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function getPacificNowMinutes() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  return part("hour") * 60 + part("minute");
}

export function isValidCalendarDate(date: unknown): date is string {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T12:00:00.000Z`);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
}

export function minutesFromTime(time: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function isWithinBusinessHours(date: string, startMinute: number, duration: number) {
  const weekday = new Date(`${date}T12:00:00.000Z`).getUTCDay();
  const isWeekend = weekday === 0 || weekday === 6;
  const opensAt = isWeekend ? 8 * 60 : 16 * 60;
  const closesAt = isWeekend ? 17 * 60 : 18 * 60;
  return startMinute >= opensAt && startMinute + duration <= closesAt;
}

function overlaps(start: number, duration: number, otherStart: number, otherDuration: number) {
  return start < otherStart + otherDuration && otherStart < start + duration;
}

export function getAvailableSlots(
  database: TrackerDatabase,
  date: string,
  duration: number,
): BookingSlot[] {
  const bookings = database
    .prepare("SELECT start_time, minutes FROM bookings WHERE date = ? AND status != 'cancelled'")
    .all(date) as { start_time: string; minutes: number }[];
  const blocked = database
    .prepare("SELECT start_time FROM blocked_slots WHERE date = ?")
    .all(date) as { start_time: string }[];

  const weekday = new Date(`${date}T12:00:00.000Z`).getUTCDay();
  const opensAt = weekday === 0 || weekday === 6 ? 8 * 60 : 16 * 60;
  const closesAt = weekday === 0 || weekday === 6 ? 17 * 60 : 18 * 60;
  const slots: BookingSlot[] = [];
  const earliestStart = date === getPacificToday() ? getPacificNowMinutes() + 1 : opensAt;

  for (let start = opensAt; start + duration <= closesAt; start += 30) {
    const time = `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`;
    const hasBooking = bookings.some((booking) => {
      const bookingStart = minutesFromTime(booking.start_time);
      return bookingStart !== null && overlaps(start, duration, bookingStart, booking.minutes);
    });
    const hasBlock = blocked.some((slot) => {
      const blockedStart = minutesFromTime(slot.start_time);
      return blockedStart !== null && overlaps(start, duration, blockedStart, 30);
    });
    slots.push({ time, available: start >= earliestStart && !hasBooking && !hasBlock });
  }
  return slots;
}

export function createBooking(
  database: TrackerDatabase,
  input: {
    date: string;
    startTime: string;
    lessonType: BookingLessonType;
    studentName: string;
    email: string;
    phone: string;
    notes: string;
  },
) {
  const id = randomUUID();
  const now = new Date().toISOString();
  const insert = database.prepare(
    `INSERT INTO bookings
      (id, date, start_time, lesson_type, lesson_label, price, minutes, student_name, email, phone, notes, status, created_at, updated_at)
     VALUES
      (@id, @date, @start_time, @lesson_type, @lesson_label, @price, @minutes, @student_name, @email, @phone, @notes, 'pending', @created_at, @updated_at)`,
  );
  const booking: Booking = {
    id,
    date: input.date,
    start_time: input.startTime,
    lesson_type: input.lessonType.key,
    lesson_label: input.lessonType.label,
    price: input.lessonType.price,
    minutes: input.lessonType.minutes,
    student_name: input.studentName,
    email: input.email,
    phone: input.phone,
    notes: input.notes,
    status: "pending",
    created_at: now,
    updated_at: now,
  };
  insert.run(booking);
  return booking;
}

export function toPacificUtc(date: string, time: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const assumedUtc = Date.UTC(year, month - 1, day, hour, minute);
  const localParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(assumedUtc));
  const part = (type: string) => Number(localParts.find((item) => item.type === type)?.value);
  const representedAsUtc = Date.UTC(
    part("year"),
    part("month") - 1,
    part("day"),
    part("hour"),
    part("minute"),
    part("second"),
  );
  return new Date(assumedUtc + (Date.UTC(year, month - 1, day, hour, minute) - representedAsUtc));
}

export function escapeCalendarText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}
