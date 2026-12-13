import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 5 - Mansion. Building x8-56, z8-40, front (z=40) faces the drive/street at south.
// Centre block x24-40: foyer (z30-40), ballroom (z18-30), study (z8-18, red keycard).
// West wing x8-22 (library / kitchen / dining), east wing x42-56 (master / guest / game room); corridors x22-24 and x40-42.
const WARM = 0xffcf8a, CAND = 0xffb870, MOON = 0x6f8fc9;
export default {
  id: 'mansion', name: 'Hollingsworth Mansion', blurb: 'Two wings, a locked study and a safe whose combination is scattered over the house.', order: 5,
  timeLimit: 420, police: 60, difficulty: 3,
  ambient: 'night', ground: 'grass',
  bounds: [0, 0, 64, 58], guardZone: [2, 2, 62, 46],
  van: { x: 32, z: 52, rot: -PI / 2 },
  floors: [
    { rect: [0, 47, 64, 58], mat: 'concrete' }, { rect: [26, 40, 38, 47], mat: 'concrete' },
    { rect: [24, 30, 40, 40], mat: 'marble' }, { rect: [24, 18, 40, 30], mat: 'wood' }, { rect: [24, 8, 40, 18], mat: 'carpet' },
    { rect: [22, 8, 24, 40], mat: 'wood' }, { rect: [40, 8, 42, 40], mat: 'wood' },
    { rect: [8, 30, 22, 40], mat: 'wood' }, { rect: [8, 20, 22, 30], mat: 'tile' }, { rect: [8, 8, 22, 20], mat: 'wood' },
    { rect: [42, 30, 56, 40], mat: 'wood' }, { rect: [42, 20, 56, 30], mat: 'carpet' }, { rect: [42, 8, 56, 20], mat: 'carpet' },
  ],
  ceilingH: 3.4,
  walls: [
    ...R(8, 8, 56, 40),
    V(22, 8, 40), V(24, 8, 40), V(40, 8, 40), V(42, 8, 40),
    H(30, 8, 22), H(20, 8, 22), H(30, 42, 56), H(20, 42, 56), H(30, 24, 40), H(18, 24, 40),
  ],
  doors: [
    dx('front', 32, 40, 'pick'), dz('service', 8, 25, 'pick'),
    dz('w_dining', 22, 35), dz('w_kitchen', 22, 25), dz('w_library', 22, 14),
    dz('e_game', 42, 35), dz('e_guest', 42, 25), dz('e_master', 42, 14),
    dz('f_w', 24, 35), dz('f_e', 40, 35), dz('b_w', 24, 24), dz('b_e', 40, 24),
    dx('f_b', 32, 30), dx('study', 32, 18, 'card:red'),
  ],
  windows: [
    wx(27, 40, 2), wx(37, 40, 2), wx(15, 40, 3), wx(49, 40, 3), wx(15, 8, 3), wx(49, 8, 3),
    wz(8, 28, 1.4), wz(8, 35, 2), wz(8, 14, 2), wz(56, 32, 1.4), wz(56, 25, 1.6), wz(56, 14, 2),
  ],
  props: [
    // foyer
    { t: 'table', x: 32, z: 36, w: 1.4, d: 1.4, h: 0.9 }, { t: 'statue', x: 26, z: 32.3, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 38, z: 32.3, w: 0.9, d: 0.9, h: 1.9 },
    { t: 'plant', x: 25.2, z: 39.3, w: 0.6, d: 0.6, h: 1.4 }, { t: 'plant', x: 38.8, z: 39.3, w: 0.6, d: 0.6, h: 1.4 },
    // ballroom
    { t: 'piano', x: 36.5, z: 20.5, w: 1.6, d: 2.0, h: 1.0 }, { t: 'pillar', x: 28, z: 23, w: 0.8, d: 0.8, h: 3 }, { t: 'pillar', x: 36, z: 23, w: 0.8, d: 0.8, h: 3 },
    { t: 'couch', x: 28, z: 27.5, rot: PI / 2, w: 2, d: 0.9, h: 0.9 }, { t: 'couch', x: 36, z: 27.5, rot: -PI / 2, w: 2, d: 0.9, h: 0.9 },
    { t: 'table', x: 32, z: 27.5, w: 1.0, d: 1.0, h: 0.45 }, { t: 'statue', x: 25.2, z: 19.2, w: 0.9, d: 0.9, h: 1.9 },
    // study
    { t: 'desk', x: 32, z: 11.5, w: 2, d: 0.9, h: 0.76 }, { t: 'chair', x: 32, z: 12.9, w: 0.6, d: 0.6, h: 0.9 },
    { t: 'bookshelf', x: 26.5, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'bookshelf', x: 27.6, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'bookshelf', x: 36, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'bookshelf', x: 37.1, z: 8.4, w: 1, d: 0.4, h: 2.1 },
    { t: 'chair', x: 27, z: 15.5, w: 0.9, d: 0.9, h: 0.9 }, { t: 'couch', x: 36, z: 15.5, w: 2, d: 0.9, h: 0.9 },
    // library
    { t: 'bookshelf', x: 8.4, z: 10, rot: PI / 2, w: 2, d: 0.4, h: 2.1 }, { t: 'bookshelf', x: 8.4, z: 17.5, rot: PI / 2, w: 2, d: 0.4, h: 2.1 },
    { t: 'bookshelf', x: 10.5, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'bookshelf', x: 11.7, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'bookshelf', x: 18.5, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'bookshelf', x: 19.7, z: 8.4, w: 1, d: 0.4, h: 2.1 },
    { t: 'table', x: 14, z: 14, w: 1.4, d: 1.4, h: 0.75 }, { t: 'chair', x: 11.5, z: 16.5, w: 0.9, d: 0.9, h: 0.9 }, { t: 'chair', x: 16.5, z: 16.5, w: 0.9, d: 0.9, h: 0.9 },
    { t: 'desk', x: 18.5, z: 11, w: 1.6, d: 0.8, h: 0.76 }, { t: 'chair', x: 18.5, z: 12.1, w: 0.5, d: 0.5, h: 0.9 },
    // kitchen
    { t: 'table', x: 14, z: 25, w: 2.4, d: 1.1, h: 0.95 }, { t: 'counter', x: 11, z: 20.4, w: 4, d: 0.6, h: 1.05 }, { t: 'sink', x: 15.5, z: 20.4, w: 1.6, d: 0.6, h: 1.05 },
    { t: 'fridge', x: 20.4, z: 20.7, w: 0.9, d: 0.8, h: 1.9 }, { t: 'shelf', x: 9.3, z: 29.5, w: 1.5, d: 0.5, h: 1.8 },
    // dining
    { t: 'table', x: 14, z: 35, w: 4.2, d: 1.4, h: 0.8 }, { t: 'cabinet', x: 14, z: 39.4, w: 2.4, d: 0.5, h: 0.9 }, { t: 'cabinet', x: 9, z: 31.5, rot: PI / 2, w: 1.4, d: 0.5, h: 1.9 },
    // game room
    { t: 'table', x: 49, z: 35, w: 2.8, d: 1.5, h: 0.85 }, { t: 'counter', x: 49, z: 39.3, w: 4, d: 0.6, h: 1.05 }, { t: 'couch', x: 52, z: 35, rot: PI / 2, w: 2, d: 0.9, h: 0.9 },
    { t: 'tv', x: 55.6, z: 35, rot: -PI / 2, w: 1.6, d: 0.4, h: 0.9 }, { t: 'plant', x: 43, z: 31.2, w: 0.5, d: 0.5, h: 1.3 },
    // guest room
    { t: 'bed', x: 49, z: 21.2, w: 1.6, d: 2.0, h: 0.6 }, { t: 'table', x: 46.8, z: 20.7, w: 0.5, d: 0.5, h: 0.5 }, { t: 'table', x: 51.2, z: 20.7, w: 0.5, d: 0.5, h: 0.5 },
    { t: 'cabinet', x: 45.5, z: 29.4, w: 1.4, d: 0.5, h: 0.9 }, { t: 'chair', x: 53, z: 28.6, w: 0.9, d: 0.9, h: 0.9 },
    // master suite
    { t: 'bed', x: 49, z: 9.3, w: 2.0, d: 2.2, h: 0.6 }, { t: 'table', x: 46.6, z: 8.6, w: 0.5, d: 0.5, h: 0.55 }, { t: 'table', x: 51.4, z: 8.6, w: 0.5, d: 0.5, h: 0.55 },
    { t: 'couch', x: 46, z: 17.4, w: 2, d: 0.9, h: 0.9 }, { t: 'desk', x: 54.5, z: 14, rot: -PI / 2, w: 1.4, d: 0.6, h: 0.8 }, { t: 'plant', x: 43, z: 19, w: 0.5, d: 0.5, h: 1.3 },
    // grounds
    { t: 'statue', x: 32, z: 43.5, w: 1.6, d: 1.6, h: 1.8 }, { t: 'car', x: 50, z: 43, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 14, z: 43, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'closet', x: 39.4, z: 38.6, rot: -PI / 2 }, { t: 'closet', x: 21.4, z: 18.7, rot: PI / 2 }, { t: 'closet', x: 55.3, z: 26, rot: -PI / 2 }, { t: 'closet', x: 55.3, z: 18.4, rot: -PI / 2 },
    { t: 'closet', x: 21.4, z: 28.9, rot: PI / 2 },
    { t: 'bush', x: 6.5, z: 20 }, { t: 'bush', x: 57.5, z: 28 }, { t: 'bush', x: 24, z: 43 }, { t: 'bush', x: 40, z: 43 }, { t: 'bush', x: 30, z: 5.5 }, { t: 'bush', x: 60, z: 10 },
  ],
  loot: [
    { id: 'foyer_vase', t: 'vase', x: 32, z: 36, y: 0.95, value: 3000 },
    { id: 'piano_fig', t: 'figurine', x: 36.5, z: 20.5, y: 1.05, value: 3000 },
    { id: 'ball_paint', t: 'painting', x: 39.7, z: 26, y: 1.6, value: 4500 },
    { id: 'study_laptop', t: 'laptop', x: 32, z: 11.5, y: 0.8, value: 2500 },
    { id: 'study_paint', t: 'painting', x: 24.3, z: 13, y: 1.6, value: 5500 },
    { id: 'safe_gold', t: 'gold', x: 39.6, z: 12.5, value: 15000, inside: 'wall_safe' },
    { id: 'safe_diamond', t: 'diamond', x: 39.6, z: 12.5, value: 12000, inside: 'wall_safe' },
    { id: 'safe_bonds', t: 'bonds', x: 39.6, z: 12.5, value: 8000, inside: 'wall_safe' },
    { id: 'lib_paint', t: 'painting', x: 15, z: 8.3, y: 2.6, value: 6000, high: true },
    { id: 'lib_bonds', t: 'bonds', x: 18.5, z: 11, y: 0.85, value: 3000 },
    { id: 'lib_vase', t: 'vase', x: 14, z: 14, y: 0.8, value: 2000 },
    { id: 'dining_silver', t: 'vase', x: 14, z: 35, y: 0.85, value: 1800 },
    { id: 'dining_paint', t: 'painting', x: 8.3, z: 33, y: 1.6, value: 4500 },
    { id: 'kitchen_cash', t: 'cash', x: 14, z: 25, y: 1.0, value: 1200 },
    { id: 'game_tv', t: 'tv', x: 55.6, z: 35, y: 0.95, value: 2500, heavy: true },
    { id: 'game_watch', t: 'watch', x: 49, z: 39.3, y: 1.1, value: 4000 },
    { id: 'game_cash', t: 'cash', x: 46.5, z: 39.3, y: 1.1, value: 1500 },
    { id: 'guest_jewels', t: 'jewels', x: 51.2, z: 20.7, y: 0.55, value: 5000 },
    { id: 'master_jewels', t: 'jewels', x: 54.5, z: 14, y: 0.85, value: 6500 },
    { id: 'master_watches', t: 'watch', x: 46.6, z: 8.6, y: 0.6, value: 5500 },
    { id: 'master_paint', t: 'painting', x: 55.7, z: 11, y: 1.8, value: 5000 },
  ],
  containers: [{ id: 'wall_safe', t: 'safe', x: 39.6, z: 12.5, rot: -PI / 2, game: 'safe', code: '17-42-08' }],
  cards: [{ color: 'red', x: 51.4, z: 8.6, y: 0.6 }],
  notes: [
    { x: 18.5, z: 11.2, y: 0.85, text: "Edmund's safe: start with 17, then 42 - his lucky numbers. (the last number is in the master bedroom)" },
    { x: 46.6, z: 9.0, y: 0.6, text: 'Darling, the study safe finishes on 08 - our anniversary. The red keycard is in the drawer here; do NOT lose it again.' },
  ],
  guards: [
    { path: [[29.5, 37.5], [29.5, 32], [32, 31], [32, 29.2], [30, 29.2], [30, 21.8], [34, 21.8], [34, 29.2], [32, 29.2], [32, 31], [34.5, 32], [34.5, 37.5]], wait: 2, speed: 1.4 },
    { path: [[23, 10], [23, 38]], wait: 3, speed: 1.5 },
    { path: [[41, 10], [41, 38]], wait: 3, speed: 1.5 },
    { path: [[4, 45], [4, 4], [60, 4], [60, 45]], wait: 3, speed: 1.7 },
    { path: [[14, 37.5], [22, 35], [23, 30], [22, 25], [15, 27.5], [22, 25], [23, 30], [22, 35]], wait: 3, speed: 1.4 },
    { path: [[49, 37.5], [42, 35], [41, 30], [42, 25], [49, 26.5], [42, 25], [41, 30], [42, 35]], wait: 3, speed: 1.4 },
  ],
  cameras: [], lasers: [], panels: [],
  events: [
    { t: 'patrolCar', path: [[0, 50], [64, 50]], period: 70 },
    { t: 'phone', at: 100, x: 12, z: 22.5 },
    { t: 'flicker', period: 50 },
  ],
  lights: [
    { x: 32, y: 3.2, z: 35, color: WARM, intensity: 0.8, dist: 12 }, { x: 32, y: 3.2, z: 24, color: CAND, intensity: 0.8, dist: 14 }, { x: 32, y: 3.2, z: 13, color: WARM, intensity: 0.6, dist: 10 },
    { x: 23, y: 3, z: 14, color: WARM, intensity: 0.35, dist: 7 }, { x: 23, y: 3, z: 30, color: WARM, intensity: 0.35, dist: 7 }, { x: 41, y: 3, z: 14, color: WARM, intensity: 0.35, dist: 7 }, { x: 41, y: 3, z: 30, color: WARM, intensity: 0.35, dist: 7 },
    { x: 15, y: 3, z: 14, color: WARM, intensity: 0.5, dist: 9 }, { x: 15, y: 3, z: 25, color: WARM, intensity: 0.7, dist: 9 }, { x: 15, y: 3, z: 35, color: CAND, intensity: 0.7, dist: 10 },
    { x: 49, y: 3, z: 14, color: WARM, intensity: 0.5, dist: 9 }, { x: 49, y: 3, z: 25, color: WARM, intensity: 0.5, dist: 9 }, { x: 49, y: 3, z: 35, color: WARM, intensity: 0.7, dist: 10 },
    { x: 8, y: 6, z: 46, color: MOON, intensity: 0.5, dist: 24 }, { x: 56, y: 6, z: 46, color: MOON, intensity: 0.5, dist: 24 }, { x: 8, y: 6, z: 4, color: MOON, intensity: 0.5, dist: 24 }, { x: 56, y: 6, z: 4, color: MOON, intensity: 0.5, dist: 24 },
  ],
};
