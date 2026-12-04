import { distanceKm, type Point } from './cluster';
import type { Lang } from '../i18n/strings';

// Main towns and islands of Al Dhafra (approximate centres), used to name hotspots.
export const PLACES: (Point & { name: Record<Lang, string> })[] = [
  { lat: 23.68, lng: 53.7, name: { en: 'Madinat Zayed', ar: 'مدينة زايد' } },
  { lat: 23.14, lng: 53.79, name: { en: 'Liwa', ar: 'ليوا' } },
  { lat: 24.11, lng: 52.73, name: { en: 'Ruwais', ar: 'الرويس' } },
  { lat: 23.84, lng: 52.81, name: { en: 'Ghayathi', ar: 'غياثي' } },
  { lat: 24.03, lng: 51.76, name: { en: 'Al Sila', ar: 'السلع' } },
  { lat: 24.1, lng: 53.45, name: { en: 'Al Mirfa', ar: 'المرفأ' } },
  { lat: 24.5, lng: 52.31, name: { en: 'Delma Island', ar: 'جزيرة دلما' } },
  { lat: 24.19, lng: 52.61, name: { en: 'Jebel Dhanna', ar: 'جبل الظنة' } },
  { lat: 24.32, lng: 52.6, name: { en: 'Sir Bani Yas', ar: 'صير بني ياس' } },
];

export function nearestPlace(p: Point, lang: Lang): string {
  let best = PLACES[0]!;
  let bestD = Infinity;
  for (const pl of PLACES) {
    const d = distanceKm(p, pl);
    if (d < bestD) {
      bestD = d;
      best = pl;
    }
  }
  return best.name[lang];
}

export const mapsLink = (p: Point) => `https://www.google.com/maps/search/?api=1&query=${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
