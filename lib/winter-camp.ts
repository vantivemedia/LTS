// The Next Rep: Winter Performance Camps: one camp, run as two sessions (Dec 21-23 and Dec 28-30, 2026).
// One source of truth for the page and the registration API.

export const WINTER_CAMP_ID = "winter-performance-camp-2026";
export const WINTER_CAMP_NAME = "The Next Rep: Winter Performance Camps (Dec 21–30)";
export const WINTER_CAPACITY = 16; // athletes per age group, per day
export const WINTER_LOCATION = "The Hoop Vancouver";
export const WINTER_ADDRESS = "11111 Twigg Pl, Richmond, BC";
export const WINTER_MAP_URL = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("11111 Twigg Pl, Richmond, BC");

export type CampId = "session-1" | "session-2";

export type CampDay = { id: string; camp: CampId; weekday: string; label: string; long: string };

// Dates are 2026. Labels double as the text stored on the registration, e.g. "Dec 21, Dec 22".
export const CAMPS: { id: CampId; name: string; blurb: string; days: CampDay[] }[] = [
  {
    id: "session-1",
    name: "Session 1",
    blurb: "December 21, 22 & 23",
    days: [
      { id: "2026-12-21", camp: "session-1", weekday: "Mon", label: "Dec 21", long: "Monday, December 21" },
      { id: "2026-12-22", camp: "session-1", weekday: "Tue", label: "Dec 22", long: "Tuesday, December 22" },
      { id: "2026-12-23", camp: "session-1", weekday: "Wed", label: "Dec 23", long: "Wednesday, December 23" },
    ],
  },
  {
    id: "session-2",
    name: "Session 2",
    blurb: "December 28, 29 & 30",
    days: [
      { id: "2026-12-28", camp: "session-2", weekday: "Mon", label: "Dec 28", long: "Monday, December 28" },
      { id: "2026-12-29", camp: "session-2", weekday: "Tue", label: "Dec 29", long: "Tuesday, December 29" },
      { id: "2026-12-30", camp: "session-2", weekday: "Wed", label: "Dec 30", long: "Wednesday, December 30" },
    ],
  },
];

export const ALL_DAYS: CampDay[] = CAMPS.flatMap((c) => c.days);
export const dayById = (id: string) => ALL_DAYS.find((d) => d.id === id);

export type GroupId = 1 | 2;

export const GROUPS: { id: GroupId; grades: string; min: number; max: number; time: string }[] = [
  { id: 1, grades: "Grades 4–7", min: 4, max: 7, time: "9:00 AM – 11:00 AM" },
  { id: 2, grades: "Grades 8–10", min: 8, max: 10, time: "11:00 AM – 1:00 PM" },
];

// Grades 11/12 are not part of the camp. They drop in for open training on the same days, priced per day.
// The id keys their per-day counts alongside the two camp groups.
export const TRAINING_11_12 = { id: 3, grades: "Grades 11 & 12", min: 11, max: 12, time: "1:30 PM – 3:30 PM", price: 65, name: "Open Training Drop-In" };
export const isTrainingGrade = (grade: number) => grade >= TRAINING_11_12.min && grade <= TRAINING_11_12.max;

export function groupForGrade(grade: number) {
  return GROUPS.find((g) => grade >= g.min && grade <= g.max) || null;
}

// Prices can have cents once a discount code is applied.
export const withPercentOff = (price: number, percent: number) => Math.round(price * (100 - percent)) / 100;
export const money = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);

export type PackageId = "single-day" | "three-day" | "all-access";

export const PACKAGES: { id: PackageId; name: string; price: number; days: string; count: number; blurb: string; best?: boolean }[] = [
  { id: "single-day", name: "Single Day", price: 99, days: "1 day", count: 1, blurb: "Pick any one day." },
  { id: "three-day", name: "Three-Day Camp", price: 249, days: "3 days", count: 3, blurb: "Session 1 or Session 2." },
  { id: "all-access", name: "All-Access Six-Day Pass", price: 449, days: "6 days", count: 6, blurb: "Every day of both camps.", best: true },
];

export const packageById = (id: string) => PACKAGES.find((p) => p.id === id);

// "Dec 21, Dec 22" -> ["2026-12-21", "2026-12-22"]
export function daysFromLabels(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(",")
    .map((t) => t.trim())
    .map((t) => ALL_DAYS.find((d) => d.label === t)?.id)
    .filter((x): x is string => !!x);
}

export function labelsFromDays(ids: string[]): string {
  return ids.map((id) => dayById(id)?.label).filter(Boolean).join(", ");
}
