// Shared scaffolding for all minigames: frame, header, timer bar, cleanup, win/lose flash.
export const rnd = (a, b) => a + Math.random() * (b - a);
export const rint = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function shuffle(a) {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

const injected = new Set();
export function injectStyle(id, css) {
  if (injected.has(id) && document.getElementById('mgs-' + id)) return;
  injected.add(id);
  const s = document.createElement('style');
  s.id = 'mgs-' + id;
  s.textContent = css;
  document.head.appendChild(s);
}

/**
 * run(ctx, def, setup) -> Promise<'success'|'fail'|'cancel'>
 * setup(g) builds the game. g API:
 *  g.body, g.frame, g.d (difficulty 1..5), g.has(tool), g.params, g.sfx(name)
 *  g.hint(text), g.el(tag, cls, parent, text), g.canvas(w,h,parent) -> {cv,c,w,h,pt(e)}
 *  g.on(target,type,fn,opts)  tracked listener (ignored once finished)
 *  g.onKey(down(e)->bool consumed, up(e)->bool)  keyboard (Esc handled here)
 *  g.loop((dt,t)=>{})  rAF loop; g.timeout(fn,ms)
 *  g.setTimer(sec|null, onExpire?)  g.pauseTimer(bool)  g.timeLeft
 *  g.win() g.lose() g.cancel()  g.over
 */
export function run(ctx, def, setup) {
  return new Promise(resolve => {
    if (ctx.signal && ctx.signal.aborted) { resolve('cancel'); return; }
    const root = ctx.root;
    const frame = document.createElement('div');
    frame.className = 'mg-frame mg-' + def.id;
    frame.innerHTML = '<div class="mg-head"><span class="mg-title"></span><span class="mg-esc">Esc to abort</span></div>' +
      '<div class="mg-bar"><i></i></div><div class="mg-hint"></div><div class="mg-body"></div><div class="mg-flash"></div>';
    const q = s => frame.querySelector(s);
    q('.mg-title').textContent = def.title;
    const bar = q('.mg-bar'), barFill = q('.mg-bar i'), hintEl = q('.mg-hint'), body = q('.mg-body'), flash = q('.mg-flash');
    root.appendChild(frame);

    let finishing = false, ended = false, raf = 0, last = 0, tick = null, t0 = 0;
    const cleanups = [];
    const timeouts = new Set();
    let tLeft = null, tTotal = 1, tPaused = false, onExpire = null;
    const sfx = n => { try { ctx.sfx && ctx.sfx(n); } catch (e) { /* ignore */ } };

    const keyFns = { down: null, up: null };
    const onKeyDown = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish('cancel'); return; }
      if (finishing) return;
      if (keyFns.down && keyFns.down(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    const onKeyUp = e => {
      if (finishing) return;
      if (keyFns.up && keyFns.up(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    cleanups.push(() => { window.removeEventListener('keydown', onKeyDown, true); window.removeEventListener('keyup', onKeyUp, true); });

    if (ctx.signal) {
      const ab = () => finish('cancel');
      ctx.signal.addEventListener('abort', ab);
      cleanups.push(() => ctx.signal.removeEventListener('abort', ab));
    }

    function finish(result) {
      if (finishing) return;
      finishing = true;
      if (result === 'cancel') { end('cancel'); return; }
      sfx(result === 'success' ? 'success' : 'fail');
      flash.className = 'mg-flash show ' + (result === 'success' ? 'ok' : 'bad');
      frame.classList.add(result === 'success' ? 'is-ok' : 'is-bad');
      const id = setTimeout(() => end(result), 520);
      timeouts.add(id);
    }
    function end(result) {
      if (ended) return;
      ended = true; finishing = true;
      cancelAnimationFrame(raf);
      for (const f of cleanups) { try { f(); } catch (e) { /* ignore */ } }
      timeouts.forEach(clearTimeout); timeouts.clear();
      frame.remove();
      resolve(result);
    }

    function frameTick(now) {
      raf = requestAnimationFrame(frameTick);
      if (finishing) return;
      if (!last) { last = now; t0 = now; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (tLeft != null && !tPaused) {
        tLeft -= dt;
        barFill.style.transform = 'scaleX(' + clamp(tLeft / tTotal, 0, 1).toFixed(4) + ')';
        bar.classList.toggle('low', tLeft / tTotal < 0.25);
        if (tLeft <= 0) { tLeft = 0; if (onExpire) onExpire(); else finish('fail'); if (finishing) return; }
      }
      if (tick) tick(dt, (now - t0) / 1000);
    }

    const g = {
      frame, body, root,
      d: clamp(Math.round(ctx.difficulty || 1), 1, 5),
      params: ctx.params || {},
      tools: ctx.tools || new Set(),
      has: t => !!(ctx.tools && ctx.tools.has && ctx.tools.has(t)),
      sfx,
      get over() { return finishing; },
      get timeLeft() { return tLeft; },
      hint: t => { hintEl.textContent = t; },
      el(tag, cls, parent, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        (parent || body).appendChild(e);
        return e;
      },
      canvas(w, h, parent) {
        const cv = document.createElement('canvas');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        cv.style.width = w + 'px'; cv.style.height = h + 'px';
        cv.className = 'mg-canvas';
        const c = cv.getContext('2d');
        c.scale(dpr, dpr);
        (parent || body).appendChild(cv);
        const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * w / r.width, y: (e.clientY - r.top) * h / r.height }; };
        return { cv, c, w, h, pt };
      },
      on(target, type, fn, opts) {
        const h = e => { if (!finishing) fn(e); };
        target.addEventListener(type, h, opts);
        cleanups.push(() => target.removeEventListener(type, h, opts));
      },
      onKey(down, up) { keyFns.down = down; keyFns.up = up || null; },
      loop(fn) { tick = fn; },
      timeout(fn, ms) {
        const id = setTimeout(() => { timeouts.delete(id); if (!finishing) fn(); }, ms);
        timeouts.add(id);
        return id;
      },
      setTimer(sec, expire) {
        if (sec == null) { tLeft = null; bar.classList.remove('on'); return; }
        tLeft = sec; tTotal = sec; onExpire = expire || null; tPaused = false;
        bar.classList.add('on'); bar.classList.remove('low');
        barFill.style.transform = 'scaleX(1)';
      },
      addTime(s) { if (tLeft != null) tLeft = Math.min(tTotal, tLeft + s); },
      pauseTimer(p) { tPaused = !!p; },
      debug(fn) { if (typeof ctx.debug === 'function') ctx.debug(fn); },
      win: () => finish('success'),
      lose: () => finish('fail'),
      cancel: () => finish('cancel'),
    };

    try {
      setup(g);
    } catch (err) {
      console.error('[minigame ' + def.id + ']', err);
      end('cancel');
      return;
    }
    raf = requestAnimationFrame(frameTick);
  });
}
