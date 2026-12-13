// Keypad: enter params.code. 3 wrong tries = fail. With `cracker`: 8 tries with per-digit feedback.
import { run, injectStyle, rint } from './_util.js';

const DEF = { id: 'keypad', title: 'Enter the code' };

const CSS = `
.mg-keypad .kp-wrap{display:flex;gap:26px;align-items:center;justify-content:center;width:100%}
.mg-keypad .kp-pad{display:flex;flex-direction:column;gap:10px;padding:14px;background:linear-gradient(#1b2236,#0c111f);border:1px solid #4a3a1c;border-radius:10px}
.mg-keypad .kp-disp{display:flex;gap:8px;justify-content:center;padding:8px;background:#031008;border:2px solid #1d3a28;border-radius:6px;box-shadow:inset 0 0 14px #000}
.mg-keypad .kp-slot{width:42px;height:54px;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700;color:#59ff9a;text-shadow:0 0 10px #29ff7a;border-bottom:3px solid #1d5a38}
.mg-keypad .kp-disp.bad .kp-slot{color:#ff4d5a;text-shadow:0 0 10px #ff4d5a;border-color:#7a1d28}
.mg-keypad .kp-disp.good .kp-slot{color:#9dffc0;border-color:#3ddc84}
.mg-keypad .kp-grid{display:grid;grid-template-columns:repeat(3,64px);gap:9px}
.mg-keypad .kp-key{height:52px;font:700 24px ui-monospace,Consolas,monospace;color:#f1e3c2;background:linear-gradient(#3a3322,#1a160d);border:1px solid #8a6a30;border-radius:8px;cursor:pointer;box-shadow:0 3px 0 #000;transition:transform .06s,box-shadow .06s,background .1s}
.mg-keypad .kp-key:hover{background:linear-gradient(#4d422b,#241d10)}
.mg-keypad .kp-key:active,.mg-keypad .kp-key.dn{transform:translateY(3px);box-shadow:0 0 0 #000;background:#ffb347;color:#000}
.mg-keypad .kp-key.fn{font-size:16px;color:#ffb347}
.mg-keypad .kp-side{width:210px;display:flex;flex-direction:column;gap:8px}
.mg-keypad .kp-lbl{font-size:12px;letter-spacing:.14em;color:#8f8a7a}
.mg-keypad .kp-pips{display:flex;gap:10px}
.mg-keypad .kp-pip{width:22px;height:22px;border-radius:50%;background:#ffb347;box-shadow:0 0 10px #ffb347;transition:all .25s}
.mg-keypad .kp-pip.off{background:#2a1418;box-shadow:none;border:1px solid #5a2028}
.mg-keypad .kp-hist{display:flex;flex-direction:column;gap:4px}
.mg-keypad .kp-row{display:flex;gap:4px}
.mg-keypad .kp-cell{width:30px;height:26px;display:flex;align-items:center;justify-content:center;font-weight:700;border-radius:4px;background:#222;color:#999}
.mg-keypad .kp-cell.g{background:#1f7a46;color:#fff;box-shadow:0 0 8px #3ddc84}
.mg-keypad .kp-cell.a{background:#a6761b;color:#fff}
.mg-keypad .kp-note{font-size:12px;color:#8f8a7a;line-height:1.4}
`;

function feedback(code, guess) {
  const res = new Array(code.length).fill('x');
  const rest = {};
  for (let i = 0; i < code.length; i++) {
    if (guess[i] === code[i]) res[i] = 'g';
    else rest[code[i]] = (rest[code[i]] || 0) + 1;
  }
  for (let i = 0; i < code.length; i++) {
    if (res[i] === 'g') continue;
    if (rest[guess[i]] > 0) { res[i] = 'a'; rest[guess[i]]--; }
  }
  return res;
}

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      injectStyle('keypad', CSS);
      let code = String((g.params && g.params.code) ?? '').replace(/\D/g, '');
      const hasCode = code.length > 0;
      if (!hasCode) { const L = g.d >= 4 ? 5 : 4; code = ''; for (let i = 0; i < L; i++) code += rint(0, 9); }
      const L = code.length;
      const cracker = g.has('cracker');
      const maxTries = cracker ? 8 : 3;
      let tries = maxTries, entry = '', lock = false;
      g.debug(() => ({ code, tries }));
      g.hint(cracker ? 'Cracker online: green = right spot, amber = wrong spot. 8 tries.' : (hasCode ? 'Type the code. 3 wrong tries and it locks.' : 'No code on hand. 3 tries... good luck.'));
      g.setTimer(cracker ? 75 : 40 + L * 4);

      const wrap = g.el('div', 'kp-wrap');
      const pad = g.el('div', 'kp-pad', wrap);
      const disp = g.el('div', 'kp-disp', pad);
      const slots = [];
      for (let i = 0; i < L; i++) slots.push(g.el('div', 'kp-slot', disp, '_'));
      const grid = g.el('div', 'kp-grid', pad);
      const keyEls = {};
      const mkKey = (label, id, cls) => {
        const b = g.el('button', 'kp-key ' + (cls || ''), grid, label);
        b.type = 'button'; b.tabIndex = -1;
        b.addEventListener('pointerdown', ev => { ev.preventDefault(); press(id); });
        keyEls[id] = b; return b;
      };
      for (let k = 1; k <= 9; k++) mkKey(String(k), String(k));
      mkKey('CLR', 'clr', 'fn'); mkKey('0', '0'); mkKey('ENT', 'ent', 'fn');

      const side = g.el('div', 'kp-side', wrap);
      g.el('div', 'kp-lbl', side, cracker ? 'BRUTE-FORCE UPLINK' : 'ATTEMPTS LEFT');
      const pips = g.el('div', 'kp-pips', side);
      const pipEls = [];
      for (let i = 0; i < maxTries; i++) pipEls.push(g.el('div', 'kp-pip', pips));
      const hist = g.el('div', 'kp-hist', side);
      if (cracker) g.el('div', 'kp-note', side, 'Each digit is tested against the lock.');

      function render() {
        slots.forEach((s, i) => { s.textContent = i < entry.length ? entry[i] : '_'; });
        pipEls.forEach((p, i) => p.classList.toggle('off', i >= tries));
      }
      function flashKey(id) { const b = keyEls[id]; if (!b) return; b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 90); }
      function press(id) {
        if (lock || g.over) return;
        if (id === 'clr') { entry = ''; g.sfx('ui_click'); render(); return; }
        if (id === 'bs') { entry = entry.slice(0, -1); g.sfx('ui_click'); render(); return; }
        if (id === 'ent') { if (entry.length === L) submit(); else g.sfx('keypad_err'); return; }
        if (entry.length >= L) return;
        entry += id; g.sfx('keypad_beep'); render();
        if (entry.length === L) { lock = true; g.timeout(() => { lock = false; submit(); }, 160); }
      }
      function submit() {
        if (entry.length !== L) return;
        if (entry === code) {
          disp.classList.add('good'); g.sfx('keypad_ok'); g.win(); return;
        }
        g.sfx('keypad_err');
        tries--;
        disp.classList.add('bad'); disp.classList.remove('mg-shake'); void disp.offsetWidth; disp.classList.add('mg-shake');
        if (cracker) {
          const fb = feedback(code, entry);
          const row = g.el('div', 'kp-row', hist);
          [...entry].forEach((ch, i) => g.el('div', 'kp-cell ' + (fb[i] === 'x' ? '' : fb[i]), row, ch));
          if (hist.children.length > 8) hist.removeChild(hist.firstChild);
        }
        entry = ''; render();
        if (tries <= 0) { lock = true; g.timeout(() => g.lose(), 250); return; }
        lock = true;
        g.timeout(() => { disp.classList.remove('bad', 'mg-shake'); lock = false; }, 360);
      }
      render();

      g.onKey(e => {
        if (e.key >= '0' && e.key <= '9' && e.key.length === 1) { press(e.key); flashKey(e.key); return true; }
        if (e.key === 'Backspace') { press('bs'); return true; }
        if (e.key === 'Enter') { press('ent'); flashKey('ent'); return true; }
        if (e.key === 'Delete' || e.key.toLowerCase() === 'c') { press('clr'); return true; }
        return false;
      });
    });
  },
};
