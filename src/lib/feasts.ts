// src/lib/feasts.ts
// Ethiopian Orthodox Tewahedo feasts and fasts for a given day.
// Church calendar data lives here so it can be checked and corrected in one place.

/** Fasika (Orthodox Easter) for a Gregorian year: Julian computus, shifted to the Gregorian calendar. */
export function fasika(year: number): Date {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31); // Julian calendar month (3 = March, 4 = April)
  const day = ((d + e + 114) % 31) + 1;
  // Julian → Gregorian: 13 days apart from 1900 to 2099.
  return new Date(year, month - 1, day + 13);
}

export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
