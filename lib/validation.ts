import { randomUUID } from "node:crypto";
import {
  costCategories,
  lessonTypes,
  normalizeLessonType,
  paymentMethods,
  type CostCategory,
  type LessonTypeKey,
  type PaymentMethod,
} from "./tracker-options";
import type { TrackerCost, TrackerLesson } from "./tracker-types";

type ParseResult<T> = { value: T; error?: never } | { error: string; value?: never };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function numericOrZero(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseLesson(value: unknown, existing?: TrackerLesson): ParseResult<TrackerLesson> {
  if (!isRecord(value)) return { error: "That lesson entry is not valid." };
  if (!validDate(value.date)) return { error: "Date needs to look like 2026-11-25." };

  const student = typeof value.student === "string" ? value.student.trim() : "";
  if (!student) return { error: "Add the student's name." };

  const type = normalizeLessonType(typeof value.type === "string" ? value.type : "");
  const requestedMethod = typeof value.method === "string" ? value.method : "Venmo";
  let method: PaymentMethod = paymentMethods.includes(requestedMethod as PaymentMethod)
    ? (requestedMethod as PaymentMethod)
    : "Venmo";
  let paid = typeof value.paid === "boolean" ? value.paid : true;

  if (type === "packuse") {
    method = "Package credit";
    paid = true;
  } else if (method === "Package credit") {
    method = "Venmo";
  }

  const bookingId =
    typeof value.booking_id === "string" && value.booking_id.trim()
      ? value.booking_id.trim()
      : existing?.booking_id ?? null;

  return {
    value: {
      id: existing?.id ?? (typeof value.id === "string" && value.id ? value.id : randomUUID()),
      date: value.date,
      student,
      type: type as LessonTypeKey,
      price: numericOrZero(value.price),
      minutes: numericOrZero(value.minutes),
      paid,
      method,
      notes: typeof value.notes === "string" ? value.notes.trim() : "",
      booking_id: bookingId,
      created_at:
        existing?.created_at ??
        (typeof value.created_at === "string" && value.created_at
          ? value.created_at
          : new Date().toISOString()),
      updated_at:
        existing || typeof value.updated_at !== "string" || !value.updated_at
          ? new Date().toISOString()
          : value.updated_at,
    },
  };
}

export function parseCost(value: unknown, existing?: TrackerCost): ParseResult<TrackerCost> {
  if (!isRecord(value)) return { error: "That cost entry is not valid." };
  if (!validDate(value.date)) return { error: "Date needs to look like 2026-11-25." };

  const amountText = value.amount;
  if (
    amountText === undefined ||
    amountText === null ||
    (typeof amountText === "string" && amountText.trim() === "") ||
    !Number.isFinite(Number(amountText))
  ) {
    return { error: "Add an amount in dollars, like 12 or 12.50." };
  }

  const category = costCategories.includes(value.category as CostCategory)
    ? (value.category as CostCategory)
    : null;
  if (!category) return { error: "Choose a valid cost category." };

  return {
    value: {
      id: existing?.id ?? (typeof value.id === "string" && value.id ? value.id : randomUUID()),
      date: value.date,
      category,
      amount: Number(value.amount),
      note: typeof value.note === "string" ? value.note.trim() : "",
      created_at:
        existing?.created_at ??
        (typeof value.created_at === "string" && value.created_at
          ? value.created_at
          : new Date().toISOString()),
      updated_at:
        existing || typeof value.updated_at !== "string" || !value.updated_at
          ? new Date().toISOString()
          : value.updated_at,
    },
  };
}

export { lessonTypes, paymentMethods, costCategories, normalizeLessonType };
export type { LessonTypeKey, PaymentMethod, CostCategory };
