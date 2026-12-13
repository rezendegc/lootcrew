import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 6 - Tech office floor. Building x8-60, z8-42. Dark E-W corridor z25-27.
// North: server room (blue card) | open office (red card) | exec1 | exec2 (hack door, safe).
// South: R&D lab (red card, holds the blue card) | lobby | break room + IT closet (camera hack panel).
const OFFICE = 0xe8f1ff, WARM = 0xffd9a0, DIM = 0x5a78b8, MOON = 0x6f8fc9, SODIUM = 0xffb25a;
export default {
  id: 'techoffice', name: 'Nexora Systems HQ', blurb: 'Keycards, hack panels and a laser-guarded server room. The corridors are dark.', order: 6,
  timeLimit: 480, police: 55, difficulty: 4,
  ambient: 'night', ground: 'concrete',
  bounds: [0, 0, 68, 56], guardZone: [2, 2, 66, 45],
  van: { x: 20, z: 51.5, rot: -PI / 2 },
  floors: [
    { rect: [0, 46, 68, 56], mat: 'concrete' }, { rect: [20, 42, 48, 46], mat: 'concrete' },
    { rect: [8, 8, 24, 25], mat: 'tile', dark: true }, { rect: [24, 8, 42, 25], mat: 'carpet' }, { rect: [42, 8, 51, 25], mat: 'wood' }, { rect: [51, 8, 60, 25], mat: 'wood' },
    { rect: [8, 25, 60, 27], mat: 'concrete', dark: true },
    { rect: [8, 27, 26, 42], mat: 'tile' }, { rect: [26, 27, 42, 42], mat: 'marble' }, { rect: [42, 27, 60, 36], mat: 'tile' }, { rect: [42, 36, 60, 42], mat: 'concrete', dark: true },
  ],
  ceilingH: 3,
  walls: [
    ...R(8, 8, 60, 42), H(25, 8, 60), H(27, 8, 60),
    V(24, 8, 25), V(42, 8, 25), V(51, 8, 25), V(26, 27, 42), V(42, 27, 42), H(36, 42, 60),
  ],
  doors: [
    dx('front', 34, 42, 'pick'), dz('dock', 60, 31, 'pick'),
    dx('d_lobby', 34, 27), dx('d_server', 16, 25, 'card:blue'), dx('d_open', 33, 25), dx('d_exec1', 46.5, 25, 'pick'), dx('d_exec2', 55.5, 25, 'hack'),
    dx('d_lab', 17, 27, 'card:red'), dx('d_break', 51, 27), dx('d_it', 51, 36, 'pick'),
    dz('d_open_e1', 42, 16.5), dz('d_e1_e2', 51, 16.5),
  ],
  windows: [
    wx(17, 42, 3), wx(29, 42, 2), wx(39, 42, 2), wx(33, 8, 6), wx(46.5, 8, 3), wx(55.5, 8, 3), wz(8, 34, 3), wz(60, 14, 3), wz(60, 22, 2),
  ],
  props: [
    // server room: rack blocks flush to the side walls, one central aisle x14-18
    { t: 'server', x: 11.025, z: 11, w: 5.95, d: 0.9, h: 2.0 }, { t: 'server', x: 20.975, z: 11, w: 5.9, d: 0.9, h: 2.0 },
    { t: 'server', x: 11.025, z: 15, w: 5.95, d: 0.9, h: 2.0 }, { t: 'server', x: 20.975, z: 15, w: 5.9, d: 0.9, h: 2.0 },
    { t: 'server', x: 11.025, z: 19, w: 5.95, d: 0.9, h: 2.0 }, { t: 'server', x: 20.975, z: 19, w: 5.9, d: 0.9, h: 2.0 },
    { t: 'desk', x: 16, z: 9.4, w: 2, d: 0.8, h: 0.76 }, { t: 'table', x: 10, z: 23.4, w: 1.5, d: 0.8, h: 0.75 },
    // open office
    { t: 'desk', x: 27.2, z: 12, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 29, z: 12, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 36.6, z: 12, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 38.4, z: 12, w: 1.6, d: 0.8, h: 0.76 },
    { t: 'desk', x: 27.2, z: 19, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 29, z: 19, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 36.6, z: 19, w: 1.6, d: 0.8, h: 0.76 }, { t: 'desk', x: 38.4, z: 19, w: 1.6, d: 0.8, h: 0.76 },
    { t: 'shelf', x: 28.1, z: 13.5, w: 3.6, d: 0.2, h: 1.4 }, { t: 'shelf', x: 37.5, z: 13.5, w: 3.6, d: 0.2, h: 1.4 }, { t: 'shelf', x: 28.1, z: 20.5, w: 3.6, d: 0.2, h: 1.4 }, { t: 'shelf', x: 37.5, z: 20.5, w: 3.6, d: 0.2, h: 1.4 },
    { t: 'chair', x: 27.2, z: 11, w: 0.5, d: 0.5, h: 0.9 }, { t: 'chair', x: 38.4, z: 11, w: 0.5, d: 0.5, h: 0.9 }, { t: 'chair', x: 29, z: 18, w: 0.5, d: 0.5, h: 0.9 }, { t: 'chair', x: 36.6, z: 18, w: 0.5, d: 0.5, h: 0.9 },
    { t: 'fridge', x: 41.1, z: 23.8, w: 1, d: 0.8, h: 1.9 }, { t: 'plant', x: 25, z: 9.2, w: 0.5, d: 0.5, h: 1.3 }, { t: 'plant', x: 25, z: 23.8, w: 0.5, d: 0.5, h: 1.3 },
    // exec 1
    { t: 'desk', x: 46.5, z: 11, w: 2.2, d: 1, h: 0.76 }, { t: 'chair', x: 46.5, z: 12.3, w: 0.6, d: 0.6, h: 0.9 }, { t: 'bookshelf', x: 49.8, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'couch', x: 46, z: 22.5, w: 2, d: 0.9, h: 0.9 },
    // exec 2
    { t: 'desk', x: 55.5, z: 11.5, w: 2.2, d: 1, h: 0.76 }, { t: 'chair', x: 55.5, z: 12.8, w: 0.6, d: 0.6, h: 0.9 }, { t: 'bookshelf', x: 58, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'bookshelf', x: 56.8, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'couch', x: 55, z: 22, w: 2, d: 0.9, h: 0.9 },
    // R&D lab
    { t: 'table', x: 12, z: 31, w: 2.4, d: 1, h: 0.9 }, { t: 'table', x: 12, z: 36.5, w: 2.4, d: 1, h: 0.9 }, { t: 'table', x: 20, z: 31, w: 2.4, d: 1, h: 0.9 }, { t: 'table', x: 20, z: 36.5, w: 2.4, d: 1, h: 0.9 },
    { t: 'shelf', x: 8.4, z: 39, rot: PI / 2, w: 3, d: 0.5, h: 1.8 }, { t: 'crate', x: 24.5, z: 40.5, w: 1.5, d: 1.5, h: 1 }, { t: 'cabinet', x: 15, z: 41.4, w: 1.4, d: 0.5, h: 1.3 },
    // lobby
    { t: 'counter', x: 30, z: 38.5, w: 4, d: 0.8, h: 1.05 }, { t: 'pillar', x: 31, z: 33, w: 0.8, d: 0.8, h: 3 }, { t: 'pillar', x: 37, z: 33, w: 0.8, d: 0.8, h: 3 },
    { t: 'couch', x: 40.6, z: 36, rot: -PI / 2, w: 2, d: 0.9, h: 0.9 }, { t: 'plant', x: 27, z: 41.2, w: 0.6, d: 0.6, h: 1.3 }, { t: 'plant', x: 41, z: 41.2, w: 0.6, d: 0.6, h: 1.3 },
    // break room
    { t: 'table', x: 47, z: 31, w: 1.6, d: 1, h: 0.75 }, { t: 'table', x: 53, z: 31, w: 1.6, d: 1, h: 0.75 }, { t: 'couch', x: 44, z: 34.8, w: 2, d: 0.9, h: 0.9 },
    { t: 'counter', x: 54.5, z: 35.2, w: 3, d: 0.6, h: 1.05 }, { t: 'fridge', x: 59.4, z: 28.4, w: 0.8, d: 0.8, h: 1.8 }, { t: 'fridge', x: 59.4, z: 33.8, w: 1, d: 0.8, h: 1.9 },
    { t: 'tv', x: 42.4, z: 31, rot: PI / 2, w: 1.2, d: 0.4, h: 0.8 },
    // IT closet
    { t: 'server', x: 45, z: 40.7, w: 3, d: 0.9, h: 2 }, { t: 'server', x: 48.6, z: 40.7, w: 3, d: 0.9, h: 2 }, { t: 'boxes', x: 57.5, z: 40.4, w: 2, d: 1.2, h: 1 }, { t: 'table', x: 54, z: 38.8, w: 1.6, d: 0.8, h: 0.75 },
    // outside
    { t: 'car', x: 50, z: 52, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 6, z: 52, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'closet', x: 59.4, z: 16, rot: -PI / 2 }, { t: 'closet', x: 40.8, z: 28.8, rot: -PI / 2 }, { t: 'locker', x: 59.4, z: 39, rot: -PI / 2 }, { t: 'closet', x: 25.4, z: 28.6, rot: PI / 2 },
    { t: 'dumpster', x: 62.3, z: 12 }, { t: 'dumpster', x: 5.6, z: 30 }, { t: 'bush', x: 30, z: 5.2 }, { t: 'bush', x: 14, z: 44 },
  ],
  loot: [
    { id: 'srv_laptop', t: 'laptop', x: 16, z: 9.4, y: 0.85, value: 6000 },
    { id: 'srv_bonds', t: 'bonds', x: 10, z: 13, value: 7000 },
    { id: 'srv_artifact', t: 'artifact', x: 22, z: 13, value: 9000 },
    { id: 'srv_gold', t: 'gold', x: 10, z: 17, value: 12000 },
    { id: 'srv_diamond', t: 'diamond', x: 22, z: 17, value: 15000 },
    { id: 'open_lap1', t: 'laptop', x: 29, z: 12, y: 0.85, value: 3000 },
    { id: 'open_lap2', t: 'laptop', x: 38.4, z: 19, y: 0.85, value: 3500 },
    { id: 'exec_watch', t: 'watch', x: 46.5, z: 10.8, y: 0.85, value: 5000 },
    { id: 'exec_paint', t: 'painting', x: 42.3, z: 11, y: 1.6, value: 4000 },
    { id: 'ceo_award', t: 'figurine', x: 55.5, z: 11.5, y: 0.85, value: 6000 },
    { id: 'safe_gold', t: 'gold', x: 59.5, z: 20, value: 20000, inside: 'ceo_safe' },
    { id: 'safe_bonds', t: 'bonds', x: 59.5, z: 20, value: 12000, inside: 'ceo_safe' },
    { id: 'safe_diamond', t: 'diamond', x: 59.5, z: 20, value: 18000, inside: 'ceo_safe' },
    { id: 'lab_proto', t: 'artifact', x: 20, z: 36.5, y: 0.95, value: 9000 },
    { id: 'lab_laptop', t: 'laptop', x: 12, z: 31, y: 0.95, value: 4000 },
    { id: 'lobby_trophy', t: 'figurine', x: 30, z: 38.5, y: 1.1, value: 2500 },
    { id: 'lobby_paint', t: 'painting', x: 26.3, z: 34, y: 1.6, value: 3000 },
    { id: 'break_tv', t: 'tv', x: 42.4, z: 31, y: 0.9, value: 3000, heavy: true },
    { id: 'vending_cash', t: 'cash', x: 59.4, z: 33.8, y: 1.0, value: 800 },
    { id: 'it_laptop', t: 'laptop', x: 54, z: 38.8, y: 0.85, value: 3500 },
  ],
  containers: [{ id: 'ceo_safe', t: 'safe', x: 59.5, z: 20, rot: -PI / 2, game: 'safe', code: '31-07-62' }],
  cards: [{ color: 'red', x: 36.6, z: 12, y: 0.8 }, { color: 'blue', x: 12, z: 36.5, y: 0.95 }],
  notes: [
    { x: 46, z: 10.8, y: 0.8, text: 'CEO safe combination: 31-07-62 (the founding date). Exec 2 panel needs hacking - ask IT.' },
    { x: 29, z: 11.5, y: 0.8, text: 'R&D lab needs the RED card. The server room needs the BLUE one - Priya keeps it in the lab.' },
    { x: 10, z: 23.4, y: 0.8, text: 'Server room lasers: shut off from the exec 1 terminal. Do not tailgate.' },
  ],
  guards: [
    { path: [[10, 26], [58, 26]], wait: 1, speed: 1.5 },
    { path: [[33.5, 10], [33.5, 22], [33, 25], [33.5, 22]], wait: 2, speed: 1.4 },
    { path: [[30, 37.2]], wait: 4 },
    { path: [[4, 44], [4, 4], [64, 4], [64, 44]], wait: 3, speed: 1.7 },
    { path: [[47, 33], [51, 29], [51, 26], [51, 29]], wait: 2, speed: 1.4 },
    { path: [[22, 33.5]], wait: 4 },
    { path: [[55, 15], [51, 16.5], [46.5, 15], [46.5, 19], [46.5, 15], [51, 16.5]], wait: 2, speed: 1.3 },
  ],
  cameras: [
    { id: 'cam1', x: 26.6, y: 2.8, z: 28, yaw: 0.785, sweep: 1.2, period: 8, range: 15 },
    { id: 'cam2', x: 8.6, y: 2.8, z: 26, yaw: PI / 2, sweep: 0.4, period: 6, range: 26, fov: 0.5 },
    { id: 'cam3', x: 59.4, y: 2.8, z: 26, yaw: -PI / 2, sweep: 0.4, period: 7, range: 26, fov: 0.5 },
    { id: 'cam4', x: 24.6, y: 2.8, z: 8.6, yaw: 0.785, sweep: 1.2, period: 9, range: 17 },
    { id: 'cam5', x: 8.6, y: 2.8, z: 24.4, yaw: 2.356, sweep: 1.0, period: 8, range: 14 },
  ],
  lasers: [
    { id: 'l1', a: [14, 1.3, 19.9], b: [18, 1.3, 19.9] },
    { id: 'l2', a: [14, 0.45, 13], b: [18, 0.45, 13] },
    { id: 'l3', a: [14, 1.3, 10.4], b: [18, 1.3, 10.4] },
  ],
  panels: [
    { id: 'hack1', x: 55.3, z: 36.25, rot: PI, game: 'hack', controls: ['cam1', 'cam2', 'cam3', 'cam4', 'cam5'], effect: 'off' },
    { id: 'hack2', x: 46.5, z: 8.25, rot: 0, game: 'hack', controls: ['l1', 'l2', 'l3'], effect: 'off' },
  ],
  events: [
    { t: 'shift', at: 150, path: [[34, 44.5], [34, 42], [34, 30], [34, 27], [34, 26], [22, 26], [46, 26]] },
    { t: 'patrolCar', path: [[0, 48.5], [68, 48.5]], period: 90 },
    { t: 'phone', at: 90, x: 28, z: 36 },
    { t: 'flicker', period: 45 },
  ],
  lights: [
    { x: 16, y: 2.8, z: 14, color: DIM, intensity: 0.5, dist: 10 }, { x: 16, y: 2.8, z: 22, color: DIM, intensity: 0.4, dist: 8 },
    { x: 30, y: 2.8, z: 15.5, color: OFFICE, intensity: 0.7, dist: 11 }, { x: 38, y: 2.8, z: 15.5, color: OFFICE, intensity: 0.7, dist: 11 }, { x: 33, y: 2.8, z: 22, color: OFFICE, intensity: 0.5, dist: 9 },
    { x: 46.5, y: 2.8, z: 15, color: WARM, intensity: 0.6, dist: 9 }, { x: 55.5, y: 2.8, z: 15, color: WARM, intensity: 0.6, dist: 9 },
    { x: 17, y: 2.8, z: 34, color: OFFICE, intensity: 0.7, dist: 11 }, { x: 34, y: 2.8, z: 35, color: OFFICE, intensity: 0.8, dist: 12 }, { x: 51, y: 2.8, z: 31, color: OFFICE, intensity: 0.7, dist: 10 },
    { x: 20, y: 2.8, z: 26, color: DIM, intensity: 0.25, dist: 7 }, { x: 40, y: 2.8, z: 26, color: DIM, intensity: 0.25, dist: 7 },
    { x: 50, y: 2.8, z: 39, color: DIM, intensity: 0.4, dist: 8 },
    { x: 6, y: 6, z: 20, color: MOON, intensity: 0.4, dist: 22 }, { x: 62, y: 6, z: 20, color: MOON, intensity: 0.4, dist: 22 }, { x: 34, y: 5, z: 45, color: SODIUM, intensity: 0.8, dist: 14 },
  ],
};
