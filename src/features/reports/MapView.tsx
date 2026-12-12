import { useEffect, useRef } from 'react';
import maplibregl, { type ExpressionSpecification, type GeoJSONSource, type MapGeoJSONFeature } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import rtlPluginUrl from '@mapbox/mapbox-gl-rtl-text/mapbox-gl-rtl-text.min.js?url';
import type { Lang } from '../../i18n/strings';
import { AL_DHAFRA, AREA, CATEGORY_COLORS, type Report } from '../../lib/types';
import { PLACES } from '../../lib/places';
import { MANGROVE_SITES } from '../../lib/mangroves';

const MANGROVES: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: MANGROVE_SITES.map((s) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [s.lng, s.lat] },
    properties: { id: s.id, en: s.name.en, ar: s.name.ar },
  })),
};

const TOWNS: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: PLACES.map((p) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
    properties: { en: p.name.en, ar: p.name.ar },
  })),
};

// Free vector map (no key). Labels are drawn on the device, so we pick their language.
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// The map is built around Al Dhafra: it opens framed on the reporting area and can't drift far away.
// Opening view: the inhabited part of Al Dhafra, from Al Sila and the islands to Liwa and Madinat Zayed.
const START_BOUNDS: [[number, number], [number, number]] = [
  [51.5, 23.0],
  [54.0, 24.55],
];
const PAD = 1.2; // degrees of margin around the area
const MAX_BOUNDS: [[number, number], [number, number]] = [
  [AREA.minLng - PAD, AREA.minLat - PAD],
  [AREA.maxLng + PAD, AREA.maxLat + PAD],
];

// Everything outside Al Dhafra's boundary is softly dimmed (a world polygon with the region cut out).
const AREA_RING: [number, number][] = AL_DHAFRA.map(([lng, lat]) => [lng, lat]);
const OUTSIDE_MASK: GeoJSON.Feature = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]],
      [...AREA_RING].reverse(),
    ],
  },
};
const AREA_OUTLINE: GeoJSON.Feature = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: AREA_RING } };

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
  onSiteSelect: (id: string) => void;
  ariaLabel: string;
}

export function MapView({ lang, reports, mode, picked, focus, onPick, onSelect, onSiteSelect, ariaLabel }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const ready = useRef(false);
  const marker = useRef<maplibregl.Marker | null>(null);
  const cb = useRef({ onPick, onSelect, onSiteSelect });
  cb.current = { onPick, onSelect, onSiteSelect };
  const latest = useRef({ lang, reports, mode });
  latest.current = { lang, reports, mode };

  useEffect(() => {
    if (!host.current) return;
    const map = new maplibregl.Map({
      container: host.current,
      style: STYLE_URL,
      bounds: START_BOUNDS,
      fitBoundsOptions: { padding: 8 },
      maxBounds: MAX_BOUNDS,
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
      map.addSource('area-mask', { type: 'geojson', data: OUTSIDE_MASK });
      map.addLayer({ id: 'area-mask', type: 'fill', source: 'area-mask', paint: { 'fill-color': '#1c2623', 'fill-opacity': 0.28 } });
      map.addSource('area-outline', { type: 'geojson', data: AREA_OUTLINE });
      map.addLayer({
        id: 'area-outline',
        type: 'line',
        source: 'area-outline',
        paint: { 'line-color': '#255e4e', 'line-width': 2, 'line-dasharray': [3, 2], 'line-opacity': 0.8 },
      });
      map.addSource('towns', { type: 'geojson', data: TOWNS });
      map.addLayer({
        id: 'towns-dot',
        type: 'circle',
        source: 'towns',
        paint: { 'circle-radius': 3.5, 'circle-color': '#255e4e', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.5 },
      });
      map.addLayer({
        id: 'towns-label',
        type: 'symbol',
        source: 'towns',
        layout: {
          'text-field': ['get', l],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
          'text-offset': [0, 0.9],
          'text-anchor': 'top',
          'text-allow-overlap': false,
        },
        paint: { 'text-color': '#1c2623', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 },
      });
      // Mangrove planting sites named by official sources (approximate points).
      map.addSource('mangroves', { type: 'geojson', data: MANGROVES });
      map.addLayer({
        id: 'mangrove-dot',
        type: 'circle',
        source: 'mangroves',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 7, 12, 12],
          'circle-color': '#14532d',
          'circle-opacity': 0.85,
          'circle-stroke-color': '#bbf7d0',
          'circle-stroke-width': 3,
        },
      });
      map.addLayer({
        id: 'mangrove-label',
        type: 'symbol',
        source: 'mangroves',
        layout: {
          'text-field': ['get', l],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
          'text-offset': [0, 1.2],
          'text-anchor': 'top',
          'text-allow-overlap': false,
        },
        paint: { 'text-color': '#14532d', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 },
      });
      map.on('click', 'mangrove-dot', (e) => {
        const f = e.features?.[0] as MapGeoJSONFeature | undefined;
        if (f?.properties?.id) cb.current.onSiteSelect(String(f.properties.id));
        e.originalEvent.stopPropagation();
      });
      map.on('mouseenter', 'mangrove-dot', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'mangrove-dot', () => (map.getCanvas().style.cursor = ''));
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
      const hits = ready.current ? map.queryRenderedFeatures(e.point, { layers: ['reports-pins', 'mangrove-dot'] }) : [];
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
    if (!map || !ready.current) return;
    applyLanguage(map, lang);
    map.setLayoutProperty('towns-label', 'text-field', ['get', lang]);
    map.setLayoutProperty('mangrove-label', 'text-field', ['get', lang]);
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
