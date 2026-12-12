import maplibregl, { type ExpressionSpecification } from 'maplibre-gl';
import rtlPluginUrl from '@mapbox/mapbox-gl-rtl-text/mapbox-gl-rtl-text.min.js?url';
import type { Lang } from '../../i18n/strings';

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
