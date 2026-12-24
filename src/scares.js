// scares.js — la puesta en escena de cada susto. El aviso previo y la falsa calma los hace screamer.js;
// acá se arma lo que pasa en el mundo 3D y, al final, el salto (S.jump). No todos son una cara en la pantalla.
// Todo esto corre sólo en la pantalla de quien recibe el susto: en online, los demás no ven nada.
import * as THREE from 'three';
import { Audio } from './audio.js';
import { buildQuinto, animateQuinto, wrongFace } from './enemy.js';
import { buildCharacter, animateCharacter } from './characters.js';
import { PhoneUI } from './phone-ui.js';
import { CHARACTERS, CHAR_ORDER } from './data.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const until = (cond, ms) => new Promise(res => { const t0 = performance.now(); const f = () => { if (cond()) return res(true); if (performance.now() - t0 > ms) return res(false); requestAnimationFrame(f); }; f(); });
const fwd = me => [-Math.sin(me.ry), -Math.cos(me.ry)];
const camPos = G => { const v = new THREE.Vector3(); G.camera.getWorldPosition(v); return v; };
const facing = (G, x, z, th = 0.8) => { const me = G.me, [fx, fz] = fwd(me), dx = x - me.x, dz = z - me.z, l = Math.hypot(dx, dz) || 1; return (dx * fx + dz * fz) / l > th; };
// un lugar libre a d metros en la dirección a (desde mí), que se vea (sin pared en el medio)
function spot(G, a, d) {
  const me = G.me;
  for (let k = d; k > 1; k -= 0.5) { const x = me.x - Math.sin(a) * k, z = me.z - Math.cos(a) * k; if (G.canSee(me.x, me.z, { x, z }) && !G.world.colliders.some(c => !c.off && x > c.x0 - 0.4 && x < c.x1 + 0.4 && z > c.z0 - 0.4 && z < c.z1 + 0.4)) return [x, z]; }
  return null;
}
// el Quinto parado en (x, z), mirándote. layer 1 = sólo se ve por la cámara del celu.
function stand(G, x, z, o = {}) {
  const m = buildQuinto(); m.position.set(x, 0, z);
  if (o.layer) m.traverse(c => c.layers.set(o.layer));
  G.scene.add(m); let alive = true;
  G.fx.push({ update(dt) { if (!alive) return false; if (!o.still) m.rotation.y = Math.atan2(G.me.x - m.position.x, G.me.z - m.position.z); animateQuinto(m, dt, camPos(G), o.int || 0, 0); return true; } });
  return { m, remove() { alive = false; G.scene.remove(m); }, at(nx, nz) { m.position.set(nx, 0, nz); } };
}
// un amigo falso (la copia), de espaldas o mirándote
function fakeFriend(G, c, x, z, ry) { const m = buildCharacter(c, { label: false }); m.position.set(x, 0, z); m.rotation.y = ry; G.scene.add(m); return m; }
const live = G => G.running;

export const VARIANTS = {
  // 3 (cap 1). Ves a un amigo de espaldas. Te llega un mensaje suyo desde otra pieza. El de enfrente se da vuelta.
  async amigo(e, G, S) {
    const c = e.who && e.who !== G.myChar ? e.who : (G.myChar !== 'fran' ? 'fran' : 'maxi');
    const a = G.me.ry + (Math.random() - 0.5) * 0.6, p = spot(G, a, 4.5); if (!p) return S.jump({ ...e, face: c }, G);
    const m = fakeFriend(G, c, p[0], p[1], Math.atan2(p[0] - G.me.x, p[1] - G.me.z)); // de espaldas
    const ok = await until(() => !live(G) || Math.hypot(G.me.x - p[0], G.me.z - p[1]) < 2.3, 14000);
    PhoneUI.add({ name: CHARACTERS[c].name, color: CHARACTERS[c].color, text: `¿dónde estás? yo estoy en ${e.loc || 'la cocina'}`, time: '3:33', read: true });
    Audio.notif(); G.hud.peek(`${CHARACTERS[c].name}: ¿dónde estás? yo estoy en ${e.loc || 'la cocina'}`);
    await wait(1600); if (!live(G)) return G.scene.remove(m);
    // se da vuelta: primero la cabeza, de más
    const head = m.userData.parts.head; wrongFace(m, 0);
    for (let i = 0; i < 6; i++) { head.rotation.y = Math.PI * (i + 1) / 6; await wait(90 + Math.random() * 80); }
    Audio.staticBurst(0.2, 0.15); await wait(ok ? 500 : 900);
    G.scene.remove(m); return S.jump({ ...e, face: c }, G);
  },
  // 4 (cap 1). En el espejo del baño tu reflejo se queda quieto cuando te movés.
  // El espejo es de verdad: una cámara del otro lado del vidrio renderiza la pieza (dada vuelta) en su textura.
  async espejo(e, G, S) {
    const mir = G.world.mirror; if (!mir) return S.jump(e, G);
    const mz = mir.position.z, me = G.me, r = buildCharacter(G.myChar, { label: false }); r.visible = false; G.scene.add(r);
    const rt = new THREE.WebGLRenderTarget(256, 340); rt.texture.colorSpace = THREE.SRGBColorSpace;
    rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.repeat.x = -1; rt.texture.offset.x = 1;
    const mcam = new THREE.PerspectiveCamera(50, 0.6 / 0.8, 0.1, 30), mat = mir.material, oldMap = mat.map; mat.map = rt.texture; mat.needsUpdate = true;
    const lt = new THREE.PointLight(0xdfe8ff, 0, 5, 1.2); G.scene.add(lt); // el rebote de la linterna en el vidrio
    let follow = true, alive = true, smile = false;
    G.fx.push({ update(dt) {
      if (!alive) return false;
      if (follow) { r.position.set(me.x, 0, me.z); r.rotation.y = me.ry; animateCharacter(r, 0, dt, performance.now() / 1000); }
      if (smile) r.userData.parts.head.rotation.z = Math.min(0.3, r.userData.parts.head.rotation.z + dt * 0.4);
      // la cámara "del espejo" se para del otro lado del vidrio, mirando hacia vos
      const ez = 2 * mz - me.z; mcam.position.set(me.x, 1.6, ez); mcam.lookAt(me.x, 1.55, me.z); mcam.near = Math.max(0.1, Math.abs(ez - mz) + 0.02);
      const fovH = 2 * Math.atan(0.3 / Math.abs(ez - mz)); mcam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(0.4 / Math.abs(ez - mz))); mcam.aspect = Math.tan(fovH / 2) / Math.tan(THREE.MathUtils.degToRad(mcam.fov) / 2);
      mcam.updateProjectionMatrix();
      const R = G.renderer, prev = R.getRenderTarget(); r.visible = true; mir.visible = false; lt.position.set(me.x, 1.9, (mz + me.z) / 2); lt.intensity = 3;
      R.setRenderTarget(rt); R.render(G.scene, mcam); R.setRenderTarget(prev); r.visible = false; mir.visible = true; lt.intensity = 0;
      return true;
    } });
    await wait(2200); follow = false;
    const x0 = me.x, z0 = me.z, ry0 = me.ry; await until(() => !live(G) || Math.hypot(me.x - x0, me.z - z0) > 0.35 || Math.abs(me.ry - ry0) > 0.4, 7000);
    await wait(1300); smile = true; wrongFace(r, 0); Audio.whisper(1, 0.2);
    await wait(900);
    alive = false; G.scene.remove(r); G.scene.remove(lt); mat.map = oldMap; mat.needsUpdate = true; rt.dispose();
    return S.jump({ ...e, face: G.myChar }, G);
  },
  // 6 (cap 1). Abrís el placard para esconderte y él ya está adentro.
  async placard(e, G, S) {
    const d = G.world.doors.placard; const q = d ? stand(G, d.x - 0.35, d.z, {}) : null; if (q) q.m.scale.setScalar(0.85);
    await wait(500); q?.remove(); return S.jump(e, G);
  },
  // 11 (cap 2). Foto en el chat que se agranda sola: sos vos, de espaldas, sacada desde atrás tuyo.
  async foto(e, G, S) {
    PhoneUI.add({ name: '████████', color: '#888', text: '📷 Foto', time: '3:33', read: true }); Audio.notif(); G.hud.peek('████████: 📷 Foto');
    await wait(1800);
    const me = G.me, [fx, fz] = fwd(me);
    G.camOverride = { x: me.x - fx * 1.7, y: 1.75, z: me.z - fz * 1.7, lx: me.x + fx, ly: 1.4, lz: me.z + fz, self: true };
    const f = document.getElementById('photo'); f.classList.add('on'); f.style.transform = 'scale(.2)'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = 'scale(1)'; }));
    Audio.click(); await wait(2600);
    G.camOverride = null; f.classList.remove('on');
    return S.jump(e, G);
  },
  // 7 (cap 2). Por la CÁMARA del celu está al lado tuyo. Bajás el celu y no hay nada. Lo subís: pegado a la lente.
  async camara(e, G, S) {
    let step = 0, q = null;
    const side = () => { const me = G.me, [fx, fz] = fwd(me); q?.remove(); q = stand(G, me.x - fz * 0.9 + fx * 0.6, me.z + fx * 0.9 + fz * 0.6, { layer: 1 }); };
    G.onCamToggle = on => {
      if (on && step === 0) { side(); step = 1; }
      else if (!on && step === 1) { q?.remove(); q = null; step = 2; }
      else if (on && step === 2) { const me = G.me, [fx, fz] = fwd(me); q = stand(G, me.x + fx * 0.4, me.z + fz * 0.4, { layer: 1 }); step = 3; }
    };
    if (G.phone.cam) G.onCamToggle(true); else G.hud.peek('Algo se mueve al lado tuyo. Mirá con la cámara del celu (C / 📷).');
    const ok = await until(() => !live(G) || step === 3, 45000);
    G.onCamToggle = null;
    if (!ok) { q?.remove(); return; }
    await wait(250); q?.remove(); return S.jump(e, G);
  },
  // 5 (cap 3). Videollamada: te ves a vos… pero tu imagen se mueve distinto y te sonríe.
  async videollamada(e, G, S) {
    const r = buildCharacter(G.myChar, { label: false });
    const cx = G.me.x, cz = G.me.z, Y = -60; // la "cámara frontal" se arma en un lugar aparte, con fondo negro
    r.position.set(cx, Y, cz); r.rotation.y = 0; G.scene.add(r);
    const lt = new THREE.PointLight(0x9fe0b0, 5, 5, 1.4); lt.position.set(cx + 0.3, Y + 1.8, cz + 1); G.scene.add(lt);
    G.camOverride = { x: cx, y: Y + 1.55, z: cz + 1.1, lx: cx, ly: Y + 1.5, lz: cz };
    const v = document.getElementById('vcall'); v.classList.add('on', 'live'); v.querySelector('.v-name').textContent = `${CHARACTERS[G.myChar].name} (vos) · videollamada`; v.querySelector('.v-text').textContent = '';
    const head = r.userData.parts.head; let t = 0, alive = true;
    G.fx.push({ update(dt) { if (!alive) return false; t += dt; head.rotation.y = Math.sin(t * 0.7) * 0.25; head.rotation.z = t > 2.2 ? Math.min(0.35, (t - 2.2) * 0.3) : Math.sin(t * 1.3) * 0.05; animateCharacter(r, 0, dt, t); return true; } });
    await wait(2400); wrongFace(r, 0.3); Audio.laughWarped(0, 0.12); // te sonríe
    await wait(1600); Audio.whisper(0.8, 0.3);
    alive = false; G.camOverride = null; v.classList.remove('on', 'live'); G.scene.remove(r); G.scene.remove(lt);
    return S.jump({ ...e, face: G.myChar }, G);
  },
  // 1 (cap 3). Te das vuelta y está parado detrás tuyo, quieto, a medio metro.
  async detras(e, G, S) {
    const [fx, fz] = fwd(G.me), q = stand(G, G.me.x - fx * 0.7, G.me.z - fz * 0.7, { still: true });
    q.m.rotation.y = Math.atan2(G.me.x - q.m.position.x, G.me.z - q.m.position.z);
    Audio.breath(q.m.position.x, q.m.position.z);
    const b = setInterval(() => Audio.breath(q.m.position.x, q.m.position.z), 3000);
    const seen = await until(() => !live(G) || facing(G, q.m.position.x, q.m.position.z, 0.55), 15000);
    clearInterval(b);
    if (!seen || !live(G)) { q.remove(); return; } // no se dio vuelta: queda la duda (y la respiración)
    await wait(400); q.remove(); return S.jump(e, G);
  },
  // 9 (cap 4). Las torres se prenden de golpe y está en el medio de la cancha; se apagan; está al lado tuyo.
  async torres(e, G, S) {
    const T = G.world.towers || [], before = T.map(l => l.broken); const set = on => T.forEach(l => { l.broken = !on; });
    set(true); Audio.thunder(); const q = stand(G, 0, 0, { int: 0.3 });
    await wait(1700); set(false); Audio.staticBurst(0.3, 0.2);
    await wait(1400);
    const me = G.me, [fx, fz] = fwd(me); q.at(me.x - fz * 1.0 + fx * 0.5, me.z + fx * 1.0 + fz * 0.5);
    await wait(900); set(true); q.remove(); await S.jump(e, G); T.forEach((l, i) => { l.broken = before[i]; });
  },
  // 2 (cap 4). Pasillo: al prender la linterna está al fondo; apagás y prendés y está a la mitad; otra vez y está en tu cara.
  async pasillo(e, G, S) {
    G.hud.peek('La linterna falla. Apagala y prendela (F / 🔦).');
    const dists = [9, 4.5, 0.8]; let i = 0, q = null;
    G.onFlashToggle = on => {
      if (!on) { if (q) q.m.visible = false; return; }
      const [ax, az] = fwd(G.me), d = dists[Math.min(i, 2)], p = (d > 1 && spot(G, G.me.ry, d)) || [G.me.x + ax * d, G.me.z + az * d];
      if (!q) q = stand(G, p[0], p[1]); else q.at(p[0], p[1]); q.m.visible = true; i++; if (d > 1) Audio.staticBurst(0.2, 0.12);
    };
    G.local.flashOn = false; Audio.click();
    const ok = await until(() => !live(G) || i >= 3, 30000);
    G.onFlashToggle = null;
    if (!ok) { q?.remove(); return; }
    await wait(200); q?.remove(); return S.jump(e, G);
  },
  // 10 (cap 5). En todas las ventanillas está él (lo ven todos); el último vagón pasa vacío… y está parado en TU andén.
  async tren(e, G, S) {
    await wait(e.after ?? 4000); if (!live(G)) return;
    const me = G.me, [fx, fz] = fwd(me), p = spot(G, me.ry, 9) || [me.x + fx * 7, me.z + fz * 7];
    const q = stand(G, p[0], p[1]); await wait(1600);
    // se acerca a saltos, como un video trabado
    for (let k = 0; k < 4; k++) { const x = q.m.position.x + (me.x - q.m.position.x) * 0.45, z = q.m.position.z + (me.z - q.m.position.z) * 0.45; q.at(x, z); Audio.staticBurst(0.08, 0.1); await wait(350 + Math.random() * 250); }
    q.remove(); return S.jump(e, G);
  },
  // 8 (cap 5). Mientras cargás el celu, la pantalla negra muestra su reflejo atrás tuyo.
  async carga(e, G, S) {
    const o = document.getElementById('phoneoff'); o.classList.add('on', 'other');
    Audio.breath(G.me.x + 0.5, G.me.z + 0.5);
    await wait(2600); o.classList.remove('on', 'other');
    return S.jump(e, G);
  },
  // 12 (cap 6). El pastizal viene en línea recta, cada vez más rápido… frena justo antes, silencio, y aparece del otro lado.
  async pastizal(e, G, S) {
    const me = G.me, [fx, fz] = fwd(me), d0 = 24;
    const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0x5d6633, emissive: 0x1c220c, side: THREE.DoubleSide }), blades = [];
    for (let i = 0; i < 46; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.9), mat); b.position.set((Math.random() - 0.5) * 1.6, 0.95, (Math.random() - 0.5) * 1.6); b.rotation.y = Math.random() * 3; g.add(b); blades.push(b); }
    g.position.set(me.x + fx * d0, 0, me.z + fz * d0); G.scene.add(g);
    let v = 2.2, stopped = false, rust = 0;
    G.fx.push({ update(dt) {
      if (!g.parent) return false; const dx = me.x - g.position.x, dz = me.z - g.position.z, l = Math.hypot(dx, dz);
      if (!stopped) { v += dt * 2.6; g.position.x += dx / l * v * dt; g.position.z += dz / l * v * dt; if (l < 2.4) stopped = true; }
      blades.forEach((b, i) => { b.rotation.z = stopped ? 0 : Math.sin(performance.now() / 60 + i) * 0.35; });
      if (!stopped && (rust -= dt) <= 0) { rust = Math.max(0.07, 0.5 - v * 0.04); Audio.burst(0.18, 'bandpass', 2400, 0.12 + Math.min(0.3, v * 0.02), g.position.x, g.position.z, 0, 0.8); }
      return true;
    } });
    await until(() => stopped || !live(G), 20000);
    // frena. Silencio total. El pasto quieto.
    S.tension = 1; Audio.duck(true, 0.15); G.forceHeart = 0.9; await wait(2200 + Math.random() * 1200);
    G.scene.remove(g);
    const [bx, bz] = fwd(me), q = stand(G, me.x - bx * 0.8, me.z - bz * 0.8); Audio.breath(me.x - bx, me.z - bz);
    await wait(700); q.remove(); return S.jump(e, G);
  },
  // 13 (cap 6). En el final, todas las copias de tus amigos giran la cabeza hacia vos al mismo tiempo.
  async final(e, G, S) {
    const me = G.me, copies = [];
    CHAR_ORDER.forEach((c, i) => { const a = me.ry + i * Math.PI / 2 + Math.PI / 4, x = me.x - Math.sin(a) * 3.2, z = me.z - Math.cos(a) * 3.2; copies.push(fakeFriend(G, c, x, z, Math.atan2(x - me.x, z - me.z))); });
    const lt = new THREE.PointLight(0xff4030, 3, 9, 1.2); lt.position.set(me.x, 2.6, me.z); G.scene.add(lt); // la luz roja de la antena
    S.tension = 1; Audio.duck(true);
    await wait(2000);
    copies.forEach(m => { wrongFace(m, 0); m.userData.parts.head.rotation.y = Math.PI; });
    Audio.tone(140, 0.08, 'square', 0.35); Audio.staticBurst(0.2, 0.25);
    await wait(900); copies.forEach(m => G.scene.remove(m)); G.scene.remove(lt);
    return S.jump(e, G);
  },
};

// Te atrapó: un susto corto con cara, distinto cada vez.
export const CAUGHT = [
  () => ({}), // la cara del Quinto
  G => ({ face: CHAR_ORDER.filter(c => c !== G.myChar)[(Math.random() * 3) | 0] }), // la copia mal hecha de un amigo
  () => ({ style: 'split' }), // la cara partida, corrida
  () => ({ style: 'dark' }), // sólo los ojos y la boca, en negro
  G => ({ face: G.myChar }), // tu propia cara, mal
];

// Momentos de tensión sin susto (o falsas alarmas). e: { kind, x, z }
export const TENSIONS = {
  techo: () => Audio.roofSteps(5 + ((Math.random() * 4) | 0)),
  pasos: e => { for (let i = 0; i < 6; i++) Audio.burst(0.08, 'lowpass', 500, 0.25, e.x + i * 0.3, e.z, i * 0.5); },
  pieza: e => { Audio.knock(2, e.x, e.z); Audio.burst(0.3, 'lowpass', 300, 0.35, e.x, e.z, 1.2); },
  perros: e => { for (let i = 0; i < 5; i++) Audio.tone(560 + Math.random() * 120, 0.12, 'sawtooth', 0.12, e.x, e.z, i * 0.5); },
  escribiendo: (e, G) => { const c = CHAR_ORDER.filter(k => k !== G.myChar)[(Math.random() * 3) | 0]; PhoneUI.typing(CHARACTERS[c].name, true); G.hud.peek(`${CHARACTERS[c].name} está escribiendo…`); setTimeout(() => PhoneUI.typing('', false), 25000); },
  corte: e => { const h = Audio.normal(['cumbia', 'tele', 'radio'][(Math.random() * 3) | 0], e.x, e.z); setTimeout(() => h?.stop(), 4000 + Math.random() * 3000); },
  silencio: async (e, G, S) => { S.tension = 1; Audio.duck(true); G.forceHeart = 0.7; await wait(5000 + Math.random() * 4000); S.endTension(G); }, // falsa alarma
  sombra: (e, G) => { // una sombra cruza al fondo
    const me = G.me, a = me.ry + (Math.random() - 0.5) * 0.5, p = spot(G, a, 10 + Math.random() * 4); if (!p) return;
    const m = buildQuinto(), dark = new THREE.MeshBasicMaterial({ color: 0x050505 }); m.traverse(o => { if (o.material) o.material = dark; }); m.position.set(p[0], 0, p[1]); G.scene.add(m);
    const [fx, fz] = fwd(me); let t = 0;
    G.fx.push({ update(dt) { t += dt; m.position.x += fz * dt * 7; m.position.z -= fx * dt * 7; if (t > 0.55) { G.scene.remove(m); return false; } return true; } });
  },
  puerta: e => Audio.door(e.x, e.z), // una puerta que se abre sola, lejos
};
