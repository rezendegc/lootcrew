import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 3 - Art gallery. Building x8-44, z6-28. Rows: back (z6-13) | main hall (z13-20) | front (z20-28).
const GAL = 0xffe2b0, COOL = 0xb8d0ff, MOON = 0x6f8fc9;
export default {
  id: 'gallery', name: 'Meridian Art Gallery', blurb: 'Priceless paintings, glass cases and the first laser grids.', order: 3,
  timeLimit: 330, police: 60, difficulty: 2,
  ambient: 'night', ground: 'concrete',
  bounds: [0, 0, 52, 42], guardZone: [3, 2, 49, 32],
  van: { x: 34, z: 38.5, rot: -PI / 2 },
  floors: [
    { rect: [0, 32, 52, 42], mat: 'concrete' },
    { rect: [8, 13, 44, 20], mat: 'marble' }, { rect: [19, 20, 33, 28], mat: 'marble' }, { rect: [8, 20, 19, 28], mat: 'wood' }, { rect: [33, 20, 44, 28], mat: 'tile' },
    { rect: [8, 6, 21, 13], mat: 'wood' }, { rect: [21, 6, 29, 13], mat: 'carpet' }, { rect: [29, 6, 44, 13], mat: 'marble' },
  ],
  ceilingH: 3.4,
  walls: [...R(8, 6, 44, 28), H(13, 8, 44), H(20, 8, 44), V(19, 20, 28), V(33, 20, 28), V(21, 6, 13), V(29, 6, 13)],
  doors: [
    dx('front', 26, 28, 'pick'), dx('dock', 12, 6, 'pick'),
    dx('d_lobby', 26, 20), dx('d_w1', 13.5, 20), dx('d_e1', 38.5, 20),
    dx('d_w2', 14, 13), dx('d_office', 25, 13, 'keypad', { code: '0451' }), dx('d_e2', 36.5, 13),
  ],
  windows: [wx(21.5, 28, 2), wx(30.5, 28, 2), wx(13.5, 28, 2), wx(38.5, 28, 2), wz(8, 24, 2)],
  props: [
    // lobby
    { t: 'counter', x: 30.8, z: 22.5, w: 2.4, d: 0.8, h: 1.05 }, { t: 'plant', x: 20.2, z: 27.3, w: 0.5, d: 0.5, h: 1.3 }, { t: 'plant', x: 31.8, z: 27.3, w: 0.5, d: 0.5, h: 1.3 },
    { t: 'couch', x: 21, z: 24, rot: PI / 2, w: 1.8, d: 0.7, h: 0.45 },
    // west sculpture room
    { t: 'statue', x: 12, z: 24, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 16.5, z: 22.5, w: 0.9, d: 0.9, h: 1.9 }, { t: 'plant', x: 18, z: 27.3, w: 0.5, d: 0.5, h: 1.2 },
    // gift shop
    { t: 'shelf', x: 37, z: 23.5, w: 3, d: 0.6, h: 1.5 }, { t: 'shelf', x: 40, z: 23.5, w: 3, d: 0.6, h: 1.5 },
    { t: 'counter', x: 40.5, z: 26.8, w: 3, d: 0.6, h: 1.05 }, { t: 'shelf', x: 35, z: 26.7, w: 2, d: 0.5, h: 1.2 },
    // main hall
    { t: 'statue', x: 11, z: 14.6, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 16, z: 18.4, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 22, z: 14.6, w: 0.9, d: 0.9, h: 1.9 },
    { t: 'statue', x: 30, z: 18.4, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 39, z: 14.7, w: 0.9, d: 0.9, h: 1.9 },
    { t: 'table', x: 18, z: 18.6, w: 2, d: 0.6, h: 0.45 }, { t: 'table', x: 34, z: 18.6, w: 2, d: 0.6, h: 0.45 }, { t: 'table', x: 28.5, z: 14.3, w: 2, d: 0.6, h: 0.45 },
    // old masters (W2)
    { t: 'table', x: 14, z: 9.5, w: 2, d: 0.6, h: 0.45 }, { t: 'crate', x: 19.8, z: 7.6, w: 1, d: 1, h: 1 }, { t: 'boxes', x: 19.8, z: 8.8, w: 1, d: 1, h: 1 },
    { t: 'plant', x: 9, z: 12.3, w: 0.5, d: 0.5, h: 1.2 }, { t: 'statue', x: 10.5, z: 8.5, w: 0.9, d: 0.9, h: 1.9 },
    // curator office
    { t: 'desk', x: 25, z: 9.2, w: 1.6, d: 0.8, h: 0.76 }, { t: 'chair', x: 25, z: 10.3, w: 0.5, d: 0.5, h: 0.9 },
    { t: 'cabinet', x: 28.6, z: 8.5, rot: -PI / 2, w: 1.2, d: 0.5, h: 1.3 }, { t: 'plant', x: 22, z: 12.3, w: 0.5, d: 0.5, h: 1.0 },
  ],
  hides: [
    { t: 'closet', x: 32.4, z: 26, rot: PI / 2 }, { t: 'closet', x: 9, z: 6.9, rot: PI },
    { t: 'bush', x: 45.5, z: 20 }, { t: 'bush', x: 6.5, z: 18 }, { t: 'dumpster', x: 28, z: 4.8 },
  ],
  loot: [
    { id: 'pA', t: 'painting', x: 10, z: 13.3, y: 1.6, value: 2100 },
    { id: 'pB', t: 'painting', x: 19, z: 13.3, y: 2.6, value: 2500, high: true },
    { id: 'pC', t: 'painting', x: 32, z: 13.3, y: 1.6, value: 2200 },
    { id: 'pD', t: 'painting', x: 41, z: 13.3, y: 2.6, value: 3000, high: true },
    { id: 'pE', t: 'painting', x: 22, z: 19.7, y: 1.6, value: 2000 },
    { id: 'pF', t: 'painting', x: 38, z: 19.7, y: 1.6, value: 2300 },
    { id: 'pG', t: 'painting', x: 8.3, z: 9.5, y: 2.6, value: 2800, high: true },
    { id: 'pH', t: 'painting', x: 16, z: 6.3, y: 1.6, value: 2500 },
    { id: 'crown', t: 'crown', x: 31.5, z: 8.5, value: 3500, inside: 'case_a' },
    { id: 'artifact', t: 'artifact', x: 41.5, z: 8.5, value: 2500, inside: 'case_b' },
    { id: 'jewels', t: 'jewels', x: 36.5, z: 7.3, value: 2800, inside: 'case_c' },
    { id: 'vase', t: 'vase', x: 13.5, z: 26.3, value: 2000, inside: 'case_w1' },
    { id: 'laptop', t: 'laptop', x: 25, z: 9.2, y: 0.8, value: 1500 },
    { id: 'bonds', t: 'bonds', x: 28.6, z: 8.5, y: 1.4, value: 1800 },
    { id: 'shopcash', t: 'cash', x: 40.5, z: 26.8, y: 1.1, value: 700 },
  ],
  containers: [
    { id: 'case_a', t: 'case', x: 31.5, z: 8.5, game: 'glass' }, { id: 'case_b', t: 'case', x: 41.5, z: 8.5, game: 'glass' },
    { id: 'case_c', t: 'case', x: 36.5, z: 7.3, game: 'glass' }, { id: 'case_w1', t: 'case', x: 13.5, z: 26.3, game: 'glass' },
  ],
  cards: [],
  notes: [
    { x: 41.8, z: 26.8, y: 1.1, text: 'Curator office keypad: 0451 (founder\'s birthday). Fuse box for the vault-room lasers is on this wall.' },
    { x: 35, z: 26.7, y: 1.3, text: 'Reminder: treasure room lasers armed 10pm. Crouch under the high beam, hop the low one.' },
  ],
  guards: [
    { path: [[10, 16.5], [42, 16.5]], wait: 2, speed: 1.5 },
    { path: [[22.5, 22], [22.5, 26.5], [27.5, 26.5], [27.5, 22]], wait: 3, speed: 1.4 },
    { path: [[16, 9], [14, 13], [14, 17.5], [19, 17.5], [14, 13]], wait: 2, speed: 1.4 },
    { path: [[5, 30], [5, 3.5], [47, 3.5], [47, 30]], wait: 3, speed: 1.6 },
  ],
  cameras: [
    { id: 'cam1', x: 8.6, y: 2.9, z: 13.3, yaw: PI / 2, sweep: 0.9, period: 9, range: 15 },
    { id: 'cam2', x: 43.4, y: 2.9, z: 19.7, yaw: -PI / 2, sweep: 0.9, period: 9, range: 15 },
    { id: 'cam3', x: 19.5, y: 2.9, z: 27.4, yaw: 2.356, sweep: 1.1, period: 8, range: 11 },
    { id: 'cam4', x: 43.4, y: 2.9, z: 6.6, yaw: -0.785, sweep: 1.0, period: 8, range: 12 },
  ],
  lasers: [
    { id: 'l1', a: [34, 0.45, 6.3], b: [34, 0.45, 12.8] },
    { id: 'l2', a: [39, 1.3, 6.3], b: [39, 1.3, 12.8] },
  ],
  panels: [
    { id: 'loop1', x: 24, z: 6.3, rot: 0, game: 'loop', controls: ['cam1', 'cam2', 'cam3', 'cam4'], effect: 'loop' },
    { id: 'fuse1', x: 43.75, z: 23.5, rot: -PI / 2, game: 'fuse', controls: ['l1', 'l2'], effect: 'off' },
  ],
  events: [
    { t: 'civilian', path: [[0, 34.5], [52, 34.5]], period: 45 },
    { t: 'phone', at: 120, x: 10, z: 22.2 },
    { t: 'flicker', period: 55 },
  ],
  lights: [
    { x: 14, y: 3, z: 16.5, color: GAL, intensity: 0.6, dist: 12 }, { x: 26, y: 3, z: 16.5, color: GAL, intensity: 0.6, dist: 12 }, { x: 38, y: 3, z: 16.5, color: GAL, intensity: 0.6, dist: 12 },
    { x: 26, y: 3, z: 24, color: GAL, intensity: 0.6, dist: 10 }, { x: 13.5, y: 3, z: 24, color: GAL, intensity: 0.5, dist: 9 }, { x: 38.5, y: 3, z: 24, color: COOL, intensity: 0.6, dist: 9 },
    { x: 14, y: 3, z: 9.5, color: GAL, intensity: 0.5, dist: 9 }, { x: 25, y: 3, z: 9.5, color: 0xffcf8a, intensity: 0.6, dist: 8 }, { x: 36.5, y: 3, z: 9.5, color: COOL, intensity: 0.7, dist: 10 },
    { x: 6, y: 6, z: 15, color: MOON, intensity: 0.4, dist: 20 }, { x: 46, y: 6, z: 15, color: MOON, intensity: 0.4, dist: 20 }, { x: 26, y: 6, z: 31, color: MOON, intensity: 0.4, dist: 20 },
  ],
};
