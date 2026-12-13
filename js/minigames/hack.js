// Hack: watch the node path light up, then repeat it. Rounds, grid size and speed scale with difficulty.
import { run, injectStyle, rint } from './_util.js';

const DEF = { id: 'hack', title: 'Hack the terminal' };

const CSS = `
.mg-hack .hk-wrap{display:flex;flex-direction:column;align-items:center;gap:10px}
.mg-hack .hk-grid{display:grid;gap:10px;padding:14px;background:#050a12;border:1px solid #1d4a3a;border-radius:10px;box-shadow:inset 0 0 30px #000, 0 0 18px #0f4a3a55;background-image:linear-gradient(#0c1a1a22 1px,transparent 1px);background-size:100% 4px}
.mg-hack .hk-node{display:flex;align-items:center;justify-content:center;font:700 18px ui-monospace,Consolas,monospace;color:#2f7a5c;background:#0b1a18;border:2px solid #1d4a3a;border-radius:8px;cursor:pointer;transition:background .08s,box-shadow .08s,color .08s,border-color .08s,transform .08s}
.mg-hack .hk-node.on{background:#27ffa0;color:#02140c;border-color:#b9ffe0;box-shadow:0 0 22px #27ffa0, inset 0 0 12px #fff8;transform:scale(1.06)}
.mg-hack .hk-node.in{background:#ffb347;color:#1a0f00;border-color:#ffe2a8;box-shadow:0 0 18px #ffb347;transform:scale(.94)}
.mg-hack .hk-node.bad{background:#ff4d5a;color:#fff;border-color:#ffb0b6;box-shadow:0 0 22px #ff4d5a}
.mg-hack .hk-node.dim{cursor:default}
.mg-hack .hk-stat{display:flex;gap:22px;font-size:14px;letter-spacing:.1em;color:#8f8a7a}
.mg-hack .hk-stat b{color:#27ffa0}
.mg-hack .hk-live{color:#ff6b78}
`;

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      injectStyle('hack', CSS);
      const d = g.d;
      const gs = d <= 3 ? 3 : 4;
      const rounds = [3, 3, 4, 4, 5][d - 1];
      const startLen = d >= 4 ? 4 : 3;
      const step = 520 - 50 * d;           // ms per node in playback
      let lives = d <= 2 ? 1 : 0;           // retries allowed
      let round = 0, seq = [], inp = 0, phase = 'show';
      const cell = gs === 3 ? 84 : 66;

      const wrap = g.el('div', 'hk-wrap');
      const grid = g.el('div', 'hk-grid', wrap);
      grid.style.gridTemplateColumns = `repeat(${gs}, ${cell}px)`;
      grid.style.gridAutoRows = cell + 'px';
      const stat = g.el('div', 'hk-stat', wrap);
      const sRound = g.el('span', '', stat), sLives = g.el('span', 'hk-live', stat), sPhase = g.el('span', '', stat);
      const nodes = [];
      for (let i = 0; i < gs * gs; i++) {
        const n = g.el('div', 'hk-node dim', grid, (rint(16, 255)).toString(16).toUpperCase().padStart(2, '0'));
        n.addEventListener('pointerdown', ev => { ev.preventDefault(); press(i); });
        nodes.push(n);
      }
      const status = () => {
        sRound.innerHTML = 'NODE PATH <b>' + (round + 1) + '/' + rounds + '</b>';
        sLives.textContent = lives > 0 ? '●'.repeat(lives) + ' retry' : '';
        sPhase.textContent = phase === 'show' ? 'WATCH...' : 'REPEAT';
      };
      const light = (i, cls, ms) => { nodes[i].classList.add(cls); g.timeout(() => nodes[i].classList.remove(cls), ms); };

      function newPath() {
        const L = startLen + round;
        seq = []; let prev = -1;
        for (let k = 0; k < L; k++) { let v; do { v = rint(0, gs * gs - 1); } while (v === prev); seq.push(v); prev = v; }
      }
      function play() {
        phase = 'show'; inp = 0; g.setTimer(null); status();
        nodes.forEach(n => n.classList.add('dim'));
        g.hint('Watch the path.');
        seq.forEach((v, k) => {
          g.timeout(() => { light(v, 'on', step * 0.75); g.sfx('keypad_beep'); }, 650 + k * step);
        });
        g.timeout(() => {
          phase = 'input'; inp = 0; status();
          nodes.forEach(n => n.classList.remove('dim'));
          g.hint('Repeat the path in order.');
          g.setTimer(4 + seq.length * 1.0);
        }, 650 + seq.length * step + 120);
      }
      function press(i) {
        if (phase !== 'input' || g.over) return;
        if (i === seq[inp]) {
          light(i, 'in', 160); g.sfx('keypad_beep'); inp++;
          if (inp >= seq.length) {
            phase = 'done'; round++;
            if (round >= rounds) { g.sfx('keypad_ok'); g.win(); return; }
            g.sfx('keypad_ok'); g.setTimer(null);
            g.hint('Path accepted. Next...');
            g.timeout(() => { newPath(); play(); }, 600);
          }
        } else {
          g.sfx('keypad_err'); light(i, 'bad', 350);
          lives--;
          phase = 'done'; g.setTimer(null);
          if (lives < 0) { g.timeout(() => g.lose(), 250); return; }
          g.hint('Wrong node! Replaying the path...'); status();
          g.timeout(() => play(), 900);
        }
      }
      newPath(); play();
      g.debug(() => ({ seq, phase }));
      // when time runs out during input -> fail (default)
    });
  },
};
