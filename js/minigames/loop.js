// Loop the camera feed: footage scans, then drag IN / OUT onto a person-free gap of the target length.
import { run, injectStyle, clamp, rnd, shuffle } from './_util.js';

const DEF = { id: 'loop', title: 'Loop the camera feed' };

const CSS = `
.mg-loop .lp-col{display:flex;flex-direction:column;align-items:center;gap:8px}
.mg-loop .lp-row{display:flex;gap:14px;align-items:center;width:600px;justify-content:space-between}
.mg-loop .lp-info{font-size:14px;color:#f1e3c2;flex:1;min-height:20px}
.mg-loop .lp-info.bad{color:#ff6b78}
`;

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      injectStyle('loop', CSS);
      const d = g.d;
      const L = 3.2 + 0.5 * d;             // target length
      const tol = 0.8 - 0.1 * d;           // allowed +-
      const MARGIN = 0.12;
      const P = [4, 5, 5, 6, 6][d - 1];

      // ---- generate footage: persons separated by gaps; at least one gap is long enough ----
      const minValid = L - tol + 2 * MARGIN;
      const gaps = [];
      const validIdx = Math.floor(Math.random() * (P + 1));
      for (let i = 0; i <= P; i++) {
        if (i === validIdx) gaps.push(L + 2 * tol + 2 * MARGIN + rnd(0.2, 0.8));
        else gaps.push(i === 0 || i === P ? rnd(0.5, 1.5) : rnd(0.7, Math.max(0.9, minValid - 0.3)));
      }
      const persons = [];
      let tt = 0;
      for (let i = 0; i < P; i++) {
        tt += gaps[i];
        const dur = rnd(1.7, 3.1);
        persons.push({ a: tt, b: tt + dur, dir: Math.random() < 0.5 ? 1 : -1, lane: Math.random(), phase: rnd(0, 6), hat: Math.random() < 0.4 });
        tt += dur;
      }
      const D = tt + gaps[P];
      const SCAN = 8;

      const W = 600, H = 312, X0 = 20, X1 = 580, pps = (X1 - X0) / D;
      const SC_H = 190, TL_Y = 232, TL_H = 40;
      const { c, cv, pt } = g.canvas(W, H);
      const row = g.el('div', 'lp-row');
      const info = g.el('div', 'lp-info', row);
      const btn = g.el('button', 'mg-btn', row, 'Loop it');
      btn.type = 'button'; btn.tabIndex = -1;
      // place canvas + row in a column
      const col = g.el('div', 'lp-col'); col.appendChild(cv); col.appendChild(row);
      let tin = 0.6, tout = 0.6 + L * 1.5, scanT = 0, tv = 0, attempts = 3, drag = null, dragOff = 0, shake = 0, locked = false, noise = 0;
      g.hint('Drag IN / OUT onto a person-free gap that matches the target length.');
      info.textContent = 'TARGET ' + L.toFixed(1) + 's ±' + tol.toFixed(1) + '  |  ' + attempts + ' tries';
      g.setTimer(70 - 6 * d);
      g.debug(() => ({ persons, L, tol, D, scanT, tin, tout, set: (a, b) => { tin = a; tout = b; } }));

      const tx = t => X0 + t * pps, xt = x => (x - X0) / pps;
      const overlaps = () => persons.some(p => tin < p.b + MARGIN && tout > p.a - MARGIN);

      g.on(cv, 'pointerdown', e => {
        if (locked) return;
        const p = pt(e);
        if (p.y < TL_Y - 30) return;
        const a = tx(tin), b = tx(tout);
        const da = Math.abs(p.x - a), db = Math.abs(p.x - b);
        if (Math.min(da, db) < 12) drag = da <= db ? 'in' : 'out';
        else if (p.x > a && p.x < b) { drag = 'body'; dragOff = xt(p.x) - tin; }
        else { drag = Math.abs(p.x - a) < Math.abs(p.x - b) ? 'in' : 'out'; applyDrag(p.x); }
        try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        g.sfx('ui_click');
      });
      g.on(cv, 'pointermove', e => { if (drag) applyDrag(pt(e).x); });
      const up = () => { drag = null; };
      g.on(window, 'pointerup', up); g.on(cv, 'pointercancel', up);
      function applyDrag(x) {
        const t = clamp(xt(x), 0, D);
        if (drag === 'in') tin = clamp(t, 0, tout - 0.2);
        else if (drag === 'out') tout = clamp(t, tin + 0.2, D);
        else if (drag === 'body') { const len = tout - tin; tin = clamp(t - dragOff, 0, D - len); tout = tin + len; }
      }
      g.on(btn, 'click', () => submit());
      g.onKey(e => {
        if (e.key === 'Enter') { submit(); return true; }
        const s = e.shiftKey ? -1 : 1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          const dv = (e.key === 'ArrowRight' ? 0.05 : -0.05);
          if (e.shiftKey) tin = clamp(tin + dv, 0, tout - 0.2); else tout = clamp(tout + dv, tin + 0.2, D);
          return true;
        }
        return s ? false : false;
      });

      function submit() {
        if (locked || g.over) return;
        const len = tout - tin;
        let why = '';
        if (overlaps()) why = 'Someone is in the clip!';
        else if (Math.abs(len - L) > tol) why = len < L ? 'Loop too short (' + len.toFixed(1) + 's)' : 'Loop too long (' + len.toFixed(1) + 's)';
        if (!why) {
          locked = true; g.sfx('zap'); info.textContent = 'LOOP ACTIVE — feed replaced';
          g.win(); return;
        }
        attempts--; shake = 0.35; g.sfx('keypad_err');
        info.classList.add('bad');
        info.textContent = why + '  |  ' + attempts + ' tries';
        g.timeout(() => info.classList.remove('bad'), 1200);
        if (attempts <= 0) { locked = true; g.timeout(() => g.lose(), 300); }
      }

      g.loop((dt, t) => {
        if (scanT < D) {
          scanT = Math.min(D, scanT + dt * D / SCAN); tv = scanT;
          if (scanT >= D) { g.sfx('ui_click'); }
        } else {
          tv += dt;
          if (tv > tout || tv < tin) tv = tin;
        }
        shake = Math.max(0, shake - dt); noise = (noise + dt * 60) % 1000;
        draw(t);
      });

      // ------------------------------------------------------------------ drawing
      function drawPerson(p, tv, t) {
        const u = (tv - p.a) / (p.b - p.a);
        if (u < 0 || u > 1) return;
        const x = p.dir > 0 ? -40 + u * 680 : 640 - u * 680;
        const s = 0.85 + p.lane * 0.3, base = 160 + p.lane * 22;
        const w = Math.sin((tv + p.phase) * 8) * 9 * s;
        c.save(); c.translate(x, base);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 2, 18 * s, 4 * s, 0, 0, 6.3); c.fill();
        c.strokeStyle = '#010a07'; c.lineWidth = 7 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, -34 * s); c.lineTo(w, 0); c.moveTo(0, -34 * s); c.lineTo(-w, 0); c.stroke();
        c.fillStyle = '#010a07';
        c.beginPath(); c.roundRect(-11 * s, -76 * s, 22 * s, 46 * s, 8 * s); c.fill();
        c.beginPath(); c.arc(0, -86 * s, 10 * s, 0, 6.3); c.fill();
        if (p.hat) { c.fillRect(-12 * s, -95 * s, 24 * s, 4 * s); c.fillRect(-7 * s, -102 * s, 14 * s, 8 * s); }
        c.strokeStyle = 'rgba(125,255,192,.45)'; c.lineWidth = 1.2;
        c.beginPath(); c.roundRect(-11 * s, -76 * s, 22 * s, 46 * s, 8 * s); c.stroke();
        c.beginPath(); c.arc(0, -86 * s, 10 * s, 0, 6.3); c.stroke();
        c.restore();
      }

      function drawScene(t) {
        c.save();
        c.beginPath(); c.rect(0, 0, W, SC_H); c.clip();
        let gr = c.createLinearGradient(0, 0, 0, SC_H);
        gr.addColorStop(0, '#0f2f26'); gr.addColorStop(1, '#0a1f19');
        c.fillStyle = gr; c.fillRect(0, 0, W, SC_H);
        // back wall panels + doors
        c.fillStyle = '#0c2820'; c.fillRect(0, 20, W, 120);
        c.strokeStyle = '#1b5444'; c.lineWidth = 1.5;
        for (let x = 40; x < W; x += 140) { c.strokeRect(x, 40, 90, 100); }
        c.fillStyle = '#071a14'; c.fillRect(250, 36, 70, 104); c.strokeStyle = '#2a7a62'; c.strokeRect(250, 36, 70, 104);
        c.fillStyle = '#2a7a62'; c.fillRect(306, 90, 5, 10);
        // plant
        c.fillStyle = '#0b3a2a'; c.beginPath(); c.arc(520, 108, 18, 0, 6.3); c.arc(534, 118, 14, 0, 6.3); c.arc(506, 120, 13, 0, 6.3); c.fill();
        c.fillStyle = '#16372f'; c.fillRect(512, 126, 16, 16);
        // floor
        gr = c.createLinearGradient(0, 140, 0, SC_H); gr.addColorStop(0, '#0a241d'); gr.addColorStop(1, '#13392e');
        c.fillStyle = gr; c.fillRect(0, 140, W, SC_H - 140);
        c.strokeStyle = 'rgba(80,200,160,.12)';
        for (let i = -6; i < 14; i++) { c.beginPath(); c.moveTo(300 + (i - 4) * 14, 140); c.lineTo(300 + (i - 4) * 90, SC_H); c.stroke(); }
        // ceiling light flicker
        c.fillStyle = 'rgba(160,255,220,' + (0.10 + 0.03 * Math.sin(t * 30)) + ')'; c.fillRect(0, 0, W, 20);
        // people
        const order = persons.slice().sort((a, b) => a.lane - b.lane);
        order.forEach(p => drawPerson(p, tv, t));
        // camera effects
        c.fillStyle = 'rgba(0,0,0,.18)';
        for (let y = 0; y < SC_H; y += 3) c.fillRect(0, y, W, 1);
        for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(160,255,220,' + Math.random() * 0.06 + ')'; c.fillRect(Math.random() * W, Math.random() * SC_H, 2, 1); }
        gr = c.createRadialGradient(W / 2, SC_H / 2, 90, W / 2, SC_H / 2, 360); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.65)');
        c.fillStyle = gr; c.fillRect(0, 0, W, SC_H);
        c.restore();
        // OSD
        c.font = '13px monospace'; c.textAlign = 'left';
        c.fillStyle = '#9dffd5';
        const mm = String(Math.floor(tv / 60)).padStart(2, '0'), ss = (tv % 60).toFixed(1).padStart(4, '0');
        c.fillText('CAM 03  LOBBY  00:' + mm + ':' + ss, 14, 18);
        const scanning = scanT < D;
        if (scanning || Math.floor(t * 2) % 2 === 0) { c.fillStyle = '#ff4d5a'; c.beginPath(); c.arc(W - 70, 14, 5, 0, 6.3); c.fill(); }
        c.fillStyle = '#9dffd5'; c.textAlign = 'right';
        c.fillText(scanning ? 'SCANNING ' + Math.round(scanT / D * 100) + '%' : 'LOOP PREVIEW', W - 14, 18);
        c.strokeStyle = '#3a2f18'; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, SC_H - 2);
      }

      function draw(t) {
        c.clearRect(0, 0, W, H);
        const sx = shake > 0 ? (Math.random() - 0.5) * 8 : 0;
        c.save(); c.translate(sx, 0);
        drawScene(t);
        // timeline
        c.fillStyle = '#05080f'; c.fillRect(X0 - 6, TL_Y - 28, X1 - X0 + 12, TL_H + 52);
        // ruler
        c.font = '11px monospace'; c.textAlign = 'center'; c.fillStyle = '#8f8a7a'; c.strokeStyle = '#3a3322'; c.lineWidth = 1;
        for (let s = 0; s <= D; s += 5) { c.beginPath(); c.moveTo(tx(s), TL_Y - 4); c.lineTo(tx(s), TL_Y); c.stroke(); c.fillText(s + 's', tx(s), TL_Y - 8); }
        // track
        c.fillStyle = '#0f1a2a'; c.fillRect(X0, TL_Y, X1 - X0, TL_H);
        // persons (only scanned part)
        persons.forEach(p => {
          const a = tx(p.a), b = tx(Math.min(p.b, scanT));
          if (scanT > p.a) { c.fillStyle = 'rgba(255,77,90,.55)'; c.fillRect(a, TL_Y + 2, Math.max(0, b - a), TL_H - 4); }
        });
        // unscanned hatch
        if (scanT < D) {
          c.save(); c.beginPath(); c.rect(tx(scanT), TL_Y, X1 - tx(scanT), TL_H); c.clip();
          c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 3;
          for (let x = tx(scanT) - 40; x < X1 + 40; x += 10) { c.beginPath(); c.moveTo(x, TL_Y + TL_H); c.lineTo(x + 30, TL_Y); c.stroke(); }
          c.restore();
        }
        c.strokeStyle = '#3a3322'; c.strokeRect(X0, TL_Y, X1 - X0, TL_H);
        // selected clip
        const len = tout - tin, okLen = Math.abs(len - L) <= tol, hit = overlaps();
        const col = hit ? '255,77,90' : okLen ? '61,220,132' : '255,179,71';
        c.fillStyle = 'rgba(' + col + ',.22)'; c.fillRect(tx(tin), TL_Y - 2, tx(tout) - tx(tin), TL_H + 4);
        c.strokeStyle = 'rgb(' + col + ')'; c.lineWidth = 2; c.strokeRect(tx(tin), TL_Y - 2, tx(tout) - tx(tin), TL_H + 4);
        // handles
        const handle = (x, label) => {
          c.fillStyle = '#ffb347'; c.fillRect(x - 3, TL_Y - 10, 6, TL_H + 20);
          c.beginPath(); c.arc(x, TL_Y + TL_H / 2, 8, 0, 6.3); c.fill();
          c.fillStyle = '#0b0b0b'; c.font = 'bold 10px monospace'; c.textAlign = 'center'; c.fillText(label === 'IN' ? '▶' : '◀', x, TL_Y + TL_H / 2 + 3);
          c.fillStyle = '#ffb347'; c.font = 'bold 11px monospace'; c.fillText(label, x, TL_Y + TL_H + 16);
        };
        handle(tx(tin), 'IN'); handle(tx(tout), 'OUT');
        // length readout
        c.font = 'bold 15px monospace'; c.textAlign = 'center'; c.fillStyle = 'rgb(' + col + ')';
        c.fillText(len.toFixed(2) + 's  (target ' + L.toFixed(1) + 's)', (tx(tin) + tx(tout)) / 2 < 130 ? 130 : Math.min(470, (tx(tin) + tx(tout)) / 2), TL_Y + TL_H + 34);
        // playhead
        c.fillStyle = '#9dffd5'; c.fillRect(tx(tv) - 1, TL_Y - 4, 2, TL_H + 8);
        c.restore();
      }
    });
  },
};
