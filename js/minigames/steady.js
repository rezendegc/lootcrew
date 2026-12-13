// Butter fingers: carry the jewel through the winding corridor without touching the walls.
import { run, clamp, rnd } from './_util.js';

const DEF = { id: 'steady', title: 'Steady hands' };
const TAU = Math.PI * 2;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map(i => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
}

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      const d = g.d;
      const gloves = g.has('gloves');
      const hw = [31, 27, 23, 20, 17][d - 1] * (gloves ? 1.4 : 1);
      const jr = 8;
      let lives = (d <= 2 ? 3 : d <= 4 ? 2 : 1) + (gloves ? 1 : 0);
      const maxLives = lives;
      const W = 600, H = 340;
      const { c, cv, pt } = g.canvas(W, H);

      // waypoints
      const k = d + 4;
      const wp = [];
      let y = rnd(110, 230);
      for (let i = 0; i < k; i++) {
        const x = 46 + (W - 92) * i / (k - 1);
        if (i > 0 && i < k - 1) { let ny; do { ny = rnd(50, H - 50); } while (Math.abs(ny - y) < 70); y = ny; }
        else if (i === k - 1) { let ny; do { ny = rnd(60, H - 60); } while (Math.abs(ny - y) < 40); y = ny; }
        wp.push([x, y]);
      }
      const pts = [];
      const ext = [[wp[0][0] - 40, wp[0][1]], ...wp, [wp[k - 1][0] + 40, wp[k - 1][1]]];
      for (let i = 1; i < ext.length - 2; i++) {
        for (let s = 0; s < 24; s++) pts.push(catmull(ext[i - 1], ext[i], ext[i + 1], ext[i + 2], s / 24));
      }
      pts.push(wp[k - 1]);
      const start = pts[0], goal = pts[pts.length - 1];

      const clearance = (x, yy) => {
        let best = 1e9;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const l2 = dx * dx + dy * dy || 1;
          const t = clamp(((x - a[0]) * dx + (yy - a[1]) * dy) / l2, 0, 1);
          const dd = Math.hypot(x - (a[0] + dx * t), yy - (a[1] + dy * t));
          if (dd < best) best = dd;
        }
        return best - (hw - jr);   // > 0 means the jewel touches a wall
      };

      let jx = start[0], jy = start[1], holding = false, off = [0, 0], tx = jx, ty = jy, near = 0, flashRed = 0, shake = 0, dropT = 0;
      g.hint('Grab the jewel and carry it to the gold pad. Touch a wall and it’s a strike.');
      g.setTimer(50 - 4 * d);
      g.debug(() => ({ pts, hw }));

      g.on(cv, 'pointerdown', e => {
        const p = pt(e);
        if (Math.hypot(p.x - jx, p.y - jy) > 24) return;
        holding = true; off = [jx - p.x, jy - p.y]; tx = jx; ty = jy;
        cv.style.cursor = 'grabbing'; g.sfx('ui_click');
        try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      });
      g.on(cv, 'pointermove', e => { if (holding) { const p = pt(e); tx = p.x + off[0]; ty = p.y + off[1]; } });
      const release = () => { holding = false; cv.style.cursor = 'default'; };
      g.on(window, 'pointerup', release); g.on(cv, 'pointercancel', release);

      function strike() {
        lives--; holding = false; flashRed = 1; shake = 0.35; g.sfx('zap'); cv.style.cursor = 'default';
        jx = start[0]; jy = start[1]; tx = jx; ty = jy;
        if (lives <= 0) g.lose();
      }

      g.loop((dt, t) => {
        if (holding) {
          const dist = Math.hypot(tx - jx, ty - jy), steps = Math.max(1, Math.ceil(dist / 3));
          const sx = jx, sy = jy;
          for (let i = 1; i <= steps; i++) {
            const x = sx + (tx - sx) * i / steps, yy = sy + (ty - sy) * i / steps;
            if (clearance(x, yy) > 0) { jx = x; jy = yy; strike(); break; }
            jx = x; jy = yy;
          }
          if (holding) {
            near = clamp((clearance(jx, jy) + 14) / 14, 0, 1);
            if (Math.hypot(jx - goal[0], jy - goal[1]) < 18) { holding = false; g.sfx('lock_open'); g.win(); return; }
          }
        } else near = Math.max(0, near - dt * 3);
        flashRed = Math.max(0, flashRed - dt * 2.5); shake = Math.max(0, shake - dt);
        draw(t);
      });

      function strokePath(w, style, blur, col) {
        c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.lineWidth = w; c.strokeStyle = style; c.shadowBlur = blur || 0; c.shadowColor = col || 'transparent'; c.stroke(); c.shadowBlur = 0;
      }
      function draw(t) {
        c.clearRect(0, 0, W, H);
        const sx = shake > 0 ? (Math.random() - 0.5) * 10 : 0;
        c.save(); c.translate(sx, 0);
        c.fillStyle = '#0b0f1b'; c.fillRect(0, 0, W, H);
        c.strokeStyle = 'rgba(255,255,255,.03)'; c.lineWidth = 1;
        for (let x = 0; x < W; x += 30) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
        c.lineCap = 'round'; c.lineJoin = 'round';
        const hot = near > 0.05 ? `rgba(255,${Math.round(179 - 110 * near)},${Math.round(71 - 20 * near)},1)` : '#c9923a';
        strokePath(hw * 2 + 8, hot, 6 + near * 18, near > 0.05 ? '#ff4d5a' : '#ffb347');
        strokePath(hw * 2, '#171d31');
        strokePath(hw * 2 - 10, '#1d2540');
        // goal pad & start pad
        c.fillStyle = 'rgba(61,220,132,.25)'; c.beginPath(); c.arc(start[0], start[1], 20, 0, TAU); c.fill();
        const pulse = 0.6 + 0.4 * Math.sin(t * 4);
        c.fillStyle = 'rgba(255,200,80,' + (0.25 + 0.2 * pulse) + ')'; c.beginPath(); c.arc(goal[0], goal[1], 22, 0, TAU); c.fill();
        c.strokeStyle = '#ffb347'; c.lineWidth = 2; c.beginPath(); c.arc(goal[0], goal[1], 18, 0, TAU); c.stroke();
        c.fillStyle = '#ffb347'; c.font = 'bold 11px monospace'; c.textAlign = 'center'; c.fillText('GOAL', goal[0], goal[1] + 4);
        // jewel
        c.save(); c.translate(jx, jy);
        c.shadowColor = '#7fe8ff'; c.shadowBlur = holding ? 18 : 10;
        c.fillStyle = holding ? '#c8f6ff' : '#7fe8ff';
        c.beginPath(); c.moveTo(0, -jr - 2); c.lineTo(jr + 1, -2); c.lineTo(0, jr + 3); c.lineTo(-jr - 1, -2); c.closePath(); c.fill();
        c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-jr - 1, -2); c.lineTo(jr + 1, -2); c.moveTo(0, -jr - 2); c.lineTo(-3, -2); c.lineTo(0, jr + 3); c.moveTo(0, -jr - 2); c.lineTo(3, -2); c.lineTo(0, jr + 3); c.stroke();
        c.restore();
        c.restore();
        // lives
        c.textAlign = 'left'; c.font = '16px monospace';
        for (let i = 0; i < maxLives; i++) { c.fillStyle = i < lives ? '#ff4d5a' : '#3a2428'; c.fillText('♥', 14 + i * 20, 24); }
        if (gloves) { c.fillStyle = '#8f8a7a'; c.font = '11px monospace'; c.fillText('GLOVES ON', 14, 42); }
        if (flashRed > 0) { c.fillStyle = 'rgba(255,60,70,' + flashRed * 0.3 + ')'; c.fillRect(0, 0, W, H); }
      }
    });
  },
};
