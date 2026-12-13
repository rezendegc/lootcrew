// Drill: the bit grinds through the lock; random jams must be cleared with a timing skill check
// (stop the marker in the zone) before the drill overheats.
import { run, clamp, rnd } from './_util.js';

const DEF = { id: 'drill', title: 'Drill the lock' };
const TAU = Math.PI * 2;

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      const d = g.d;
      const dur = 8 + 2.2 * d;                           // seconds of clean drilling
      let nJams = [2, 3, 3, 4, 5][d - 1];
      if (g.has('drill2')) nJams = Math.max(1, Math.floor(nJams / 2));
      const need = d >= 4 ? 2 : 1;                       // hits to clear a jam
      const zw = 0.115 - 0.012 * d;                      // zone half width (0..1 of bar)
      const sp = 0.85 + 0.2 * d;                         // marker speed (bars/s)
      // jam positions
      const jamAt = [];
      for (let tries = 0; jamAt.length < nJams && tries < 200; tries++) {
        const v = rnd(0.1, 0.88);
        if (jamAt.every(j => Math.abs(j - v) > 0.12)) jamAt.push(v);
      }
      jamAt.sort((a, b) => a - b);

      const W = 600, H = 340;
      const { c, cv } = g.canvas(W, H);
      let progress = 0, heat = 12, jam = false, jamIdx = 0, marker = 0, mdir = 1, zone = 0.5, hits = 0, cd = 0;
      let flashBad = 0, flashGood = 0, sndT = 0, sparks = [], smoke = [], shake = 0, spin = 0, jamsCleared = 0, lastMiss = 0;
      g.hint('Drill runs by itself. When it jams, stop the marker inside the zone (click / Space).');
      g.setTimer(null);
      g.debug(() => ({ jam, zone, marker, zw, progress }));

      const newZone = () => { zone = rnd(0.2 + zw, 0.8 - zw); };
      function startJam() {
        jam = true; hits = 0; marker = 0; mdir = 1; newZone(); cd = 0.25;
        g.sfx('drill_jam'); shake = 0.5; g.hint('JAMMED! Hit the zone before it overheats!');
      }
      function attempt() {
        if (!jam || cd > 0 || g.over) return;
        cd = 0.18;
        if (Math.abs(marker - zone) <= zw) {
          hits++; g.sfx('keypad_ok'); flashGood = 1;
          if (hits >= need) {
            jam = false; jamIdx++; jamsCleared++; g.sfx('drill'); sndT = 0.5;
            g.hint('Drill runs by itself. When it jams, stop the marker inside the zone.');
          } else newZone();
        } else {
          heat = Math.min(100, heat + 24); flashBad = 1; g.sfx('zap'); shake = 0.3;
        }
      }
      g.on(cv, 'pointerdown', e => { e.preventDefault(); attempt(); });
      g.onKey(e => {
        if (e.key === ' ' || e.code === 'Space' || e.key === 'Enter') { if (!e.repeat) attempt(); return true; }
        return false;
      });

      g.loop((dt, t) => {
        cd = Math.max(0, cd - dt);
        if (jam) {
          marker += mdir * sp * dt;
          if (marker >= 1) { marker = 1; mdir = -1; } else if (marker <= 0) { marker = 0; mdir = 1; }
          heat += 13 * dt;
          if (Math.random() < dt * 20) smoke.push({ x: 150 + rnd(-40, 40), y: 130, vy: rnd(-40, -90), l: 1 });
        } else {
          progress += dt / dur;
          heat += (14 - heat) * Math.min(1, dt * 1.2);
          spin += dt * 30;
          sndT -= dt; if (sndT <= 0) { g.sfx('drill'); sndT = 0.7; }
          if (Math.random() < dt * 40) sparks.push({ x: 150 + 60 * Math.cos(rnd(0, TAU)), y: 135 + 60 * Math.sin(rnd(0, TAU)), vx: rnd(-120, 120), vy: rnd(-160, -20), l: 0.5 });
          if (jamIdx < jamAt.length && progress >= jamAt[jamIdx]) startJam();
        }
        if (heat >= 100) { heat = 100; g.lose(); return; }
        if (progress >= 1) { progress = 1; g.sfx('lock_open'); g.win(); return; }
        flashBad = Math.max(0, flashBad - dt * 3); flashGood = Math.max(0, flashGood - dt * 4); shake = Math.max(0, shake - dt);
        sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 400 * dt; s.l -= dt; });
        sparks = sparks.filter(s => s.l > 0);
        smoke.forEach(s => { s.y += s.vy * dt; s.l -= dt * 0.8; });
        smoke = smoke.filter(s => s.l > 0);
        draw(t);
      });

      function draw(t) {
        c.clearRect(0, 0, W, H);
        // --- lock plate
        const sx = shake > 0 ? (Math.random() - 0.5) * 8 * shake / 0.5 : 0, sy = shake > 0 ? (Math.random() - 0.5) * 8 * shake / 0.5 : 0;
        c.save(); c.translate(sx, sy);
        const PX = 150, PY = 135;
        let gr = c.createRadialGradient(PX - 30, PY - 30, 10, PX, PY, 115);
        gr.addColorStop(0, '#4a5166'); gr.addColorStop(1, '#161a26');
        c.fillStyle = gr; c.beginPath(); c.arc(PX, PY, 108, 0, TAU); c.fill();
        c.strokeStyle = '#6b5126'; c.lineWidth = 3; c.stroke();
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.4; c.fillStyle = '#2a2f3d'; c.beginPath(); c.arc(PX + Math.cos(a) * 92, PY + Math.sin(a) * 92, 5, 0, TAU); c.fill(); }
        // keyhole / hole being drilled
        c.fillStyle = '#05060a'; c.beginPath(); c.arc(PX, PY, 26 + 14 * progress, 0, TAU); c.fill();
        c.strokeStyle = jam ? '#ff4d5a' : '#c9923a'; c.lineWidth = 2; c.stroke();
        // bit
        c.save(); c.translate(PX, PY);
        c.fillStyle = jam ? '#7a808f' : '#c4cbdc';
        c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill();
        c.strokeStyle = '#2a2f3d'; c.lineWidth = 3;
        for (let i = 0; i < 4; i++) { const a = spin + i * TAU / 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); c.stroke(); }
        c.restore();
        c.restore();
        sparks.forEach(s => { c.fillStyle = 'rgba(255,' + Math.round(180 + 60 * s.l) + ',80,' + clamp(s.l * 2, 0, 1) + ')'; c.fillRect(s.x, s.y, 3, 3); });
        smoke.forEach(s => { c.fillStyle = 'rgba(180,180,190,' + s.l * 0.3 + ')'; c.beginPath(); c.arc(s.x + Math.sin(s.y * 0.1) * 6, s.y, 12 * (1.3 - s.l), 0, TAU); c.fill(); });

        // --- heat gauge
        const GX = 300, GW = 270;
        c.fillStyle = '#8f8a7a'; c.font = '12px monospace'; c.textAlign = 'left'; c.fillText('HEAT', GX, 30);
        c.fillStyle = '#000'; c.fillRect(GX, 38, GW, 16);
        const hg = c.createLinearGradient(GX, 0, GX + GW, 0); hg.addColorStop(0, '#3b9bff'); hg.addColorStop(.5, '#ffb347'); hg.addColorStop(1, '#ff4d5a');
        c.fillStyle = hg; c.fillRect(GX + 1, 39, (GW - 2) * heat / 100, 14);
        c.strokeStyle = '#6b5126'; c.lineWidth = 1; c.strokeRect(GX, 38, GW, 16);
        if (heat > 70 && Math.floor(t * 6) % 2) { c.fillStyle = '#ff4d5a'; c.fillText('OVERHEATING', GX + GW - 92, 30); }
        // jam markers legend
        c.fillStyle = '#8f8a7a'; c.fillText('JAMS CLEARED ' + jamsCleared + '/' + jamAt.length, GX, 82);

        // --- skill check panel
        const PY2 = 110, PH = 110;
        c.fillStyle = jam ? 'rgba(255,77,90,.12)' : 'rgba(255,255,255,.03)'; c.fillRect(GX, PY2, GW, PH);
        c.strokeStyle = jam ? '#ff4d5a' : '#3a3322'; c.lineWidth = jam ? 2 : 1; c.strokeRect(GX, PY2, GW, PH);
        if (jam) {
          c.fillStyle = '#ff4d5a'; c.font = 'bold 16px monospace'; c.textAlign = 'center';
          c.fillText('⚠ JAMMED ' + (need > 1 ? '(' + hits + '/' + need + ')' : ''), GX + GW / 2, PY2 + 24);
          const bx = GX + 15, bw = GW - 30, by = PY2 + 44, bh = 28;
          c.fillStyle = '#05070d'; c.fillRect(bx, by, bw, bh);
          c.fillStyle = 'rgba(61,220,132,.55)'; c.fillRect(bx + (zone - zw) * bw, by, zw * 2 * bw, bh);
          c.strokeStyle = '#3ddc84'; c.lineWidth = 2; c.strokeRect(bx + (zone - zw) * bw, by, zw * 2 * bw, bh);
          c.fillStyle = '#f1e3c2'; c.fillRect(bx + marker * bw - 3, by - 6, 6, bh + 12);
          c.strokeStyle = '#6b5126'; c.lineWidth = 1; c.strokeRect(bx, by, bw, bh);
          c.fillStyle = '#8f8a7a'; c.font = '12px monospace'; c.fillText('SPACE / CLICK', GX + GW / 2, PY2 + PH - 10);
          if (flashGood > 0) { c.fillStyle = 'rgba(61,220,132,' + flashGood * .3 + ')'; c.fillRect(GX, PY2, GW, PH); }
          if (flashBad > 0) { c.fillStyle = 'rgba(255,77,90,' + flashBad * .35 + ')'; c.fillRect(GX, PY2, GW, PH); }
        } else {
          c.fillStyle = '#59ff9a'; c.font = 'bold 16px monospace'; c.textAlign = 'center';
          c.fillText('DRILLING' + '.'.repeat(1 + Math.floor(t * 3) % 3), GX + GW / 2, PY2 + PH / 2 + 5);
        }
        // --- progress bar
        const bx = 30, bw = W - 60, by = 270;
        c.textAlign = 'left'; c.fillStyle = '#8f8a7a'; c.font = '12px monospace'; c.fillText('PROGRESS', bx, by - 8);
        c.fillStyle = '#000'; c.fillRect(bx, by, bw, 24);
        const pg = c.createLinearGradient(bx, 0, bx + bw, 0); pg.addColorStop(0, '#c9923a'); pg.addColorStop(1, '#ffd27a');
        c.fillStyle = pg; c.fillRect(bx + 2, by + 2, (bw - 4) * progress, 20);
        jamAt.forEach((j, i) => { c.fillStyle = i < jamIdx ? '#3ddc84' : '#ff4d5a'; c.fillRect(bx + 2 + (bw - 4) * j - 1, by - 3, 3, 30); });
        c.strokeStyle = '#6b5126'; c.strokeRect(bx, by, bw, 24);
        c.textAlign = 'right'; c.fillStyle = '#f1e3c2'; c.fillText(Math.round(progress * 100) + '%', bx + bw, by - 8);
      }
    });
  },
};
