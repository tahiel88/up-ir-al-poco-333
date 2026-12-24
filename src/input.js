// input.js — teclado + mouse (pointer lock) y controles táctiles (joystick, mirar, botones, giroscopio).
export const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;

const keys = new Set();
const pressed = new Set();
let lookDX = 0, lookDY = 0;
let joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 };
let lookTouch = { id: null, x: 0, y: 0 };
let talkHeld = false;
let gyroOn = false, lastGyro = null;

export const Input = {
  enabled: true,
  typing: false, // cuando el celu está abierto escribiendo
  sens: 1, invertY: false,
  canvas: null,
  init(canvas) {
    this.canvas = canvas;
    addEventListener('keydown', e => {
      if (e.code === 'Tab') { e.preventDefault(); pressed.add('phone'); return; }
      if (this.typing) return;
      if (!keys.has(e.code)) {
        if (e.code === 'KeyF') pressed.add('flash');
        if (e.code === 'KeyE') pressed.add('act');
        if (e.code === 'KeyQ') pressed.add('abil');
        if (e.code === 'KeyG') pressed.add('give');
        if (e.code === 'KeyC') pressed.add('cam');
        if (e.code === 'Escape') pressed.add('esc');
      }
      keys.add(e.code);
      if (e.code === 'KeyV') talkHeld = true;
      if (e.code === 'Space') e.preventDefault();
    });
    addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyV') talkHeld = false; });
    addEventListener('blur', () => { keys.clear(); talkHeld = false; });
    canvas.addEventListener('click', () => {
      if (!isTouch && this.enabled && !this.typing && document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
    });
    addEventListener('mousemove', e => {
      if (document.pointerLockElement === canvas) { lookDX += e.movementX; lookDY += e.movementY; }
    });
    addEventListener('mousedown', e => { if (document.pointerLockElement === canvas && e.button === 0) pressed.add('act'); if (e.button === 2) pressed.add('flash'); });
    addEventListener('contextmenu', e => e.preventDefault());
    if (isTouch) this.initTouch();
  },
  initTouch() {
    const zone = document.getElementById('touch');
    zone.classList.remove('hidden');
    const stick = document.getElementById('stick'), knob = document.getElementById('knob');
    zone.addEventListener('touchstart', e => {
      for (const t of e.changedTouches) {
        if (t.target.closest('.tbtn')) continue;
        if (t.clientX < innerWidth * 0.42 && joy.id === null) {
          joy.id = t.identifier; joy.cx = t.clientX; joy.cy = t.clientY;
          stick.style.left = (t.clientX - 60) + 'px'; stick.style.top = (t.clientY - 60) + 'px'; stick.classList.add('on');
        } else if (lookTouch.id === null) { lookTouch = { id: t.identifier, x: t.clientX, y: t.clientY }; }
      }
      e.preventDefault();
    }, { passive: false });
    zone.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joy.id) {
          let dx = (t.clientX - joy.cx) / 55, dy = (t.clientY - joy.cy) / 55; const l = Math.hypot(dx, dy);
          if (l > 1.25) { dx *= 1.25 / l; dy *= 1.25 / l; }
          joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * 45}px,${dy * 45}px)`;
        } else if (t.identifier === lookTouch.id) {
          lookDX += (t.clientX - lookTouch.x) * 2.2; lookDY += (t.clientY - lookTouch.y) * 2.2;
          lookTouch.x = t.clientX; lookTouch.y = t.clientY;
        }
      }
      e.preventDefault();
    }, { passive: false });
    const end = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joy.id) { joy = { x: 0, y: 0, id: null }; knob.style.transform = ''; stick.classList.remove('on'); }
        if (t.identifier === lookTouch.id) lookTouch.id = null;
      }
    };
    zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
    const bind = (id, act) => {
      const b = document.getElementById(id);
      b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); if (act === 'talk') talkHeld = true; else pressed.add(act); b.classList.add('down'); }, { passive: false });
      b.addEventListener('touchend', e => { e.preventDefault(); if (act === 'talk') talkHeld = false; b.classList.remove('down'); }, { passive: false });
    };
    bind('b-flash', 'flash'); bind('b-act', 'act'); bind('b-abil', 'abil'); bind('b-phone', 'phone'); bind('b-talk', 'talk'); bind('b-give', 'give'); bind('b-cam', 'cam');
  },
  setGyro(on) {
    gyroOn = on; lastGyro = null;
    if (on && typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
      DeviceOrientationEvent.requestPermission().catch(() => { });
    }
  },
  // Devuelve el estado de este frame y limpia los acumuladores.
  read() {
    let mx = 0, mz = 0, run = false;
    if (this.enabled && !this.typing) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      run = keys.has('ShiftLeft') || keys.has('ShiftRight');
      if (joy.id !== null) {
        mx += joy.x; mz -= joy.y;
        if (Math.hypot(joy.x, joy.y) > 1.0) run = true;
      }
    }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    const s = 0.0022 * this.sens;
    const out = {
      mx, mz, run, talk: talkHeld && this.enabled,
      look: this.enabled ? [lookDX * s, lookDY * s * (this.invertY ? -1 : 1)] : [0, 0],
      pressed: new Set(pressed),
    };
    lookDX = 0; lookDY = 0; pressed.clear();
    return out;
  },
};

addEventListener('deviceorientation', e => {
  if (!gyroOn || e.alpha == null) return;
  const landscape = (screen.orientation?.angle ?? window.orientation ?? 90);
  const cur = { a: e.alpha, b: e.beta, g: e.gamma };
  if (lastGyro) {
    let da = cur.a - lastGyro.a; if (da > 180) da -= 360; if (da < -180) da += 360;
    let dp = (Math.abs(landscape) === 90 ? cur.g - lastGyro.g : cur.b - lastGyro.b);
    if (Math.abs(dp) > 40) dp = 0;
    lookDX -= da * 8; lookDY += (landscape === -90 ? 1 : -1) * dp * 8 * (Math.abs(landscape) === 90 ? 1 : -1);
  }
  lastGyro = cur;
});
