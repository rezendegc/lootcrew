// Boot, menus (title / safehouse lobby / results), save, render loop.
import * as THREE from 'three';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { Net, workerTimer } from './net.js';
import { Input } from './input.js';
import { initAudio, unlockAudio, sfx, getVolume, setVolume } from './audio.js';
import { initAssets, preloadForLevel } from './assets.js';
import { SHOP, SKINS, PLAYER_COLORS } from './data.js';
import { LEVELS } from './levels/index.js';
import { Heist } from './heist.js';

const $ = (id) => document.getElementById(id);
const money = (v) => '$' + Math.round(v).toLocaleString('en-US');
const SAVE_KEY = 'lootcrew_save_v1';

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('game').appendChild(renderer.domElement);
const labels = new CSS2DRenderer({ element: $('labels') }); labels.setSize(innerWidth, innerHeight);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 400);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); labels.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
Input.init(renderer.domElement); window.__I = Input; window.__N = Net;
const app = { renderer, camera, net: Net };

// ---------- state ----------
let save = loadSave();
let lobby = null;      // host-authoritative lobby state
let heist = null, stopTimer = null;
let myName = localStorage.getItem('lootcrew_name') || '';
let mySkin = localStorage.getItem('lootcrew_skin') || 'classic';
let ready = false;

function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) return s; } catch (e) { }
  return { v: 1, cash: 0, done: {}, best: {}, tools: [], skins: [] };
}
function writeSave() { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }

function show(screen) {
  for (const s of ['title', 'lobby', 'results']) $('screen-' + s).classList.toggle('hidden', s !== screen);
  $('menu').classList.toggle('ingame', !screen);
  $('hud').classList.toggle('hidden', !!screen);
  Input.enabled = !screen;
  if (screen) Input.exitFull();
}

// ---------- title ----------
$('in-name').value = myName;
const setMsg = (m) => $('title-msg').textContent = m;
function takeName() {
  myName = ($('in-name').value || '').trim().slice(0, 14) || 'Crook' + Math.floor(Math.random() * 90 + 10);
  localStorage.setItem('lootcrew_name', myName); unlockAudio(); return myName;
}
$('btn-host').onclick = async () => {
  takeName(); setMsg('Opening a room…');
  try { await Net.host(); hostLobby(); } catch (e) { setMsg('Could not open a room (' + (e.message || e.type) + '). Try solo.'); }
};
$('btn-solo').onclick = () => { takeName(); Net.offline(); hostLobby(); };
$('btn-join').onclick = async () => {
  takeName(); const code = ($('in-code').value || '').trim().toUpperCase();
  if (code.length !== 5) { setMsg('Enter the 5-letter code.'); return; }
  setMsg('Connecting…');
  Net.onMessage = onMessage; Net.onDisconnect = () => { endHeistLocal(); show('title'); setMsg('Lost connection to the host.'); };
  try { await Net.join(code, { t: 'hello', name: myName, skin: mySkin }); setMsg(''); show('lobby'); $('lobby-msg').textContent = 'Waiting for the host…'; }
  catch (e) { setMsg(e.message || 'Could not join.'); }
};
$('in-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btn-join').click(); });

// ---------- lobby (host authoritative) ----------
function hostLobby() {
  lobby = { players: { h: { name: myName, skin: mySkin, ready: false, color: PLAYER_COLORS[0] } }, level: firstOpenLevel(), crew: crewInfo() };
  Net.onMessage = onMessage;
  Net.onJoin = (id, hello) => {
    const used = Object.values(lobby.players).map(p => p.color);
    lobby.players[id] = { name: String(hello.name || 'Crook').slice(0, 14), skin: hello.skin || 'classic', ready: false, color: PLAYER_COLORS.find(c => !used.includes(c)) || '#fff' };
    pushLobby(); sfx('ui_click');
  };
  Net.onLeave = (id) => { if (lobby) delete lobby.players[id]; if (heist) heist.playerLeft(id); pushLobby(); };
  show('lobby'); pushLobby();
}
function crewInfo() { return { cash: save.cash, done: save.done, best: save.best, tools: save.tools, skins: save.skins }; }
function firstOpenLevel() { const l = LEVELS.find((l, i) => !save.done[l.id] && levelOpen(i, save.done)); return (l || LEVELS[0] || {}).id; }
function levelOpen(i, done) { return i === 0 || !!done[LEVELS[i - 1].id]; }
function pushLobby() {
  if (!Net.isHost || !lobby) return;
  lobby.crew = crewInfo();
  Net.broadcast({ t: 'lobby', lobby }); renderLobby();
}
function lobbyAction(from, m) { // host
  const p = lobby.players[from]; if (!p) return;
  if (m.a === 'skin') {
    const s = SKINS.find(x => x.id === m.id); if (!s) return;
    if (s.cost && !save.skins.includes(s.id)) { if (save.cash < s.cost) return; save.cash -= s.cost; save.skins.push(s.id); writeSave(); }
    p.skin = s.id;
  } else if (m.a === 'ready') p.ready = !p.ready;
  else if (m.a === 'buy') {
    const it = SHOP.find(x => x.id === m.id); if (!it || save.tools.includes(it.id) || save.cash < it.cost || (it.needs && !save.tools.includes(it.needs))) return;
    save.cash -= it.cost; save.tools.push(it.id); writeSave(); sfx('cash');
  } else if (m.a === 'level' && from === 'h') {
    const i = LEVELS.findIndex(l => l.id === m.id); if (i >= 0 && levelOpen(i, save.done)) lobby.level = m.id;
  }
  pushLobby();
}
const act = (a, extra = {}) => { const m = { t: 'l', a, ...extra }; if (Net.isHost) lobbyAction('h', m); else Net.send(m); };

function renderLobby() {
  if (!lobby) return;
  const me = Net.myId, crew = lobby.crew;
  $('lobby-code').textContent = Net.isHost ? (Net.online ? 'CODE: ' + Net.code : 'OFFLINE') : 'CODE: ' + (Net.code || '');
  $('lobby-cash').textContent = money(crew.cash);
  $('lobby-roster').innerHTML = Object.entries(lobby.players).map(([id, p]) => `<div class="pl"><span class="dot" style="background:${p.color}"></span><b>${esc(p.name)}</b>${id === 'h' ? ' <small style="color:#8a94ad">host</small>' : ''}<span class="rd ${p.ready ? 'ok' : ''}">${p.ready ? 'READY' : 'not ready'}</span></div>`).join('');
  const mySk = (lobby.players[me] || {}).skin || mySkin;
  $('lobby-skins').innerHTML = '<div class="skins">' + SKINS.map(s => {
    const own = !s.cost || crew.skins.includes(s.id);
    return `<div class="skin ${s.id === mySk ? 'sel' : ''} ${own ? '' : 'locked'}" data-skin="${s.id}"><div class="sw" style="background:linear-gradient(135deg,${s.shirt} 0 50%,${s.hat} 50% 75%,${s.acc} 75%)"></div>${s.name}${own ? '' : `<div class="pr">${money(s.cost)}</div>`}</div>`;
  }).join('') + '</div>';
  $('lobby-levels').innerHTML = LEVELS.map((l, i) => {
    const open = levelOpen(i, crew.done), best = crew.best[l.id];
    const total = (l.loot || []).reduce((a, x) => a + x.value, 0);
    return `<div class="lvl ${l.id === lobby.level ? 'sel' : ''} ${open ? '' : 'locked'}" data-lvl="${l.id}"><div class="n">${i + 1}</div><div><div class="nm">${esc(l.name)}</div><div class="bl">${esc(l.blurb || '')}</div></div><div class="st">${crew.done[l.id] ? '<b>✔ done</b><br>' : ''}up to ${money(total * 1.25)}${best ? '<br>best ' + money(best) : ''}<br>${Math.round(l.timeLimit / 60)} min</div></div>`;
  }).join('');
  $('lobby-shop').innerHTML = SHOP.map(it => {
    const own = crew.tools.includes(it.id), lockd = it.needs && !crew.tools.includes(it.needs);
    return `<div class="shopi ${own ? 'own' : ''}"><span class="ic">${it.icon}</span><div><b>${it.name}</b><div class="d">${it.desc}</div></div><button data-buy="${it.id}" ${own || lockd || crew.cash < it.cost ? 'disabled' : ''}>${own ? 'owned' : money(it.cost)}</button></div>`;
  }).join('');
  $('btn-start').classList.toggle('hidden', !Net.isHost);
  const meP = lobby.players[me]; $('btn-ready').classList.toggle('on', !!(meP && meP.ready));
  $('lobby-msg').textContent = Net.isHost ? (Net.online ? `Share the code ${Net.code} with your crew. Best with 3 (max 4).` : 'Solo practice — crew cash is saved on this computer.') : 'The host picks the job and starts.';
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
$('lobby-skins').onclick = (e) => { const el = e.target.closest('[data-skin]'); if (!el) return; mySkin = el.dataset.skin; localStorage.setItem('lootcrew_skin', mySkin); act('skin', { id: mySkin }); sfx('ui_click'); };
$('lobby-levels').onclick = (e) => { const el = e.target.closest('[data-lvl]'); if (el && Net.isHost) { act('level', { id: el.dataset.lvl }); sfx('ui_click'); } };
$('lobby-shop').onclick = (e) => { const el = e.target.closest('[data-buy]'); if (el) act('buy', { id: el.dataset.buy }); };
$('btn-ready').onclick = () => act('ready');
$('in-sens').value = Input.sens; $('sens-val').textContent = Input.sens.toFixed(1) + '×';
$('in-sens').oninput = (e) => { Input.setSens(e.target.value); $('sens-val').textContent = Input.sens.toFixed(1) + '×'; };
const showVol = () => { $('in-vol').value = Math.round(getVolume() * 100); $('vol-val').textContent = Math.round(getVolume() * 100) + '%'; };
showVol(); $('in-vol').oninput = (e) => { setVolume(e.target.value / 100); showVol(); }; $('in-vol').onchange = () => sfx('cash');
window.addEventListener('lootcrew-vol', showVol);
$('in-fs').checked = Input.fsPref; $('in-fs').onchange = (e) => Input.setFs(e.target.checked);
$('btn-start').onclick = () => {
  if (!Net.isHost || !lobby.level) return;
  const roster = {}; for (const [id, p] of Object.entries(lobby.players)) roster[id] = { name: p.name, skin: p.skin, color: p.color };
  const msg = { t: 'start', level: lobby.level, roster, tools: save.tools };
  Net.broadcast(msg); startHeist(msg);
};
$('btn-back').onclick = () => { show('lobby'); renderLobby(); };

// ---------- messages ----------
function onMessage(from, m) {
  if (m.t === 'lobby') { lobby = m.lobby; if (!heist && $('screen-results').classList.contains('hidden')) show('lobby'); renderLobby(); return; }
  if (m.t === 'l' && Net.isHost) { lobbyAction(from, m); return; }
  if (m.t === 'start' && !Net.isHost) { startHeist(m); return; }
  if (heist) heist.onNet(from, m);
}

// ---------- heist ----------
async function startHeist(m) {
  const level = LEVELS.find(l => l.id === m.level); if (!level) return;
  $('menu').classList.remove('ingame'); show('lobby'); $('lobby-msg').textContent = 'Loading the job…';
  await preloadForLevel(level);
  Net.resetStats();
  if (heist) endHeistLocal();
  heist = new Heist(app, { level, roster: m.roster, myId: Net.myId, isHost: Net.isHost, tools: m.tools, onEnd: (over) => finishHeist(over) });
  window.__H = heist;
  $('hud-level').textContent = level.name;
  show(null); Input.lock();
  if (Net.isHost) {
    let last = performance.now();
    stopTimer = workerTimer(50, () => { const now = performance.now(); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (heist) heist.hostTick(dt); });
  }
}
function endHeistLocal() { if (stopTimer) { stopTimer(); stopTimer = null; } if (heist) { heist.dispose(); heist = null; } }
function finishHeist(over) {
  { const s = Net.stats, sec = Math.max(1, (performance.now() - s.t0) / 1000); $('net-stats').textContent = Net.online ? `last heist: ${(s.out / sec / 1024).toFixed(1)} KB/s up · ${(s.in / sec / 1024).toFixed(1)} KB/s down · ${((s.out + s.in) / 1048576).toFixed(1)} MB total` : 'offline'; }
  endHeistLocal();
  if (Net.isHost) {
    save.cash += over.cash;
    if (over.r === 'complete') save.done[over.level] = true;
    save.best[over.level] = Math.max(save.best[over.level] || 0, over.cash);
    writeSave();
    lobby.level = firstOpenLevel(); for (const p of Object.values(lobby.players)) p.ready = false;
    pushLobby();
  }
  const T = { complete: ['HEIST COMPLETE', 'win'], escape: ['GOT AWAY', 'meh'], timeout: ["TIME'S UP", 'meh'], busted: ['BUSTED', 'lose'] }[over.r];
  $('res-title').textContent = T[0]; $('res-title').className = T[1];
  const rows = [
    ['Loot secured', `${over.items} / ${over.of} items`],
    ['Value secured', money(over.secured)],
    over.r === 'complete' ? ['Clean-sweep bonus', '+25%'] : over.r === 'busted' ? ['Police seized it all', '−' + money(over.secured)] : ['Left loot behind', 'no bonus, level not cleared'],
    ['Crew takes home', `<b>${money(over.cash)}</b>`],
    ['Time', Math.floor(over.time / 60) + ':' + String(Math.floor(over.time % 60)).padStart(2, '0')],
  ];
  $('res-body').innerHTML = rows.map(r => `<div class="resrow"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('');
  show('results'); sfx(over.r === 'busted' ? 'fail' : 'success');
}

// ---------- loop ----------
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (heist) {
    heist.frame(dt);
    if (heist) { renderer.render(heist.scene, camera); labels.render(heist.scene, camera); }
  }
}

(async () => {
  await Promise.all([initAssets(), initAudio()]);
  show('title');
  requestAnimationFrame(loop);
  // dev: ?solo=<levelId> jumps straight into a solo heist
  const q = new URLSearchParams(location.search).get('solo');
  if (q) { myName = myName || 'Dev'; Net.offline(); hostLobby(); lobby.level = q; startHeist({ level: q, roster: { h: { name: myName, skin: mySkin, color: PLAYER_COLORS[0] } }, tools: new URLSearchParams(location.search).get('tools')?.split(',') || save.tools }); }
})();
