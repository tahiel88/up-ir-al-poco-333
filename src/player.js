// player.js — jugador local (movimiento, linterna, cordura, batería, estamina),
// interpolación de jugadores remotos e IA de los NPCs (sólo en el anfitrión).
import { collideCircle, clamp, dist2, angLerp, lineClear } from './util.js';
import { Audio } from './audio.js';
import { CHARACTERS } from './data.js';

export const WALK = 2.7, RUN = 4.7, GHOST = 3.4, RADIUS = 0.33, EYE = 1.6;

export class LocalPlayer {
  constructor(p) {
    this.p = p; // referencia al estado compartido del jugador
    this.pitch = 0; this.stamina = 100; this.battery = 100; this.sanity = 100; this.pilas = 0;
    this.stepAcc = 0; this.bob = 0; this.hist = []; this.lastDamage = 0; this.invertT = 0; this.zeroT = 0;
    this.hideSpot = null; this.cool = 0; this.speed = 0; this.flashOn = false;
  }
  // Movimiento + estado personal. Devuelve info de ruido.
  update(dt, inp, G) {
    const p = this.p; const W = G.world;
    p.ry -= inp.look[0]; this.pitch = clamp(this.pitch - inp.look[1], -1.35, 1.35);
    if (this.cool > 0) this.cool -= dt;
    let noise = 0;
    if (p.hidden || G.inVideoCall?.()) { this.speed = 0; } // durante la videollamada no te movés
    else {
      let mx = inp.mx, mz = inp.mz; if (this.invertT > 0) { mx = -mx; mz = -mz; this.invertT -= dt; }
      const moving = Math.hypot(mx, mz) > 0.1;
      let run = inp.run && moving && this.stamina > 2 && !p.ghost;
      if (run) this.stamina = Math.max(0, this.stamina - 22 * dt); else this.stamina = Math.min(100, this.stamina + 13 * dt);
      const sp = p.ghost ? GHOST : run ? RUN : WALK;
      const fx = -Math.sin(p.ry), fz = -Math.cos(p.ry), rx = Math.cos(p.ry), rz = -Math.sin(p.ry);
      let nx = p.x + (fx * mz + rx * mx) * sp * dt, nz = p.z + (fz * mz + rz * mx) * sp * dt;
      [nx, nz] = collideCircle(nx, nz, RADIUS, W.colliders);
      const moved = Math.hypot(nx - p.x, nz - p.z); this.speed = moved / Math.max(dt, 1e-3);
      p.x = nx; p.z = nz; p.running = run;
      if (moved > 0.0005) {
        this.stepAcc += moved; this.bob += moved * (run ? 2.6 : 3.2);
        if (this.stepAcc > (run ? 0.85 : 0.68) && !p.ghost) { this.stepAcc = 0; Audio.footstep(W.surfaceAt(p.x, p.z), undefined, undefined, run ? 0.32 : 0.18); noise = run ? 1 : 0.3; }
      }
    }
    // historial para la habilidad de Fran (3 s)
    this.hist.push({ t: G.time, x: p.x, z: p.z, s: this.sanity }); while (this.hist.length && this.hist[0].t < G.time - 3.2) this.hist.shift();
    // linterna y batería
    if (this.flashOn) { this.battery = Math.max(0, this.battery - 0.45 * dt); if (this.battery <= 0) { this.flashOn = false; G.hud.toast('Linterna sin pilas. Buscá pilas o usá la del celu.'); } }
    // cordura
    if (!p.ghost) {
      const light = p.flash || G.litAt(p.x, p.z);
      const qd = G.quintoDist();
      let dS = 0;
      if (!light) dS -= 0.7; else dS += 0.25;
      if (qd < 16) dS -= (16 - qd) * 0.28;
      if (G.nearTeammates(p, 6) > 0 && light) dS += 0.35;
      this.sanity = clamp(this.sanity + dS * dt, 0, 100);
      if (this.sanity <= 0 && this.zeroT <= 0) { this.zeroT = 9; this.invertT = 4; G.hallucinate(); }
      if (this.zeroT > 0) { this.zeroT -= dt; if (this.zeroT <= 0) this.sanity = 30; }
    }
    return noise;
  }
  damageSanity(v) { this.lastDamage = v; this.sanity = clamp(this.sanity - v, 0, 100); }
  rewind() {
    const h = this.hist[0]; if (!h) return false;
    this.p.x = h.x; this.p.z = h.z; this.sanity = Math.min(100, Math.max(this.sanity + this.lastDamage, h.s)); this.lastDamage = 0; this.hist = [];
    return true;
  }
}

// Interpolación de un jugador remoto (posiciones que llegan ~15 veces por segundo).
export function smoothRemote(p, dt) {
  if (p.tx === undefined) return;
  const k = 1 - Math.exp(-dt * 12);
  const d = Math.hypot(p.tx - p.x, p.tz - p.z);
  if (d > 6) { p.x = p.tx; p.z = p.tz; } else { p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k; }
  p.ry = angLerp(p.ry, p.tr, k); p.vis_speed = d / Math.max(dt, 1e-3) * k;
}

// ---------------- IA de NPCs (anfitrión) ----------------
// Siguen al grupo, huyen del Quinto, ayudan en puzzles y rescatan fantasmas.
export function updateAI(p, dt, G) {
  const W = G.world; const ai = p.ai || (p.ai = { stuck: 0, side: 0, talkT: 10 + Math.random() * 25, actT: 0, idx: Object.keys(G.players).indexOf(p.id) });
  const q = G.brain; const cfg = G.chapterCfg;
  let gx = p.x, gz = p.z, speed = WALK * 0.95, run = false;
  const humans = Object.values(G.players).filter(o => o.ctrl === 'human');
  const leader = humans.filter(h => !h.ghost).sort((a, b) => dist2(a.x, a.z, p.x, p.z) - dist2(b.x, b.z, p.x, p.z))[0] || humans[0];
  const qd = q.state !== 'off' ? dist2(q.x, q.z, p.x, p.z) : 999;
  const ghosts = Object.values(G.players).filter(o => o.ghost && o !== p);
  if (p.ghost) {
    gx = cfg.respawn[0] + Math.cos(ai.idx) * 1.2; gz = cfg.respawn[1] + Math.sin(ai.idx) * 1.2;
  } else if (qd < 11 && (q.state === 'chase' || q.state === 'hear')) {
    // huir
    const dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz) || 1;
    gx = p.x + dx / l * 6 + (leader ? (leader.x - p.x) * 0.2 : 0); gz = p.z + dz / l * 6 + (leader ? (leader.z - p.z) * 0.2 : 0); run = true;
  } else if (G.ws.need && G.ws.need.ai === p.id) {
    gx = G.ws.need.x; gz = G.ws.need.z; run = dist2(gx, gz, p.x, p.z) > 6;
    if (dist2(gx, gz, p.x, p.z) > 26 && !humans.some(h => dist2(h.x, h.z, p.x, p.z) < 14)) { // muy lejos y nadie lo ve: aparece cerca
      const n = (cfg.nodes || []).slice().sort((a, b) => dist2(a[0], a[1], gx, gz) - dist2(b[0], b[1], gx, gz))[0]; if (n) { p.x = n[0]; p.z = n[1]; }
    }
    if (dist2(gx, gz, p.x, p.z) < 1.5) { p.flash = true; ai.actT += dt; if (ai.actT > 0.8 && G.ws.need.act) { ai.actT = 0; G.hostAct(p.id, G.ws.need.act, {}); } }
  } else if (ghosts.length && qd > 9) {
    gx = cfg.respawn[0]; gz = cfg.respawn[1]; run = true;
    // muy lejos y sin nadie mirando: aparece cerca del punto de rescate (no se queda trabado contra una pared)
    // si en 8 s no llegó (se traba contra paredes, no tiene mapa) y nadie vivo lo está mirando, aparece cerca del punto de rescate
    ai.rescueT = (ai.rescueT || 0) + dt;
    if ((dist2(gx, gz, p.x, p.z) > 26 || ai.rescueT > 8) && dist2(gx, gz, p.x, p.z) > 2.5 && !humans.some(h => !h.ghost && dist2(h.x, h.z, p.x, p.z) < 14)) { ai.rescueT = 0; const n = (cfg.nodes || []).slice().sort((a, b) => dist2(a[0], a[1], gx, gz) - dist2(b[0], b[1], gx, gz))[0]; if (n) { p.x = p.tx = n[0]; p.z = p.tz = n[1]; } }
    if (dist2(gx, gz, p.x, p.z) < 1.8) { ai.actT += dt; if (ai.actT > 1.5) { ai.actT = 0; G.hostAct(p.id, 'respawn', {}); } }
  } else if (leader) {
    ai.rescueT = 0;
    // seguir detrás del líder, cada uno con su lugar
    const off = [[-1.2, 1.6], [1.2, 1.8], [0, 2.6], [-1.8, 2.8]][ai.idx % 4];
    const rx = Math.cos(leader.ry), rz = -Math.sin(leader.ry), bx = Math.sin(leader.ry), bz = Math.cos(leader.ry);
    gx = leader.x + rx * off[0] + bx * off[1]; gz = leader.z + rz * off[0] + bz * off[1];
    const dl = dist2(leader.x, leader.z, p.x, p.z);
    if (dl > 7) run = true;
    if (dl > 24 || (dl > 12 && ai.stuck > 1.5)) { // se quedó atrás: aparece detrás del grupo
      const [tx, tz] = collideCircle(leader.x + bx * 2, leader.z + bz * 2, RADIUS, W.colliders); p.x = tx; p.z = tz; ai.stuck = 0;
    }
    if (!lineClear(p.x, p.z, leader.x, leader.z, W.colliders, false)) { gx = leader.x; gz = leader.z; }
    // linterna: la prenden si está oscuro
    p.flash = !G.ws.flags.noflash && !G.litAt(p.x, p.z);
  }
  // charla espontánea
  ai.talkT -= dt;
  if (ai.talkT < 0 && !p.ghost) { ai.talkT = 30 + Math.random() * 40; const ph = CHARACTERS[p.id].phrases; G.D.say(p.id, ph[(Math.random() * ph.length) | 0]); }
  // navegación: si no hay camino directo, ir por el nodo visible más cercano al objetivo
  if (cfg.nodes && Math.hypot(gx - p.x, gz - p.z) > 1.5 && !lineClear(p.x, p.z, gx, gz, W.colliders, false)) {
    let bn = null, bd = 1e9;
    for (const n of cfg.nodes) { const dn = dist2(n[0], n[1], p.x, p.z); if (dn < 0.8 || !lineClear(p.x, p.z, n[0], n[1], W.colliders, false)) continue; const d = dist2(n[0], n[1], gx, gz) + dn * 0.3; if (d < bd) { bd = d; bn = n; } }
    if (bn) { gx = bn[0]; gz = bn[1]; }
  }
  // moverse
  const dx = gx - p.x, dz = gz - p.z, l = Math.hypot(dx, dz);
  const sp = p.ghost ? GHOST : run ? RUN * 0.92 : speed;
  if (l > 0.4) {
    let mx = dx / l, mz = dz / l;
    if (ai.side) { const t = mx; mx = mx * 0.3 - mz * ai.side; mz = mz * 0.3 + t * ai.side; ai.sideT -= dt; if (ai.sideT < 0) ai.side = 0; }
    const step = Math.min(l, sp * dt);
    const [nx, nz] = collideCircle(p.x + mx * step, p.z + mz * step, RADIUS, W.colliders);
    const moved = Math.hypot(nx - p.x, nz - p.z);
    if (moved < step * 0.3) { ai.stuck += dt; if (ai.stuck > 0.6 && !ai.side) { ai.side = Math.random() < 0.5 ? -1 : 1; ai.sideT = 0.8; } } else ai.stuck = Math.max(0, ai.stuck - dt);
    p.x = nx; p.z = nz; p.ry = angLerp(p.ry, Math.atan2(-mx, -mz), 0.15); p.running = run; p.vis_speed = moved / dt;
  } else { p.vis_speed = 0; p.running = false; if (leader) p.ry = angLerp(p.ry, leader.ry, 0.05); }
}
