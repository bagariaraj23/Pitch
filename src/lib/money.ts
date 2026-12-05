import type { ItemKind, PriceBand } from "@prisma/client";
import { ValidationError } from "@/lib/errors";

export function formatInr(paise: number) {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function rupeesToPaise(rupees: number) {
  if (!Number.isInteger(rupees) || rupees < 0 || rupees > 1_000_000) {
    throw new ValidationError("Use a whole number of rupees.");
  }
  return rupees * 100;
}

export function bandForAmount(paise: number, kind: ItemKind): PriceBand {
  if (kind === "GOAL") return "GOAL";
  const rupees = paise / 100;
  if (rupees < 500) return "UNDER_500";
  if (rupees <= 2000) return "BAND_500_2K";
  if (rupees <= 5000) return "BAND_2K_5K";
  return "BAND_5K_PLUS";
}

export const BANDS: { id: PriceBand; label: string }[] = [
  { id: "UNDER_500", label: "Under ₹500" },
  { id: "BAND_500_2K", label: "₹500 – ₹2,000" },
  { id: "BAND_2K_5K", label: "₹2,000 – ₹5,000" },
  { id: "BAND_5K_PLUS", label: "₹5,000 and up" },
];

export const OCCASION_TYPES = [
  { id: "BIRTHDAY", label: "Birthday" },
  { id: "WEDDING", label: "Wedding" },
  { id: "FAREWELL", label: "Farewell" },
  { id: "ANNIVERSARY", label: "Anniversary" },
  { id: "GRADUATION", label: "Graduation" },
  { id: "NEW_BABY", label: "New baby" },
  { id: "HOUSEWARMING", label: "Housewarming" },
  { id: "WISHLIST", label: "Just a list" },
  { id: "SECRET_SANTA", label: "A swap" },
  { id: "KITTY", label: "A swap" },
  { id: "FUND", label: "A fund" },
  { id: "TRIP_RETURN", label: "A fund" },
  { id: "OTHER", label: "A list" },
] as const;

export const CELEBRATIONS = [
  { id: "BIRTHDAY", label: "Birthday" },
  { id: "WEDDING", label: "Wedding" },
  { id: "FAREWELL", label: "Farewell" },
  { id: "ANNIVERSARY", label: "Anniversary" },
  { id: "GRADUATION", label: "Graduation" },
  { id: "NEW_BABY", label: "New baby" },
  { id: "HOUSEWARMING", label: "Housewarming" },
  { id: "WISHLIST", label: "Just a list" },
] as const;

export const LIST_KINDS = [
  {
    id: "GIFTS",
    label: "Gifts for someone",
    line: "They name the products. One person claims each one, so it is not bought twice.",
  },
  {
    id: "SWAP",
    label: "A swap",
    line: "Everyone brings one thing. The list shows what is taken, not who took it.",
  },
  {
    id: "FUND",
    label: "A fund",
    line: "Money toward one goal. A trip, a dinner, or a gift that is too big for one person.",
  },
] as const;

export function occasionLabel(type: string) {
  return labelOf(OCCASION_TYPES, type);
}

export function hidesClaimer(type: string) {
  return type === "SECRET_SANTA" || type === "KITTY";
}

export function labelOf(list: readonly { id: string; label: string }[], id: string) {
  return list.find((item) => item.id === id)?.label ?? id;
}
