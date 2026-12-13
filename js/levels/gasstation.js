import { PI, R, H, V, dx, dz, wx, wz } from './_h.js';
// Level 2 - Corner store / gas station. Store x8-30, z8-26. Front (z=26) faces pumps + street at south.
const FLUO = 0xe6f2ff, WARM = 0xffcf8a, SODIUM = 0xffb25a;
export default {
  id: 'gasstation', name: 'Quick-Stop Gas & Go', blurb: 'Night clerk, cameras and a staff-only back office.', order: 2,
  timeLimit: 300, police: 60, difficulty: 2,
  ambient: 'night', ground: 'asphalt',
  bounds: [0, 0, 44, 46], guardZone: [3, 2, 41, 34],
  van: { x: 28, z: 41.5, rot: -PI / 2 },
  floors: [
    { rect: [3, 26, 41, 34], mat: 'concrete' }, { rect: [0, 35, 44, 46], mat: 'concrete' },
    { rect: [8, 14, 30, 26], mat: 'tile' }, { rect: [8, 8, 17, 14], mat: 'concrete' }, { rect: [17, 8, 22, 14], mat: 'tile' }, { rect: [22, 8, 30, 14], mat: 'carpet' },
  ],
  ceilingH: 3,
  walls: [...R(8, 8, 30, 26), H(14, 8, 30), V(17, 8, 14), V(22, 8, 14)],
  doors: [
    dx('front', 19, 26, 'pick'), dx('back', 12.5, 8, 'pick'),
    dx('d_store', 12.5, 14), dx('d_staff', 19.5, 14), dx('d_office', 26, 14, 'keypad', { code: '7316' }),
  ],
  windows: [wx(12, 26, 3), wx(26.5, 26, 3), wz(8, 21, 2)],
  props: [
    // sales floor
    { t: 'shelf', x: 12, z: 18, w: 3, d: 0.6, h: 1.5 }, { t: 'shelf', x: 17, z: 18, w: 3, d: 0.6, h: 1.5 },
    { t: 'shelf', x: 12, z: 21.5, w: 3, d: 0.6, h: 1.5 }, { t: 'shelf', x: 17, z: 21.5, w: 3, d: 0.6, h: 1.5 },
    { t: 'fridge', x: 29.4, z: 18, rot: -PI / 2, w: 3, d: 0.8, h: 1.9 }, { t: 'fridge', x: 29.4, z: 21.5, rot: -PI / 2, w: 3, d: 0.8, h: 1.9 },
    { t: 'counter', x: 26, z: 24, w: 6, d: 0.6, h: 1.05 },
    { t: 'crate', x: 22, z: 18, w: 1, d: 1, h: 0.9 },
    { t: 'shelf', x: 10, z: 24.5, w: 2, d: 0.5, h: 1.2 },
    { t: 'counter', x: 8.5, z: 16, rot: PI / 2, w: 3, d: 0.6, h: 1.05 },
    // storage
    { t: 'boxes', x: 9, z: 9.2, w: 1, d: 1, h: 1 }, { t: 'boxes', x: 9, z: 10.4, w: 1, d: 1, h: 1 }, { t: 'crate', x: 9, z: 12.7, w: 1, d: 1, h: 1 },
    { t: 'shelf', x: 15.2, z: 8.4, w: 2, d: 0.5, h: 1.8 }, { t: 'boxes', x: 15.5, z: 12.8, w: 1.5, d: 1, h: 1.2 }, { t: 'crate', x: 11, z: 12.7, w: 1, d: 1, h: 1 },
    // staff room
    { t: 'sink', x: 21.4, z: 8.4, w: 1, d: 0.6, h: 1.05 }, { t: 'table', x: 20.4, z: 11.5, w: 1.2, d: 0.8, h: 0.75 }, { t: 'chair', x: 19.4, z: 11.5, w: 0.45, d: 0.45, h: 0.9 },
    // office
    { t: 'desk', x: 27, z: 9.6, w: 1.6, d: 0.8, h: 0.76 }, { t: 'chair', x: 27, z: 10.7, w: 0.5, d: 0.5, h: 0.9 },
    { t: 'cabinet', x: 29.7, z: 11.5, rot: PI / 2, w: 1.2, d: 0.5, h: 1.3 }, { t: 'plant', x: 22.7, z: 13.3, w: 0.5, d: 0.5, h: 1.0 },
    // forecourt
    { t: 'pillar', x: 14, z: 30.5, w: 0.9, d: 0.9, h: 1.6 }, { t: 'pillar', x: 22, z: 30.5, w: 0.9, d: 0.9, h: 1.6 }, { t: 'pillar', x: 30, z: 30.5, w: 0.9, d: 0.9, h: 1.6 },
    { t: 'car', x: 6, z: 31, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 }, { t: 'car', x: 35, z: 31, rot: PI / 2, w: 1.9, d: 4.4, h: 1.5 },
  ],
  hides: [
    { t: 'dumpster', x: 16, z: 3.5 }, { t: 'dumpster', x: 31, z: 3.2 }, { t: 'locker', x: 17.55, z: 10, rot: PI / 2 }, { t: 'locker', x: 17.55, z: 12, rot: PI / 2 },
  ],
  loot: [
    { id: 'tv', t: 'tv', x: 15.5, z: 12.8, y: 1.3, value: 1200, heavy: true },
    { id: 'laptop', t: 'laptop', x: 20.4, z: 11.5, y: 0.8, value: 1500 },
    { id: 'reg1', t: 'cash', x: 24.5, z: 24, y: 1.1, value: 900 },
    { id: 'reg2', t: 'cash', x: 27.5, z: 24, y: 1.1, value: 1100 },
    { id: 'lotto', t: 'bonds', x: 28.6, z: 24, y: 1.1, value: 2000 },
    { id: 'cat', t: 'figurine', x: 25.8, z: 24, y: 1.1, value: 900 },
    { id: 'watch', t: 'watch', x: 26.4, z: 9.6, y: 0.8, value: 1300 },
    { id: 'safe_cash', t: 'cash', x: 22.7, z: 9.2, value: 4500, inside: 'safe_off' },
    { id: 'safe_gold', t: 'gold', x: 22.7, z: 9.2, value: 2600, inside: 'safe_off' },
  ],
  containers: [{ id: 'safe_off', t: 'safe', x: 22.7, z: 9.2, rot: PI / 2, game: 'safe', code: '24-36-12' }],
  cards: [],
  notes: [
    { x: 20.8, z: 11.5, y: 0.8, text: 'Staff: office keypad is 7316. STOP asking me every shift. - Dave' },
    { x: 27.6, z: 9.6, y: 0.8, text: 'Safe combo (turn right-left-right): 24-36-12' },
  ],
  guards: [
    { path: [[25.5, 25]], wait: 4 },
    { path: [[14.5, 15.2], [14.5, 24.5], [20.5, 24.5], [20.5, 15.2]], wait: 2, speed: 1.5 },
    { path: [[5, 28.5], [5, 5.5], [34, 5.5], [34, 28.5]], wait: 3, speed: 1.5 },
  ],
  cameras: [
    { id: 'cam1', x: 29.4, y: 2.8, z: 14.3, yaw: -0.785, sweep: 1.2, period: 9, range: 14 },
    { id: 'cam2', x: 8.6, y: 2.8, z: 25.4, yaw: 2.356, sweep: 1.2, period: 10, range: 14 },
    { id: 'cam3', x: 29.4, y: 2.8, z: 8.5, yaw: -0.785, sweep: 1.0, period: 8, range: 9 },
  ],
  lasers: [],
  panels: [{ id: 'wires1', x: 19.5, z: 8.25, rot: 0, game: 'wires', controls: ['cam1', 'cam2', 'cam3'], effect: 'off' }],
  events: [
    { t: 'patrolCar', path: [[0, 38.5], [44, 38.5]], period: 80 },
    { t: 'civilian', path: [[44, 35.3], [0, 35.3]], period: 45 },
    { t: 'phone', at: 140, x: 10.5, z: 15.6 },
    { t: 'flicker', period: 60 },
  ],
  lights: [
    { x: 14, y: 2.7, z: 19.5, color: FLUO, intensity: 0.9, dist: 10 }, { x: 22, y: 2.7, z: 19.5, color: FLUO, intensity: 0.9, dist: 10 }, { x: 25, y: 2.7, z: 23, color: FLUO, intensity: 0.8, dist: 9 },
    { x: 12.5, y: 2.7, z: 11, color: WARM, intensity: 0.6, dist: 8 }, { x: 19.5, y: 2.7, z: 11, color: WARM, intensity: 0.6, dist: 7 }, { x: 26, y: 2.7, z: 11, color: WARM, intensity: 0.6, dist: 8 },
    { x: 14, y: 4.5, z: 30.5, color: SODIUM, intensity: 0.9, dist: 14 }, { x: 22, y: 4.5, z: 30.5, color: SODIUM, intensity: 0.9, dist: 14 }, { x: 30, y: 4.5, z: 30.5, color: SODIUM, intensity: 0.9, dist: 14 },
    { x: 20, y: 6, z: 4, color: 0x6f8fc9, intensity: 0.4, dist: 18 }, { x: 4, y: 6, z: 20, color: 0x6f8fc9, intensity: 0.4, dist: 18 },
    { x: 38, y: 6, z: 40, color: 0x6f8fc9, intensity: 0.4, dist: 18 },
  ],
};
