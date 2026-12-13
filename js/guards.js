// Host-side guard AI. Guards: patrol -> (see) suspicious -> ALARM chase -> cuff.
import { T } from './data.js';

const ST = { patrol: 0, wait: 1, inv: 2, look: 3, sus: 4, chase: 5, cuff: 6, phone: 7 };
export const GST = ST;
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
export { angDiff };

export class GuardSim {
  constructor(world, H) { this.W = world; this.H = H; this.list = []; }

  add(def) {
    const p0 = def.path[0];
    const g = {
      def, x: p0[0], z: p0[1], yaw: def.yaw ?? 0, st: ST.wait, sus: 0, cd: 0, wi: 0, waitT: def.wait ?? 2,
      path: null, pi: 0, repath: 0, tgt: null, inv: null, lookT: 0, baseYaw: def.yaw ?? 0, seen: null, seeT: 0, ico: 0,
      stuck: 0, lx: p0[0], lz: p0[1],
    };
    this.list.push(g); return g;
  }

  goTo(g, x, z) {
    const p = this.W.findPath(g.x, g.z, x, z);
    g.path = p && p.length ? p : [[x, z]]; g.pi = 0;
  }
  investigate(g, x, z, why) {
    if (g.st === ST.chase || g.st === ST.cuff) return;
    g.st = ST.inv; g.inv = [x, z]; this.goTo(g, x, z); g.ico = 1;
    if (why) this.H.fx({ k: 'sfx', n: 'guard_huh', x: g.x, z: g.z });
  }
  hear(x, z, radius) {
    for (const g of this.list) {
      if (g.st === ST.chase || g.st === ST.cuff) continue;
      if (Math.hypot(g.x - x, g.z - z) <= radius) this.investigate(g, x, z, true);
    }
  }
  alarmAll() { for (const g of this.list) if (g.st !== ST.cuff) { g.st = ST.chase; g.tgt = null; g.repath = 0; } }

  // Visibility of player p from guard eye. Returns 0 (not seen) or a rate multiplier.
  sees(g, p, rangeMul) {
    if (this.W.isSafe(p.x, p.z)) return 0; // the circle by the van is safe
    const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz);
    let range = T.guardRange * rangeMul * (p.crouch ? 0.75 : 1);
    if (this.W.isDark(p.x, p.z)) range *= 0.5;
    if (d > range) return 0;
    const close = d < 1.3;
    if (!close && Math.abs(angDiff(Math.atan2(dx, dz), g.yaw)) > (this.H.S.alarm ? T.guardFov * 0.7 : T.guardFov / 2)) return 0;
    const ey = 1.65, top = p.y + (p.ride ? 2.9 : p.crouch ? 0.95 : 1.6), mid = p.y + (p.crouch ? 0.55 : 1.05);
    if (!this.W.losClear(g.x, ey, g.z, p.x, top, p.z) && !this.W.losClear(g.x, ey, g.z, p.x, mid, p.z)) return 0;
    return Math.max(0.3, 1.4 - d / range);
  }

  tick(dt) {
    const H = this.H, S = H.S;
    const players = H.activePlayers(); // visible-able players {id,x,y,z,crouch,run,ride}
    const wary = S.det >= 50, flick = H.flickerOn;
    const rangeMul = (wary ? 1.3 : 1) * (S.alarm ? 1.35 : 1) * (flick ? 0.5 : 1);
    for (const g of this.list) {
      g.cd = Math.max(0, g.cd - dt);
      // ---- perception ----
      let best = null, bestR = 0;
      for (const p of players) { const r = this.sees(g, p, rangeMul); if (r > bestR) { bestR = r; best = p; } }
      if (best) {
        H.lastKnown[best.id] = { x: best.x, z: best.z, t: S.t };
        if (!S.alarm) {
          let rate = bestR * 1.15 * (best.run ? 1.5 : 1) * (best.crouch ? 0.6 : 1) * (wary ? 1.4 : 1) * (best.ride ? 1.5 : 1);
          g.sus = Math.min(1, g.sus + rate * dt);
          g.seen = [best.x, best.z];
          if (g.sus > 0.2 && g.st !== ST.sus) { g.st = ST.sus; g.ico = 1; H.fx({ k: 'sfx', n: 'guard_huh', x: g.x, z: g.z }); }
          if (g.sus >= 1) { H.triggerAlarm('A guard spotted you!', g); g.st = ST.chase; g.tgt = best.id; }
        } else if (g.st === ST.chase) { if (!g.tgt || g.tgt !== best.id) { g.tgt = best.id; g.repath = 0; } }
      } else if (!S.alarm) {
        g.sus = Math.max(0, g.sus - 0.22 * dt);
        if (g.st === ST.sus && g.sus < 0.15 && g.seen) this.investigate(g, g.seen[0], g.seen[1]);
      }
      // ---- behaviour ----
      let spd = 0;
      switch (g.st) {
        case ST.patrol: {
          spd = (g.def.speed || T.guardWalk) * (wary ? 1.15 : 1);
          if (this.follow(g, spd, dt)) { g.st = ST.wait; g.waitT = g.def.wait ?? 2; g.baseYaw = g.yaw; }
          break;
        }
        case ST.wait: {
          g.waitT -= dt;
          const look = g.def.path.length === 1 ? 1.2 : 0.7;
          g.yaw = g.baseYaw + Math.sin(S.t * 0.8 + g.x) * look;
          if (g.waitT <= 0 && g.def.path.length > 1) { g.wi = (g.wi + 1) % g.def.path.length; const w = g.def.path[g.wi]; this.goTo(g, w[0], w[1]); g.st = ST.patrol; }
          else if (g.waitT <= 0) g.waitT = 3;
          break;
        }
        case ST.inv: {
          spd = 2.3 * (wary ? 1.2 : 1);
          if (this.follow(g, spd, dt)) { g.st = ST.look; g.lookT = 4; g.baseYaw = g.yaw; }
          break;
        }
        case ST.look: case ST.phone: {
          g.lookT -= dt;
          if (g.st === ST.look) g.yaw = g.baseYaw + Math.sin(g.lookT * 1.6) * 1.3;
          if (g.lookT <= 0) { g.ico = 0; this.resume(g); }
          break;
        }
        case ST.sus: {
          if (g.seen) { const a = Math.atan2(g.seen[0] - g.x, g.seen[1] - g.z); g.yaw += angDiff(a, g.yaw) * Math.min(1, dt * 4); }
          break;
        }
        case ST.chase: {
          spd = T.guardRun;
          g.repath -= dt;
          const tp = g.tgt && players.find(p => p.id === g.tgt);
          const lk = g.tgt && H.lastKnown[g.tgt];
          if (!g.tgt || !lk) { // pick nearest known player
            let bd = Infinity, bid = null;
            for (const p of players) { const k = H.lastKnown[p.id] || { x: p.x, z: p.z }; const d = Math.hypot(k.x - g.x, k.z - g.z); if (d < bd) { bd = d; bid = p.id; } }
            g.tgt = bid; if (bid && !H.lastKnown[bid]) { const p = players.find(q => q.id === bid); H.lastKnown[bid] = { x: p.x, z: p.z, t: S.t }; }
            g.repath = 0;
          }
          const k = g.tgt && H.lastKnown[g.tgt];
          if (!k) { spd = 0; break; }
          if (g.repath <= 0) { this.goTo(g, k.x, k.z); g.repath = 0.6; }
          const arrived = this.follow(g, spd, dt);
          if (tp && g.cd <= 0 && Math.hypot(tp.x - g.x, tp.z - g.z) < 1.0 && Math.abs(tp.y) < 1.2) {
            H.cuff(tp.id, g); g.st = ST.cuff; g.lookT = 1.2; g.cd = T.cuffCd; g.tgt = null; break;
          }
          if (arrived && (!tp || Math.hypot(tp.x - g.x, tp.z - g.z) > 2)) { // lost them: pick another next tick
            if (H.lastKnown[g.tgt] && S.t - H.lastKnown[g.tgt].t > 1) { g.tgt = null; }
            g.yaw += dt * 2;
          }
          break;
        }
        case ST.cuff: { g.lookT -= dt; if (g.lookT <= 0) g.st = S.alarm ? ST.chase : ST.wait; break; }
      }
      // stuck detection
      const moved = Math.hypot(g.x - g.lx, g.z - g.lz); g.lx = g.x; g.lz = g.z;
      if (spd > 0 && moved < spd * dt * 0.2) { g.stuck += dt; if (g.stuck > 2) { g.stuck = 0; g.path = null; if (g.st === ST.inv || g.st === ST.patrol) this.resume(g); } } else g.stuck = 0;
      g.spd = spd > 0 && g.path ? spd : 0;
    }
    this.separate();
  }

  // Guards are solid to each other: push overlapping pairs apart (sideways when head-on, so they slide past).
  separate() {
    const L = this.list, R = 0.75;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d >= R) continue;
      if (d < 1e-3) { const k = (i * 7 + j) * 1.3; dx = Math.sin(k); dz = Math.cos(k); d = 1; }
      else { // moving toward each other: bias the push sideways (both step to their right)
        const ax = Math.sin(a.yaw), az = Math.cos(a.yaw);
        if ((dx * ax + dz * az) / d > 0.7 && a.spd && b.spd) { const sx = -az * 0.6, sz = ax * 0.6; dx = dx / d + sx; dz = dz / d + sz; d = Math.hypot(dx, dz); dx *= 1 / d; dz *= 1 / d; d = 1; }
        else { dx /= d; dz /= d; d = 1; }
      }
      const push = (R - Math.hypot(b.x - a.x, b.z - a.z)) / 2;
      const pa = this.W.collide(a.x - dx * push, 0, a.z - dz * push, 0.3, 1.8);
      const pb = this.W.collide(b.x + dx * push, 0, b.z + dz * push, 0.3, 1.8);
      a.x = pa.x; a.z = pa.z; b.x = pb.x; b.z = pb.z; a.lx = a.x; a.lz = a.z; b.lx = b.x; b.lz = b.z;
    }
  }

  resume(g) {
    const w = g.def.path[g.wi]; g.st = ST.patrol; this.goTo(g, w[0], w[1]);
  }
  // follow g.path; returns true when the last point is reached
  follow(g, spd, dt) {
    if (!g.path || g.pi >= g.path.length) return true;
    let step = spd * dt;
    while (step > 0 && g.pi < g.path.length) {
      const [tx, tz] = g.path[g.pi], dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
      if (d < 0.05) { g.pi++; continue; }
      const a = Math.atan2(dx, dz); g.yaw += angDiff(a, g.yaw) * Math.min(1, dt * 8);
      const m = Math.min(step, d); g.x += dx / d * m; g.z += dz / d * m; step -= m;
      if (m >= d) g.pi++;
    }
    return g.pi >= g.path.length;
  }
}
