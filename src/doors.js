// doors.js — puertas, cajones, ventanas y persianas animadas.
// El anfitrión decide el estado (ws.doors[id] = 0 cerrada, ±1 abierta hacia un lado, ±0.1 entreabierta);
// cada cliente interpola la animación con easing y actualiza la colisión de la hoja mientras se mueve.
// Estados visibles: cerrada · abriéndose · abierta · cerrándose · trabada (tiembla) · con llave.
import * as THREE from 'three';
import { Audio } from './audio.js';

// Tipos: duración base (s), ángulo de apertura, cómo se mueve y qué suena.
export const DOOR_TYPES = {
  madera: { dur: 0.75, ang: 1.57, move: 'hinge', snd: 'wood' },
  chapa: { dur: 0.85, ang: 1.57, move: 'hinge', snd: 'metal', mat: 'chapa' },
  bano: { dur: 0.65, ang: 1.57, move: 'hinge', snd: 'wood', traba: true },
  placard: { dur: 0.7, ang: 1.5, move: 'double', snd: 'wood', h: 2.2, col: false },
  porton: { dur: 0.9, ang: 1.57, move: 'double', snd: 'metal', mat: 'chapa' },
  tranquera: { dur: 0.9, ang: 1.57, move: 'hinge', snd: 'gate', mat: 'madera', h: 1.3 },
  reja: { dur: 0.8, move: 'slide', snd: 'slide', mat: 'rejas' },
  persiana: { dur: 0.9, move: 'roll', snd: 'roll', mat: 'persiana' },
  molinete: { dur: 0.6, move: 'turn', snd: 'ratchet', mat: 'metal' },
  cajon: { dur: 0.6, move: 'drawer', snd: 'drawer', col: false },
  heladera: { dur: 0.7, ang: 1.6, move: 'hinge', snd: 'fridge', col: false, mat: 'blanco' },
  ventana: { dur: 0.7, ang: 1.3, move: 'hinge', snd: 'window', col: false, mat: 'vidrio' },
  persianaV: { dur: 0.9, move: 'roll', snd: 'roll', col: false, mat: 'persiana' },
};
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2); // easeInOutCubic
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

// Crea la puerta en el mundo. axis 'x' = la hoja va a lo largo de X (se cruza en Z).
export function makeDoor(W, id, x, z, w, axis = 'x', o = {}) {
  const T = DOOR_TYPES[o.type] || DOOR_TYPES[o.mat === 'chapa' ? 'chapa' : o.mat === 'rejas' ? 'reja' : o.mat === 'persiana' ? 'persiana' : o.mat === 'metal' ? 'molinete' : 'madera'];
  const type = o.type || Object.keys(DOOR_TYPES).find(k => DOOR_TYPES[k] === T);
  const h = o.h ?? T.h ?? 2.15, y0 = o.y0 ?? 0, th = o.thick ?? (T.move === 'drawer' ? 0.5 : 0.08);
  const mat = typeof o.mat === 'string' ? W.M[o.mat] : (o.mat || W.M[T.mat || 'madera']);
  const along = axis === 'x' ? [1, 0] : [0, 1], nrm = axis === 'x' ? [0, 1] : [1, 0];
  const d = { id, type, T, x, z, w, axis, along, nrm, h, y0, groups: [], cur: 0, from: 0, to: 0, t: 1, dur: o.dur || T.dur, pitch: 0.8 + (hash(id) % 40) / 100, shake: 0, hold: 0, segs: [], solid: o.col ?? T.col ?? true, fixed: o.side || 0 };
  const leafGeo = (len) => new THREE.BoxGeometry(axis === 'x' ? len : th, h, axis === 'x' ? th : len);
  const knob = (g, len, sign) => { const k = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), W.M.metal || mat); k.position.set(axis === 'x' ? sign * (len - 0.1) : 0.07, h * 0.45, axis === 'x' ? 0.07 : sign * (len - 0.1)); g.add(k); };
  const mk = (px, pz, len, sign) => {
    const g = new THREE.Group(); g.position.set(px, y0, pz);
    const leaf = new THREE.Mesh(leafGeo(len), mat); leaf.position.set(axis === 'x' ? sign * len / 2 : 0, h / 2, axis === 'x' ? 0 : sign * len / 2); g.add(leaf);
    if (T.move === 'hinge' || T.move === 'double') knob(g, len, sign);
    W.root.add(g); d.groups.push({ g, len, sign, leaf }); return g;
  };
  const x0 = x - along[0] * w / 2, z0 = z - along[1] * w / 2;
  if (T.move === 'double') { mk(x0, z0, w / 2, 1); mk(x + along[0] * w / 2, z + along[1] * w / 2, w / 2, -1); }
  else if (T.move === 'turn') { // molinete: poste + tres brazos
    const g = new THREE.Group(); g.position.set(x, 0.9, z);
    for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, w * 0.45), mat); a.position.set(0, 0, w * 0.22); const p = new THREE.Group(); p.rotation.y = i * Math.PI * 2 / 3; p.rotation.x = -0.35; p.add(a); g.add(p); }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 8), mat); post.position.y = -0.4; g.add(post);
    W.root.add(g); d.groups.push({ g, len: w, sign: 1 });
  } else mk(T.move === 'hinge' ? x0 : x, T.move === 'hinge' ? z0 : z, w, T.move === 'hinge' ? 1 : 0);
  if (T.move !== 'hinge' && T.move !== 'double') d.groups.forEach(gr => { if (gr.leaf) gr.leaf.position.set(0, h / 2, 0); });
  // colisión cerrada (la de siempre) + pedacitos que siguen a la hoja cuando se mueve
  d.col = axis === 'x' ? { x0: x - w / 2, x1: x + w / 2, z0: z - 0.08, z1: z + 0.08, door: id } : { x0: x - 0.08, x1: x + 0.08, z0: z - w / 2, z1: z + w / 2, door: id };
  if (d.solid && y0 < 1) {
    W.colliders.push(d.col);
    const n = Math.max(2, Math.ceil(w / 0.3));
    for (let i = 0; i < n; i++) { const s = { x0: 0, x1: 0, z0: 0, z1: 0, off: true, dseg: id }; d.segs.push(s); W.colliders.push(s); }
  } else d.col.off = true;
  W.doors[id] = d;
  if (o.inter !== false) W.inter.push({ id, kind: 'door', x: x + nrm[0] * (o.face || 0), z: z + nrm[1] * (o.face || 0), y: y0 + Math.min(h, 1.2), r: o.r || 1.6, label: o.label || 'Abrir puerta', inside: o.inside, locked: o.locked, lockedMsg: o.lockedMsg, cond: o.cond, dtype: type });
  return d;
}

// Lado hacia el que abre: lejos de quien la empuja (px, pz).
export function sideAway(d, px, pz) { if (d.fixed) return d.fixed; return ((px - d.x) * d.nrm[0] + (pz - d.z) * d.nrm[1]) < 0 ? 1 : -1; }

// Puntos de la hoja para un valor de apertura v (para colisión y para no atravesar jugadores).
function leafPts(d, v, out) {
  out.length = 0; const T = d.T;
  for (const gr of d.groups) {
    const g = gr.g;
    if (T.move === 'hinge' || T.move === 'double') {
      const a = v * T.ang * gr.sign; // ángulo con signo respecto del eje
      const ca = Math.cos(a), sa = Math.sin(a);
      const dx = d.along[0] * ca + d.nrm[0] * sa, dz = d.along[1] * ca + d.nrm[1] * sa;
      const n = Math.max(2, Math.ceil(gr.len / 0.3));
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * gr.len * gr.sign; out.push(g.position.x + dx * t, g.position.z + dz * t); }
    } else if (T.move === 'slide') {
      const off = Math.abs(v) * d.w * 0.95, n = Math.max(2, Math.ceil(d.w / 0.3));
      for (let i = 0; i < n; i++) { const t = -d.w / 2 + (i + 0.5) / n * d.w + off; out.push(d.x + d.along[0] * t, d.z + d.along[1] * t); }
    } else if (Math.abs(v) < 0.5) { // persiana, molinete: tapan hasta que están casi abiertas
      const n = Math.max(2, Math.ceil(d.w / 0.3));
      for (let i = 0; i < n; i++) { const t = -d.w / 2 + (i + 0.5) / n * d.w; out.push(d.x + d.along[0] * t, d.z + d.along[1] * t); }
    }
  }
  return out;
}
const P1 = [];

// Aplica la pose visual para el valor v.
function pose(d, v) {
  const T = d.T;
  for (const gr of d.groups) {
    const g = gr.g;
    if (T.move === 'hinge' || T.move === 'double') {
      // rotación en Y que lleva el eje "along" hacia la normal
      const a = v * T.ang * gr.sign; g.rotation.y = d.axis === 'x' ? -a : a;
    } else if (T.move === 'slide') { const off = Math.abs(v) * d.w * 0.95; g.position.x = d.x + d.along[0] * off; g.position.z = d.z + d.along[1] * off; }
    else if (T.move === 'roll') { const k = Math.min(1, Math.abs(v)); gr.leaf.scale.y = Math.max(0.06, 1 - k * 0.94); gr.leaf.position.y = d.h / 2 + d.h * k * 0.47; }
    else if (T.move === 'drawer') { const off = Math.abs(v) * 0.38 * Math.sign(v || 1); g.position.x = d.x + d.nrm[0] * off; g.position.z = d.z + d.nrm[1] * off; }
    else if (T.move === 'turn') { g.rotation.y = v * Math.PI * 2 / 3; g.children.forEach((c, i) => { if (i < 3) c.rotation.x = -0.35 - Math.min(1, Math.abs(v)) * 1.2; }); }
    if (d.shake > 0) { const s = Math.sin(d.shake * 70) * 0.012 * d.shake; g.position.x += s * d.nrm[0]; g.position.z += s * d.nrm[1]; }
  }
}

// Nuevo objetivo (viene del anfitrión). fast = portazo.
export function setTarget(d, v, o = {}) {
  if (v === true) v = 1; if (!v) v = 0;
  if (v === d.to && !o.force) return;
  const prev = d.to; d.from = d.cur; d.to = v; d.t = 0; d.hold = 0;
  const span = Math.abs(v - d.cur);
  d.curDur = o.fast ? 0.2 : span < 0.25 ? 2.4 : d.dur * (0.6 + 0.4 * span); // entreabrirse: lento, con crujido largo
  if (!o.silent) doorSound(d, v === 0 ? (o.fast ? 'slam' : 'close') : (Math.abs(v) < 0.25 ? 'ajar' : 'open'), prev);
}

// Cada frame: anima, mueve la colisión y no deja que la hoja atraviese a nadie.
export function updateDoors(W, dt, bodies) {
  for (const id in W.doors) {
    const d = W.doors[id];
    if (d.shake > 0) { d.shake = Math.max(0, d.shake - dt * 2); pose(d, d.cur); if (d.shake === 0) pose(d, d.cur); }
    if (d.t >= 1 && !d.moving) continue;
    d.moving = true;
    const nt = Math.min(1, d.t + dt / (d.curDur || d.dur));
    const nv = d.from + (d.to - d.from) * ease(nt);
    // ¿la hoja en la nueva posición se mete en alguien que no estaba tocando? Entonces espera (hasta 1.5 s).
    if (d.segs.length && d.hold < 1.5) {
      leafPts(d, nv, P1); let blocked = false;
      for (const b of bodies) {
        if (Math.hypot(b.x - d.x, b.z - d.z) > d.w + 1) continue;
        for (let i = 0; i < P1.length && !blocked; i += 2) if ((P1[i] - b.x) ** 2 + (P1[i + 1] - b.z) ** 2 < 0.36 ** 2) blocked = true;
        if (blocked) break;
      }
      if (blocked) { d.hold += dt; continue; }
    }
    d.t = nt; d.cur = nv; pose(d, nv); syncCol(d);
    if (d.t >= 1) { d.moving = false; if (d.to === 0 && d.endSnd) { d.endSnd = false; } }
  }
}
function syncCol(d) {
  if (!d.segs.length) return;
  const closed = Math.abs(d.cur) < 0.02;
  d.col.off = !closed;
  if (closed) { d.segs.forEach(s => { s.off = true; }); return; }
  leafPts(d, d.cur, P1); const r = 0.06; // hoja finita: abierta del todo deja libre el vano
  d.segs.forEach((s, i) => { if (i * 2 >= P1.length) { s.off = true; return; } s.off = false; s.x0 = P1[i * 2] - r; s.x1 = P1[i * 2] + r; s.z0 = P1[i * 2 + 1] - r; s.z1 = P1[i * 2 + 1] + r; });
}
// Arranque: deja todo en el estado del ws sin animar ni sonar.
export function snapDoor(d, v) { if (v === true) v = 1; v = v || 0; d.cur = d.from = d.to = v; d.t = 1; d.moving = false; pose(d, v); syncCol(d); }
export function shakeDoor(d) { d.shake = 1; doorSound(d, 'locked'); }

// ---------- sonidos sintetizados (picaporte, bisagra, golpe), con tono propio por puerta ----------
function doorSound(d, act, prev) {
  const { x, z } = d, p = d.pitch, s = d.T.snd;
  if (act === 'locked') { Audio.doorRattle?.(x, z, p, s); return; }
  if (s === 'slide') return Audio.doorSlide?.(x, z, p, act !== 'close');
  if (s === 'roll') return Audio.doorRoll?.(x, z, p, act !== 'close');
  if (s === 'ratchet') return Audio.doorRatchet?.(x, z, p);
  if (s === 'drawer') return Audio.doorDrawer?.(x, z, p);
  if (s === 'fridge') { if (act === 'close') Audio.doorThud?.(x, z, p * 1.3, 0.25); else Audio.fridgePop?.(x, z); return; }
  if (act === 'open' || act === 'ajar') { if (!prev) Audio.doorHandle?.(x, z, p, s); Audio.doorCreak?.(x, z, p, act === 'ajar' ? 2.4 : d.dur, s); }
  else if (act === 'close') { Audio.doorCreak?.(x, z, p * 1.1, d.dur * 0.7, s); Audio.doorThud?.(x, z, p, 0.45, d.dur * 0.85, s); }
  else if (act === 'slam') Audio.doorThud?.(x, z, p * 0.8, 1, 0.15, s);
}
