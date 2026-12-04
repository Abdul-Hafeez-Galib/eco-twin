import { useEffect, useRef } from 'react';
import maplibregl, { type ExpressionSpecification, type GeoJSONSource, type MapGeoJSONFeature } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import rtlPluginUrl from '@mapbox/mapbox-gl-rtl-text/mapbox-gl-rtl-text.min.js?url';
import type { Lang } from '../../i18n/strings';
import { CATEGORY_COLORS, type Report } from '../../lib/types';

// Free vector map (no key). Labels are drawn on the device, so we pick their language.
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const AL_DHAFRA: [number, number] = [53.3, 23.45];

// Arabic needs this plugin to join letters and run right-to-left. Bundled with the app.
if (maplibregl.getRTLTextPluginStatus() === 'unavailable') {
  void maplibregl.setRTLTextPlugin(rtlPluginUrl, true).catch(() => undefined);
}

function labelExpr(lang: Lang): ExpressionSpecification {
  return lang === 'ar'
    ? ['coalesce', ['get', 'name:ar'], ['get', 'name']]
    : ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
}

function applyLanguage(map: maplibregl.Map, lang: Lang) {
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type !== 'symbol') continue;
    const field = map.getLayoutProperty(layer.id, 'text-field');
    if (field && JSON.stringify(field).includes('name')) map.setLayoutProperty(layer.id, 'text-field', labelExpr(lang));
  }
}

function toGeoJSON(reports: Report[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: reports.map((r) => ({
      type: 'Feature',
      id: r.id,
      geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
      properties: { id: r.id, color: CATEGORY_COLORS[r.category], pending: r.pending ? 1 : 0 },
    })),
  };
}

interface Props {
  lang: Lang;
  reports: Report[];
  mode: 'pins' | 'heat';
  picked: { lat: number; lng: number } | null;
  focus: { lat: number; lng: number; zoom?: number } | null;
  onPick: (lat: number, lng: number) => void;
  onSelect: (id: string) => void;
  ariaLabel: string;
}

export function MapView({ lang, reports, mode, picked, focus, onPick, onSelect, ariaLabel }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const ready = useRef(false);
  const marker = useRef<maplibregl.Marker | null>(null);
  const cb = useRef({ onPick, onSelect });
  cb.current = { onPick, onSelect };
  const latest = useRef({ lang, reports, mode });
  latest.current = { lang, reports, mode };

  useEffect(() => {
    if (!host.current) return;
    const map = new maplibregl.Map({
      container: host.current,
      style: STYLE_URL,
      center: AL_DHAFRA,
      zoom: 6.8,
      minZoom: 5,
      maxZoom: 17,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      cooperativeGestures: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;

    map.on('load', () => {
      const { lang: l, reports: r, mode: m } = latest.current;
      applyLanguage(map, l);
      map.addSource('reports', { type: 'geojson', data: toGeoJSON(r) });
      map.addLayer({
        id: 'reports-heat',
        type: 'heatmap',
        source: 'reports',
        layout: { visibility: m === 'heat' ? 'visible' : 'none' },
        paint: {
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 5, 18, 12, 40],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 5, 1, 12, 2.5],
          'heatmap-opacity': 0.85,
          'heatmap-color': [
            'interpolate', ['linear'], ['heatmap-density'],
            0, 'rgba(242,209,107,0)', 0.2, '#f2d16b', 0.5, '#e8873a', 0.8, '#c8402f', 1, '#7a1f1f',
          ],
        },
      });
      map.addLayer({
        id: 'reports-pins',
        type: 'circle',
        source: 'reports',
        layout: { visibility: m === 'pins' ? 'visible' : 'none' },
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 5, 14, 9],
          'circle-color': ['get', 'color'],
          'circle-opacity': ['case', ['==', ['get', 'pending'], 1], 0.55, 1],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
        },
      });
      map.on('click', 'reports-pins', (e) => {
        const f = e.features?.[0] as MapGeoJSONFeature | undefined;
        if (f?.properties?.id) cb.current.onSelect(String(f.properties.id));
        e.originalEvent.stopPropagation();
      });
      map.on('mouseenter', 'reports-pins', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'reports-pins', () => (map.getCanvas().style.cursor = ''));
      ready.current = true;
    });

    map.on('click', (e) => {
      const hits = ready.current ? map.queryRenderedFeatures(e.point, { layers: ['reports-pins'] }) : [];
      if (!hits.length) cb.current.onPick(e.lngLat.lat, e.lngLat.lng);
    });

    return () => {
      ready.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (map && ready.current) applyLanguage(map, lang);
  }, [lang]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready.current) return;
    (map.getSource('reports') as GeoJSONSource | undefined)?.setData(toGeoJSON(reports));
  }, [reports]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready.current) return;
    map.setLayoutProperty('reports-heat', 'visibility', mode === 'heat' ? 'visible' : 'none');
    map.setLayoutProperty('reports-pins', 'visibility', mode === 'pins' ? 'visible' : 'none');
  }, [mode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!picked) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      const el = document.createElement('div');
      el.className = 'size-6 rotate-45 rounded-[50%_50%_0_50%] border-[3px] border-white bg-brand shadow-lg';
      marker.current = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([picked.lng, picked.lat]).addTo(map);
    } else {
      marker.current.setLngLat([picked.lng, picked.lat]);
    }
  }, [picked]);

  useEffect(() => {
    if (focus) mapRef.current?.flyTo({ center: [focus.lng, focus.lat], zoom: focus.zoom ?? 13, essential: true });
  }, [focus]);

  return <div ref={host} role="region" aria-label={ariaLabel} className="h-full w-full" />;
}
