// characters.js — modelos low-poly de Tahiel, Maxi, Benja y Fran, hechos con primitivas.
import * as THREE from 'three';
import { CHARACTERS } from './data.js';
import { makeLabel } from './util.js';

const matCache = {};
const M = (c) => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: c }));
const box = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' || typeof c === 'number' ? M(c) : c); m.position.set(x, y, z); return m; };
const sph = (r, c, x, y, z, seg = 6) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, 4), M(c)); m.position.set(x, y, z); return m; };

function stripeMat(base, stripe, vertical = true) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 32, 32); g.fillStyle = stripe;
  for (let i = 0; i < 32; i += 8) vertical ? g.fillRect(i, 0, 2, 32) : g.fillRect(0, i, 32, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
  return new THREE.MeshLambertMaterial({ map: t });
}

const SKIN = '#c99a76';

// Arma el esqueleto base y le agrega los detalles de cada uno.
export function buildCharacter(id, { label = true, ghost = false } = {}) {
  const ch = CHARACTERS[id];
  const H = { tahiel: 1.73, maxi: 1.72, benja: 1.86, fran: 1.76 }[id] || 1.75;
  const thin = id === 'benja' ? 0.85 : 1;
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const s = H / 1.75; body.scale.set(thin, s, thin);

  const cfg = {
    tahiel: { top: '#1b2440', pants: '#1a1a1e', shoes: '#ddd', hair: '#140f0c' },
    maxi: { top: '#eeeeee', pants: '#0e0e10', shoes: '#f4f4f4', hair: '#0a0808' },
    benja: { top: stripeMat('#1c2a4a', '#e8e8f0'), pants: '#c9bfa6', shoes: '#333', hair: '#1c140f' },
    fran: { top: '#7a5333', pants: '#111', shoes: '#222', hair: '#5a3d26' },
  }[id];

  // piernas (pivot en la cadera)
  const mkLimb = (w, h, c, x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0); const m = box(w, h, w, c, 0, -h / 2, 0); g.add(m); return g; };
  const legL = mkLimb(0.17, 0.82, cfg.pants, -0.11, 0.86), legR = mkLimb(0.17, 0.82, cfg.pants, 0.11, 0.86);
  if (id === 'maxi') { legL.children[0].scale.set(1.35, 1, 1.35); legR.children[0].scale.set(1.35, 1, 1.35); }
  legL.add(box(0.19, 0.08, 0.3, cfg.shoes, 0, -0.8, 0.04)); legR.add(box(0.19, 0.08, 0.3, cfg.shoes, 0, -0.8, 0.04));
  body.add(legL, legR);
  // torso
  const torso = box(0.46, 0.6, 0.26, cfg.top, 0, 1.17, 0); body.add(torso);
  // brazos (pivot en el hombro)
  const armL = mkLimb(0.13, 0.62, cfg.top, -0.31, 1.44), armR = mkLimb(0.13, 0.62, cfg.top, 0.31, 1.44);
  armL.add(box(0.11, 0.1, 0.11, SKIN, 0, -0.66, 0)); armR.add(box(0.11, 0.1, 0.11, SKIN, 0, -0.66, 0));
  body.add(armL, armR);
  // cabeza
  const head = new THREE.Group(); head.position.set(0, 1.6, 0); body.add(head);
  head.add(box(0.26, 0.3, 0.27, SKIN, 0, 0, 0));
  head.add(box(0.035, 0.035, 0.02, '#111', -0.06, 0.03, 0.14), box(0.035, 0.035, 0.02, '#111', 0.06, 0.03, 0.14)); // ojos
  body.add(box(0.1, 0.08, 0.1, SKIN, 0, 1.47, 0)); // cuello

  if (id === 'tahiel') {
    torso.add(box(0.2, 0.5, 0.01, '#f2f2f2', 0, 0, 0.135)); // remera blanca bajo la campera abierta
    [armL, armR].forEach(a => { a.add(box(0.135, 0.5, 0.02, '#fff', 0, -0.3, 0.06)); a.add(box(0.135, 0.5, 0.02, '#fff', 0, -0.3, -0.06)); }); // dos franjas
    head.add(box(0.28, 0.06, 0.28, cfg.hair, 0, 0.16, 0)); // arriba
    head.add(box(0.27, 0.07, 0.05, cfg.hair, 0, 0.11, 0.13)); // flequillo recto
    head.add(box(0.28, 0.12, 0.2, '#3b2c22', 0, 0.06, -0.03)); // laterales rapados (sombra)
    // lentes marco fino metálico
    const gm = '#9aa0a6';
    head.add(box(0.09, 0.06, 0.01, gm, -0.065, 0.03, 0.145), box(0.09, 0.06, 0.01, gm, 0.065, 0.03, 0.145));
    head.children.at(-1).scale.set(1, 1, 1);
    head.add(sph(0.018, '#d4af37', -0.14, -0.04, 0.02)); // aro
    armR.add(sph(0.015, '#ccc', 0.04, -0.68, 0.03)); // anillo
    // gorra negra para atrás
    head.add(box(0.29, 0.08, 0.29, '#0b0b0b', 0, 0.18, 0), box(0.24, 0.02, 0.14, '#0b0b0b', 0, 0.15, -0.2));
  }
  if (id === 'maxi') {
    head.add(box(0.27, 0.05, 0.27, cfg.hair, 0, 0.15, 0));
    for (let i = 0; i < 9; i++) head.add(sph(0.06, cfg.hair, (i % 3 - 1) * 0.08, 0.2 + Math.random() * 0.03, (Math.floor(i / 3) - 1) * 0.08)); // rulos
    head.add(box(0.08, 0.02, 0.02, '#050505', -0.06, 0.07, 0.14), box(0.08, 0.02, 0.02, '#050505', 0.06, 0.07, 0.14)); // cejas marcadas
    torso.add(box(0.06, 0.55, 0.01, '#ddd', 0, 0, 0.135)); // botonera camisa
    torso.add(box(0.2, 0.06, 0.27, '#f6f6f6', 0, 0.28, 0)); // cuello camisa
  }
  if (id === 'benja') {
    head.add(box(0.28, 0.07, 0.28, cfg.hair, 0, 0.16, 0));
    head.add(box(0.27, 0.06, 0.05, cfg.hair, 0, 0.1, 0.13)); // flequillo prolijo
    for (let i = 0; i < 4; i++) head.add(sph(0.05, cfg.hair, (i - 1.5) * 0.07, 0.2, -0.02)); // rulos sueltos
    armL.add(box(0.15, 0.05, 0.15, '#c0c0c0', 0, -0.58, 0)); // reloj
    // mochila con láminas enrolladas
    const bag = box(0.34, 0.42, 0.14, '#2b2b2b', 0, 1.2, -0.2); body.add(bag);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6), M('#e8e2cf'));
    tube.position.set(0.12, 1.45, -0.24); tube.rotation.z = 0.25; body.add(tube);
    const tube2 = tube.clone(); tube2.position.x = 0.04; body.add(tube2);
  }
  if (id === 'fran') {
    head.add(box(0.27, 0.05, 0.27, cfg.hair, 0, 0.15, 0), box(0.29, 0.1, 0.22, '#7a5a40', 0, 0.08, -0.03));
    // lentes rectangulares gruesos negros
    head.add(box(0.1, 0.07, 0.02, '#050505', -0.065, 0.03, 0.145), box(0.1, 0.07, 0.02, '#050505', 0.065, 0.03, 0.145), box(0.05, 0.015, 0.02, '#050505', 0, 0.04, 0.145));
    // bigote y candado
    head.add(box(0.12, 0.025, 0.02, cfg.hair, 0, -0.05, 0.14), box(0.08, 0.06, 0.02, cfg.hair, 0, -0.12, 0.14));
    torso.add(box(0.48, 0.08, 0.3, '#efe6d2', 0, 0.28, 0)); // cuello de corderito
  }

  // linterna (cono de luz para los demás) — se ve el haz.
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 7, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.006, depthWrite: false, side: THREE.BackSide, fog: true }));
  cone.rotation.x = -Math.PI / 2; cone.position.set(0.2, 1.35, 3.6); cone.visible = false; root.add(cone);

  let lab = null;
  if (label) { lab = makeLabel(ch.name, ch.color); lab.position.y = H + 0.35; root.add(lab); }

  const parts = { legL, legR, armL, armR, head, cone, label: lab, body };
  root.userData = { id, parts, phase: 0, H };
  if (ghost) setGhost(root, true);
  return root;
}

export function setGhost(root, on) {
  root.traverse(o => {
    if (o.isMesh && o !== root.userData.parts.cone) {
      if (on) { if (!o.userData.origMat) o.userData.origMat = o.material; o.material = ghostMat; }
      else if (o.userData.origMat) o.material = o.userData.origMat;
    }
  });
}
const ghostMat = new THREE.MeshBasicMaterial({ color: 0x88aaff, transparent: true, opacity: 0.25, depthWrite: false });

// Animación de caminar simple.
export function animateCharacter(root, speed, dt, t) {
  const p = root.userData.parts; root.userData.phase += dt * (2 + speed * 2.2);
  const a = Math.min(1, speed / 3) * 0.6 * Math.sin(root.userData.phase);
  p.legL.rotation.x = a; p.legR.rotation.x = -a; p.armL.rotation.x = -a * 0.8; p.armR.rotation.x = a * 0.8;
  p.body.position.y = Math.abs(Math.sin(root.userData.phase)) * 0.04 * Math.min(1, speed);
  if (speed < 0.1) p.head.rotation.y = Math.sin(t * 0.5 + root.id) * 0.25; else p.head.rotation.y = 0;
}
