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

// Maas & Hoffman (1977), as listed in FAO Irrigation and Drainage Paper 29, Table 4.
// Verify each value against the source table before final submission (see docs/MODEL.md).
export const CROPS: Crop[] = [
  { id: 'date_palm', a: 4.0, b: 3.6, kind: 'palm', name: { en: 'Date palm', ar: 'نخيل التمر' } },
  { id: 'barley_forage', a: 6.0, b: 7.1, kind: 'field', name: { en: 'Barley (forage)', ar: 'الشعير (علف)' } },
  { id: 'alfalfa', a: 2.0, b: 7.3, kind: 'field', name: { en: 'Alfalfa', ar: 'البرسيم (الجت)' } },
  { id: 'tomato', a: 2.5, b: 9.9, kind: 'field', name: { en: 'Tomato', ar: 'الطماطم' } },
  { id: 'cucumber', a: 2.5, b: 13.0, kind: 'field', name: { en: 'Cucumber', ar: 'الخيار' } },
];

export const cropById = (id: string): Crop => CROPS.find((c) => c.id === id) ?? CROPS[0]!;
