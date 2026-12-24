// phone.js — el celu como mecánica central (lado de cada jugador):
// batería (arranca en 34 %), cámara que muestra lo invisible, linterna del celu, mapa con pines,
// carga en enchufes, audios al oído, celu apagado, la hora que avanza con el Quinto y el celu en la mano.
import * as THREE from 'three';
import { Audio } from './audio.js';
import { PhoneUI } from './phone-ui.js';
import { CHARACTERS, CHAR_ORDER } from './data.js';
import { colFlags, dist2, clamp, angLerp } from './util.js';

// gasto de batería en % por segundo
export const DRAIN = { idle: 0.01, cam: 1.6, light: 0.4, map: 0.35, chat: 0.03 };
export const CALL_COST = 3;
export const LAYER_CAM = 1, LAYER_NORMAL = 2; // capa 1: sólo se ve por la cámara · capa 2: sólo a simple vista

export const clockText = m => `3:${String(33 + (m || 0)).padStart(2, '0')}`;

export class Phone {
  constructor(G) {
    this.G = G; this.bat = 34; this.cam = false; this.light = false; this.charge = null; this.earT = 0;
    this.lag = { ry: 0, pitch: 0 }; this.scrT = 0; this.mapT = 0; this.offT = 0;
    G.camera.layers.enable(LAYER_NORMAL); G.camera.layers.disable(LAYER_CAM);
    this.buildModel();
  }
  get on() { return this.bat > 0; }
  add(v) { const was = this.bat; this.bat = clamp(this.bat + v, 0, 100); if (was > 0 && this.bat <= 0) this.died(); }

  // ---------------------------------------------------------------- modelo en primera persona
  buildModel() {
    const g = new THREE.Group(); const top = (m) => { m.renderOrder = 1000; m.material.depthTest = false; m.material.depthWrite = false; m.material.fog = false; return m; };
    g.add(top(new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.15, 0.009), new THREE.MeshBasicMaterial({ color: 0x0b0b0d }))));
    this.cv = document.createElement('canvas'); this.cv.width = 128; this.cv.height = 256; this.ctx = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    const scr = top(new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.138), new THREE.MeshBasicMaterial({ map: this.tex })));
    scr.position.z = 0.0051; scr.renderOrder = 1001; g.add(scr);
    g.scale.setScalar(0.85); this.model = g; this.G.camera.add(g); this.pose = 0; this.drawScreen();
  }
  drawScreen() {
    const c = this.ctx, G = this.G, W = 128, H = 256;
    if (!this.on) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,0.05)'; c.beginPath(); c.ellipse(64, 110, 26, 34, 0, 0, 7); c.fill(); this.tex.needsUpdate = true; return; }
    c.fillStyle = this.cam ? '#101410' : '#0c1611'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#9ab'; c.font = '13px monospace'; c.textAlign = 'left'; c.fillText(clockText(G.ws?.clock), 6, 16);
    c.textAlign = 'right'; c.fillStyle = this.bat < 15 ? '#f55' : '#9c9'; c.fillText(`${Math.ceil(this.bat)}%`, 122, 16);
    c.textAlign = 'center'; c.fillStyle = G.ws?.clock ? '#f44' : '#e8e8e8'; c.font = 'bold 40px monospace'; c.fillText(clockText(G.ws?.clock), 64, 92);
    c.font = '12px monospace'; c.fillStyle = '#8a9';
    c.fillText(this.charge ? '⚡ cargando' : this.cam ? '● REC' : this.light ? '🔦 linterna' : 'up ir al poco 🆙', 64, 130);
    if (PhoneUI.unread) { c.fillStyle = '#1f3a2a'; c.fillRect(10, 150, 108, 34); c.fillStyle = '#cfe'; c.fillText(`💬 ${PhoneUI.unread} mensaje${PhoneUI.unread > 1 ? 's' : ''}`, 64, 172); }
    this.tex.needsUpdate = true;
  }

  // ---------------------------------------------------------------- apps
  setCam(v = !this.cam) {
    const G = this.G;
    if (v && !this.on) return this.showOff();
    if (v && (G.me.ghost || G.me.hidden)) return;
    this.cam = v; Audio.click();
    G.camera.layers[v ? 'enable' : 'disable'](LAYER_CAM); G.camera.layers[v ? 'disable' : 'enable'](LAYER_NORMAL);
    document.getElementById('camui').classList.toggle('on', v); G.onCamToggle?.(v);
    if (v) { this.lag.ry = G.me.ry; this.lag.pitch = G.local.pitch; PhoneUI.toggle(false); G.hud.toast('Cámara: muestra lo que no se ve. Gasta mucha batería. (C / 📷 para bajar el celu)'); }
  }
  toggleLight(v = !this.light) {
    if (v && !this.on) return this.showOff();
    this.light = v; Audio.click(); if (v) this.G.sendNoise(this.G.me.x, this.G.me.z, 0.3);
  }
  died() {
    const G = this.G; this.setCamQuiet(); this.light = false; this.charge = null; PhoneUI.toggle(false);
    G.hud.toast('Se te apagó el celu. Pantalla negra. Buscá dónde cargarlo.'); Audio.tone(330, 0.3, 'sine', 0.15); Audio.tone(220, 0.5, 'sine', 0.15, undefined, undefined, 0.3);
    this.drawScreen();
  }
  setCamQuiet() { if (this.cam) { this.cam = false; this.G.camera.layers.disable(LAYER_CAM); this.G.camera.layers.enable(LAYER_NORMAL); document.getElementById('camui').classList.remove('on'); } }
  // Celu apagado: pantalla negra con tu reflejo… y a veces otra cara.
  showOff() {
    const box = document.getElementById('phoneoff'); const other = Math.random() < 0.25;
    box.classList.toggle('other', other); box.classList.add('on'); this.offT = 2.6;
    if (other) { Audio.whisper(1.5, 0.3); this.G.local.damageSanity(8); }
    else Audio.click();
  }
  // Audio al oído: la pantalla se oscurece mientras dura.
  ear(sec) { this.earT = Math.max(this.earT, sec); PhoneUI.toggle(false); }

  // ---------------------------------------------------------------- carga
  startCharge(it) {
    if (this.charge) return this.stopCharge();
    const me = this.G.me; this.charge = { it, x: me.x, z: me.z, t: 0, scare: Math.random() < 0.35 ? 3 + Math.random() * 5 : 0 };
    this.G.hud.toast(`Cargando el celu en ${it.where || 'el enchufe'}. Quedate quieto…`); Audio.click();
  }
  stopCharge(msg) { if (!this.charge) return; this.charge = null; document.getElementById('charge').classList.remove('on'); if (msg) this.G.hud.toast(msg); }

  // ---------------------------------------------------------------- por frame
  update(dt) {
    const G = this.G, me = G.me;
    // gasto
    if (this.on) {
      let d = DRAIN.idle; if (this.cam) d += DRAIN.cam; if (this.light) d += DRAIN.light;
      if (PhoneUI.open) d += PhoneUI.cur === 'map' ? DRAIN.map : DRAIN.chat;
      this.add(-d * dt);
    }
    // carga en enchufe: hay que quedarse quieto
    const ch = this.charge;
    if (ch) {
      if (dist2(me.x, me.z, ch.x, ch.z) > 0.35 || me.ghost) this.stopCharge('Te moviste: se cortó la carga.');
      else {
        ch.t += dt; this.add((ch.it.rate || 4) * dt);
        const bar = document.getElementById('charge'); bar.classList.add('on'); bar.querySelector('i').style.width = this.bat + '%';
        bar.querySelector('b').textContent = `⚡ ${Math.floor(this.bat)}%`;
        if (ch.scare && ch.t > ch.scare) { ch.scare = 0; G.chargeScare?.(); }
        if (this.bat >= 100) this.stopCharge('Celu cargado al 100%.');
      }
    }
    // cámara: imagen con un poquito de retraso
    const k = 1 - Math.exp(-dt * 7);
    this.lag.ry = angLerp(this.lag.ry, me.ry, k); this.lag.pitch += (G.local.pitch - this.lag.pitch) * k;
    if (this.cam) { const t = document.getElementById('cam-time'); if (t) t.textContent = `${clockText(G.ws?.clock)} AM · ${Math.ceil(this.bat)}%`; }
    // al oído / apagado
    if (this.earT > 0) this.earT -= dt;
    document.getElementById('ear').classList.toggle('on', this.earT > 0);
    if (this.offT > 0) { this.offT -= dt; if (this.offT <= 0) document.getElementById('phoneoff').classList.remove('on'); }
    // modelo en la mano: abajo a la derecha; se levanta con el chat abierto; desaparece con la cámara o al oído
    const target = PhoneUI.open ? 1 : 0; this.pose += (target - this.pose) * Math.min(1, dt * 8);
    this.model.visible = !this.cam && this.earT <= 0 && !me.ghost && !me.hidden;
    this.model.position.set(0.15 - this.pose * 0.05, -0.15 + this.pose * 0.04 + Math.sin(G.local.bob) * 0.004, -0.3);
    this.model.rotation.set(-0.35 + this.pose * 0.25, -0.3 + this.pose * 0.15, 0.08);
    this.scrT -= dt; if (this.scrT <= 0) { this.scrT = 0.25; this.drawScreen(); }
    // mapa
    if (PhoneUI.open && PhoneUI.cur === 'map') { this.mapT -= dt; if (this.mapT <= 0) { this.mapT = 0.25; this.drawMap(); } }
  }
  // colisiones que se pueden atravesar mirando por la cámara
  withCam(fn) { colFlags.cam = this.cam; try { return fn(); } finally { colFlags.cam = false; } }

  // ---------------------------------------------------------------- mapa (estilo mapa genérico)
  drawMap() {
    const cv = document.querySelector('.p-map canvas'); if (!cv) return;
    const G = this.G, W = G.world, me = G.me, g = cv.getContext('2d');
    const S = cv.width = cv.clientWidth || 300; cv.height = S; const R = G.chapterCfg?.indoor ? 16 : 40, k = S / (2 * R);
    g.fillStyle = '#f1eee6'; g.fillRect(0, 0, S, S);
    g.save(); g.translate(S / 2 - me.x * k, S / 2 - me.z * k);
    g.fillStyle = '#d8d2c4'; g.strokeStyle = '#c3bba9'; g.lineWidth = 1;
    for (const b of W.colliders) { if (b.door || b.cam) continue; if (b.x1 < me.x - R || b.x0 > me.x + R || b.z1 < me.z - R || b.z0 > me.z + R) continue; g.fillRect(b.x0 * k, b.z0 * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); g.strokeRect(b.x0 * k, b.z0 * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); }
    for (const id of CHAR_ORDER) { if (id === G.myChar) continue; const p = G.players[id]; g.fillStyle = p.ghost ? '#999' : CHARACTERS[id].color; g.beginPath(); g.arc(p.x * k, p.z * k, 4, 0, 7); g.fill(); }
    const pins = [];
    const real = G.objectivePin(); if (real) pins.push({ x: real[0], z: real[1], fake: false });
    for (const f of G.ws?.fakePins || []) pins.push({ x: f[0], z: f[1], fake: true });
    const benja = G.myChar === 'benja';
    for (const p of pins) {
      const x = clamp(p.x * k, (me.x - R + 2) * k, (me.x + R - 2) * k), z = clamp(p.z * k, (me.z - R + 3) * k, (me.z + R - 2) * k);
      g.fillStyle = p.fake && benja ? '#8a3ab0' : '#e0262b';
      g.beginPath(); g.arc(x, z - 12, 7, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 6, z - 9); g.lineTo(x + 6, z - 9); g.lineTo(x, z); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, z - 12, 2.5, 0, 7); g.fill();
    }
    g.restore();
    // yo
    g.save(); g.translate(S / 2, S / 2); g.rotate(-me.ry); g.fillStyle = '#1a73e8'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.fillStyle = '#555'; g.font = '11px sans-serif'; g.fillText('N ↑', 6, 14);
    if (benja) { g.fillStyle = '#8a3ab0'; g.fillText('● violeta: pin falso', 6, S - 8); }
  }
}
