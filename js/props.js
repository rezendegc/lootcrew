// Procedural fallback props and loot (low-poly, stylised). Used when downloaded models are missing.
import * as THREE from 'three';

export function mat(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function emat(color, emissive, ei = 0.6, r = 0.4, m = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, emissive, emissiveIntensity: ei });
}
function glassMat(color = '#a8d8ff', opacity = 0.25) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.05, metalness: 0, transparent: true, opacity, side: THREE.DoubleSide });
  m.depthWrite = false; return m;
}

// ---- geometry caches / helpers ----
const GC = new Map();
function geo(key, fn) { let g = GC.get(key); if (!g) { g = fn(); GC.set(key, g); } return g; }
const boxG = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const cylG = (rt, rb, h, s) => geo(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));

// box with bottom at y
function bx(g, m, w, h, d, x, y, z) {
  const o = new THREE.Mesh(boxG(w, h, d), m); o.position.set(x, y + h / 2, z); g.add(o); return o;
}
// cylinder (vertical) with bottom at y
function cy(g, m, rt, rb, h, x, y, z, s = 16) {
  const o = new THREE.Mesh(cylG(rt, rb, h, s), m); o.position.set(x, y + h / 2, z); g.add(o); return o;
}
// cylinder along X axis, centred at y
function cyX(g, m, r, len, x, y, z, s = 16) {
  const o = new THREE.Mesh(cylG(r, r, len, s), m); o.rotation.z = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o;
}
// cylinder along Z axis, centred at y
function cyZ(g, m, r, len, x, y, z, s = 16) {
  const o = new THREE.Mesh(cylG(r, r, len, s), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o;
}
function sp(g, m, r, x, y, z, sx = 1, sy = 1, sz = 1, w = 12, h = 8) {
  const o = new THREE.Mesh(geo(`s${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h)), m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o;
}
function ico(g, m, r, x, y, z, sx = 1, sy = 1, sz = 1, det = 0) {
  const o = new THREE.Mesh(geo(`i${r},${det}`, () => new THREE.IcosahedronGeometry(r, det)), m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o;
}
function rbx(g, m, w, h, d, x, y, z, r = 0.03) { // bevel-ish box: core + inset cross boxes
  bx(g, m, w, h, d, x, y, z);
  return g;
}
function wheel(g, r, wd, x, y, z) {
  const tire = mat('#16171a', 0.9), rim = mat('#b9bec6', 0.3, 0.8);
  cyX(g, tire, r, wd, x, y, z, 18);
  cyX(g, rim, r * 0.58, wd + 0.02, x, y, z, 10);
  cyX(g, mat('#444', 0.5, 0.6), r * 0.2, wd + 0.04, x, y, z, 8);
}
const W = (c) => mat(c, 0.7, 0.0);

// ---------------- PROPS ----------------
export function makeProp(t, w, h, d) {
  const g = new THREE.Group();
  const fn = PROPS[t];
  if (fn) fn(g, w, h, d); else defaultBox(g, w, h, d);
  return g;
}

function defaultBox(g, w, h, d) {
  const body = mat('#8a7a68', 0.75);
  bx(g, body, w, h * 0.94, d, 0, 0, 0);
  bx(g, mat('#4a3f35', 0.6), w * 1.02, h * 0.06, d * 1.02, 0, h * 0.94, 0);
  bx(g, mat('#6f6153', 0.8), w * 1.01, h * 0.05, d * 1.01, 0, 0, 0);
}

const PROPS = {
  couch(g, w, h, d) {
    const fab = mat('#2f6f7e', 0.95), dark = mat('#265a67', 0.95), leg = mat('#3a2a1c', 0.6);
    const lh = h * 0.12;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, leg, 0.035, 0.03, lh, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1), 8);
    bx(g, dark, w, h * 0.3, d, 0, lh, 0);
    const aw = Math.min(0.22, w * 0.12);
    for (const s of [-1, 1]) bx(g, fab, aw, h * 0.62, d, s * (w / 2 - aw / 2), lh, 0);
    bx(g, fab, w - aw * 2, h * 0.62 - lh * 0.0, d * 0.25, 0, lh, -d / 2 + d * 0.125);
    const n = w > 1.6 ? 3 : 2, cw = (w - aw * 2) / n;
    for (let i = 0; i < n; i++) {
      bx(g, fab, cw - 0.02, h * 0.16, d * 0.62, -((w - aw * 2) / 2) + cw * (i + 0.5), lh + h * 0.3 - 0.02, d * 0.12);
      const p = bx(g, mat(i % 2 ? '#e0a63a' : '#c4553b', 0.9), cw * 0.5, h * 0.3, 0.09, -((w - aw * 2) / 2) + cw * (i + 0.5), lh + h * 0.44, -d * 0.12);
      p.rotation.x = -0.25;
    }
  },
  bed(g, w, h, d) {
    const wood = mat('#5b3a24', 0.7);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, wood, 0.08, h * 0.25, 0.08, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05));
    bx(g, wood, w, h * 0.18, d, 0, h * 0.2, 0);
    bx(g, mat('#f1ece2', 0.95), w * 0.94, h * 0.2, d * 0.94, 0, h * 0.36, 0.01);
    bx(g, mat('#3f5f9a', 0.95), w * 0.96, h * 0.1, d * 0.62, 0, h * 0.5, d * 0.17);
    bx(g, mat('#2f4a7a', 0.95), w * 0.96, h * 0.115, d * 0.08, 0, h * 0.5, d * 0.485 - 0.02);
    bx(g, wood, w, h * 0.95, 0.07, 0, 0, -d / 2 + 0.035);
    for (const s of [-1, 1]) { const p = bx(g, mat('#fffaf0', 0.95), w * 0.38, h * 0.1, d * 0.2, s * w * 0.23, h * 0.56, -d * 0.36); p.rotation.x = 0.12; }
  },
  table(g, w, h, d) {
    const wood = mat('#8a5a35', 0.65);
    bx(g, wood, w, 0.07, d, 0, h - 0.07, 0);
    bx(g, mat('#6b4328', 0.7), w * 0.94, 0.05, d * 0.94, 0, h - 0.12, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, wood, 0.035, 0.028, h - 0.12, sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08), 8);
  },
  desk(g, w, h, d) {
    const wood = mat('#7a5233', 0.65), dk = mat('#4a3322', 0.7);
    bx(g, wood, w, 0.05, d, 0, h - 0.05, 0);
    for (const s of [-1, 1]) {
      bx(g, dk, w * 0.22, h - 0.05, d * 0.92, s * (w / 2 - w * 0.12), 0, 0);
      for (let i = 0; i < 3; i++) bx(g, mat('#c8a24a', 0.3, 0.8), w * 0.08, 0.02, 0.02, s * (w / 2 - w * 0.12), 0.12 + i * (h - 0.25) / 3, d * 0.46);
    }
    bx(g, dk, w * 0.5, h * 0.4, 0.03, 0, h * 0.5, -d * 0.4);
    if (h < 1) {
      const top = h;
      bx(g, mat('#202225', 0.4, 0.5), 0.3, 0.02, 0.2, -w * 0.12, top, -d * 0.1);
      cy(g, mat('#202225', 0.4, 0.5), 0.025, 0.025, 0.12, -w * 0.12, top, -d * 0.18, 8);
      bx(g, mat('#15171a', 0.35, 0.3), 0.5, 0.31, 0.03, -w * 0.12, top + 0.13, -d * 0.2);
      bx(g, emat('#1b3a5a', '#3a86d0', 0.7), 0.46, 0.27, 0.01, -w * 0.12, top + 0.15, -d * 0.2 + 0.02);
      bx(g, mat('#2a2c30', 0.5), 0.38, 0.015, 0.12, -w * 0.12, top, d * 0.12);
      cy(g, mat('#2b2b2b', 0.4, 0.6), 0.09, 0.11, 0.02, w * 0.3, top, -d * 0.1, 12);
      cy(g, mat('#2b2b2b', 0.4, 0.6), 0.015, 0.015, 0.28, w * 0.3, top, -d * 0.1, 6);
      const sh = cy(g, emat('#f0d68a', '#ffd877', 0.8), 0.07, 0.11, 0.1, w * 0.3, top + 0.28, -d * 0.1, 12);
    }
  },
  chair(g, w, h, d) {
    const wood = mat('#6e4a2c', 0.7), seat = mat('#a3402f', 0.9);
    const sh = h * 0.48;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, wood, 0.05, sh, 0.05, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04));
    bx(g, wood, w, 0.04, d, 0, sh, 0);
    bx(g, seat, w * 0.94, 0.05, d * 0.94, 0, sh + 0.04, 0);
    for (const s of [-1, 1]) bx(g, wood, 0.05, h - sh, 0.05, s * (w / 2 - 0.04), sh, -d / 2 + 0.04);
    bx(g, wood, w, 0.07, 0.04, 0, h - 0.07, -d / 2 + 0.04);
    bx(g, wood, w * 0.8, 0.05, 0.03, 0, h - 0.2, -d / 2 + 0.04);
    bx(g, wood, w * 0.8, 0.05, 0.03, 0, h - 0.32, -d / 2 + 0.04);
  },
  shelf(g, w, h, d) {
    const wood = mat('#7d5a38', 0.75), items = ['#c9a14a', '#9a3b3b', '#3d6e8a', '#6a8f4a'];
    for (const s of [-1, 1]) bx(g, wood, 0.04, h, d, s * (w / 2 - 0.02), 0, 0);
    bx(g, mat('#5a4129', 0.9), w, h, 0.02, 0, 0, -d / 2 + 0.01);
    const n = 4;
    for (let i = 0; i <= n; i++) bx(g, wood, w, 0.04, d, 0, i * (h - 0.04) / n, 0);
    for (let i = 0; i < n; i++) {
      const y = i * (h - 0.04) / n + 0.04;
      for (let k = 0; k < 2; k++) {
        const c = mat(items[(i + k * 2) % 4], 0.8), bh = 0.12 + ((i * 7 + k * 3) % 4) * 0.03;
        bx(g, c, w * 0.16, bh, d * 0.5, -w * 0.28 + k * w * 0.5, y, 0);
      }
    }
  },
  bookshelf(g, w, h, d) {
    const wood = mat('#5a3a22', 0.7);
    for (const s of [-1, 1]) bx(g, wood, 0.05, h, d, s * (w / 2 - 0.025), 0, 0);
    bx(g, mat('#3d281a', 0.9), w, h, 0.02, 0, 0, -d / 2 + 0.01);
    bx(g, wood, w + 0.04, 0.05, d + 0.02, 0, h - 0.05, 0);
    const rows = Math.max(3, Math.round(h / 0.38));
    const cols = ['#b83a3a', '#2f6aa8', '#3f8f4f', '#d9a72e', '#7a3fa0', '#d2662d', '#2aa3a0', '#e8e2d0'];
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const rh = (h - 0.05) / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh + 0.03;
      bx(g, wood, w, 0.04, d, 0, r * rh, 0);
      let x = -w / 2 + 0.07;
      while (x < w / 2 - 0.1) {
        const bw = 0.035 + rnd() * 0.04, bh = rh * (0.6 + rnd() * 0.32);
        const b = bx(g, mat(cols[Math.floor(rnd() * cols.length)], 0.85), bw, bh, d * (0.6 + rnd() * 0.25), x + bw / 2, y + 0.01, 0);
        if (rnd() < 0.08) b.rotation.z = -0.25;
        x += bw + 0.004;
      }
    }
  },
  counter(g, w, h, d) {
    bx(g, mat('#4a3a2e', 0.7), w, h - 0.06, d * 0.9, 0, 0, -d * 0.04);
    bx(g, mat('#2a2220', 0.8), w * 1.01, 0.08, d * 0.9, 0, 0, -d * 0.04);
    bx(g, mat('#d9d4c8', 0.3, 0.1), w * 1.04, 0.06, d * 1.04, 0, h - 0.06, 0);
    const n = Math.max(2, Math.round(w / 0.8));
    for (let i = 0; i < n; i++) bx(g, mat('#5b4838', 0.7), w / n - 0.06, h - 0.25, 0.02, -w / 2 + (i + 0.5) * w / n, 0.13, d * 0.42);
  },
  crate(g, w, h, d) {
    const wood = mat('#a77a45', 0.85), dark = mat('#6e4b27', 0.9);
    bx(g, dark, w * 0.96, h * 0.96, d * 0.96, 0, h * 0.02, 0);
    const n = 4, ph = h / n;
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? wood : mat('#b88b52', 0.85);
      bx(g, c, w, ph - 0.015, d * 0.97, 0, i * ph + 0.005, 0).scale.x = 1;
      bx(g, c, w * 0.97, ph - 0.015, d, 0, i * ph + 0.005, 0);
    }
    for (const s of [-1, 1]) for (const sd of [-1, 1]) bx(g, dark, 0.07, h, 0.07, s * (w / 2 - 0.035), 0, sd * (d / 2 - 0.035));
    const dg = bx(g, dark, 0.05, h * 0.9, 0.012, 0, h * 0.05, d / 2 + 0.002); dg.rotation.z = 0.7; dg.scale.y = 1.3;
    const dg2 = bx(g, dark, 0.05, h * 0.9, 0.012, 0, h * 0.05, -d / 2 - 0.002); dg2.rotation.z = 0.7; dg2.scale.y = 1.3;
  },
  cabinet(g, w, h, d) {
    const body = mat('#6a6f78', 0.5, 0.35), door = mat('#7a808a', 0.45, 0.4);
    bx(g, body, w, h, d * 0.96, 0, 0, -d * 0.02);
    const n = w > 0.9 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * w / n;
      bx(g, door, w / n - 0.04, h * 0.9, 0.025, x, h * 0.05, d / 2 - 0.02);
      bx(g, mat('#cfcfcf', 0.3, 0.9), 0.025, 0.18, 0.03, x + (i % 2 ? 1 : -1) * (w / n / 2 - 0.1) * (n === 1 ? 0 : -1) + (n === 1 ? w * 0.3 : 0), h * 0.5, d / 2 + 0.005);
    }
    bx(g, mat('#4b4f56', 0.5, 0.3), w * 1.02, 0.04, d, 0, h - 0.04, 0);
  },
  plant(g, w, h, d) {
    const r = Math.min(w, d) * 0.5;
    const pot = mat('#b5623d', 0.8);
    cy(g, pot, r * 0.85, r * 0.6, h * 0.28, 0, 0, 0, 14);
    cy(g, mat('#c97a50', 0.8), r * 0.92, r * 0.88, h * 0.05, 0, h * 0.26, 0, 14);
    cy(g, mat('#3a2a1c', 1), r * 0.78, r * 0.78, 0.01, 0, h * 0.3, 0, 12);
    const cols = ['#2f8f3f', '#3da34a', '#1f7a35', '#52b04e'];
    const blobs = [[0, .55, 0, 1.0], [.4, .45, .1, .7], [-.4, .42, -.05, .75], [.1, .75, -.3, .6], [-.1, .8, .3, .6], [.3, .7, .3, .5], [-.3, .68, -.25, .5]];
    blobs.forEach(([x, y, z, s], i) => ico(g, mat(cols[i % 4], 0.7), r * 0.8 * s, x * r * 1.5, h * (0.3 + y * 0.7), z * r * 1.5, 1, 1.1, 1, 1));
  },
  tv(g, w, h, d) {
    const blk = mat('#1a1b1e', 0.4, 0.4);
    const th = h * 0.2;
    bx(g, mat('#4a3a2e', 0.7), w * 0.95, th, d, 0, 0, 0);
    bx(g, mat('#2f2620', 0.8), w * 0.9, th * 0.7, 0.02, 0, th * 0.1, d / 2);
    bx(g, blk, w * 0.12, 0.03, d * 0.4, 0, th, 0);
    bx(g, blk, w, h - th - 0.03, 0.06, 0, th + 0.03, 0);
    bx(g, emat('#0b1118', '#2a5a88', 0.35, 0.15, 0.2), w * 0.94, h - th - 0.1, 0.01, 0, th + 0.06, 0.032);
    bx(g, emat('#3dd16f', '#3dd16f', 1), 0.02, 0.012, 0.01, w * 0.4, th + 0.035, 0.031);
  },
  fridge(g, w, h, d) {
    const body = mat('#dfe5ea', 0.3, 0.3), line = mat('#8a9199', 0.5, 0.5);
    bx(g, body, w, h, d * 0.96, 0, 0, -d * 0.02);
    bx(g, mat('#cfd6dc', 0.3, 0.3), w * 0.96, h * 0.3, 0.03, 0, h * 0.64, d / 2 - 0.02);
    bx(g, mat('#cfd6dc', 0.3, 0.3), w * 0.96, h * 0.6, 0.03, 0, h * 0.02, d / 2 - 0.02);
    bx(g, line, w, 0.015, 0.04, 0, h * 0.62, d / 2 - 0.01);
    const hm = mat('#7d868f', 0.25, 0.9);
    bx(g, hm, 0.03, h * 0.18, 0.04, w * 0.38, h * 0.7, d / 2 + 0.02);
    bx(g, hm, 0.03, h * 0.25, 0.04, w * 0.38, h * 0.3, d / 2 + 0.02);
    for (const s of [-1, 1]) bx(g, line, 0.06, 0.03, 0.06, s * w * 0.4, 0, d * 0.4);
  },
  car(g, w, h, d) {
    const cols = ['#b02a2a', '#2a5ea8', '#e0b020', '#2c8a54', '#d8d8dc'];
    const paint = mat(cols[Math.floor((w * 13 + d * 7) % cols.length)], 0.3, 0.55);
    const dark = mat('#14202a', 0.1, 0.6), tr = mat('#222', 0.7);
    const wr = Math.min(h * 0.24, 0.36), by = wr * 0.7;
    bx(g, paint, w, h * 0.34, d, 0, by, 0);
    bx(g, mat('#1c1c1f', 0.8), w * 1.02, 0.08, d * 1.02, 0, by, 0);
    const cw = w * 0.88, cd = d * 0.5, cyb = by + h * 0.34, ch = h - cyb;
    const cab = bx(g, paint, cw, ch, cd, 0, cyb, -d * 0.04);
    cab.scale.set(1, 1, 1);
    bx(g, dark, cw * 1.01, ch * 0.62, cd * 0.86, 0, cyb + ch * 0.12, -d * 0.04).scale.x = 1.0;
    bx(g, paint, cw * 1.03, ch * 0.18, cd * 0.8, 0, cyb + ch * 0.82, -d * 0.04);
    for (const s of [-1, 1]) bx(g, paint, 0.03, ch * 0.7, 0.04, s * cw * 0.505, cyb + ch * 0.1, -d * 0.04 + cd * 0.04);
    for (const s of [-1, 1]) {
      bx(g, emat('#fff6c8', '#fff2a0', 1.2), w * 0.2, 0.1, 0.05, s * w * 0.33, by + h * 0.18, d / 2);
      bx(g, emat('#a01010', '#ff2020', 0.8), w * 0.2, 0.09, 0.05, s * w * 0.33, by + h * 0.18, -d / 2);
      wheel(g, wr, 0.2, s * (w / 2 - 0.08), wr, d * 0.3);
      wheel(g, wr, 0.2, s * (w / 2 - 0.08), wr, -d * 0.3);
      bx(g, mat('#cfd3d8', 0.3, 0.8), 0.08, 0.06, 0.05, s * w * 0.5, by + h * 0.22, d * 0.08).scale.z = 4;
    }
    bx(g, mat('#2b2b2b', 0.5, 0.6), w * 0.5, 0.12, 0.04, 0, by + h * 0.05, d / 2);
    bx(g, mat('#2b2b2b', 0.5, 0.6), w * 0.96, 0.05, 0.1, 0, by, d / 2 - 0.02);
  },
  dumpster(g, w, h, d) {
    const green = mat('#2f5e3a', 0.6, 0.3), dk = mat('#244a2d', 0.7, 0.3);
    bx(g, green, w, h * 0.78, d, 0, h * 0.08, 0);
    for (let i = 0; i < 4; i++) bx(g, dk, 0.05, h * 0.74, d * 1.02, -w / 2 + (i + 0.5) * w / 4, h * 0.1, 0);
    bx(g, dk, w * 1.04, h * 0.06, d * 1.04, 0, h * 0.78, 0);
    const lid = bx(g, mat('#1d1f22', 0.6, 0.3), w * 1.03, 0.05, d * 0.56, 0, h * 0.84, -d * 0.22); lid.rotation.x = 0.0;
    bx(g, mat('#1d1f22', 0.6, 0.3), w * 1.03, 0.05, d * 0.56, 0, h * 0.84, d * 0.22);
    bx(g, mat('#2a2a2a', 0.5, 0.6), w * 0.9, 0.08, 0.1, 0, h * 0.0, d * 0.45);
    for (const s of [-1, 1]) for (const z of [-1, 1]) { cyX(g, mat('#111', 0.9), 0.07, 0.06, s * (w / 2 - 0.1), 0.07, z * (d / 2 - 0.12), 10); }
    bx(g, mat('#e8e8e8', 0.7), w * 0.3, h * 0.12, 0.01, -w * 0.2, h * 0.4, d / 2 + 0.005);
  },
  bush(g, w, h, d) {
    const cols = ['#2d7a35', '#3a9144', '#256b2e', '#4aa24d'];
    const n = 4;
    const pos = [[0, .5, 0, 1], [.28, .38, .1, .72], [-.28, .4, -.08, .78], [.05, .38, -.3, .6], [-.08, .35, .3, .62]];
    for (let i = 0; i < n + 1; i++) {
      const [x, y, z, s] = pos[i];
      ico(g, mat(cols[i % 4], 0.85), 0.5 * s, x * w, y * h, z * d, w, h, d, 1);
    }
  },
  pillar(g, w, h, d) {
    const r = Math.min(w, d) / 2, st = mat('#d8d4c8', 0.55), tr = mat('#bdb8aa', 0.6);
    bx(g, tr, w, h * 0.06, d, 0, 0, 0);
    bx(g, st, w * 0.9, h * 0.03, d * 0.9, 0, h * 0.06, 0);
    cy(g, st, r * 0.7, r * 0.78, h * 0.82, 0, h * 0.09, 0, 20);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; bx(g, tr, 0.02, h * 0.78, 0.02, Math.cos(a) * r * 0.72, h * 0.11, Math.sin(a) * r * 0.72); }
    cy(g, tr, r * 0.85, r * 0.72, h * 0.04, 0, h * 0.91, 0, 20);
    bx(g, tr, w, h * 0.05, d, 0, h * 0.95, 0);
  },
  display(g, w, h, d) {
    const wood = mat('#2e2018', 0.5, 0.2), metal = mat('#9a9fa8', 0.25, 0.9);
    const bh = h * 0.45;
    bx(g, wood, w, bh, d, 0, 0, 0);
    bx(g, metal, w * 1.03, 0.03, d * 1.03, 0, bh - 0.03, 0);
    bx(g, mat('#1a1410', 0.9), w * 0.96, 0.04, d * 0.96, 0, 0, 0);
    bx(g, mat('#6b1f2a', 0.9), w * 0.84, 0.015, d * 0.84, 0, bh, 0);
    const gh = h - bh;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, metal, 0.025, gh, 0.025, sx * (w / 2 - 0.0125), bh, sz * (d / 2 - 0.0125));
    bx(g, metal, w, 0.025, d, 0, h - 0.025, 0);
    const gl = new THREE.Mesh(boxG(w - 0.03, gh - 0.03, d - 0.03), glassMat());
    gl.position.set(0, bh + gh / 2 - 0.01, 0); g.add(gl);
  },
  vaultdoor(g, w, h, d) {
    const steel = mat('#8f969e', 0.35, 0.85), dark = mat('#4a5058', 0.5, 0.8), brass = mat('#c9a24a', 0.3, 0.9);
    const bw = 0.2;
    bx(g, dark, w, bw, d, 0, 0, 0); bx(g, dark, w, bw, d, 0, h - bw, 0);
    for (const s of [-1, 1]) bx(g, dark, bw, h - 2 * bw, d, s * (w / 2 - bw / 2), bw, 0);
    bx(g, mat('#1c1f23', 0.8), w - bw * 2, h - bw * 2, d * 0.4, 0, bw, -d * 0.1);
    const R = Math.min(w, h) * 0.38, cx = 0, cyy = h / 2;
    const disc = cyZ(g, steel, R, d * 0.5, cx, cyy, d * 0.1, 40);
    cyZ(g, dark, R * 1.02, d * 0.12, cx, cyy, d * 0.0, 40);
    for (const rr of [0.82, 0.62]) {
      const tor = new THREE.Mesh(geo(`t${rr}${R}`, () => new THREE.TorusGeometry(R * rr, 0.02, 6, 40)), mat('#6c737b', 0.4, 0.9));
      tor.position.set(cx, cyy, d * 0.36); g.add(tor);
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      cyZ(g, brass, 0.035, 0.07, Math.cos(a) * R * 0.93, cyy + Math.sin(a) * R * 0.93, d * 0.37, 8);
    }
    cyZ(g, brass, R * 0.2, 0.1, cx, cyy, d * 0.4, 18);
    cyZ(g, dark, R * 0.1, 0.14, cx, cyy, d * 0.45, 12);
    const hw = new THREE.Mesh(geo(`hw${R}`, () => new THREE.TorusGeometry(R * 0.4, 0.03, 8, 28)), brass);
    hw.position.set(cx, cyy, d * 0.5); g.add(hw);
    for (let i = 0; i < 3; i++) {
      const sp_ = bx(g, brass, 0.05, R * 0.8, 0.05, 0, 0, 0);
      sp_.position.set(0, cyy, d * 0.5); sp_.rotation.z = i * Math.PI / 3;
    }
    for (const s of [-1, 1]) for (const yy of [0.25, 0.75]) cyX(g, steel, 0.06, 0.12, s * (w / 2 - bw * 0.2), h * yy, d * 0.52, 10).rotation.x = Math.PI / 2;
  },
  safe(g, w, h, d) {
    const steel = mat('#4c5460', 0.4, 0.8), face = mat('#5d6773', 0.35, 0.85), brass = mat('#d2ad4e', 0.3, 0.9);
    bx(g, steel, w, h, d, 0, 0.04, -0.01);
    for (const s of [-1, 1]) bx(g, mat('#22252a', 0.7, 0.4), 0.1, 0.05, 0.1, s * w * 0.4, 0, d * 0.35);
    bx(g, face, w * 0.86, h * 0.86, 0.04, 0, h * 0.07 + 0.02, d / 2);
    for (const yy of [0.2, 0.75]) bx(g, mat('#2f353d', 0.5, 0.8), 0.04, 0.1, 0.05, -w * 0.4, h * yy, d / 2 + 0.01);
    cyZ(g, brass, w * 0.17, 0.04, w * 0.07, h * 0.58, d / 2 + 0.03, 24);
    cyZ(g, mat('#1b1d21', 0.4, 0.6), w * 0.12, 0.045, w * 0.07, h * 0.58, d / 2 + 0.035, 24);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; bx(g, brass, 0.01, 0.025, 0.01, w * 0.07 + Math.cos(a) * w * 0.145, h * 0.58 + Math.sin(a) * w * 0.145 - 0.0125, d / 2 + 0.05); }
    cyZ(g, mat('#c93a2c', 0.4), 0.012, 0.03, w * 0.07, h * 0.58 + w * 0.12, d / 2 + 0.06, 6);
    bx(g, brass, 0.05, h * 0.3, 0.05, w * 0.3, h * 0.2, d / 2 + 0.04);
    bx(g, brass, 0.14, 0.04, 0.05, w * 0.3 - 0.05, h * 0.2 + h * 0.3 - 0.04, d / 2 + 0.04);
    const kp = bx(g, emat('#111', '#33dd66', 0.5), 0.1, 0.06, 0.02, -w * 0.18, h * 0.84, d / 2 + 0.03);
  },
  sink(g, w, h, d) {
    const cab = mat('#e9e6df', 0.5), top = mat('#cfd3d6', 0.25, 0.3), chrome = mat('#cfd4d8', 0.2, 1);
    bx(g, cab, w, h * 0.88, d * 0.95, 0, 0, -d * 0.02);
    bx(g, mat('#d4d0c6', 0.6), w * 0.9, h * 0.62, 0.02, 0, h * 0.12, d / 2 - 0.03);
    bx(g, top, w * 1.03, h * 0.12, d, 0, h * 0.88, 0);
    bx(g, mat('#a9b2b8', 0.2, 0.9), w * 0.5, 0.02, d * 0.55, 0, h, d * 0.05);
    bx(g, mat('#6d7a82', 0.15, 0.8), w * 0.42, 0.015, d * 0.45, 0, h + 0.005, d * 0.05);
    cy(g, chrome, 0.02, 0.025, 0.2, 0, h, -d * 0.35, 8);
    const sp_ = bx(g, chrome, 0.03, 0.03, d * 0.28, 0, h + 0.18, -d * 0.22);
    for (const s of [-1, 1]) cy(g, chrome, 0.02, 0.02, 0.07, s * 0.1, h, -d * 0.35, 8);
  },
  piano(g, w, h, d) {
    const blk = mat('#14141a', 0.25, 0.2);
    const kh = h * 0.45;
    for (const s of [-1, 1]) bx(g, blk, 0.07, kh, d * 0.2, s * (w / 2 - 0.05), 0, d * 0.25);
    bx(g, blk, w, h * 0.6, d * 0.45, 0, h * 0.4, -d * 0.27);
    bx(g, blk, w, h * 0.05, d * 0.5, 0, kh - 0.02, 0.0 + d * 0.1);
    bx(g, blk, w * 1.02, h * 0.05, d * 0.5, 0, h * 0.4 + h * 0.6 - 0.04, -d * 0.27);
    bx(g, mat('#f4f1e8', 0.4), w * 0.9, 0.03, d * 0.18, 0, kh + h * 0.03, d * 0.08);
    const n = 20;
    for (let i = 0; i < n; i++) if (i % 7 !== 2 && i % 7 !== 6) bx(g, mat('#0c0c0f', 0.4), w * 0.9 / n * 0.6, 0.03, d * 0.11, -w * 0.45 + (i + 1) * w * 0.9 / n, kh + h * 0.06, d * 0.04);
    bx(g, blk, w * 0.9, h * 0.1, 0.03, 0, kh + h * 0.07, -d * 0.04);
    bx(g, blk, w * 0.96, h * 0.04, d * 0.6, 0, h * 0.36, -d * 0.2);
    for (const x of [-1, 0, 1]) cy(g, mat('#2a2a30', 0.4, 0.4), 0.03, 0.03, h * 0.38, x * w * 0.35, 0, d * 0.28, 8);
    cy(g, mat('#bda24a', 0.3, 0.8), 0.04, 0.04, 0.03, 0, 0, d * 0.35, 8);
    const st = bx(g, mat('#5a2a1c', 0.7), w * 0.5, 0.06, d * 0.3, 0, 0.0, d * 0.52 > d / 2 ? d * 0.5 - 0.15 : d * 0.5); st.visible = false;
  },
  statue(g, w, h, d) {
    const stone = mat('#cfcabf', 0.55), marble = mat('#e6e2d8', 0.35), gold = mat('#c9a24a', 0.3, 0.9);
    const ph = h * 0.3;
    bx(g, mat('#8f8a80', 0.7), w, ph * 0.25, d, 0, 0, 0);
    bx(g, stone, w * 0.82, ph * 0.6, d * 0.82, 0, ph * 0.25, 0);
    bx(g, mat('#8f8a80', 0.7), w * 0.92, ph * 0.15, d * 0.92, 0, ph * 0.85, 0);
    bx(g, gold, w * 0.4, 0.04, 0.01, 0, ph * 0.4, d * 0.42);
    const fh = h - ph;
    cy(g, marble, w * 0.22, w * 0.3, fh * 0.45, 0, ph, 0, 12);
    sp(g, marble, w * 0.2, 0, ph + fh * 0.5, 0, 1, 1.5, 0.9);
    sp(g, marble, w * 0.13, 0, ph + fh * 0.88, 0, 1, 1.1, 1);
    const arm = cy(g, marble, w * 0.06, w * 0.07, fh * 0.4, w * 0.28, ph + fh * 0.5, 0, 8); arm.rotation.z = -0.5;
    const arm2 = cy(g, marble, w * 0.06, w * 0.07, fh * 0.4, -w * 0.25, ph + fh * 0.58, 0, 8); arm2.rotation.z = 2.6;
    sp(g, gold, w * 0.07, w * 0.5, ph + fh * 0.88, 0);
  },
  server(g, w, h, d) {
    const frame = mat('#22262c', 0.4, 0.7), unit = mat('#30353d', 0.35, 0.7);
    bx(g, frame, w, h, d, 0, 0, 0);
    const n = Math.max(4, Math.round(h / 0.17)), uh = (h - 0.1) / n;
    const leds = ['#33ff66', '#33ccff', '#ffaa22', '#ff3355', '#33ff66'];
    let seed = 3; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < n; i++) {
      const y = 0.05 + i * uh;
      bx(g, unit, w * 0.9, uh - 0.015, 0.04, 0, y, d / 2 - 0.01);
      for (let k = 0; k < 6; k++) bx(g, mat('#111', 0.5), w * 0.07, uh * 0.4, 0.01, -w * 0.32 + k * w * 0.09 - w * 0.0, y + uh * 0.2, d / 2 + 0.012);
      const c = leds[Math.floor(rnd() * leds.length)];
      for (let k = 0; k < 3; k++) {
        const cc = k === 0 ? c : leds[Math.floor(rnd() * leds.length)];
        bx(g, emat(cc, cc, 2.0), 0.018, 0.018, 0.01, w * 0.2 + k * 0.04, y + uh * 0.5 - 0.009, d / 2 + 0.012);
      }
    }
  },
  boxes(g, w, h, d) {
    const cols = ['#b78a52', '#a97a45', '#c49a60'];
    const tape = mat('#d9c9a0', 0.6);
    const add = (bw, bh, bd, x, y, z, ci, rot) => {
      const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = rot; g.add(b);
      bx(b, mat(cols[ci % 3], 0.85), bw, bh, bd, 0, y, 0);
      bx(b, tape, bw * 0.16, 0.006, bd * 1.002, 0, y + bh, 0);
      bx(b, tape, bw * 0.16, bh * 1.001, 0.006, 0, y, bd / 2);
      bx(b, mat('#e8e4da', 0.8), bw * 0.3, bh * 0.25, 0.006, bw * 0.25, y + bh * 0.35, bd / 2 + 0.002);
    };
    const bh = h * 0.45;
    add(w * 0.62, bh, d * 0.6, -w * 0.18, 0, -d * 0.1, 0, 0.08);
    add(w * 0.55, bh * 0.9, d * 0.55, w * 0.22, 0, d * 0.15, 1, -0.2);
    add(w * 0.46, h - bh - 0.01, d * 0.5, -w * 0.14, bh, -d * 0.08, 2, -0.1);
  },
  closet(g, w, h, d) {
    const wood = mat('#8a6240', 0.65), door = mat('#9a7048', 0.6), brass = mat('#d2ad4e', 0.3, 0.9);
    bx(g, mat('#4f3822', 0.8), w * 1.02, h * 0.04, d * 1.02, 0, h * 0.96, 0);
    bx(g, mat('#4f3822', 0.8), w * 1.0, h * 0.04, d * 1.0, 0, 0, 0);
    bx(g, wood, w, h * 0.92, d * 0.96, 0, h * 0.04, -d * 0.02);
    for (const s of [-1, 1]) {
      const x = s * w * 0.245;
      bx(g, door, w * 0.46, h * 0.88, 0.03, x, h * 0.06, d / 2 - 0.02);
      bx(g, mat('#82593a', 0.7), w * 0.34, h * 0.36, 0.015, x, h * 0.54, d / 2 + 0.002);
      bx(g, mat('#82593a', 0.7), w * 0.34, h * 0.3, 0.015, x, h * 0.14, d / 2 + 0.002);
      bx(g, brass, 0.025, 0.14, 0.04, -s * w * 0.04 + s * 0.0, h * 0.5, d / 2 + 0.015).position.x = s * w * 0.05;
    }
    bx(g, mat('#1a120b', 0.9), 0.01, h * 0.88, 0.04, 0, h * 0.06, d / 2 - 0.02);
  },
  locker(g, w, h, d) {
    const body = mat('#5b7a9a', 0.4, 0.6), dark = mat('#46607c', 0.45, 0.6);
    bx(g, mat('#2d3640', 0.6, 0.5), w, 0.06, d, 0, 0, 0);
    bx(g, body, w, h - 0.08, d, 0, 0.06, 0);
    bx(g, dark, w * 1.02, 0.03, d * 1.02, 0, h - 0.04, 0);
    bx(g, dark, w * 0.88, h - 0.2, 0.025, 0, 0.1, d / 2);
    for (let i = 0; i < 5; i++) bx(g, mat('#22303f', 0.6), w * 0.6, 0.018, 0.02, 0, h * 0.78 + i * 0.04 - 0.02, d / 2 + 0.014);
    for (let i = 0; i < 3; i++) bx(g, mat('#22303f', 0.6), w * 0.6, 0.018, 0.02, 0, h * 0.14 + i * 0.04, d / 2 + 0.014);
    bx(g, mat('#c9ced4', 0.25, 0.9), 0.03, 0.12, 0.04, w * 0.3, h * 0.52, d / 2 + 0.02);
    bx(g, mat('#e8e4d0', 0.8), w * 0.4, 0.07, 0.01, 0, h * 0.68, d / 2 + 0.015);
    bx(g, mat('#2a2f36', 0.5, 0.8), 0.04, 0.05, 0.03, -w * 0.3, h * 0.45, d / 2 + 0.01);
  },
  van(g, w, h, d) {
    const paint = mat('#e4e6ea', 0.35, 0.4), stripe = mat('#c0392b', 0.4, 0.3), glass = mat('#0e1a24', 0.1, 0.7);
    const dk = mat('#2a2d33', 0.6, 0.4), chrome = mat('#c6ccd2', 0.2, 0.9);
    const wr = 0.38, by = 0.3;
    bx(g, dk, w * 0.96, 0.2, d * 0.96, 0, 0.18, 0);
    // lower body
    bx(g, paint, w, h * 0.44, d, 0, by, 0);
    // rear box upper
    bx(g, paint, w * 0.97, h - by - h * 0.44 - 0.05, d * 0.6, 0, by + h * 0.44, -d * 0.2);
    // cab (front +Z), sloped windscreen
    const cabH = h * 0.54 - 0.05;
    bx(g, paint, w * 0.97, cabH * 0.8, d * 0.34, 0, by + h * 0.44, d * 0.33);
    bx(g, glass, w * 0.9, cabH * 0.5, 0.04, 0, by + h * 0.44 + cabH * 0.16, d * 0.5 - 0.02);
    // hood
    bx(g, paint, w * 0.97, 0.06, d * 0.14, 0, by + h * 0.44, d * 0.43);
    // roof
    bx(g, mat('#cfd2d6', 0.4, 0.4), w * 0.97, 0.05, d * 0.85, 0, h - 0.05, -d * 0.04);
    // side windows
    for (const s of [-1, 1]) {
      bx(g, glass, 0.03, h * 0.2, d * 0.18, s * w * 0.495, by + h * 0.52, d * 0.28);
      bx(g, glass, 0.03, h * 0.13, d * 0.22, s * w * 0.495, by + h * 0.58, -d * 0.1);
      bx(g, stripe, 0.02, 0.1, d * 0.96, s * w * 0.5, by + h * 0.2, 0);
      bx(g, mat('#b9bec4', 0.4, 0.6), 0.03, 0.04, 0.2, s * w * 0.5, by + h * 0.35, d * 0.1);
      wheel(g, wr, 0.22, s * (w / 2 - 0.13), wr, d * 0.3);
      wheel(g, wr, 0.22, s * (w / 2 - 0.13), wr, -d * 0.3);
      bx(g, mat('#222', 0.5), 0.08, 0.2, 0.12, s * (w * 0.5 - 0.02), by + h * 0.4, d * 0.34);
      bx(g, emat('#fff4c0', '#fff0a0', 1.3), 0.3, 0.14, 0.05, s * w * 0.32, by + h * 0.2, d / 2);
      bx(g, emat('#a01010', '#ff1c1c', 1.1), 0.1, 0.3, 0.04, s * (w / 2 - 0.05), by + h * 0.22, -d / 2);
      bx(g, mat('#2a2d33', 0.6), 0.14, 0.04, 0.04, s * w * 0.4, by + h * 0.44 + 0.1, -d / 2 - 0.01);
    }
    bx(g, dk, w * 0.7, 0.14, 0.06, 0, by + 0.02, d / 2 + 0.01);
    bx(g, chrome, w * 0.5, 0.05, 0.05, 0, by + 0.0 + 0.2, d / 2 + 0.02);
    // rear doors outline
    bx(g, mat('#8a8f96', 0.5, 0.5), 0.02, h * 0.62, 0.02, 0, by + 0.05, -d / 2 - 0.005);
    bx(g, mat('#8a8f96', 0.5, 0.5), w * 0.8, 0.02, 0.02, 0, by + 0.05, -d / 2 - 0.005);
    bx(g, mat('#8a8f96', 0.5, 0.5), w * 0.8, 0.02, 0.02, 0, by + h * 0.6, -d / 2 - 0.005);
    for (const s of [-1, 1]) bx(g, chrome, 0.03, 0.12, 0.03, s * 0.1, by + h * 0.3, -d / 2 - 0.02);
    bx(g, dk, w * 0.96, 0.1, 0.12, 0, 0.14, -d / 2);
    // roof rack and ladder
    for (const s of [-1, 1]) bx(g, dk, 0.04, 0.06, d * 0.55, s * w * 0.4, h, -d * 0.12);
    for (let i = 0; i < 4; i++) bx(g, dk, w * 0.8, 0.03, 0.04, 0, h + 0.04, -d * 0.36 + i * d * 0.15);
    bx(g, chrome, w * 0.04, 0.03, d * 0.4, 0, h + 0.06, -d * 0.12);
    // mirrors / grill
    bx(g, stripe, w * 0.6, 0.05, 0.02, 0, by + h * 0.3, d / 2 + 0.005);
  },
};

// ---------------- LOOT ----------------
let paintTexN = 0;
function paintingTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const hue = (paintTexN++ * 67) % 360;
  x.fillStyle = `hsl(${hue},45%,22%)`; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 14; i++) {
    x.fillStyle = `hsl(${(hue + i * 37) % 360},${60 + (i * 7) % 30}%,${40 + (i * 11) % 30}%)`;
    x.globalAlpha = 0.85;
    if (i % 3 === 0) { x.beginPath(); x.arc((i * 53) % 128, (i * 31) % 128, 10 + (i * 5) % 26, 0, 7); x.fill(); }
    else if (i % 3 === 1) x.fillRect((i * 41) % 100, (i * 29) % 100, 14 + (i * 3) % 40, 10 + (i * 7) % 30);
    else { x.lineWidth = 6; x.strokeStyle = x.fillStyle; x.beginPath(); x.moveTo((i * 17) % 128, 0); x.quadraticCurveTo(128 - (i * 9) % 128, 64, (i * 23) % 128, 128); x.stroke(); }
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function gem(g, color, r, x, y, z, ei = 0.5, scale = 1.3) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, metalness: 0.1, emissive: color, emissiveIntensity: ei, clearcoat: 1, flatShading: true });
  const o = new THREE.Mesh(geo(`oct${r}`, () => new THREE.OctahedronGeometry(r, 0)), m);
  o.position.set(x, y, z); o.scale.y = scale; g.add(o); return o;
}
const goldM = () => new THREE.MeshStandardMaterial({ color: '#ffcc33', roughness: 0.25, metalness: 1, emissive: '#6a4a00', emissiveIntensity: 0.35 });

export function makeLoot(t) {
  const g = new THREE.Group();
  const L = LOOT[t];
  if (L) L(g); else {
    bx(g, emat('#e8c15a', '#8a6a10', 0.4, 0.5, 0.4), 0.3, 0.2, 0.3, 0, 0, 0);
    bx(g, mat('#a0302c', 0.6), 0.32, 0.04, 0.06, 0, 0.08, 0);
    bx(g, mat('#a0302c', 0.6), 0.06, 0.04, 0.32, 0, 0.08, 0);
    bx(g, mat('#a0302c', 0.6), 0.1, 0.05, 0.1, 0, 0.2, 0);
  }
  return g;
}

const LOOT = {
  cash(g) {
    const bill = emat('#4f9a52', '#1c5a22', 0.35, 0.8), band = mat('#e8dcb0', 0.7), edge = mat('#3a7a3e', 0.9);
    const stack = (x, z, n, rot) => {
      const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = rot; g.add(s);
      for (let i = 0; i < n; i++) {
        bx(s, bill, 0.2, 0.05, 0.1, 0, i * 0.052, 0);
        bx(s, band, 0.045, 0.054, 0.104, 0, i * 0.052, 0);
      }
      bx(s, edge, 0.19, 0.003, 0.09, 0, n * 0.052, 0);
    };
    stack(-0.1, 0.05, 3, 0.1); stack(0.1, 0.05, 3, -0.08); stack(0, -0.07, 2, 0.5);
    const top = new THREE.Group(); top.position.set(0, 0.156, 0.02); top.rotation.y = 0.3; g.add(top);
    bx(top, bill, 0.2, 0.05, 0.1, 0, 0, 0); bx(top, band, 0.045, 0.054, 0.104, 0, 0, 0);
  },
  gold(g) {
    const bar = (x, y, z, rot) => {
      const b = new THREE.Mesh(geo('bar', () => {
        const s = new THREE.Shape(); s.moveTo(-0.11, 0); s.lineTo(0.11, 0); s.lineTo(0.085, 0.07); s.lineTo(-0.085, 0.07); s.closePath();
        const e = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
        e.translate(0, 0, -0.05); return e;
      }), goldM());
      b.position.set(x, y, z); b.rotation.y = rot; g.add(b);
    };
    bar(-0.1, 0.01, 0.05, 0.05); bar(0.1, 0.01, 0.04, -0.05); bar(0, 0.09, -0.02, 0.0);
    bx(g, mat('#fff1b0', 0.3, 0.6), 0.08, 0.002, 0.03, 0, 0.167, -0.02);
  },
  jewels(g) {
    bx(g, mat('#6b1f2a', 0.9), 0.36, 0.04, 0.26, 0, 0, 0);
    gem(g, '#e0115f', 0.07, -0.08, 0.1, 0.0); gem(g, '#1fa0ff', 0.08, 0.08, 0.11, 0.02);
    gem(g, '#22d46a', 0.06, 0.0, 0.09, -0.07); gem(g, '#ffd23a', 0.05, -0.04, 0.08, 0.08);
    gem(g, '#b36bff', 0.055, 0.12, 0.09, -0.06); gem(g, '#ff7b2a', 0.045, -0.13, 0.07, -0.05);
  },
  painting(g) {
    const frame = mat('#b8892f', 0.35, 0.7);
    const w = 0.42, h = 0.34;
    bx(g, frame, w, h, 0.04, 0, 0.06, 0);
    const c = new THREE.Mesh(boxG(w - 0.06, h - 0.06, 0.01), new THREE.MeshStandardMaterial({ map: paintingTexture(), roughness: 0.7, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 }));
    c.position.set(0, 0.06 + h / 2, 0.022); g.add(c);
    const tex = c.material.map; c.material.emissiveMap = tex; c.material.emissiveIntensity = 0.25;
    for (const s of [-1, 1]) { const l = bx(g, frame, 0.02, 0.16, 0.02, s * 0.12, 0, -0.05); l.rotation.x = -0.25; }
  },
  laptop(g) {
    const sil = mat('#aab0b8', 0.3, 0.8);
    bx(g, sil, 0.36, 0.02, 0.25, 0, 0, 0.02);
    bx(g, mat('#22252a', 0.6), 0.31, 0.004, 0.1, 0, 0.02, 0.06);
    bx(g, mat('#22252a', 0.6), 0.28, 0.004, 0.08, 0, 0.02, -0.02);
    const lid = new THREE.Group(); lid.position.set(0, 0.02, -0.105); lid.rotation.x = -0.28; g.add(lid);
    bx(lid, sil, 0.36, 0.25, 0.015, 0, 0, 0);
    bx(lid, emat('#0e2a46', '#4aa8ff', 0.9), 0.32, 0.21, 0.004, 0, 0.02, 0.009);
    bx(lid, emat('#ffffff', '#ffffff', 1), 0.05, 0.05, 0.004, 0, 0.1, 0.012);
  },
  watch(g) {
    const gold = goldM();
    const band = new THREE.Mesh(geo('wband', () => new THREE.TorusGeometry(0.11, 0.025, 8, 24)), mat('#3a2418', 0.5));
    band.rotation.x = Math.PI / 2; band.position.y = 0.04; band.scale.set(0.9, 1, 1.2); g.add(band);
    bx(g, mat('#2a1a10', 0.5), 0.1, 0.03, 0.05, 0, 0.0, 0).visible = false;
    const face = new THREE.Mesh(cylG(0.075, 0.075, 0.035, 24), gold); face.position.y = 0.09; g.add(face);
    const dial = new THREE.Mesh(cylG(0.062, 0.062, 0.004, 24), emat('#f4f0e0', '#fff6d0', 0.4, 0.3)); dial.position.y = 0.109; g.add(dial);
    bx(g, mat('#111', 0.4), 0.004, 0.003, 0.05, 0, 0.112, -0.02).rotation.y = 0.2;
    bx(g, mat('#111', 0.4), 0.004, 0.003, 0.035, 0.01, 0.112, 0).rotation.y = 1.6;
    cy(g, gold, 0.012, 0.012, 0.02, 0, 0.09, 0, 8).rotation.z = 0;
  },
  vase(g) {
    const m = new THREE.MeshStandardMaterial({ color: '#2a63b8', roughness: 0.25, metalness: 0.1, emissive: '#0a2260', emissiveIntensity: 0.25 });
    const pts = [[0.07, 0], [0.12, 0.05], [0.15, 0.14], [0.11, 0.26], [0.06, 0.32], [0.08, 0.38], [0.1, 0.41]].map(([x, y]) => new THREE.Vector2(x, y));
    const v = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), m); g.add(v);
    const band = mat('#f4f2ea', 0.3); const b = new THREE.Mesh(new THREE.TorusGeometry(0.147, 0.012, 6, 24), band); b.rotation.x = Math.PI / 2; b.position.y = 0.14; g.add(b);
    const b2 = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.01, 6, 24), band); b2.rotation.x = Math.PI / 2; b2.position.y = 0.26; g.add(b2);
    for (const [y, r] of [[0.1, 0.14], [0.2, 0.14]]) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; sp(g, mat('#f4f2ea', 0.3), 0.012, Math.cos(a) * r, y + 0.04, Math.sin(a) * r, 1, 1, 0.5); }
  },
  tv(g) {
    const blk = mat('#1a1b1e', 0.4, 0.4);
    bx(g, blk, 0.42, 0.28, 0.1, 0, 0.06, 0);
    bx(g, emat('#0b1118', '#5ab0ff', 0.6), 0.38, 0.24, 0.01, 0, 0.08, 0.052);
    bx(g, blk, 0.12, 0.05, 0.08, 0, 0, 0);
    bx(g, blk, 0.2, 0.02, 0.1, 0, 0, 0).position.y = 0.01;
  },
  artifact(g) {
    const gold = goldM(), jade = new THREE.MeshStandardMaterial({ color: '#3fae7c', roughness: 0.3, emissive: '#0c4a30', emissiveIntensity: 0.4 });
    bx(g, mat('#5a4a3a', 0.8), 0.22, 0.05, 0.22, 0, 0, 0);
    cy(g, gold, 0.07, 0.09, 0.12, 0, 0.05, 0, 8);
    cy(g, gold, 0.1, 0.07, 0.08, 0, 0.17, 0, 8);
    sp(g, gold, 0.08, 0, 0.3, 0, 1, 1.15, 1);
    for (const s of [-1, 1]) { cy(g, gold, 0.02, 0.025, 0.1, s * 0.12, 0.14, 0, 6).rotation.z = -s * 0.4; sp(g, jade, 0.02, s * 0.035, 0.31, 0.07); }
    bx(g, mat('#1a1a1a', 0.5), 0.07, 0.015, 0.01, 0, 0.27, 0.075);
    cy(g, jade, 0.025, 0.04, 0.06, 0, 0.36, 0, 6);
  },
  crown(g) {
    const gold = goldM();
    const ring = new THREE.Mesh(geo('crring', () => new THREE.CylinderGeometry(0.15, 0.13, 0.1, 20, 1, true)), new THREE.MeshStandardMaterial({ color: '#ffcc33', roughness: 0.25, metalness: 1, side: THREE.DoubleSide, emissive: '#6a4a00', emissiveIntensity: 0.35 })); ring.position.y = 0.06; g.add(ring);
    const cols = ['#e0115f', '#1fa0ff', '#22d46a', '#e0115f', '#1fa0ff', '#22d46a'];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 0.14, z = Math.sin(a) * 0.14;
      const p = new THREE.Mesh(geo('cp', () => new THREE.ConeGeometry(0.04, 0.16, 4)), gold); p.position.set(x, 0.18, z); g.add(p);
      sp(g, emat('#fff', '#ffe9a8', 0.5, 0.1, 0.6), 0.025, x, 0.275, z);
      gem(g, cols[i], 0.022, Math.cos(a + 0.5) * 0.147, 0.06, Math.sin(a + 0.5) * 0.147, 0.7, 1.1);
    }
    const tor = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.015, 6, 24), gold); tor.rotation.x = Math.PI / 2; tor.position.y = 0.015; g.add(tor);
    const tor2 = tor.clone(); tor2.position.y = 0.11; g.add(tor2);
    cy(g, mat('#8a1f2a', 0.9), 0.13, 0.13, 0.015, 0, 0.0, 0, 20).visible = false;
  },
  diamond(g) {
    const m = new THREE.MeshPhysicalMaterial({ color: '#d8f4ff', roughness: 0.0, metalness: 0.1, transmission: 0.6, thickness: 0.5, ior: 2.4, emissive: '#8fd8ff', emissiveIntensity: 0.55, clearcoat: 1, flatShading: true, envMapIntensity: 2 });
    const top = new THREE.Mesh(geo('dtop', () => new THREE.CylinderGeometry(0.1, 0.17, 0.08, 8)), m); top.position.y = 0.2; g.add(top);
    const bot = new THREE.Mesh(geo('dbot', () => new THREE.ConeGeometry(0.17, 0.2, 8)), m); bot.rotation.x = Math.PI; bot.position.y = 0.1; g.add(bot);
    const tab = new THREE.Mesh(geo('dtab', () => new THREE.CylinderGeometry(0.1, 0.1, 0.01, 8)), emat('#ffffff', '#ffffff', 0.9, 0.1)); tab.position.y = 0.245; g.add(tab);
    cy(g, mat('#7a2030', 0.9), 0.1, 0.12, 0.02, 0, 0, 0, 16).position.y = 0.01;
  },
  bonds(g) {
    const lea = mat('#4a2e1c', 0.55), met = mat('#d2ad4e', 0.3, 0.9);
    bx(g, lea, 0.4, 0.28, 0.12, 0, 0.0, 0);
    bx(g, mat('#3a2315', 0.6), 0.41, 0.015, 0.125, 0, 0.13, 0);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 14, Math.PI), mat('#2a1a10', 0.6)); handle.position.set(0, 0.28, 0); g.add(handle);
    for (const s of [-1, 1]) { bx(g, met, 0.045, 0.03, 0.01, s * 0.1, 0.17, 0.066); bx(g, emat('#e8e0c0', '#f0e0a0', 0.2), 0.02, 0.012, 0.01, s * 0.1, 0.18, 0.072); }
    for (const s of [-1, 1]) bx(g, met, 0.03, 0.03, 0.125, s * 0.19, 0.0, 0).scale.set(1, 1, 1);
    bx(g, emat('#e8e0c0', '#c8d8a0', 0.3), 0.16, 0.002, 0.02, 0, 0.28, 0).visible = false;
    bx(g, emat('#e8e4cc', '#e8e0b0', 0.35), 0.1, 0.07, 0.003, 0, 0.1, 0.062);
  },
  figurine(g) {
    const porc = new THREE.MeshStandardMaterial({ color: '#f1ece2', roughness: 0.2, emissive: '#d8d0c0', emissiveIntensity: 0.15 });
    const blue = new THREE.MeshStandardMaterial({ color: '#2a63b8', roughness: 0.25 }), gold = goldM();
    cy(g, gold, 0.1, 0.11, 0.025, 0, 0, 0, 16);
    cy(g, blue, 0.06, 0.1, 0.1, 0, 0.025, 0, 14);
    sp(g, porc, 0.05, 0, 0.17, 0, 1, 1.0, 1);
    sp(g, porc, 0.045, 0, 0.26, 0);
    cy(g, porc, 0.05, 0.06, 0.07, 0, 0.14, 0, 12);
    sp(g, mat('#c2493b', 0.4), 0.048, 0, 0.29, 0, 1, 0.55, 1);
    const arm = cy(g, porc, 0.014, 0.014, 0.1, 0.07, 0.17, 0.0, 6); arm.rotation.z = -0.8;
    sp(g, mat('#d9857a', 0.4), 0.008, 0.016, 0.265, 0.04); sp(g, mat('#d9857a', 0.4), 0.008, -0.016, 0.265, 0.04);
  },
  chips(g) {
    const cols = ['#c0392b', '#2a63b8', '#1e1e22', '#2f8f4f'];
    const stack = (x, z, n, ci) => {
      for (let i = 0; i < n; i++) {
        cy(g, mat(cols[ci], 0.45), 0.075, 0.075, 0.02, x, i * 0.022, z, 20);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + (i % 2) * 0.4; bx(g, mat('#f4f2ea', 0.5), 0.03, 0.021, 0.03, x + Math.cos(a) * 0.072, i * 0.022, z + Math.sin(a) * 0.072); }
      }
      cy(g, emat('#f4f2ea', '#fff', 0.15, 0.4), 0.05, 0.05, 0.003, x, n * 0.022, z, 16);
    };
    stack(-0.1, 0.05, 6, 0); stack(0.08, 0.08, 4, 1); stack(0.0, -0.1, 5, 2); stack(0.15, -0.08, 3, 3);
  },
};
