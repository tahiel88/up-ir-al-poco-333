// enemy.js — EL QUINTO: modelo (burbuja de chat + fragmentos de mensajes) y máquina de estados.
// El anfitrión simula la IA; los clientes sólo interpolan lo que reciben.
import * as THREE from 'three';
import { textTex, lineClear, dist2, angLerp } from './util.js';
import { QUINTO_LINES } from './data.js';

const FRAGS = ['hola', 'jajsjs', 'BURRO', 'jijo', 'literal', '✓✓', '3:33', 'escribiendo…', 'genio', 'nose', 'odio', '¿qué?', 'Se editó', 'bro', '🎤 0:13', 'visto', 'abran', 'somos 5', '243'];

export function buildQuinto() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  // cuerpo: fragmentos de mensajes flotantes formando una silueta alta y flaca (2,6 m)
  const frags = [];
  const place = (x, y, z, s = 1) => {
    const txt = FRAGS[(Math.random() * FRAGS.length) | 0];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34 * s, 0.16 * s), new THREE.MeshBasicMaterial({ map: textTex(txt, { w: 128, h: 56, bg: Math.random() < 0.5 ? '#1d2b24' : '#202020', fg: '#cfe9d9', size: 24 }), side: THREE.DoubleSide, transparent: true, opacity: 0.85, fog: true }));
    m.position.set(x, y, z); m.rotation.set((Math.random() - 0.5) * 0.6, Math.random() * Math.PI, (Math.random() - 0.5) * 0.6);
    m.userData.base = m.position.clone(); m.userData.ph = Math.random() * 6; body.add(m); frags.push(m);
  };
  for (let i = 0; i < 14; i++) place((Math.random() - 0.5) * 0.35, 1.25 + i * 0.065, (Math.random() - 0.5) * 0.2); // torso
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 7; i++) place(sx * 0.12 + (Math.random() - 0.5) * 0.08, 0.15 + i * 0.16, (Math.random() - 0.5) * 0.1, 0.8); // piernas
    for (let i = 0; i < 7; i++) place(sx * (0.28 + i * 0.02), 2.15 - i * 0.17, (Math.random() - 0.5) * 0.1, 0.7); // brazos largos
  }
  // núcleo oscuro para que se lea la silueta
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 2.1, 5), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  core.position.y = 1.15; body.add(core);
  // cabeza: burbuja de chat vacía con tres puntitos de "escribiendo…"
  const head = new THREE.Group(); head.position.y = 2.55; g.add(head);
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xe8efe9, fog: true });
  const bub = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.1), bubbleMat); head.add(bub);
  const bubR1 = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.1, 10), bubbleMat); bubR1.rotation.x = Math.PI / 2; bubR1.position.x = -0.31; head.add(bubR1);
  const bubR2 = bubR1.clone(); bubR2.position.x = 0.31; head.add(bubR2);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 3), bubbleMat); tail.position.set(-0.3, -0.25, 0); tail.rotation.z = 2.6; head.add(tail);
  const dots = [];
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0x222222 })); d.position.set((i - 1) * 0.18, 0, 0.07); head.add(d); dots.push(d); }
  g.userData = { frags, head, dots, body, t: 0 };
  return g;
}

export function animateQuinto(g, dt, camPos, intensity = 0) {
  const u = g.userData; u.t += dt;
  u.frags.forEach(f => {
    f.position.x = f.userData.base.x + Math.sin(u.t * 1.7 + f.userData.ph) * (0.03 + intensity * 0.08);
    f.position.y = f.userData.base.y + Math.sin(u.t * 1.3 + f.userData.ph * 2) * 0.03;
    f.rotation.y += dt * 0.4;
  });
  u.dots.forEach((d, i) => { const s = 0.6 + 0.6 * Math.max(0, Math.sin(u.t * 6 - i * 0.9)); d.scale.setScalar(s); });
  // la cabeza siempre mira a la cámara
  if (camPos) { const p = new THREE.Vector3(); u.head.getWorldPosition(p); u.head.rotation.y = Math.atan2(camPos.x - p.x, camPos.z - p.z) - g.rotation.y; }
  u.head.position.y = 2.55 + Math.sin(u.t * 9) * 0.01 * (1 + intensity * 4);
}

// ---------------- IA (sólo anfitrión) ----------------
export class QuintoBrain {
  constructor() {
    this.x = 0; this.z = -999; this.ry = 0; this.state = 'off'; this.visible = false;
    this.target = null; this.tx = 0; this.tz = 0; this.timer = 0; this.lostT = 0; this.stun = 0; this.cool = 0;
    this.nodes = []; this.nodeI = 0; this.aggro = 1; this.stuckT = 0; this.lastPos = [0, 0]; this.speedMul = 1;
  }
  activate(x, z, state = 'patrol') { this.x = x; this.z = z; this.state = state; this.visible = true; this.cool = 2; }
  deactivate() { this.state = 'off'; this.visible = false; this.z = -999; }
  hear(x, z, loud = 1) {
    if (this.state === 'off' || this.state === 'chase' || this.stun > 0) return;
    if (dist2(x, z, this.x, this.z) > 30 * loud) return;
    this.state = 'hear'; this.tx = x; this.tz = z; this.timer = 10;
  }
  stunFor(s, fromX, fromZ) {
    if (this.state === 'off') return;
    this.stun = s; const dx = this.x - fromX, dz = this.z - fromZ, l = Math.hypot(dx, dz) || 1;
    this.pushX = dx / l * 6; this.pushZ = dz / l * 6; this.state = 'search'; this.target = null; this.timer = 4;
  }
  // players: [{id,x,z,ghost,hidden,flash,running}] ; colliders
  update(dt, players, cols, onCatch) {
    if (this.state === 'off') return;
    this.cool -= dt;
    if (this.stun > 0) {
      this.stun -= dt; this.move(this.x + this.pushX, this.z + this.pushZ, 2.5 * dt, cols); return;
    }
    const alive = players.filter(p => !p.ghost && !p.hidden);
    // percepción: vista
    let seen = null, best = 1e9;
    for (const p of alive) {
      const d = dist2(p.x, p.z, this.x, this.z);
      const range = (p.flash ? 20 : 13) * this.aggro;
      if (d > range) continue;
      const ang = Math.atan2(p.x - this.x, p.z - this.z); let da = Math.abs(((ang - this.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if ((da < 1.2 || d < 4 || this.state === 'chase') && lineClear(this.x, this.z, p.x, p.z, cols)) { if (d < best) { best = d; seen = p; } }
      if (p.running && d < 14 * this.aggro && this.state !== 'chase') this.hear(p.x, p.z, 1);
    }
    if (seen && this.cool <= 0) { this.state = 'chase'; this.target = seen.id; this.tx = seen.x; this.tz = seen.z; this.lostT = 0; }

    let speed = 1.5;
    if (this.state === 'patrol') {
      if (!this.nodes.length) return;
      const n = this.nodes[this.nodeI % this.nodes.length];
      if (dist2(n[0], n[1], this.x, this.z) < 1.2) this.nodeI = (this.nodeI + 1 + ((Math.random() * 3) | 0)) % this.nodes.length;
      this.tx = n[0]; this.tz = n[1]; speed = 1.6;
    } else if (this.state === 'hear') {
      speed = 2.6; this.timer -= dt;
      if (dist2(this.tx, this.tz, this.x, this.z) < 1.5 || this.timer < 0) { this.state = 'search'; this.timer = 6; }
    } else if (this.state === 'chase') {
      speed = 3.75 * this.speedMul;
      const p = players.find(q => q.id === this.target);
      if (!p || p.ghost || p.hidden) { this.state = 'search'; this.timer = 6; }
      else {
        if (lineClear(this.x, this.z, p.x, p.z, cols)) { this.tx = p.x; this.tz = p.z; this.lostT = 0; } else this.lostT += dt;
        if (this.lostT > 4) { this.state = 'search'; this.timer = 7; }
        if (dist2(p.x, p.z, this.x, this.z) < 1.1) {
          onCatch(p.id); this.state = 'patrol'; this.cool = 7; this.target = null;
          const far = this.nodes.slice().sort((a, b) => dist2(b[0], b[1], p.x, p.z) - dist2(a[0], a[1], p.x, p.z))[0];
          if (far) { this.x = far[0]; this.z = far[1]; }
          return;
        }
      }
    } else if (this.state === 'search') {
      speed = 1.9; this.timer -= dt;
      if (dist2(this.tx, this.tz, this.x, this.z) < 1.2) { this.tx += (Math.random() - 0.5) * 10; this.tz += (Math.random() - 0.5) * 10; }
      if (this.timer < 0) this.state = 'patrol';
    }
    // navegación: si no hay línea directa, ir por el nodo visible más cercano al objetivo
    let gx = this.tx, gz = this.tz;
    if (!lineClear(this.x, this.z, gx, gz, cols, false) && this.nodes.length) {
      let bn = null, bd = 1e9;
      for (const n of this.nodes) { if (dist2(n[0], n[1], this.x, this.z) < 0.8) continue; if (!lineClear(this.x, this.z, n[0], n[1], cols, false)) continue; const d = dist2(n[0], n[1], gx, gz) + dist2(n[0], n[1], this.x, this.z) * 0.3; if (d < bd) { bd = d; bn = n; } }
      if (bn) { gx = bn[0]; gz = bn[1]; }
    }
    const moved = this.move(gx, gz, speed * dt, cols);
    // anti-trabas: es sobrenatural, si se traba "glitchea" a un nodo cercano al objetivo
    if (moved < speed * dt * 0.2) this.stuckT += dt; else this.stuckT = 0;
    if (this.stuckT > 2.5 && this.nodes.length) {
      const n = this.nodes.slice().sort((a, b) => dist2(a[0], a[1], this.tx, this.tz) - dist2(b[0], b[1], this.tx, this.tz))[Math.min(2, this.nodes.length - 1)];
      this.x = n[0]; this.z = n[1]; this.stuckT = 0;
    }
  }
  move(gx, gz, step, cols) {
    const dx = gx - this.x, dz = gz - this.z, l = Math.hypot(dx, dz); if (l < 0.01) return 0;
    const s = Math.min(step, l); let nx = this.x + dx / l * s, nz = this.z + dz / l * s;
    // colisión simple con cajas (empuje)
    for (const b of cols) { if (b.off) continue; if (nx > b.x0 - 0.3 && nx < b.x1 + 0.3 && nz > b.z0 - 0.3 && nz < b.z1 + 0.3) { if (this.x > b.x0 - 0.3 && this.x < b.x1 + 0.3) nz = this.z; else nx = this.x; } }
    const m = Math.hypot(nx - this.x, nz - this.z); this.ry = angLerp(this.ry, Math.atan2(dx, dz), 0.2); this.x = nx; this.z = nz; return m;
  }
  randomLine() { return QUINTO_LINES[(Math.random() * QUINTO_LINES.length) | 0]; }
}
