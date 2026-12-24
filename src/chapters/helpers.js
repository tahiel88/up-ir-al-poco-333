// helpers.js — piezas reutilizables de los mapas (calles, manzanas, locales, paradas, vehículos).
import * as THREE from 'three';
import { textTex } from '../util.js';
export const PI = Math.PI;
export const once = (D, k) => { if (D.ws.flags[k]) return false; D.flag(k, true); return true; };

// ======================================================================
export function street(W, x0, z0, x1, z1, kind) {
  W.floor(x0, z0, x1, z1, kind === 'tierra' ? 'tierra' : 'asfalto', kind === 'tierra' ? 'tierra' : 'asfalto', 0.005);
  if (kind === 'tierra') { // zanjas a los costados
    const vert = (z1 - z0) > (x1 - x0);
    if (vert) { W.floor(x0, z0, x0 + 0.6, z1, 'agua', 'agua', 0.01); W.floor(x1 - 0.6, z0, x1, z1, 'agua', 'agua', 0.01); }
    else { W.floor(x0, z0, x1, z0 + 0.6, 'agua', 'agua', 0.01); W.floor(x0, z1 - 0.6, x1, z1, 'agua', 'agua', 0.01); }
  }
}
// Fila de casas entre a0 y a1 a lo largo de un borde, salteando huecos especiales.
export function houseRow(W, edge, fixed, a0, a1, skip, seed) {
  let a = a0, i = seed; const D = 7;
  const ry = { s: 0, n: PI, e: PI / 2, w: -PI / 2 }[edge];
  const gaps = (skip || []).slice().sort((p, q) => p[0] - q[0]);
  const place = (from, to) => {
    let x = from;
    while (to - x > 3) {
      let w = 6 + ((i * 7919) % 5); if (to - x - w < 4) w = to - x; i++;
      const c = x + w / 2;
      const o = { v: i, ry, lit: i % 7 === 3, fence: i % 3 === 0, graffiti: i % 9 === 4 ? ['LAFE', 'LA MATANZA', 'UP IR AL POCO', '3:33', 'VOLVÉ BETO'][i % 5] : null };
      if (edge === 's' || edge === 'n') W.house(c, fixed + (edge === 's' ? -D / 2 : D / 2), w, D, o);
      else W.house(fixed + (edge === 'e' ? -D / 2 : D / 2), c, w, D, o);
      x += w;
    }
  };
  for (const [g0, g1] of gaps) { place(a, g0); a = g1; }
  place(a, a1);
}
// manzana completa (casas en los 4 lados + relleno)
export function block(W, x0, x1, z0, z1, skips = {}, seed = 1) {
  houseRow(W, 'n', z0, x0, x1, skips.n, seed);
  houseRow(W, 's', z1, x0, x1, skips.s, seed + 3);
  houseRow(W, 'w', x0, z0 + 7, z1 - 7, skips.w, seed + 5);
  houseRow(W, 'e', x1, z0 + 7, z1 - 7, skips.e, seed + 7);
  if (x1 - x0 > 14 && z1 - z0 > 14) W.colliders.push({ x0: x0 + 6.5, x1: x1 - 6.5, z0: z0 + 6.5, z1: z1 - 6.5 });
}
export function shop(W, x, zEdge, w, name, o = {}) { // local comercial sobre el borde sur de una manzana (mira a +z)
  W.house(x, zEdge - 3.5, w, 7, { v: o.v || 1, open: true, mat: o.mat || 'revoque' });
  W.box(x, 1.2, zEdge + 0.05, w * 0.8, 2.4, 0.08, 'persiana', { collide: false });
  W.sign(x, 2.75, zEdge + 0.12, 0, w * 0.8, 0.5, name, { bg: o.bg || '#2a2a2a', fg: o.fg || '#ddd', size: 40, bold: true, w: 512, h: 64 });
}
export function busShelter(W, x, z) {
  W.box(x, 2.3, z, 3, 0.1, 1.4, 'chapa', { collide: false });
  W.box(x - 1.4, 1.15, z, 0.08, 2.3, 1.4, 'metal'); W.box(x + 1.4, 1.15, z, 0.08, 2.3, 1.4, 'metal');
  W.box(x, 0.45, z + 0.4, 2.4, 0.1, 0.4, 'metal', { collide: false });
  W.sign(x, 1.6, z + 0.66, PI, 1.4, 0.7, ['PARADA', 'líneas: 3:33'], { bg: '#e8e8e0', fg: '#222', size: 22 });
}
export function bus(W) {
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(11, 3, 2.6), new THREE.MeshLambertMaterial({ color: 0x8a1f1f }));
  body.position.y = 1.7; g.add(body);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ map: textTex('3:33', { bg: '#000', fg: '#ff9a00', size: 44, bold: true, w: 256, h: 64 }) }));
  s.position.set(5.51, 2.8, 0); s.rotation.y = PI / 2; g.add(s);
  const win = new THREE.Mesh(new THREE.BoxGeometry(9, 1, 2.62), new THREE.MeshBasicMaterial({ color: 0x3a3320 })); win.position.y = 2.2; g.add(win);
  g.visible = false; W.root.add(g); return g;
}
export function trainMesh(W, x) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 18), W.M.tren); c.position.set(0, 0.9, i * 18.5); g.add(c);
    const w = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.9, 16), new THREE.MeshBasicMaterial({ color: 0x9a9a70 })); w.position.set(0, 1.4, i * 18.5); g.add(w);
  }
  g.position.set(x, 0, -200); W.root.add(g); return g;
}

// Recuerdo: objeto personal que brilla apenas. Lo agarra cualquiera y queda en el celu de todos.
export function recuerdo(W, id, x, z, y = 0.9, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const M = c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 });
  const add = (geo, c, px = 0, py = 0, pz = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(px, py, pz); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  if (id === 'gorra') { add(new THREE.SphereGeometry(0.12, 10, 6, 0, PI * 2, 0, PI / 2), 0x141414); add(new THREE.BoxGeometry(0.2, 0.015, 0.14), 0x141414, 0, 0, 0.13); }
  else if (id === 'joystick') { add(new THREE.BoxGeometry(0.22, 0.05, 0.11), 0x1e2a6a); add(new THREE.CylinderGeometry(0.015, 0.015, 0.04, 6), 0x111111, -0.05, 0.04, 0); add(new THREE.CylinderGeometry(0.015, 0.015, 0.04, 6), 0x111111, 0.05, 0.04, 0); }
  else if (id === 'reloj') { add(new THREE.TorusGeometry(0.07, 0.012, 6, 16), 0x2a2a2a, 0, 0, 0, PI / 2); add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), 0xc0c0c0, 0, 0.01, 0); }
  else if (id === 'lentes') { add(new THREE.TorusGeometry(0.035, 0.008, 6, 12), 0x080808, -0.045, 0, 0); add(new THREE.TorusGeometry(0.035, 0.008, 6, 12), 0x080808, 0.045, 0, 0); add(new THREE.BoxGeometry(0.03, 0.006, 0.006), 0x080808); }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fe8b8, transparent: true, opacity: 0.07, depthWrite: false }));
  g.add(glow); W.root.add(g);
  W.anim.push(t => { g.rotation.y = t * 0.7; glow.material.opacity = 0.05 + Math.sin(t * 2.5) * 0.03; });
  return W.add({ id, kind: 'recuerdo', x, z, y, r: 1.5, label: o.label || 'Agarrar el Recuerdo', mesh: g, cond: o.cond });
}

// Puerta de salida de un capítulo: sin el Recuerdo de ese capítulo no se sigue.
export function needRec(D, id, by, text) {
  if (D.hasRec(id)) return true;
  if (D.time > (D.ws.flags._recT || 0)) { D.ws.flags._recT = D.time + 6; D.toast(text, by); }
  return false;
}
