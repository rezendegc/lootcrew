// Fuse box: drag each wire from the left to its matching colour on the right.
// From difficulty 4 the loose right-hand terminals swap places (after a blink warning).
import { run, clamp, shuffle, lerp } from './_util.js';

const DEF = { id: 'fuse', title: 'Reconnect the fuse box' };

const COLS = [
  ['#ff4d5a', 'circle'], ['#3b9bff', 'square'], ['#ffd23f', 'tri'], ['#3ddc84', 'diamond'],
  ['#d46bff', 'star'], ['#2ee6d6', 'plus'], ['#ff8a2b', 'hex'],
];

function shape(c, kind, x, y, r) {
  c.beginPath();
  switch (kind) {
    case 'circle': c.arc(x, y, r, 0, 6.3); break;
    case 'square': c.rect(x - r * .8, y - r * .8, r * 1.6, r * 1.6); break;
    case 'tri': c.moveTo(x, y - r); c.lineTo(x + r, y + r * .8); c.lineTo(x - r, y + r * .8); c.closePath(); break;
    case 'diamond': c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); break;
    case 'plus': c.rect(x - r * .35, y - r, r * .7, r * 2); c.rect(x - r, y - r * .35, r * 2, r * .7); break;
    case 'hex': for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); break;
    default: for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
  }
}

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      const d = g.d;
      const n = [4, 4, 5, 6, 7][d - 1];
      const W = 600, H = 340, XL = 74, XR = 526;
      const { c, cv, pt } = g.canvas(W, H);
      const slotY = i => 34 + i * ((H - 68) / (n - 1));
      const ids = shuffle([...Array(n).keys()]);
      const left = ids.map((id, i) => ({ id, y: slotY(i), done: false }));
      const rightIds = shuffle(ids);
      const right = rightIds.map((id, i) => ({ id, y: slotY(i), ty: slotY(i), slot: i, done: false, blink: 0, bad: 0 }));
      const rightOf = id => right.find(r => r.id === id);
      let held = null, mouse = { x: 0, y: 0 }, connected = 0, swapT = d >= 4 ? (d === 4 ? 6 : 4.2) : 1e9, pending = null;
      g.hint('Drag each wire to the matching colour & symbol.');
      g.setTimer(10 + 3 * n);
      g.debug(() => ({ left, right, XL, XR, n }));

      g.on(cv, 'pointerdown', e => {
        const p = pt(e);
        const hit = left.find(l => !l.done && Math.hypot(p.x - XL, p.y - l.y) < 26);
        if (!hit) return;
        held = hit; mouse = p; g.sfx('ui_click');
        try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      });
      g.on(cv, 'pointermove', e => { if (held) mouse = pt(e); });
      const release = e => {
        if (!held) return;
        const p = e && e.clientX != null ? pt(e) : mouse;
        const tgt = right.find(r => !r.done && Math.hypot(p.x - XR, p.y - r.y) < 28);
        if (tgt) {
          if (tgt.id === held.id) {
            held.done = true; tgt.done = true; connected++;
            g.sfx('keypad_beep');
            if (connected >= n) { g.sfx('lock_open'); g.win(); }
          } else { tgt.bad = 1; g.sfx('zap'); g.addTime(-2.5); }
        }
        held = null;
      };
      g.on(window, 'pointerup', release);
      g.on(cv, 'pointercancel', () => { held = null; });

      g.loop((dt, t) => {
        // drifting terminals
        swapT -= dt;
        if (!pending && swapT <= 0) {
          const free = right.filter(r => !r.done);
          if (free.length >= 2) {
            const [a, b] = shuffle(free);
            pending = { a, b, t: 0.8 }; a.blink = b.blink = 1;
          }
          swapT = d === 4 ? 6 : 4.2;
        }
        if (pending) {
          pending.t -= dt;
          if (pending.t <= 0) {
            const { a, b } = pending;
            [a.ty, b.ty] = [b.ty, a.ty]; a.blink = b.blink = 0; pending = null;
          }
        }
        right.forEach(r => { r.y += (r.ty - r.y) * Math.min(1, dt * 12); r.bad = Math.max(0, r.bad - dt * 3); });
        draw(t);
      });

      function wirePath(x1, y1, x2, y2) {
        const mx = (x2 - x1) * 0.5;
        c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(x1 + mx, y1 + 8, x2 - mx, y2 - 8, x2, y2);
      }
      function draw(t) {
        c.clearRect(0, 0, W, H);
        // panel plates
        c.fillStyle = '#10182b'; c.fillRect(0, 0, 120, H); c.fillRect(W - 120, 0, 120, H);
        c.strokeStyle = '#6b5126'; c.lineWidth = 2; c.strokeRect(1, 1, 119, H - 2); c.strokeRect(W - 119, 1, 118, H - 2);
        c.fillStyle = '#05070d'; c.fillRect(121, 0, W - 242, H);
        // screws
        [[10, 10], [110, 10], [10, H - 10], [110, H - 10], [W - 110, 10], [W - 10, 10], [W - 110, H - 10], [W - 10, H - 10]].forEach(([x, y]) => { c.fillStyle = '#3a3f4f'; c.beginPath(); c.arc(x, y, 4, 0, 6.3); c.fill(); });
        // connected wires
        left.forEach(l => {
          if (!l.done) return;
          const r = rightOf(l.id), col = COLS[l.id][0];
          c.save(); c.lineCap = 'round';
          wirePath(XL, l.y, XR, r.y); c.strokeStyle = '#000'; c.lineWidth = 11; c.globalAlpha = .6; c.stroke(); c.globalAlpha = 1;
          wirePath(XL, l.y, XR, r.y); c.strokeStyle = col; c.lineWidth = 7; c.shadowColor = col; c.shadowBlur = 14; c.stroke();
          c.restore();
        });
        // held wire
        if (held) {
          const col = COLS[held.id][0];
          c.save(); c.lineCap = 'round';
          wirePath(XL, held.y, mouse.x, mouse.y); c.strokeStyle = '#000'; c.lineWidth = 11; c.globalAlpha = .6; c.stroke(); c.globalAlpha = 1;
          wirePath(XL, held.y, mouse.x, mouse.y); c.strokeStyle = col; c.lineWidth = 7; c.stroke();
          c.restore();
          c.fillStyle = col; c.beginPath(); c.arc(mouse.x, mouse.y, 9, 0, 6.3); c.fill();
        }
        // terminals
        const term = (x, y, id, done, extra) => {
          const [col, kind] = COLS[id];
          c.fillStyle = '#1a2036'; c.beginPath(); c.roundRect(x - 26, y - 19, 52, 38, 7); c.fill();
          c.strokeStyle = extra && extra.blink ? (Math.floor(t * 10) % 2 ? '#fff' : '#ffb347') : extra && extra.bad > 0 ? '#ff4d5a' : done ? col : '#6b5126';
          c.lineWidth = extra && (extra.blink || extra.bad > 0) ? 3 : 2; c.stroke();
          c.fillStyle = col; c.globalAlpha = done ? 1 : .95; c.beginPath(); c.arc(x, y, 11, 0, 6.3); c.fill(); c.globalAlpha = 1;
          c.fillStyle = '#000'; shape(c, kind, x, y, 6); c.fill();
        };
        left.forEach(l => term(XL, l.y, l.id, l.done));
        right.forEach(r => term(XR, r.y, r.id, r.done, r));
        // status
        c.fillStyle = '#8f8a7a'; c.font = '12px monospace'; c.textAlign = 'center';
        c.fillText(connected + ' / ' + n + ' CONNECTED', W / 2, 18);
        if (pending) { c.fillStyle = '#ffb347'; c.fillText('⚠ terminals shifting', W / 2, H - 10); }
      }
    });
  },
};
