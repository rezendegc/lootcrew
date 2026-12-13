import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 9 - Bank. Building x10-54, z10-42. Lobby + tellers (west, front), offices (east, front), back corridor z25-28,
// deposit-box room (NW), laser-guarded vault corridor (NE, gold card), vault door (drill) on its north wall.
const BANK = 0xf2f6ff, WARM = 0xffcf8a, DIM = 0x6a88c8, MOON = 0x6f8fc9, SODIUM = 0xffb25a;
export default {
  id: 'bank', name: 'First Provincial Bank', blurb: 'Teller line, manager keypad, gold keycard, laser corridor and the big vault door.', order: 9,
  timeLimit: 600, police: 40, difficulty: 5,
  ambient: 'night', ground: 'concrete',
  bounds: [0, 0, 64, 62], guardZone: [3, 3, 61, 49],
  van: { x: 22, z: 55.5, rot: -PI / 2 },
  floors: [
    { rect: [0, 50, 64, 62], mat: 'concrete' }, { rect: [14, 42, 32, 50], mat: 'concrete' },
    { rect: [10, 34, 36, 42], mat: 'marble' }, { rect: [10, 28, 36, 34], mat: 'carpet' }, { rect: [10, 25, 54, 28], mat: 'tile' },
    { rect: [36, 28, 54, 35], mat: 'wood' }, { rect: [36, 35, 45, 42], mat: 'carpet' }, { rect: [45, 35, 54, 42], mat: 'carpet' },
    { rect: [10, 10, 28, 25], mat: 'concrete', dark: true }, { rect: [28, 19, 54, 25], mat: 'concrete', dark: true }, { rect: [28, 10, 54, 19], mat: 'concrete', dark: true },
  ],
  ceilingH: 3.2,
  walls: [
    ...R(10, 10, 54, 42), H(25, 10, 54), H(28, 10, 54), V(28, 10, 25), H(19, 28, 54),
    H(34, 10, 36), V(36, 28, 42), H(35, 36, 54), V(45, 35, 42),
  ],
  doors: [
    dx('front', 23, 42, 'pick'), dz('side', 54, 26.5, 'pick'),
    dx('d_teller', 23, 34, 'pick'), dx('d_c1_teller', 23, 28), dx('d_deposit', 19, 25, 'pick'), dx('d_vcorr', 41, 25, 'card:gold'),
    dx('d_manager', 40, 28, 'keypad', { code: '4417' }), dz('d_loan', 36, 38), dz('d_conf', 45, 38),
  ],
  windows: [wx(14, 42, 4), wx(32, 42, 4), wx(49.5, 42, 3), wx(16, 34, 6), wx(30, 34, 5), wz(10, 38, 3)],
  props: [
    // lobby + tellers
    { t: 'counter', x: 16, z: 34.7, w: 6, d: 0.8, h: 1.1 }, { t: 'counter', x: 30, z: 34.7, w: 5, d: 0.8, h: 1.1 },
    { t: 'cabinet', x: 11.2, z: 40.3, rot: PI / 2, w: 1, d: 0.8, h: 1.9 }, { t: 'couch', x: 34.5, z: 38.5, rot: -PI / 2, w: 2, d: 0.9, h: 0.9 },
    { t: 'plant', x: 11, z: 35.4, w: 0.6, d: 0.6, h: 1.3 }, { t: 'plant', x: 35, z: 41.2, w: 0.6, d: 0.6, h: 1.3 }, { t: 'table', x: 29, z: 40.8, w: 1.6, d: 0.6, h: 0.9 },
    { t: 'desk', x: 14, z: 29.5, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 18, z: 29.5, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 28, z: 29.5, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 32, z: 29.5, w: 1.6, d: 0.8, h: 0.76 },
    { t: 'cabinet', x: 10.4, z: 32, rot: PI / 2, w: 1.2, d: 0.5, h: 1.3 },
    // deposit room
    { t: 'cabinet', x: 14, z: 10.4, w: 4, d: 0.5, h: 2.0 }, { t: 'cabinet', x: 22, z: 10.4, w: 4, d: 0.5, h: 2.0 }, { t: 'table', x: 19, z: 18, w: 2, d: 1, h: 0.9 },
    // manager office
    { t: 'desk', x: 45, z: 31, w: 2.2, d: 1, h: 0.76 }, { t: 'chair', x: 45, z: 32.3, w: 0.6, d: 0.6, h: 0.9 }, { t: 'bookshelf', x: 53.6, z: 32, rot: PI / 2, w: 1, d: 0.4, h: 2.1 },
    { t: 'couch', x: 40, z: 34, w: 2, d: 0.9, h: 0.9 }, { t: 'plant', x: 37, z: 29.2, w: 0.5, d: 0.5, h: 1.3 },
    // loan office + conference
    { t: 'desk', x: 41, z: 38, w: 1.6, d: 0.8, h: 0.76 }, { t: 'chair', x: 42.4, z: 38, w: 0.5, d: 0.5, h: 0.9 }, { t: 'plant', x: 37, z: 41.2, w: 0.5, d: 0.5, h: 1.3 },
    { t: 'table', x: 49.5, z: 38.5, w: 3.6, d: 1.4, h: 0.76 }, { t: 'tv', x: 53.6, z: 38.5, rot: -PI / 2, w: 1.6, d: 0.4, h: 0.9 },
    // outside
    { t: 'car', x: 44, z: 45, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 8, z: 45, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 40, z: 55, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'closet', x: 27.4, z: 13, rot: -PI / 2 }, { t: 'closet', x: 36.6, z: 41.4, rot: PI / 2 },
    { t: 'dumpster', x: 58, z: 15 }, { t: 'bush', x: 6, z: 26 }, { t: 'bush', x: 58, z: 40 }, { t: 'bush', x: 32, z: 7 }, { t: 'bush', x: 20, z: 46 },
  ],
  loot: [
    { id: 'lobby_paint', t: 'painting', x: 10.3, z: 38, y: 1.6, value: 7000 },
    { id: 'till1', t: 'cash', x: 14, z: 29.5, y: 0.85, value: 5000 }, { id: 'till2', t: 'cash', x: 18, z: 29.5, y: 0.85, value: 5000 },
    { id: 'till3', t: 'cash', x: 28, z: 29.5, y: 0.85, value: 5000 }, { id: 'till4', t: 'cash', x: 32, z: 29.5, y: 0.85, value: 5000 },
    { id: 'dep1', t: 'jewels', x: 12.5, z: 11.2, value: 18000, inside: 'box1' }, { id: 'dep2', t: 'bonds', x: 15.5, z: 11.2, value: 24000, inside: 'box2' },
    { id: 'dep3', t: 'watch', x: 20.5, z: 11.2, value: 16000, inside: 'box3' }, { id: 'dep4', t: 'cash', x: 23.5, z: 11.2, value: 22000, inside: 'box4' },
    { id: 'mgr_laptop', t: 'laptop', x: 45, z: 31, y: 0.85, value: 6000 }, { id: 'mgr_watch', t: 'watch', x: 44, z: 30.8, y: 0.85, value: 8000 },
    { id: 'mgr_figurine', t: 'figurine', x: 53.6, z: 32, y: 1.4, value: 12000 },
    { id: 'conf_tv', t: 'tv', x: 53.6, z: 38.5, y: 0.95, value: 4000, heavy: true },
    { id: 'vault_gold1', t: 'gold', x: 41, z: 19.5, value: 40000, inside: 'vault_door', heavy: true }, { id: 'vault_gold2', t: 'gold', x: 41, z: 19.5, value: 40000, inside: 'vault_door', heavy: true },
    { id: 'vault_gold3', t: 'gold', x: 41, z: 19.5, value: 40000, inside: 'vault_door', heavy: true }, { id: 'vault_gold4', t: 'gold', x: 41, z: 19.5, value: 40000, inside: 'vault_door', heavy: true },
    { id: 'vault_diamond', t: 'diamond', x: 41, z: 19.5, value: 90000, inside: 'vault_door' }, { id: 'vault_bonds', t: 'bonds', x: 41, z: 19.5, value: 60000, inside: 'vault_door' },
  ],
  containers: [
    { id: 'box1', t: 'case', x: 12.5, z: 11.2, game: 'pick' }, { id: 'box2', t: 'case', x: 15.5, z: 11.2, game: 'pick' },
    { id: 'box3', t: 'case', x: 20.5, z: 11.2, game: 'pick' }, { id: 'box4', t: 'case', x: 23.5, z: 11.2, game: 'pick' },
    { id: 'vault_door', t: 'vault', x: 41, z: 19.5, game: 'drill' },
  ],
  cards: [{ color: 'gold', x: 45.8, z: 31, y: 0.8 }],
  notes: [
    { x: 41, z: 37.6, y: 0.8, text: "Manager's office keypad: 4417. Mr. Okafor, please stop using your daughter's birthday." },
    { x: 46, z: 30.6, y: 0.8, text: 'Gold card = vault corridor. Vault door: no combination, the time-lock is the drill-proof kind. Almost.' },
  ],
  guards: [
    { path: [[16, 38.5], [30, 38.5]], wait: 2, speed: 1.4 },
    { path: [[14, 31.5], [32, 31.5]], wait: 2, speed: 1.4 },
    { path: [[12, 26.5], [52, 26.5]], wait: 1, speed: 1.5 },
    { path: [[31, 22], [52, 22]], wait: 2, speed: 1.4 },
    { path: [[16, 20]], wait: 4 },
    { path: [[4, 47.5], [4, 4], [60, 4], [60, 47.5]], wait: 3, speed: 1.7 },
    { path: [[38, 30.5], [52, 30.5], [52, 33], [38, 33]], wait: 3, speed: 1.3 },
    { path: [[30, 40.5]], wait: 4 },
  ],
  cameras: [
    { id: 'cam1', x: 10.6, y: 2.9, z: 41.4, yaw: 2.356, sweep: 1.2, period: 8, range: 17 },
    { id: 'cam2', x: 35.4, y: 2.9, z: 41.4, yaw: -2.356, sweep: 1.2, period: 9, range: 17 },
    { id: 'cam3', x: 10.6, y: 2.9, z: 28.6, yaw: 0.785, sweep: 1.2, period: 8, range: 15 },
    { id: 'cam4', x: 10.6, y: 2.9, z: 26.5, yaw: PI / 2, sweep: 0.4, period: 6, range: 26, fov: 0.5 },
    { id: 'cam5', x: 53.4, y: 2.9, z: 26.5, yaw: -PI / 2, sweep: 0.4, period: 7, range: 26, fov: 0.5 },
    { id: 'cam6', x: 28.6, y: 2.9, z: 24.4, yaw: PI / 2, sweep: 0.4, period: 7, range: 26, fov: 0.5 },
    { id: 'cam7', x: 53.4, y: 2.9, z: 19.6, yaw: -PI / 2, sweep: 0.4, period: 8, range: 26, fov: 0.5 },
    { id: 'cam8', x: 27.4, y: 2.9, z: 24.4, yaw: -2.356, sweep: 1.2, period: 9, range: 12 },
  ],
  lasers: [
    { id: 'l1', a: [33, 1.3, 19.2], b: [33, 1.3, 24.8] }, { id: 'l2', a: [37, 0.45, 19.2], b: [37, 0.45, 24.8] },
    { id: 'l3', a: [45, 0.45, 19.2], b: [45, 0.45, 24.8] }, { id: 'l4', a: [49, 1.3, 19.2], b: [49, 1.3, 24.8] },
  ],
  panels: [
    { id: 'loop1', x: 49, z: 28.25, rot: 0, game: 'loop', controls: ['cam1', 'cam2', 'cam3', 'cam4', 'cam5', 'cam6', 'cam7', 'cam8'], effect: 'loop' },
    { id: 'fuse1', x: 10.3, z: 17, rot: PI / 2, game: 'fuse', controls: ['l1', 'l2', 'l3', 'l4'], effect: 'off' },
  ],
  events: [
    { t: 'patrolCar', path: [[0, 52.5], [64, 52.5]], period: 60 },
    { t: 'shift', at: 220, path: [[23, 47], [23, 42], [23, 36], [23, 34], [23, 30.5], [23, 28], [23, 26.5], [40, 26.5]] },
    { t: 'phone', at: 140, x: 20, z: 31.5 },
    { t: 'flicker', period: 40 },
  ],
  lights: [
    { x: 18, y: 3, z: 38, color: BANK, intensity: 0.8, dist: 12 }, { x: 30, y: 3, z: 38, color: BANK, intensity: 0.8, dist: 12 }, { x: 23, y: 3, z: 31, color: BANK, intensity: 0.7, dist: 11 },
    { x: 20, y: 3, z: 26.5, color: DIM, intensity: 0.4, dist: 9 }, { x: 40, y: 3, z: 26.5, color: DIM, intensity: 0.4, dist: 9 },
    { x: 19, y: 3, z: 17, color: DIM, intensity: 0.4, dist: 10 }, { x: 36, y: 3, z: 22, color: 0xff8a8a, intensity: 0.3, dist: 9 }, { x: 48, y: 3, z: 22, color: 0xff8a8a, intensity: 0.3, dist: 9 },
    { x: 45, y: 3, z: 32, color: WARM, intensity: 0.6, dist: 9 }, { x: 40, y: 3, z: 39, color: WARM, intensity: 0.6, dist: 9 }, { x: 49.5, y: 3, z: 39, color: WARM, intensity: 0.6, dist: 9 },
    { x: 10, y: 5, z: 47, color: SODIUM, intensity: 0.9, dist: 14 }, { x: 40, y: 5, z: 47, color: SODIUM, intensity: 0.9, dist: 14 }, { x: 6, y: 6, z: 20, color: MOON, intensity: 0.4, dist: 22 }, { x: 58, y: 6, z: 20, color: MOON, intensity: 0.4, dist: 22 },
  ],
};
