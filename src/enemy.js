// enemy.js — EL QUINTO: modelo (burbuja de chat + fragmentos de mensajes) y máquina de estados.
// El anfitrión simula la IA; los clientes sólo interpolan lo que reciben.
import * as THREE from 'three';
import { textTex, lineClear, dist2, angLerp } from './util.js';
import { QUINTO_LINES } from './data.js';

// Piel gris pálida "mal comprimida": bloques que cambian como un archivo reenviado mil veces.
const skinU = { uTime: { value: 0 } };
function skinMat() {
  const m = new THREE.MeshLambertMaterial({ color: 0xc8c8c0, emissive: 0x1c1c1a });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = skinU.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQP;\nuniform float uTime;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bq = floor(vQP * 11.0); float tq = floor(uTime * 6.0);
        float h = fract(sin(dot(bq + vec3(tq * 0.37), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float h2 = fract(sin(dot(floor(vQP.yy * 40.0) + tq, vec2(4.1, 9.7))) * 9137.31);
        diffuseColor.rgb *= 0.72 + 0.36 * h;
        if (h > 0.93) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.5, 0.36), 0.55);
        if (h < 0.05) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.3, 0.5), 0.45);
        if (h2 > 0.97) diffuseColor.rgb *= 0.35;`);
  };
  return m;
}
let SKIN = null;
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
const WHITE = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });

// EL QUINTO: figura humana de 2,4 m, flaca, brazos y dedos demasiado largos.
export function buildQuinto() {
  SKIN = SKIN || skinMat();
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const bx = (w, h, d, x, y, z, m = SKIN, parent = body) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o; };
  const limb = (x, y, parts, parent = body) => { // cadena de segmentos con pivote arriba
    const root = new THREE.Group(); root.position.set(x, y, 0); parent.add(root); let cur = root; const segs = [root];
    for (const [w, len] of parts) { bx(w, len, w, 0, -len / 2, 0, SKIN, cur); const j = new THREE.Group(); j.position.y = -len; cur.add(j); cur = j; segs.push(j); }
    return segs;
  };
  const legL = limb(-0.1, 1.24, [[0.1, 0.62], [0.08, 0.6]]), legR = limb(0.1, 1.24, [[0.1, 0.62], [0.08, 0.6]]);
  bx(0.26, 0.16, 0.14, 0, 1.24, 0); // cadera
  const torso = bx(0.34, 0.56, 0.16, 0, 1.54, 0.02); torso.rotation.x = 0.12; // un poco encorvado
  for (let i = 0; i < 4; i++) bx(0.36, 0.015, 0.17, 0, 1.36 + i * 0.07, 0.03, BLACK); // costillas marcadas
  bx(0.07, 0.2, 0.07, 0, 1.9, 0.05); // cuello largo
  const armL = limb(-0.23, 1.78, [[0.07, 0.6], [0.06, 0.58]]), armR = limb(0.23, 1.78, [[0.07, 0.6], [0.06, 0.58]]);
  for (const arm of [armL, armR]) { // mano y dedos finos y largos
    const hand = arm[2]; bx(0.08, 0.1, 0.03, 0, -0.05, 0, SKIN, hand);
    for (let f = 0; f < 4; f++) { const fg = bx(0.012, 0.2, 0.012, -0.03 + f * 0.02, -0.2, 0, SKIN, hand); fg.rotation.z = (f - 1.5) * 0.05; }
    bx(0.012, 0.12, 0.012, 0.045, -0.12, 0.02, SKIN, hand);
  }
  // cabeza: huecos negros con un puntito blanco que te sigue, boca de línea finita
  const head = new THREE.Group(); head.position.set(0, 2.12, 0.06); body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), SKIN); skull.scale.set(1, 1.35, 1.05); skull.position.y = 0.06; head.add(skull);
  const eyes = [], pupils = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), BLACK); e.scale.set(1, 1.25, 0.5); e.position.set(sx * 0.058, 0.1, 0.135); head.add(e); eyes.push(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), WHITE); p.position.set(sx * 0.058, 0.1, 0.15); head.add(p); pupils.push(p);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.006, 0.02), BLACK); mouth.position.set(0, -0.06, 0.15); head.add(mouth);
  g.userData = { body, head, eyes, pupils, mouth, legL, legR, armL, armR, t: 0, hold: 0, turn: 0, turnT: 6 + Math.random() * 6, open: 0, mimic: null, mimicId: null };
  return g;
}

// Cara de uno de los cuatro, pero mal: sonrisa estirada, ojos separados de más, cabeza torcida.
// q (0..1) = qué tan bien le sale la copia (sube con la Huella de ese jugador).
export function wrongFace(model, q = 0) {
  const p = model.userData.parts; if (!p) return;
  const h = p.head, bad = 1 - q;
  h.rotation.z = 0.08 + bad * 0.3; h.scale.set(1, 1.04 + bad * 0.1, 1);
  const eyes = h.children.filter(c => c.isMesh && Math.abs(c.position.z - 0.14) < 0.01 && Math.abs(c.position.y - 0.03) < 0.01 && c.geometry.parameters?.width < 0.05);
  eyes.forEach(e => { e.position.x = Math.sign(e.position.x) * (0.06 + 0.012 + bad * 0.03); });
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.12 + bad * 0.12, 0.012, 0.01), BLACK); smile.position.set(0, -0.07, 0.141); h.add(smile);
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.01), BLACK); c.position.set(sx * (0.06 + bad * 0.06), -0.055, 0.141); c.rotation.z = sx * 0.6; h.add(c); }
}

// Animación: va "a saltos" como un video que se traba; la cabeza mira a la cámara sin límite de giro.
export function animateQuinto(g, dt, camPos, intensity = 0, speed = 0) {
  const u = g.userData; u.t += dt; skinU.uTime.value += dt / 4;
  u.hold -= dt; const step = u.hold <= 0; if (step) u.hold = 0.05 + Math.random() * (0.16 + intensity * 0.1);
  if (u.mimic) { u.mimic.visible = true; u.body.visible = false; if (step) animateMimic(u, speed); return; }
  u.body.visible = true;
  if (!step) return;
  const ph = u.t * (3 + speed), sw = Math.min(1, speed / 2.5);
  u.legL[0].rotation.x = Math.sin(ph) * 0.5 * sw; u.legR[0].rotation.x = -Math.sin(ph) * 0.5 * sw;
  u.legL[1].rotation.x = Math.max(0, -Math.sin(ph)) * 0.6 * sw; u.legR[1].rotation.x = Math.max(0, Math.sin(ph)) * 0.6 * sw;
  u.armL[0].rotation.x = -Math.sin(ph) * 0.35 * sw - 0.1; u.armR[0].rotation.x = Math.sin(ph) * 0.35 * sw - 0.1;
  u.armL[0].rotation.z = 0.06 + Math.random() * 0.03; u.armR[0].rotation.z = -0.06 - Math.random() * 0.03;
  u.armL[1].rotation.x = -0.25 - intensity * 0.6; u.armR[1].rotation.x = -0.25 - intensity * 0.6; // en la persecución estira los brazos
  // la cabeza: sigue a la cámara; cada tanto gira de más, como si no tuviera cuello
  u.turnT -= dt * 8;
  let yaw = 0;
  if (camPos) { const p = new THREE.Vector3(); u.head.getWorldPosition(p); yaw = Math.atan2(camPos.x - p.x, camPos.z - p.z) - g.rotation.y; }
  if (u.turnT <= 0) { u.turn = u.turn ? 0 : (Math.random() < 0.5 ? 1 : -1) * (2.4 + Math.random() * 0.6); u.turnT = u.turn ? 1.5 : 7 + Math.random() * 7; }
  u.head.rotation.y = yaw + u.turn; u.head.rotation.z = Math.sin(u.t * 0.7) * 0.15 + (Math.random() - 0.5) * 0.08;
  // pupilas que te siguen dentro de los huecos
  if (camPos) {
    const lp = u.head.worldToLocal(camPos.clone()); lp.normalize();
    u.pupils.forEach((pp, i) => { const sx = i ? 1 : -1; pp.position.set(sx * 0.058 + lp.x * 0.022, 0.1 + lp.y * 0.02, 0.15); });
  }
  // boca: línea finita… que se abre de oreja a oreja (open 0..1)
  u.mouth.scale.set(1 + u.open * 2.4, 1 + u.open * 26, 1); u.mouth.position.y = -0.06 - u.open * 0.06;
}
function animateMimic(u, speed) {
  const m = u.mimic, p = m.userData.parts; m.userData.phase += 0.25 * (1 + speed);
  const a = Math.min(1, speed / 3) * 0.6 * Math.sin(m.userData.phase);
  p.legL.rotation.x = a; p.legR.rotation.x = -a; p.armL.rotation.x = -a * 0.3; p.armR.rotation.x = a * 0.3; // brazos casi quietos: camina mal
}
// Activa o saca el disfraz de un personaje.
export function setMimic(g, charId, q, build) {
  const u = g.userData;
  if (u.mimicId === charId) return;
  if (u.mimic) { g.remove(u.mimic); u.mimic = null; }
  u.mimicId = charId || null;
  if (!charId) return;
  const m = build(charId, { label: false }); m.scale.setScalar(1.1 - q * 0.06); wrongFace(m, q);
  m.traverse(o => { if (o.material && o.material.color && !o.material.transparent) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.78 + q * 0.2); } });
  g.add(m); u.mimic = m;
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
