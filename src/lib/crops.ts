import type { Lang } from '../i18n/strings';

export interface Crop {
  id: string;
  /** Threshold root-zone ECe (dS/m) before yield starts to fall. */
  a: number;
  /** Percent yield lost per 1 dS/m above the threshold. */
  b: number;
  /** How the crop is drawn in 3D. */
  kind: 'palm' | 'field';
  name: Record<Lang, string>;
}

// Threshold and slope exactly as printed in FAO Irrigation and Drainage Paper 61, Annex 1 (Maas & Grattan 1999),
// Table A1.1 (herbaceous crops) and A1.2 (date palm), checked December 2026. Only crops with both numbers
// published are listed (Rhodes grass, okra and watermelon have a rating only). See docs/MODEL.md.
export const CROPS: Crop[] = [
  { id: 'date_palm', a: 4.0, b: 3.6, kind: 'palm', name: { en: 'Date palm', ar: 'نخيل التمر' } },
  { id: 'barley_forage', a: 6.0, b: 7.1, kind: 'field', name: { en: 'Barley (forage)', ar: 'الشعير (علف)' } },
  { id: 'alfalfa', a: 2.0, b: 7.3, kind: 'field', name: { en: 'Alfalfa', ar: 'البرسيم (الجت)' } },
  { id: 'tomato', a: 2.5, b: 9.9, kind: 'field', name: { en: 'Tomato', ar: 'الطماطم' } },
  { id: 'cucumber', a: 2.5, b: 13.0, kind: 'field', name: { en: 'Cucumber', ar: 'الخيار' } },
  { id: 'sorghum_grain', a: 6.8, b: 16, kind: 'field', name: { en: 'Sorghum (grain)', ar: 'الذرة الرفيعة (حبوب)' } },
  { id: 'bermuda_grass', a: 6.9, b: 6.4, kind: 'field', name: { en: 'Bermuda grass', ar: 'نجيل برمودا' } },
  { id: 'squash_zucchini', a: 4.9, b: 10.5, kind: 'field', name: { en: 'Zucchini', ar: 'الكوسا' } },
  { id: 'cabbage', a: 1.8, b: 9.7, kind: 'field', name: { en: 'Cabbage', ar: 'الملفوف' } },
  { id: 'pepper', a: 1.5, b: 14, kind: 'field', name: { en: 'Pepper', ar: 'الفلفل' } },
  { id: 'lettuce', a: 1.3, b: 13, kind: 'field', name: { en: 'Lettuce', ar: 'الخس' } },
  { id: 'onion', a: 1.2, b: 16, kind: 'field', name: { en: 'Onion', ar: 'البصل' } },
  { id: 'eggplant', a: 1.1, b: 6.9, kind: 'field', name: { en: 'Eggplant', ar: 'الباذنجان' } },
  { id: 'muskmelon', a: 1.0, b: 8.4, kind: 'field', name: { en: 'Melon (muskmelon)', ar: 'الشمام' } },
];

export const cropById = (id: string): Crop => CROPS.find((c) => c.id === id) ?? CROPS[0]!;
