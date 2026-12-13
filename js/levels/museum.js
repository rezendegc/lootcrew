import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 8 - Museum. Building x8-60, z8-40. A 52 m long central gallery (z18-28) with huge sightlines,
// grand entrance hall + Egyptian / armour wings south, vault gallery (moving lasers), staff office, crown room north.
const MUS = 0xffe6bf, COOL = 0xb8d0ff, MOON = 0x6f8fc9, SODIUM = 0xffb25a, SPOT = 0xfff4dc;
const arch = (id, x, z, axis, w) => ({ id, x, z, axis, w, lock: null });
export default {
  id: 'museum', name: 'Natural & Ancient History Museum', blurb: 'Endless halls, sweeping lasers and treasures on high pedestals. Use cover and timing.', order: 8,
  timeLimit: 600, police: 45, difficulty: 5,
  ambient: 'night', ground: 'concrete',
  bounds: [0, 0, 68, 58], guardZone: [2, 2, 66, 46],
  van: { x: 22, z: 52.5, rot: -PI / 2 },
  floors: [
    { rect: [0, 46, 68, 58], mat: 'concrete' }, { rect: [26, 40, 42, 46], mat: 'concrete' },
    { rect: [8, 18, 60, 28], mat: 'marble' }, { rect: [24, 28, 44, 40], mat: 'marble' }, { rect: [8, 28, 24, 40], mat: 'wood' }, { rect: [44, 28, 60, 40], mat: 'wood' },
    { rect: [8, 8, 34, 18], mat: 'marble', dark: true }, { rect: [34, 8, 48, 18], mat: 'carpet' }, { rect: [48, 8, 60, 18], mat: 'marble', dark: true },
  ],
  ceilingH: 4.5,
  walls: [
    ...R(8, 8, 60, 40), H(18, 8, 60), H(28, 8, 60), V(24, 28, 40), V(44, 28, 40), V(34, 8, 18), V(48, 8, 18),
  ],
  doors: [
    dx('front', 34, 40, 'pick'), dz('side', 60, 23, 'pick'),
    arch('a_w', 16, 28, 'x', 3.6), arch('a_c', 34, 28, 'x', 4), arch('a_e', 52, 28, 'x', 3.6), arch('a_gw', 24, 34, 'z', 3.2), arch('a_ge', 44, 34, 'z', 3.2),
    dx('n_vault', 20, 18, 'pick'), dx('n_staff', 41, 18, 'pick'), dx('n_crown', 54, 18, 'hack'),
  ],
  windows: [wx(16, 40, 4), wx(52, 40, 4), wx(27, 40, 2), wx(41, 40, 2), wx(21, 8, 5), wx(54, 8, 4), wz(8, 23, 3)],
  props: [
    // long gallery
    { t: 'statue', x: 12, z: 19.4, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 26, z: 19.4, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 32, z: 19.4, w: 0.9, d: 0.9, h: 1.9 },
    { t: 'statue', x: 38, z: 19.4, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 46, z: 19.4, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 58, z: 19.4, w: 0.9, d: 0.9, h: 1.9 },
    { t: 'statue', x: 10, z: 26.6, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 22, z: 26.6, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 28, z: 26.6, w: 0.9, d: 0.9, h: 1.9 },
    { t: 'statue', x: 40, z: 26.6, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 46, z: 26.6, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 58, z: 26.6, w: 0.9, d: 0.9, h: 1.9 },
    { t: 'table', x: 30, z: 21, w: 2, d: 0.6, h: 0.45 }, { t: 'table', x: 44, z: 21, w: 2, d: 0.6, h: 0.45 }, { t: 'display', x: 18, z: 21, w: 1.2, d: 0.6, h: 1.1 }, { t: 'display', x: 52, z: 21, w: 1.2, d: 0.6, h: 1.1 },
    // grand hall
    { t: 'pillar', x: 28, z: 31, w: 1, d: 1, h: 4.5 }, { t: 'pillar', x: 40, z: 31, w: 1, d: 1, h: 4.5 }, { t: 'pillar', x: 28, z: 37, w: 1, d: 1, h: 4.5 }, { t: 'pillar', x: 40, z: 37, w: 1, d: 1, h: 4.5 },
    { t: 'statue', x: 42.2, z: 34, w: 1.2, d: 1.2, h: 2.2 }, { t: 'counter', x: 34, z: 38.6, w: 3, d: 0.8, h: 1.05 },
    // egyptian wing
    { t: 'statue', x: 11, z: 31, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 21, z: 31, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 11, z: 38, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 21, z: 38, w: 0.9, d: 0.9, h: 1.9 },
    // armour wing
    { t: 'statue', x: 47, z: 31, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 57, z: 31, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 47, z: 38, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 57, z: 38, w: 0.9, d: 0.9, h: 1.9 },
    // vault gallery
    { t: 'table', x: 21, z: 14, w: 2, d: 0.6, h: 0.45 }, { t: 'statue', x: 30, z: 14.5, w: 0.9, d: 0.9, h: 1.9 }, { t: 'statue', x: 10.5, z: 15.5, w: 0.9, d: 0.9, h: 1.9 },
    // staff office
    { t: 'desk', x: 41, z: 10.5, w: 2, d: 1, h: 0.76 }, { t: 'chair', x: 41, z: 11.9, w: 0.6, d: 0.6, h: 0.9 }, { t: 'bookshelf', x: 36.2, z: 8.4, w: 1, d: 0.4, h: 2.1 }, { t: 'couch', x: 38, z: 16.6, w: 2, d: 0.9, h: 0.9 },
    // crown room
    { t: 'statue', x: 50, z: 17, w: 0.9, d: 0.9, h: 1.9 },
    // outside
    { t: 'car', x: 50, z: 51, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 8, z: 51, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'closet', x: 47.4, z: 17.3, rot: PI }, { t: 'closet', x: 9, z: 28.9, rot: PI / 2 },
    { t: 'bush', x: 12, z: 44 }, { t: 'bush', x: 56, z: 44 }, { t: 'bush', x: 63, z: 30 }, { t: 'bush', x: 5, z: 24 }, { t: 'dumpster', x: 40, z: 5.2 },
  ],
  loot: [
    { id: 'pA', t: 'painting', x: 14, z: 18.3, y: 1.6, value: 9000 }, { id: 'pB', t: 'painting', x: 29, z: 18.3, y: 2.6, value: 12000, high: true },
    { id: 'pC', t: 'painting', x: 46, z: 18.3, y: 1.6, value: 9000 }, { id: 'pD', t: 'painting', x: 10, z: 27.7, y: 1.6, value: 9000 },
    { id: 'pE', t: 'painting', x: 40, z: 27.7, y: 1.6, value: 9000 }, { id: 'pF', t: 'painting', x: 58, z: 27.7, y: 2.6, value: 12000, high: true },
    { id: 'ming', t: 'vase', x: 34, z: 35, value: 20000, inside: 'ming_case' },
    { id: 'mask', t: 'artifact', x: 16, z: 34, value: 25000, inside: 'egy_case' },
    { id: 'egy_hi1', t: 'artifact', x: 8.3, z: 33, y: 2.6, value: 12000, high: true }, { id: 'egy_hi2', t: 'artifact', x: 8.3, z: 37, y: 2.6, value: 12000, high: true },
    { id: 'armor', t: 'artifact', x: 52, z: 34, value: 25000, inside: 'armor_case' },
    { id: 'arm_hi', t: 'figurine', x: 59.7, z: 34, y: 2.6, value: 10000, high: true },
    { id: 'v_dia', t: 'diamond', x: 12, z: 9.6, value: 40000, inside: 'v_case1' },
    { id: 'v_crown', t: 'crown', x: 21, z: 9.6, value: 40000, inside: 'v_case2' },
    { id: 'v_gold', t: 'gold', x: 30, z: 9.6, value: 30000, inside: 'v_case3' },
    { id: 'crown', t: 'crown', x: 54, z: 9.6, value: 60000, inside: 'crown_case' },
    { id: 'crown_dia', t: 'diamond', x: 59.7, z: 13, y: 2.6, value: 50000, high: true },
    { id: 'off_laptop', t: 'laptop', x: 41, z: 10.5, y: 0.85, value: 5000 },
    { id: 'safe_bonds', t: 'bonds', x: 47.6, z: 13, value: 15000, inside: 'off_safe' },
    { id: 'safe_cash', t: 'cash', x: 47.6, z: 13, value: 4000, inside: 'off_safe' },
  ],
  containers: [
    { id: 'ming_case', t: 'case', x: 34, z: 35, game: 'glass' }, { id: 'egy_case', t: 'case', x: 16, z: 34, game: 'steady' }, { id: 'armor_case', t: 'case', x: 52, z: 34, game: 'steady' },
    { id: 'v_case1', t: 'case', x: 12, z: 9.6, game: 'steady' }, { id: 'v_case2', t: 'case', x: 21, z: 9.6, game: 'steady' }, { id: 'v_case3', t: 'case', x: 30, z: 9.6, game: 'glass' },
    { id: 'crown_case', t: 'case', x: 54, z: 9.6, game: 'steady' },
    { id: 'off_safe', t: 'safe', x: 47.6, z: 13, rot: -PI / 2, game: 'safe', code: '22-04-77' },
  ],
  cards: [],
  notes: [
    { x: 34, z: 38.6, y: 1.1, text: "Curator's office safe: 22-04-77. The crown room is hack-locked; panels for lasers and cameras are in the staff office." },
    { x: 21, z: 14, y: 0.5, text: 'Vault gallery lasers sweep: low beam at 0.9 m, high beam at 1.4 m. Time it - or shut them off at the fuse.' },
  ],
  guards: [
    { path: [[10, 22.5], [58, 22.5]], wait: 2, speed: 1.5 },
    { path: [[58, 24.8], [10, 24.8]], wait: 2, speed: 1.5 },
    { path: [[31, 31], [31, 36.8], [37, 36.8], [37, 31]], wait: 3, speed: 1.4 },
    { path: [[14, 12.5], [20, 16], [20, 18], [20, 22.5], [20, 18], [20, 16], [26, 12.5]], wait: 2, speed: 1.4 },
    { path: [[13, 31.5], [19, 31.5], [19, 37], [13, 37]], wait: 3, speed: 1.4 },
    { path: [[49, 31.5], [55, 31.5], [55, 37], [49, 37]], wait: 3, speed: 1.4 },
    { path: [[53, 14.5]], wait: 4 },
    { path: [[4, 44], [4, 4], [64, 4], [64, 44]], wait: 3, speed: 1.7 },
    { path: [[44, 14]], wait: 4 },
  ],
  cameras: [
    { id: 'cam1', x: 8.6, y: 4.2, z: 23, yaw: PI / 2, sweep: 0.5, period: 8, range: 32, fov: 0.5 },
    { id: 'cam2', x: 59.4, y: 4.2, z: 23, yaw: -PI / 2, sweep: 0.5, period: 9, range: 32, fov: 0.5 },
    { id: 'cam3', x: 25, y: 4.2, z: 39.4, yaw: 2.356, sweep: 1.2, period: 9, range: 15 },
    { id: 'cam4', x: 8.6, y: 4.2, z: 8.6, yaw: 0.785, sweep: 1.2, period: 8, range: 22 },
    { id: 'cam5', x: 59.4, y: 4.2, z: 8.6, yaw: -0.785, sweep: 1.2, period: 7, range: 12 },
  ],
  lasers: [
    { id: 'l1', a: [9, 0.9, 11.2], b: [33, 0.9, 11.2], move: { d: [0, 0, 4.5], period: 7 } },
    { id: 'l2', a: [9, 1.4, 16.5], b: [33, 1.4, 16.5], move: { d: [0, 0, -4.5], period: 9 } },
    { id: 'l3', a: [48.5, 0.5, 11.5], b: [59.5, 0.5, 11.5], move: { d: [0, 0, 4], period: 5 } },
    { id: 'l4', a: [48.5, 1.3, 15.5], b: [59.5, 1.3, 15.5], move: { d: [0, 0, -3.5], period: 6 } },
  ],
  panels: [
    { id: 'loop1', x: 39.5, z: 8.25, rot: 0, game: 'loop', controls: ['cam1', 'cam2', 'cam3', 'cam4', 'cam5'], effect: 'loop' },
    { id: 'fuse1', x: 43.5, z: 8.25, rot: 0, game: 'fuse', controls: ['l1', 'l2', 'l3', 'l4'], effect: 'off' },
  ],
  events: [
    { t: 'shift', at: 200, path: [[34, 44.5], [34, 40], [37, 39.5], [37, 29], [34, 28], [34, 23.5], [46, 23.5]] },
    { t: 'patrolCar', path: [[0, 48.5], [68, 48.5]], period: 80 },
    { t: 'phone', at: 130, x: 38, z: 14.2 },
    { t: 'flicker', period: 50 },
  ],
  lights: [
    { x: 20, y: 4, z: 23, color: MUS, intensity: 0.6, dist: 14 }, { x: 34, y: 4, z: 23, color: MUS, intensity: 0.6, dist: 14 }, { x: 48, y: 4, z: 23, color: MUS, intensity: 0.6, dist: 14 },
    { x: 34, y: 4, z: 34, color: SPOT, intensity: 0.8, dist: 14 }, { x: 16, y: 4, z: 34, color: MUS, intensity: 0.5, dist: 11 }, { x: 52, y: 4, z: 34, color: MUS, intensity: 0.5, dist: 11 },
    { x: 20, y: 4, z: 13, color: COOL, intensity: 0.4, dist: 12 }, { x: 41, y: 3, z: 13, color: 0xffcf8a, intensity: 0.6, dist: 9 }, { x: 54, y: 4, z: 13, color: COOL, intensity: 0.4, dist: 10 },
    { x: 34, y: 6, z: 44, color: SODIUM, intensity: 0.8, dist: 14 }, { x: 6, y: 6, z: 20, color: MOON, intensity: 0.4, dist: 22 }, { x: 62, y: 6, z: 20, color: MOON, intensity: 0.4, dist: 22 },
  ],
};
