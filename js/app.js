import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CROPS, cropById } from './crops.js';
import { compare, atYear } from './model.js';
import { t } from './i18n.js';
import { store } from './store.js';
import { setReportsLang, showReports } from './reports.js';

// ---------- state ----------
const state = {
  lang: store.get('lang', 'en'),
  ECw: 6,
  cropId: 'date_palm',
  currentLF: 0.1,
  startECe: NaN,
  year: 0,
  playing: false,
  result: null,
};

const $ = (id) => document.getElementById(id);
const fmt = (n, d = 1) => n.toLocaleString(state.lang === 'ar' ? 'ar-AE' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: d });

// ---------- language ----------
function applyLang() {
  const html = document.documentElement;
  html.lang = state.lang;
  html.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(state.lang, el.dataset.i18n); });
  $('langBtn').textContent = state.lang === 'ar' ? 'English' : 'العربية';
  document.title = t(state.lang, 'appName');
  const sel = $('crop');
  sel.innerHTML = CROPS.map((c) => `<option value="${c.id}">${c.name[state.lang]}</option>`).join('');
  sel.value = state.cropId;
  setReportsLang(state.lang);
  updatePlayLabel();
  render();
}
$('langBtn').addEventListener('click', () => {
  state.lang = state.lang === 'ar' ? 'en' : 'ar';
  store.set('lang', state.lang);
  applyLang();
});

// ---------- tabs ----------
document.querySelectorAll('.tab').forEach((btn) => btn.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b === btn));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${btn.dataset.tab}`));
  if (btn.dataset.tab === 'farm') resize();
  if (btn.dataset.tab === 'reports') showReports();
  store.set('tab', btn.dataset.tab);
}));

// ---------- inputs ----------
function syncECw(v) {
  const n = Math.min(20, Math.max(0.5, parseFloat(v)));
  if (!Number.isFinite(n)) return;
  state.ECw = n;
  $('ecw').value = n;
  if (document.activeElement !== $('ecwNum')) $('ecwNum').value = n;
  recompute();
}
$('ecw').addEventListener('input', (e) => syncECw(e.target.value));
$('ecwNum').addEventListener('change', (e) => syncECw(e.target.value));
$('crop').addEventListener('change', (e) => { state.cropId = e.target.value; recompute(); });
document.querySelectorAll('input[name="lf"]').forEach((r) => r.addEventListener('change', (e) => {
  state.currentLF = parseFloat(e.target.value); recompute();
}));
$('soil').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  state.startECe = Number.isFinite(v) && v >= 0 ? v : NaN;
  recompute();
});
$('yearSlider').addEventListener('input', (e) => { state.year = parseFloat(e.target.value); stop(); render(); });
$('playBtn').addEventListener('click', () => (state.playing ? stop() : play()));

function updatePlayLabel() { $('playBtn').textContent = t(state.lang, state.playing ? 'pause' : 'play'); }
function play() { if (state.year >= 5) state.year = 0; state.playing = true; updatePlayLabel(); }
function stop() { state.playing = false; updatePlayLabel(); }

function recompute() {
  state.result = compare({
    ECw: state.ECw,
    crop: cropById(state.cropId),
    currentLF: state.currentLF,
    startECe: state.startECe,
  });
  render();
}

// ---------- 3D scene ----------
const host = $('scene');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
host.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 3.4, 9.5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.9, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 6;
controls.maxDistance = 15;
controls.maxPolarAngle = Math.PI * 0.55;

scene.add(new THREE.HemisphereLight(0xfff8ee, 0x6b5640, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(4, 9, 6);
scene.add(sun);

const LAYER_H = 0.55;
const COL_W = 2.2;
const TOP_Y = 1.1;
const MAX_CRYSTALS = 70;
const SOIL = new THREE.Color(0x8b5a2b);
const MID = new THREE.Color(0xc9a67a);
const SALT = new THREE.Color(0xf4f1ea);

// Deterministic random so crystals don't jump around.
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

function saltColor(ece) {
  const x = Math.min(1, Math.max(0, ece / 20));
  return x < 0.5 ? SOIL.clone().lerp(MID, x * 2) : MID.clone().lerp(SALT, (x - 0.5) * 2);
}

function makeColumn(x, seed) {
  const group = new THREE.Group();
  group.position.x = x;
  const layers = [];
  const rand = rng(seed);
  const crystalGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, emissive: 0x333333 });
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: SOIL, roughness: 0.95 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(COL_W, LAYER_H * 0.94, COL_W), mat);
    const cy = TOP_Y - (i + 0.5) * LAYER_H;
    mesh.position.y = cy;
    group.add(mesh);

    const crystals = new THREE.InstancedMesh(crystalGeo, crystalMat, MAX_CRYSTALS);
    const m = new THREE.Matrix4();
    const half = COL_W / 2 + 0.02;
    for (let n = 0; n < MAX_CRYSTALS; n++) {
      const face = Math.floor(rand() * 3); // front, right, left faces are visible
      const u = (rand() - 0.5) * COL_W * 0.92;
      const v = cy + (rand() - 0.5) * LAYER_H * 0.8;
      if (face === 0) m.makeTranslation(u, v, half);
      else if (face === 1) m.makeTranslation(half, v, u);
      else m.makeTranslation(-half, v, u);
      crystals.setMatrixAt(n, m);
    }
    crystals.count = 0;
    group.add(crystals);
    layers.push({ mesh, crystals });
  }

  // Plant on top: trunk + crown, scaled by yield.
  const plant = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x7a5533, roughness: 0.9 }));
  trunk.position.y = 0.6;
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x3f8f4f, roughness: 0.7 });
  const crown = new THREE.Group();
  for (let k = 0; k < 7; k++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.95, 6), crownMat);
    leaf.position.y = 1.25;
    leaf.rotation.z = Math.PI / 2.6;
    const pivot = new THREE.Group();
    pivot.rotation.y = (k / 7) * Math.PI * 2;
    leaf.position.x = 0.4;
    pivot.add(leaf);
    crown.add(pivot);
  }
  plant.add(trunk, crown);
  plant.position.y = TOP_Y - LAYER_H * 0.03;
  group.add(plant);

  // Ground plate around the top.
  const ground = new THREE.Mesh(new THREE.BoxGeometry(COL_W + 0.3, 0.04, COL_W + 0.3), new THREE.MeshStandardMaterial({ color: 0xd8c39a, roughness: 1 }));
  ground.position.y = TOP_Y - 0.01;
  group.add(ground);

  scene.add(group);
  return { group, layers, plant, crownMat };
}

const colCurrent = makeColumn(-1.6, 11);
const colRecommended = makeColumn(1.6, 29);
const GREEN = new THREE.Color(0x3f8f4f);
const DRY = new THREE.Color(0xb59a52);

function updateColumn(col, snap) {
  snap.layers.forEach((ece, i) => {
    col.layers[i].mesh.material.color.copy(saltColor(ece));
    col.layers[i].crystals.count = Math.round(Math.min(1, ece / 20) * MAX_CRYSTALS);
  });
  const y = snap.yield / 100;
  col.plant.scale.setScalar(0.35 + 0.65 * y);
  col.crownMat.color.copy(DRY.clone().lerp(GREEN, y));
}

// ---------- render ----------
function render() {
  const r = state.result;
  if (!r) return;
  const crop = cropById(state.cropId);
  const cur = atYear(r.current, state.year);
  const rec = atYear(r.recommended, state.year);
  updateColumn(colCurrent, cur);
  updateColumn(colRecommended, rec);

  const unit = ` ${t(state.lang, 'dsm')}`;
  $('curSalt').textContent = fmt(cur.ECe) + unit;
  $('recSalt').textContent = fmt(rec.ECe) + unit;
  $('curYield').textContent = `${fmt(cur.yield, 0)}%`;
  $('recYield').textContent = `${fmt(rec.yield, 0)}%`;
  $('curYieldBar').style.width = `${cur.yield}%`;
  $('recYieldBar').style.width = `${rec.yield}%`;
  $('yearNum').textContent = fmt(Math.floor(state.year + 1e-6), 0);
  $('yearSlider').value = state.year;

  let advice;
  if (r.alreadyOk) advice = t(state.lang, 'adviceOk');
  else if (!r.feasible) advice = t(state.lang, 'adviceNo');
  else advice = t(state.lang, 'adviceMore', { pct: fmt(r.extraWaterPct, 0), lf: fmt(r.recommendedLF * 100, 0) });
  $('adviceText').textContent = advice;
  $('limitText').textContent = t(state.lang, 'limit', { n: fmt(crop.a) });
}

const labelPos = new THREE.Vector3();
function placeLabel(el, x) {
  labelPos.set(x, TOP_Y + 2.1, 0).project(camera);
  el.style.left = `${(labelPos.x * 0.5 + 0.5) * host.clientWidth}px`;
  el.style.top = `${(-labelPos.y * 0.5 + 0.5) * host.clientHeight}px`;
}

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.z = w < 520 ? 12.5 : 9.5;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.playing) {
    state.year = Math.min(5, state.year + dt * 0.8);
    if (state.year >= 5) stop();
    render();
  }
  controls.update();
  renderer.render(scene, camera);
  placeLabel($('labelCurrent'), -1.6);
  placeLabel($('labelRecommended'), 1.6);
  requestAnimationFrame(loop);
}

// ---------- start ----------
applyLang();
recompute();
resize();
requestAnimationFrame(loop);
const savedTab = document.querySelector(`.tab[data-tab="${store.get('tab', 'farm')}"]`);
if (savedTab && savedTab.dataset.tab !== 'farm') savedTab.click();
