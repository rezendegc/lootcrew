// Builds a level: meshes, colliders (AABBs), line-of-sight, guard nav grid.
import * as THREE from 'three';
import { MODELS, fittedModel, texture } from './assets.js';
import { makeProp, makeLoot, mat } from './props.js';

const WT = 0.2; // wall thickness

const SAFE_R = 5; // radius of the safe circle behind the van

export class World {
  constructor(level, scene) {
    this.L = level; this.scene = scene;
    this.root = new THREE.Group(); scene.add(this.root);
    this.boxes = []; this.hash = new Map(); this.CELL = 4;
    this.doors = new Map(); this.lootObj = new Map(); this.containers = new Map();
    this.cams = []; this.lasers = []; this.panels = new Map(); this.cards = []; this.notes = []; this.hides = [];
    this.lights = []; this.darkRects = (level.floors || []).filter(f => f.dark).map(f => f.rect);
    this.H = level.ceilingH || 3;
    this.build();
  }

  // ---------- collider helpers ----------
  addBox(x0, y0, z0, x1, y1, z1, kind, o = {}) {
    const b = { x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1), kind, solid: true, los: kind !== 'glass', ...o };
    this.boxes.push(b);
    const C = this.CELL;
    for (let cx = Math.floor(b.x0 / C); cx <= Math.floor(b.x1 / C); cx++)
      for (let cz = Math.floor(b.z0 / C); cz <= Math.floor(b.z1 / C); cz++) {
        const k = cx * 10007 + cz; let a = this.hash.get(k); if (!a) this.hash.set(k, a = []); a.push(b);
      }
    return b;
  }
  query(x0, z0, x1, z1) {
    const C = this.CELL, out = new Set();
    for (let cx = Math.floor(Math.min(x0, x1) / C); cx <= Math.floor(Math.max(x0, x1) / C); cx++)
      for (let cz = Math.floor(Math.min(z0, z1) / C); cz <= Math.floor(Math.max(z0, z1) / C); cz++) {
        const a = this.hash.get(cx * 10007 + cz); if (a) for (const b of a) out.add(b);
      }
    return out;
  }

  // Move a vertical capsule (circle in XZ + [y, y+h]); returns resolved {x,z} and ground height under it.
  collide(x, y, z, r, h) {
    for (let it = 0; it < 3; it++) {
      for (const b of this.query(x - r, z - r, x + r, z + r)) {
        if (!b.solid) continue;
        if (b.y1 <= y + 0.36 || b.y0 >= y + h) continue; // can step onto / walk under
        const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1));
        let dx = x - cx, dz = z - cz; const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 < 1e-8) { // centre inside box: push out along smallest axis
          const px = Math.min(x - b.x0, b.x1 - x), pz = Math.min(z - b.z0, b.z1 - z);
          if (px < pz) x = (x - b.x0 < b.x1 - x) ? b.x0 - r : b.x1 + r; else z = (z - b.z0 < b.z1 - z) ? b.z0 - r : b.z1 + r;
        } else { const d = Math.sqrt(d2), p = (r - d) / d; x += dx * p; z += dz * p; }
      }
    }
    const B = this.L.bounds; if (B) { x = Math.max(B[0] + r, Math.min(B[2] - r, x)); z = Math.max(B[1] + r, Math.min(B[3] - r, z)); }
    return { x, z };
  }
  groundAt(x, z, r, footY) {
    let g = 0;
    for (const b of this.query(x - r, z - r, x + r, z + r)) {
      if (!b.solid || b.y1 > footY + 0.36) continue;
      if (x + r * 0.7 < b.x0 || x - r * 0.7 > b.x1 || z + r * 0.7 < b.z0 || z - r * 0.7 > b.z1) continue;
      if (b.y1 > g) g = b.y1;
    }
    return g;
  }
  ceilingAt(x, z, r, y) { // lowest box bottom above head start
    let c = Infinity;
    for (const b of this.query(x - r, z - r, x + r, z + r)) {
      if (!b.solid || b.y0 < y + 0.1) continue;
      if (x + r * 0.7 < b.x0 || x - r * 0.7 > b.x1 || z + r * 0.7 < b.z0 || z - r * 0.7 > b.z1) continue;
      c = Math.min(c, b.y0);
    }
    return c;
  }

  // Segment vs boxes (slab test). True if nothing that blocks sight is in between.
  losClear(ax, ay, az, bx, by, bz, ignore) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    for (const b of this.query(ax, az, bx, bz)) {
      if (!(b.solid || b.sight) || !b.los || b === ignore) continue;
      let t0 = 0.0, t1 = 1.0, ok = true;
      for (const [o, d, mn, mx] of [[ax, dx, b.x0, b.x1], [ay, dy, b.y0, b.y1], [az, dz, b.z0, b.z1]]) {
        if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { ok = false; break; } }
        else { let ta = (mn - o) / d, tb = (mx - o) / d; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; } }
      }
      if (ok && t1 > 0.02 && t0 < 0.98) return false;
    }
    return true;
  }
  // Distance along ray until first hit (for camera collision), capped at maxD
  rayDist(ax, ay, az, dx, dy, dz, maxD) {
    let best = maxD;
    const bx = ax + dx * maxD, bz = az + dz * maxD;
    for (const b of this.query(ax, az, bx, bz)) {
      if (!(b.solid || b.sight) || b.kind === 'prop' || b.kind === 'glass') continue;
      let t0 = 0, t1 = maxD, ok = true;
      for (const [o, d, mn, mx] of [[ax, dx, b.x0, b.x1], [ay, dy, b.y0, b.y1], [az, dz, b.z0, b.z1]]) {
        if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { ok = false; break; } }
        else { let ta = (mn - o) / d, tb = (mx - o) / d; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; } }
      }
      if (ok && t0 < best) best = t0;
    }
    return best;
  }
  isDark(x, z) { return this.darkRects.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]); }
  inGuardZone(x, z) { const g = this.L.guardZone; return !g || (x >= g[0] && x <= g[2] && z >= g[1] && z <= g[3]); }
  // Only the circle around the van is safe from being spotted (guards, civilians, patrol cars).
  isSafe(x, z) { const b = this.vanBack, v = this.L.van; if (!b) return false; return Math.hypot(x - b.x, z - b.z) < SAFE_R || Math.hypot(x - v.x, z - v.z) < 3.2; }

  // ---------- building ----------
  build() {
    const L = this.L, R = this.root;
    // sky / ground
    const B = L.bounds || [-30, -30, 30, 30];
    const gw = B[2] - B[0] + 80, gd = B[3] - B[1] + 80;
    const gmat = mat(L.ground === 'asphalt' ? '#2a2c30' : L.ground === 'concrete' ? '#6d6f72' : L.ground === 'sand' ? '#b9a27a' : '#2f4a26', 0.95);
    const gt = texture(L.ground || 'grass', gw / 4, gd / 4); if (gt) { gmat.map = gt; gmat.color.set('#ffffff'); if (L.ambient === 'night') gmat.color.set('#9aa'); }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), gmat);
    ground.rotation.x = -Math.PI / 2; ground.position.set((B[0] + B[2]) / 2, 0, (B[1] + B[3]) / 2); ground.receiveShadow = true; R.add(ground);
    // street under the van
    if (L.van) {
      const r = L.van.rot || 0, sx = Math.cos(r), sz = -Math.sin(r); // street-side normal
      const road = new THREE.Group(); road.position.set(L.van.x, 0, L.van.z); road.rotation.y = r; R.add(road);
      const sg = new THREE.PlaneGeometry(9, 220); sg.rotateX(-Math.PI / 2);
      const st = new THREE.Mesh(sg, mat('#26272b', 0.9)); st.position.set(-2.2, 0.026, 0); st.receiveShadow = true; road.add(st);
      const lg = new THREE.PlaneGeometry(0.15, 220); lg.rotateX(-Math.PI / 2);
      const line = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: '#c9b25a' })); line.position.set(-2.2, 0.032, 0); road.add(line);
      // street lamps along the kerb
      for (let k = -2; k <= 2; k++) {
        const lamp = new THREE.Group(); lamp.position.set(2.8, 0, k * 14 + 7); road.add(lamp);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5, 8), mat('#333', 0.5, 0.6)); pole.position.y = 2.5; lamp.add(pole);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.6), new THREE.MeshBasicMaterial({ color: '#ffe2a8' })); head.position.set(-0.3, 5, 0); lamp.add(head);
        if (Math.abs(k) <= 1) { const pl = new THREE.PointLight('#ffd590', 30, 16, 1.5); pl.position.set(-0.4, 4.8, 0); lamp.add(pl); }
      }
    }
    // floors
    const FC = { wood: '#7a5232', tile: '#bfc3c4', carpet: '#6b2f3c', marble: '#e6e1d8', concrete: '#7b7d80' };
    for (const f of L.floors || []) {
      const [x0, z0, x1, z1] = f.rect, w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
      const m = mat(FC[f.mat] || '#888', f.mat === 'marble' || f.mat === 'tile' ? 0.35 : 0.85);
      const t = texture(f.mat, w / 2, d / 2); if (t) { m.map = t; m.color.set(f.dark ? '#666' : '#fff'); } else if (f.dark) m.color.multiplyScalar(0.6);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
      p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); p.receiveShadow = true; R.add(p);
    }
    this.buildWalls();
    // props
    for (const p of L.props || []) this.addProp(p);
    for (const h of L.hides || []) this.addHide(h);
    for (const c of L.containers || []) this.addContainer(c);
    for (const l of L.loot || []) this.addLoot(l);
    for (const c of L.cards || []) this.addCard(c);
    for (const n of L.notes || []) this.addNote(n);
    for (const c of L.cameras || []) this.addCamera(c);
    for (const l of L.lasers || []) this.addLaser(l);
    for (const p of L.panels || []) this.addPanel(p);
    this.addVan();
    this.addLights();
  }

  buildWalls() {
    const L = this.L, H = this.H;
    const pieces = []; // [x0,y0,z0,x1,y1,z1]
    const ops = [...(L.doors || []).map(d => ({ ...d, kind: 'door' })), ...(L.windows || []).map(w => ({ ...w, kind: 'window' }))];
    for (const w of L.walls || []) {
      let [x1, z1, x2, z2, h] = w; h = h || H;
      const alongX = Math.abs(z1 - z2) < 1e-6;
      const c = alongX ? z1 : x1;
      let a = alongX ? Math.min(x1, x2) : Math.min(z1, z2), b = alongX ? Math.max(x1, x2) : Math.max(z1, z2);
      a -= WT / 2; b += WT / 2;
      const mine = ops.filter(o => {
        const oAlongX = (o.axis || 'x') === 'x';
        if (oAlongX !== alongX) return false;
        const oc = alongX ? o.z : o.x, op = alongX ? o.x : o.z;
        return Math.abs(oc - c) < 0.35 && op > a && op < b;
      }).map(o => { const op = alongX ? o.x : o.z, ww = o.w || (o.kind === 'door' ? 1.2 : 1.6); return { o, s: op - ww / 2, e: op + ww / 2 }; }).sort((p, q) => p.s - q.s);
      let cur = a;
      const seg = (s, e, y0, y1) => { if (e - s < 0.01 || y1 - y0 < 0.01) return; pieces.push(alongX ? [s, y0, c - WT / 2, e, y1, c + WT / 2] : [c - WT / 2, y0, s, c + WT / 2, y1, e]); };
      for (const m of mine) {
        seg(cur, m.s, 0, h);
        if (m.o.kind === 'door') { seg(m.s, m.e, 2.25, h); m.o._wall = { alongX, c, s: m.s, e: m.e }; }
        else { seg(m.s, m.e, 0, 0.95); seg(m.s, m.e, 2.2, h); this.addWindowGlass(alongX, c, m.s, m.e); }
        cur = Math.max(cur, m.e);
      }
      seg(cur, b, 0, h);
    }
    // instanced render
    const wallMat = mat(this.L.wallColor || (this.L.ambient === 'day' ? '#d9d2c3' : '#cfc6b4'), 0.92);
    const wt = texture('wall', 1, 1); if (wt) wallMat.map = wt;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const im = new THREE.InstancedMesh(geo, wallMat, pieces.length);
    const trimMat = mat('#3b3530', 0.7);
    const trim = new THREE.InstancedMesh(geo, trimMat, pieces.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    pieces.forEach((pc, i) => {
      const [x0, y0, z0, x1, y1, z1] = pc;
      p.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); s.set(x1 - x0, y1 - y0, z1 - z0);
      im.setMatrixAt(i, m4.compose(p, q, s));
      // baseboard / cap trim
      const isBottom = y0 < 0.01;
      p.set((x0 + x1) / 2, isBottom ? 0.06 : y1 - 0.03, (z0 + z1) / 2); s.set(x1 - x0 + 0.02, isBottom ? 0.12 : 0.06, z1 - z0 + 0.02);
      trim.setMatrixAt(i, m4.compose(p, q, s));
      this.addBox(x0, y0, z0, x1, y1, z1, 'wall');
    });
    im.castShadow = true; im.receiveShadow = true; trim.receiveShadow = true;
    this.root.add(im, trim);
    // doors
    for (const d of L.doors || []) this.addDoor(d);
  }

  addWindowGlass(alongX, c, s, e) {
    const b = alongX ? [s, 0.95, c - 0.03, e, 2.2, c + 0.03] : [c - 0.03, 0.95, s, c + 0.03, 2.2, e];
    this.addBox(...b, 'glass');
    const g = new THREE.Mesh(new THREE.BoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2]),
      new THREE.MeshPhysicalMaterial({ color: '#9fc8e8', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1 }));
    g.position.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); this.root.add(g);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(alongX ? e - s : 0.26, 0.06, alongX ? 0.26 : e - s), mat('#eee', 0.6));
    frame.position.set(alongX ? (s + e) / 2 : c, 0.95, alongX ? c : (s + e) / 2); this.root.add(frame);
  }

  addDoor(d) {
    const w = d._wall; const ww = d.w || 1.2;
    const alongX = (d.axis || 'x') === 'x';
    const hinge = new THREE.Group();
    const hx = alongX ? d.x - ww / 2 : d.x, hz = alongX ? d.z : d.z - ww / 2;
    hinge.position.set(hx, 0, hz);
    const col = d.lock && d.lock.startsWith('card') ? '#4a5a6a' : d.lock === 'keypad' || d.lock === 'hack' ? '#5a5f68' : '#6b4a30';
    const slab = new THREE.Mesh(new THREE.BoxGeometry(alongX ? ww : 0.08, 2.2, alongX ? 0.08 : ww), mat(col, 0.6));
    slab.position.set(alongX ? ww / 2 : 0, 1.1, alongX ? 0 : ww / 2); slab.castShadow = true;
    hinge.add(slab);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat('#d4af37', 0.3, 0.9));
    knob.position.set(alongX ? ww - 0.12 : 0.07, 1.0, alongX ? 0.07 : ww - 0.12); hinge.add(knob);
    // lock indicator light
    let lamp = null;
    if (d.lock) {
      const lc = d.lock.startsWith('card:') ? d.lock.slice(5) : d.lock === 'pick' ? '#ffb84d' : '#ff4d5e';
      lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.12), new THREE.MeshStandardMaterial({ color: lc, emissive: lc, emissiveIntensity: 1.2 }));
      lamp.position.set(alongX ? d.x + ww / 2 + 0.2 : d.x + 0.12, 1.25, alongX ? d.z + 0.12 : d.z + ww / 2 + 0.2);
      this.root.add(lamp);
    }
    this.root.add(hinge);
    const box = alongX ? this.addBox(d.x - ww / 2, 0, d.z - 0.06, d.x + ww / 2, 2.25, d.z + 0.06, 'door', { id: d.id })
      : this.addBox(d.x - 0.06, 0, d.z - ww / 2, d.x + 0.06, 2.25, d.z + ww / 2, 'door', { id: d.id });
    // where the leaf stands when open: blocks sight only (guards, cameras, vision cones), not movement
    const leaf = alongX ? this.addBox(hx - 0.06, 0, hz, hx + 0.14, 2.2, hz + ww, 'door', { id: d.id, solid: false, leaf: true })
      : this.addBox(hx, 0, hz - 0.06, hx + ww, 2.2, hz + 0.14, 'door', { id: d.id, solid: false, leaf: true });
    this.doors.set(d.id, { def: d, hinge, box, leaf, lamp, open: 0, target: 0, alongX });
  }
  setDoor(id, open, unlocked) {
    const D = this.doors.get(id); if (!D) return;
    D.target = open ? 1 : 0; D.box.solid = !open; D.leaf.sight = !!open;
    if (D.lamp && unlocked) { D.lamp.material.color.set('#4dff9a'); D.lamp.material.emissive.set('#4dff9a'); }
  }

  addProp(p) {
    const w = p.w || 1, d = p.d || 1, h = p.h || 1, y = p.y || 0, rot = p.rot || 0;
    const swap = Math.abs(Math.sin(rot)) > 0.7; // collider in world axes
    const cw = swap ? d : w, cd = swap ? w : d;
    if (!['bush'].includes(p.t) || h > 0.3) this.addBox(p.x - cw / 2, y, p.z - cd / 2, p.x + cw / 2, y + h, p.z + cd / 2, 'prop', { t: p.t });
    let obj = fittedModel(MODELS.props && MODELS.props[p.t], w, h, d) || makeProp(p.t, w, h, d);
    obj.position.set(p.x, y, p.z); obj.rotation.y = rot;
    obj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    this.root.add(obj);
  }
  addHide(h) {
    const dims = h.t === 'bush' ? [1.4, 1.3, 1.4] : h.t === 'dumpster' ? [1.8, 1.3, 1.1] : h.t === 'locker' ? [0.6, 1.95, 0.55] : [1.1, 2.1, 0.65];
    const [w, hh, d] = dims, rot = h.rot || 0;
    const swap = Math.abs(Math.sin(rot)) > 0.7, cw = swap ? d : w, cd = swap ? w : d;
    if (h.t !== 'bush') this.addBox(h.x - cw / 2, 0, h.z - cd / 2, h.x + cw / 2, hh, h.z + cd / 2, 'prop');
    else this.addBox(h.x - cw / 2 + 0.2, 0, h.z - cd / 2 + 0.2, h.x + cw / 2 - 0.2, hh, h.z + cd / 2 - 0.2, 'prop', { solid: false });
    const obj = fittedModel(MODELS.props && MODELS.props[h.t === 'closet' ? 'closet' : h.t], w, hh, d) || makeProp(h.t === 'closet' ? 'closet' : h.t, w, hh, d);
    obj.position.set(h.x, 0, h.z); obj.rotation.y = rot; obj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    this.root.add(obj);
    // interaction point in front of it
    const fx = h.x + Math.sin(rot) * (d / 2 + 0.45), fz = h.z + Math.cos(rot) * (d / 2 + 0.45);
    this.hides.push({ ...h, ix: h.t === 'bush' ? h.x : fx, iz: h.t === 'bush' ? h.z : fz, idx: this.hides.length });
  }
  addContainer(c) {
    const rot = c.rot || 0;
    const dims = c.t === 'vault' ? [2.4, 2.6, 0.5] : c.t === 'case' ? [1.1, 1.15, 0.6] : [0.8, 1.0, 0.7];
    const [w, h, d] = dims, swap = Math.abs(Math.sin(rot)) > 0.7, cw = swap ? d : w, cd = swap ? w : d;
    const box = this.addBox(c.x - cw / 2, 0, c.z - cd / 2, c.x + cw / 2, h, c.z + cd / 2, 'prop', { los: c.t !== 'case' });
    const key = c.t === 'case' ? 'display' : c.t === 'vault' ? 'vaultdoor' : 'safe';
    const obj = fittedModel(MODELS.props && MODELS.props[key], w, h, d) || makeProp(key, w, h, d);
    obj.position.set(c.x, 0, c.z); obj.rotation.y = rot; this.root.add(obj);
    obj.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
    this.containers.set(c.id, { def: c, obj, box, open: false, ix: c.x + Math.sin(rot) * (d / 2 + 0.5), iz: c.z + Math.cos(rot) * (d / 2 + 0.5) });
  }
  openContainer(id) {
    const C = this.containers.get(id); if (!C || C.open) return; C.open = true;
    if (C.def.t === 'vault') { C.box.solid = false; C.obj.rotation.y += 1.6; C.obj.position.x += 1.0; }
    else C.obj.traverse(m => { if (m.isMesh && m.material && m.material.transparent) m.visible = false; });
    for (const [, lo] of this.lootObj) if (lo.def.inside === id) lo.locked = false;
  }
  addLoot(l) {
    const C = l.inside && this.containers.get(l.inside);
    let x = l.x, z = l.z, y = l.y ?? (l.high ? 2.6 : 0.9);
    if (C && (l.x === undefined)) { x = C.def.x; z = C.def.z; y = C.def.t === 'case' ? 0.95 : 0.4; }
    const obj = fittedModel(MODELS.loot && MODELS.loot[l.t], 0.45, 0.35, 0.45) || makeLoot(l.t);
    obj.position.set(x, y, z); this.root.add(obj);
    // sparkle
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTex(), color: '#ffe9a8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.set(0.7, 0.7, 0.7); sp.position.set(0, 0.25, 0); obj.add(sp);
    this.lootObj.set(l.id, { def: l, obj, sp, home: new THREE.Vector3(x, y, z), locked: !!l.inside, x, y, z });
  }
  addCard(c) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.2), new THREE.MeshStandardMaterial({ color: c.color, emissive: c.color, emissiveIntensity: 0.6 }));
    g.add(m); g.position.set(c.x, c.y ?? 0.95, c.z); this.root.add(g);
    this.cards.push({ ...c, obj: g, idx: this.cards.length, y: c.y ?? 0.95 });
  }
  addNote(n) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#665a10', side: THREE.DoubleSide }));
    m.position.set(n.x, n.y ?? 0.8, n.z); m.rotation.x = -Math.PI / 2 + 0.2; m.rotation.z = Math.random();
    this.root.add(m); this.notes.push({ ...n, obj: m, idx: this.notes.length, y: n.y ?? 0.8 });
  }
  addCamera(c) {
    const g = new THREE.Group(); g.position.set(c.x, c.y ?? 2.8, c.z);
    const head = new THREE.Group(); g.add(head);
    const body = fittedModel(MODELS.props && MODELS.props.camera, 0.25, 0.2, 0.45) || (() => {
      const b = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.42), mat('#dfe3e8', 0.4)); box.position.z = 0.1; b.add(box);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), mat('#111', 0.2)); lens.rotation.x = Math.PI / 2; lens.position.z = 0.33; b.add(lens);
      return b;
    })();
    head.add(body);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03), new THREE.MeshBasicMaterial({ color: '#ff2020' })); led.position.set(0.07, 0.08, 0.25); head.add(led);
    const range = c.range || 10, fov = c.fov || 0.7;
    const coneGeo = new THREE.ConeGeometry(Math.tan(fov / 2) * range, range, 24, 1, true);
    coneGeo.translate(0, -range / 2, 0); coneGeo.rotateX(-Math.PI / 2);
    const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: '#ffd24d', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    head.add(cone);
    this.root.add(g);
    // pitch: aim at a point on the floor ~range*0.6 away
    const pitch = Math.atan2((c.y ?? 2.8) - 0.6, range * 0.65);
    this.cams.push({ def: c, g, head, cone, led, pitch, yaw: c.yaw || 0 });
  }
  addLaser(l) {
    const a = new THREE.Vector3(...l.a), b = new THREE.Vector3(...l.b), len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 6), new THREE.MeshBasicMaterial({ color: '#ff1a1a' }));
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 8), new THREE.MeshBasicMaterial({ color: '#ff0000', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    const g = new THREE.Group(); g.add(m, glow); this.root.add(g);
    for (const p of [a, b]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), mat('#333', 0.4, 0.6)); e.position.copy(p); this.root.add(e); l._emit = l._emit || []; l._emit.push(e); }
    this.lasers.push({ def: l, g, a, b, len, cur: { a: a.clone(), b: b.clone() } });
  }
  addPanel(p) {
    const rot = p.rot || 0;
    const g = new THREE.Group(); g.position.set(p.x, 1.3, p.z); g.rotation.y = rot;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.15), mat('#3d4450', 0.5, 0.4)); g.add(box);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), new THREE.MeshBasicMaterial({ color: p.game === 'loop' ? '#3af' : '#3f6' }));
    scr.position.set(0, 0.15, 0.08); g.add(scr);
    this.root.add(g);
    this.panels.set(p.id, { def: p, g, scr, ix: p.x + Math.sin(rot) * 0.6, iz: p.z + Math.cos(rot) * 0.6 });
  }
  addVan() {
    const v = this.L.van; if (!v) return;
    const g = new THREE.Group(); g.position.set(v.x, 0, v.z); g.rotation.y = v.rot || 0;
    const model = fittedModel(MODELS.van, 2.2, 2.3, 5.2);
    if (model) g.add(model); else g.add(makeProp('van', 2.2, 2.3, 5.2));
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    // rear marker
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.4, 32), new THREE.MeshBasicMaterial({ color: '#4dff9a', transparent: true, opacity: 0.5 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.03, -3.6); g.add(ring);
    const safe = new THREE.Mesh(new THREE.RingGeometry(SAFE_R - 0.08, SAFE_R, 64), new THREE.MeshBasicMaterial({ color: '#4dff9a', transparent: true, opacity: 0.35, depthWrite: false }));
    safe.rotation.x = -Math.PI / 2; safe.position.set(0, 0.035, -3.6); g.add(safe);
    this.root.add(g); this.van = g; this.vanRing = ring;
    const r = v.rot || 0, s = Math.abs(Math.sin(r)) > 0.7;
    const w = s ? 5.2 : 2.2, d = s ? 2.2 : 5.2;
    this.vanBox = this.addBox(v.x - w / 2, 0, v.z - d / 2, v.x + w / 2, 2.3, v.z + d / 2, 'prop');
    this.vanBack = { x: v.x - Math.sin(r) * 3.6, z: v.z - Math.cos(r) * 3.6 };
  }
  addLights() {
    const L = this.L, amb = L.ambient || 'night';
    const sky = amb === 'day' ? '#9cc8ff' : amb === 'dusk' ? '#3b2a4a' : '#0a1024';
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, 30, amb === 'day' ? 140 : 90);
    const hemi = new THREE.HemisphereLight(amb === 'day' ? '#dfefff' : amb === 'dusk' ? '#ffb38a' : '#6b7fb8', amb === 'day' ? '#6b5a40' : '#141820', amb === 'day' ? 1.6 : amb === 'dusk' ? 1.4 : 1.7);
    this.root.add(hemi);
    const sun = new THREE.DirectionalLight(amb === 'day' ? '#fff4e0' : amb === 'dusk' ? '#ff9c5a' : '#9db4ff', amb === 'day' ? 2.4 : amb === 'dusk' ? 1.8 : 1.5);
    const B = L.bounds || [-30, -30, 30, 30], cx = (B[0] + B[2]) / 2, cz = (B[1] + B[3]) / 2, ext = Math.max(B[2] - B[0], B[3] - B[1]) / 2 + 5;
    sun.position.set(cx + 20, 40, cz + 12); sun.target.position.set(cx, 0, cz);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 120 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
    this.root.add(sun, sun.target);
    this.hemi = hemi; this.sun = sun; this.baseHemi = hemi.intensity;
    const lights = (L.lights || []).slice(0, 14);
    for (const l of lights) {
      const pl = new THREE.PointLight(l.color || '#ffd9a0', (l.intensity ?? 1) * 9, l.dist || 9, 1.6);
      pl.position.set(l.x, l.y ?? 2.7, l.z); this.root.add(pl); this.lights.push(pl);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: l.color || '#ffe6b8' }));
      bulb.position.copy(pl.position); this.root.add(bulb);
    }
  }
  setFlicker(off) {
    for (const l of this.lights) l.visible = !off;
    this.hemi.intensity = off ? this.baseHemi * 0.5 : this.baseHemi;
  }

  // ---------- guard navigation (host only) ----------
  buildNav() {
    const B = this.L.bounds || [-30, -30, 30, 30], s = 0.5;
    const nx = Math.ceil((B[2] - B[0]) / s), nz = Math.ceil((B[3] - B[1]) / s);
    const grid = new Uint8Array(nx * nz);
    const inf = 0.22; // a cell is blocked when its CENTRE is inside the padded box (keeps 1.2 m doorways open)
    for (const b of this.boxes) {
      if (b.kind === 'door') continue;
      if (b.y0 > 1.6 || b.y1 < 0.3) continue;
      if (!b.solid && b.kind !== 'prop') continue;
      const i0 = Math.max(0, Math.ceil((b.x0 - inf - B[0]) / s - 0.5)), i1 = Math.min(nx - 1, Math.floor((b.x1 + inf - B[0]) / s - 0.5));
      const j0 = Math.max(0, Math.ceil((b.z0 - inf - B[1]) / s - 0.5)), j1 = Math.min(nz - 1, Math.floor((b.z1 + inf - B[1]) / s - 0.5));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) grid[j * nx + i] = 1;
    }
    this.nav = { B, s, nx, nz, grid };
  }
  navFree(i, j) { const n = this.nav; return i >= 0 && j >= 0 && i < n.nx && j < n.nz && !n.grid[j * n.nx + i]; }
  toCell(x, z) { const n = this.nav; return [Math.floor((x - n.B[0]) / n.s), Math.floor((z - n.B[1]) / n.s)]; }
  cellPos(i, j) { const n = this.nav; return [n.B[0] + (i + 0.5) * n.s, n.B[1] + (j + 0.5) * n.s]; }
  nearestFree(i, j) {
    if (this.navFree(i, j)) return [i, j];
    for (let r = 1; r < 8; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++)
      if (Math.max(Math.abs(di), Math.abs(dj)) === r && this.navFree(i + di, j + dj)) return [i + di, j + dj];
    return null;
  }
  walkLine(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.25);
    for (let k = 1; k <= n; k++) { const t = k / n; const [i, j] = this.toCell(ax + (bx - ax) * t, az + (bz - az) * t); if (!this.navFree(i, j)) return false; }
    return true;
  }
  findPath(ax, az, bx, bz) {
    if (!this.nav) this.buildNav();
    const n = this.nav;
    const s0 = this.nearestFree(...this.toCell(ax, az)), g0 = this.nearestFree(...this.toCell(bx, bz));
    if (!s0 || !g0) return null;
    const start = s0[1] * n.nx + s0[0], goal = g0[1] * n.nx + g0[0];
    const N = n.nx * n.nz, gS = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = []; const push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const gx = g0[0], gz = g0[1], H = (k) => { const i = k % n.nx, j = (k / n.nx) | 0; const dx = Math.abs(i - gx), dz = Math.abs(j - gz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    gS[start] = 0; push(start, H(start));
    let found = false, iter = 0;
    while (heap.length && iter++ < 40000) {
      const [, k] = pop(); if (closed[k]) continue; closed[k] = 1;
      if (k === goal) { found = true; break; }
      const i = k % n.nx, j = (k / n.nx) | 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj; if (!this.navFree(ni, nj)) continue;
        if (di && dj && (!this.navFree(i + di, j) || !this.navFree(i, j + dj))) continue;
        const nk = nj * n.nx + ni, c = gS[k] + (di && dj ? 1.414 : 1);
        if (c < gS[nk]) { gS[nk] = c; came[nk] = k; push(nk, c + H(nk)); }
      }
    }
    if (!found) return null;
    const cells = []; for (let k = goal; k !== -1; k = came[k]) cells.push(k); cells.reverse();
    const pts = cells.map(k => this.cellPos(k % n.nx, (k / n.nx) | 0));
    // string pulling
    const out = [[ax, az]]; let cur = [ax, az], idx = 0;
    while (idx < pts.length - 1) {
      let far = idx + 1;
      for (let k = pts.length - 1; k > idx + 1; k--) if (this.walkLine(cur[0], cur[1], pts[k][0], pts[k][1])) { far = k; break; }
      out.push(pts[far]); cur = pts[far]; idx = far;
    }
    if (this.walkLine(cur[0], cur[1], bx, bz)) out.push([bx, bz]);
    return out.slice(1);
  }
}

let _spark = null;
function sparkleTex() {
  if (_spark) return _spark;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.2, '#fff8'); gr.addColorStop(1, '#fff0');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#fff'; g.fillRect(30, 4, 4, 56); g.fillRect(4, 30, 56, 4);
  return _spark = new THREE.CanvasTexture(c);
}
