// Citizen reports: map, heatmap, report form and offline queue.
// Uses Leaflet + leaflet.heat (loaded as global `L` in index.html). Backend: docs/BACKEND.md
import { REPORTS_API, MAP_CENTER, MAP_ZOOM } from './config.js';
import { store } from './store.js';
import { t } from './i18n.js';

export const CATEGORIES = [
  { id: 'litter', color: '#c8963e' },
  { id: 'dumping', color: '#8c4b2f' },
  { id: 'oil', color: '#2b2b2b' },
  { id: 'wildlife', color: '#3f8f4f' },
  { id: 'water', color: '#2f7dbf' },
  { id: 'offroad', color: '#d0703a' },
  { id: 'marine', color: '#1f9aa6' },
  { id: 'other', color: '#7a6fa8' },
];
const catColor = (id) => (CATEGORIES.find((c) => c.id === id) || CATEGORIES.at(-1)).color;
const BOUNDS = { minLat: 22.5, maxLat: 25.2, minLng: 51.4, maxLng: 54.9 }; // same as backend

const QUEUE_KEY = 'reportQueue';
const MINE_KEY = 'myReports';
const CACHE_KEY = 'reportsCache';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `r-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

const s = {
  lang: 'en',
  ready: false,
  map: null,
  pins: null,
  heat: null,
  pick: null,
  loc: null,
  mode: 'pins',
  filter: 'all',
  shared: store.getJSON(CACHE_KEY, []),
  photo: '',
  online: navigator.onLine,
};

// ---------- public ----------
export function setReportsLang(lang) {
  s.lang = lang;
  const opts = CATEGORIES.map((c) => `<option value="${c.id}">${esc(t(lang, `cat_${c.id}`))}</option>`).join('');
  const cat = $('repCategory');
  const prev = cat.value;
  cat.innerHTML = opts;
  if (prev) cat.value = prev;
  const f = $('catFilter');
  f.innerHTML = `<option value="all">${esc(t(lang, 'catAll'))}</option>${opts}`;
  f.value = s.filter;
  if (s.ready) { drawReports(); updateQueueNote(); }
}

export function showReports() {
  if (!window.L) return; // Leaflet not loaded (offline first visit)
  if (!s.ready) init();
  setTimeout(() => s.map.invalidateSize(), 0);
}

// ---------- setup ----------
function init() {
  s.ready = true;
  s.map = L.map('map', { zoomControl: true }).setView(MAP_CENTER, MAP_ZOOM);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(s.map);
  s.pins = L.layerGroup().addTo(s.map);
  s.heat = L.heatLayer ? L.heatLayer([], { radius: 30, blur: 20, maxZoom: 11, max: 0.6, minOpacity: 0.45, gradient: { 0.2: '#f2d16b', 0.5: '#e8873a', 0.8: '#c8402f', 1: '#7a1f1f' } }) : null;

  s.map.on('click', (e) => setLocation(e.latlng.lat, e.latlng.lng));

  document.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => {
    s.mode = b.dataset.mode;
    document.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('active', x === b));
    drawReports();
  }));
  $('catFilter').addEventListener('change', (e) => { s.filter = e.target.value; drawReports(); });
  $('locBtn').addEventListener('click', locate);
  $('repPhoto').addEventListener('change', onPhoto);
  $('reportForm').addEventListener('submit', onSubmit);

  window.addEventListener('online', () => { s.online = true; flushQueue().then(loadShared); });
  window.addEventListener('offline', () => { s.online = false; drawReports(); });

  drawReports();
  updateQueueNote();
  flushQueue().then(loadShared);
}

// ---------- location ----------
function inArea(lat, lng) {
  return lat >= BOUNDS.minLat && lat <= BOUNDS.maxLat && lng >= BOUNDS.minLng && lng <= BOUNDS.maxLng;
}

function setLocation(lat, lng) {
  if (!inArea(lat, lng)) { status('locStatus', t(s.lang, 'outsideArea')); return; }
  s.loc = { lat: +lat.toFixed(5), lng: +lng.toFixed(5) };
  const icon = L.divIcon({ className: '', html: '<div class="pick"></div>', iconSize: [22, 22], iconAnchor: [11, 22] });
  if (s.pick) s.pick.setLatLng(s.loc); else s.pick = L.marker(s.loc, { icon }).addTo(s.map);
  status('locStatus', t(s.lang, 'locationSet'));
}

function locate() {
  if (!navigator.geolocation) { status('locStatus', t(s.lang, 'locationFail')); return; }
  status('locStatus', t(s.lang, 'locating'));
  navigator.geolocation.getCurrentPosition(
    (p) => {
      setLocation(p.coords.latitude, p.coords.longitude);
      if (s.loc) s.map.setView([s.loc.lat, s.loc.lng], 14);
    },
    () => status('locStatus', t(s.lang, 'locationFail')),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
  );
}

// ---------- photo ----------
// Re-encode through a canvas: shrinks the file and strips EXIF (incl. GPS).
function onPhoto(e) {
  const file = e.target.files && e.target.files[0];
  s.photo = '';
  $('photoPreview').hidden = true;
  if (!file) return;
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const max = 1024;
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    s.photo = c.toDataURL('image/jpeg', 0.7);
    $('photoPreview').src = s.photo;
    $('photoPreview').hidden = false;
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

// ---------- submit + offline queue ----------
async function onSubmit(e) {
  e.preventDefault();
  if (!s.loc) { message(t(s.lang, 'noLocation'), 'err'); return; }
  const report = {
    id: newId(),
    createdAt: new Date().toISOString(),
    lat: s.loc.lat,
    lng: s.loc.lng,
    category: $('repCategory').value,
    description: $('repDesc').value.trim().slice(0, 500),
    photo: s.photo,
    website: $('repWebsite').value, // honeypot
  };

  const queue = store.getJSON(QUEUE_KEY, []);
  queue.push(report);
  if (!store.setJSON(QUEUE_KEY, queue)) {
    // Storage full (large photo): keep the report without its photo.
    queue[queue.length - 1] = { ...report, photo: '' };
    store.setJSON(QUEUE_KEY, queue);
  }
  const mine = store.getJSON(MINE_KEY, []);
  mine.push({ id: report.id, createdAt: report.createdAt, lat: report.lat, lng: report.lng, category: report.category, description: report.description });
  store.setJSON(MINE_KEY, mine);

  resetForm();
  drawReports();

  if (!REPORTS_API) { message(t(s.lang, 'savedLocal'), 'warn'); updateQueueNote(); return; }
  if (!navigator.onLine) { message(t(s.lang, 'queued'), 'warn'); updateQueueNote(); return; }

  $('repSubmit').disabled = true;
  $('repSubmit').textContent = t(s.lang, 'sending');
  const left = await flushQueue();
  $('repSubmit').disabled = false;
  $('repSubmit').textContent = t(s.lang, 'submit');
  message(t(s.lang, left.some((r) => r.id === report.id) ? 'failed' : 'sent'), left.length ? 'warn' : 'ok');
}

let flushing = null;
function flushQueue() {
  if (flushing) return flushing;
  flushing = (async () => {
    let queue = store.getJSON(QUEUE_KEY, []);
    if (!REPORTS_API || !navigator.onLine || !queue.length) return queue;
    for (const r of [...queue]) {
      try {
        const res = await fetch(REPORTS_API, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // avoids a CORS preflight
          body: JSON.stringify(r),
        });
        const data = await res.json();
        if (data.ok || data.error === 'outside area' || data.error === 'bad category' || data.error === 'bad id') {
          queue = queue.filter((q) => q.id !== r.id); // sent, or will never be accepted
          store.setJSON(QUEUE_KEY, queue);
        }
      } catch { break; } // network trouble: try again later
    }
    return queue;
  })().finally(() => { flushing = null; updateQueueNote(); });
  return flushing;
}

function resetForm() {
  $('repDesc').value = '';
  $('repPhoto').value = '';
  $('photoPreview').hidden = true;
  s.photo = '';
  s.loc = null;
  if (s.pick) { s.pick.remove(); s.pick = null; }
  status('locStatus', t(s.lang, 'tapMap'));
}

function updateQueueNote() {
  const n = store.getJSON(QUEUE_KEY, []).length;
  $('queueNote').textContent = n ? t(s.lang, 'queueCount', { n }) : '';
}

// ---------- shared reports ----------
async function loadShared() {
  if (!REPORTS_API || !navigator.onLine) { drawReports(); return; }
  try {
    const res = await fetch(REPORTS_API);
    const data = await res.json();
    if (data.ok && Array.isArray(data.reports)) {
      s.shared = data.reports.filter((r) => Number.isFinite(+r.lat) && Number.isFinite(+r.lng));
      store.setJSON(CACHE_KEY, s.shared);
    }
  } catch { /* keep cached */ }
  drawReports();
}

// ---------- drawing ----------
function drawReports() {
  if (!s.ready) return;
  const sharedIds = new Set(s.shared.map((r) => r.id));
  const mine = store.getJSON(MINE_KEY, []).filter((r) => !sharedIds.has(r.id)).map((r) => ({ ...r, pending: true }));
  const all = [...s.shared, ...mine].filter((r) => s.filter === 'all' || r.category === s.filter);

  s.pins.clearLayers();
  if (s.heat) s.map.removeLayer(s.heat);

  if (s.mode === 'heat' && s.heat) {
    s.heat.setLatLngs(all.map((r) => [+r.lat, +r.lng, 0.8]));
    s.heat.addTo(s.map);
  } else {
    for (const r of all) {
      const icon = L.divIcon({
        className: '',
        html: `<div class="pin${r.pending ? ' pending' : ''}" style="background:${catColor(r.category)}"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      L.marker([+r.lat, +r.lng], { icon }).bindPopup(popup(r)).addTo(s.pins);
    }
  }

  $('reportCount').textContent = t(s.lang, 'reportCount', { n: all.length.toLocaleString(s.lang === 'ar' ? 'ar-AE' : 'en-US') });
  $('mapNote').textContent = !REPORTS_API ? t(s.lang, 'notConnected') : !s.online ? t(s.lang, 'offlineMap') : '';
}

function popup(r) {
  const date = r.createdAt ? new Date(r.createdAt).toLocaleDateString(s.lang === 'ar' ? 'ar-AE' : 'en-GB') : '';
  const photo = r.photoUrl && /^https:\/\/drive\.google\.com\//.test(r.photoUrl)
    ? `<img src="${esc(r.photoUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" />` : '';
  return `<div class="popup">
    <h4>${esc(t(s.lang, `cat_${r.category}`))}</h4>
    ${r.description ? `<p>${esc(r.description)}</p>` : ''}
    ${photo}
    <p class="meta">${esc(date)}${r.pending ? ` · ${esc(t(s.lang, 'pending'))}` : ''}</p>
  </div>`;
}

// ---------- helpers ----------
function status(id, text) { $(id).textContent = text; }
function message(text, kind) {
  const el = $('repMsg');
  el.textContent = text;
  el.className = `form-msg ${kind}`;
}
