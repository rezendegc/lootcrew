import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 4 - Jewelry store. Building x10-34, z8-26. Showroom in front (z15-26), staff / workshop / office behind.
const SHOP = 0xfff2d8, WARM = 0xffcf8a, MOON = 0x6f8fc9, LAMP = 0xffc070;
export default {
  id: 'jewelry', name: 'Blackwell & Sons Jewelers', blurb: 'Glass showroom, sweeping cameras and window-shoppers on the pavement.', order: 4,
  timeLimit: 330, police: 60, difficulty: 3,
  ambient: 'night', ground: 'asphalt',
  bounds: [0, 0, 44, 44], guardZone: [3, 2, 41, 32],
  van: { x: 30, z: 38.5, rot: -PI / 2 },
  floors: [
    { rect: [0, 26, 44, 33], mat: 'concrete' },
    { rect: [10, 15, 34, 26], mat: 'marble' }, { rect: [10, 8, 18, 15], mat: 'tile' }, { rect: [18, 8, 26, 15], mat: 'concrete' }, { rect: [26, 8, 34, 15], mat: 'carpet' },
  ],
  ceilingH: 3,
  walls: [...R(10, 8, 34, 26), H(15, 10, 34), V(18, 8, 15), V(26, 8, 15)],
  doors: [
    dx('front', 22, 26, 'pick'), dx('dock', 14, 8, 'pick'),
    dx('d_staff', 14, 15), dx('d_work', 22, 15, 'pick'),
    dz('d_sw', 18, 11.5), dz('d_off', 26, 11.5, 'keypad', { code: '1987' }),
  ],
  windows: [wx(14, 26, 5), wx(30, 26, 5), wz(10, 21, 2)],
  props: [
    // showroom (displays are 1.1 m: crouch cover)
    { t: 'display', x: 16, z: 19.5, w: 1.2, d: 0.6, h: 1.1 }, { t: 'display', x: 25, z: 19.5, w: 1.2, d: 0.6, h: 1.1 }, { t: 'display', x: 31, z: 19.5, w: 1.2, d: 0.6, h: 1.1 },
    { t: 'display', x: 13, z: 23, w: 1.2, d: 0.6, h: 1.1 }, { t: 'display', x: 20, z: 23, w: 1.2, d: 0.6, h: 1.1 }, { t: 'display', x: 24, z: 23, w: 1.2, d: 0.6, h: 1.1 }, { t: 'display', x: 31, z: 23, w: 1.2, d: 0.6, h: 1.1 },
    { t: 'counter', x: 14, z: 16.8, w: 4, d: 0.6, h: 1.05 }, { t: 'counter', x: 30, z: 16.8, w: 4, d: 0.6, h: 1.05 },
    { t: 'couch', x: 10.6, z: 22.5, rot: PI / 2, w: 1.8, d: 0.7, h: 0.45 }, { t: 'plant', x: 33.2, z: 16.4, w: 0.5, d: 0.5, h: 1.3 }, { t: 'plant', x: 10.7, z: 25.3, w: 0.5, d: 0.5, h: 1.3 },
    // staff room
    { t: 'table', x: 13, z: 10.5, w: 1.4, d: 0.8, h: 0.75 }, { t: 'fridge', x: 16.8, z: 8.6, w: 0.7, d: 0.7, h: 1.8 }, { t: 'sink', x: 11, z: 8.6, w: 1.0, d: 0.6, h: 1.05 },
    // workshop
    { t: 'desk', x: 22, z: 9.2, w: 2.4, d: 0.8, h: 0.9 }, { t: 'chair', x: 22, z: 10.3, w: 0.5, d: 0.5, h: 0.9 }, { t: 'cabinet', x: 25.6, z: 13.6, rot: PI / 2, w: 1, d: 0.5, h: 1.3 },
    { t: 'shelf', x: 19.2, z: 14.3, w: 1.2, d: 0.5, h: 1.8 },
    // back office
    { t: 'desk', x: 30, z: 9.5, w: 1.6, d: 0.8, h: 0.76 }, { t: 'chair', x: 30, z: 10.6, w: 0.5, d: 0.5, h: 0.9 }, { t: 'bookshelf', x: 27.2, z: 8.4, w: 1.0, d: 0.4, h: 2.1 },
    { t: 'plant', x: 33.2, z: 14.2, w: 0.5, d: 0.5, h: 1.2 },
    // alley / street
    { t: 'crate', x: 20, z: 5.2, w: 1, d: 1, h: 1 }, { t: 'car', x: 7, z: 36, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'locker', x: 17.5, z: 13.2, rot: PI / 2 }, { t: 'dumpster', x: 28, z: 4.8 }, { t: 'bush', x: 38.5, z: 15 }, { t: 'bush', x: 4.5, z: 14 }, { t: 'closet', x: 33.4, z: 24.8, rot: PI },
  ],
  loot: [
    { id: 'ring_a', t: 'jewels', x: 13, z: 19.5, value: 3500, inside: 'case_a' },
    { id: 'patek', t: 'watch', x: 19, z: 19.5, value: 5500, inside: 'case_b' },
    { id: 'ring_c', t: 'jewels', x: 28, z: 19.5, value: 4000, inside: 'case_c' },
    { id: 'blue_diamond', t: 'diamond', x: 16.5, z: 23, value: 9000, inside: 'case_d' },
    { id: 'rolex', t: 'watch', x: 27.5, z: 23, value: 4500, inside: 'case_e' },
    { id: 'register', t: 'cash', x: 29, z: 16.8, y: 1.1, value: 1500 },
    { id: 'gold_bars', t: 'gold', x: 22, z: 9.2, y: 0.95, value: 3000 },
    { id: 'office_laptop', t: 'laptop', x: 30, z: 9.5, y: 0.8, value: 1800 },
    { id: 'safe_diamond', t: 'diamond', x: 33.4, z: 12, value: 12000, inside: 'safe' },
    { id: 'safe_bonds', t: 'bonds', x: 33.4, z: 12, value: 4000, inside: 'safe' },
    { id: 'safe_cash', t: 'cash', x: 33.4, z: 12, value: 3500, inside: 'safe' },
  ],
  containers: [
    { id: 'case_a', t: 'case', x: 13, z: 19.5, game: 'glass' }, { id: 'case_b', t: 'case', x: 19, z: 19.5, game: 'steady' },
    { id: 'case_c', t: 'case', x: 28, z: 19.5, game: 'glass' }, { id: 'case_d', t: 'case', x: 16.5, z: 23, game: 'steady' }, { id: 'case_e', t: 'case', x: 27.5, z: 23, game: 'glass' },
    { id: 'safe', t: 'safe', x: 33.4, z: 12, rot: -PI / 2, game: 'safe', code: '36-12-48' },
  ],
  cards: [],
  notes: [
    { x: 31, z: 16.8, y: 1.1, text: 'Office keypad code is 1987 (the shop opened that year). Change it, Marcus!' },
    { x: 21, z: 9.2, y: 0.95, text: 'Safe: 36 right, 12 left, 48 right. Do NOT write this down.' },
  ],
  guards: [
    { path: [[22, 17.5], [22, 21.2], [11.8, 21.2], [11.8, 24.7], [22, 24.7], [32.3, 24.7], [32.3, 21.2], [22, 21.2]], wait: 2, speed: 1.4 },
    { path: [[13, 12.5], [18, 11.5], [24, 11.5], [18, 11.5]], wait: 3, speed: 1.4 },
    { path: [[7, 29.5], [7, 4.5], [37, 4.5], [37, 29.5]], wait: 3, speed: 1.6 },
    { path: [[32.6, 25.1]], wait: 4 },
  ],
  cameras: [
    { id: 'cam1', x: 10.5, y: 2.8, z: 15.5, yaw: 0.785, sweep: 1.2, period: 7, range: 15 },
    { id: 'cam2', x: 33.5, y: 2.8, z: 15.5, yaw: -0.785, sweep: 1.2, period: 8, range: 15 },
    { id: 'cam3', x: 10.5, y: 2.8, z: 25.5, yaw: 2.356, sweep: 1.2, period: 9, range: 15 },
    { id: 'cam4', x: 33.5, y: 2.8, z: 25.5, yaw: -2.356, sweep: 1.2, period: 10, range: 15 },
  ],
  lasers: [],
  panels: [{ id: 'loop1', x: 10.9, z: 8.3, rot: 0, game: 'loop', controls: ['cam1', 'cam2', 'cam3', 'cam4'], effect: 'loop' }],
  events: [
    { t: 'civilian', path: [[0, 28.3], [44, 28.3]], period: 35 },
    { t: 'civilian', path: [[44, 29.8], [0, 29.8]], period: 52 },
    { t: 'phone', at: 150, x: 12, z: 18.5 },
    { t: 'flicker', period: 60 },
  ],
  lights: [
    { x: 16, y: 2.8, z: 20, color: SHOP, intensity: 1.0, dist: 10 }, { x: 28, y: 2.8, z: 20, color: SHOP, intensity: 1.0, dist: 10 }, { x: 22, y: 2.8, z: 24, color: SHOP, intensity: 0.9, dist: 9 },
    { x: 14, y: 2.7, z: 11, color: WARM, intensity: 0.6, dist: 8 }, { x: 22, y: 2.7, z: 11.5, color: WARM, intensity: 0.6, dist: 8 }, { x: 30, y: 2.7, z: 11.5, color: WARM, intensity: 0.6, dist: 8 },
    { x: 8, y: 5, z: 30, color: LAMP, intensity: 0.9, dist: 14 }, { x: 36, y: 5, z: 30, color: LAMP, intensity: 0.9, dist: 14 },
    { x: 22, y: 6, z: 3, color: MOON, intensity: 0.4, dist: 18 }, { x: 5, y: 6, z: 14, color: MOON, intensity: 0.4, dist: 16 },
  ],
};
