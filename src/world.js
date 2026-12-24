// world.js — constructor de escenarios: pisos, paredes, casas, faroles, carteles, puertas, interactivos.
// La geometría estática se fusiona por "chunks" de 24 m y por material: pocas draw calls + LOD por distancia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noiseTex, textTex } from './util.js';

let MATS = null;
export function mats() {
  if (MATS) return MATS;
  const L = (o) => new THREE.MeshLambertMaterial(o);
  MATS = {
    asfalto: L({ map: noiseTex('#2c2c2e', 40, 128, { cracks: 6 }) }),
    tierra: L({ map: noiseTex('#4a3a2a', 50) }),
    vereda: L({ map: noiseTex('#5b5853', 30, 128, { tiles: 4, cracks: 3 }) }),
    pasto: L({ map: noiseTex('#1f2e1a', 50) }),
    baldosa: L({ map: noiseTex('#6b6458', 20, 128, { tiles: 4 }) }),
    baldosaB: L({ map: noiseTex('#3d4a52', 20, 128, { tiles: 8 }) }),
    madera: L({ map: noiseTex('#5a3f28', 40) }),
    ladrillo: L({ map: noiseTex('#7a4632', 30, 128, { bricks: 1 }) }),
    revoque: L({ map: noiseTex('#8c877c', 25, 128, { cracks: 2 }) }),
    revoqueV: L({ map: noiseTex('#6f7d6a', 25) }),
    revoqueR: L({ map: noiseTex('#8a6a62', 25) }),
    interior: L({ map: noiseTex('#a59c88', 15) }),
    interiorB: L({ map: noiseTex('#7f8d9a', 15) }),
    techo: L({ color: '#3a3836' }),
    chapa: L({ map: stripes('#566069', '#3b434a') }),
    chapaRoja: L({ map: stripes('#6a2a22', '#4a1d18') }),
    rejas: L({ color: '#1a1a1a' }),
    metal: L({ color: '#4c4f54' }),
    oxido: L({ color: '#6a3b22' }),
    negro: L({ color: '#0c0c0c' }),
    blanco: L({ color: '#d8d8d8' }),
    tanque: L({ color: '#111' }),
    cordon: L({ color: '#6c6a66' }),
    agua: L({ color: '#0b1014' }),
    persiana: L({ map: stripes('#4d4f52', '#2d2e30', false) }),
    vidrio: new THREE.MeshLambertMaterial({ color: '#203040', transparent: true, opacity: 0.55 }),
    tela: L({ color: '#3b3f5a' }),
    colchon: L({ color: '#8b8aa0' }),
    verde: L({ color: '#2f5a2a' }),
    rojo: L({ color: '#7a1c1c' }),
    azul: L({ color: '#1e2f5a' }),
    amarillo: L({ color: '#a88a1a' }),
    pizarra: L({ color: '#1c3324' }),
    tren: L({ map: stripes('#8a8f96', '#5a2020', false) }),
  };
  return MATS;
}
function stripes(a, b, vert = true) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b;
  for (let i = 0; i < 64; i += 8) vert ? g.fillRect(i, 0, 3, 64) : g.fillRect(0, i, 64, 3);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const UVSCALE = 0.33; // repeticiones por metro
const litWin = new THREE.MeshBasicMaterial({ color: 0x6b5a2a });

export class World {
  constructor(scene) {
    this.scene = scene; this.root = new THREE.Group(); scene.add(this.root);
    this.colliders = []; this.lamps = []; this.surfaces = []; this.inter = []; this.zones = [];
    this.doors = {}; this.statics = []; this.chunks = []; this.dynamic = []; this.nodes = []; this.hide = [];
    this.notes = []; this.anim = []; this.M = mats();
  }
  dispose() {
    this.scene.remove(this.root);
    this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }

  // ---------- primitivas ----------
  addStatic(mesh) { mesh.updateMatrixWorld(true); mesh.traverse(o => { if (o.isMesh) this.statics.push(o); }); }
  box(x, y, z, w, h, d, mat, o = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === 'string' ? this.M[mat] : mat);
    m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry;
    if (o.dynamic) { this.root.add(m); } else this.addStatic(m);
    if (o.collide !== false && !o.ry) this.colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, low: h + y - h / 2 < 1.2 || o.low, id: o.id });
    else if (o.collide !== false && o.ry) { const r = Math.max(w, d) / 2; this.colliders.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, low: o.low }); }
    return m;
  }
  cyl(x, y, z, r, h, mat, o = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 8), typeof mat === 'string' ? this.M[mat] : mat);
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
    if (o.dynamic) this.root.add(m); else this.addStatic(m);
    if (o.collide) this.colliders.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, low: o.low });
    return m;
  }
  floor(x0, z0, x1, z1, mat, surface = 'asfalto', y = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), this.M[mat]);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); this.addStatic(m);
    this.surfaces.push({ x0, z0, x1, z1, s: surface });
  }
  ceil(x0, z0, x1, z1, y = 2.8, mat = 'techo') {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), this.M[mat]);
    m.rotation.x = Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); this.addStatic(m);
  }
  // Pared alineada a un eje, con huecos [centro, ancho] (puertas).
  wall(x0, z0, x1, z1, mat = 'revoque', h = 2.8, gaps = [], t = 0.2) {
    const horiz = Math.abs(z1 - z0) < 0.01; const a0 = horiz ? Math.min(x0, x1) : Math.min(z0, z1), a1 = horiz ? Math.max(x0, x1) : Math.max(z0, z1);
    const segs = []; let cur = a0; const gs = gaps.map(([c, w]) => [c - w / 2, c + w / 2]).sort((p, q) => p[0] - q[0]);
    for (const [g0, g1] of gs) { if (g0 > cur) segs.push([cur, g0]); cur = Math.max(cur, g1); }
    if (cur < a1) segs.push([cur, a1]);
    for (const [s0, s1] of segs) {
      const len = s1 - s0, c = (s0 + s1) / 2;
      if (horiz) this.box(c, h / 2, z0, len, h, t, mat); else this.box(x0, h / 2, c, t, h, len, mat);
    }
    // dintel sobre las puertas
    for (const [g0, g1] of gs) { const c = (g0 + g1) / 2, len = g1 - g0; if (h > 2.3) { if (horiz) this.box(c, (h + 2.2) / 2, z0, len, h - 2.2, t, mat, { collide: false }); else this.box(x0, (h + 2.2) / 2, c, t, h - 2.2, len, mat, { collide: false }); } }
  }
  room(x0, z0, x1, z1, mat, gaps = {}, h = 2.8, ceiling = true) {
    this.wall(x0, z0, x1, z0, mat, h, gaps.n || []); this.wall(x0, z1, x1, z1, mat, h, gaps.s || []);
    this.wall(x0, z0, x0, z1, mat, h, gaps.w || []); this.wall(x1, z0, x1, z1, mat, h, gaps.e || []);
    if (ceiling) this.ceil(x0, z0, x1, z1, h);
  }
  sign(x, y, z, ry, w, h, lines, o = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTex(lines, o), transparent: o.bg === null, fog: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, color: o.tint || 0xffffff }));
    m.position.set(x, y, z); m.rotation.y = ry; this.root.add(m); return m;
  }
  // Farol de calle (luz de sodio naranja). broken = apagado; flicker = titila.
  lamp(x, z, o = {}) {
    const h = o.h ?? 5.5;
    if (!o.indoor) { this.cyl(x, h / 2, z, 0.08, h, 'metal', { collide: true }); this.box(x + 0.6, h, z, 1.3, 0.08, 0.1, 'metal', { collide: false }); }
    const bx = o.indoor ? x : x + 1.2, by = o.indoor ? h - 0.1 : h - 0.15;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(o.indoor ? 0.09 : 0.18, 6, 4), new THREE.MeshBasicMaterial({ color: o.color || 0xff9a3c, fog: false }));
    bulb.position.set(bx, by, z); this.root.add(bulb);
    const L = { x: bx, y: by - 0.2, z, color: new THREE.Color(o.color || 0xff8a2a), on: !o.broken, broken: !!o.broken, flicker: !!o.flicker, power: o.power ?? 1, range: o.range ?? (o.indoor ? 8 : 15), bulb, dark: 0, indoor: !!o.indoor };
    if (L.broken) bulb.material.color.set(0x222222);
    this.lamps.push(L); return L;
  }
  // Casa baja de barrio vista desde la calle: bloque sólido con rejas, portón, tanque negro y medidor.
  // ry: 0 = fachada hacia +z, PI = hacia -z, PI/2 = hacia +x, -PI/2 = hacia -x.
  house(x, z, w, d, o = {}) {
    const M = this.M; const ry = o.ry || 0; const v = o.v || 0;
    const walls = o.mat || ['ladrillo', 'revoque', 'revoqueV', 'revoqueR', 'ladrillo'][v % 5];
    const h = o.h || 3; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const add = (mx, my, mz, bw, bh, bd, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), typeof mat === 'string' ? M[mat] : mat); m.position.set(mx, my, mz); g.add(m); return m; };
    add(0, h / 2, 0, w, h, d, walls);
    add(0, h + 0.08, 0, w + 0.3, 0.16, d + 0.3, 'techo');
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 8), M.tanque); tk.position.set(w * 0.25, h + 0.75, -d * 0.2); g.add(tk);
    const fz = d / 2 + 0.03;
    if (!o.open) add(-w * 0.25, 1.1, fz, Math.min(2.6, w * 0.4), 2.2, 0.06, v % 2 ? 'chapa' : 'chapaRoja');
    add(w * 0.22, 1.5, fz + 0.01, 1.2, 0.9, 0.04, o.lit ? litWin : 'negro');
    for (let i = 0; i < 6; i++) add(w * 0.22 - 0.6 + i * 0.24, 1.5, fz + 0.06, 0.03, 1.0, 0.03, 'rejas');
    add(w * 0.45, 1.6, fz + 0.06, 0.3, 0.45, 0.1, 'blanco');
    if (o.fence) for (let i = -w / 2; i <= w / 2; i += 0.3) add(i, 0.6, fz + 1.4, 0.03, 1.2, 0.03, 'rejas');
    this.root.add(g); g.updateMatrixWorld(true); g.children.forEach(c => this.statics.push(c)); this.root.remove(g);
    const side = Math.abs(Math.sin(ry)) > 0.5; const hw = side ? d / 2 : w / 2, hd = side ? w / 2 : d / 2;
    this.colliders.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd });
    if (o.fence) { const fx = x + Math.sin(ry) * (fz + 1.4), fzz = z + Math.cos(ry) * (fz + 1.4); this.colliders.push(side ? { x0: fx - 0.05, x1: fx + 0.05, z0: z - w / 2, z1: z + w / 2, low: true } : { x0: x - w / 2, x1: x + w / 2, z0: fzz - 0.05, z1: fzz + 0.05, low: true }); }
    if (o.graffiti) { const gx = x + Math.sin(ry) * (fz + 0.02) + Math.cos(ry) * (-w * 0.05), gz = z + Math.cos(ry) * (fz + 0.02) - Math.sin(ry) * (-w * 0.05); this.sign(gx, 1.3, gz, ry, 2.4, 1, o.graffiti, { bg: null, fg: o.gcolor || '#c33', size: 46, bold: true, font: 'Impact, sans-serif', rot: -0.08 }); }
    return { fx: x + Math.sin(ry) * fz, fz: z + Math.cos(ry) * fz };
  }
  cable(x1, y1, z1, x2, y2, z2) {
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector3(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - Math.sin(Math.PI * t) * 0.8, z1 + (z2 - z1) * t)); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x050505 })); this.root.add(l);
  }
  car(x, z, ry = 0, color = '#3a3f4a') {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const m = new THREE.MeshLambertMaterial({ color });
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 4.1), m); b.position.y = 0.6; g.add(b);
    const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2), this.M.vidrio); t.position.set(0, 1.2, -0.2); g.add(t);
    for (const [wx, wz] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 8), this.M.negro); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.33, wz); g.add(w); }
    this.root.add(g); g.updateMatrixWorld(true); g.children.forEach(c => this.statics.push(c)); this.root.remove(g);
    const along = Math.abs(Math.sin(ry)) > 0.5; const hw = along ? 2.05 : 0.9, hd = along ? 0.9 : 2.05;
    this.colliders.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, low: true });
    return g;
  }
  tree(x, z) {
    this.cyl(x, 1.5, z, 0.18, 3, 'madera', { collide: true, r2: 0.12 });
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), this.M.verde); c.position.set(x, 3.6, z); c.scale.y = 1.2; this.addStatic(c);
  }
  rejaLine(x0, z0, x1, z1, h = 1.6) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 0.25);
    for (let i = 0; i <= n; i++) { const t = i / n; this.box(x0 + (x1 - x0) * t, h / 2, z0 + (z1 - z0) * t, 0.03, h, 0.03, 'rejas', { collide: false }); }
    this.box((x0 + x1) / 2, h, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.04, 0.05, Math.abs(z1 - z0) + 0.04, 'rejas', { collide: false });
    this.colliders.push({ x0: Math.min(x0, x1) - 0.05, x1: Math.max(x0, x1) + 0.05, z0: Math.min(z0, z1) - 0.05, z1: Math.max(z0, z1) + 0.05, low: true });
  }

  // Puerta interactiva. axis 'x' = la puerta cubre a lo largo de X.
  door(id, x, z, w, axis = 'x', o = {}) {
    const pivot = new THREE.Group(); pivot.position.set(axis === 'x' ? x - w / 2 : x, 0, axis === 'x' ? z : z - w / 2);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? w : 0.08, 2.15, axis === 'x' ? 0.08 : w), typeof o.mat === 'string' ? this.M[o.mat] : (o.mat || this.M.madera));
    leaf.position.set(axis === 'x' ? w / 2 : 0, 1.075, axis === 'x' ? 0 : w / 2); pivot.add(leaf); this.root.add(pivot);
    const col = axis === 'x' ? { x0: x - w / 2, x1: x + w / 2, z0: z - 0.08, z1: z + 0.08, door: id } : { x0: x - 0.08, x1: x + 0.08, z0: z - w / 2, z1: z + w / 2, door: id };
    this.colliders.push(col);
    this.doors[id] = { pivot, col, open: false, target: 0 };
    this.inter.push({ id, kind: 'door', x, z, r: 1.6, label: o.label || 'Abrir puerta', locked: o.locked, lockedMsg: o.lockedMsg, cond: o.cond });
  }
  setDoor(id, open) { const d = this.doors[id]; if (!d) return; d.open = open; d.col.off = open; d.target = open ? -Math.PI / 2 * 0.92 : 0; }

  // ---------- cosas del celu ----------
  // capa 1 = sólo se ve por la cámara del celu · capa 2 = sólo a simple vista
  hidden(mesh, layer = 1) { mesh.traverse(o => o.layers.set(layer)); this.root.add(mesh); return mesh; }
  camText(x, y, z, ry, w, h, lines, o = {}) { const m = this.sign(x, y, z, ry, w, h, lines, { bg: null, fg: '#b0101a', size: 60, bold: true, font: 'Impact, sans-serif', ...o }); m.layers.set(1); m.material.fog = false; if (o.flat) m.rotation.set(-Math.PI / 2, 0, 0); return m; }
  footprints(x0, z0, x1, z1, n = 12) {
    const geo = new THREE.PlaneGeometry(0.12, 0.28), mat = new THREE.MeshBasicMaterial({ color: 0x3a0606, transparent: true, opacity: 0.85, depthWrite: false });
    const ang = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), s = i % 2 ? 0.12 : -0.12; const m = new THREE.Mesh(geo, mat); m.rotation.set(-Math.PI / 2, 0, -ang); m.position.set(x0 + (x1 - x0) * t + Math.cos(ang) * s, 0.03, z0 + (z1 - z0) * t - Math.sin(ang) * s); this.hidden(m); }
  }
  // puerta falsa: a simple vista es una puerta; por la cámara es pared (no se abre)
  fakeDoor(id, x, z, w, axis = 'x', o = {}) {
    const bw = axis === 'x' ? w : 0.1, bd = axis === 'x' ? 0.1 : w;
    const door = new THREE.Mesh(new THREE.BoxGeometry(bw, 2.15, bd), this.M[o.mat || 'madera']); door.position.set(x, 1.075, z); this.hidden(door, 2);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, 2.15, bd), this.M[o.wall || 'ladrillo']); wall.position.set(x, 1.075, z); this.hidden(wall, 1);
    this.colliders.push({ x0: x - bw / 2, x1: x + bw / 2, z0: z - bd / 2, z1: z + bd / 2 });
    this.add({ id, kind: 'fakedoor', x, z, r: 1.6, label: o.label || 'Abrir puerta' });
  }
  // paso que sólo se puede cruzar mirando por la cámara (a simple vista está tapado)
  camPassage(x0, z0, x1, z1, mesh) { this.colliders.push({ x0, x1, z0, z1, cam: true }); if (mesh) this.hidden(mesh, 2); }
  // cargadores
  enchufe(id, x, z, y = 0.4, where = 'el enchufe', rate = 4) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.03), new THREE.MeshBasicMaterial({ color: 0xe8e4d8 })); m.position.set(x, y, z); this.root.add(m);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: 0x40ff60, fog: false })); led.position.set(x, y + 0.07, z); this.root.add(led);
    return this.add({ id, kind: 'enchufe', x, z, y, r: 1.4, label: `Cargar el celu (${where})`, where, rate });
  }
  powerbank(id, x, z, y = 0.9, v = 40, label = 'Agarrar power bank') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.14), new THREE.MeshBasicMaterial({ color: 0x2a6ad8 })); m.position.set(x, y, z); this.root.add(m);
    return this.add({ id, kind: 'powerbank', x, z, y, r: 1.3, label, v, mesh: m });
  }

  // Interactivo genérico: {id, kind, x, z, y, r, label, mesh, cond(ws), text}
  add(it) { it.r = it.r || 1.6; it.y = it.y ?? 1; this.inter.push(it); return it; }
  zone(z) { this.zones.push(z); return z; }
  hideSpot(id, x, z, label, cam) { this.add({ id, kind: 'hide', x, z, r: 1.4, label: label || 'Esconderse', cam: cam || [x, 0.5, z] }); }
  pila(id, x, z, y = 0.9, label = 'Agarrar pila') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 6), new THREE.MeshBasicMaterial({ color: 0x3aa84a })); m.position.set(x, y, z); this.root.add(m);
    this.add({ id, kind: 'pila', x, z, y, r: 1.3, label, mesh: m });
  }
  note(idx, x, z, y = 1) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.4), new THREE.MeshBasicMaterial({ map: textTex(['💬', '...'], { w: 64, h: 96, bg: '#d9e7d0', fg: '#163', size: 26 }), side: THREE.DoubleSide, fog: false }));
    m.position.set(x, y, z); this.root.add(m); this.anim.push((t) => { m.rotation.y = t * 1.5; m.position.y = y + Math.sin(t * 2 + idx) * 0.06; });
    this.add({ id: 'note' + idx, kind: 'note', idx, x, z, y, r: 1.3, label: 'Leer mensaje perdido', mesh: m });
  }

  // ---------- finalizar: fusionar estáticos por chunk + material ----------
  finalize() {
    const buckets = new Map(); const CH = 24;
    for (const m of this.statics) {
      const p = new THREE.Vector3(); m.getWorldPosition(p);
      const key = Math.floor(p.x / CH) + ',' + Math.floor(p.z / CH);
      const mk = m.material.uuid; const bk = key + '|' + mk;
      if (!buckets.has(bk)) buckets.set(bk, { key, mat: m.material, geos: [], cx: (Math.floor(p.x / CH) + 0.5) * CH, cz: (Math.floor(p.z / CH) + 0.5) * CH });
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      worldUV(g);
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
      buckets.get(bk).geos.push(g);
    }
    for (const b of buckets.values()) {
      const merged = mergeGeometries(b.geos, false); if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, b.mat); mesh.matrixAutoUpdate = false; this.root.add(mesh);
      this.chunks.push({ mesh, x: b.cx, z: b.cz });
      b.geos.forEach(g => g.dispose());
    }
    this.statics = [];
  }
  surfaceAt(x, z) { for (let i = this.surfaces.length - 1; i >= 0; i--) { const s = this.surfaces[i]; if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) return s.s; } return 'asfalto'; }
}

function worldUV(g) {
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv; if (!uv || !nor) return;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (ny >= nx && ny >= nz) uv.setXY(i, x * UVSCALE, z * UVSCALE);
    else if (nx >= nz) uv.setXY(i, z * UVSCALE, y * UVSCALE);
    else uv.setXY(i, x * UVSCALE, y * UVSCALE);
  }
  uv.needsUpdate = true;
}
