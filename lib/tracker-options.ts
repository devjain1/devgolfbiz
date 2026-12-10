export const lessonTypes = [
  { key: "30", label: "30-min lesson", price: 30, minutes: 30, addsCredits: 0, usesCredit: false, isLesson: true },
  { key: "60", label: "1-hr lesson", price: 50, minutes: 60, addsCredits: 0, usesCredit: false, isLesson: true },
  { key: "90", label: "90-min lesson", price: 70, minutes: 90, addsCredits: 0, usesCredit: false, isLesson: true },
  { key: "pack4", label: "Starter 4-Pack (buy, 90 days)", price: 180, minutes: 0, addsCredits: 4, usesCredit: false, isLesson: false },
  { key: "pack8", label: "8-Pack (buy, 6 months)", price: 320, minutes: 0, addsCredits: 8, usesCredit: false, isLesson: false },
  { key: "packuse", label: "Package lesson (uses 1 credit)", price: 0, minutes: 60, addsCredits: 0, usesCredit: true, isLesson: true },
  { key: "buddy", label: "Buddy lesson ($35/person)", price: 35, minutes: 60, addsCredits: 0, usesCredit: false, isLesson: true },
  { key: "clinic", label: "Clinic, 3-4 players ($25/person)", price: 25, minutes: 60, addsCredits: 0, usesCredit: false, isLesson: true },
  { key: "nine", label: "9-hole playing lesson", price: 110, minutes: 150, addsCredits: 0, usesCredit: false, isLesson: true },
] as const;

export const paymentMethods = ["Venmo", "Zelle", "Apple Pay", "Cash", "Package credit"] as const;
export const costCategories = ["Range balls", "Greens fees", "Gear", "Gas", "Marketing", "Other"] as const;

export type LessonTypeKey = (typeof lessonTypes)[number]["key"];
export type PaymentMethod = (typeof paymentMethods)[number];
export type CostCategory = (typeof costCategories)[number];

export function normalizeLessonType(type: string): LessonTypeKey {
  return lessonTypes.some((item) => item.key === type)
    ? (type as LessonTypeKey)
    : "60";
}
