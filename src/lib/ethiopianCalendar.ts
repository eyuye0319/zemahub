// src/lib/ethiopianCalendar.ts
// Gregorian ↔ Ethiopian calendar conversion (Amete Mihret era), via Julian Day Numbers.
// The Ethiopian year has 12 months of 30 days plus Pagume (5 days, 6 in the year before a Gregorian leap year).

export interface EthiopianDate {
  year: number;
  month: number; // 1 = Meskerem … 12 = Nehase, 13 = Pagume
  day: number;
}

const ETHIOPIC_EPOCH = 1723856; // Julian Day Number offset for the Amete Mihret era

export const ETHIOPIAN_MONTHS = {
  am: ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'],
  en: ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miyazya', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume']
};

/** Julian Day Number of a Gregorian calendar date (local date parts, no time of day). */
function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

function jdnToGregorian(jdn: number): Date {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return new Date(year, month - 1, day);
}

export function toEthiopian(date: Date): EthiopianDate {
  const jdn = gregorianToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const r = (jdn - ETHIOPIC_EPOCH) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  return {
    year: 4 * Math.floor((jdn - ETHIOPIC_EPOCH) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460),
    month: Math.floor(n / 30) + 1,
    day: (n % 30) + 1
  };
}

export function fromEthiopian({ year, month, day }: EthiopianDate): Date {
  const jdn = ETHIOPIC_EPOCH + 365 + 365 * (year - 1) + Math.floor(year / 4) + 30 * month + day - 31;
  return jdnToGregorian(jdn);
}

export function formatEthiopian(date: EthiopianDate, lang: 'am' | 'en'): string {
  const month = ETHIOPIAN_MONTHS[lang][date.month - 1];
  return lang === 'am' ? `${month} ${date.day} ቀን ${date.year} ዓ.ም.` : `${month} ${date.day}, ${date.year} E.C.`;
}
