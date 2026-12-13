// Character visuals: GLB (animated, from the manifest) or a stylised procedural fallback.
import * as THREE from 'three';
import { MODELS, cloneModel, getLoaded } from './assets.js';

const M = (c, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

// state: {speed, crouch, air, cuffed, ride, carry, slap}
export function createCharacter(kind, skin = {}) {
  const g = new THREE.Group();
  const entry = kind === 'crew' ? MODELS.crew : kind === 'guard' ? MODELS.guard : MODELS.civilian || MODELS.crew;
  let ch = null;
  if (entry && entry.url) ch = glbChar(entry, kind, skin);
  if (!ch) ch = procChar(kind, skin);
  g.add(ch.root);
  // carried bag (shown on back when carrying)
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), M('#3a3226', 0.9));
  bag.scale.set(1, 1.1, 0.75); bag.position.set(0, 1.2, -0.3); bag.visible = false; bag.castShadow = true;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ color: '#ffd24d' }));
  sign.position.set(0, 0, -0.21); sign.rotation.y = Math.PI; bag.add(sign);
  g.add(bag);
  // cuffs ring
  const cuffs = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12), M('#ccc', 0.3, 1));
  cuffs.position.set(0, 0.95, -0.18); cuffs.visible = false; g.add(cuffs);
  return {
    root: g, kind,
    update(dt, st) {
      ch.update(dt, st);
      bag.visible = (st.carry || 0) > 0; bag.scale.setScalar(st.carry > 1 ? 1.25 : 1);
      cuffs.visible = !!st.cuffed;
    },
    setVisible(v) { g.visible = v; },
    dispose() { g.removeFromParent(); },
  };
}

// ---------- GLB ----------
function glbChar(entry, kind, skin) {
  let url = entry.url, tex = null;
  if (Array.isArray(entry.skins) && entry.skins.length) {
    const vi = kind === 'crew' ? (skin.v || 0) : Math.floor(Math.random() * entry.skins.length);
    const s = entry.skins[vi % entry.skins.length];
    if (typeof s === 'string') { if (/\.(glb|gltf|fbx)$/i.test(s)) url = s; else tex = s; }
    else if (s) { if (s.url) url = s.url; if (s.texture) tex = s.texture; if (getLoaded(s.url)) entry = { ...entry, ...s }; }
  }
  const c = cloneModel(url) || cloneModel(entry.url); if (!c) return null;
  const inner = c.scene;
  const scale = entry.scale || 1;
  inner.scale.setScalar(scale); inner.position.y = entry.yOffset || 0; if (entry.rotY) inner.rotation.y = entry.rotY;
  if (tex) { const t = new THREE.TextureLoader().load(tex); t.colorSpace = THREE.SRGBColorSpace; t.flipY = /\.fbx$/i.test(url); inner.traverse(m => { if (m.isMesh) { m.material.map = t; m.material.needsUpdate = true; } }); }
  if (kind === 'crew' && skin.tint) tintModel(inner, skin);
  if (kind === 'guard') addGuardCap(inner, entry);
  const root = new THREE.Group(); root.add(inner);
  const mixer = new THREE.AnimationMixer(inner);
  const base = getLoaded(url) || getLoaded(entry.url);
  const clips = (c.animations && c.animations.length ? c.animations : (base ? base.animations : [])) || [];
  const A = entry.anims || {};
  const find = (n) => { const name = A[n]; if (!name) return null; return clips.find(cl => cl.name === name) || clips.find(cl => cl.name.toLowerCase().includes(String(name).toLowerCase())) || null; };
  const actions = {};
  for (const n of ['idle', 'walk', 'run', 'crouch', 'crouchWalk', 'jump', 'cuffed', 'sit']) { const cl = find(n); if (cl) { const a = mixer.clipAction(cl); actions[n] = a; } }
  if (!actions.idle) { const any = clips[0]; if (any) actions.idle = mixer.clipAction(any); }
  let cur = null, curName = '';
  const play = (n, ts = 1) => {
    let a = actions[n], low = false;
    if (!a) { if (n === 'crouch') { a = actions.idle; low = true; } else if (n === 'crouchWalk') { a = actions.walk; low = true; } else if (n === 'cuffed' || n === 'sit') a = actions.idle; else if (n === 'jump') a = actions.run || actions.idle; else a = actions.idle; }
    inner.position.y = (entry.yOffset || 0) - (low ? 0.35 : 0);
    inner.scale.y = scale * (low ? 0.78 : 1);
    if (!a) return;
    a.timeScale = ts;
    if (a === cur) return;
    a.reset().setEffectiveWeight(1).fadeIn(0.18).play();
    if (cur) cur.fadeOut(0.18);
    cur = a; curName = n;
  };
  let slapT = 0;
  return {
    root,
    update(dt, st) {
      const sp = st.speed || 0;
      let n = 'idle', ts = 1;
      if (st.cuffed) n = 'cuffed';
      else if (st.ride) n = 'sit';
      else if (st.air) n = 'jump';
      else if (st.crouch) { n = sp > 0.2 ? 'crouchWalk' : 'crouch'; ts = Math.max(0.6, sp / 1.5); }
      else if (sp > 3.6) { n = 'run'; ts = sp / 5; }
      else if (sp > 0.2) { n = 'walk'; ts = sp / 2.4; }
      play(n, ts);
      mixer.update(dt);
      if (st.slap) slapT = 0.25;
      if (slapT > 0) { slapT -= dt; root.rotation.y = Math.sin((0.25 - slapT) * 25) * 0.5; } else root.rotation.y = 0;
      if (st.ride) root.position.y = -0.55; else root.position.y = 0;
    },
  };
}
function tintModel(obj, skin) {
  // Lightly tint the largest-area material (usually clothing) toward the shirt colour.
  const mats = []; obj.traverse(m => { if (m.isMesh && m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => mats.push(x)); });
  const c = new THREE.Color(skin.shirt);
  for (const m of mats) {
    const n = (m.name || '').toLowerCase();
    if (/skin|face|eye|head|hair|body_skin/.test(n)) continue;
    if (m.color) m.color.lerp(c, n.includes('shirt') || n.includes('cloth') || n.includes('main') ? 0.75 : 0.35);
    if (skin.metal) { m.metalness = 0.8; m.roughness = 0.3; }
  }
}
function addGuardCap(inner, entry) { /* guard model provides its own look */ }

// ---------- procedural ----------
function procChar(kind, skin) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const isGuard = kind === 'guard', isCiv = kind === 'civilian';
  const shirt = isGuard ? '#24365e' : isCiv ? ['#7a9a5a', '#a0522d', '#557799', '#aa7799'][Math.floor(Math.random() * 4)] : skin.shirt || '#2b2f3a';
  const pants = isGuard ? '#1a2238' : isCiv ? '#3a3f4a' : skin.pants || '#1a1c22';
  const tone = ['#e0b896', '#c68e64', '#8d5a3b', '#f1d0b4'][Math.floor(Math.random() * 4)];
  const mShirt = M(shirt, skin.metal ? 0.3 : 0.85, skin.metal ? 0.8 : 0), mPants = M(pants), mSkin = M(tone, 0.6), mShoe = M('#151515', 0.6), mHat = M(isGuard ? '#16223f' : skin.hat || '#111');
  const cap = (r, l, m) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); x.castShadow = true; return x; };
  const hips = new THREE.Group(); hips.position.y = 0.92; body.add(hips);
  const torso = cap(0.22, 0.42, mShirt); torso.position.y = 0.36; torso.scale.set(1.1, 1, 0.75); hips.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), mSkin); head.position.y = 0.88; head.castShadow = true; hips.add(head);
  // eyes
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), M('#111', 0.3)); e.position.set(s * 0.06, 0.9, 0.15); hips.add(e); }
  if (isGuard) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 16), mHat); brim.position.set(0, 1.0, 0.04); hips.add(brim);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 16), mHat); top.position.set(0, 1.07, 0); hips.add(top);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.035, 6), M('#ffd24d', 0.3, 1)); badge.position.set(-0.1, 0.5, 0.17); hips.add(badge);
  } else if (!isCiv) {
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mHat); beanie.position.y = 0.92; hips.add(beanie);
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.07, 16, 1, true), M(skin.acc === '#fff' ? '#111' : '#0c0c0c', 0.7)); mask.position.y = 0.9; hips.add(mask);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M(skin.acc || '#ffb84d')); pom.position.y = 1.1; hips.add(pom);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), M(['#3a2a1a', '#111', '#c9a15a'][Math.floor(Math.random() * 3)])); hair.position.y = 0.9; hips.add(hair);
  }
  const limb = (parent, x, y, r, l, m, shoe) => {
    const p = new THREE.Group(); p.position.set(x, y, 0); parent.add(p);
    const c = cap(r, l, m); c.position.y = -l / 2 - r; p.add(c);
    if (shoe) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), mShoe); s.position.set(0, -l - r * 2 + 0.02, 0.05); s.castShadow = true; p.add(s); }
    else { const h = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 8, 6), mSkin); h.position.y = -l - r * 1.6; p.add(h); }
    return p;
  };
  const legL = limb(hips, -0.1, 0, 0.08, 0.62, mPants, true), legR = limb(hips, 0.1, 0, 0.08, 0.62, mPants, true);
  const armL = limb(hips, -0.29, 0.62, 0.065, 0.48, mShirt), armR = limb(hips, 0.29, 0.62, 0.065, 0.48, mShirt);
  if (isGuard) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.22, 8), M('#222', 0.4, 0.6)); fl.rotation.x = Math.PI / 2; fl.position.set(0, -0.6, 0.1); armR.add(fl); }
  let ph = 0, slapT = 0;
  return {
    root,
    update(dt, st) {
      const sp = st.speed || 0;
      ph += dt * (2 + sp * 2.4);
      const sw = Math.min(1, sp / 2.5) * (sp > 3.6 ? 0.95 : 0.6);
      let crouch = st.crouch ? 1 : 0;
      hips.position.y = 0.92 - crouch * 0.36 + (sp > 0.2 ? Math.abs(Math.sin(ph)) * 0.04 : Math.sin(ph * 0.5) * 0.006);
      torso.rotation.x = crouch * 0.45 + (sp > 3.6 ? 0.2 : 0);
      legL.rotation.x = Math.sin(ph) * sw - crouch * 0.9; legR.rotation.x = -Math.sin(ph) * sw - crouch * 0.9;
      armL.rotation.x = -Math.sin(ph) * sw; armR.rotation.x = Math.sin(ph) * sw;
      armL.rotation.z = -0.08; armR.rotation.z = 0.08;
      if (st.air) { legL.rotation.x = -0.6; legR.rotation.x = 0.3; armL.rotation.z = -0.9; armR.rotation.z = 0.9; }
      if (st.ride) { hips.position.y = 0.3; legL.rotation.x = legR.rotation.x = -1.4; armL.rotation.z = -1.2; armR.rotation.z = 1.2; }
      if (st.cuffed) { armL.rotation.x = armR.rotation.x = 0.4; armL.rotation.z = 0.35; armR.rotation.z = -0.35; hips.position.y = 0.62; legL.rotation.x = legR.rotation.x = -1.5; }
      if (st.carry) { armL.rotation.x = Math.min(armL.rotation.x, -0.3); }
      if (st.slap) slapT = 0.3;
      if (slapT > 0) { slapT -= dt; armR.rotation.x = -2.2 + (0.3 - slapT) * 9; armR.rotation.z = 0.8; }
    },
  };
}
