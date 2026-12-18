// Discount codes. To add a code, add a row to DISCOUNT_CODES. Codes are checked on the server only
// (the browser just asks /api/discount whether a code is valid), so they can't be edited client-side.
import type { ProProductId } from "@/lib/pro-slots";

export type DiscountCode = {
  code: string; // stored uppercase; matching ignores case and spaces
  percent: number; // 1-100
  label: string; // shown to the family and written on the booking
  products?: ProProductId[]; // limit to these LTS PRO session types; omit for all
  oncePerEmail?: boolean; // each parent email may use it on one booking
};

export const DISCOUNT_CODES: DiscountCode[] = [
  {
    code: "GROUPTRIAL",
    percent: 100,
    label: "Group trial session",
    products: ["semi-60", "semi-90"], // the small-group (semi-private) sessions
    oncePerEmail: true,
  },
];

export function normalizeCode(raw: unknown): string {
  return String(raw ?? "").replace(/\s+/g, "").toUpperCase().slice(0, 40);
}

// Winter camp and Grade 11/12 open training. A separate list so these never apply to LTS PRO.
// sibling: only for a second child, checked against the parent email when they register.
export const WINTER_CODES: { code: string; percent: number; sibling?: boolean }[] = [
  { code: "UPREP15", percent: 15 },
  { code: "WAVES15", percent: 15 },
  { code: "SFU15", percent: 15 },
  { code: "EXPLOSIVE15", percent: 15 },
  { code: "FAMILY25", percent: 25 },
  { code: "GREENLIGHT15", percent: 15 },
  { code: "STPAUL25", percent: 25 },
  { code: "SIBLING50", percent: 50, sibling: true },
];

export function findWinterCode(raw: unknown) {
  const code = normalizeCode(raw);
  return WINTER_CODES.find((c) => c.code === code) || null;
}

export type DiscountResult =
  | { ok: true; discount: DiscountCode }
  | { ok: false; error: string };

export function findDiscount(raw: unknown, product: ProProductId): DiscountResult {
  const code = normalizeCode(raw);
  if (!code) return { ok: false, error: "Enter a code" };
  const d = DISCOUNT_CODES.find((c) => c.code === code);
  if (!d) return { ok: false, error: "That code isn't valid" };
  if (d.products && !d.products.includes(product)) {
    return { ok: false, error: "That code only applies to semi-private (small group) sessions" };
  }
  return { ok: true, discount: d };
}

export function discountedPrice(price: number, percent: number): number {
  return Math.max(0, Math.round(price * (100 - percent)) / 100);
}
