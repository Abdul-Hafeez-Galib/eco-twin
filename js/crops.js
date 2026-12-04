// Crop salt-tolerance values (Maas & Hoffman 1977, as listed in FAO 29 Table 4).
// a = threshold soil salinity (ECe, dS/m) before yield starts to fall
// b = % yield lost per 1 dS/m above the threshold
// Verify each value against FAO 29 Table 4 before final submission (see docs/MODEL.md).
export const CROPS = [
  { id: 'date_palm', a: 4.0, b: 3.6, name: { en: 'Date palm', ar: 'نخيل التمر' } },
  { id: 'barley_forage', a: 6.0, b: 7.1, name: { en: 'Barley (forage)', ar: 'الشعير (علف)' } },
  { id: 'alfalfa', a: 2.0, b: 7.3, name: { en: 'Alfalfa', ar: 'البرسيم (الجت)' } },
  { id: 'tomato', a: 2.5, b: 9.9, name: { en: 'Tomato', ar: 'الطماطم' } },
  { id: 'cucumber', a: 2.5, b: 13.0, name: { en: 'Cucumber', ar: 'الخيار' } },
];

export const cropById = (id) => CROPS.find((c) => c.id === id) || CROPS[0];
