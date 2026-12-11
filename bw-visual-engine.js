/* BLOODWORLD : SURVIVAL — shared visual engine
 * Additive layer only: does not change combat damage, movement, or save data.
 */
(function (global) {
  'use strict';
  if (global.BWFX) return;

  const listeners = new Map();
  const renderers = new Set();
  const particles = [];
  const flashes = [];
  const reducedMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const state = {
    root: null, canvas: null, ctx: null, width: 1, height: 1, dpr: 1,
    running: false, lastTime: 0, raf: 0, shakeTimer: 0, scene: 'garden',
    maxParticles: 1600, quality: 1, destroyed: false
  };

  const clamp = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const norm = (v, size) => (Math.abs(v) <= 1 ? v * size : v);
  const colorAlpha = (color, alpha) => {
    if (typeof color !== 'string') return `rgba(160,220,255,${alpha})`;
    if (color.startsWith('#')) {
      let h = color.slice(1);
      if (h.length === 3) h = h.split('').map(c => c + c).join('');
      const n = parseInt(h.slice(0, 6), 16);
      if (Number.isFinite(n)) return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
    }
    return color;
  };

  function getRoot(target) {
    if (target && target.nodeType === 1) return target;
    if (typeof target === 'string') {
      const found = document.querySelector(target);
      if (found) return found;
    }
    return document.querySelector('#app, [data-bw-stage], #game-stage, #game-container') || document.body;
  }

  function resize() {
    if (!state.canvas || !state.root) return;
    const rect = state.root === document.body
      ? { width: global.innerWidth, height: global.innerHeight }
      : state.root.getBoundingClientRect();
    state.width = Math.max(1, rect.width);
    state.height = Math.max(1, rect.height);
    state.dpr = Math.min(2, global.devicePixelRatio || 1);
    state.canvas.width = Math.round(state.width * state.dpr);
    state.canvas.height = Math.round(state.height * state.dpr);
    state.canvas.style.width = `${state.width}px`;
    state.canvas.style.height = `${state.height}px`;
    state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function mount(options) {
    options = options || {};
    if (!global.document) return api;
    const root = getRoot(options.root);
    if (state.canvas && state.root === root) return api;
    if (state.canvas) state.canvas.remove();
    state.root = root;
    if (root !== document.body && getComputedStyle(root).position === 'static') root.style.position = 'relative';
    const canvas = document.createElement('canvas');
    canvas.className = 'bwfx-effect-layer';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.bwfxLayer = 'effects';
    state.canvas = canvas;
    state.ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!state.ctx) return api;
    if (root === document.body) {
      canvas.style.position = 'fixed';
      canvas.style.inset = '0';
      canvas.style.zIndex = '9998';
    } else {
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
    }
    root.appendChild(canvas);
    resize();
    return api;
  }

  function hasWork() { return particles.length > 0 || flashes.length > 0 || renderers.size > 0; }

  function start() {
    if (state.running || !state.ctx || !hasWork()) return;
    state.running = true;
    state.lastTime = performance.now();
    const frame = (time) => {
      if (!state.running || state.destroyed) return;
      const dt = clamp((time - state.lastTime) / 1000, 0, .05);
      state.lastTime = time;
      updateParticles(dt);
      drawFrame(dt, time / 1000);
      if (hasWork()) {
        state.raf = requestAnimationFrame(frame);
      } else {
        state.ctx.clearRect(0, 0, state.width, state.height);
        state.running = false;
        state.raf = 0;
      }
    };
    state.raf = requestAnimationFrame(frame);
  }

  function stop() {
    state.running = false;
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.vy += (p.gravity || 0) * dt;
      p.rotation += p.spin * dt;
    }
  }

  function drawFrame(dt, time) {
    const ctx = state.ctx, w = state.width, h = state.height;
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    const helpers = { clamp, rand, norm: (v, axis) => norm(v, axis === 'x' ? w : h), w, h, time, dt, state };
    renderers.forEach((renderer) => {
      try { renderer(ctx, w, h, dt, time, helpers); } catch (err) { console.error('[BWFX renderer]', err); }
    });
    drawParticles(ctx);
    drawFlashes(ctx, dt);
  }

  function drawParticles(ctx) {
    for (const p of particles) {
      const t = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = t;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.kind === 'streak') {
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.vx * .035, -p.vy * .035); ctx.stroke();
      } else if (p.kind === 'shard') {
        ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size * .45, p.size); ctx.lineTo(-p.size * .4, p.size * .6); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.size * (p.kind === 'mote' ? .7 : 1), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawFlashes(ctx, dt) {
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.life -= dt;
      if (f.life <= 0) { flashes.splice(i, 1); continue; }
      const alpha = clamp(f.life / f.maxLife, 0, 1) * f.alpha;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = f.color;
      if (f.radius) {
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
        g.addColorStop(0, colorAlpha(f.color, alpha));
        g.addColorStop(1, colorAlpha(f.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2); ctx.fill();
      } else ctx.fillRect(0, 0, state.width, state.height);
      ctx.restore();
    }
  }

  function addRenderer(fn) { if (typeof fn === 'function') { renderers.add(fn); start(); } return () => renderers.delete(fn); }
  function point(opts) {
    opts = opts || {};
    return { x: norm(opts.x == null ? .5 : opts.x, state.width), y: norm(opts.y == null ? .5 : opts.y, state.height) };
  }
  function burst(options) {
    options = options || {};
    mount();
    const p = point(options), count = clamp(options.count == null ? 28 : options.count, 1, 240);
    const color = options.color || '#9beeff';
    const speed = clamp(options.speed == null ? 220 : options.speed, 10, 1200);
    const life = clamp(options.life == null ? .65 : options.life, .08, 4);
    const spread = options.spread == null ? Math.PI * 2 : options.spread;
    const baseAngle = options.angle || 0;
    const kind = options.kind || 'spark';
    for (let i = 0; i < count && particles.length < state.maxParticles; i++) {
      const a = baseAngle + (Math.random() - .5) * spread + (options.radial === false ? 0 : (i / count) * (spread === Math.PI * 2 ? 0 : .03));
      const s = speed * rand(.35, 1.15);
      particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: life * rand(.65, 1.25), maxLife: life * 1.25, size: rand(options.minSize || 1.5, options.maxSize || 4.5),
        color, drag: options.drag == null ? .91 : options.drag, gravity: options.gravity || 0,
        rotation: rand(0, Math.PI * 2), spin: rand(-8, 8), kind });
    }
    start();
    return api;
  }
  function ring(options) {
    options = options || {}; mount();
    const p = point(options);
    flashes.push({ x: p.x, y: p.y, radius: clamp(options.radius || 140, 5, 900), color: options.color || '#a7efff', alpha: options.alpha == null ? .8 : options.alpha, life: options.life || .42, maxLife: options.life || .42 });
    const duration = options.duration || .5;
    let age = 0, remove = null;
    remove = addRenderer((ctx, w, h, dt) => {
      age += dt;
      if (age >= duration) { remove(); return; }
      const t = age / duration;
      ctx.save(); ctx.globalAlpha = (1 - t) * (options.opacity || .9); ctx.strokeStyle = options.color || '#b5f3ff'; ctx.lineWidth = Math.max(1, (options.lineWidth || 4) * (1 - t));
      ctx.shadowBlur = 18; ctx.shadowColor = options.color || '#b5f3ff';
      ctx.beginPath(); ctx.arc(p.x, p.y, (options.radius || 120) * t, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    });
    return api;
  }
  function flash(options) {
    options = options || {}; mount();
    flashes.push({ color: options.color || '#ffffff', alpha: clamp(options.alpha == null ? .35 : options.alpha, 0, .95), life: options.duration || .18, maxLife: options.duration || .18 });
    start();
    return api;
  }
  function shake(intensity, duration) {
    if (reducedMotion || !state.root) return api;
    const root = state.root;
    root.classList.remove('bwfx-shake-soft', 'bwfx-shake-heavy');
    void root.offsetWidth;
    root.classList.add(intensity > 1 ? 'bwfx-shake-heavy' : 'bwfx-shake-soft');
    clearTimeout(state.shakeTimer);
    state.shakeTimer = setTimeout(() => root.classList.remove('bwfx-shake-soft', 'bwfx-shake-heavy'), duration || 420);
    return api;
  }
  function telegraph(options) {
    options = options || {}; mount();
    const p = point(options), duration = clamp(options.duration || .8, .1, 5), angle = options.angle || 0;
    const start = performance.now();
    let remove = null;
    remove = addRenderer((ctx) => {
      const t = (performance.now() - start) / (duration * 1000);
      if (t >= 1) { remove(); return; }
      const pulse = .5 + .5 * Math.sin(t * Math.PI * 8);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(angle);
      ctx.globalAlpha = .2 + pulse * .45;
      ctx.fillStyle = options.color || '#ff4564'; ctx.strokeStyle = options.color || '#ff4564'; ctx.lineWidth = 2;
      if (options.shape === 'circle') {
        ctx.beginPath(); ctx.arc(0, 0, options.radius || 70, 0, Math.PI * 2); ctx.stroke();
      } else {
        const length = options.length || 520, width = options.width || 80;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(length, -width / 2); ctx.lineTo(length, width / 2); ctx.closePath(); ctx.fill();
        ctx.globalAlpha *= .7; ctx.stroke();
      }
      ctx.restore();
    });
    return api;
  }
  function text(label, options) {
    options = options || {}; mount();
    const p = point(options), start = performance.now(), duration = options.duration || .85;
    let remove = null;
    remove = addRenderer((ctx) => {
      const t = (performance.now() - start) / (duration * 1000); if (t >= 1) { remove(); return; }
      ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * t) * (options.opacity || 1);
      ctx.font = `900 ${options.size || 22}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(String(label), p.x, p.y - t * 36);
      ctx.fillStyle = options.color || '#ffffff'; ctx.shadowBlur = 16; ctx.shadowColor = options.color || '#ffffff'; ctx.fillText(String(label), p.x, p.y - t * 36); ctx.restore();
    });
    return api;
  }

  function emit(name, detail) {
    detail = detail || {};
    const set = listeners.get(name);
    if (set) set.forEach(fn => { try { fn(detail); } catch (e) { console.error(e); } });
    if (global.dispatchEvent && typeof global.CustomEvent === 'function') global.dispatchEvent(new CustomEvent(`bwfx:${name}`, { detail }));
    return api;
  }
  function on(name, fn) {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(fn);
    return () => listeners.get(name)?.delete(fn);
  }
  function setRegion(name) { state.scene = String(name || 'garden').toLowerCase(); emit('region', { name: state.scene }); return api; }
  function clear() { particles.length = 0; flashes.length = 0; renderers.clear(); stop(); if (state.ctx) state.ctx.clearRect(0,0,state.width,state.height); return api; }
  function destroy() { stop(); clear(); state.canvas?.remove(); state.canvas = null; state.ctx = null; state.destroyed = true; }

  const api = {
    mount, start, stop, destroy, clear, resize, addRenderer, burst, ring, flash, shake, telegraph, text,
    emit, on, setRegion, get state() { return { width: state.width, height: state.height, scene: state.scene, particleCount: particles.length }; },
    utils: { clamp, rand, pick, norm }
  };
  global.BWFX = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mount(), { once: true });
  else mount();
  global.addEventListener('resize', resize, { passive: true });
})(window);
