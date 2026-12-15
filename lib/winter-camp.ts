// The Next Rep: Winter Performance Camps (Dec 21-23 and Dec 27-29, 2026).
// One source of truth for the page and the registration API.

export const WINTER_CAMP_ID = "winter-performance-camp-2026";
export const WINTER_CAMP_NAME = "The Next Rep: Winter Performance Camps (Dec 21–29)";
export const WINTER_CAPACITY = 16; // athletes per age group, per day
export const WINTER_LOCATION = "The Hoop Vancouver";
export const WINTER_ADDRESS = "11111 Twigg Pl, Richmond, BC";
export const WINTER_MAP_URL = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("11111 Twigg Pl, Richmond, BC");

export type CampId = "christmas" | "newyear";

export type CampDay = { id: string; camp: CampId; weekday: string; label: string; long: string };

// Dates are 2026. Labels double as the text stored on the registration, e.g. "Dec 21, Dec 22".
export const CAMPS: { id: CampId; name: string; blurb: string; days: CampDay[] }[] = [
  {
    id: "christmas",
    name: "Christmas Camp",
    blurb: "December 21, 22 & 23",
    days: [
      { id: "2026-12-21", camp: "christmas", weekday: "Mon", label: "Dec 21", long: "Monday, December 21" },
      { id: "2026-12-22", camp: "christmas", weekday: "Tue", label: "Dec 22", long: "Tuesday, December 22" },
      { id: "2026-12-23", camp: "christmas", weekday: "Wed", label: "Dec 23", long: "Wednesday, December 23" },
    ],
  },
  {
    id: "newyear",
    name: "New Year’s Camp",
    blurb: "December 27, 28 & 29",
    days: [
      { id: "2026-12-27", camp: "newyear", weekday: "Sun", label: "Dec 27", long: "Sunday, December 27" },
      { id: "2026-12-28", camp: "newyear", weekday: "Mon", label: "Dec 28", long: "Monday, December 28" },
      { id: "2026-12-29", camp: "newyear", weekday: "Tue", label: "Dec 29", long: "Tuesday, December 29" },
    ],
  },
];

export const ALL_DAYS: CampDay[] = CAMPS.flatMap((c) => c.days);
export const dayById = (id: string) => ALL_DAYS.find((d) => d.id === id);

export type GroupId = 1 | 2 | 3;

export const GROUPS: { id: GroupId; grades: string; min: number; max: number; time: string; training: boolean }[] = [
  { id: 1, grades: "Grades 4–7", min: 4, max: 7, time: "9:00 AM – 11:00 AM", training: false },
  { id: 2, grades: "Grades 8–10", min: 8, max: 10, time: "11:30 AM – 1:30 PM", training: false },
  { id: 3, grades: "Grades 11/12", min: 11, max: 12, time: "2:00 PM – 4:00 PM", training: true }, // training, not camp
];

export function groupForGrade(grade: number) {
  return GROUPS.find((g) => grade >= g.min && grade <= g.max) || null;
}

export type PackageId = "single-day" | "three-day" | "all-access";

export const PACKAGES: { id: PackageId; name: string; price: number; days: string; blurb: string; best?: boolean }[] = [
  { id: "single-day", name: "Single Day", price: 99, days: "1 day", blurb: "Pick any one day." },
  { id: "three-day", name: "Three-Day Camp", price: 249, days: "3 days", blurb: "Christmas Camp or New Year’s Camp." },
  { id: "all-access", name: "All-Access Six-Day Pass", price: 449, days: "6 days", blurb: "Every day of both camps.", best: true },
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
