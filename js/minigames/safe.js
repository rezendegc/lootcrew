// Safe cracking: turn the dial (drag in circles, scroll, or arrow keys), listen for the click,
// stop on the number. Directions alternate: right, left, right.
import { run, clamp, rint } from './_util.js';

const DEF = { id: 'safe', title: 'Crack the safe' };
const TAU = Math.PI * 2;
const wrap100 = v => ((v % 100) + 100) % 100;
const dist100 = (a, b) => { const d = Math.abs(wrap100(a) - wrap100(b)); return Math.min(d, 100 - d); };

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      const steto = g.has('stetho');
      // target numbers
      let nums = null;
      const pc = g.params && g.params.code;
      if (pc != null) {
        const parts = String(pc).split(/[^0-9]+/).filter(Boolean).map(s => wrap100(parseInt(s, 10)));
        if (parts.length >= 3) nums = parts.slice(0, 3);
      }
      if (!nums) {
        nums = [];
        while (nums.length < 3) { const v = rint(8, 92); if (nums.every(n => dist100(n, v) > 15)) nums.push(v); }
      }
      const DIRS = [1, -1, 1];                         // +1 clockwise (right)
      const setZone = g.d <= 2 ? 1.3 : g.d <= 4 ? 1.0 : 0.8;
      const clickZone = 2.2;
      const meterRange = 14;
      g.hint('Drag / scroll / arrows to turn. Stop on the click.');
      g.setTimer(80 - 7 * g.d);
      g.debug(() => ({ nums, pos, stage, DIRS }));

      const W = 600, H = 350, CX = 190, CY = 178, R = 140;
      const { c, cv, pt } = g.canvas(W, H);
      cv.style.cursor = 'grab';
      let pos = 0;           // dial value (unbounded, 100 per revolution)
      let stage = 0;
      let lastDir = 0, vel = 0, still = 0, badTravel = 0, wobble = 0, clickCool = 0, tickAcc = 0, lastPos = 0;
      let drag = null, keyDir = 0, keyHeld = 0, meter = 0, flashSet = 0, resetFlash = 0, inClickZone = false, shownMeterSet = false;

      const move = dv => {
        if (Math.abs(dv) < 1e-6) return;
        pos += dv;
        const dir = dv > 0 ? 1 : -1;
        if (stage > 0 && dir !== DIRS[stage] && dir === DIRS[stage - 1]) {
          badTravel += Math.abs(dv);
          if (badTravel > 14) { reset(); }
        } else if (dir === DIRS[stage]) badTravel = Math.max(0, badTravel - Math.abs(dv));
        lastDir = dir;
      };
      function reset() {
        stage = 0; badTravel = 0; still = 0; resetFlash = 1; g.sfx('door_locked');
      }

      g.on(cv, 'pointerdown', e => {
        const p = pt(e);
        drag = { a: Math.atan2(p.y - CY, p.x - CX) };
        cv.style.cursor = 'grabbing';
        try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      });
      g.on(cv, 'pointermove', e => {
        if (!drag) return;
        const p = pt(e);
        const a = Math.atan2(p.y - CY, p.x - CX);
        let da = a - drag.a;
        while (da > Math.PI) da -= TAU;
        while (da < -Math.PI) da += TAU;
        drag.a = a;
        move(da / TAU * 100);
      });
      const endDrag = () => { drag = null; cv.style.cursor = 'grab'; };
      g.on(window, 'pointerup', endDrag);
      g.on(cv, 'pointercancel', endDrag);
      g.on(cv, 'wheel', e => { e.preventDefault(); move(clamp(e.deltaY, -60, 60) * 0.04); }, { passive: false });
      g.onKey(e => {
        if (e.key === 'ArrowRight') { keyDir = 1; return true; }
        if (e.key === 'ArrowLeft') { keyDir = -1; return true; }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return true;
        return false;
      }, e => {
        if ((e.key === 'ArrowRight' && keyDir === 1) || (e.key === 'ArrowLeft' && keyDir === -1)) { keyDir = 0; keyHeld = 0; return true; }
        return false;
      });

      g.loop((dt, t) => {
        if (keyDir) { keyHeld += dt; move(keyDir * dt * (keyHeld < 0.25 ? 8 : 22)); }
        const v = dt > 0 ? (pos - lastPos) / dt : 0; lastPos = pos;
        vel += (v - vel) * Math.min(1, dt * 14);
        const target = nums[stage];
        const dd = dist100(pos, target);
        const dirOK = lastDir === DIRS[stage];
        // tick sounds while turning (every 6 numbers)
        tickAcc += Math.abs(v) * dt;
        if (tickAcc > 6) { tickAcc = 0; g.sfx('dial_tick'); }
        // proximity click
        clickCool -= dt;
        const zoneNow = dd <= clickZone && dirOK;
        if (zoneNow && !inClickZone && clickCool <= 0) { g.sfx('dial_click'); if (steto) g.sfx('dial_click'); wobble = 1; clickCool = 0.25; }
        inClickZone = zoneNow;
        if (steto && dd <= meterRange && Math.abs(v) > 2) {
          // louder, denser ticks as you close in
          const rate = 1 + (1 - dd / meterRange) * 7;
          if (Math.random() < dt * rate * 1.5) g.sfx('dial_tick');
        }
        meter += ((steto ? clamp(1 - dd / meterRange, 0, 1) : 0) - meter) * Math.min(1, dt * 10);
        wobble = Math.max(0, wobble - dt * 4); flashSet = Math.max(0, flashSet - dt * 2); resetFlash = Math.max(0, resetFlash - dt * 2);
        // set check: close, right direction, slow
        if (dd <= setZone && dirOK && Math.abs(vel) < 6) still += dt; else still = Math.max(0, still - dt * 2);
        if (still >= 0.3) {
          g.sfx('dial_click'); flashSet = 1; wobble = 1; still = 0; badTravel = 0;
          stage++;
          if (stage >= 3) { g.sfx('lock_open'); g.win(); return; }
        }
        draw(t, dd);
      });

      function draw(t, dd) {
        c.clearRect(0, 0, W, H);
        // safe door
        let gr = c.createRadialGradient(CX - 30, CY - 40, 10, CX, CY, R + 38);
        gr.addColorStop(0, '#3b4252'); gr.addColorStop(1, '#14171f');
        c.fillStyle = gr; c.beginPath(); c.arc(CX, CY, R + 30, 0, TAU); c.fill();
        c.strokeStyle = '#6b5126'; c.lineWidth = 3; c.stroke();
        // dial
        const rot = pos / 100 * TAU + (wobble > 0 ? Math.sin(t * 80) * 0.012 * wobble : 0);
        c.save(); c.translate(CX, CY); c.rotate(rot);
        gr = c.createRadialGradient(-30, -30, 10, 0, 0, R);
        gr.addColorStop(0, '#d6b36a'); gr.addColorStop(1, '#7a5a22');
        c.fillStyle = gr; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
        c.strokeStyle = '#2b1e08'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#17120a'; c.beginPath(); c.arc(0, 0, R - 38, 0, TAU); c.fill();
        c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let n = 0; n < 100; n++) {
          const a = -n / 100 * TAU - Math.PI / 2;
          const big = n % 10 === 0, mid = n % 5 === 0;
          const r1 = R - 3, r2 = R - (big ? 18 : mid ? 13 : 8);
          c.strokeStyle = '#2b1e08'; c.lineWidth = big ? 2.4 : 1.2;
          c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); c.stroke();
          if (big) {
            c.save(); c.translate(Math.cos(a) * (R - 29), Math.sin(a) * (R - 29)); c.rotate(a + Math.PI / 2);
            c.fillStyle = '#2b1e08'; c.font = 'bold 15px monospace'; c.fillText(String(n), 0, 0); c.restore();
          }
        }
        // knob
        gr = c.createRadialGradient(-10, -12, 4, 0, 0, R - 40);
        gr.addColorStop(0, '#59503c'); gr.addColorStop(1, '#1d1a12');
        c.fillStyle = gr; c.beginPath(); c.arc(0, 0, R - 52, 0, TAU); c.fill();
        c.strokeStyle = '#c9923a'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#c9923a'; c.beginPath(); c.arc(0, -(R - 66), 4, 0, TAU); c.fill();
        c.restore();
        // index pointer at top
        c.fillStyle = flashSet > 0 ? '#3ddc84' : '#ff4d5a';
        c.beginPath(); c.moveTo(CX, CY - R - 2); c.lineTo(CX - 9, CY - R - 20); c.lineTo(CX + 9, CY - R - 20); c.fill();
        // current number readout
        c.fillStyle = '#031008'; c.fillRect(CX - 28, CY - 12, 56, 24); c.strokeStyle = '#1d3a28'; c.strokeRect(CX - 28, CY - 12, 56, 24);
        c.fillStyle = '#59ff9a'; c.font = 'bold 18px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(Math.round(wrap100(pos)) % 100).padStart(2, '0'), CX, CY + 1);

        // right panel
        const PX = 380;
        c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        c.fillStyle = '#8f8a7a'; c.font = '12px monospace'; c.fillText('COMBINATION', PX, 44);
        for (let i = 0; i < 3; i++) {
          const y = 62 + i * 52, done = i < stage, cur = i === stage;
          c.fillStyle = cur ? 'rgba(255,179,71,.14)' : 'rgba(255,255,255,.04)';
          c.fillRect(PX, y, 190, 42);
          c.strokeStyle = cur ? '#ffb347' : done ? '#3ddc84' : '#3a3322'; c.lineWidth = cur ? 2 : 1; c.strokeRect(PX, y, 190, 42);
          c.fillStyle = done ? '#3ddc84' : '#f1e3c2'; c.font = 'bold 24px monospace';
          c.fillText(done ? String(nums[i]).padStart(2, '0') : '--', PX + 14, y + 29);
          c.font = '14px monospace'; c.fillStyle = cur ? '#ffb347' : '#8f8a7a';
          c.fillText(DIRS[i] > 0 ? 'RIGHT ↻' : 'LEFT ↺', PX + 70, y + 27);
          if (done) { c.fillStyle = '#3ddc84'; c.font = 'bold 20px monospace'; c.fillText('✓', PX + 164, y + 28); }
        }
        // proximity meter (stethoscope)
        c.fillStyle = '#8f8a7a'; c.font = '12px monospace';
        if (steto) {
          c.fillText('STETHOSCOPE', PX, 236);
          c.fillStyle = '#000'; c.fillRect(PX, 244, 190, 16);
          const mg = c.createLinearGradient(PX, 0, PX + 190, 0); mg.addColorStop(0, '#3a6a8a'); mg.addColorStop(.7, '#ffb347'); mg.addColorStop(1, '#3ddc84');
          c.fillStyle = mg; c.fillRect(PX + 1, 245, 188 * meter, 14);
          c.strokeStyle = '#6b5126'; c.strokeRect(PX, 244, 190, 16);
        } else c.fillText('(no stethoscope: use your ears)', PX, 244);
        // turn direction hint
        c.fillStyle = resetFlash > 0 ? '#ff4d5a' : '#f1e3c2'; c.font = '14px monospace';
        c.fillText(resetFlash > 0 ? 'WRONG WAY - RESTART' : 'Now turn ' + (DIRS[stage] > 0 ? 'RIGHT (clockwise)' : 'LEFT (counter-cw)'), PX, 300);
      }
    });
  },
};
