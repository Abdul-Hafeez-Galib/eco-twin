import { useEffect, useRef, useState } from 'react';
import maplibregl, { type RasterTileSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ExternalLink, Pause, Play, Satellite } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { AL_DHAFRA, AREA } from '../../lib/types';
import { SPACE_LEGEND, SPACE_MAX_ZOOM, SPACE_YEARS, spaceTileUrl, worldviewUrl } from '../../lib/space';
import { STYLE_URL, applyLanguage } from '../reports/mapBase';
import { Card } from '../../components/ui';

// Opens on the Liwa oasis crescent, where many of Al Dhafra's farms are.
const START_CENTER: [number, number] = [53.72, 23.1];
const START_ZOOM = 9.2;
const PAD = 1.2;
const OUTLINE: GeoJSON.Feature = {
  type: 'Feature',
  properties: {},
  geometry: { type: 'LineString', coordinates: AL_DHAFRA.map(([lng, lat]) => [lng, lat]) },
};
const PLAY_MS = 1600;

export default function SpaceMap() {
  const { t, lang } = useI18n();
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const ready = useRef(false);
  const [idx, setIdx] = useState(SPACE_YEARS.length - 1);
  const [playing, setPlaying] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const year: number = SPACE_YEARS[idx] ?? 2026;
  const latest = useRef({ lang, year });
  latest.current = { lang, year };

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  useEffect(() => {
    if (!host.current) return;
    const map = new maplibregl.Map({
      container: host.current,
      style: STYLE_URL,
      center: START_CENTER,
      zoom: START_ZOOM,
      maxBounds: [
        [AREA.minLng - PAD, AREA.minLat - PAD],
        [AREA.maxLng + PAD, AREA.maxLat + PAD],
      ],
      minZoom: 5,
      maxZoom: 11,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;

    map.on('load', () => {
      const { lang: l, year: y } = latest.current;
      applyLanguage(map, l);
      // Put the satellite layer under the place names so towns stay readable.
      const firstLabel = map.getStyle().layers?.find((layer) => layer.type === 'symbol')?.id;
      map.addSource('space', {
        type: 'raster',
        tiles: [spaceTileUrl(y)],
        tileSize: 256,
        maxzoom: SPACE_MAX_ZOOM,
        attribution: '<a href="https://nasa-gibs.github.io/gibs-api-docs/" target="_blank" rel="noopener">NASA GIBS · MODIS</a>',
      });
      map.addLayer({ id: 'space', type: 'raster', source: 'space', paint: { 'raster-opacity': 0.85, 'raster-fade-duration': 250 } }, firstLabel);
      map.addSource('outline', { type: 'geojson', data: OUTLINE });
      map.addLayer({
        id: 'outline',
        type: 'line',
        source: 'outline',
        paint: { 'line-color': '#255e4e', 'line-width': 2, 'line-dasharray': [3, 2], 'line-opacity': 0.8 },
      });
      ready.current = true;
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
    (map.getSource('space') as RasterTileSource | undefined)?.setTiles([spaceTileUrl(year)]);
  }, [year]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && ready.current) applyLanguage(map, lang);
  }, [lang]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setIdx((i) => (i + 1) % SPACE_YEARS.length), PLAY_MS);
    return () => window.clearInterval(id);
  }, [playing]);

  return (
    <Card className="overflow-hidden">
      <div className="p-5 pb-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Satellite className="size-5 text-brand" /> {t('spaceTitle')}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{t('spaceIntro')}</p>
      </div>
      <div className="relative h-72 border-y border-line sm:h-96">
        <div ref={host} role="region" aria-label={t('spaceMapLabel')} className="h-full w-full" />
        <span className="pointer-events-none absolute start-3 top-3 rounded-full bg-card/90 px-3 py-1 text-sm font-bold tabular-nums shadow-card">
          {year}
        </span>
        {!online && (
          <p role="status" className="absolute inset-x-3 bottom-3 rounded-xl bg-card/95 px-3 py-2 text-sm font-semibold shadow-card">
            {t('spaceOffline')}
          </p>
        )}
      </div>
      <div className="space-y-3 p-5 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-pressed={playing}
            className="btn-soft min-h-9 px-3 text-sm"
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />} {playing ? t('spacePause') : t('spacePlay')}
          </button>
          <div role="radiogroup" aria-label={t('spaceYear')} className="flex flex-wrap gap-1.5">
            {SPACE_YEARS.map((y, i) => (
              <button
                key={y}
                type="button"
                role="radio"
                aria-checked={i === idx}
                onClick={() => {
                  setPlaying(false);
                  setIdx(i);
                }}
                className={`min-h-9 rounded-full border px-3 text-sm font-semibold tabular-nums transition ${i === idx ? 'border-brand bg-brand text-white' : 'border-line bg-bg hover:border-brand/50'}`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="h-2.5 rounded-full rtl:-scale-x-100" style={{ backgroundImage: `linear-gradient(to right, ${SPACE_LEGEND.join(', ')})` }} aria-hidden="true" />
          <div className="mt-1 flex justify-between text-xs font-semibold text-muted">
            <span>{t('spaceBare')}</span>
            <span>{t('spaceGreen')}</span>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted">{t('spaceNote')}</p>
        <a href={worldviewUrl(year)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
          {t('spaceOpen')} <ExternalLink className="size-3" />
        </a>
      </div>
    </Card>
  );
}
