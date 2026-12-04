// Al Dhafra Region boundary (lng, lat), from OpenStreetMap relation 13249274 "منطقة الظفرة"
// (© OpenStreetMap contributors, ODbL), simplified to about 1 km. It includes the islands and coastal waters.
// The same outline is in supabase/migrations/0004_al_dhafra_boundary.sql, so the database rejects reports outside it.

export const AL_DHAFRA: readonly (readonly [number, number])[] = [
  [51.4161, 24.3932], [51.5295, 24.3364], [51.5898, 24.2659], [51.5904, 24.127],
  [52.581, 22.9392], [54.6536, 22.6928], [54.9146, 23.4672], [54.8186, 23.452],
  [54.5188, 23.6036], [54.4668, 23.6523], [54.4005, 23.6724], [54.3505, 23.6679],
  [54.3052, 23.6894], [54.1176, 24.0917], [54.0047, 24.0519], [53.8402, 24.0286],
  [53.8028, 24.0972], [53.6642, 24.1036], [53.6045, 24.1307], [53.6014, 24.1829],
  [53.6631, 24.2778], [53.6275, 24.5784], [53.5748, 24.5934], [53.552, 24.691],
  [53.5033, 24.7502], [53.408, 24.7981], [53.3024, 24.8137], [53.3122, 24.8772],
  [53.2842, 24.9778], [53.1912, 25.068], [53.0988, 25.0973], [53.0947, 25.2236],
  [53.0574, 25.2845], [52.9886, 25.3362], [52.9089, 25.3615], [52.8039, 25.3547],
  [52.6472, 25.1431], [52.67, 25.0622], [52.6316, 24.9919], [52.5211, 25.0006],
  [52.4589, 24.9681], [52.4152, 25.0164], [52.3522, 25.0038], [52.3347, 24.9577],
  [52.3783, 24.9003], [52.3473, 24.8742], [52.3348, 24.8394], [52.3369, 24.7416],
  [52.2519, 24.7374], [52.182, 24.7088], [52.0918, 24.6104], [52.0254, 24.7583],
  [51.8296, 24.7164], [51.8329, 24.7685], [51.5861, 24.6642], [51.5892, 24.6197],
  [51.5652, 24.553], [51.4665, 24.4625], [51.4161, 24.3932],
];

/** Bounding box of the boundary, for framing the map. */
export const AREA = {
  minLat: Math.min(...AL_DHAFRA.map((p) => p[1])),
  maxLat: Math.max(...AL_DHAFRA.map((p) => p[1])),
  minLng: Math.min(...AL_DHAFRA.map((p) => p[0])),
  maxLng: Math.max(...AL_DHAFRA.map((p) => p[0])),
};

/** True when the point is inside Al Dhafra (ray casting). */
export function inArea(lat: number, lng: number): boolean {
  let inside = false;
  for (let i = 0, j = AL_DHAFRA.length - 1; i < AL_DHAFRA.length; j = i++) {
    const [xi, yi] = AL_DHAFRA[i]!;
    const [xj, yj] = AL_DHAFRA[j]!;
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
