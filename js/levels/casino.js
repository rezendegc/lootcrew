import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 7 - Casino back-of-house. Building x8-62, z8-44. North: casino floor (z8-24). Corridor z24-27.
// South row (west->east): cash cage + count room | security | kitchen | staff lounge | dock storage. Doors to the street on the south wall.
const CASINO = 0xff9a5a, VIOLET = 0xb070ff, FLUO = 0xe6f2ff, WARM = 0xffcf8a, MOON = 0x6f8fc9, SODIUM = 0xffb25a;
export default {
  id: 'casino', name: 'Golden Mirage Casino', blurb: 'Back-of-house: cameras in every corner, a cash cage and a security room full of monitors.', order: 7,
  timeLimit: 540, police: 50, difficulty: 4,
  ambient: 'night', ground: 'asphalt',
  bounds: [0, 0, 70, 62], guardZone: [2, 2, 68, 50],
  van: { x: 50, z: 56, rot: PI / 2 },
  floors: [
    { rect: [0, 50, 70, 62], mat: 'concrete' },
    { rect: [8, 8, 62, 24], mat: 'carpet' }, { rect: [8, 24, 62, 27], mat: 'concrete' },
    { rect: [8, 27, 24, 36], mat: 'tile' }, { rect: [8, 36, 24, 44], mat: 'tile', dark: true }, { rect: [24, 27, 34, 44], mat: 'tile' },
    { rect: [34, 27, 46, 44], mat: 'tile' }, { rect: [46, 27, 54, 44], mat: 'carpet' }, { rect: [54, 27, 62, 44], mat: 'concrete' },
  ],
  ceilingH: 3.2,
  walls: [
    ...R(8, 8, 62, 44), H(24, 8, 62), H(27, 8, 62), H(36, 8, 24),
    V(24, 27, 44), V(34, 27, 44), V(46, 27, 44), V(54, 27, 44),
  ],
  doors: [
    dx('staff', 50, 44, 'pick'), dx('dock', 58, 44, 'pick'), dz('valet', 62, 16, 'pick'),
    dx('d_floor', 35, 24), dx('d_cage', 16, 27, 'pick'), dx('d_count', 16, 36, 'keypad', { code: '5821' }),
    dx('d_security', 29, 27, 'pick'), dx('d_kitchen', 40, 27), dx('d_lounge', 50, 27), dx('d_storage', 58, 27),
    dz('d_k_lounge', 46, 35.5), dz('d_lounge_st', 54, 35.5),
  ],
  windows: [wx(20, 8, 4), wx(50, 8, 4), wz(8, 16, 3), wz(62, 10, 2)],
  props: [
    // casino floor
    { t: 'cabinet', x: 14, z: 12, w: 8, d: 1.6, h: 1.8 }, { t: 'cabinet', x: 14, z: 19, w: 8, d: 1.6, h: 1.8 }, { t: 'cabinet', x: 52, z: 12, w: 8, d: 1.6, h: 1.8 }, { t: 'cabinet', x: 52, z: 19, w: 8, d: 1.6, h: 1.8 },
    { t: 'table', x: 30, z: 12, w: 2.4, d: 1.2, h: 0.9 }, { t: 'table', x: 36, z: 12, w: 2.4, d: 1.2, h: 0.9 }, { t: 'table', x: 42, z: 12, w: 2.4, d: 1.2, h: 0.9 },
    { t: 'table', x: 30, z: 19, w: 2.4, d: 1.2, h: 0.9 }, { t: 'table', x: 36, z: 19, w: 2.4, d: 1.2, h: 0.9 }, { t: 'table', x: 42, z: 19, w: 2.4, d: 1.2, h: 0.9 },
    { t: 'counter', x: 35, z: 9.4, w: 8, d: 0.8, h: 1.1 }, { t: 'pillar', x: 21, z: 9.4, w: 1.0, d: 1.0, h: 3.2 }, { t: 'pillar', x: 49, z: 9.4, w: 1.0, d: 1.0, h: 3.2 },
    { t: 'plant', x: 9.2, z: 22.8, w: 0.6, d: 0.6, h: 1.4 }, { t: 'plant', x: 60.8, z: 22.8, w: 0.6, d: 0.6, h: 1.4 },
    // cash cage + count room
    { t: 'counter', x: 14, z: 32, w: 6, d: 0.8, h: 1.05 }, { t: 'cabinet', x: 22.8, z: 28.6, w: 1.2, d: 0.5, h: 1.9 }, { t: 'crate', x: 21, z: 33.5, w: 1, d: 1, h: 1 },
    { t: 'table', x: 12, z: 39, w: 2.4, d: 1, h: 0.9 }, { t: 'table', x: 19, z: 39, w: 2.4, d: 1, h: 0.9 }, { t: 'desk', x: 14, z: 43, w: 1.6, d: 0.8, h: 0.76 },
    // security room
    { t: 'desk', x: 29, z: 38, w: 3, d: 0.9, h: 0.76 }, { t: 'chair', x: 29, z: 39.2, w: 0.6, d: 0.6, h: 0.9 }, { t: 'server', x: 32.8, z: 42.6, w: 1.2, d: 0.9, h: 2 },
    { t: 'tv', x: 24.4, z: 33, rot: PI / 2, w: 1.6, d: 0.4, h: 0.9 },
    // kitchen
    { t: 'counter', x: 37, z: 28, w: 3, d: 0.6, h: 1.05 }, { t: 'counter', x: 43.2, z: 28, w: 3, d: 0.6, h: 1.05 }, { t: 'table', x: 40, z: 35, w: 3, d: 1.2, h: 0.9 },
    { t: 'fridge', x: 45.2, z: 42.8, w: 1.2, d: 0.8, h: 1.9 }, { t: 'sink', x: 36, z: 43.5, w: 1.6, d: 0.6, h: 1.05 }, { t: 'shelf', x: 40, z: 43.6, w: 2.4, d: 0.5, h: 1.8 },
    // lounge
    { t: 'table', x: 50, z: 32, w: 1.6, d: 1, h: 0.75 }, { t: 'couch', x: 47.3, z: 39.5, rot: PI / 2, w: 2, d: 0.9, h: 0.9 }, { t: 'fridge', x: 53.4, z: 28.6, w: 1, d: 0.8, h: 1.9 },
    { t: 'tv', x: 46.3, z: 32, rot: PI / 2, w: 1.2, d: 0.4, h: 0.8 },
    // dock storage
    { t: 'boxes', x: 60.3, z: 30, w: 2.2, d: 1.4, h: 1.3 }, { t: 'crate', x: 60.8, z: 34, w: 1, d: 1, h: 1 }, { t: 'crate', x: 55.4, z: 40, w: 1.2, d: 1.2, h: 1.2 }, { t: 'boxes', x: 60.4, z: 40.5, w: 2.2, d: 1.4, h: 1.3 },
    // outside
    { t: 'car', x: 14, z: 46.5, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 30, z: 56, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'locker', x: 53.5, z: 38, rot: -PI / 2 }, { t: 'locker', x: 53.5, z: 41, rot: -PI / 2 }, { t: 'closet', x: 33.4, z: 29, rot: -PI / 2 }, { t: 'closet', x: 9, z: 41.5, rot: PI / 2 },
    { t: 'dumpster', x: 40, z: 46.5 }, { t: 'dumpster', x: 65, z: 28 }, { t: 'bush', x: 5.5, z: 18 }, { t: 'bush', x: 35, z: 5.2 },
  ],
  loot: [
    { id: 'chips1', t: 'cash', x: 30, z: 12, y: 0.95, value: 5000 }, { id: 'chips2', t: 'cash', x: 42, z: 12, y: 0.95, value: 5000 },
    { id: 'chips3', t: 'cash', x: 30, z: 19, y: 0.95, value: 5000 }, { id: 'chips4', t: 'cash', x: 42, z: 19, y: 0.95, value: 5000 },
    { id: 'jackpot', t: 'diamond', x: 30, z: 23.2, value: 25000, inside: 'jackpot_case' },
    { id: 'drawer1', t: 'cash', x: 11.8, z: 32, y: 1.1, value: 8000 }, { id: 'drawer2', t: 'cash', x: 14, z: 32, y: 1.1, value: 8000 }, { id: 'drawer3', t: 'cash', x: 16.5, z: 32, y: 1.1, value: 8000 },
    { id: 'cage_gold', t: 'gold', x: 21, z: 33.5, y: 1.1, value: 20000 },
    { id: 'count1', t: 'cash', x: 12, z: 39, y: 0.95, value: 10000 }, { id: 'count2', t: 'cash', x: 19, z: 39, y: 0.95, value: 10000 },
    { id: 'vault_cash', t: 'cash', x: 22.7, z: 41.5, value: 60000, inside: 'count_safe' },
    { id: 'vault_gold', t: 'gold', x: 22.7, z: 41.5, value: 50000, inside: 'count_safe' },
    { id: 'vault_diamond', t: 'diamond', x: 22.7, z: 41.5, value: 40000, inside: 'count_safe' },
    { id: 'sec_laptop', t: 'laptop', x: 29, z: 38, y: 0.85, value: 8000 },
    { id: 'lounge_tv', t: 'tv', x: 46.3, z: 32, y: 0.9, value: 4000, heavy: true },
    { id: 'storage_gold', t: 'gold', x: 60.8, z: 34, y: 1.1, value: 15000 },
    { id: 'storage_bonds', t: 'bonds', x: 55.4, z: 40, y: 1.3, value: 12000 },
  ],
  containers: [
    { id: 'jackpot_case', t: 'case', x: 30, z: 23.2, game: 'steady' },
    { id: 'count_safe', t: 'safe', x: 22.7, z: 41.5, rot: -PI / 2, game: 'safe', code: '08-15-23' },
  ],
  cards: [],
  notes: [
    { x: 29, z: 37.5, y: 0.85, text: 'Count room door code: 5821. Rotates monthly - tell no one.' },
    { x: 50, z: 31.7, y: 0.8, text: 'Count room safe: 08-15-23. Pit boss only. (burn after reading)' },
    { x: 37, z: 28, y: 1.1, text: 'Security panel loops the cameras for half a minute - guard hates it.' },
  ],
  guards: [
    { path: [[10, 25.5], [60, 25.5]], wait: 1, speed: 1.5 },
    { path: [[26, 10], [26, 21.8], [44.5, 21.8], [44.5, 10]], wait: 2, speed: 1.4 },
    { path: [[10, 15.5], [22, 15.5], [49, 15.5], [58, 15.5]], wait: 2, speed: 1.4 },
    { path: [[29, 36]], wait: 4 },
    { path: [[14, 29.5]], wait: 4 },
    { path: [[4, 48], [4, 4], [66, 4], [66, 48]], wait: 3, speed: 1.7 },
    { path: [[58, 41.5], [58, 28.5], [58, 25.5], [50, 25.5], [50, 27], [50, 29.5], [50, 27], [50, 25.5], [58, 25.5], [58, 28.5]], wait: 2, speed: 1.4 },
    { path: [[40, 31.5], [40, 27], [40, 25.5], [40, 27]], wait: 3, speed: 1.3 },
  ],
  cameras: [
    { id: 'cam1', x: 8.6, y: 2.9, z: 25.5, yaw: PI / 2, sweep: 0.4, period: 6, range: 26, fov: 0.5 },
    { id: 'cam2', x: 61.4, y: 2.9, z: 25.5, yaw: -PI / 2, sweep: 0.4, period: 7, range: 26, fov: 0.5 },
    { id: 'cam3', x: 8.6, y: 2.9, z: 8.6, yaw: 0.785, sweep: 1.2, period: 8, range: 20 },
    { id: 'cam4', x: 61.4, y: 2.9, z: 8.6, yaw: -0.785, sweep: 1.2, period: 9, range: 20 },
    { id: 'cam5', x: 35, y: 2.9, z: 23.6, yaw: PI, sweep: 1.8, period: 10, range: 15 },
    { id: 'cam6', x: 8.6, y: 2.9, z: 27.6, yaw: 0.785, sweep: 1.2, period: 7, range: 11 },
    { id: 'cam7', x: 23.4, y: 2.9, z: 43.4, yaw: -2.356, sweep: 1.2, period: 8, range: 10 },
    { id: 'cam8', x: 61.4, y: 2.9, z: 43.4, yaw: -2.356, sweep: 1.2, period: 9, range: 11 },
  ],
  lasers: [],
  panels: [{ id: 'loop1', x: 26.5, z: 43.75, rot: PI, game: 'loop', controls: ['cam1', 'cam2', 'cam3', 'cam4', 'cam5', 'cam6', 'cam7', 'cam8'], effect: 'loop' }],
  events: [
    { t: 'shift', at: 180, path: [[50, 47], [50, 44], [50, 41.5], [52.2, 41.5], [52.2, 29], [50, 29], [50, 27], [50, 25.5], [36, 25.5]] },
    { t: 'flicker', period: 35 },
    { t: 'phone', at: 110, x: 43, z: 31.5 },
    { t: 'patrolCar', path: [[0, 52.5], [70, 52.5]], period: 75 },
  ],
  lights: [
    { x: 16, y: 3, z: 15.5, color: CASINO, intensity: 0.8, dist: 14 }, { x: 36, y: 3, z: 15.5, color: VIOLET, intensity: 0.8, dist: 14 }, { x: 54, y: 3, z: 15.5, color: CASINO, intensity: 0.8, dist: 14 },
    { x: 20, y: 3, z: 25.5, color: FLUO, intensity: 0.5, dist: 9 }, { x: 36, y: 3, z: 25.5, color: FLUO, intensity: 0.5, dist: 9 }, { x: 52, y: 3, z: 25.5, color: FLUO, intensity: 0.5, dist: 9 },
    { x: 16, y: 3, z: 31, color: FLUO, intensity: 0.7, dist: 9 }, { x: 16, y: 3, z: 40, color: WARM, intensity: 0.4, dist: 8 }, { x: 29, y: 3, z: 35, color: 0x9ac4ff, intensity: 0.5, dist: 9 },
    { x: 40, y: 3, z: 35, color: FLUO, intensity: 0.8, dist: 10 }, { x: 50, y: 3, z: 35, color: WARM, intensity: 0.6, dist: 9 }, { x: 58, y: 3, z: 35, color: FLUO, intensity: 0.5, dist: 9 },
    { x: 50, y: 5, z: 47, color: SODIUM, intensity: 0.8, dist: 12 }, { x: 58, y: 5, z: 47, color: SODIUM, intensity: 0.8, dist: 12 }, { x: 6, y: 6, z: 30, color: MOON, intensity: 0.4, dist: 22 }, { x: 66, y: 6, z: 30, color: MOON, intensity: 0.4, dist: 22 },
  ],
};
