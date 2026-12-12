import maplibregl, { type ExpressionSpecification } from 'maplibre-gl';
import rtlPluginUrl from '@mapbox/mapbox-gl-rtl-text/mapbox-gl-rtl-text.min.js?url';
import type { Lang } from '../../i18n/strings';
import { AL_DHAFRA } from '../../lib/types';

// Free vector map (no key). Labels are drawn on the device, so we pick their language.
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// Arabic needs this plugin to join letters and run right-to-left. Bundled with the app.
if (maplibregl.getRTLTextPluginStatus() === 'unavailable') {
  void maplibregl.setRTLTextPlugin(rtlPluginUrl, true).catch(() => undefined);
}

function labelExpr(lang: Lang): ExpressionSpecification {
  return lang === 'ar'
    ? ['coalesce', ['get', 'name:ar'], ['get', 'name']]
    : ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
}

/** Switch the base map's place names to the UI language. */
export function applyLanguage(map: maplibregl.Map, lang: Lang) {
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type !== 'symbol') continue;
    const field = map.getLayoutProperty(layer.id, 'text-field');
    if (field && JSON.stringify(field).includes('name')) map.setLayoutProperty(layer.id, 'text-field', labelExpr(lang));
  }
}

// ---- Al Dhafra highlight, the same on every map ----
// Outside the region is dimmed (a world polygon with Al Dhafra cut out), the border is drawn clearly,
// and the region's name sits inside it.
const RING: [number, number][] = AL_DHAFRA.map(([lng, lat]) => [lng, lat]);
const OUTSIDE: GeoJSON.Feature = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]],
      [...RING].reverse(),
    ],
  },
};
const BORDER: GeoJSON.Feature = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: RING } };
// A point in the open desert inside the region, clear of towns, for the name.
const NAME_POINT: GeoJSON.Feature = { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [52.6, 23.35] } };
const REGION_NAME: Record<Lang, string> = { en: 'AL DHAFRA', ar: 'الظفرة' };

/** Dim everything outside Al Dhafra and outline it. Call once the style has loaded. */
export function addAreaHighlight(map: maplibregl.Map, lang: Lang) {
  const firstLabel = map.getStyle().layers?.find((layer) => layer.type === 'symbol')?.id;
  map.addSource('area-mask', { type: 'geojson', data: OUTSIDE });
  map.addLayer({ id: 'area-mask', type: 'fill', source: 'area-mask', paint: { 'fill-color': '#1c2623', 'fill-opacity': 0.42 } }, firstLabel);
  map.addSource('area-outline', { type: 'geojson', data: BORDER });
  map.addLayer({
    id: 'area-outline-halo',
    type: 'line',
    source: 'area-outline',
    layout: { 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-opacity': 0.75 },
  });
  map.addLayer({
    id: 'area-outline',
    type: 'line',
    source: 'area-outline',
    layout: { 'line-join': 'round' },
    paint: { 'line-color': '#255e4e', 'line-width': 2.5 },
  });
  map.addSource('area-name', { type: 'geojson', data: NAME_POINT });
  map.addLayer({
    id: 'area-name',
    type: 'symbol',
    source: 'area-name',
    maxzoom: 9,
    layout: {
      'text-field': REGION_NAME[lang],
      'text-font': ['Noto Sans Bold'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 5, 13, 8, 20],
      'text-letter-spacing': lang === 'ar' ? 0 : 0.25,
      'text-allow-overlap': true,
    },
    paint: { 'text-color': '#255e4e', 'text-halo-color': '#ffffff', 'text-halo-width': 2, 'text-opacity': 0.9 },
  });
}

export function setAreaHighlightLang(map: maplibregl.Map, lang: Lang) {
  if (!map.getLayer('area-name')) return;
  map.setLayoutProperty('area-name', 'text-field', REGION_NAME[lang]);
  map.setLayoutProperty('area-name', 'text-letter-spacing', lang === 'ar' ? 0 : 0.25);
}
