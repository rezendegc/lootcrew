// Authoring helpers for level data (plain JSON-able output; the engine only needs the level objects).
export const PI = Math.PI;
// closed rectangle of 4 wall segments
export const R = (x1, z1, x2, z2) => [[x1, z1, x2, z1], [x2, z1, x2, z2], [x1, z2, x2, z2], [x1, z1, x1, z2]];
// horizontal wall at z from x1..x2 (runs along x)
export const H = (z, x1, x2) => [x1, z, x2, z];
// vertical wall at x from z1..z2 (runs along z)
export const V = (x, z1, z2) => [x, z1, x, z2];
// doors: dx = door in a wall running along x; dz = door in a wall running along z
export const dx = (id, x, z, lock = null, extra = {}) => ({ id, x, z, axis: 'x', w: 1.2, lock, ...extra });
export const dz = (id, x, z, lock = null, extra = {}) => ({ id, x, z, axis: 'z', w: 1.2, lock, ...extra });
// windows
export const wx = (x, z, w = 1.6) => ({ x, z, axis: 'x', w });
export const wz = (x, z, w = 1.6) => ({ x, z, axis: 'z', w });
