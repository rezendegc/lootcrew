// Asset loading with graceful fallback (procedural meshes when a model is missing).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export let MODELS = {}, TEXTURES = {};
const cache = new Map();        // url -> Promise<{scene, animations}>
const loaded = new Map();       // url -> {scene, animations}
const texCache = new Map();
const gltf = new GLTFLoader(), fbx = new FBXLoader(), texLoader = new THREE.TextureLoader();

export async function initAssets() {
  try { const m = await import('./assetManifest.js'); MODELS = m.MODELS || {}; TEXTURES = m.TEXTURES || {}; }
  catch (e) { MODELS = {}; TEXTURES = {}; }
}

export function loadModel(url) {
  if (!url) return Promise.resolve(null);
  if (!cache.has(url)) {
    const p = new Promise((res) => {
      const done = (o) => { loaded.set(url, o); res(o); };
      if (/\.fbx$/i.test(url)) fbx.load(url, (g) => done({ scene: g, animations: g.animations || [] }), undefined, () => res(null));
      else gltf.load(url, (g) => done({ scene: g.scene, animations: g.animations || [] }), undefined, () => res(null));
    });
    cache.set(url, p);
  }
  return cache.get(url);
}
export function getLoaded(url) { return loaded.get(url) || null; }

// Preload everything a level needs (props/loot types present + characters + van).
export async function preloadForLevel(level) {
  const urls = new Set();
  const add = (e) => { if (e && e.url) urls.add(e.url); };
  add(MODELS.crew); add(MODELS.guard); add(MODELS.civilian); add(MODELS.van);
  for (const k of ['crew', 'civilian']) if (MODELS[k] && Array.isArray(MODELS[k].skins)) for (const s of MODELS[k].skins) if (typeof s === 'string' && /\.(glb|gltf|fbx)$/i.test(s)) urls.add(s); else if (s && s.url) urls.add(s.url);
  for (const p of level.props || []) add(MODELS.props && MODELS.props[p.t]);
  for (const h of level.hides || []) add(MODELS.props && MODELS.props[h.t]);
  for (const c of level.containers || []) add(MODELS.props && MODELS.props[c.t === 'case' ? 'display' : c.t === 'vault' ? 'vaultdoor' : 'safe']);
  for (const l of level.loot || []) add(MODELS.loot && MODELS.loot[l.t]);
  if ((level.cameras || []).length) add(MODELS.props && MODELS.props.camera);
  await Promise.all([...urls].map(u => Promise.race([loadModel(u), new Promise(r => setTimeout(r, 20000))])));
}

export function cloneModel(url) {
  const o = loaded.get(url);
  if (!o) return null;
  const c = SkeletonUtils.clone(o.scene);
  c.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) m.material = Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone(); } });
  return { scene: c, animations: o.animations };
}

// Fit a model into a w×h×d box (non-uniform, base at y=0, centred) — returns a Group or null.
export function fittedModel(entry, w, h, d) {
  if (!entry || !entry.url) return null;
  const m = cloneModel(entry.url); if (!m) return null;
  const inner = m.scene;
  if (entry.rotY) inner.rotation.y = entry.rotY;
  const wrap = new THREE.Group(); wrap.add(inner);
  wrap.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(wrap);
  const sz = bb.getSize(new THREE.Vector3());
  if (sz.x < 1e-4 || sz.y < 1e-4 || sz.z < 1e-4) return null;
  const sx = w / sz.x, sy = h / sz.y, sz2 = d / sz.z;
  // keep proportions roughly: limit stretch to 1.6x between axes
  const u = Math.min(sx, sy, sz2), lim = (s) => Math.min(s, u * 1.6);
  const g = new THREE.Group(); g.add(wrap);
  wrap.scale.set(lim(sx), lim(sy), lim(sz2));
  wrap.updateMatrixWorld(true);
  const bb2 = new THREE.Box3().setFromObject(wrap), c = bb2.getCenter(new THREE.Vector3());
  wrap.position.set(-c.x, -bb2.min.y, -c.z);
  return g;
}

export function texture(name, repeatX = 1, repeatY = 1) {
  const url = TEXTURES[name]; if (!url) return null;
  const key = url + '|' + repeatX.toFixed(2) + '|' + repeatY.toFixed(2);
  if (texCache.has(key)) return texCache.get(key);
  const t = texLoader.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(key, t); return t;
}
