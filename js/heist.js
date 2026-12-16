// One heist run: shared state S (host-authoritative), host simulation, local player, rendering, HUD.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { World } from './world.js';
import { GuardSim, GST, angDiff } from './guards.js';
import { createCharacter } from './characters.js';
import { Input } from './input.js';
import { sfx, setListener, music, getVolume, setVolume } from './audio.js';
import { T, SKINS, LOOT_ICON } from './data.js';
import { MINIGAMES } from './minigames/index.js';

const $ = (id) => document.getElementById(id);
const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const money = (v) => '$' + Math.round(v).toLocaleString('en-US');
const r2 = (v) => Math.round(v * 100) / 100;
const r1 = (v) => Math.round(v * 10) / 10;

export class Heist {
  constructor(app, o) {
    this.app = app; this.net = app.net; this.L = o.level; this.roster = o.roster; this.myId = o.myId;
    this.isHost = o.isHost; this.tools = new Set(o.tools || []); this.onEnd = o.onEnd;
    this.scene = new THREE.Scene();
    this.W = new World(this.L, this.scene);
    this.cap = this.tools.has('bigduffel') ? 3 : this.tools.has('duffel') ? 2 : 1;
    const dyn = { loot: {}, doors: {}, cont: {}, cards: [], notes: [], off: {}, pan: {}, secured: 0, jam: 0 };
    for (const l of this.L.loot || []) dyn.loot[l.id] = { s: 'w' };
    for (const d of this.L.doors || []) dyn.doors[d.id] = { o: d.lock ? 0 : 0, u: d.lock ? 0 : 1 };
    this.S = { t: 0, det: 0, quiet: 0, alarm: false, alarmAt: 0, over: null, pos: {}, px: {}, dyn, gd: [], camSpot: [], civSee: [] };
    this.total = (this.L.loot || []).reduce((a, l) => a + l.value, 0);
    // spawn
    const v = this.L.van || { x: 0, z: 0, rot: 0 };
    const ids = Object.keys(this.roster);
    ids.forEach((id, i) => {
      const bx = this.W.vanBack.x, bz = this.W.vanBack.z, a = (v.rot || 0) + Math.PI + (i - (ids.length - 1) / 2) * 0.5;
      this.S.pos[id] = [bx + Math.sin(a) * 1.6, 0, bz + Math.cos(a) * 1.6, (v.rot || 0) + Math.PI, 0, 0];
      this.S.px[id] = { carry: [], cuffed: false, inVan: false, hide: -1, ride: null, imm: 0 };
    });
    const me = this.S.pos[this.myId];
    this.P = { x: me[0], y: 0, z: me[2], vy: 0, vx: 0, vz: 0, yaw: me[3], speed: 0, crouch: false, air: false, kbx: 0, kbz: 0, step: 0, run: false };
    this.cam = { yaw: me[3] + Math.PI, pitch: 0.35, dist: 4.2 };
    // host sim
    if (this.isHost) {
      this.W.buildNav(); this.blockOutsideZone();
      this.G = new GuardSim(this.W, this);
      for (const g of this.L.guards || []) this.G.add(g);
      this.lastKnown = {};
      this.evState = (this.L.events || []).map(() => ({ done: false, pass: -1, seeT: 0 }));
      this.phoneAt = (this.L.events || []).map(e => e.t === 'phone' ? (e.at ?? (60 + Math.random() * 60)) : 0);
    }
    // visuals
    this.avatars = new Map(); this.gav = []; this.civAv = []; this.carObjs = [];
    this.labels = new Map();
    this.timers = { send: 0, snap: 0, whistle: 0, slap: 0, hud: 0, cone: 0, mm: 0 };
    Input.modal = false; this.hold = null; this.mg = null; this.balance = 0; this.balV = 0; this.lastDirtyV = -1; this.dirty = true;
    this.noteSeen = new Set(); this.toastQ = [];
    this.setupVisuals();
    this.buildMinimap();
  }

  // ---------- helpers ----------
  activePlayers() {
    const out = [];
    for (const id in this.S.pos) {
      const px = this.S.px[id]; if (!px || px.cuffed || px.inVan || px.hide >= 0) continue;
      const p = this.S.pos[id];
      out.push({ id, x: p[0], y: p[1], z: p[2], crouch: !!(p[5] & 1), run: !!(p[5] & 4), ride: px.ride });
    }
    return out;
  }
  blockOutsideZone() {
    const n = this.W.nav, Z = this.L.guardZone; if (!Z) return;
    for (let j = 0; j < n.nz; j++) for (let i = 0; i < n.nx; i++) {
      const [x, z] = this.W.cellPos(i, j); if (x < Z[0] || x > Z[2] || z < Z[1] || z > Z[3]) n.grid[j * n.nx + i] = 1;
    }
  }
  get flickerOn() {
    const e = (this.L.events || []).find(e => e.t === 'flicker'); if (!e) return false;
    const per = e.period || 40; return this.S.t > per && (this.S.t % per) < 4;
  }
  fx(e) { if (this.isHost) { this.net.broadcast({ t: 'fx', e }); this.applyFx(e); } }
  toast(m, c = '', to) { this.fx({ k: 'toast', m, c, to }); }
  markDirty() { this.dirty = true; }
  intent(a, extra = {}) { this.net.send({ t: 'i', a, ...extra }); }

  // ---------- network ----------
  onNet(from, m) {
    if (m.t === 'p' && this.isHost) { if (this.S.pos[from]) this.S.pos[from] = m.s; return; }
    if (m.t === 'i' && this.isHost) { this.handleIntent(from, m); return; }
    if (m.t === 's' && !this.isHost) { this.applySnap(m); return; }
    if (m.t === 'd' && !this.isHost) {
      this.S.dyn = m.dyn; this.S.px = m.px;
      for (const id in this.S.pos) if (!(id in m.px)) delete this.S.pos[id]; // player left
      this.applyDyn(); return;
    }
    if (m.t === 'fx' && !this.isHost) { this.applyFx(m.e); return; }
    if (m.t === 'over' && !this.isHost) { this.beginOver(m.over); return; }
  }
  // Host -> clients, 10 Hz, delta-encoded: only guards/players/meters that changed since the last
  // snapshot (reliable ordered channel, so deltas are safe); a full keyframe every 3 s as a safety net.
  // Each client gets its copy without its own position (it is authoritative for that).
  sendSnap() {
    const S = this.S, L = this.lastSnap || (this.lastSnap = { gd: [], pos: {}, det: -1, al: null, cs: '', key: -99, tT: -99 });
    const key = S.t - L.key >= 3; if (key) L.key = S.t;
    const m = { t: 's' }; let any = false;
    const g = {};
    S.gd.forEach((q, i) => {
      const c = [r1(q[0]), r1(q[1]), r1(q[2]), q[3], r1(q[4]), q[5]], p = L.gd[i];
      if (key || !p || c.some((v, k) => v !== p[k])) { g[i] = c; L.gd[i] = c; any = true; }
    });
    if (any) m.g = g;
    const det = Math.round(S.det); if (key || det !== L.det) { m.d = det; L.det = det; any = true; }
    const al = S.alarm ? r2(S.alarmAt) : -1; if (key || al !== L.al) { m.al = al; L.al = al; any = true; }
    const cs = S.camSpot.join(','); if (key || cs !== L.cs) { m.cs = S.camSpot; L.cs = cs; any = true; }
    const pos = {}; let anyPos = false;
    for (const id in S.pos) { const p = S.pos[id], o = L.pos[id]; if (key || !o || p.some((v, k) => v !== o[k])) { pos[id] = p; L.pos[id] = p.slice(); anyPos = true; } }
    if (!any && !anyPos && S.t - L.tT < 1) return; // nothing new: skip (clock still syncs every 1 s)
    m.T = r1(S.t); L.tT = S.t;
    for (const id of this.net.conns.keys()) {
      let mm = m;
      if (anyPos) { const pp = {}; let n = 0; for (const k in pos) if (k !== id) { pp[k] = pos[k]; n++; } if (n) mm = { ...m, p: pp }; else if (!any) mm = { t: 's', T: m.T }; }
      this.net.sendTo(id, mm);
    }
  }
  applySnap(m) {
    const S = this.S;
    if (m.T !== undefined) { if (Math.abs(S.t - m.T) > 0.3) S.t = m.T; else S.t += (m.T - S.t) * 0.2; }
    if (m.d !== undefined) S.det = m.d;
    if (m.al !== undefined) { S.alarm = m.al >= 0; if (m.al >= 0) S.alarmAt = m.al; }
    if (m.cs) S.camSpot = m.cs;
    if (m.g) for (const i in m.g) S.gd[i] = m.g[i];
    if (m.p) for (const id in m.p) if (id !== this.myId) S.pos[id] = m.p[id];
  }
  playerLeft(id) {
    if (!this.isHost) return;
    const px = this.S.px[id];
    if (px) for (const lid of px.carry) { const p = this.S.pos[id]; this.S.dyn.loot[lid] = { s: 'w', x: p[0], y: 0.3, z: p[2] }; }
    for (const k in this.S.px) if (this.S.px[k].ride === id) this.S.px[k].ride = null;
    delete this.S.pos[id]; delete this.S.px[id]; this.markDirty();
    this.toast(((this.roster[id] || {}).name || 'Someone') + ' left the crew', 'bad');
  }

  // ---------- host: intents ----------
  handleIntent(from, m) {
    const S = this.S, px = S.px[from], pos = S.pos[from]; if (!px || !pos || S.over) return;
    const D = S.dyn, name = (this.roster[from] || {}).name || '?';
    const near = (x, z, r = 3.2) => Math.hypot(pos[0] - x, pos[2] - z) <= r;
    switch (m.a) {
      case 'grab': {
        const l = this.L.loot.find(q => q.id === m.id), st = D.loot[m.id]; if (!l || !st || st.s !== 'w' || px.cuffed || px.inVan) return;
        if (l.inside && !D.cont[l.inside]) return;
        const heavyHeld = px.carry.some(c => this.lootDef(c).heavy);
        if (heavyHeld || px.carry.length >= this.cap || (l.heavy && px.carry.length > 0)) { this.toast('Bag is full', 'bad', from); return; }
        D.loot[m.id] = { s: 'c', by: from }; px.carry.push(m.id); this.markDirty();
        this.fx({ k: 'sfx', n: 'grab', x: pos[0], z: pos[2] });
        break;
      }
      case 'drop': {
        const lid = px.carry.pop(); if (!lid) return;
        D.loot[lid] = { s: 'w', x: pos[0], y: pos[1] + 0.25, z: pos[2] }; this.markDirty();
        break;
      }
      case 'deposit': {
        if (!px.carry.length) return;
        let v = 0; for (const lid of px.carry) { D.loot[lid] = { s: 's' }; v += this.lootDef(lid).value; }
        px.carry = []; D.secured += v; this.markDirty();
        this.fx({ k: 'sfx', n: 'cash', x: pos[0], z: pos[2] }); this.toast(`${name} secured ${money(v)}`, 'good');
        break;
      }
      case 'van': {
        if (px.cuffed || px.ride) return;
        if (!px.inVan && px.carry.length) return;
        px.inVan = !px.inVan; this.markDirty(); this.fx({ k: 'sfx', n: 'van_door', x: pos[0], z: pos[2] });
        if (px.inVan) for (const k in S.px) if (S.px[k].ride === from) S.px[k].ride = null;
        break;
      }
      case 'drive': {
        const ids = Object.keys(S.px);
        if (!ids.every(id => S.px[id].inVan)) { this.toast('Wait for the whole crew!', 'bad', from); return; }
        const done = this.L.loot.every(l => D.loot[l.id].s === 's');
        this.endHeist(done ? 'complete' : 'escape');
        break;
      }
      case 'door': {
        const d = D.doors[m.id]; if (!d || !d.u) return;
        d.o = d.o ? 0 : 1; this.markDirty(); this.fx({ k: 'sfx', n: 'door_open', x: pos[0], z: pos[2] });
        break;
      }
      case 'unlock': {
        const d = D.doors[m.id], def = (this.L.doors || []).find(q => q.id === m.id); if (!d || !def) return;
        if (def.lock && def.lock.startsWith('card:') && !D.cards.some(i => this.L.cards[i].color === def.lock.slice(5))) return;
        d.u = 1; d.o = 1; this.markDirty(); this.fx({ k: 'sfx', n: 'unlock', x: pos[0], z: pos[2] });
        break;
      }
      case 'copen': {
        if (D.cont[m.id]) return; D.cont[m.id] = 1; this.markDirty();
        const c = this.W.containers.get(m.id);
        if (m.smash) { this.addDet(T.smashDet); this.fx({ k: 'sfx', n: 'glass_break', x: pos[0], z: pos[2], r: 40 }); this.G.hear(pos[0], pos[2], 14); }
        else this.fx({ k: 'sfx', n: 'lock_open', x: pos[0], z: pos[2] });
        break;
      }
      case 'panel': {
        const p = (this.L.panels || []).find(q => q.id === m.id); if (!p) return;
        const until = p.effect === 'loop' ? S.t + (this.tools.has('loopkit') ? 60 : 30) : 1e9;
        for (const id of p.controls || []) D.off[id] = Math.max(D.off[id] || 0, until);
        if (p.effect !== 'loop') D.pan[p.id] = 1;
        this.markDirty(); this.toast(p.effect === 'loop' ? `Feeds looped for ${Math.round(until - S.t)}s` : 'Security disabled', 'good');
        this.fx({ k: 'sfx', n: 'zap', x: pos[0], z: pos[2] });
        break;
      }
      case 'jam': {
        if (!this.tools.has('jammer') || D.jam) return; D.jam = 1;
        for (const c of this.L.cameras || []) D.off[c.id] = Math.max(D.off[c.id] || 0, S.t + 15);
        this.markDirty(); this.toast('Cameras jammed for 15s', 'good');
        break;
      }
      case 'card': {
        const c = this.L.cards[m.idx]; if (!c || D.cards.includes(m.idx)) return;
        D.cards.push(m.idx); this.markDirty(); this.toast(`${name} found the ${c.color} keycard`, 'good');
        this.fx({ k: 'sfx', n: 'grab', x: pos[0], z: pos[2] });
        break;
      }
      case 'note': { if (!D.notes.includes(m.idx)) { D.notes.push(m.idx); this.markDirty(); } break; }
      case 'hide': {
        if (m.idx < 0) { px.hide = -1; this.markDirty(); break; }
        if (Object.values(S.px).some(q => q.hide === m.idx) || px.carry.some(c => this.lootDef(c).heavy) || px.ride) return;
        px.hide = m.idx; this.markDirty(); this.fx({ k: 'sfx', n: 'door_open', x: pos[0], z: pos[2], vol: 0.4 });
        break;
      }
      case 'free': {
        const t = S.px[m.id]; if (!t || !t.cuffed || px.cuffed) return;
        t.cuffed = false; t.imm = S.t + 3; this.markDirty(); this.toast(`${name} freed ${(this.roster[m.id] || {}).name}`, 'good');
        this.fx({ k: 'sfx', n: 'unlock', x: pos[0], z: pos[2] });
        break;
      }
      case 'whistle': {
        if (!this.tools.has('whistle')) return;
        if (S.t < (px.wh || 0)) return; // per-player cooldown
        px.wh = S.t + T.whistleCd; this.markDirty();
        this.addDet(T.whistleDet); this.G.hear(pos[0], pos[2], T.hearWhistle);
        this.fx({ k: 'sfx', n: 'whistle', x: pos[0], z: pos[2], r: 30 });
        break;
      }
      case 'noise': {
        this.addDet(m.amt || 0); if (m.r) this.G.hear(pos[0], pos[2], m.r);
        break;
      }
      case 'trip': { if (!S.alarm && !(D.off[m.id] > S.t)) { this.fx({ k: 'sfx', n: 'laser_trip', x: pos[0], z: pos[2] }); this.triggerAlarm(`${name} tripped a laser!`); } break; }
      case 'slap': {
        const t = S.pos[m.id]; if (!t || !near(t[0], t[2], 2.2)) return;
        this.fx({ k: 'slap', a: from, b: m.id, dx: t[0] - pos[0], dz: t[2] - pos[2] });
        if (S.px[m.id] && S.px[m.id].ride) { S.px[m.id].ride = null; this.markDirty(); }
        break;
      }
      case 'mount': {
        const t = S.px[m.id], tp = S.pos[m.id]; if (!t || !tp || !near(tp[0], tp[2], 2)) return;
        if (px.ride || t.ride || t.cuffed || px.cuffed || t.inVan || t.hide >= 0 || px.carry.some(c => this.lootDef(c).heavy)) return;
        if (Object.values(S.px).some(q => q.ride === m.id || q.ride === from)) return;
        px.ride = m.id; this.markDirty(); this.fx({ k: 'sfx', n: 'jump', x: pos[0], z: pos[2] });
        break;
      }
      case 'dismount': {
        const riderId = m.id || from, r = S.px[riderId]; if (!r || !r.ride) return;
        r.ride = null; this.markDirty();
        if (m.fall) { this.addDet(4); this.fx({ k: 'sfx', n: 'land', x: pos[0], z: pos[2] }); this.toast(`${(this.roster[riderId] || {}).name} fell off!`, 'bad'); }
        break;
      }
    }
  }
  lootDef(id) { return this.L.loot.find(l => l.id === id); }
  addDet(a) { const S = this.S; if (a > 0) S.quiet = 0; S.det = Math.min(100, S.det + a); if (S.det >= 100 && !S.alarm) this.triggerAlarm('Too much noise — someone called the cops!'); }
  triggerAlarm(why, g) {
    const S = this.S; if (S.alarm) return;
    S.alarm = true; S.alarmAt = S.t; S.det = 100;
    this.G.alarmAll(); this.toast(why + ' Get to the van!', 'bad');
    this.fx({ k: 'alarm' });
  }
  cuff(id, g) {
    const S = this.S, px = S.px[id]; if (!px || px.cuffed || px.imm > S.t) return;
    px.cuffed = true;
    let lost = 0; for (const lid of px.carry) { S.dyn.loot[lid] = { s: 'x' }; lost += this.lootDef(lid).value; } px.carry = [];
    px.ride = null; for (const k in S.px) if (S.px[k].ride === id) S.px[k].ride = null;
    px.hide = -1; this.markDirty();
    this.fx({ k: 'sfx', n: 'cuff', x: g.x, z: g.z });
    this.toast(`${(this.roster[id] || {}).name} got cuffed!` + (lost ? ` ${money(lost)} of loot lost.` : ''), 'bad');
  }
  endHeist(r) {
    const S = this.S; if (S.over) return;
    const secured = S.dyn.secured;
    const cash = r === 'busted' ? 0 : Math.round(secured * (r === 'complete' ? 1.25 : 1));
    S.over = { r, cash, secured, total: this.total, level: this.L.id, items: this.L.loot.filter(l => S.dyn.loot[l.id].s === 's').length, of: this.L.loot.length, time: S.t };
    this.net.broadcast({ t: 'over', over: S.over });
    this.beginOver(S.over);
  }

  // ---------- host: simulation tick ----------
  hostTick(dt) {
    const S = this.S; if (S.over) return;
    S.t += dt;
    // running noise
    let noisy = false;
    for (const p of this.activePlayers()) {
      if (p.run && this.W.inGuardZone(p.x, p.z)) { noisy = true; this.addDet(T.runDet * dt * (this.tools.has('sneakers') ? 0.6 : 1)); if (Math.random() < dt * 2) this.G.hear(p.x, p.z, T.hearRun * (this.tools.has('sneakers') ? 0.6 : 1)); }
    }
    S.quiet = noisy ? 0 : S.quiet + dt;
    if (!S.alarm && S.quiet > T.detQuiet) S.det = Math.max(0, S.det - T.detDecay * dt);
    this.G.tick(dt);
    this.tickCams(dt); this.tickEvents(dt);
    // end conditions
    const ids = Object.keys(S.px);
    if (ids.length && ids.every(id => S.px[id].cuffed)) this.endHeist('busted');
    else if (S.alarm && S.t - S.alarmAt >= (this.L.police || T.police)) this.endHeist('busted');
    else if (S.t >= this.L.timeLimit) this.endHeist('timeout');
    // replicate
    S.gd = this.G.list.map(g => [r2(g.x), r2(g.z), r2(g.yaw), g.st, r2(g.sus), g.spd > 3 ? 2 : g.spd > 0 ? 1 : 0]);
    this.timers.snap += dt;
    if (this.timers.snap >= 1 / T.netHz) {
      this.timers.snap = 0;
      if (this.net.online && this.net.conns.size) this.sendSnap();
    }
    if (this.dirty) { this.dirty = false; if (this.net.online) this.net.broadcast({ t: 'd', dyn: S.dyn, px: S.px }); this.applyDyn(); }
  }
  camYaw(c) { const d = c.def; return (d.yaw || 0) + Math.sin(this.S.t * Math.PI * 2 / (d.period || 8)) * (d.sweep ?? 1.4) / 2; }
  tickCams(dt) {
    const S = this.S; this.camT = this.camT || {}; const spot = [];
    const players = this.activePlayers();
    for (const c of this.W.cams) {
      const d = c.def; if (S.dyn.off[d.id] > S.t) { this.camT[d.id] = 0; continue; }
      const yaw = this.camYaw(c), cy = d.y ?? 2.8, range = d.range || 10, fov = d.fov || 0.7;
      const fwd = new THREE.Vector3(Math.sin(yaw) * Math.cos(c.pitch), -Math.sin(c.pitch), Math.cos(yaw) * Math.cos(c.pitch));
      let seen = false;
      for (const p of players) {
        for (const hy of [p.crouch ? 0.8 : 1.4, 0.4]) {
          const v = new THREE.Vector3(p.x - d.x, p.y + hy - cy, p.z - d.z), L = v.length();
          if (L > range + 1) continue;
          if (v.normalize().dot(fwd) < Math.cos(fov / 2 + 0.05)) continue;
          if (!this.W.losClear(d.x, cy - 0.15, d.z, p.x, p.y + hy, p.z)) continue;
          seen = true; break;
        }
        if (seen) { this.lastKnown[p.id] = { x: p.x, z: p.z, t: S.t }; break; }
      }
      this.camT[d.id] = seen ? (this.camT[d.id] || 0) + dt : Math.max(0, (this.camT[d.id] || 0) - dt);
      if (seen) spot.push(d.id);
      if (!S.alarm && this.camT[d.id] >= T.camSpot) { this.fx({ k: 'sfx', n: 'camera_spot', x: d.x, z: d.z }); this.triggerAlarm('A camera saw you!'); }
    }
    S.camSpot = spot;
  }
  // deterministic movers (civilians / patrol cars), shared with clients
  moverPos(e, i) {
    const speed = e.t === 'patrolCar' ? 7 : 1.3, per = e.period || (e.t === 'patrolCar' ? 60 : 45);
    const pts = e.path; let len = 0; const segs = [];
    for (let k = 0; k < pts.length - 1; k++) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); segs.push(l); len += l; }
    const off = (i * 13.7) % per, ph = (this.S.t + off) % Math.max(per, len / speed + 1), pass = Math.floor((this.S.t + off) / Math.max(per, len / speed + 1));
    let dist = ph * speed; if (dist > len) return null;
    for (let k = 0; k < segs.length; k++) {
      if (dist <= segs[k]) { const f = dist / segs[k]; const a = pts[k], b = pts[k + 1]; return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), pass }; }
      dist -= segs[k];
    }
    return null;
  }
  tickEvents(dt) {
    const S = this.S;
    (this.L.events || []).forEach((e, i) => {
      const st = this.evState[i];
      if (e.t === 'civilian' || e.t === 'patrolCar') {
        const m = this.moverPos(e, i); if (!m) { st.seeT = 0; return; }
        if (st.pass === m.pass) return; // already reported this pass
        const car = e.t === 'patrolCar', range = car ? 16 : 12, fov = car ? 0.8 : 1.8, ey = car ? 1.0 : 1.6;
        let seen = null;
        for (const p of this.activePlayers()) {
          if (this.W.isSafe(p.x, p.z)) continue; // loitering by the van is fine
          const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz);
          if (d > range * (p.crouch ? 0.7 : 1) || Math.abs(angDiff(Math.atan2(dx, dz), m.yaw)) > fov / 2) continue;
          if (!this.W.losClear(m.x, ey, m.z, p.x, p.y + (p.crouch ? 0.9 : 1.5), p.z)) continue;
          seen = p; break;
        }
        st.seeT = seen ? st.seeT + dt : 0;
        if (st.seeT > (car ? 0.6 : 1.0)) {
          st.pass = m.pass; st.seeT = 0;
          this.addDet(car ? 50 : T.civDet);
          this.toast(car ? 'A patrol car spotted you!' : 'A passer-by saw you!', 'bad');
          this.fx({ k: 'sfx', n: car ? 'guard_alert' : 'guard_huh', x: m.x, z: m.z });
        }
      } else if (e.t === 'shift' && !st.done && S.t >= (e.at || 120)) {
        st.done = true; this.G.add({ path: e.path, wait: e.wait || 2 }); this.toast('Shift change — another guard arrived', 'bad');
      } else if (e.t === 'phone' && !st.done && S.t >= this.phoneAt[i]) {
        st.done = true;
        let best = null, bd = Infinity;
        for (const g of this.G.list) { if (g.st === GST.chase) continue; const d = Math.hypot(g.x - e.x, g.z - e.z); if (d < bd) { bd = d; best = g; } }
        if (best) { this.G.investigate(best, e.x, e.z); best.phone = true; }
        for (let k = 0; k < 4; k++) setTimeout(() => this.fx({ k: 'sfx', n: 'phone_ring', x: e.x, z: e.z }), k * 1800);
        this.toast('A phone is ringing…');
      }
    });
  }

  // ---------- dynamic state → visuals ----------
  applyDyn() {
    const D = this.S.dyn;
    for (const [id, d] of Object.entries(D.doors)) this.W.setDoor(id, !!d.o, !!d.u);
    for (const id in D.cont) this.W.openContainer(id);
    for (const [id, lo] of this.W.lootObj) {
      const st = D.loot[id]; if (!st) continue;
      if (st.s === 'w') { lo.obj.visible = true; if (st.x !== undefined) { lo.x = st.x; lo.y = st.y; lo.z = st.z; lo.obj.position.set(st.x, st.y, st.z); } }
      else lo.obj.visible = false;
    }
    for (const c of this.W.cards) c.obj.visible = !D.cards.includes(c.idx);
    for (const [id, p] of this.W.panels) p.scr.material.color.set(D.pan[id] ? '#555' : p.def.game === 'loop' ? '#3af' : '#3f6');
    // my own px state
    const px = this.S.px[this.myId];
    if (px && px.cuffed && this.mg) this.mg.ac.abort();
    if (px && px.hide >= 0 && !this.wasHidden) { const h = this.W.hides[px.hide]; if (h) { this.P.x = h.x; this.P.z = h.z; } }
    if (px && px.hide < 0 && this.wasHidden) { const h = this.W.hides[this.wasHiddenIdx]; if (h) { this.P.x = h.ix; this.P.z = h.iz; } }
    if (px && !px.inVan && this.wasInVan) { this.P.x = this.W.vanBack.x; this.P.z = this.W.vanBack.z; }
    this.wasHidden = px && px.hide >= 0; this.wasHiddenIdx = px ? px.hide : -1; this.wasInVan = px && px.inVan;
    this.updateCarryHud();
  }
  applyFx(e) {
    switch (e.k) {
      case 'sfx': sfx(e.n, { x: e.x, z: e.z, range: e.r, vol: e.vol }); break;
      case 'toast': if (!e.to || e.to === this.myId) this.showToast(e.m, e.c); break;
      case 'alarm': sfx('alarm'); sfx('siren'); music('chase'); this.S.alarm = true; break;
      case 'slap': {
        sfx('slap', { x: this.S.pos[e.b] ? this.S.pos[e.b][0] : 0, z: this.S.pos[e.b] ? this.S.pos[e.b][2] : 0, range: 20 });
        const av = this.avatars.get(e.a); if (av) av.slapNow = true;
        if (e.b === this.myId) { const d = Math.hypot(e.dx, e.dz) || 1; this.P.kbx = e.dx / d * 7; this.P.kbz = e.dz / d * 7; this.shake = 0.3; }
        break;
      }
    }
  }

  // ---------- visuals setup ----------
  setupVisuals() {
    this.updateCarryHud();
    const S = this.S;
    for (const id in this.roster) this.ensureAvatar(id);
    // guard vision cones (ground)
    this.coneMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
    for (const e of this.L.events || []) if (e.t === 'patrolCar') {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 4.2), new THREE.MeshStandardMaterial({ color: '#f4f4f4' })); body.position.y = 0.6; car.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2), new THREE.MeshStandardMaterial({ color: '#111' })); cab.position.set(0, 1.25, -0.2); car.add(cab);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: '#f22' })); bar.position.set(0, 1.62, -0.2); car.add(bar); car.userData.bar = bar;
      const beam = new THREE.SpotLight('#fff8e0', 40, 22, 0.45, 0.5, 1.2); beam.position.set(0, 0.8, 2); beam.target.position.set(0, 0, 12); car.add(beam, beam.target);
      car.visible = false; this.scene.add(car); this.carObjs.push({ e, car });
    }
    for (const e of this.L.events || []) if (e.t === 'civilian') {
      const c = createCharacter('civilian', {}); c.root.visible = false; this.scene.add(c.root); this.civAv.push({ e, c });
    }
  }
  ensureAvatar(id) {
    if (this.avatars.has(id)) return this.avatars.get(id);
    const r = this.roster[id] || {}; const skin = SKINS.find(s => s.id === r.skin) || SKINS[0];
    const c = createCharacter('crew', skin); this.scene.add(c.root);
    const div = document.createElement('div'); div.className = 'nametag'; div.textContent = r.name || '?'; div.style.color = r.color || '#fff';
    const lab = new CSS2DObject(div); lab.position.set(0, 2.15, 0); if (id !== this.myId) c.root.add(lab);
    const a = { c, div, x: 0, y: 0, z: 0, yaw: 0, speed: 0, lx: 0, lz: 0 };
    this.avatars.set(id, a); return a;
  }
  ensureGuardAvatar(i) {
    while (this.gav.length <= i) {
      const c = createCharacter('guard', {}); this.scene.add(c.root);
      const cone = new THREE.Mesh(new THREE.BufferGeometry(), this.coneMat.clone()); cone.position.y = 0.04; cone.frustumCulled = false; this.scene.add(cone);
      const div = document.createElement('div'); div.style.textAlign = 'center';
      const lab = new CSS2DObject(div); lab.position.set(0, 2.25, 0); c.root.add(lab);
      this.gav.push({ c, cone, div, x: null, z: 0, yaw: 0, ico: '' });
    }
    return this.gav[i];
  }

  // ---------- per-frame ----------
  frame(dt) {
    const S = this.S;
    if (!this.isHost && !S.over) S.t += dt;
    if (this.cine) { this.updateCine(dt); this.renderWorld(dt); return; }
    this.updateLocal(dt);
    this.renderWorld(dt);
    this.updateCamera(dt);
    this.updateHud(dt);
    Input.endFrame();
  }

  updateLocal(dt) {
    const S = this.S, P = this.P, px = S.px[this.myId]; if (!px) return;
    const busy = !!this.mg, cuffed = px.cuffed, inVan = px.inVan, hidden = px.hide >= 0;
    // camera look
    if (Input.locked) { const k = 0.0025 * Input.sens; this.cam.yaw -= Input.mouseDX * k; this.cam.pitch = Math.max(-0.5, Math.min(1.2, this.cam.pitch + Input.mouseDY * k)); }
    this.cam.dist = Math.max(1.6, Math.min(7, this.cam.dist + Input.wheel * 0.4));
    $('hud-click').classList.toggle('hidden', Input.locked || busy);
    // carrier of me?
    const riding = px.ride && S.pos[px.ride];
    const riderId = Object.keys(S.px).find(k => S.px[k].ride === this.myId);
    const heavy = px.carry.some(c => (this.lootDef(c) || {}).heavy);
    let mx = 0, mz = 0;
    if (!busy && !cuffed && !inVan && !hidden && !riding) {
      if (Input.down('KeyW')) mz += 1; if (Input.down('KeyS')) mz -= 1; if (Input.down('KeyA')) mx += 1; if (Input.down('KeyD')) mx -= 1;
    }
    P.crouch = !busy && !riding && Input.down('ControlLeft', 'ControlRight', 'KeyC', 'MetaLeft');
    const wantRun = Input.down('ShiftLeft', 'ShiftRight') && !P.crouch && !heavy && !riderId;
    let spd = P.crouch ? T.crouch : wantRun ? T.run : T.walk;
    if (heavy) spd *= T.heavyMul; if (riderId) spd *= T.riderMul;
    const ml = Math.hypot(mx, mz);
    let tvx = 0, tvz = 0;
    if (ml > 0) {
      const cy = this.cam.yaw + Math.PI; // camera looks along -yaw direction; forward = yaw+π
      const fx = Math.sin(cy), fz = Math.cos(cy), rx = Math.cos(cy), rz = -Math.sin(cy);
      tvx = (fx * mz + rx * mx) / ml * spd; tvz = (fz * mz + rz * mx) / ml * spd;
      P.yaw += angDiff(Math.atan2(tvx, tvz), P.yaw) * Math.min(1, dt * 12);
    }
    const acc = P.air ? 4 : 14;
    P.vx += (tvx - P.vx) * Math.min(1, dt * acc); P.vz += (tvz - P.vz) * Math.min(1, dt * acc);
    P.kbx *= Math.max(0, 1 - dt * 6); P.kbz *= Math.max(0, 1 - dt * 6);
    P.run = wantRun && ml > 0;
    // jump
    if (!busy && !cuffed && !inVan && !hidden && !riding && Input.hit('Space') && !P.air && !P.crouch && !riderId) {
      P.vy = T.jumpV * (heavy ? 0.7 : 1); P.air = true; sfx('jump', { vol: 0.5 });
      if (this.W.inGuardZone(P.x, P.z)) this.intent('noise', { amt: T.jumpDet, r: T.hearJump });
    }
    if (riding) {
      const c = S.pos[px.ride]; P.x = c[0]; P.z = c[2]; P.y = c[1] + 1.45; P.vy = 0; P.air = false; P.vx = P.vz = 0;
    } else if (!inVan && !hidden) {
      let nx = P.x + (P.vx + P.kbx) * dt, nz = P.z + (P.vz + P.kbz) * dt;
      const h = P.crouch ? T.crouchH : T.height;
      const r = this.W.collide(nx, P.y, nz, T.radius, h); P.x = r.x; P.z = r.z;
      P.vy -= T.grav * dt; P.y += P.vy * dt;
      const ceil = this.W.ceilingAt(P.x, P.z, T.radius, P.y); if (P.y + h > ceil && P.vy > 0) { P.vy = 0; P.y = ceil - h; }
      const gnd = this.W.groundAt(P.x, P.z, T.radius, P.y);
      if (P.y <= gnd) { if (P.air && P.vy < -6) sfx('land', { vol: 0.5 }); P.y = gnd; P.vy = 0; P.air = false; } else if (P.y > gnd + 0.05) P.air = true;
      if (P.crouch === false && this.W.ceilingAt(P.x, P.z, T.radius, P.y) < P.y + T.height) P.crouch = true; // stay crouched under things
    }
    const sp = Math.hypot(P.vx, P.vz); P.speed = sp;
    // footsteps
    if (!P.air && sp > 0.5 && !riding) { P.step += sp * dt; if (P.step > (P.run ? 2.2 : 1.6)) { P.step = 0; sfx(P.run ? 'footstep_run' : 'footstep', { vol: P.crouch ? 0.25 : P.run ? 0.8 : 0.45 }); } }
    // lasers (own body)
    if (!inVan && !hidden && !S.alarm) for (const L of this.W.lasers) {
      if (S.dyn.off[L.def.id] > S.t) continue;
      const h = P.crouch ? T.crouchH : T.height;
      if (segDist(L.cur.a, L.cur.b, P.x, P.y + 0.05, P.z, P.y + h - 0.05) < T.radius * 0.8) { if (!this.tripSent) { this.tripSent = true; this.intent('trip', { id: L.def.id }); setTimeout(() => this.tripSent = false, 1000); } }
    }
    // balance (I'm carrying a rider)
    if (riderId) {
      $('hud-balance').classList.remove('hidden');
      this.balV += (Math.random() - 0.5) * dt * (2.2 + sp * 1.2) + this.balance * dt * 0.9;
      if (!busy) { if (Input.down('KeyQ')) this.balV -= dt * 3.2; if (Input.down('KeyE')) this.balV += dt * 3.2; }
      this.balV *= Math.max(0, 1 - dt * 1.5); this.balance += this.balV * dt * 1.6;
      $('hud-balance-needle').style.left = (50 + this.balance * 48) + '%';
      if (Math.abs(this.balance) >= 1) { this.intent('dismount', { id: riderId, fall: true }); this.balance = 0; this.balV = 0; }
    } else { $('hud-balance').classList.add('hidden'); this.balance = 0; this.balV = 0; }
    // actions
    if (!busy && !cuffed) this.actions(dt, { inVan, hidden, riding, riderId, heavy });
    // publish my state
    const flags = (P.crouch ? 1 : 0) | (P.air ? 2 : 0) | (P.run ? 4 : 0);
    const mine = [r2(P.x), r2(P.y), r2(P.z), r2(P.yaw), r2(P.speed), flags];
    S.pos[this.myId] = mine;
    // Client -> host: only when something changed, at most 10/s; a 2 s heartbeat while standing still.
    if (!this.isHost) {
      this.timers.send += dt;
      const ls = this.lastSent, changed = !ls || mine.some((v, i) => v !== ls[i]);
      if ((changed && this.timers.send >= 0.1) || this.timers.send >= 2) { this.timers.send = 0; this.lastSent = mine; this.net.send({ t: 'p', s: mine }); }
    }
    setListener(P.x, P.z);
  }

  // interaction candidates & keys
  actions(dt, o) {
    const S = this.S, P = this.P, D = S.dyn, px = S.px[this.myId];
    const fy = this.cam.yaw + Math.PI;
    let prompt = null, act = null, holdKey = null;
    if (o.inVan) {
      prompt = 'Hold <kbd>Space</kbd> drive off · <kbd>E</kbd> get out'; holdKey = 'drive';
      if (Input.hit('KeyE')) this.intent('van');
    } else if (o.hidden) {
      prompt = '<kbd>E</kbd> leave hiding spot';
      if (Input.hit('KeyE')) this.intent('hide', { idx: -1 });
    } else {
      const reachTop = P.y + (o.riding ? T.grabRider : T.grabStand);
      const cands = [];
      const add = (x, y, z, r, text, fn, kind) => { const d = Math.hypot(x - P.x, z - P.z); if (d <= r && y <= reachTop + 0.2 && y >= P.y - 0.8) cands.push({ d, text, fn, kind }); };
      // cuffed friends
      for (const id in S.px) if (id !== this.myId && S.px[id].cuffed && S.pos[id]) add(S.pos[id][0], 1, S.pos[id][2], 1.6, `Hold <kbd>E</kbd> free ${this.roster[id].name}`, null, 'free:' + id);
      // loot
      for (const [id, lo] of this.W.lootObj) {
        const st = D.loot[id]; if (!st || st.s !== 'w' || lo.locked) continue;
        add(lo.x, lo.y, lo.z, T.reach, `<kbd>E</kbd> grab ${lo.def.t} (${money(lo.def.value)})${lo.def.heavy ? ' — heavy' : ''}`, () => this.intent('grab', { id }));
        if (lo.def.high && lo.y > reachTop + 0.2 && Math.hypot(lo.x - P.x, lo.z - P.z) < 1.6 && !prompt) prompt = 'Too high — get on a friend\'s shoulders (G)';
      }
      // van
      const vb = this.W.vanBack; const dv = Math.hypot(vb.x - P.x, vb.z - P.z);
      if (dv < 2.6 && !o.riding) {
        if (px.carry.length) cands.push({ d: dv, text: '<kbd>E</kbd> stash loot in the van', fn: () => this.intent('deposit') });
        else cands.push({ d: dv + 0.5, text: '<kbd>E</kbd> get in the van', fn: () => this.intent('van') });
      }
      // doors
      for (const [id, Dr] of this.W.doors) {
        const d = Dr.def, st = D.doors[id]; const dd = Math.hypot(d.x - P.x, d.z - P.z); if (dd > 1.8) continue;
        if (st.u) cands.push({ d: dd + 0.3, text: `<kbd>E</kbd> ${st.o ? 'close' : 'open'} door`, fn: () => this.intent('door', { id }) });
        else cands.push({ d: dd + 0.3, text: this.lockText(d.lock), fn: () => this.tryLock(d) });
      }
      for (const [id, C] of this.W.containers) {
        if (D.cont[id]) continue; const dd = Math.hypot(C.ix - P.x, C.iz - P.z); if (dd > 1.5) continue;
        const g = C.def.game; const smash = g === 'glass' && !this.tools.has('cutter');
        cands.push({ d: dd, text: smash ? '<kbd>E</kbd> SMASH the case (loud!)' : `<kbd>E</kbd> crack ${C.def.t}`, fn: () => this.tryContainer(C.def) });
      }
      for (const [id, p] of this.W.panels) {
        if (D.pan[id]) continue; const dd = Math.hypot(p.ix - P.x, p.iz - P.z); if (dd > 1.5) continue;
        cands.push({ d: dd, text: `<kbd>E</kbd> ${p.def.effect === 'loop' ? 'loop camera feeds' : 'disable security'}`, fn: () => this.runGame(p.def.game, {}, () => this.intent('panel', { id })) });
      }
      for (const c of this.W.cards) if (!D.cards.includes(c.idx)) add(c.x, c.y, c.z, T.reach, `<kbd>E</kbd> take ${c.color} keycard`, () => this.intent('card', { idx: c.idx }));
      for (const n of this.W.notes) add(n.x, n.y, n.z, T.reach, '<kbd>E</kbd> read note', () => { this.showNote(n.text); this.intent('note', { idx: n.idx }); });
      for (const h of this.W.hides) {
        const dd = Math.hypot(h.ix - P.x, h.iz - P.z); if (dd > 1.4 || Object.values(S.px).some(q => q.hide === h.idx)) continue;
        cands.push({ d: dd + 0.4, text: `<kbd>E</kbd> hide in ${h.t}`, fn: () => this.intent('hide', { idx: h.idx }) });
      }
      cands.sort((a, b) => a.d - b.d);
      const c = cands[0];
      if (c) { prompt = c.text; if (c.kind && c.kind.startsWith('free:')) holdKey = c.kind; else act = c.fn; }
      if (o.riderId) { prompt = 'Keep your friend balanced: <kbd>Q</kbd> / <kbd>E</kbd>'; holdKey = null; }
      else if (act && Input.hit('KeyE')) act();
      // drop
      if (Input.hit('KeyQ') && px.carry.length && !o.riderId) this.intent('drop');
      if (Input.hit('Minus', 'Equal', 'NumpadSubtract', 'NumpadAdd')) { setVolume(getVolume() + (Input.hit('Minus', 'NumpadSubtract') ? -0.1 : 0.1)); this.showToast('Volume ' + Math.round(getVolume() * 100) + '%'); window.dispatchEvent(new Event('lootcrew-vol')); }
      // whistle
      this.timers.whistle -= dt;
      if (Input.hit('KeyF')) {
        if (!this.tools.has('whistle')) this.showToast('Buy the whistle at the black market', 'bad');
        else if (this.S.t < ((this.S.px[this.myId] || {}).wh || 0)) this.showToast('Your whistle is cooling down: ' + Math.ceil(this.S.px[this.myId].wh - this.S.t) + 's', 'bad');
        else if (this.timers.whistle <= 0) { this.timers.whistle = 1; this.intent('whistle'); }
      }
      if (Input.hit('Digit4') && this.tools.has('jammer')) this.intent('jam');
      // shoulders
      if (Input.hit('KeyG')) {
        if (o.riding) this.intent('dismount');
        else { const f = this.friendInFront(1.8, 1.2, (id) => !S.px[id].cuffed && !S.px[id].inVan); if (f) this.intent('mount', { id: f }); }
      }
      // slap
      this.timers.slap -= dt;
      if (Input.clicked && this.timers.slap <= 0) {
        this.timers.slap = T.slapCd; const av = this.avatars.get(this.myId); if (av) av.slapNow = true;
        const f = this.friendInFront(1.9, 0.9); if (f) this.intent('slap', { id: f }); else sfx('jump', { vol: 0.3 });
      }
    }
    // hold actions
    const holding = holdKey === 'drive' ? Input.down('Space') : holdKey ? Input.down('KeyE') : false;
    if (holding) {
      this.hold = this.hold && this.hold.k === holdKey ? this.hold : { k: holdKey, t: 0 };
      this.hold.t += dt; const need = holdKey === 'drive' ? 2 : T.freeTime;
      $('hud-hold').classList.remove('hidden'); $('hud-hold-fill').style.width = Math.min(100, this.hold.t / need * 100) + '%';
      if (this.hold.t >= need) {
        if (holdKey === 'drive') this.intent('drive'); else this.intent('free', { id: holdKey.slice(5) });
        this.hold = null; $('hud-hold').classList.add('hidden');
      }
    } else { this.hold = null; $('hud-hold').classList.add('hidden'); }
    const pe = $('hud-prompt');
    if (prompt) { if (pe.innerHTML !== prompt) pe.innerHTML = prompt; pe.classList.remove('hidden'); } else pe.classList.add('hidden');
  }
  friendInFront(range, cone, filter) {
    const P = this.P, fy = this.cam.yaw + Math.PI; let best = null, bd = Infinity;
    for (const id in this.S.pos) {
      if (id === this.myId || !this.S.px[id] || (filter && !filter(id))) continue;
      const p = this.S.pos[id], dx = p[0] - P.x, dz = p[2] - P.z, d = Math.hypot(dx, dz);
      if (d > range || Math.abs(angDiff(Math.atan2(dx, dz), fy)) > cone) continue;
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
  lockText(lock) {
    if (lock === 'pick') return '<kbd>E</kbd> pick the lock';
    if (lock === 'keypad') return '<kbd>E</kbd> use keypad';
    if (lock === 'hack') return '<kbd>E</kbd> hack the lock';
    if (lock && lock.startsWith('card:')) return `<kbd>E</kbd> swipe ${lock.slice(5)} keycard`;
    return '<kbd>E</kbd> open';
  }
  hasCard(color) { return this.S.dyn.cards.some(i => this.L.cards[i].color === color); }
  tryLock(d) {
    const lock = d.lock;
    if (lock.startsWith('card:')) {
      if (this.hasCard(lock.slice(5))) { this.intent('unlock', { id: d.id }); }
      else { sfx('door_locked'); this.showToast(`Needs the ${lock.slice(5)} keycard`, 'bad'); }
      return;
    }
    const game = lock === 'pick' ? 'lockpick' : lock === 'keypad' ? 'keypad' : 'hack';
    this.runGame(game, { code: d.code }, () => this.intent('unlock', { id: d.id }));
  }
  tryContainer(c) {
    const g = c.game;
    if (g === 'glass' && !this.tools.has('cutter')) { this.intent('copen', { id: c.id, smash: true }); return; }
    const game = g === 'pick' ? 'lockpick' : g;
    this.runGame(game, { code: c.code }, () => this.intent('copen', { id: c.id }));
  }
  runGame(id, params, onOk) {
    const G = MINIGAMES[id]; if (!G) { onOk(); return; }
    if (this.mg) return;
    const ac = new AbortController();
    this.mg = { ac }; Input.unlock(); Input.modal = true;
    const back = $('mg-backdrop'), root = $('mg-root'); root.innerHTML = ''; back.classList.remove('hidden');
    const ctx = { root, difficulty: Math.max(1, Math.min(5, this.L.difficulty || 1)), tools: this.tools, params, sfx: (n) => sfx(n), signal: ac.signal };
    let res;
    Promise.resolve().then(() => G.open(ctx)).then(r => res = r).catch(e => { console.error(e); res = 'cancel'; }).finally(() => {
      back.classList.add('hidden'); root.innerHTML = ''; this.mg = null; Input.modal = false;
      if (res === 'success') onOk();
      else if (res === 'fail') { sfx('fail'); this.intent('noise', { amt: T.failDet, r: 6 }); this.showToast('Botched it — that was loud', 'bad'); }
      setTimeout(() => Input.lock(), 50);
    });
  }

  // ---------- rendering ----------
  renderWorld(dt) {
    const S = this.S, k = Math.min(1, dt * 12);
    // players
    for (const id of Object.keys(this.roster)) {
      const a = this.ensureAvatar(id), p = S.pos[id], px = S.px[id];
      if (!p || !px) { a.c.root.visible = false; continue; }
      const mine = id === this.myId;
      const tx = mine ? this.P.x : p[0], ty = mine ? this.P.y : p[1], tz = mine ? this.P.z : p[2];
      if (mine || a.x === undefined || Math.hypot(tx - a.x, tz - a.z) > 4) { a.x = tx; a.y = ty; a.z = tz; } else { a.x += (tx - a.x) * k; a.y += (ty - a.y) * k; a.z += (tz - a.z) * k; }
      let ride = px.ride && S.pos[px.ride];
      if (ride) { const c = this.avatars.get(px.ride); if (c) { a.x = c.x; a.z = c.z; a.y = c.y + 1.45; } }
      a.yaw += angDiff(mine ? this.P.yaw : p[3], a.yaw) * k;
      a.c.root.position.set(a.x, a.y, a.z); a.c.root.rotation.y = a.yaw;
      const hidden = px.inVan || px.hide >= 0;
      a.c.root.visible = !hidden || (mine && px.hide >= 0 && false);
      a.c.update(dt, { speed: mine ? this.P.speed : p[4], crouch: !!(p[5] & 1), air: !!(p[5] & 2), cuffed: px.cuffed, ride: !!px.ride, carry: px.carry.length, slap: a.slapNow });
      a.slapNow = false;
      a.div.classList.toggle('cuffed', px.cuffed); a.div.textContent = (this.roster[id].name || '?') + (px.cuffed ? ' ⛓' : '');
    }
    // guards
    S.gd.forEach((g, i) => {
      const a = this.ensureGuardAvatar(i);
      if (a.x === null) { a.x = g[0]; a.z = g[1]; a.yaw = g[2]; }
      a.x += (g[0] - a.x) * k; a.z += (g[1] - a.z) * k; a.yaw += angDiff(g[2], a.yaw) * k;
      a.c.root.position.set(a.x, 0, a.z); a.c.root.rotation.y = a.yaw;
      a.c.update(dt, { speed: g[5] === 2 ? 4.2 : g[5] === 1 ? 1.7 : 0 });
      const st = g[3];
      const ico = st === GST.chase || st === GST.cuff ? 'x' : (st === GST.sus || st === GST.inv || st === GST.look) ? 'q' : '';
      const key = ico + (ico === 'q' ? Math.round(g[4] * 10) : '');
      if (a.ico !== key) { a.ico = key; a.div.innerHTML = ico ? `<div class="gicon ${ico}">${ico === 'x' ? '!' : '?'}</div>` + (ico === 'q' ? `<div class="susbar"><i style="width:${g[4] * 100}%"></i></div>` : '') : ''; }
      a.cone.material.color.set(ico === 'x' ? '#ff3d4d' : ico === 'q' ? '#ffb84d' : '#fff3c4');
      a.cone.material.opacity = ico === 'x' ? 0.1 : 0.11;
    });
    // vision cones: visibility polygon vs walls (throttled)
    this.timers.cone -= dt;
    if (this.timers.cone <= 0) {
      this.timers.cone = 0.08;
      const mul = (S.det >= 50 ? 1.3 : 1) * (S.alarm ? 1.35 : 1) * (this.flickerOn ? 0.5 : 1);
      const range = T.guardRange * mul, fov = S.alarm ? T.guardFov * 1.4 : T.guardFov, N = 22;
      this.gav.forEach((a, i) => {
        if (a.x === null) return;
        const pos = [a.x, 0, a.z];
        for (let s = 0; s <= N; s++) {
          const ang = a.yaw - fov / 2 + fov * s / N, dx = Math.sin(ang), dz = Math.cos(ang);
          const d = this.W.rayDist(a.x, 1.3, a.z, dx, 0, dz, range);
          pos.push(a.x + dx * d, 0, a.z + dz * d);
        }
        const idx = []; for (let s = 1; s <= N; s++) idx.push(0, s, s + 1);
        const geo = a.cone.geometry; geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeBoundingSphere();
      });
    }
    // cameras
    for (const c of this.W.cams) {
      const off = S.dyn.off[c.def.id] > S.t;
      c.head.rotation.set(0, 0, 0); c.head.rotation.y = this.camYaw(c); c.head.rotateX(c.pitch);
      c.cone.visible = !off; c.led.material.color.set(off ? '#222' : S.camSpot.includes(c.def.id) ? '#ff2020' : '#ffaa00');
      c.cone.material.color.set(S.camSpot.includes(c.def.id) ? '#ff3030' : '#ffd24d');
      c.cone.material.opacity = S.camSpot.includes(c.def.id) ? 0.16 : 0.07;
    }
    // lasers
    for (const L of this.W.lasers) {
      const off = S.dyn.off[L.def.id] > S.t; L.g.visible = !off;
      let o = 0; const mv = L.def.move; const dv = new THREE.Vector3();
      if (mv) { o = Math.sin(S.t * Math.PI * 2 / (mv.period || 4)); dv.set(...mv.d).multiplyScalar(o); }
      L.cur.a.copy(L.a).add(dv); L.cur.b.copy(L.b).add(dv);
      L.g.position.copy(L.cur.a).add(L.cur.b).multiplyScalar(0.5);
      L.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(L.cur.b, L.cur.a).normalize());
      if (L.def._emit) { L.def._emit[0].position.copy(L.cur.a); L.def._emit[1].position.copy(L.cur.b); }
    }
    // doors
    for (const [, D] of this.W.doors) {
      const guardNear = S.gd.some(g => Math.hypot(g[0] - D.def.x, g[1] - D.def.z) < 1.6);
      const tgt = D.target || guardNear ? 1 : 0;
      D.open += (tgt - D.open) * Math.min(1, dt * 6);
      D.hinge.rotation.y = (D.alongX ? -1 : 1) * D.open * 1.5;
    }
    // loot bob
    for (const [, lo] of this.W.lootObj) if (lo.obj.visible) { lo.obj.rotation.y += dt * 0.8; lo.sp.material.opacity = 0.5 + Math.sin(S.t * 3 + lo.x) * 0.35; }
    for (const c of this.W.cards) c.obj.rotation.y += dt * 2;
    // events: movers
    const evs = this.L.events || [];
    for (const { e, car } of this.carObjs) { const m = this.moverPos(e, evs.indexOf(e)); car.visible = !!m; if (m) { car.position.set(m.x, 0, m.z); car.rotation.y = m.yaw; car.userData.bar.material.color.set(Math.floor(S.t * 4) % 2 ? '#f22' : '#22f'); } }
    for (const { e, c } of this.civAv) { const m = this.moverPos(e, evs.indexOf(e)); c.root.visible = !!m; if (m) { c.root.position.set(m.x, 0, m.z); c.root.rotation.y = m.yaw; c.update(dt, { speed: 1.3 }); } }
    this.W.setFlicker(this.flickerOn);
    if (this.flickerOn && !this._fl) sfx('flicker'); this._fl = this.flickerOn;
  }

  updateCamera(dt) {
    const cam = this.app.camera, P = this.P, px = this.S.px[this.myId];
    let tx = P.x, ty = P.y + (P.crouch ? 1.15 : 1.6), tz = P.z;
    const a = this.avatars.get(this.myId); if (a) { tx = a.x; tz = a.z; ty = a.y + (P.crouch ? 1.15 : 1.6); }
    let dist = this.cam.dist;
    if (px && px.inVan) { tx = this.W.van.position.x; tz = this.W.van.position.z; ty = 2; dist = 8; }
    const yaw = this.cam.yaw, pitch = this.cam.pitch;
    const dx = Math.sin(yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = Math.cos(yaw) * Math.cos(pitch);
    const side = 0.45; const sx = Math.cos(yaw) * side, sz = -Math.sin(yaw) * side;
    const ox = tx - sx, oz = tz - sz;
    const hit = this.W.rayDist(ox, ty, oz, dx, dy, dz, dist);
    const d = Math.max(0.6, hit - 0.25);
    cam.position.set(ox + dx * d, ty + dy * d, oz + dz * d);
    if (this.shake > 0) { this.shake -= dt; cam.position.x += (Math.random() - 0.5) * 0.15; cam.position.y += (Math.random() - 0.5) * 0.15; }
    cam.lookAt(ox, ty, oz);
  }

  // ---------- HUD ----------
  updateCarryHud() {
    const px = this.S.px[this.myId]; if (!px) return;
    let h = '';
    for (let i = 0; i < this.cap; i++) {
      const id = px.carry[i], l = id && this.lootDef(id);
      h += `<div class="slot ${l ? 'full' : ''}">${l ? (LOOT_ICON[l.t] || '📦') + `<small>${money(l.value)}</small>` : ''}</div>`;
    }
    $('hud-carry').innerHTML = h;
  }
  showToast(m, c = '') {
    const el = document.createElement('div'); el.className = 'toast ' + c; el.textContent = m;
    const box = $('hud-toasts'); box.appendChild(el); while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => el.remove(), 3800);
  }
  showNote(text) {
    const n = $('hud-note'); n.textContent = text; n.classList.remove('hidden');
    clearTimeout(this._nt); this._nt = setTimeout(() => n.classList.add('hidden'), 4500);
  }
  updateHud(dt) {
    const S = this.S, L = this.L;
    this.timers.hud -= dt;
    if (this.timers.hud <= 0) {
      this.timers.hud = 0.1;
      const left = L.timeLimit - S.t;
      $('hud-timer').textContent = fmt(left); $('hud-timer').classList.toggle('low', left < 30);
      $('hud-loot').textContent = money(S.dyn.secured) + ' / ' + money(this.total);
      $('hud-det-fill').style.width = S.det + '%';
      $('hud-alarm').classList.toggle('hidden', !S.alarm);
      if (this.tools.has('whistle')) { const w = Math.ceil(((S.px[this.myId] || {}).wh || 0) - S.t), el = $('hud-whistle'); el.classList.remove('hidden'); el.textContent = w > 0 ? '🎵 whistle ' + w + 's' : '🎵 F whistle ready'; el.classList.toggle('ready', w <= 0); }
      if (S.alarm) $('hud-police').textContent = Math.max(0, Math.ceil((L.police || T.police) - (S.t - S.alarmAt)));
      let crew = '';
      for (const id of Object.keys(this.roster)) {
        const px = S.px[id]; if (!px) continue;
        const s = px.cuffed ? '<span class="s bad">CUFFED</span>' : px.inVan ? '<span class="s good">in van</span>' : px.hide >= 0 ? '<span class="s">hiding</span>' : px.ride ? '<span class="s">on shoulders</span>' : px.carry.length ? `<span class="s">carrying ${px.carry.length}</span>` : '<span class="s"></span>';
        crew += `<div class="crew" style="border-color:${this.roster[id].color}">${this.roster[id].name}${s}</div>`;
      }
      if ($('hud-crew').innerHTML !== crew) $('hud-crew').innerHTML = crew;
      const tab = Input.down('Tab');
      $('hud-tab').classList.toggle('hidden', !tab);
      if (tab) this.renderTab();
      const key = JSON.stringify(S.px[this.myId] && S.px[this.myId].carry);
      if (key !== this._ck) { this._ck = key; this.updateCarryHud(); }
      music(S.alarm ? 'chase' : 'stealth');
    }
    this.drawMinimap();
  }
  renderTab() {
    const S = this.S, D = S.dyn;
    const rows = this.L.loot.map(l => { const s = D.loot[l.id].s; return `<div class="resrow"><span>${LOOT_ICON[l.t] || '📦'} ${l.t}${l.high ? ' (high)' : ''}${l.heavy ? ' (heavy)' : ''}</span><span>${s === 's' ? '<b>secured</b>' : s === 'x' ? '<span style="color:#f66">lost</span>' : s === 'c' ? 'carried' : ''} ${money(l.value)}</span></div>`; }).join('');
    const notes = D.notes.map(i => `<div>📝 ${this.L.notes[i].text}</div>`).join('') || '<div style="color:#8a94ad">none yet</div>';
    const cards = D.cards.map(i => `<span style="color:${this.L.cards[i].color}">■ ${this.L.cards[i].color}</span>`).join(' ') || '<span style="color:#8a94ad">none</span>';
    $('hud-tab').innerHTML = `<h3>${this.L.name}</h3><p style="color:#8a94ad">${this.L.blurb || ''}</p><h3>Loot</h3>${rows}<h3 style="margin-top:14px">Notes</h3>${notes}<h3 style="margin-top:14px">Keycards</h3>${cards}<h3 style="margin-top:14px">Gear</h3>${[...this.tools].join(', ') || 'none'}`;
  }
  buildMinimap() {
    const B = this.L.bounds || [-30, -30, 30, 30], w = B[2] - B[0], d = B[3] - B[1];
    const s = 190 / Math.max(w, d); this.mm = { B, s, ox: 5 + (190 - w * s) / 2, oz: 5 + (190 - d * s) / 2 };
    const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d');
    g.fillStyle = '#ffffff22'; for (const f of this.L.floors || []) { const [x0, z0, x1, z1] = f.rect; g.fillRect(this.mmx(Math.min(x0, x1)), this.mmz(Math.min(z0, z1)), Math.abs(x1 - x0) * s, Math.abs(z1 - z0) * s); }
    g.fillStyle = '#cfd6e6';
    for (const b of this.W.boxes) if (b.kind === 'wall' && b.y0 < 0.5) g.fillRect(this.mmx(b.x0), this.mmz(b.z0), Math.max(1, (b.x1 - b.x0) * s), Math.max(1, (b.z1 - b.z0) * s));
    this.mmBase = c;
  }
  mmx(x) { return this.mm.ox + (x - this.mm.B[0]) * this.mm.s; }
  mmz(z) { return this.mm.oz + (z - this.mm.B[1]) * this.mm.s; }
  drawMinimap() {
    this.timers.mm -= 1 / 60; if (this.timers.mm > 0) return; this.timers.mm = 0.1;
    const g = $('hud-map').getContext('2d'), S = this.S, P = this.P;
    g.clearRect(0, 0, 200, 200); g.drawImage(this.mmBase, 0, 0);
    const dot = (x, z, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(this.mmx(x), this.mmz(z), r, 0, 7); g.fill(); };
    for (const [id, lo] of this.W.lootObj) { const st = S.dyn.loot[id]; if (st && st.s === 'w') dot(lo.x, lo.z, 2, '#ffd24d'); }
    if (this.W.vanBack) dot(this.W.vanBack.x, this.W.vanBack.z, 4, '#4dff9a');
    // guards I can currently see
    S.gd.forEach(gd => { if (Math.hypot(gd[0] - P.x, gd[1] - P.z) < 18 && this.W.losClear(P.x, 1.5, P.z, gd[0], 1.5, gd[1])) dot(gd[0], gd[1], 3, gd[3] === GST.chase ? '#ff3d4d' : '#ff9a4d'); });
    for (const id in S.pos) if (id !== this.myId && S.px[id]) dot(S.pos[id][0], S.pos[id][2], 3, this.roster[id] ? this.roster[id].color : '#fff');
    // me (arrow)
    g.save(); g.translate(this.mmx(P.x), this.mmz(P.z)); g.rotate(-(this.cam.yaw + Math.PI) + Math.PI); g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(0, 6); g.lineTo(-4, -4); g.lineTo(4, -4); g.fill(); g.restore();
  }

  // ---------- end / cutscene ----------
  beginOver(over) {
    if (this.cine) return;
    this.S.over = over; if (this.mg) this.mg.ac.abort();
    Input.unlock(); music(null);
    for (const id of ['hud-prompt', 'hud-click', 'hud-hold', 'hud-balance', 'hud-note']) $(id).classList.add('hidden');
    const busted = over.r === 'busted';
    this.cine = { t: 0, busted, over };
    $('cine').classList.remove('hidden');
    $('cine-text').textContent = busted ? 'BUSTED' : over.r === 'timeout' ? 'TIME\'S UP — GO GO GO!' : over.r === 'complete' ? 'CLEAN GETAWAY' : 'GETAWAY';
    $('cine-text').style.color = busted ? '#ff4d5e' : '#ffb84d';
    if (busted) { sfx('siren'); sfx('fail'); } else { sfx('van_door'); sfx('van_engine'); }
  }
  updateCine(dt) {
    const c = this.cine; c.t += dt;
    const cam = this.app.camera, v = this.W.van;
    if (c.busted) {
      const a = this.avatars.get(this.myId), p = a ? a.c.root.position : new THREE.Vector3();
      cam.position.set(p.x + Math.sin(c.t * 0.4) * 6, 5 + c.t * 0.5, p.z + Math.cos(c.t * 0.4) * 6); cam.lookAt(p.x, 1, p.z);
      // flashing police light feel
      this.scene.background = new THREE.Color(Math.floor(c.t * 3) % 2 ? '#300010' : '#000830');
    } else {
      const r = this.L.van.rot || 0;
      // crew runs to the van (first 2.5 s), then the van drives off
      for (const [id, a] of this.avatars) {
        if (c.t < 2.5) {
          const dx = this.W.vanBack.x - a.x, dz = this.W.vanBack.z - a.z, d = Math.hypot(dx, dz);
          if (d > 0.5) { const s = Math.min(d, Math.max(5, d / (2.5 - c.t + 0.01)) * dt); a.x += dx / d * s; a.z += dz / d * s; a.yaw = Math.atan2(dx, dz); }
          else a.c.root.visible = false;
          a.c.root.position.set(a.x, 0, a.z); a.c.root.rotation.y = a.yaw; a.c.update(dt, { speed: 5 });
        } else a.c.root.visible = false;
      }
      if (c.t > 2.6) { const sp = (c.t - 2.6) * 6; v.position.x += Math.sin(r) * sp * dt; v.position.z += Math.cos(r) * sp * dt; if (!c.drv) { c.drv = 1; sfx('van_drive'); } }
      const side = r + Math.PI / 2;
      cam.position.set(this.L.van.x + Math.sin(side) * 11 - Math.sin(r) * 6, 3.2, this.L.van.z + Math.cos(side) * 11 - Math.cos(r) * 6);
      cam.lookAt(v.position.x, 1.2, v.position.z);
    }
    if (c.t > 5 && !c.done) { c.done = true; $('cine').classList.add('hidden'); this.onEnd && this.onEnd(c.over); }
  }

  dispose() {
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    for (const el of document.querySelectorAll('#labels > *')) el.remove();
    $('mg-backdrop').classList.add('hidden'); music(null);
  }
}

// distance between segment AB and vertical segment at (x, y0..y1, z)
function segDist(A, B, x, y0, y1, z) {
  let best = Infinity;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, px = A.x + (B.x - A.x) * t, py = A.y + (B.y - A.y) * t, pz = A.z + (B.z - A.z) * t;
    const cy = Math.max(y0, Math.min(y1, py)); const d = Math.hypot(px - x, py - cy, pz - z); if (d < best) best = d;
  }
  // refine: project point (x,z) onto AB in XZ
  const dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz;
  if (L2 > 1e-6) {
    const t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / L2));
    const px = A.x + dx * t, py = A.y + (B.y - A.y) * t, pz = A.z + dz * t, cy = Math.max(y0, Math.min(y1, py));
    best = Math.min(best, Math.hypot(px - x, py - cy, pz - z));
  }
  return best;
}
