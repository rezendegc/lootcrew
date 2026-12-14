// Keyboard + mouse. Blocks browser shortcuts (Ctrl+S/D/F...) while playing.
// Ctrl+W can't be blocked in a normal tab: fullscreen + Keyboard Lock while playing, beforeunload guard otherwise.
export const Input = {
  keys: new Set(), pressed: new Set(), mouseDX: 0, mouseDY: 0, wheel: 0, clicked: false,
  enabled: false, locked: false, el: null, lockAt: 0, modal: false,
  sens: +(localStorage.getItem('lootcrew_sens') || 1),
  setSens(v) { this.sens = Math.max(0.2, Math.min(3, +v || 1)); localStorage.setItem('lootcrew_sens', this.sens); },
  init(el) {
    this.el = el;
    addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (e.target && e.target.tagName === 'INPUT') return;
      const k = e.code;
      if (k === 'Escape' && !this.modal) { this.unlock(); this.exitFull(); } // keyboard lock swallows Esc: do what Esc normally does (minigames use it to cancel)
      if (e.ctrlKey || e.metaKey || ['Tab', 'Space', 'F1', 'F3', 'F5', 'ControlLeft', 'ControlRight', 'AltLeft'].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
    }, true);
    addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    addEventListener('blur', () => this.keys.clear());
    // Chrome pointer-lock bug: a fast flick sometimes reports one huge bogus jump (often the wrong way),
    // which snaps the camera back. Raw input (unadjustedMovement) + drop events right after locking +
    // a spike filter: an event far larger than recent movement is dropped; a real fast flick passes from its 2nd event.
    let avg = 0;
    addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      if (performance.now() - this.lockAt < 120) return;
      const mx = e.movementX, my = e.movementY, m = Math.hypot(mx, my);
      const spike = m > 300 && m > 6 * (avg + 20);
      avg = spike ? avg * 0.5 + m * 0.5 : avg * 0.7 + m * 0.3;
      if (spike) return;
      this.mouseDX += mx; this.mouseDY += my;
    });
    addEventListener('wheel', (e) => { if (this.enabled) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    el.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (!this.locked) { this.lock(); return; }
      if (!document.fullscreenElement) this.enterFull();
      if (e.button === 0) this.clicked = true;
    });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; if (this.locked) this.lockAt = performance.now(); });
    addEventListener('beforeunload', (e) => { if (this.enabled) { e.preventDefault(); e.returnValue = ''; } });
    addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
  },
  // Ctrl+W can only be captured in fullscreen with Keyboard Lock (Chrome/Edge). So clicking into the
  // game goes fullscreen (unless turned off in the safehouse) and locks the keyboard: Ctrl+W then just
  // crouch-walks. One Esc tap leaves fullscreen and frees the mouse; the next click goes back in.
  fsPref: localStorage.getItem('lootcrew_fs') !== '0',
  setFs(on) { this.fsPref = !!on; localStorage.setItem('lootcrew_fs', on ? '1' : '0'); if (!on) this.exitFull(); },
  enterFull() {
    if (!this.fsPref || document.fullscreenElement || !document.fullscreenEnabled) return;
    try {
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => {
        if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().catch(() => { });
        if (!document.pointerLockElement && this.enabled) this.pointer();
      }, () => { });
    } catch (e) { }
  },
  exitFull() {
    if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
  },
  pointer() {
    const plain = () => { try { const q = this.el.requestPointerLock(); if (q && q.catch) q.catch(() => { }); } catch (e) { } };
    try {
      const p = this.el.requestPointerLock({ unadjustedMovement: true }); // raw input: no OS acceleration, fewer spikes
      if (p && p.catch) p.catch(() => plain()); // not supported on this platform -> normal lock
    } catch (e) { plain(); }
  },
  lock() { this.enterFull(); this.pointer(); }, // fullscreen first: it needs the click's user gesture
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); },
  down(...codes) { return codes.some(c => this.keys.has(c)); },
  hit(...codes) { return codes.some(c => this.pressed.has(c)); },
  endFrame() { this.pressed.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; this.clicked = false; },
};
