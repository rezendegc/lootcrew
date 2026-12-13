// Glass cutter: trace the ring from the start knob. Stay in the band, don't go too fast, or it cracks.
import { run, clamp, rnd } from './_util.js';

const DEF = { id: 'glass', title: 'Cut the glass' };
const TAU = Math.PI * 2;
const A0 = -Math.PI / 2;

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      const d = g.d;
      const W = 600, H = 340, CX = 300, CY = 172, R = 118;
      const bw = 24 - 3 * (d - 1);               // band half-width px (24 .. 12)
      const vmax = 330 - 30 * (d - 1);            // px/s speed limit
      const { c, cv, pt } = g.canvas(W, H);
      cv.style.cursor = 'crosshair';
      let down = false, mouse = { x: CX, y: CY - R }, lastA = 0, dir = 0, prog = 0, cutMax = 0, stress = 0;
      let speed = 0, lastM = null, cracks = [], crackT = 0, cutSnd = 0, sparks = [], inBand = true, tooFast = false;
      g.hint('Hold the cutter on the knob and trace the ring slowly. Stay in the band.');
      g.setTimer(36 - 2 * d);
      g.debug(() => ({ CX, CY, R, bw, vmax }));

      const headAngle = () => A0 + (dir || 1) * cutMax;
      const headPos = () => ({ x: CX + Math.cos(headAngle()) * R, y: CY + Math.sin(headAngle()) * R });

      g.on(cv, 'pointerdown', e => {
        const p = pt(e), h = headPos();
        if (Math.hypot(p.x - h.x, p.y - h.y) > 36) return;
        down = true; mouse = p; lastM = p; lastA = Math.atan2(p.y - CY, p.x - CX);
        try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        g.sfx('ui_click');
      });
      g.on(cv, 'pointermove', e => { if (!down) return; mouse = pt(e); });
      const up = () => { down = false; speed = 0; lastM = null; };
      g.on(window, 'pointerup', up); g.on(cv, 'pointercancel', up);

      g.loop((dt, t) => {
        if (down) {
          const m = mouse;
          if (lastM) {
            const inst = Math.hypot(m.x - lastM.x, m.y - lastM.y) / Math.max(dt, 0.001);
            speed += (inst - speed) * Math.min(1, dt * 10);
          }
          lastM = { x: m.x, y: m.y };
          const r = Math.hypot(m.x - CX, m.y - CY);
          inBand = Math.abs(r - R) <= bw;
          tooFast = speed > vmax;
          // progress along the ring
          const a = Math.atan2(m.y - CY, m.x - CX);
          let da = a - lastA;
          while (da > Math.PI) da -= TAU;
          while (da < -Math.PI) da += TAU;
          lastA = a;
          if (inBand) {
            if (!dir && Math.abs(da) > 0.004 && cutMax < 0.05) dir = da > 0 ? 1 : -1;
            if (dir) {
              prog = clamp(prog + da * dir, 0, TAU);
              if (prog > cutMax + 0.0001) {
                // only count if the head is not hugely ahead of the pointer
                cutMax = prog;
                cutSnd -= dt;
                if (cutSnd <= 0) { g.sfx('glass_cut'); cutSnd = 0.28; }
                if (Math.random() < 0.6) sparks.push({ x: m.x, y: m.y, vx: rnd(-60, 60), vy: rnd(-90, -10), l: 0.4 });
              }
            }
          }
          let rate = 0;
          if (!inBand) rate += 150;
          if (tooFast) rate += 90 + 140 * (speed / vmax - 1);
          if (rate > 0) {
            stress += rate * dt;
            crackT -= dt;
            if (crackT <= 0 && stress > 20) { crackT = 0.09; cracks.push({ x: m.x, y: m.y, a: rnd(0, TAU), l: rnd(18, 40), s: Math.random() }); }
          } else stress = Math.max(0, stress - 55 * dt);
          if (stress >= 100) { stress = 100; g.sfx('glass_break'); g.lose(); return; }
          if (cutMax >= TAU - 0.12) { cutMax = TAU; g.sfx('glass_break'); g.win(); return; }
        } else { inBand = true; tooFast = false; stress = Math.max(0, stress - 30 * dt); }
        sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; s.l -= dt; });
        sparks = sparks.filter(s => s.l > 0);
        draw(t);
      });

      function draw(t) {
        c.clearRect(0, 0, W, H);
        // wall + glass pane
        c.fillStyle = '#0a0f1c'; c.fillRect(0, 0, W, H);
        let gr = c.createLinearGradient(40, 0, 560, H);
        gr.addColorStop(0, 'rgba(120,190,255,.20)'); gr.addColorStop(.5, 'rgba(160,220,255,.10)'); gr.addColorStop(1, 'rgba(120,190,255,.22)');
        c.fillStyle = gr; c.fillRect(100, 10, 400, H - 20);
        c.strokeStyle = 'rgba(180,225,255,.5)'; c.lineWidth = 2; c.strokeRect(100, 10, 400, H - 20);
        c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 14;
        c.beginPath(); c.moveTo(130, 20); c.lineTo(250, 10); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(150, 60); c.lineTo(250, 14); c.stroke();
        // display item behind (hint of loot)
        c.fillStyle = 'rgba(255,200,90,.10)'; c.beginPath(); c.arc(CX, CY, R - 20, 0, TAU); c.fill();
        // band
        c.beginPath(); c.arc(CX, CY, R + bw, 0, TAU); c.arc(CX, CY, R - bw, 0, TAU, true);
        c.fillStyle = down && !inBand ? 'rgba(255,77,90,.28)' : 'rgba(255,190,80,.16)'; c.fill();
        c.strokeStyle = 'rgba(255,190,80,.6)'; c.lineWidth = 1.5;
        c.beginPath(); c.arc(CX, CY, R + bw, 0, TAU); c.stroke(); c.beginPath(); c.arc(CX, CY, R - bw, 0, TAU); c.stroke();
        c.setLineDash([4, 8]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1;
        c.beginPath(); c.arc(CX, CY, R, 0, TAU); c.stroke(); c.setLineDash([]);
        // cut line
        if (cutMax > 0) {
          c.save(); c.lineCap = 'round';
          c.strokeStyle = '#eaf7ff'; c.lineWidth = 3; c.shadowColor = '#bfe6ff'; c.shadowBlur = 8;
          c.beginPath(); const a1 = A0, a2 = A0 + (dir || 1) * cutMax;
          c.arc(CX, CY, R, a1, a2, dir < 0); c.stroke(); c.restore();
        }
        // cracks
        c.strokeStyle = 'rgba(235,248,255,.85)'; c.lineWidth = 1.3;
        cracks.forEach(k => {
          const len = k.l * (0.5 + stress / 60);
          c.beginPath(); c.moveTo(k.x, k.y);
          let x = k.x, y = k.y, a = k.a;
          for (let i = 1; i <= 4; i++) { a += (Math.sin(k.s * 20 + i * 3)) * 0.5; x += Math.cos(a) * len / 4; y += Math.sin(a) * len / 4; c.lineTo(x, y); }
          c.stroke();
        });
        // start knob / head
        const h = headPos();
        if (!down) {
          c.fillStyle = 'rgba(255,179,71,' + (0.5 + 0.4 * Math.sin(t * 5)) + ')'; c.beginPath(); c.arc(h.x, h.y, 16, 0, TAU); c.fill();
          c.strokeStyle = '#ffb347'; c.lineWidth = 2; c.stroke();
          c.fillStyle = '#05070d'; c.font = 'bold 11px monospace'; c.textAlign = 'center'; c.fillText(cutMax > 0 ? 'RESUME' : 'START', h.x, h.y + 3);
        } else {
          c.fillStyle = '#9aa3b8'; c.beginPath(); c.arc(mouse.x, mouse.y, 7, 0, TAU); c.fill();
          c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(mouse.x, mouse.y, 3, 0, TAU); c.fill();
        }
        sparks.forEach(s => { c.fillStyle = 'rgba(255,240,200,' + clamp(s.l * 2.5, 0, 1) + ')'; c.fillRect(s.x, s.y, 2, 2); });
        // gauges (left: speed, right: crack stress)
        const gauge = (x, label, v, col, warn) => {
          c.fillStyle = '#8f8a7a'; c.font = '11px monospace'; c.textAlign = 'center'; c.fillText(label, x, 22);
          c.fillStyle = '#000'; c.fillRect(x - 11, 30, 22, 270);
          c.fillStyle = warn ? '#ff4d5a' : col; const hh = 268 * clamp(v, 0, 1); c.fillRect(x - 10, 299 - hh, 20, hh);
          c.strokeStyle = '#6b5126'; c.strokeRect(x - 11, 30, 22, 270);
        };
        gauge(50, 'SPEED', speed / (vmax * 1.5), '#ffb347', tooFast);
        c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(36, 299 - 268 / 1.5); c.lineTo(64, 299 - 268 / 1.5); c.stroke();
        gauge(550, 'CRACK', stress / 100, '#8fd3ff', stress > 60);
        c.fillStyle = '#8f8a7a'; c.font = '12px monospace'; c.textAlign = 'center';
        c.fillText(Math.round(cutMax / TAU * 100) + '% CUT', CX, H - 6);
      }
    });
  },
};
