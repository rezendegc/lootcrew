import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 1 - Suburban house. Front door faces the street (south, +Z). House x8-28, z6-24.
const WARM = 0xffcf8a, MOON = 0x7a9bd8;
export default {
  id: 'house', name: 'Suburban House', blurb: 'Quiet street, sleepy homeowner. Learn to pick, hide and climb.', order: 1,
  timeLimit: 270, police: 60, difficulty: 1,
  ambient: 'night', ground: 'grass',
  bounds: [0, 0, 38, 40], guardZone: [3, 2, 35, 29],
  van: { x: 29, z: 35.5, rot: -PI / 2 },
  floors: [
    { rect: [0, 30, 38, 40], mat: 'concrete' },
    { rect: [8, 14, 17, 24], mat: 'wood' }, { rect: [8, 6, 17, 14], mat: 'tile' }, { rect: [17, 6, 19, 24], mat: 'wood' },
    { rect: [19, 6, 28, 14], mat: 'carpet' }, { rect: [19, 14, 23.5, 24], mat: 'wood' }, { rect: [23.5, 14, 28, 24], mat: 'carpet' },
  ],
  ceilingH: 3,
  walls: [
    ...R(8, 6, 28, 24),
    V(17, 6, 24), V(19, 6, 24), H(14, 8, 17), H(14, 19, 28), V(23.5, 14, 24),
  ],
  doors: [
    dx('front', 18, 24, 'pick'), dx('back', 18, 6, 'pick'),
    dz('d_kitchen', 17, 10), dz('d_living', 17, 19), dz('d_bed', 19, 10), dz('d_dining', 19, 19), dz('d_study', 23.5, 19),
  ],
  windows: [
    wx(12.5, 24, 2), wx(21, 24, 1.6), wx(26, 24, 1.6), wz(8, 10, 1.4), wz(28, 10, 1.6), wz(28, 19, 1.6), wx(12, 6, 1.4), wx(24, 6, 1.4),
  ],
  props: [
    // living room
    { t: 'tv', x: 8.4, z: 19, rot: PI / 2, w: 1.2, d: 0.4, h: 0.8 },
    { t: 'table', x: 10.2, z: 19, rot: PI / 2, w: 1.1, d: 0.6, h: 0.45 },
    { t: 'couch', x: 12.5, z: 19, rot: -PI / 2, w: 2.0, d: 0.9, h: 0.9 },
    { t: 'bookshelf', x: 15.5, z: 14.5, w: 1.0, d: 0.4, h: 2.1 },
    { t: 'chair', x: 9.6, z: 15.6, w: 0.9, d: 0.9, h: 0.9 },
    { t: 'table', x: 9.5, z: 23.2, w: 0.5, d: 0.5, h: 0.6 },
    { t: 'plant', x: 16.2, z: 23.2, w: 0.5, d: 0.5, h: 1.2 },
    // kitchen
    { t: 'fridge', x: 9.0, z: 6.5, w: 0.8, d: 0.8, h: 1.8 },
    { t: 'counter', x: 11, z: 6.4, w: 3.0, d: 0.6, h: 1.05 },
    { t: 'sink', x: 14.5, z: 6.4, w: 1.6, d: 0.6, h: 1.05 },
    { t: 'table', x: 12.5, z: 10.5, w: 1.6, d: 0.9, h: 0.9 },
    // bedroom
    { t: 'bed', x: 24, z: 7.1, w: 1.6, d: 2.0, h: 0.6 },
    { t: 'table', x: 22.4, z: 6.5, w: 0.5, d: 0.5, h: 0.5 },
    { t: 'table', x: 25.6, z: 6.5, w: 0.5, d: 0.5, h: 0.5 },
    { t: 'cabinet', x: 20.5, z: 13.4, w: 1.2, d: 0.5, h: 0.9 },
    // dining
    { t: 'table', x: 21.2, z: 19.5, rot: PI / 2, w: 1.8, d: 0.9, h: 0.76 },
    { t: 'cabinet', x: 21.2, z: 14.45, w: 1.4, d: 0.5, h: 1.7 },
    // study
    { t: 'desk', x: 26.2, z: 15, w: 1.6, d: 0.8, h: 0.76 },
    { t: 'chair', x: 26.2, z: 16.1, w: 0.5, d: 0.5, h: 0.9 },
    { t: 'bookshelf', x: 27.7, z: 21, rot: -PI / 2, w: 1.0, d: 0.4, h: 2.1 },
    { t: 'cabinet', x: 26, z: 23.5, w: 1.0, d: 0.5, h: 0.9 },
    // yard
    { t: 'car', x: 4, z: 19, w: 1.9, d: 4.4, h: 1.5 },
    { t: 'car', x: 32.5, z: 18, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'bush', x: 11, z: 26.5 }, { t: 'bush', x: 25, z: 26.5 }, { t: 'bush', x: 5.5, z: 10 }, { t: 'bush', x: 33.5, z: 9 }, { t: 'bush', x: 9, z: 3 },
    { t: 'closet', x: 27.4, z: 7, rot: -PI / 2 }, { t: 'closet', x: 24.5, z: 23.5, rot: PI },
  ],
  loot: [
    { id: 'tv', t: 'tv', x: 8.4, z: 19, value: 900, heavy: true },
    { id: 'figurine', t: 'figurine', x: 15.5, z: 14.5, y: 2.6, value: 1500, high: true },
    { id: 'cash_kitchen', t: 'cash', x: 12.5, z: 10.5, value: 400 },
    { id: 'watch', t: 'watch', x: 22.4, z: 6.5, y: 0.6, value: 600 },
    { id: 'jewels', t: 'jewels', x: 20.5, z: 13.4, value: 1800, inside: 'jewelbox' },
    { id: 'vase', t: 'vase', x: 21.2, z: 19.5, value: 700 },
    { id: 'laptop', t: 'laptop', x: 26.2, z: 15, value: 1200 },
    { id: 'bonds', t: 'bonds', x: 26, z: 23.5, value: 2000 },
  ],
  containers: [{ id: 'jewelbox', t: 'case', x: 20.5, z: 13.4, game: 'pick' }],
  cards: [],
  notes: [{ x: 16.4, z: 12.5, text: "Back door sticks - jiggle the pick. Dad's watch is on the nightstand. Don't wake him!" }],
  guards: [
    { path: [[14.3, 19]], wait: 3 },                                          // homeowner in front of the TV
    { path: [[18, 27], [18, 24], [18, 15], [18, 6], [18, 3.5], [30.5, 3.5], [30.5, 27]], wait: 2, speed: 1.4 },
  ],
  cameras: [], lasers: [], panels: [],
  events: [
    { t: 'civilian', path: [[0, 33], [38, 33]], period: 50 },
    { t: 'phone', at: 110, x: 16, z: 17 },
    { t: 'flicker', period: 70 },
  ],
  lights: [
    { x: 12.5, y: 2.6, z: 10, color: WARM, intensity: 0.7, dist: 9 }, { x: 12.5, y: 2.6, z: 19, color: WARM, intensity: 0.8, dist: 10 },
    { x: 18, y: 2.6, z: 15, color: WARM, intensity: 0.5, dist: 9 }, { x: 24, y: 2.6, z: 10, color: WARM, intensity: 0.6, dist: 9 },
    { x: 21, y: 2.6, z: 19, color: WARM, intensity: 0.6, dist: 8 }, { x: 26, y: 2.6, z: 19, color: WARM, intensity: 0.6, dist: 8 },
    { x: 6, y: 6, z: 4, color: MOON, intensity: 0.5, dist: 22 }, { x: 31, y: 6, z: 4, color: MOON, intensity: 0.5, dist: 22 },
    { x: 6, y: 6, z: 27, color: MOON, intensity: 0.5, dist: 22 }, { x: 31, y: 6, z: 27, color: MOON, intensity: 0.5, dist: 22 },
    { x: 18, y: 7, z: 34, color: MOON, intensity: 0.4, dist: 20 },
  ],
};
