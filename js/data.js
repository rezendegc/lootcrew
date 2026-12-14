// Static game data: tuning, shop, skins.
export const T = {
  walk: 2.6, run: 5.0, crouch: 1.5, heavyMul: 0.7, riderMul: 0.6,
  jumpV: 7.2, grav: 22, radius: 0.33, height: 1.75, crouchH: 1.1,
  reach: 1.7, grabStand: 2.05, grabRider: 3.5,
  guardWalk: 1.6, guardRun: 4.1, guardFov: Math.PI / 2, guardRange: 14,
  camSpot: 0.8, cuffTime: 1.1, cuffCd: 10, freeTime: 2, police: 60,
  detDecay: 0.6, detQuiet: 4, runDet: 2, jumpDet: 3, whistleDet: 6, whistleCd: 60, failDet: 5, smashDet: 35, civDet: 35,
  hearRun: 8, hearJump: 10, hearWhistle: 20, slapCd: 1,
  netHz: 10,
};

export const SHOP = [
  { id: 'whistle', icon: '🎵', name: 'Whistle', cost: 400, desc: 'F: lure guards to the exact spot.' },
  { id: 'duffel', icon: '👜', name: 'Duffel bag', cost: 1500, desc: 'Carry 2 items.' },
  { id: 'bigduffel', icon: '🎒', name: 'Big duffel', cost: 9000, desc: 'Carry 3 items.', needs: 'duffel' },
  { id: 'sneakers', icon: '👟', name: 'Soft sneakers', cost: 1200, desc: 'Running makes 40% less noise.' },
  { id: 'pickpro', icon: '🔧', name: 'Pro lockpicks', cost: 1000, desc: 'Locks are easier; set pins glow.' },
  { id: 'pickmaster', icon: '🗝️', name: 'Master picks', cost: 6000, desc: 'Locks are much easier.', needs: 'pickpro' },
  { id: 'manual', icon: '📘', name: 'Wiring manual', cost: 900, desc: 'Shows the full wire-cutting rules.' },
  { id: 'cutter', icon: '💎', name: 'Glass cutter', cost: 2500, desc: 'Open display cases quietly instead of smashing.' },
  { id: 'stetho', icon: '🩺', name: 'Stethoscope', cost: 2000, desc: 'Safe dials click louder and show proximity.' },
  { id: 'cracker', icon: '📟', name: 'Code cracker', cost: 3500, desc: 'Crack keypads without the code.' },
  { id: 'gloves', icon: '🧤', name: 'Steady gloves', cost: 3000, desc: 'More room for error when lifting jewels.' },
  { id: 'loopkit', icon: '📼', name: 'Loop kit', cost: 4000, desc: 'Camera loops last 60 s instead of 30 s.' },
  { id: 'drill2', icon: '🛠️', name: 'Thermal drill', cost: 8000, desc: 'Drills jam far less.' },
  { id: 'jammer', icon: '📡', name: 'Camera jammer', cost: 7000, desc: 'Key 4, once per heist: all cameras off 15 s.' },
];

// Skins: crew model variant + outfit colours. Free ones first.
export const SKINS = [
  { id: 'classic', name: 'Explorer', cost: 0, v: 0, shirt: '#6b5a3a', pants: '#3a3226', hat: '#3a2a1a', acc: '#ffb84d' },
  { id: 'red', name: 'Punk', cost: 0, v: 1, shirt: '#8a1f2a', pants: '#22252c', hat: '#5a0f16', acc: '#fff' },
  { id: 'teal', name: 'Casual', cost: 0, v: 2, shirt: '#1f6f6a', pants: '#20242b', hat: '#0f3a37', acc: '#ffd' },
  { id: 'prison', name: 'Worker', cost: 0, v: 3, shirt: '#e86a1c', pants: '#2a3a5a', hat: '#e8c01c', acc: '#222' },
  { id: 'suit', name: 'Heroine', cost: 2500, v: 4, shirt: '#2a4a3a', pants: '#3a2a1a', hat: '#111', acc: '#c0392b' },
  { id: 'clown', name: 'Lis', cost: 4000, v: 5, shirt: '#f1c40f', pants: '#9b59b6', hat: '#e74c3c', acc: '#2ecc71' },
  { id: 'ninja', name: 'Tank', cost: 6000, v: 6, shirt: '#3a4a2a', pants: '#222', hat: '#0c0c10', acc: '#e33' },
  { id: 'gold', name: 'Gold Rush', cost: 25000, v: 7, shirt: '#d4a017', pants: '#8a6a0a', hat: '#ffd700', acc: '#fff', metal: true, tint: true },
];

export const PLAYER_COLORS = ['#ffb84d', '#4dc3ff', '#ff5ec4', '#7dff6a'];

export const LOOT_ICON = { cash: '💵', gold: '🥇', jewels: '💎', painting: '🖼️', laptop: '💻', watch: '⌚', vase: '🏺', tv: '📺', artifact: '🗿', crown: '👑', diamond: '💍', bonds: '💼', figurine: '🗽', chips: '🎰' };
