import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { YearState } from '../../lib/model';

interface Props {
  current: YearState;
  recommended: YearState;
  kind: 'palm' | 'field';
  rtl: boolean;
  labels: { current: string; recommended: string };
  ariaLabel: string;
}

const LAYER_H = 0.55;
const COL_W = 2.2;
const TOP_Y = 1.1;
const MAX_CRYSTALS = 90;
const GAP_X = 1.65;
const SOIL = new THREE.Color(0x8b5a2b);
const MID = new THREE.Color(0xc9a67a);
const SALT = new THREE.Color(0xf4f1ea);
const GREEN = new THREE.Color(0x3f8f4f);
const DRY = new THREE.Color(0xb59a52);

function saltColor(ece: number, out: THREE.Color) {
  const x = Math.min(1, Math.max(0, ece / 20));
  return x < 0.5 ? out.copy(SOIL).lerp(MID, x * 2) : out.copy(MID).lerp(SALT, (x - 0.5) * 2);
}

// Deterministic random so crystals stay put between frames.
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

interface Column {
  group: THREE.Group;
  layers: { mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>; crystals: THREE.InstancedMesh }[];
  plant: THREE.Group;
  leafMat: THREE.MeshStandardMaterial;
}

function makePlant(kind: 'palm' | 'field', leafMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'palm') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.14, 1.3, 12),
      new THREE.MeshStandardMaterial({ color: 0x7a5533, roughness: 0.9 }),
    );
    trunk.position.y = 0.65;
    g.add(trunk);
    for (let k = 0; k < 8; k++) {
      const pivot = new THREE.Group();
      pivot.position.y = 1.3;
      pivot.rotation.y = (k / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.0, 6), leafMat);
      leaf.position.x = 0.45;
      leaf.rotation.z = Math.PI / 2.4;
      pivot.add(leaf);
      g.add(pivot);
    }
  } else {
    const r = rng(7);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + r() * 0.06, 0), leafMat);
        bush.position.set((i - 1) * 0.6, 0.2, (j - 1) * 0.6);
        bush.scale.y = 1.2;
        g.add(bush);
      }
    }
  }
  return g;
}

function makeColumn(scene: THREE.Scene, kind: 'palm' | 'field', seed: number): Column {
  const group = new THREE.Group();
  const rand = rng(seed);
  const crystalGeo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, emissive: 0x3a3a3a });
  const layers: Column['layers'] = [];
  for (let i = 0; i < 4; i++) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(COL_W, LAYER_H * 0.95, COL_W), new THREE.MeshStandardMaterial({ color: SOIL.clone(), roughness: 0.95 }));
    const cy = TOP_Y - (i + 0.5) * LAYER_H;
    mesh.position.y = cy;
    group.add(mesh);

    const crystals = new THREE.InstancedMesh(crystalGeo, crystalMat, MAX_CRYSTALS);
    const m = new THREE.Matrix4();
    const half = COL_W / 2 + 0.02;
    for (let n = 0; n < MAX_CRYSTALS; n++) {
      const face = Math.floor(rand() * 4);
      const u = (rand() - 0.5) * COL_W * 0.92;
      const v = cy + (rand() - 0.5) * LAYER_H * 0.8;
      if (face === 0) m.makeTranslation(u, v, half);
      else if (face === 1) m.makeTranslation(half, v, u);
      else if (face === 2) m.makeTranslation(-half, v, u);
      else m.makeTranslation(u, v, -half);
      crystals.setMatrixAt(n, m);
    }
    crystals.count = 0;
    group.add(crystals);
    layers.push({ mesh, crystals });
  }

  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(COL_W + 0.25, 0.05, COL_W + 0.25),
    new THREE.MeshStandardMaterial({ color: 0xdcc79f, roughness: 1 }),
  );
  ground.position.y = TOP_Y;
  group.add(ground);

  const leafMat = new THREE.MeshStandardMaterial({ color: GREEN.clone(), roughness: 0.7 });
  const plant = makePlant(kind, leafMat);
  plant.position.y = TOP_Y + 0.02;
  group.add(plant);

  scene.add(group);
  return { group, layers, plant, leafMat };
}

function updateColumn(col: Column, s: YearState) {
  s.layers.forEach((ece, i) => {
    const l = col.layers[i];
    if (!l) return;
    saltColor(ece, l.mesh.material.color);
    l.crystals.count = Math.round(Math.min(1, ece / 18) * MAX_CRYSTALS);
  });
  const y = s.yield / 100;
  col.plant.scale.setScalar(0.35 + 0.65 * y);
  col.leafMat.color.copy(DRY).lerp(GREEN, y);
}

export function SoilScene({ current, recommended, kind, rtl, labels, ariaLabel }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const labelCur = useRef<HTMLDivElement>(null);
  const labelRec = useRef<HTMLDivElement>(null);
  const engine = useRef<{ cur: Column; rec: Column; render: () => void } | null>(null);
  const latest = useRef({ current, recommended });
  latest.current = { current, recommended };

  // Build the scene once per crop kind / direction.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // no WebGL: the numbers below still tell the story
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.prepend(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 3.6, 10);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.75, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.autoRotate = false;

    scene.add(new THREE.HemisphereLight(0xfff6e5, 0x6b5640, 1.3));
    const sun = new THREE.DirectionalLight(0xffffff, 1.7);
    sun.position.set(5, 9, 7);
    scene.add(sun);

    // In Arabic, "current" sits on the right so it is read first.
    const xCur = rtl ? GAP_X : -GAP_X;
    const cur = makeColumn(scene, kind, 11);
    const rec = makeColumn(scene, kind, 29);
    cur.group.position.x = xCur;
    rec.group.position.x = -xCur;

    const v = new THREE.Vector3();
    const place = (el: HTMLDivElement | null, x: number) => {
      if (!el) return;
      v.set(x, TOP_Y + 2.15, 0).project(camera);
      el.style.left = `${(v.x * 0.5 + 0.5) * host.clientWidth}px`;
      el.style.top = `${(-v.y * 0.5 + 0.5) * host.clientHeight}px`;
    };

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.position.setLength(w < 480 ? 13 : 10.5);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    let frame = 0;
    const render = () => {
      controls.update();
      renderer.render(scene, camera);
      place(labelCur.current, xCur);
      place(labelRec.current, -xCur);
    };
    const loop = () => {
      render();
      frame = requestAnimationFrame(loop);
    };
    engine.current = { cur, rec, render };
    updateColumn(cur, latest.current.current);
    updateColumn(rec, latest.current.recommended);
    loop();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.InstancedMesh) {
          o.geometry.dispose();
          const m = o.material as THREE.Material | THREE.Material[];
          (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      engine.current = null;
    };
  }, [kind, rtl]);

  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    updateColumn(e.cur, current);
    updateColumn(e.rec, recommended);
  }, [current, recommended]);

  const pill = 'pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-full border border-line bg-card/95 px-3 py-1 text-xs font-bold shadow-card whitespace-nowrap';
  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={ariaLabel}
      className="relative h-[clamp(280px,46vh,440px)] touch-pan-y overflow-hidden bg-gradient-to-b from-[#dceee7] via-[#f3ede1] to-[#efe6d6] dark:from-[#1c2a26] dark:via-[#1a221f] dark:to-[#151b19]"
    >
      <div ref={labelCur} className={`${pill} text-bad`}>{labels.current}</div>
      <div ref={labelRec} className={`${pill} text-good`}>{labels.recommended}</div>
    </div>
  );
}
