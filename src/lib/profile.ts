import { ValidationError } from "@/lib/errors";

export const BIRTHDAY_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function birthdayFields(day: number | null | undefined, month: number | null | undefined) {
  if ((day == null) !== (month == null)) {
    throw new ValidationError("Add both the day and the month, or leave the birthday blank.");
  }
  if (day == null || month == null) return { birthdayDay: null, birthdayMonth: null };
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new ValidationError("That birthday isn't a real date.");
  }
  const probe = new Date(Date.UTC(2024, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new ValidationError("That birthday isn't a real date.");
  }
  return { birthdayDay: day, birthdayMonth: month };
}

export function birthdayLabel(day: number | null | undefined, month: number | null | undefined) {
  if (!day || !month || month < 1 || month > 12) return "";
  return `${day} ${BIRTHDAY_MONTHS[month - 1]}`;
}
