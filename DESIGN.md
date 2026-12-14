# LOOT CREW — co-op 3D heist game (design + module contracts)

Browser game, 3–4 friends over P2P. Three.js (r170, ES modules via importmap from jsdelivr),
PeerJS 1.5.4 (unpkg) for signalling + Metered TURN. No build step: plain ES modules, served
locally by `tools/serve.ps1` (port 8765) and later from GitHub Pages.

**Machine constraints:** no Node, no Python. Never rewrite source files with PowerShell
(corrupts UTF-8) — use the Write/Edit tools or bash heredocs. Test in the built-in browser pane at
`http://localhost:8765/` (file:// pages can't run JS there).

## 1. Units & conventions
- Y up, 1 unit = 1 metre. Player capsule radius 0.35, height 1.75 (crouched 1.1). Eye 1.6 / 0.95.
- Angles in radians. `yaw = 0` faces +Z. `rot` on objects is yaw.
- All gameplay data is plain JSON-able objects (levels, shop, skins) so it can be sent over the net.

## 2. Controls
WASD move (walk) · Shift run (noisy) · Ctrl or C crouch (quiet, hides behind low cover) ·
Space jump (noisy) · E interact / grab / deposit / free friend (hold) / enter van · Q drop item ·
F whistle (shop unlock) · LMB slap friend · G climb on / off a friend's shoulders ·
Q/E while carrying a rider = balance · hold Space inside van = drive off · Tab = crew/loot list ·
Esc = release mouse / cancel minigame.
Ctrl+W can't be blocked by a page in a normal tab: we use the Keyboard Lock API in fullscreen
(F11 / button) and a `beforeunload` guard otherwise; `C` is an alternative crouch.

## 3. Heist rules
- Each level has `timeLimit`. When it expires: cutscene (crew runs to the van, drives off). Keeps
  secured cash, level not completed.
- Carry one item at a time (bag upgrades: 2, then 3). Heavy items: 1 slot, slower, no running.
  Bring items to the van manually (E at the van's back doors) to secure them.
- **Complete** = every loot item secured + every player inside the van + someone holds Space 2 s.
  Leaving earlier (all in van, hold Space) keeps secured cash but doesn't complete the level.
- Shared **detection meter** 0–100: running +2/s, jump +3, whistle +6, failed minigame +5,
  smashing glass +35, civilian sees you +35. Decays 0.6/s after 4 s without noise.
  ≥50 = guards "wary" (+30% vision range, faster suspicion). 100 = ALARM.
- Guards: frontal FOV cone (90°, 14 m; 7 m in dark rooms), LOS raycast against walls and prop
  boxes using their **height** (standing head 1.7, crouched 1.0 → crouch behind 1.1 m couches).
  Seeing a player fills a per-guard suspicion bar (faster when close/running) → full = ALARM.
  Hearing noise (run within 8 m, jump 10 m, whistle 20 m) → investigate that exact spot.
- Hide spots (closets, lockers, bushes): E to enter, fully invisible.
- **ALARM:** police arrive in 60 s (`police` field). All guards chase. A guard reaching a player
  cuffs them (1.2 s), the carried item is destroyed, then that guard can't cuff for 10 s.
  A friend frees a cuffed player by holding E 2 s next to them.
  Everyone cuffed, or police timer ends → BUSTED: no cash at all.
- Guards never leave `guardZone`, and nobody (guards, civilians, patrol cars) can detect a player inside the faint 5 m circle behind the van. Guards push apart so they never overlap.
- Security cameras sweep with a visible cone; seeing a player for 0.8 s = ALARM. Panels disable
  them (wires = permanently, video loop = 30 s). Lasers: touching = ALARM; crouch/jump through.
- Random events: civilians walking past windows, guard shift change, phone call distracting a
  guard, patrol car headlights outside, lights flicker.
- Fun: slap a friend (knockback + sound, 1 s cooldown). Shoulders: G on a friend → rider sits on
  their head (reach high items/vents/cameras); bottom player keeps a balance needle centred with
  Q/E; failing drops the rider (noise +4).

## 4. Network model (host = the player who created the room)
- PeerJS peer id `lootcrew-<CODE>` (5 chars). Clients connect to host; star topology.
- Each client is **authoritative for its own movement** and sends `{t:'p', s:[x,y,z,yaw,speed,flags]}` only when it changed (max 10 Hz, 2 s heartbeat).
  Host snapshots at 10 Hz are delta-encoded (only changed guards/players/meters; full keyframe every 3 s; skipped when nothing changed).
- Host is authoritative for everything else (guards, detection, loot, doors, alarms, timers).
  Clients send intents `{t:'i', a:'grab', id}`; host validates, applies, broadcasts events
  `{t:'fx', ...}`; discrete state goes as `{t:'d'}` only when it changes. Each client's snapshot omits its own position. Measured: ~0.1 KB/s up idle, ~0.4 KB/s walking, ~0.5 KB/s down (house).
- Cameras / moving lasers are pure functions of synced heist time — no traffic.
- Host loop runs in a Web Worker timer (50 ms) so it keeps going in a background tab.

## 5. Module contracts

### 5.1 Minigames — `js/minigames/<id>.js` (DOM overlays)
```js
export default {
  id: 'lockpick', title: 'Pick the lock',
  // Resolve 'success' | 'fail' | 'cancel'. Must remove every DOM node / listener it created.
  open(ctx) { return new Promise(...) }
}
// ctx = {
//   root: HTMLElement,      // empty, already-visible container centred on screen (~640x460)
//   difficulty: 1..5,       // from the level; scale it (more pins, faster, tighter windows)
//   tools: Set<string>,     // crew-owned shop tools (see §6) that change the game
//   params: {},             // per-use data, e.g. {code:'4172'} for keypad/safe
//   sfx(name),              // play a sound from §7 (fire and forget)
//   signal: AbortSignal,    // aborted if the player gets cuffed -> resolve 'cancel' & clean up
// }
```
Esc = cancel. Mouse is free (pointer lock released) while a minigame is open. World keeps
rendering behind (semi-transparent backdrop) so players feel the danger. Registry:
`js/minigames/index.js` exports `MINIGAMES = {lockpick, wires, keypad, safe, hack, loop, fuse,
glass, steady, drill}`. Harness page: `minigames.html` to try each one.

### 5.2 Levels — `js/levels/<id>.js`, registry `js/levels/index.js` (ordered array)
```js
export default {
  id: 'house', name: 'Suburban House', blurb: 'one line', order: 1,
  timeLimit: 300, police: 60, difficulty: 1,          // difficulty -> minigames
  ambient: 'night',                                   // 'night' | 'dusk' | 'day'
  ground: 'grass',                                    // outside ground: grass|asphalt|concrete|sand
  bounds: [x1,z1,x2,z2],                              // whole playable area (invisible walls)
  guardZone: [x1,z1,x2,z2],                           // guards never leave this rect
  van: {x, z, rot},                                   // outside guardZone; spawn next to it
  floors: [{rect:[x1,z1,x2,z2], mat:'wood'|'tile'|'carpet'|'marble'|'concrete', dark?:true}],
  ceilingH: 3,                                        // wall height default
  walls: [[x1,z1,x2,z2, h?]],                          // axis-aligned only (x1==x2 or z1==z2)
  doors: [{id, x, z, axis:'x'|'z', w:1.2, lock: null|'pick'|'card:red'|'keypad'|'hack', code?}],
        // a door sits ON a wall; the builder cuts the wall gap. axis = direction the wall runs.
  windows: [{x, z, axis, w}],                         // glass gap 1.0–2.2 m high; guards & civilians see through
  props: [{t, x, z, rot?, w, d, h, y?}],              // solid box collider; model fitted inside
        // t: couch|bed|table|desk|chair|shelf|bookshelf|counter|crate|cabinet|plant|tv|fridge|
        //    car|dumpster|bush|pillar|display|vaultdoor|sink|piano|statue|server|boxes
  hides: [{t:'closet'|'locker'|'bush'|'dumpster', x, z, rot?}],
  loot: [{id, t, x, z, y?:0.9, value, heavy?:true, high?:true, inside?: containerId}],
        // t: cash|gold|jewels|painting|laptop|watch|vase|tv|artifact|crown|diamond|bonds|figurine
        // high:true => y≈2.6, needs shoulders (or standing on a prop)
  containers: [{id, t:'safe'|'case'|'vault', x, z, rot?, game:'safe'|'keypad'|'drill'|'glass'|'steady'|'pick', code?}],
        // loot with inside:id is unreachable until the container is opened
  cards: [{color:'red'|'blue'|'gold', x, z, y?}],      // keycards (crew-shared once picked)
  notes: [{x, z, y?, text}],                          // readable sticky notes (codes!)
  guards: [{path:[[x,z],...], wait?:2, speed?:1.6}],  // loops; 1 point = stationary (uses wait to look around)
  cameras: [{id, x, y?:2.8, z, yaw, sweep?:1.4, period?:8, range?:10, fov?:0.7}],
  lasers: [{id, a:[x,y,z], b:[x,y,z], move?: {d:[dx,dy,dz], period}}],
  panels: [{id, x, z, rot?, game:'wires'|'loop'|'fuse'|'hack', controls:[ids], effect:'off'|'loop'}],
  events: [{t:'civilian', path:[[x,z],...], period?:45},
           {t:'shift', at:120, path:[[x,z],...]},       // new guard enters at t seconds
           {t:'phone', at?:90, x, z},                   // nearest guard goes to the phone for 12 s
           {t:'patrolCar', path:[[x,z],...], period?:60}, // headlight cone, outside only
           {t:'flicker', period?:40}],                  // lights off 4 s (guard vision -50%)
  lights: [{x, y?, z, color?, intensity?, dist?}],
}
```
Rules for authors: the van/spawn must be outside `guardZone`; every loot item must be reachable
(a door path, a key/code obtainable in the level); codes for keypads/safes must appear in a note
or be crackable by the minigame. Exterior walls of buildings need door/window gaps to enter.

### 5.3 Assets — `js/assetManifest.js` (written by the asset task)
```js
export const MODELS = {
  crew:  { url, scale, yOffset?, anims:{idle, walk, run, crouch?, crouchWalk?, jump?, sit?}, skins? },
  guard: { url, scale, anims:{...} }, civilian: {...}, van: {url, scale, rotY?},
  props: { couch:{url, rotY?}, ... },   // fitted into the prop's box by the builder
  loot:  { gold:{url}, ... },
};
export const SOUNDS = { name: 'assets/sounds/x.ogg' | [variants] };   // names in §7
export const TEXTURES = { wood, tile, carpet, marble, concrete, grass, asphalt, wall? };
```
Anything missing falls back to procedural geometry / synthesized sound, so the game never breaks.

## 6. Shop (crew cash, saved by the host in localStorage)
Tools (id → effect): `whistle` (F ability, 60 s cooldown shared by the team) · `duffel` (carry 2) · `bigduffel` (carry 3) ·
`pickpro` (lockpick −1 difficulty, show set pins) · `pickmaster` (−2) · `stetho` (safe: louder clicks +
visual meter) · `manual` (wires: shows the rule card) · `cracker` (keypad: brute-force helper shows
correct digits) · `cutter` (glass cases cut quietly; without it you smash: +35 detection) ·
`drill2` (drill: fewer jams) · `sneakers` (running noise −40%) · `loopkit` (video loop lasts 60 s) ·
`jammer` (one-use per heist: cameras off 15 s, key 4) · `gloves` (steady-hand tolerance +).
Skins: cosmetic outfits per player (colours/hats), bought with crew cash.

## 7. Sound names
footstep, footstep_run, jump, land, grab, deposit, door_open, door_locked, unlock, whistle, slap,
cuff, alarm, siren, guard_huh, guard_alert, camera_spot, laser_trip, glass_break, glass_cut,
pin_click, pin_set, lock_open, wire_cut, keypad_beep, keypad_ok, keypad_err, dial_tick, dial_click,
drill, drill_jam, zap, success, fail, ui_click, cash, van_door, van_engine, van_drive, phone_ring,
car_pass, flicker, music_stealth (loop), music_chase (loop).
