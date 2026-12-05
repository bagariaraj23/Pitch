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
  { id: "FAREWELL", label: "Farewell" },
  { id: "BIRTHDAY", label: "Birthday" },
  { id: "WEDDING", label: "Wedding" },
  { id: "ANNIVERSARY", label: "Anniversary" },
  { id: "SECRET_SANTA", label: "Secret Santa" },
  { id: "KITTY", label: "Kitty party" },
  { id: "TRIP_RETURN", label: "Back from a trip" },
  { id: "OTHER", label: "Other" },
] as const;

export const SETTINGS = [
  { id: "OFFICE", label: "Office" },
  { id: "PERSONAL", label: "Personal" },
  { id: "FAMILY", label: "Family gathering" },
  { id: "SMALL_GATHERING", label: "Small get-together" },
  { id: "OTHER", label: "Other" },
] as const;

export function labelOf(list: readonly { id: string; label: string }[], id: string) {
  return list.find((item) => item.id === id)?.label ?? id;
}
