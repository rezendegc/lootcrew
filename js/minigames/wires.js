// Wires (KTANE-style): rules decide which single wire to cut. Without the `manual` tool the
// rule card is water-damaged: some letters of the key words are smudged (still deducible).
import { run, injectStyle, clamp, rint, pick, shuffle } from './_util.js';

const DEF = { id: 'wires', title: 'Cut the right wire' };

const HEX = { red: '#e5484d', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e', white: '#f1f5f9', black: '#2b3140' };
const LET = { red: 'R', blue: 'B', yellow: 'Y', green: 'G', white: 'W', black: 'K' };
const ORDS = ['first', 'second', 'third', 'fourth', 'last'];
const DICT = ['red', 'blue', 'yellow', 'green', 'white', 'black', 'striped', ...ORDS];

const CSS = `
.mg-wires .wr-card{width:250px;height:340px;box-sizing:border-box;padding:12px 12px;background:#e9dcb8;color:#2a2112;border-radius:4px;
  font-size:13px;line-height:1.35;box-shadow:0 4px 14px #000a, inset 0 0 30px #8a6a2a55;position:relative;transform:rotate(-1deg);overflow:hidden}
.mg-wires .wr-card h4{margin:0 0 6px;font-size:13px;letter-spacing:.12em;border-bottom:2px solid #2a2112;padding-bottom:3px}
.mg-wires .wr-card ol{margin:0;padding-left:18px}
.mg-wires .wr-card li{margin-bottom:5px}
.mg-wires .wr-card b{font-family:inherit}
.mg-wires .wr-card .sm{letter-spacing:.04em}
.mg-wires .wr-card.dirty::after{content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(circle at 78% 22%,#5a3a1288 0,#5a3a1200 38%),radial-gradient(circle at 20% 70%,#3a2a1c66 0,#3a2a1c00 30%),radial-gradient(circle at 70% 85%,#4a301566 0,#4a301500 35%)}
.mg-wires .wr-card .warn{margin-top:6px;font-size:11px;color:#6b3a1a;font-style:italic}
.mg-wires svg{width:340px;height:340px;background:linear-gradient(#10172a,#0a0e1b);border:1px solid #3a2f18;border-radius:6px}
.mg-wires .wire-hit{cursor:pointer;stroke:transparent;stroke-width:22;fill:none;pointer-events:stroke}
.mg-wires .wire-g:hover .wire-main{filter:drop-shadow(0 0 5px #ffb347);stroke-width:9}
.mg-wires .spark{animation:wr-spark .4s ease-out forwards}
@keyframes wr-spark{from{r:3;opacity:1}to{r:22;opacity:0}}
`;

const K = w => ({ k: w });
const idxOrd = (o, n) => (o === 'last' ? n - 1 : ORDS.indexOf(o));
const cnt = (w, col) => w.filter(x => x.c === col).length;

function makeRule(type, cols, n) {
  const C = pick(cols);
  const ord = pick(['first', 'second', 'third', 'last']);
  switch (type) {
    case 0: return { parts: ['If there are no ', K(C), ' wires, cut the ', K(ord), ' wire.'], test: w => cnt(w, C) === 0, target: () => idxOrd(ord, n) };
    case 1: return { parts: ['If the last wire is ', K(C), ', cut the ', K(ord), ' wire.'], test: w => w[n - 1].c === C, target: () => idxOrd(ord, n) };
    case 2: return { parts: ['If there is more than one ', K(C), ' wire, cut the last ', K(C), ' wire.'], test: w => cnt(w, C) > 1, target: w => { let r = -1; w.forEach((x, i) => { if (x.c === C) r = i; }); return r; } };
    case 3: return { parts: ['If there is exactly one ', K(C), ' wire, cut that wire.'], test: w => cnt(w, C) === 1, target: w => w.findIndex(x => x.c === C) };
    case 4: return { parts: ['If any wire is ', K('striped'), ', cut the first ', K('striped'), ' wire.'], test: w => w.some(x => x.s), target: w => w.findIndex(x => x.s) };
    default: return { parts: ['If the first wire is ', K('striped'), ', cut the last wire.'], test: w => w[0].s, target: () => n - 1 };
  }
}

function generate(d) {
  const n = [4, 4, 5, 5, 6][d - 1];
  const palette = shuffle(['red', 'blue', 'yellow', 'green', 'white', 'black']).slice(0, d <= 2 ? 4 : d <= 4 ? 5 : 6);
  const types = d === 1 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5];
  const m = [2, 3, 3, 4, 4][d - 1];
  let best = null;
  for (let tries = 0; tries < 80; tries++) {
    const wires = [];
    for (let i = 0; i < n; i++) wires.push({ c: pick(palette), s: d > 1 && Math.random() < 0.3 });
    const rules = shuffle(types).slice(0, m).map(t => makeRule(t, palette, n));
    const oord = pick(['first', 'second', 'third', 'last']);
    rules.push({ parts: ['Otherwise, cut the ', K(oord), ' wire.'], test: () => true, target: () => idxOrd(oord, n) });
    const fire = rules.findIndex(r => r.test(wires));
    const target = rules[fire].target(wires);
    if (target < 0 || target >= n) continue;
    best = { wires, rules, fire, target };
    if (fire >= 1 && fire < rules.length - 1) break;
  }
  return best;
}

// Hide a few letters of a keyword while keeping it uniquely identifiable among DICT.
function smudge(word) {
  const hidden = new Set();
  const maxHide = word.length >= 6 ? 3 : word.length >= 4 ? 2 : 1;
  const order = shuffle([...Array(word.length - 1).keys()].map(i => i + 1));
  const matches = h => DICT.filter(o => o.length === word.length && [...o].every((ch, i) => h.has(i) || ch === word[i])).length;
  for (const i of order) {
    if (hidden.size >= maxHide) break;
    const h2 = new Set(hidden); h2.add(i);
    if (matches(h2) === 1) hidden.add(i);
  }
  return [...word].map((ch, i) => (hidden.has(i) ? '▒' : ch)).join('');
}

export default {
  ...DEF,
  open(ctx) {
    return run(ctx, DEF, g => {
      injectStyle('wires', CSS);
      const manual = g.has('manual');
      const { wires, rules, target } = generate(g.d);
      const n = wires.length;
      g.hint(manual ? 'Read the manual, cut the one wire it points to. Top = first.' : 'Manual is water-damaged. Work out the wire. Top = first.');
      g.setTimer(60 - 4 * g.d);
      g.debug(() => ({ target, n, wires }));

      // rule card
      const card = g.el('div', 'wr-card' + (manual ? '' : ' dirty'));
      g.el('h4', '', card, manual ? 'DEFUSAL MANUAL — WIRES' : 'MANUAL (damaged)');
      const ol = g.el('ol', '', card);
      rules.forEach(r => {
        const li = g.el('li', '', ol);
        r.parts.forEach(p => {
          if (typeof p === 'string') li.appendChild(document.createTextNode(p));
          else { const b = g.el('b', manual ? '' : 'sm', li, manual ? p.k : smudge(p.k)); }
        });
      });
      if (!manual) g.el('div', 'warn', card, 'Coffee stains ate some letters. Rules still apply in order, first match wins.');
      else g.el('div', 'warn', card, 'Rules apply in order. First match wins.');

      // wires
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 340 340');
      g.body.appendChild(svg);
      const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; };
      const ys = wires.map((_, i) => 38 + i * (264 / (n - 1)));
      const groups = [];
      wires.forEach((w, i) => {
        const y = ys[i], wob = (Math.random() - 0.5) * 26, wob2 = (Math.random() - 0.5) * 26;
        const d = `M34,${y} C120,${y + wob} 220,${y + wob2} 306,${y}`;
        // terminals
        mk('rect', { x: 14, y: y - 11, width: 22, height: 22, rx: 4, fill: '#2a2f3d', stroke: '#6b5126', 'stroke-width': 2 });
        mk('rect', { x: 304, y: y - 11, width: 22, height: 22, rx: 4, fill: '#2a2f3d', stroke: '#6b5126', 'stroke-width': 2 });
        const t1 = mk('text', { x: 25, y: y + 4, 'text-anchor': 'middle', fill: '#8f8a7a', 'font-size': 12, 'font-family': 'monospace' });
        t1.textContent = String(i + 1);
        const t2 = mk('text', { x: 315, y: y + 4, 'text-anchor': 'middle', fill: '#f1e3c2', 'font-size': 12, 'font-family': 'monospace', 'font-weight': 'bold' });
        t2.textContent = LET[w.c];
        const grp = mk('g', { class: 'wire-g' });
        mk('path', { d, fill: 'none', stroke: '#000', 'stroke-width': 11, 'stroke-linecap': 'round', opacity: .5 }, grp);
        mk('path', { d, class: 'wire-main', fill: 'none', stroke: HEX[w.c], 'stroke-width': 7, 'stroke-linecap': 'round', style: 'transition:stroke-width .1s' }, grp);
        if (w.c === 'black') mk('path', { d, fill: 'none', stroke: '#5b6478', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .8 }, grp);
        if (w.s) mk('path', { d, fill: 'none', stroke: w.c === 'white' ? '#e5484d' : w.c === 'black' ? '#f1f5f9' : '#ffffff', 'stroke-width': 7, 'stroke-dasharray': '7 11', 'stroke-linecap': 'butt' }, grp);
        const hit = mk('path', { d, class: 'wire-hit' }, grp);
        hit.addEventListener('pointerdown', ev => { ev.preventDefault(); cut(i); });
        groups.push({ grp, y, w });
      });

      let cutDone = false;
      function cut(i) {
        if (cutDone || g.over) return;
        cutDone = true;
        const { grp, y } = groups[i];
        g.sfx('wire_cut');
        grp.innerHTML = '';
        const a = `M34,${y} C80,${y + 6} 120,${y + 18} 156,${y + 22}`;
        const b = `M184,${y - 20} C220,${y - 14} 270,${y - 4} 306,${y}`;
        [a, b].forEach(dd => {
          mk('path', { d: dd, fill: 'none', stroke: '#000', 'stroke-width': 11, 'stroke-linecap': 'round', opacity: .5 }, grp);
          mk('path', { d: dd, fill: 'none', stroke: HEX[groups[i].w.c], 'stroke-width': 7, 'stroke-linecap': 'round' }, grp);
        });
        const ok = i === target;
        mk('circle', { cx: 170, cy: y, r: 3, fill: ok ? '#ffe9a0' : '#ff4d5a', class: 'spark' }, grp);
        if (ok) g.timeout(() => g.win(), 120);
        else { g.sfx('zap'); g.timeout(() => g.lose(), 160); }
      }

      g.onKey(e => {
        const k = parseInt(e.key, 10);
        if (k >= 1 && k <= n) { cut(k - 1); return true; }
        return false;
      });
    });
  },
};
