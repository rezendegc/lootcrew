// Pin tumbler lockpick: hold to lift a pin, park its split on the shear line until it sets.
import { run, clamp, rnd } from './_util.js';

const DEF = { id: 'lockpick', title: 'Pick the lock' };

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      const eff = clamp(g.d - (g.has('pickmaster') ? 2 : g.has('pickpro') ? 1 : 0), 1, 5);
      const pro = g.has('pickpro') || g.has('pickmaster');
      const N = 2 + eff;                       // 3..7 pins
      const hw = 0.105 - 0.012 * (eff - 1);    // band half width (0..1 of travel)
      const margin = 0.05;                     // overshoot margin above band
      const need = 0.35 + 0.04 * eff;          // seconds to hold in band
      const cost = eff >= 4 ? 34 : 25;         // tension lost per overshoot

      const W = 600, H = 350, S = 125, Y0 = 300, T = 110, TOP = 36, PLUG_B = 332;
      const { c, cv, pt } = g.canvas(W, H);
      cv.style.cursor = 'pointer';
      const sp = (W - 90) / N;
      const pw = Math.min(46, sp * 0.6);
      const pins = [];
      for (let i = 0; i < N; i++) {
        const cc = rnd(0.36, 0.86);
        pins.push({ x: 60 + sp * (i + 0.5), c: cc, len: Y0 - S - cc * T, h: 0, v: 0, set: false, dwell: 0, stun: 0, inBand: false, flash: 0 });
      }
      let active = 0, keyLift = false, ptrLift = false, tension = 100, setCount = 0, shake = 0, redFlash = 0;
      g.hint('Hold click / ↑ to lift a pin into the band. Don’t overshoot.');
      g.debug(() => ({ pins, active, hw, N }));
      g.setTimer(12 + 3.5 * N);

      const nextUnset = (from, dir) => {
        for (let k = 1; k <= N; k++) { const j = (from + dir * k + N * 4) % N; if (!pins[j].set) return j; }
        return from;
      };

      g.on(cv, 'pointerdown', e => {
        const p = pt(e);
        let best = 0, bd = 1e9;
        pins.forEach((q, i) => { const dd = Math.abs(q.x - p.x); if (dd < bd) { bd = dd; best = i; } });
        if (!pins[best].set) { if (active !== best) g.sfx('ui_click'); active = best; }
        ptrLift = true;
        try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      });
      g.on(window, 'pointerup', () => { ptrLift = false; });
      g.on(cv, 'pointercancel', () => { ptrLift = false; });
      g.onKey(e => {
        if (e.key === 'ArrowUp' || e.key === ' ' || e.code === 'Space') { keyLift = true; return true; }
        if (e.key === 'ArrowRight') { if (!e.repeat) { active = nextUnset(active, 1); g.sfx('ui_click'); } return true; }
        if (e.key === 'ArrowLeft') { if (!e.repeat) { active = nextUnset(active, -1); g.sfx('ui_click'); } return true; }
        return false;
      }, e => {
        if (e.key === 'ArrowUp' || e.key === ' ' || e.code === 'Space') { keyLift = false; return true; }
        return false;
      });

      function jam(p) {
        g.sfx('door_locked');
        tension -= cost; redFlash = 1; shake = 0.4;
        p.stun = 0.45; p.v = -2.5; p.dwell = 0;
        // reset the most recently set pin
        let lastSet = -1;
        pins.forEach((q, i) => { if (q.set && (lastSet < 0 || q.setAt > pins[lastSet].setAt)) lastSet = i; });
        if (lastSet >= 0) { const q = pins[lastSet]; q.set = false; q.h = 0; q.v = 0; q.dwell = 0; setCount--; }
        if (tension <= 0) { tension = 0; g.lose(); }
      }

      g.loop((dt, t) => {
        const lifting = keyLift || ptrLift;
        pins.forEach((p, i) => {
          if (p.set) return;
          p.stun = Math.max(0, p.stun - dt);
          const goal = (i === active && lifting && p.stun <= 0) ? 1.15 : -1.0;
          p.v += (goal - p.v) * Math.min(1, dt * 7);
          p.h = clamp(p.h + p.v * dt, 0, 1.1);
          if (p.h <= 0 && p.v < 0) p.v = 0;
          const inb = Math.abs(p.h - p.c) <= hw;
          if (inb && !p.inBand && i === active) g.sfx('pin_click');
          p.inBand = inb;
          if (p.h > p.c + hw + margin && p.stun <= 0) { jam(p); return; }
          if (inb && i === active) {
            p.dwell += dt;
            if (p.dwell >= need) {
              p.set = true; p.h = p.c; p.v = 0; p.setAt = t; p.flash = 1; setCount++;
              g.sfx('pin_set');
              if (setCount >= N) { g.sfx('lock_open'); g.win(); return; }
              active = nextUnset(i, 1);
            }
          } else p.dwell = Math.max(0, p.dwell - dt * 2.2);
        });
        shake = Math.max(0, shake - dt); redFlash = Math.max(0, redFlash - dt * 2.5);
        draw(t);
      });

      function draw(t) {
        c.clearRect(0, 0, W, H);
        const sx = shake > 0 ? (Math.random() - .5) * 8 * (shake / .4) : 0;
        c.save(); c.translate(sx, 0);
        // housing + plug
        let gr = c.createLinearGradient(0, TOP, 0, S);
        gr.addColorStop(0, '#202a44'); gr.addColorStop(1, '#141b30');
        c.fillStyle = gr; c.fillRect(20, TOP, W - 40, S - TOP);
        gr = c.createLinearGradient(0, S, 0, PLUG_B);
        gr.addColorStop(0, '#3a3a46'); gr.addColorStop(.5, '#2e2e3a'); gr.addColorStop(1, '#1f1f29');
        c.fillStyle = gr; c.fillRect(20, S, W - 40, PLUG_B - S);
        c.strokeStyle = '#000'; c.lineWidth = 2; c.strokeRect(20, TOP, W - 40, PLUG_B - TOP);
        // shear line
        c.setLineDash([8, 6]); c.strokeStyle = 'rgba(255,200,110,.9)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(20, S); c.lineTo(W - 20, S); c.stroke(); c.setLineDash([]);

        pins.forEach((p, i) => {
          const x = p.x, isA = i === active && !p.set;
          // channel
          c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x - pw / 2 - 3, TOP, pw + 6, PLUG_B - TOP);
          // band
          if (isA || (pro && !p.set)) {
            c.fillStyle = isA ? 'rgba(255,190,80,.28)' : 'rgba(255,190,80,.12)';
            c.fillRect(x - pw / 2 - 3, S - hw * T, pw + 6, hw * 2 * T);
          }
          const bottom = Y0 - p.h * T, top = bottom - p.len;
          const jitter = (p.inBand && isA ? Math.sin(t * 90) * 0.8 : 0) + (p.stun > 0 ? Math.sin(t * 120) * 2 : 0);
          const px = x + jitter;
          // spring
          const dTop = top - 46;
          c.strokeStyle = '#9aa3b8'; c.lineWidth = 2; c.beginPath();
          const sy0 = TOP + 4, coils = 7, span = dTop - sy0;
          c.moveTo(px, sy0);
          for (let k = 1; k <= coils * 2; k++) c.lineTo(px + (k % 2 ? 1 : -1) * (pw * 0.32), sy0 + span * k / (coils * 2));
          c.stroke();
          // driver pin
          c.fillStyle = '#c4cbdc'; c.fillRect(px - pw / 2, dTop, pw, 46);
          c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(px - pw / 2, dTop, 5, 46);
          // key pin
          let col = '#d9a441';
          if (p.set) col = pro ? '#3ddc84' : '#caa24f';
          else if (p.stun > 0) col = '#ff4d5a';
          c.fillStyle = col; c.fillRect(px - pw / 2, top, pw, p.len);
          c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(px - pw / 2, top, 5, p.len);
          c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(px - pw / 2, bottom); c.lineTo(px + pw / 2, bottom);
          c.lineTo(px, bottom + 10); c.closePath(); c.fill();
          if (p.set && pro) {
            c.shadowColor = '#3ddc84'; c.shadowBlur = 14; c.strokeStyle = '#3ddc84'; c.lineWidth = 2;
            c.strokeRect(px - pw / 2 - 1, top - 1, pw + 2, p.len + 2); c.shadowBlur = 0;
            c.fillStyle = '#3ddc84'; c.font = 'bold 18px monospace'; c.textAlign = 'center'; c.fillText('✓', px, TOP - 8 + 2);
          }
          if (p.flash > 0) { c.fillStyle = 'rgba(61,220,132,' + (p.flash * .5) + ')'; c.fillRect(x - pw / 2 - 3, TOP, pw + 6, PLUG_B - TOP); p.flash = Math.max(0, p.flash - 0.04); }
          // dwell meter
          if (isA && p.dwell > 0) {
            c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(x - pw / 2, PLUG_B + 5, pw, 6);
            c.fillStyle = '#3ddc84'; c.fillRect(x - pw / 2, PLUG_B + 5, pw * clamp(p.dwell / need, 0, 1), 6);
          }
          // pick under active pin
          if (isA) {
            c.fillStyle = '#9aa3b8'; c.beginPath(); c.moveTo(x - 3, PLUG_B + 14); c.lineTo(x + 3, PLUG_B + 14);
            c.lineTo(x + 1, bottom + 12 > PLUG_B ? PLUG_B : bottom + 12); c.lineTo(x - 1, bottom + 12 > PLUG_B ? PLUG_B : bottom + 12); c.fill();
            c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(x, PLUG_B + 8); c.lineTo(x - 7, PLUG_B + 20); c.lineTo(x + 7, PLUG_B + 20); c.fill();
          }
        });
        c.restore();
        // tension
        c.font = '12px monospace'; c.textAlign = 'left'; c.fillStyle = '#8f8a7a'; c.fillText('TENSION', 24, 16);
        c.fillStyle = '#000'; c.fillRect(86, 6, 160, 11);
        c.fillStyle = tension > 40 ? '#ffb347' : '#ff4d5a'; c.fillRect(87, 7, 158 * tension / 100, 9);
        c.textAlign = 'right'; c.fillStyle = '#f1e3c2'; c.fillText(setCount + ' / ' + N + ' SET', W - 24, 16);
        if (redFlash > 0) { c.fillStyle = 'rgba(255,60,70,' + redFlash * .25 + ')'; c.fillRect(0, 0, W, H); }
      }
    });
  },
};
