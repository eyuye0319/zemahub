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

// ---------------- Feast and fast data ---------------- //
// Please have this list checked by clergy; corrections belong here.

export interface ChurchDayItem {
  id: string;
  am: string;
  en: string;
  kind: 'feast' | 'monthly' | 'fast';
  /** Catalog categories and title words used to suggest matching mezmurs and films. */
  categories?: string[];
  keywords?: string[];
}

const MARY = { categories: ['mariam'], keywords: ['Mary', 'Mariam', 'ማርያም', 'Kidane', 'ኪዳነ'] };

/** Monthly commemorations, by day of the Ethiopian month. */
export const MONTHLY: Record<number, ChurchDayItem> = {
  5: { id: 'gebre-menfes-kidus', kind: 'monthly', am: 'አቡነ ገብረ መንፈስ ቅዱስ', en: 'Abune Gebre Menfes Kidus', keywords: ['Gebre Menfes', 'ገብረ መንፈስ'], categories: ['saint_films'] },
  7: { id: 'selassie', kind: 'monthly', am: 'ቅድስት ሥላሴ', en: 'Holy Trinity (Selassie)', keywords: ['Trinity', 'Selassie', 'ሥላሴ'] },
  12: { id: 'michael', kind: 'monthly', am: 'ቅዱስ ሚካኤል', en: 'St. Michael the Archangel', keywords: ['Michael', 'Mikael', 'ሚካኤል'], categories: ['angels_saints'] },
  16: { id: 'kidane-mihret', kind: 'monthly', am: 'ኪዳነ ምሕረት', en: 'Kidane Mihret (Covenant of Mercy)', ...MARY },
  19: { id: 'gabriel', kind: 'monthly', am: 'ቅዱስ ገብርኤል', en: 'St. Gabriel the Archangel', keywords: ['Gabriel', 'ገብርኤል'], categories: ['angels_saints'] },
  21: { id: 'mariam', kind: 'monthly', am: 'እመቤታችን ቅድስት ድንግል ማርያም', en: 'St. Mary (Mariam)', ...MARY },
  23: { id: 'giorgis', kind: 'monthly', am: 'ቅዱስ ጊዮርጊስ', en: 'St. George (Giorgis)', keywords: ['George', 'Giorgis', 'ጊዮርጊስ'] },
  24: { id: 'tekle-haymanot', kind: 'monthly', am: 'አቡነ ተክለ ሃይማኖት', en: 'Abune Tekle Haymanot', keywords: ['Tekle Haymanot', 'ተክለ ሃይማኖት'] },
  27: { id: 'medhane-alem', kind: 'monthly', am: 'መድኃኔ ዓለም', en: 'Medhane Alem (Savior of the World)', keywords: ['Medhane Alem', 'መድኃኔ ዓለም', 'Savior', 'Saviour'] },
  29: { id: 'bale-wold', kind: 'monthly', am: 'ባለ ወልድ', en: 'Bale Wold (Feast of the Son)', categories: ['genna'] }
};

/** Yearly feasts on a fixed Ethiopian date: "month-day" (1 = Meskerem … 12 = Nehase). */
export const ANNUAL: Record<string, ChurchDayItem> = {
  '1-1': { id: 'enkutatash', kind: 'feast', am: 'እንቁጣጣሽ (ቅዱስ ዮሐንስ)', en: 'Enkutatash, Ethiopian New Year (St. John)', categories: ['tsige'] },
  '1-16': { id: 'demera', kind: 'feast', am: 'ደመራ', en: 'Demera (Eve of Meskel)', categories: ['meskel'], keywords: ['Meskel', 'መስቀል', 'Cross'] },
  '1-17': { id: 'meskel', kind: 'feast', am: 'መስቀል', en: 'Meskel (Finding of the True Cross)', categories: ['meskel'], keywords: ['Meskel', 'መስቀል', 'Cross'] },
  '3-21': { id: 'hidar-tsion', kind: 'feast', am: 'ኅዳር ጽዮን', en: 'Hidar Tsion (St. Mary of Zion)', ...MARY },
  '5-10': { id: 'ketera', kind: 'feast', am: 'ከተራ (የጥምቀት ዋዜማ)', en: 'Ketera (Eve of Timket)', categories: ['timket'] },
  '5-11': { id: 'timket', kind: 'feast', am: 'ጥምቀት', en: 'Timket (Epiphany)', categories: ['timket'], keywords: ['Timket', 'ጥምቀት', 'Baptism', 'Epiphany'] },
  '9-1': { id: 'lideta', kind: 'feast', am: 'ልደታ ለማርያም', en: 'Lideta (Nativity of St. Mary)', ...MARY },
  '12-13': { id: 'debre-tabor', kind: 'feast', am: 'ደብረ ታቦር (ቡሄ)', en: 'Debre Tabor (Transfiguration, Buhe)', keywords: ['Tabor', 'ታቦር', 'Buhe', 'ቡሄ'] },
  '12-16': { id: 'filseta-feast', kind: 'feast', am: 'ፍልሰታ ለማርያም', en: 'Filseta (Assumption of St. Mary)', ...MARY }
};

const GENNA: ChurchDayItem = { id: 'genna', kind: 'feast', am: 'ገና (በዓለ ልደት)', en: 'Genna (Christmas)', categories: ['genna'], keywords: ['Genna', 'ገና', 'ልደት', 'Nativity'] };
const LENT = { categories: ['lent_fasika', 'repentance'] };

/** Feasts and fasts counted from Fasika (in days). */
const MOVEABLE: { offset: number; item: ChurchDayItem }[] = [
  { offset: -7, item: { id: 'hosanna', kind: 'feast', am: 'ሆሣዕና', en: 'Hosanna (Palm Sunday)', ...LENT, keywords: ['Hosanna', 'ሆሣዕና'] } },
  { offset: -2, item: { id: 'siklet', kind: 'feast', am: 'ስቅለት', en: 'Siklet (Good Friday)', ...LENT } },
  { offset: 0, item: { id: 'fasika', kind: 'feast', am: 'ፋሲካ (ትንሣኤ)', en: 'Fasika (Easter)', ...LENT, keywords: ['Fasika', 'ፋሲካ', 'ትንሣኤ', 'Resurrection'] } },
  { offset: 39, item: { id: 'erget', kind: 'feast', am: 'ዕርገት', en: 'Erget (Ascension)', keywords: ['Ascension', 'ዕርገት'] } },
  { offset: 49, item: { id: 'pentecost', kind: 'feast', am: 'በዓለ ጰራቅሊጦስ', en: 'Pentecost (Paraclete)', keywords: ['Pentecost', 'ጰራቅሊጦስ'] } }
];

const FASTS = {
  nineveh: { id: 'nineveh', kind: 'fast', am: 'ጾመ ነነዌ', en: 'Fast of Nineveh', ...LENT },
  lent: { id: 'abiy-tsom', kind: 'fast', am: 'ዐቢይ ጾም (ሁዳዴ)', en: 'Great Lent (Abiy Tsom)', ...LENT },
  apostles: { id: 'tsome-hawaryat', kind: 'fast', am: 'ጾመ ሐዋርያት', en: 'Fast of the Apostles', categories: ['saint_films'] },
  filseta: { id: 'tsome-filseta', kind: 'fast', am: 'ጾመ ፍልሰታ', en: 'Fast of the Assumption (Filseta)', ...MARY },
  nebiyat: { id: 'tsome-nebiyat', kind: 'fast', am: 'ጾመ ነቢያት', en: 'Fast of the Prophets (Advent)', categories: ['genna'] },
  dihnet: { id: 'tsome-dihnet', kind: 'fast', am: 'ጾመ ድኅነት (ረቡዕና ዓርብ)', en: 'Wednesday & Friday fast (Tsome Dihnet)', categories: ['repentance'] }
} satisfies Record<string, ChurchDayItem>;
