// Groups nearby reports into clean-up hotspots. Pure functions, no DOM.

export interface Point {
  lat: number;
  lng: number;
}

export interface Hotspot<T> extends Point {
  items: T[];
  count: number;
  categories: { id: string; n: number }[];
  latest: string;
}

/** Distance between two points in km (haversine). */
export function distanceKm(a: Point, b: Point): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Greedy clustering: each item joins the first hotspot whose centre is within radiusKm. Largest first. */
export function hotspots<T extends Point & { category: string; createdAt?: string }>(items: T[], radiusKm = 2): Hotspot<T>[] {
  const out: Hotspot<T>[] = [];
  for (const it of items) {
    let h = out.find((c) => distanceKm(c, it) <= radiusKm);
    if (!h) {
      h = { lat: it.lat, lng: it.lng, items: [], count: 0, categories: [], latest: '' };
      out.push(h);
    }
    h.items.push(it);
    const n = h.items.length;
    h.lat += (it.lat - h.lat) / n;
    h.lng += (it.lng - h.lng) / n;
  }
  for (const h of out) {
    const counts: Record<string, number> = {};
    for (const r of h.items) counts[r.category] = (counts[r.category] ?? 0) + 1;
    h.categories = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([id, n]) => ({ id, n }));
    h.count = h.items.length;
    h.latest = h.items.map((r) => r.createdAt ?? '').sort().at(-1) ?? '';
  }
  return out.sort((a, b) => b.count - a.count || (a.latest < b.latest ? 1 : -1));
}

/** Items dated within the last `days` days (by `createdAt` or `startsAt`). */
export function since<T extends { createdAt?: string; startsAt?: string }>(items: T[], days: number, now = new Date()): T[] {
  const from = now.getTime() - days * 86_400_000;
  return items.filter((x) => {
    const t = Date.parse(x.createdAt ?? x.startsAt ?? '');
    return Number.isFinite(t) && t >= from && t <= now.getTime();
  });
}
