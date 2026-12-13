import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 10 - Federal Reserve branch (finale). Building x10-62, z10-46.
// South row (front): lobby | guard room (red keycard, camera loop) | loading dock. Dark corridor z33-36.
// Middle row: exec offices (keypad, 2 safes, blue + gold cards) | trading floor (moving lasers) | IT room (red door, hack panel).
// North row: gold-card vault hall (moving + static lasers, drill door, inner safe) | blue-card bullion cage.
const BANK = 0xf2f6ff, WARM = 0xffcf8a, DIM = 0x6a88c8, RED = 0xff8a8a, MOON = 0x6f8fc9, SODIUM = 0xffb25a;
const arch = (id, x, z, axis, w) => ({ id, x, z, axis, w, lock: null });
export default {
  id: 'finale', name: 'Federal Reserve: Branch 7', blurb: 'Everything at once: chained keycards, split codes, moving lasers and a crew of guards that never sleeps.', order: 10,
  timeLimit: 600, police: 35, difficulty: 5,
  ambient: 'night', ground: 'concrete',
  bounds: [0, 0, 72, 64], guardZone: [3, 3, 69, 52],
  van: { x: 24, z: 58.5, rot: -PI / 2 },
  floors: [
    { rect: [0, 52, 72, 64], mat: 'concrete' }, { rect: [14, 46, 32, 52], mat: 'concrete' }, { rect: [44, 46, 62, 52], mat: 'concrete' },
    { rect: [10, 36, 34, 46], mat: 'marble' }, { rect: [34, 36, 44, 46], mat: 'tile' }, { rect: [44, 36, 62, 46], mat: 'concrete' },
    { rect: [10, 33, 62, 36], mat: 'concrete', dark: true },
    { rect: [10, 20, 30, 33], mat: 'carpet' }, { rect: [30, 20, 50, 33], mat: 'carpet' }, { rect: [50, 20, 62, 33], mat: 'tile', dark: true },
    { rect: [10, 10, 40, 20], mat: 'concrete', dark: true }, { rect: [40, 10, 62, 20], mat: 'marble', dark: true },
  ],
  ceilingH: 3.4,
  walls: [
    ...R(10, 10, 62, 46), H(33, 10, 62), H(36, 10, 62), H(20, 10, 62),
    V(34, 36, 46), V(44, 36, 46), V(20, 20, 33), V(30, 20, 33), V(50, 20, 33), V(40, 10, 20),
  ],
  doors: [
    dx('front', 22, 46, 'pick'), dx('dock', 53, 46, 'pick'), dz('dock_e', 62, 41, 'pick'),
    dx('d_hack', 22, 36, 'hack'), dx('d_guard', 39, 36, 'pick'), dx('d_dockc', 53, 36),
    dx('d_exec1', 15, 33, 'keypad', { code: '7391' }), dx('d_exec2', 25, 33, 'pick'), arch('d_trade', 40, 33, 'x', 3.6), dx('d_it', 56, 33, 'card:red'),
    dx('d_vgold', 35, 20, 'card:gold'), dx('d_cage', 45, 20, 'card:blue'),
  ],
  windows: [wx(14, 46, 4), wx(30, 46, 3), wz(10, 40, 3), wx(24, 10, 4), wx(52, 10, 4)],
  props: [
    // lobby
    { t: 'counter', x: 14, z: 40.5, w: 3.2, d: 0.8, h: 1.05 }, { t: 'pillar', x: 17, z: 43, w: 0.8, d: 0.8, h: 3 }, { t: 'pillar', x: 27, z: 43, w: 0.8, d: 0.8, h: 3 },
    { t: 'couch', x: 33.4, z: 42, rot: PI / 2, w: 2, d: 0.9, h: 0.9 }, { t: 'plant', x: 11, z: 37.2, w: 0.6, d: 0.6, h: 1.3 }, { t: 'plant', x: 33, z: 37.2, w: 0.6, d: 0.6, h: 1.3 },
    // guard room
    { t: 'desk', x: 39, z: 43, w: 3, d: 1, h: 0.76 }, { t: 'chair', x: 39, z: 41.8, w: 0.6, d: 0.6, h: 0.9 }, { t: 'tv', x: 34.3, z: 41, rot: PI / 2, w: 1.6, d: 0.4, h: 0.9 }, { t: 'server', x: 43.2, z: 38, w: 1.2, d: 0.9, h: 2 },
    // dock
    { t: 'crate', x: 47, z: 44.3, w: 1, d: 1, h: 1 }, { t: 'crate', x: 48.2, z: 44.3, w: 1, d: 1, h: 1 }, { t: 'boxes', x: 60, z: 44.2, w: 2, d: 1.4, h: 1.2 }, { t: 'car', x: 58, z: 41.5, rot: PI / 2, w: 1.9, d: 4.4, h: 1.9 },
    // exec 1
    { t: 'desk', x: 15, z: 23, w: 2, d: 1, h: 0.76 }, { t: 'chair', x: 15, z: 24.3, w: 0.6, d: 0.6, h: 0.9 }, { t: 'bookshelf', x: 19.6, z: 29, rot: -PI / 2, w: 1, d: 0.4, h: 2.1 }, { t: 'couch', x: 15, z: 31.5, w: 2, d: 0.9, h: 0.9 },
    // exec 2
    { t: 'desk', x: 25, z: 23, w: 2, d: 1, h: 0.76 }, { t: 'chair', x: 25, z: 24.3, w: 0.6, d: 0.6, h: 0.9 }, { t: 'couch', x: 25, z: 31.5, w: 2, d: 0.9, h: 0.9 }, { t: 'plant', x: 20.7, z: 21, w: 0.5, d: 0.5, h: 1.3 },
    // trading floor
    { t: 'desk', x: 34, z: 25, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 36, z: 25, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 44, z: 25, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 46, z: 25, w: 1.6, d: 0.8, h: 0.76 },
    { t: 'desk', x: 34, z: 29, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 36, z: 29, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 44, z: 29, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 46, z: 29, w: 1.6, d: 0.8, h: 0.76 },
    { t: 'shelf', x: 35, z: 27, w: 3.6, d: 0.2, h: 1.4 }, { t: 'shelf', x: 45, z: 27, w: 3.6, d: 0.2, h: 1.4 },
    // IT
    { t: 'server', x: 55, z: 22, w: 4, d: 0.9, h: 2 }, { t: 'server', x: 55, z: 26, w: 4, d: 0.9, h: 2 }, { t: 'desk', x: 59.5, z: 31.5, w: 1.6, d: 0.8, h: 0.76 }, { t: 'table', x: 52.5, z: 31.5, w: 1.4, d: 0.8, h: 0.75 },
    // vault hall + cage
    { t: 'boxes', x: 16, z: 14.5, w: 2, d: 1.4, h: 1.3 }, { t: 'boxes', x: 25, z: 15, w: 2, d: 1.4, h: 1.3 },
    { t: 'table', x: 45.5, z: 12, w: 1.2, d: 0.8, h: 0.75 }, { t: 'crate', x: 55, z: 15, w: 1.2, d: 1.2, h: 1 }, { t: 'crate', x: 57.5, z: 15, w: 1.2, d: 1.2, h: 1 }, { t: 'crate', x: 60, z: 15, w: 1.2, d: 1.2, h: 1 },
    // outside
    { t: 'car', x: 44, z: 49, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 8, z: 49, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 44, z: 59, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'closet', x: 43.4, z: 44.4, rot: PI }, { t: 'closet', x: 19.4, z: 25, rot: -PI / 2 }, { t: 'closet', x: 29.4, z: 25, rot: -PI / 2 }, { t: 'locker', x: 61.4, z: 31, rot: -PI / 2 },
    { t: 'dumpster', x: 66, z: 20 }, { t: 'dumpster', x: 6, z: 20 }, { t: 'bush', x: 6, z: 38 }, { t: 'bush', x: 66, z: 38 }, { t: 'bush', x: 36, z: 6.5 }, { t: 'bush', x: 22, z: 49 },
  ],
  loot: [
    { id: 'lobby_paint', t: 'painting', x: 10.3, z: 43, y: 1.6, value: 12000 }, { id: 'lobby_vase', t: 'vase', x: 14, z: 40.5, y: 1.15, value: 8000 },
    { id: 'dock_gold', t: 'gold', x: 47, z: 44.3, y: 1.1, value: 30000, heavy: true },
    { id: 'exec_laptop', t: 'laptop', x: 15, z: 23, y: 0.85, value: 8000 },
    { id: 's1_bonds', t: 'bonds', x: 10.7, z: 27, value: 40000, inside: 'safe1' }, { id: 's1_jewels', t: 'jewels', x: 10.7, z: 27, value: 50000, inside: 'safe1' },
    { id: 's2_cash', t: 'cash', x: 29.4, z: 28, value: 35000, inside: 'safe2' }, { id: 's2_watch', t: 'watch', x: 29.4, z: 28, value: 25000, inside: 'safe2' },
    { id: 'trade_lap1', t: 'laptop', x: 34, z: 25, y: 0.85, value: 8000 }, { id: 'trade_lap2', t: 'laptop', x: 46, z: 29, y: 0.85, value: 8000 }, { id: 'trade_lap3', t: 'laptop', x: 36, z: 29, y: 0.85, value: 8000 },
    { id: 'trade_cash', t: 'cash', x: 44, z: 25, y: 0.85, value: 10000 },
    { id: 'it_artifact', t: 'artifact', x: 52.5, z: 24, value: 20000 }, { id: 'it_laptop', t: 'laptop', x: 59.5, z: 31.5, y: 0.85, value: 8000 },
    { id: 'v_gold1', t: 'gold', x: 12, z: 10.8, value: 50000, inside: 'vault_door', heavy: true }, { id: 'v_gold2', t: 'gold', x: 12, z: 10.8, value: 50000, inside: 'vault_door', heavy: true },
    { id: 'v_gold3', t: 'gold', x: 12, z: 10.8, value: 50000, inside: 'vault_door', heavy: true }, { id: 'v_gold4', t: 'gold', x: 12, z: 10.8, value: 50000, inside: 'vault_door', heavy: true },
    { id: 'v_diamond', t: 'diamond', x: 12, z: 10.8, value: 100000, inside: 'vault_door' },
    { id: 'v_crown', t: 'crown', x: 39.2, z: 15, value: 80000, inside: 'safe3' }, { id: 'v_diamond2', t: 'diamond', x: 39.2, z: 15, value: 70000, inside: 'safe3' },
    { id: 'bull_gold', t: 'gold', x: 52, z: 11.2, value: 60000, inside: 'bull_case' },
    { id: 'pallet1', t: 'cash', x: 55, z: 15, y: 1.1, value: 30000, heavy: true }, { id: 'pallet2', t: 'cash', x: 57.5, z: 15, y: 1.1, value: 30000, heavy: true }, { id: 'pallet3', t: 'cash', x: 60, z: 15, y: 1.1, value: 30000, heavy: true },
  ],
  containers: [
    { id: 'safe1', t: 'safe', x: 10.7, z: 27, rot: PI / 2, game: 'safe', code: '14-27-39' },
    { id: 'safe2', t: 'safe', x: 29.4, z: 28, rot: -PI / 2, game: 'keypad', code: '5502' },
    { id: 'vault_door', t: 'vault', x: 12, z: 10.8, game: 'drill' },
    { id: 'safe3', t: 'safe', x: 39.2, z: 15, rot: -PI / 2, game: 'safe', code: '63-08-21' },
    { id: 'bull_case', t: 'case', x: 52, z: 11.2, game: 'pick' },
  ],
  cards: [{ color: 'red', x: 39.8, z: 43, y: 0.8 }, { color: 'gold', x: 15.9, z: 23, y: 0.8 }, { color: 'blue', x: 25.9, z: 23, y: 0.8 }],
  notes: [
    { x: 53.2, z: 31.5, y: 0.8, text: 'IT memo: exec office keypad is 7391. CEO safe combination starts 14 ... then 27 ...' },
    { x: 44, z: 25.6, y: 0.8, text: '... and the CEO safe ends on 39. Exec 2 safe PIN: 5502. Blue card is in exec 2, gold card in exec 1.' },
    { x: 45.5, z: 12, y: 0.8, text: 'Inner vault safe (hall, east end): 63-08-21. Moving beams: crouch under the high one, jump the low one.' },
  ],
  guards: [
    { path: [[14, 38], [30, 38]], wait: 2, speed: 1.4 },
    { path: [[12, 34.5], [60, 34.5]], wait: 1, speed: 1.5 },
    { path: [[39.5, 22], [39.5, 31], [31.5, 31], [31.5, 22]], wait: 2, speed: 1.4 },
    { path: [[25, 27.5]], wait: 4 },
    { path: [[24, 12.5], [36, 12.5]], wait: 2, speed: 1.4 },
    { path: [[50, 14.5]], wait: 4 },
    { path: [[53, 29]], wait: 4 },
    { path: [[46, 38.5], [60, 38.5]], wait: 2, speed: 1.4 },
    { path: [[4, 51.5], [4, 4], [68, 4], [68, 51.5]], wait: 3, speed: 1.7 },
    { path: [[22, 38], [22, 36], [22, 34.5], [32, 34.5], [22, 34.5], [22, 36]], wait: 2, speed: 1.4 },
    { path: [[39, 39.5]], wait: 4 },
  ],
  cameras: [
    { id: 'cam1', x: 10.6, y: 3, z: 45.4, yaw: 2.356, sweep: 1.2, period: 8, range: 17 },
    { id: 'cam2', x: 33.4, y: 3, z: 36.6, yaw: -0.785, sweep: 1.2, period: 9, range: 15 },
    { id: 'cam3', x: 10.6, y: 3, z: 34.5, yaw: PI / 2, sweep: 0.4, period: 6, range: 30, fov: 0.5 },
    { id: 'cam4', x: 61.4, y: 3, z: 34.5, yaw: -PI / 2, sweep: 0.4, period: 7, range: 30, fov: 0.5 },
    { id: 'cam5', x: 30.6, y: 3, z: 20.6, yaw: 0.785, sweep: 1.2, period: 8, range: 18 },
    { id: 'cam6', x: 49.4, y: 3, z: 32.4, yaw: -2.356, sweep: 1.2, period: 9, range: 18 },
    { id: 'cam7', x: 10.6, y: 3, z: 10.6, yaw: 0.785, sweep: 1.0, period: 8, range: 30 },
    { id: 'cam8', x: 39.4, y: 3, z: 19.4, yaw: -2.356, sweep: 1.2, period: 7, range: 14 },
    { id: 'cam9', x: 61.4, y: 3, z: 10.6, yaw: -0.785, sweep: 1.2, period: 8, range: 17 },
    { id: 'cam10', x: 61.4, y: 3, z: 45.4, yaw: -2.356, sweep: 1.2, period: 9, range: 14 },
  ],
  lasers: [
    { id: 'l1', a: [30.3, 0.9, 21.5], b: [49.7, 0.9, 21.5], move: { d: [0, 0, 10], period: 12 } },
    { id: 'l2', a: [30.3, 1.4, 31.5], b: [49.7, 1.4, 31.5], move: { d: [0, 0, -10], period: 14 } },
    { id: 'l3', a: [10.3, 0.9, 11], b: [39.7, 0.9, 11], move: { d: [0, 0, 7], period: 10 } },
    { id: 'l4', a: [10.3, 1.4, 19], b: [39.7, 1.4, 19], move: { d: [0, 0, -7], period: 12 } },
    { id: 'l5', a: [20, 1.3, 10.5], b: [20, 1.3, 19.5] },
    { id: 'l6', a: [30, 0.45, 10.5], b: [30, 0.45, 19.5] },
    { id: 'l7', a: [41, 1.3, 17.5], b: [53, 1.3, 17.5] },
  ],
  panels: [
    { id: 'loop1', x: 38.4, z: 45.75, rot: PI, game: 'loop', controls: ['cam1', 'cam2', 'cam3', 'cam4', 'cam5', 'cam6', 'cam7', 'cam8', 'cam9', 'cam10'], effect: 'loop' },
    { id: 'hack1', x: 61.75, z: 26, rot: -PI / 2, game: 'hack', controls: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7'], effect: 'off' },
  ],
  events: [
    { t: 'shift', at: 120, path: [[22, 50], [22, 46], [22, 40], [22, 36], [22, 34.5], [34, 34.5]] },
    { t: 'shift', at: 240, path: [[53, 49], [53, 46], [53, 40], [53, 36], [53, 34.5], [40, 34.5]] },
    { t: 'patrolCar', path: [[0, 55], [72, 55]], period: 55 },
    { t: 'phone', at: 100, x: 18, z: 38.5 },
    { t: 'flicker', period: 40 },
  ],
  lights: [
    { x: 22, y: 3.2, z: 41, color: BANK, intensity: 0.8, dist: 13 }, { x: 39, y: 3.2, z: 41, color: BANK, intensity: 0.6, dist: 9 }, { x: 53, y: 3.2, z: 41, color: DIM, intensity: 0.5, dist: 11 },
    { x: 20, y: 3.2, z: 34.5, color: DIM, intensity: 0.4, dist: 9 }, { x: 40, y: 3.2, z: 34.5, color: DIM, intensity: 0.4, dist: 9 },
    { x: 15, y: 3.2, z: 27, color: WARM, intensity: 0.6, dist: 9 }, { x: 25, y: 3.2, z: 27, color: WARM, intensity: 0.6, dist: 9 }, { x: 40, y: 3.2, z: 27, color: BANK, intensity: 0.7, dist: 13 }, { x: 56, y: 3.2, z: 27, color: DIM, intensity: 0.4, dist: 9 },
    { x: 20, y: 3.2, z: 15, color: RED, intensity: 0.3, dist: 12 }, { x: 34, y: 3.2, z: 15, color: RED, intensity: 0.3, dist: 12 }, { x: 51, y: 3.2, z: 15, color: DIM, intensity: 0.5, dist: 12 },
    { x: 12, y: 5, z: 49, color: SODIUM, intensity: 0.9, dist: 14 }, { x: 50, y: 5, z: 49, color: SODIUM, intensity: 0.9, dist: 14 }, { x: 6, y: 6, z: 25, color: MOON, intensity: 0.4, dist: 24 }, { x: 66, y: 6, z: 25, color: MOON, intensity: 0.4, dist: 24 },
  ],
};
