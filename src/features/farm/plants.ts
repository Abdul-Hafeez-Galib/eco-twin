// 3D crops for the soil scene. Each plant reads the model's relative yield (0-1) and shows it precisely:
// fewer fruits, shorter growth, yellowing leaves and brown leaf tips (salt burn) as yield falls.
import * as THREE from 'three';

export interface Plant {
  group: THREE.Group;
  /** y = relative yield 0-1 from the salt model. */
  update: (y: number) => void;
}

const GREEN = new THREE.Color(0x3d8a4a);
const YELLOW = new THREE.Color(0xc2a650);
const BURN = new THREE.Color(0x8a5a2c);
const tmpColor = new THREE.Color();
const tmpMat = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Leaf colour for a stress level: green -> yellow, and the outer part of a leaf burns brown first. */
function leafColor(stress: number, tipness: number, out: THREE.Color) {
  out.copy(GREEN).lerp(YELLOW, Math.min(1, stress * 1.4));
  const burn = Math.max(0, Math.min(1, (stress - 0.15) * 2.2 - (1 - tipness) * 1.2));
  return out.lerp(BURN, burn);
}

function std(color: number, roughness = 0.8) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

// ---------- date palm ----------
function datePalm(): Plant {
  const g = new THREE.Group();
  const H = 1.45;

  // Trunk: stacked rings of old leaf bases, slightly leaning.
  const trunk = new THREE.Group();
  const barkA = std(0x86603a, 0.95);
  const barkB = std(0x6f4c2d, 0.95);
  const rings = 11;
  for (let i = 0; i < rings; i++) {
    const r = 0.15 - i * 0.004;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, H / rings, 10), i % 2 ? barkA : barkB);
    seg.position.y = (i + 0.5) * (H / rings);
    seg.rotation.y = i * 0.6;
    trunk.add(seg);
  }
  trunk.rotation.z = 0.04;
  g.add(trunk);
  const top = new THREE.Vector3(Math.sin(0.04) * -H, H, 0);

  // Fronds: a rachis (stem) with two rows of leaflets, arching down. Leaflets share one instanced mesh.
  const FRONDS = 16;
  const LEAFLETS = 18; // per side
  const rachisMat = std(0x9a8a4a, 0.7);
  const leafletGeo = new THREE.PlaneGeometry(0.3, 0.045);
  leafletGeo.translate(0.15, 0, 0);
  const leafletMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  const leaflets = new THREE.InstancedMesh(leafletGeo, leafletMat, FRONDS * LEAFLETS * 2);
  const fronds: { pivot: THREE.Group; rachis: THREE.Mesh; ring: number; baseTilt: number; yaw: number }[] = [];
  const r = rng(5);
  for (let f = 0; f < FRONDS; f++) {
    const ring = f < 6 ? 0 : f < 11 ? 1 : 2; // 0 = young upright, 2 = old low fronds
    const yaw = (f / FRONDS) * Math.PI * 2 * 2.3 + r() * 0.3;
    const pivot = new THREE.Group();
    pivot.position.copy(top);
    const rachis = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 1.25, 5), rachisMat);
    rachis.geometry.translate(0, 0.625, 0);
    pivot.add(rachis);
    g.add(pivot);
    fronds.push({ pivot, rachis, ring, baseTilt: 0.35 + ring * 0.45, yaw });
  }
  g.add(leaflets);

  // Date bunches hang under the crown. Each date is one instance; visible count follows yield.
  const DATES_PER_BUNCH = 40;
  const BUNCHES = 4;
  const dates = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 5), std(0xc07a24, 0.5), DATES_PER_BUNCH * BUNCHES);
  const strand = std(0xd2a040, 0.7);
  const rd = rng(17);
  let n = 0;
  for (let b = 0; b < BUNCHES; b++) {
    const a = (b / BUNCHES) * Math.PI * 2 + 0.4;
    const cx = top.x + Math.cos(a) * 0.2;
    const cz = Math.sin(a) * 0.2;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), strand);
    stalk.position.set(cx, top.y - 0.12, cz);
    stalk.rotation.z = Math.cos(a) * 0.5;
    stalk.rotation.x = -Math.sin(a) * 0.5;
    g.add(stalk);
    for (let d = 0; d < DATES_PER_BUNCH; d++) {
      const t = d / DATES_PER_BUNCH;
      tmpP.set(cx + Math.cos(a) * 0.12 + (rd() - 0.5) * 0.14, top.y - 0.25 - t * 0.28 + (rd() - 0.5) * 0.05, cz + Math.sin(a) * 0.12 + (rd() - 0.5) * 0.14);
      tmpMat.makeTranslation(tmpP.x, tmpP.y, tmpP.z);
      dates.setMatrixAt(n++, tmpMat);
    }
  }
  // Show dates in a shuffled order, so a lower yield thins every bunch rather than removing whole bunches.
  const order = Array.from({ length: n }, (_, i) => i).sort(() => rd() - 0.5);
  const all = Array.from({ length: n }, (_, i) => {
    const m = new THREE.Matrix4();
    dates.getMatrixAt(i, m);
    return m;
  });
  order.forEach((from, to) => dates.setMatrixAt(to, all[from]!));
  g.add(dates);

  const update = (y: number) => {
    const stress = 1 - y;
    let i = 0;
    for (const fr of fronds) {
      // Old fronds die first under stress: they droop further and burn more.
      const ringStress = Math.min(1, stress * (1 + fr.ring * 0.6));
      const tilt = fr.baseTilt + ringStress * 0.5;
      fr.pivot.rotation.set(0, fr.yaw, -tilt, 'YZX');
      const len = 1.25 * (0.75 + 0.25 * y);
      fr.rachis.scale.set(1, len / 1.25, 1);
      for (let k = 0; k < LEAFLETS; k++) {
        const t = (k + 1) / (LEAFLETS + 1);
        const along = 0.15 + t * (len - 0.15);
        const size = Math.sin(t * Math.PI) * 0.9 + 0.25;
        for (const side of [1, -1]) {
          // Leaflet position along the rachis, in the frond's local frame, then into the plant frame.
          tmpP.set(0, along, 0);
          tmpE.set(0.25 * side, side > 0 ? 0 : Math.PI, 0.35 + ringStress * 0.5);
          tmpQ.setFromEuler(tmpE);
          tmpS.set(size * (0.8 + 0.2 * y), 1, 1);
          tmpMat.compose(tmpP, tmpQ, tmpS);
          fr.pivot.updateMatrix();
          tmpMat.premultiply(fr.pivot.matrix);
          leaflets.setMatrixAt(i, tmpMat);
          leaflets.setColorAt(i, leafColor(ringStress, t, tmpColor));
          i++;
        }
      }
    }
    leaflets.instanceMatrix.needsUpdate = true;
    if (leaflets.instanceColor) leaflets.instanceColor.needsUpdate = true;
    dates.count = Math.round(y * n);
  };
  return { group: g, update };
}

// ---------- field crops ----------
interface FieldStyle {
  /** Leaves per plant and how they are shaped. */
  leaf: 'blade' | 'round' | 'wide';
  height: number;
  fruit: { color: number; shape: 'ear' | 'round' | 'long' | 'flower'; perPlant: number } | null;
  support?: 'stake' | 'trellis';
}

const FIELD: Record<string, FieldStyle> = {
  barley_forage: { leaf: 'blade', height: 0.75, fruit: { color: 0xd9b45a, shape: 'ear', perPlant: 5 } },
  alfalfa: { leaf: 'round', height: 0.45, fruit: { color: 0x8a5cc2, shape: 'flower', perPlant: 6 } },
  tomato: { leaf: 'wide', height: 0.7, fruit: { color: 0xd43f2f, shape: 'round', perPlant: 6 }, support: 'stake' },
  cucumber: { leaf: 'wide', height: 0.6, fruit: { color: 0x3f7a2f, shape: 'long', perPlant: 4 }, support: 'trellis' },
  sorghum_grain: { leaf: 'blade', height: 0.9, fruit: { color: 0xa0522d, shape: 'ear', perPlant: 3 } },
  bermuda_grass: { leaf: 'blade', height: 0.3, fruit: null },
  squash_zucchini: { leaf: 'wide', height: 0.4, fruit: { color: 0x2f6b2f, shape: 'long', perPlant: 3 } },
  cabbage: { leaf: 'round', height: 0.3, fruit: { color: 0x9ccc7a, shape: 'round', perPlant: 1 } },
  pepper: { leaf: 'wide', height: 0.55, fruit: { color: 0xc0392b, shape: 'long', perPlant: 4 }, support: 'stake' },
  lettuce: { leaf: 'wide', height: 0.25, fruit: null },
  onion: { leaf: 'blade', height: 0.4, fruit: { color: 0xd9b8e8, shape: 'round', perPlant: 1 } },
  eggplant: { leaf: 'wide', height: 0.6, fruit: { color: 0x4b2a5a, shape: 'long', perPlant: 3 }, support: 'stake' },
  muskmelon: { leaf: 'wide', height: 0.3, fruit: { color: 0xd9b45a, shape: 'round', perPlant: 2 } },
};

function fieldCrop(cropId: string): Plant {
  const style = FIELD[cropId] ?? FIELD.tomato!;
  const g = new THREE.Group();
  const GRID = 3;
  const SP = 0.62;
  const LEAVES = style.leaf === 'blade' ? 9 : 14;
  const leafGeo =
    style.leaf === 'blade'
      ? new THREE.ConeGeometry(0.025, 1, 4).translate(0, 0.5, 0)
      : style.leaf === 'round'
        ? new THREE.SphereGeometry(0.06, 6, 4)
        : new THREE.SphereGeometry(0.1, 7, 5).scale(1, 0.35, 1);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }), GRID * GRID * LEAVES);

  const f = style.fruit;
  const fruitGeo = !f
    ? null
    : f.shape === 'ear'
      ? new THREE.SphereGeometry(0.035, 6, 5).scale(1, 3, 1)
      : f.shape === 'long'
        ? new THREE.CapsuleGeometry(0.035, 0.16, 3, 6)
        : f.shape === 'flower'
          ? new THREE.SphereGeometry(0.03, 5, 4)
          : new THREE.SphereGeometry(0.055, 8, 6);
  const fruits = f && fruitGeo ? new THREE.InstancedMesh(fruitGeo, std(f.color, 0.45), GRID * GRID * f.perPlant) : null;

  const r = rng(cropId.length * 31 + 7);
  const plants: { x: number; z: number; leaves: { a: number; h: number; tilt: number }[]; fruits: { a: number; h: number; d: number }[] }[] = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const x = (i - 1) * SP + (r() - 0.5) * 0.08;
      const z = (j - 1) * SP + (r() - 0.5) * 0.08;
      plants.push({
        x,
        z,
        leaves: Array.from({ length: LEAVES }, (_, k) => ({ a: k * 2.4 + r() * 0.5, h: k / LEAVES, tilt: 0.2 + r() * 0.35 })),
        fruits: Array.from({ length: f?.perPlant ?? 0 }, (_, k) => ({ a: k * 2.1 + r(), h: 0.35 + r() * 0.5, d: 0.08 + r() * 0.08 })),
      });
      if (style.support === 'stake') {
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, style.height * 1.25, 4), std(0x9c7a4f));
        stake.position.set(x + 0.06, (style.height * 1.25) / 2, z);
        g.add(stake);
      }
    }
  }
  if (style.support === 'trellis') {
    const wood = std(0x9c7a4f);
    for (const j of [-1, 0, 1]) {
      for (const i of [-1.3, 1.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 4), wood);
        post.position.set(i * SP * 0.85, 0.4, j * SP);
        g.add(post);
      }
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, SP * 2.2, 3), wood);
      wire.rotation.z = Math.PI / 2;
      wire.position.set(0, 0.78, j * SP);
      g.add(wire);
    }
  }
  g.add(leaves);
  if (fruits) g.add(fruits);
  g.scale.setScalar(1.55); // field crops are small; scale up so they read clearly next to the soil block

  const update = (y: number) => {
    const stress = 1 - y;
    const h = style.height * (0.45 + 0.55 * y);
    let li = 0;
    let fi = 0;
    for (const p of plants) {
      for (const L of p.leaves) {
        const lh = L.h * h;
        if (style.leaf === 'blade') {
          tmpP.set(p.x, 0, p.z);
          tmpE.set(Math.cos(L.a) * (L.tilt + stress * 0.5), 0, Math.sin(L.a) * (L.tilt + stress * 0.5));
          tmpS.set(1, h * (0.7 + 0.3 * Math.sin(L.a * 3) ** 2), 1);
        } else {
          const rad = 0.05 + 0.12 * (1 - L.h) * (0.6 + 0.4 * y);
          tmpP.set(p.x + Math.cos(L.a) * rad, 0.05 + lh, p.z + Math.sin(L.a) * rad);
          tmpE.set(stress * 0.6 * Math.cos(L.a), L.a, stress * 0.6 * Math.sin(L.a));
          const s = 0.7 + 0.5 * y;
          tmpS.set(s, s, s);
        }
        tmpQ.setFromEuler(tmpE);
        tmpMat.compose(tmpP, tmpQ, tmpS);
        leaves.setMatrixAt(li, tmpMat);
        leaves.setColorAt(li, leafColor(stress, style.leaf === 'blade' ? 0.8 : 1 - L.h, tmpColor));
        li++;
      }
      if (fruits) {
        for (const F of p.fruits) {
          if (style.fruit!.shape === 'ear') {
            // Grain heads sit on top of the stalks.
            tmpP.set(p.x + Math.cos(F.a) * 0.05, h * 1.02, p.z + Math.sin(F.a) * 0.05);
            tmpE.set(Math.cos(F.a) * 0.25, 0, Math.sin(F.a) * 0.25);
          } else if (style.fruit!.shape === 'flower') {
            tmpP.set(p.x + Math.cos(F.a) * 0.1, h + 0.04, p.z + Math.sin(F.a) * 0.1);
            tmpE.set(0, 0, 0);
          } else {
            tmpP.set(p.x + Math.cos(F.a) * F.d, 0.06 + F.h * h, p.z + Math.sin(F.a) * F.d);
            tmpE.set(0, F.a, 0);
          }
          tmpQ.setFromEuler(tmpE);
          tmpS.set(1, 1, 1);
          tmpMat.compose(tmpP, tmpQ, tmpS);
          fruits.setMatrixAt(fi++, tmpMat);
        }
      }
    }
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    if (fruits) {
      fruits.instanceMatrix.needsUpdate = true;
      // Fruits disappear evenly across the field as yield falls.
      fruits.count = Math.round(y * fi);
    }
  };
  return { group: g, update };
}

export function makePlant(cropId: string): Plant {
  return cropId === 'date_palm' ? datePalm() : fieldCrop(cropId);
}
