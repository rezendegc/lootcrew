// Asset manifest (DESIGN.md 5.3). All paths relative to the page root. Models are .glb (GLTFLoader).
// Anything missing falls back to procedural geometry in the game.
// Clip names are exact (Quaternius files use "Armature|Clip" names). Heights measured in bind pose.

// Quaternius "Modular Characters" rig: 24 clips, no crouch/jump/sit.
const ANIMS_A = {
  idle: 'CharacterArmature|Idle_Neutral', walk: 'CharacterArmature|Walk', run: 'CharacterArmature|Run',
  interact: 'CharacterArmature|Interact', wave: 'CharacterArmature|Wave', roll: 'CharacterArmature|Roll',
  death: 'CharacterArmature|Death', hit: 'CharacterArmature|HitRecieve', punch: 'CharacterArmature|Punch_Right',
};
// Quaternius "Man"/"Woman" rig: has Jump + Sitting (use sit for "cuffed"). Native height ~4.7 m -> scale 0.37.
const animsB = (p) => ({
  idle: `HumanArmature|${p}_Idle`, walk: `HumanArmature|${p}_Walk`, run: `HumanArmature|${p}_Run`,
  jump: `HumanArmature|${p}_Jump`, sit: `HumanArmature|${p}_Sitting`, cuffed: `HumanArmature|${p}_Sitting`,
  death: `HumanArmature|${p}_Death`,
});
// Quaternius "Lis": has Duck (crouch) + Jump.
const ANIMS_LIS = {
  idle: 'CharacterArmature|Idle', walk: 'CharacterArmature|Walk', run: 'CharacterArmature|Run',
  crouch: 'CharacterArmature|Duck', jump: 'CharacterArmature|Jump', death: 'CharacterArmature|Death',
  hit: 'CharacterArmature|HitReact',
};

export const MODELS = {
  crew: {
    url: 'assets/models/crew/adventurer.glb', scale: 0.96, yOffset: 0, anims: ANIMS_A,
    // Variety = separate models (different outfits/people). Each skin may override scale/anims.
    // No model has crouchWalk: the game should reuse walk (slower) and squash/lower the model when crouched.
    skins: [
      { id: 'adventurer', url: 'assets/models/crew/adventurer.glb', scale: 0.96, anims: ANIMS_A },
      { id: 'punk',       url: 'assets/models/crew/punk.glb',       scale: 0.90, anims: ANIMS_A },
      { id: 'casual',     url: 'assets/models/crew/casual.glb',     scale: 0.96, anims: ANIMS_A },
      { id: 'worker',     url: 'assets/models/crew/worker.glb',     scale: 0.955, anims: ANIMS_A },
      { id: 'heroine',    url: 'assets/models/crew/woman_adventurer.glb', scale: 0.98, anims: ANIMS_A },
      { id: 'lis',        url: 'assets/models/crew/lis.glb',        scale: 1.09, anims: ANIMS_LIS },
      { id: 'tank',       url: 'assets/models/crew/woman_tank.glb', scale: 0.375, anims: animsB('Female') },
      { id: 'casualwoman',url: 'assets/models/crew/woman_casual.glb', scale: 0.375, anims: animsB('Female') },
    ],
  },
  guard: { url: 'assets/models/guard/swat.glb', scale: 0.96, yOffset: 0,
    anims: { idle: 'CharacterArmature|Idle_Gun', walk: 'CharacterArmature|Walk', run: 'CharacterArmature|Run',
             look: 'CharacterArmature|Idle_Neutral', alert: 'CharacterArmature|Idle_Gun_Pointing' } },
  civilian: { url: 'assets/models/civilian/businessman.glb', scale: 0.96, yOffset: 0, anims: ANIMS_A,
    skins: [
      { id: 'businessman', url: 'assets/models/civilian/businessman.glb', scale: 0.96, anims: ANIMS_A },
      { id: 'suitman',     url: 'assets/models/civilian/suit_man.glb',    scale: 0.36, anims: animsB('Man') },
      { id: 'woman',       url: 'assets/models/civilian/woman.glb',       scale: 0.375, anims: animsB('Female') },
    ] },
  // Native ~5.1 x 7.3 x 8.0 m (food truck): scale 0.7 -> ~3.6 m long box. 'alt' = armoured truck (native size ok at 1.0).
  van: { url: 'assets/models/van/van.glb', scale: 0.7, rotY: 0, alt: { url: 'assets/models/van/armored.glb', scale: 1.0, rotY: 0 } },
  props: {
    couch:     { url: 'assets/models/props/couch.glb' },
    bed:       { url: 'assets/models/props/bed.glb' },
    table:     { url: 'assets/models/props/table.glb' },
    desk:      { url: 'assets/models/props/desk.glb' },
    chair:     { url: 'assets/models/props/chair.glb' },
    shelf:     { url: 'assets/models/props/shelf.glb' },
    bookshelf: { url: 'assets/models/props/bookshelf.glb' },
    counter:   { url: 'assets/models/props/counter.glb' },
    crate:     { url: 'assets/models/props/crate.glb' },
    cabinet:   { url: 'assets/models/props/cabinet.glb' },
    plant:     { url: 'assets/models/props/plant.glb' },
    tv:        { url: 'assets/models/props/tv.glb' },
    fridge:    { url: 'assets/models/props/fridge.glb' },
    car:       { url: 'assets/models/props/car.glb' },
    dumpster:  { url: 'assets/models/props/dumpster.glb' },
    bush:      { url: 'assets/models/props/bush.glb' },
    pillar:    { url: 'assets/models/props/pillar.glb' },
    sink:      { url: 'assets/models/props/sink.glb' },
    statue:    { url: 'assets/models/props/statue.glb' },
    server:    { url: 'assets/models/props/server.glb' },
    boxes:     { url: 'assets/models/props/boxes.glb' },
    computer:  { url: 'assets/models/props/computer.glb' },
    safe:      { url: 'assets/models/props/safe.glb' },
    closet:    { url: 'assets/models/props/closet.glb' },
    // missing (procedural fallback): display, vaultdoor, piano, security camera
  },
  loot: {
    cash:     { url: 'assets/models/loot/cash.glb' },
    gold:     { url: 'assets/models/loot/gold.glb' },
    jewels:   { url: 'assets/models/loot/jewels.glb' },
    laptop:   { url: 'assets/models/loot/laptop.glb' },
    watch:    { url: 'assets/models/loot/watch.glb' },
    vase:     { url: 'assets/models/loot/vase.glb' },
    artifact: { url: 'assets/models/loot/artifact.glb' },
    crown:    { url: 'assets/models/loot/crown.glb' },
    diamond:  { url: 'assets/models/loot/diamond.glb' },
    bonds:    { url: 'assets/models/loot/bonds.glb' },
    figurine: { url: 'assets/models/loot/figurine.glb' },
    // missing (procedural fallback): painting
  },
};

export const SOUNDS = {};

export const TEXTURES = {
  wood: 'assets/textures/wood.jpg', tile: 'assets/textures/tile.jpg', carpet: 'assets/textures/carpet.jpg',
  marble: 'assets/textures/marble.jpg', concrete: 'assets/textures/concrete.jpg', grass: 'assets/textures/grass.jpg',
  asphalt: 'assets/textures/asphalt.jpg', wall: 'assets/textures/wall.jpg',
};
