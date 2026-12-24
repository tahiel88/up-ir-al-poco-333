// util.js — utilidades varias: texturas de texto, colisiones 2D, random con semilla.
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function angLerp(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const texCache = new Map();
// Textura de canvas con texto (carteles, pantallas, grafitis).
export function textTex(lines, o = {}) {
  const key = JSON.stringify([lines, o]);
  if (texCache.has(key)) return texCache.get(key);
  const w = o.w || 256, h = o.h || 128; const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (o.bg !== null) { g.fillStyle = o.bg || '#222'; g.fillRect(0, 0, w, h); }
  if (o.noise) { for (let i = 0; i < w * h / 30; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }
  const arr = Array.isArray(lines) ? lines : [lines];
  const size = o.size || Math.floor(h / (arr.length + 1));
  g.font = `${o.bold ? 'bold ' : ''}${size}px ${o.font || '"Courier New", monospace'}`; g.fillStyle = o.fg || '#eee';
  g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
  if (o.rot) { g.translate(w / 2, h / 2); g.rotate(o.rot); g.translate(-w / 2, -h / 2); }
  arr.forEach((l, i) => {
    const y = h / 2 + (i - (arr.length - 1) / 2) * size * 1.15;
    if (o.strike && o.strike.includes(i)) { g.save(); g.strokeStyle = o.strikeColor || '#e33'; g.lineWidth = 4; const tw = g.measureText(l).width; g.beginPath(); g.moveTo(w / 2 - tw / 2, y); g.lineTo(w / 2 + tw / 2, y); g.stroke(); g.restore(); }
    g.fillText(l, o.align === 'left' ? 10 : w / 2, y, w - 12);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  texCache.set(key, t); return t;
}

// Textura de ruido para pisos/paredes.
export function noiseTex(base, varc = 30, w = 128, opts = {}) {
  const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, w);
  for (let i = 0; i < w * w / 6; i++) {
    const v = (Math.random() - 0.5) * varc; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`;
    g.fillRect(Math.random() * w, Math.random() * w, 2, 2);
  }
  if (opts.tiles) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; for (let i = 0; i <= w; i += w / opts.tiles) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }
  if (opts.bricks) { g.strokeStyle = 'rgba(40,20,10,0.5)'; g.lineWidth = 2; const bh = w / 8; for (let r = 0; r < 8; r++) { g.beginPath(); g.moveTo(0, r * bh); g.lineTo(w, r * bh); g.stroke(); for (let x = (r % 2) * w / 8; x < w; x += w / 4) { g.beginPath(); g.moveTo(x, r * bh); g.lineTo(x, r * bh + bh); g.stroke(); } } }
  if (opts.cracks) { g.strokeStyle = 'rgba(0,0,0,0.5)'; for (let i = 0; i < opts.cracks; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * w; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 30; y += (Math.random() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Etiqueta flotante (nombre del jugador).
export function makeLabel(text, color = '#fff') {
  const t = textTex(text, { w: 256, h: 64, bg: null, fg: color, size: 34, bold: true });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(1.2, 0.3, 1); return s;
}

// ---------- colisiones 2D con cajas (AABB en XZ) ----------
// cam: colisiones que se atraviesan sólo mirando por la cámara del celu (lo setea el jugador local)
export const colFlags = { cam: false };
export function collideCircle(x, z, r, boxes) {
  for (let it = 0; it < 2; it++) {
    for (const b of boxes) {
      if (b.off || (b.cam && colFlags.cam)) continue;
      const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1);
      const dx = x - cx, dz = z - cz; const d = dx * dx + dz * dz;
      if (d < r * r) {
        if (d > 1e-6) { const l = Math.sqrt(d); x = cx + dx / l * r; z = cz + dz / l * r; }
        else { // centro adentro de la caja: empujar al lado más cercano
          const opts = [[b.x0 - r - x, 0], [b.x1 + r - x, 0], [0, b.z0 - r - z], [0, b.z1 + r - z]];
          opts.sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1])); x += opts[0][0]; z += opts[0][1];
        }
      }
    }
  }
  return [x, z];
}

// ¿Hay línea de visión entre dos puntos? (segmento vs cajas)
export function lineClear(ax, az, bx, bz, boxes, ignoreLow = true) {
  const dx = bx - ax, dz = bz - az;
  for (const b of boxes) {
    if (b.off || (ignoreLow && b.low)) continue;
    let t0 = 0, t1 = 1;
    const p = [-dx, dx, -dz, dz], q = [ax - b.x0, b.x1 - ax, az - b.z0, b.z1 - az];
    let hit = true;
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) { hit = false; break; } }
      else { const t = q[i] / p[i]; if (p[i] < 0) { if (t > t1) { hit = false; break; } if (t > t0) t0 = t; } else { if (t < t0) { hit = false; break; } if (t < t1) t1 = t; } }
    }
    if (hit && t0 <= t1) return false;
  }
  return true;
}

export function fmtTime(min) { const h = 3 + Math.floor((33 + min) / 60); const m = (33 + min) % 60; return `${h}:${String(m).padStart(2, '0')}`; }
