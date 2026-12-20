// chapters.js — los 5 capítulos: geometría del escenario + guion (lo ejecuta el anfitrión).
// Cada capítulo: build(W) arma el mapa y devuelve config; steps = objetivos;
// onStart/onStep/onAct/onZone/onPhone/tick reciben el "director" D (ver game.js).
import * as THREE from 'three';
import { textTex } from './util.js';
import { COPY_TELLS, CHAR_ORDER, CHARACTERS, QUINTO_NAMES } from './data.js';

const PI = Math.PI;
const once = (D, k) => { if (D.ws.flags[k]) return false; D.flag(k, true); return true; };

// ======================================================================
// CAPÍTULO 1 — "3:33" — la casa de Tahiel en Laferrere
// ======================================================================
const C1 = {
  n: 1, title: '3:33', sub: 'Una casa en Gregorio de Laferrere',
  build(W) {
    W.floor(-30, -30, 46, 52, 'tierra', 'tierra', -0.02);
    W.floor(0, 0, 16, 12, 'baldosa', 'baldosa');
    W.floor(0, 12, 16, 22, 'tierra', 'tierra');
    W.floor(-6, -8, 22, 0, 'vereda', 'asfalto');
    // paredes exteriores e interiores
    W.wall(0, 0, 16, 0, 'interior', 2.8, [[4, 1]]);
    W.wall(0, 12, 16, 12, 'interior', 2.8, [[13, 1]]);
    W.wall(0, 0, 0, 12, 'interior'); W.wall(16, 0, 16, 12, 'interior');
    W.wall(0, 7, 16, 7, 'interior', 2.8, [[4, 1.3], [12, 1.3]]);
    W.wall(8, 0, 8, 7, 'interior', 2.8, [[3.5, 1.5]]);
    W.wall(0, 9, 16, 9, 'interiorB', 2.8, [[2, 1], [7, 1], [13, 1.2]]);
    W.wall(4, 9, 4, 12, 'interiorB'); W.wall(10, 9, 10, 12, 'interiorB');
    W.ceil(0, 0, 16, 12, 2.8);
    // fachada (se ve por la ventana) y patio con medianeras sin revocar
    W.wall(0, 12, 0, 22, 'ladrillo', 2.6); W.wall(16, 12, 16, 22, 'ladrillo', 2.6);
    W.wall(0, 22, 16, 22, 'ladrillo', 2.6, [[8, 2.4]]);
    W.box(8, 1.5, -0.12, 16, 3, 0.05, 'revoque', { collide: false });
    // puertas
    W.door('puerta', 4, 0, 1, 'x', { locked: 'nunca', lockedMsg: 'No abras. Golpean del otro lado.', label: 'Puerta de calle' });
    W.door('puertaBano', 2, 9, 1, 'x', { label: 'Puerta del baño' });
    W.door('puertaPieza', 7, 9, 1, 'x', { label: 'Puerta de la pieza' });
    W.door('puertaPatio', 13, 12, 1, 'x', { locked: 'llaves', lockedMsg: 'Cerrada con llave. Las llaves tienen que estar en algún lado.', label: 'Puerta al patio' });
    W.door('porton', 8, 22, 2.4, 'x', { locked: 'trabas', lockedMsg: 'El portón tiene dos trabas. Hay que levantarlas a la vez.', mat: 'chapa', label: 'Portón de chapa' });
    // living: sillón, tele con la Play en pausa, colchones en el piso (se quedaron a dormir)
    W.box(1, 0.4, 3.5, 1, 0.8, 3, 'tela');
    W.box(7.5, 0.5, 3.5, 0.5, 1, 2, 'madera');
    W.sign(7.2, 1.3, 3.5, -PI / 2, 1.6, 0.9, ['FIFA', '⏸ PAUSA', 'MAXI 3 - 0 FRAN'], { bg: '#0d1b2a', fg: '#9ad', size: 18 });
    W.box(3.5, 0.08, 5.5, 2, 0.16, 1.4, 'colchon', { collide: false }); W.box(5.5, 0.08, 5.8, 2, 0.16, 1.4, 'colchon', { collide: false });
    W.box(4, 0.25, 3, 1.2, 0.5, 0.7, 'madera', { low: true });
    // cocina
    const fr = W.box(15.5, 0.95, 1.2, 0.8, 1.9, 0.8, 'blanco');
    W.sign(15.08, 1.4, 1.2, -PI / 2, 0.35, 0.25, ['Mi top 3:', 'Rumba', 'Surtidas', 'Block'], { bg: '#f5f0d0', fg: '#222', w: 128, h: 128, size: 20 });
    W.box(12, 0.45, 0.4, 6, 0.9, 0.7, 'madera'); // mesada
    W.box(12, 0.4, 4, 2, 0.8, 1.2, 'madera', { low: true }); // mesa
    W.box(11.6, 0.86, 4, 0.25, 0.12, 0.15, 'rojo', { collide: false }); // papitas picantes
    const keys = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 4, 8), new THREE.MeshBasicMaterial({ color: 0xd8b84a })); keys.position.set(10.2, 0.95, 0.45); W.root.add(keys);
    // baño
    W.box(0.5, 0.4, 11.3, 0.5, 0.8, 0.6, 'blanco'); W.box(3.3, 0.8, 11.6, 0.6, 0.3, 0.4, 'blanco');
    const mirror = W.sign(3.3, 1.6, 11.88, PI, 0.6, 0.8, ' ', { bg: '#1a2328' });
    // pieza de Tahiel
    W.box(8.8, 0.25, 10.5, 1.4, 0.5, 2.1, 'colchon', { low: true });
    W.box(4.5, 1.1, 11.4, 0.8, 2.2, 1.0, 'madera'); // placard
    W.box(9.6, 0.3, 9.4, 0.5, 0.6, 0.5, 'madera', { low: true }); // mesita de luz
    const lint = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25, 6), new THREE.MeshBasicMaterial({ color: 0xbbbbbb })); lint.rotation.z = PI / 2; lint.position.set(9.6, 0.65, 9.4); W.root.add(lint);
    W.sign(6.5, 1.6, 11.88, PI, 0.9, 0.6, ['GRUPO', 'up ir al poco', '🆙'], { bg: '#0f0f0f', fg: '#5f5', size: 20 });
    // lavadero
    W.box(15.4, 0.45, 11.4, 0.7, 0.9, 0.7, 'blanco');
    // patio: tanque, parrilla, soga
    W.cyl(14.5, 0.8, 20.5, 0.6, 1.6, 'tanque', { collide: true });
    W.box(2, 0.9, 20.5, 2, 1.8, 1, 'ladrillo'); W.cable(1, 2, 15, 15, 2, 15);
    const lv = (id, x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), new THREE.MeshLambertMaterial({ color: 0x993322 })); m.position.set(x, 1.3, 21.8); W.root.add(m); W.add({ id, kind: 'lever', x, z: 21.5, y: 1.3, r: 1.5, label: 'Levantar traba', mesh: null, lever: m }); };
    lv('trabaA', 6.4); lv('trabaB', 9.6);
    // interactivos
    W.add({ id: 'heladera', kind: 'look', host: true, x: 15.1, z: 1.2, r: 1.6, label: 'Abrir heladera', text: 'Un frasco de cheddar, medio sachet de mayonesa y un imán: "Mi top 3: Rumba, Surtidas, Block".' });
    W.add({ id: 'papitas', kind: 'look', x: 11.6, z: 4, r: 1.5, label: 'Mirar la mesa', text: 'Papitas picantes rojas. Alguien dejó el paquete abierto. Están todas mordidas a la mitad.' });
    W.add({ id: 'tele', kind: 'look', x: 7, z: 3.5, r: 1.8, label: 'Mirar la tele', text: 'El FIFA quedó en pausa. Maxi 3 - 0 Fran. El control está tibio.' });
    W.add({ id: 'espejo', kind: 'look', host: true, x: 3.3, z: 11.2, r: 1.3, label: 'Mirarte al espejo', text: 'Tu reflejo te mira. Parpadea medio segundo tarde.' });
    W.add({ id: 'linterna', kind: 'item', x: 9.6, z: 9.4, y: 0.6, r: 1.4, label: 'Agarrar linterna', mesh: lint });
    W.add({ id: 'llaves', kind: 'item', x: 10.2, z: 0.8, y: 0.95, r: 1.4, label: 'Agarrar llaves del patio', mesh: keys, cond: ws => ws.step >= 1 });
    W.hideSpot('cama', 8.8, 10.5, 'Meterte debajo de la cama', [8.8, 0.25, 10.5]);
    W.hideSpot('placard', 4.5, 11.0, 'Esconderte en el placard', [4.5, 1.5, 11.3]);
    W.pila('pila1', 0.5, 6.3, 0.5); W.pila('pila2', 15.3, 11.4, 1.0);
    // luces
    W.lamp(4, 3.5, { indoor: true, h: 2.75, color: 0xffd9a0, flicker: true, range: 7 });
    W.lamp(12, 3.5, { indoor: true, h: 2.75, color: 0xffd9a0, broken: true });
    W.lamp(8, 8, { indoor: true, h: 2.75, color: 0xffd9a0, flicker: true, range: 6, power: 0.6 });
    W.lamp(3, -5, { h: 5 }); W.lamp(19, -5, { h: 5, flicker: true }); W.lamp(13, 13.5, { indoor: true, h: 2.5, color: 0xff9a3c, range: 9 });
    // notas
    [[1, 1], [6.5, 6.5], [15, 6], [0.8, 9.6], [9.5, 11.6], [15.5, 9.6], [1, 13], [15, 21]].forEach(([x, z], i) => W.note(i, x, z));
    W.zone({ id: 'salida', x0: 6, x1: 10, z0: 22.6, z1: 27, all: true });
    W.zone({ id: 'patio', x0: 0, x1: 16, z0: 12.5, z1: 22 });
    W.mirror = mirror;
    return {
      spawns: [[2.5, 5, -PI / 2], [3.5, 6, PI], [5.5, 5.4, PI / 2], [6, 2.5, 0]], respawn: [3, 2],
      nodes: [[4, 2], [12, 3], [3, 8], [13, 8], [7, 8], [2, 10.5], [7, 10.5], [13, 10.5], [13, 14], [4, 16], [12, 18], [8, 20], [6, 4], [10, 5]],
      fog: [1.5, 22], ambient: 0.32, indoor: true,
    };
  },
  steps: [
    { obj: 'Revisá el celu (TAB o 📱)', pin: null },
    { obj: 'Golpean la puerta. Buscá la linterna en la pieza de Tahiel', pin: [9.6, 9.4] },
    { obj: 'Buscá las llaves del patio en la cocina', pin: [10.2, 0.8] },
    { obj: 'Salí al patio y levanten las DOS trabas del portón a la vez', pin: [8, 21.5] },
    { obj: 'Salgan todos por el portón', pin: [8, 24] },
  ],
  onStart(D) {
    D.flag('noflash', true);
    D.after(2.5, () => { D.sfx('vibrate'); D.msg({ as: 'grupo', text: 'hola', time: '3:33', distorted: true }); });
    D.after(5, () => D.say('tahiel', '¿qué? ¿quién escribió eso?'));
    D.after(7, () => D.say('maxi', 'QUIEN MANDO ESO'));
    D.after(9.5, () => D.say('benja', 'el grupo estuvo muerto nueve meses, jijo'));
    D.after(16, () => { if (D.ws.step === 0) D.setStep(1); });
  },
  onPhone(D) { if (D.ws.step === 0) D.after(1.5, () => D.ws.step === 0 && D.setStep(1)); },
  onStep(D, s) {
    if (s === 1) {
      D.sfx('knock', { n: 4, x: 4, z: -1 });
      D.every(14, () => D.ws.step < 3 && D.sfx('knock', { n: 3, x: 4, z: -1 }));
      D.after(3, () => D.msg({ as: 'fran', fake: true, text: 'abran, estoy afuera' }));
      D.after(6, () => D.say('fran', '¿realmente? si estoy acá adentro'));
      D.after(8, () => D.say('tahiel', 'JAJSJSJS no, en serio, ¿qué fue eso?'));
      D.after(13, () => D.msg({ as: 'fran', fake: true, text: 'chicos no estoy enojado', edits: ['chicos no estoy', 'chicos estoy', 'chicos estoy afuera de tu casa'] }));
      D.after(20, () => D.say('fran', 'literal yo no edité nada'));
    }
    if (s === 2) D.after(2, () => D.say('tahiel', 'las llaves del patio las dejé en la cocina, creo'));
    if (s === 3) {
      D.sfx('static', { v: 0.6 }); D.door('puerta', true); D.sfx('door', { x: 4, z: 0 });
      D.msg({ as: 'grupo', text: 'ya entré', time: '3:33', distorted: true });
      D.after(1.5, () => D.enemyOn(4, -1.5, 'hear', 4, 4));
      D.after(3, () => D.say('maxi', 'BURRO CORRAN'));
    }
    if (s === 4) { D.say('benja', 'genio, salgan, salgan'); }
  },
  onAct(D, it, by) {
    if (it.id === 'linterna') { D.take('linterna'); D.flag('noflash', false); D.toast('Encontraron la linterna. F / 🔦 para prenderla. Las pilas se gastan.'); if (D.ws.step < 2) D.setStep(2); return true; }
    if (it.id === 'llaves') { D.take('llaves'); D.flag('llaves', true); D.toast('Tienen las llaves del patio.'); D.setStep(3); return true; }
    if (it.id === 'heladera') { if (once(D, 'scr_hel_' + by)) D.scare(by, { kind: 'heladera', post: it.text }); else D.toast(it.text, by); return true; }
    if (it.id === 'espejo') { if (once(D, 'scr_esp_' + by)) D.scare(by, { kind: 'espejo', delay: 1.4, pre: 'Tu reflejo sonríe… tarde.' }); else D.toast('Ahora tu reflejo hace todo bien. Demasiado bien.', by); return true; }
    if (it.kind === 'lever') return D.lever(it, by, ['trabaA', 'trabaB'], () => { D.flag('trabas', true); D.door('porton', true); D.sfx('door', { x: 8, z: 22 }); D.toast('¡Se abrió el portón!'); D.setStep(4); });
    return false;
  },
  onZone(D, id) { if (id === 'salida' && D.ws.step >= 4) D.end(); },
};

// ======================================================================
// Helpers de barrio
// ======================================================================
function street(W, x0, z0, x1, z1, kind) {
  W.floor(x0, z0, x1, z1, kind === 'tierra' ? 'tierra' : 'asfalto', kind === 'tierra' ? 'tierra' : 'asfalto', 0.005);
  if (kind === 'tierra') { // zanjas a los costados
    const vert = (z1 - z0) > (x1 - x0);
    if (vert) { W.floor(x0, z0, x0 + 0.6, z1, 'agua', 'agua', 0.01); W.floor(x1 - 0.6, z0, x1, z1, 'agua', 'agua', 0.01); }
    else { W.floor(x0, z0, x1, z0 + 0.6, 'agua', 'agua', 0.01); W.floor(x0, z1 - 0.6, x1, z1, 'agua', 'agua', 0.01); }
  }
}
// Fila de casas entre a0 y a1 a lo largo de un borde, salteando huecos especiales.
function houseRow(W, edge, fixed, a0, a1, skip, seed) {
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
function block(W, x0, x1, z0, z1, skips = {}, seed = 1) {
  houseRow(W, 'n', z0, x0, x1, skips.n, seed);
  houseRow(W, 's', z1, x0, x1, skips.s, seed + 3);
  houseRow(W, 'w', x0, z0 + 7, z1 - 7, skips.w, seed + 5);
  houseRow(W, 'e', x1, z0 + 7, z1 - 7, skips.e, seed + 7);
  if (x1 - x0 > 14 && z1 - z0 > 14) W.colliders.push({ x0: x0 + 6.5, x1: x1 - 6.5, z0: z0 + 6.5, z1: z1 - 6.5 });
}
function shop(W, x, zEdge, w, name, o = {}) { // local comercial sobre el borde sur de una manzana (mira a +z)
  W.house(x, zEdge - 3.5, w, 7, { v: o.v || 1, open: true, mat: o.mat || 'revoque' });
  W.box(x, 1.2, zEdge + 0.05, w * 0.8, 2.4, 0.08, 'persiana', { collide: false });
  W.sign(x, 2.75, zEdge + 0.12, 0, w * 0.8, 0.5, name, { bg: o.bg || '#2a2a2a', fg: o.fg || '#ddd', size: 40, bold: true, w: 512, h: 64 });
}
function busShelter(W, x, z) {
  W.box(x, 2.3, z, 3, 0.1, 1.4, 'chapa', { collide: false });
  W.box(x - 1.4, 1.15, z, 0.08, 2.3, 1.4, 'metal'); W.box(x + 1.4, 1.15, z, 0.08, 2.3, 1.4, 'metal');
  W.box(x, 0.45, z + 0.4, 2.4, 0.1, 0.4, 'metal', { collide: false });
  W.sign(x, 1.6, z + 0.66, PI, 1.4, 0.7, ['PARADA', 'líneas: 3:33'], { bg: '#e8e8e0', fg: '#222', size: 22 });
}
function bus(W) {
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(11, 3, 2.6), new THREE.MeshLambertMaterial({ color: 0x8a1f1f }));
  body.position.y = 1.7; g.add(body);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ map: textTex('3:33', { bg: '#000', fg: '#ff9a00', size: 44, bold: true, w: 256, h: 64 }) }));
  s.position.set(5.51, 2.8, 0); s.rotation.y = PI / 2; g.add(s);
  const win = new THREE.Mesh(new THREE.BoxGeometry(9, 1, 2.62), new THREE.MeshBasicMaterial({ color: 0x3a3320 })); win.position.y = 2.2; g.add(win);
  g.visible = false; W.root.add(g); return g;
}
function trainMesh(W, x) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 18), W.M.tren); c.position.set(0, 0.9, i * 18.5); g.add(c);
    const w = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.9, 16), new THREE.MeshBasicMaterial({ color: 0x9a9a70 })); w.position.set(0, 1.4, i * 18.5); g.add(w);
  }
  g.position.set(x, 0, -200); W.root.add(g); return g;
}

// ======================================================================
// CAPÍTULO 2 — "EL BARRIO" — Laferrere de noche hasta la estación
// ======================================================================
const C2 = {
  n: 2, title: 'EL BARRIO', sub: 'Laferrere, La Matanza — 3:33 a. m.',
  build(W) {
    W.floor(-64, -64, 70, 64, 'tierra', 'tierra', -0.02);
    // calles
    street(W, -64, -5, 56, 5, 'asfalto'); // avenida comercial
    W.floor(-64, -7, 56, -5, 'vereda', 'baldosa', 0.01); W.floor(-64, 5, 56, 7, 'vereda', 'baldosa', 0.01);
    W.box(-4, 0.08, -5, 120, 0.16, 0.15, 'cordon', { collide: false }); W.box(-4, 0.08, 5, 120, 0.16, 0.15, 'cordon', { collide: false });
    street(W, -44, -64, -36, 64, 'tierra'); street(W, -4, -64, 4, 64, 'asfalto'); street(W, 36, -64, 44, 64, 'asfalto');
    W.floor(38, -30, 42, -20, 'tierra', 'tierra', 0.012); W.floor(37, 18, 41, 26, 'agua', 'agua', 0.012); // asfalto roto + charco
    street(W, -64, -44, 56, -36, 'tierra'); street(W, -64, 36, 56, 44, 'tierra');
    // manzanas
    block(W, -64, -46, -34, -7, {}, 1);
    block(W, -34, -6, -34, -7, { s: [[-33, -9]], n: [[-24, -16]] }, 2); // locales sobre la avenida (s)
    block(W, 6, 34, -34, -7, { s: [[7, 30]] }, 3);
    W.house(26, -10.5, 8, 7, { v: 4, lit: true }); // casa de Benja
    block(W, 46, 56, -34, -7, {}, 4);
    block(W, -64, -46, 7, 34, {}, 5); block(W, -34, -6, 7, 34, { n: [[-24, -16]] }, 6); block(W, 46, 56, 7, 34, {}, 7);
    block(W, -64, -46, -64, -46, {}, 8); block(W, -34, -6, -64, -46, {}, 9); block(W, 6, 34, -64, -46, {}, 10); block(W, 46, 56, -64, -46, {}, 11);
    block(W, -64, -46, 46, 64, {}, 12); block(W, -34, -6, 46, 64, {}, 13); block(W, 6, 34, 46, 64, {}, 14); block(W, 46, 56, 46, 64, {}, 15);
    // locales de la avenida
    shop(W, -29, -7, 8, 'VERDULERÍA DON TITO', { bg: '#1f3b1a' });
    shop(W, -13, -7, 8, 'SUPERMERCADO', { bg: '#5a1010', fg: '#ffd' });
    // KIOSCO 24 HS (se puede entrar levantando la persiana)
    W.floor(-25, -14, -17, -7, 'baldosaB', 'baldosa', 0.02);
    W.wall(-25, -14, -17, -14, 'revoqueV'); W.wall(-25, -14, -25, -7, 'revoqueV'); W.wall(-17, -14, -17, -7, 'revoqueV');
    W.wall(-25, -7, -17, -7, 'revoqueV', 2.8, [[-21, 2.4]]); W.ceil(-25, -14, -17, -7, 2.8);
    W.sign(-21, 3.1, -6.85, 0, 5, 0.6, 'KIOSCO 24 HS', { bg: '#0b2a4a', fg: '#7cf', size: 44, bold: true, w: 512, h: 64 });
    W.door('persiana', -21, -7, 2.4, 'x', { mat: 'persiana', label: 'Levantar persiana' });
    W.box(-21, 0.5, -11.5, 4, 1, 0.7, 'madera'); W.box(-24.5, 1, -12, 0.5, 2, 3, 'metal'); W.box(-17.5, 1, -12, 0.5, 2, 3, 'metal');
    W.kioscoTV = W.sign(-21, 2, -13.85, 0, 1.6, 0.9, ['CENTRAL CEE', 'nuevo álbum'], { bg: '#111', fg: '#fff', size: 26 });
    W.lamp(-21, -10.5, { indoor: true, h: 2.75, color: 0xdff2ff, range: 9, power: 1.2 });
    W.pila('pila1', -21, -11.5, 1.05); W.pila('pila2', -24.3, -11, 1.2); W.pila('pila3', -17.7, -13, 1.2);
    W.add({ id: 'tvKiosco', kind: 'look', x: -21, z: -12.5, r: 2, label: 'Mirar la tele del kiosco', text: 'Propaganda de Central Cee. Después una de Coldplay. Después la pantalla dice "hola".' });
    W.hideSpot('kiosco', -21, -12.4, 'Esconderte atrás del mostrador', [-21, 0.6, -12.6]);
    // PARRILLA / bar con la tele del Mundial 2026
    shop(W, 11, -7, 8, 'PARRILLA EL TANO — CERRADO', { bg: '#3a1a0a', fg: '#fc9' });
    W.sign(14, 1.6, -6.8, 0, 1.4, 0.8, ['MUNDIAL 2026', 'ARG 2 - 1 FRA', '"¡GOL DE DEMBÉLÉ!"'], { bg: '#06240f', fg: '#bfb', size: 17 });
    W.add({ id: 'tvBar', kind: 'look', host: true, x: 14, z: -5.5, r: 2, label: 'Mirar la tele del bar', text: 'Están pasando el Mundial 2026. Adentro, en la penumbra, alguien que es igual a Benja mira la tele.' });
    // Casas de los pibes (se mira por la ventana)
    W.house(-20, -30.5, 8, 7, { v: 3, ry: PI, lit: true });
    W.add({ id: 'casaFran', kind: 'look', x: -21.8, z: -35, r: 2.2, label: 'Mirar por la ventana (casa de Fran)', text: 'Un paquete de galletitas de agua abierto y un póster de pádel. En la mesa, un FIFA en oferta. Clásico Fran.' });
    W.house(-20, 10.5, 8, 7, { v: 2, ry: PI, lit: true });
    W.add({ id: 'casaMaxi', kind: 'look', x: -21.8, z: 6, r: 2.2, label: 'Mirar por la ventana (casa de Maxi)', text: 'La silla gamer de Maxi. El monitor prendido con Apex de fondo. En un cajón abierto: un pasaporte español.' });
    W.add({ id: 'casaBenja', kind: 'look', x: 27.8, z: -5.6, r: 2.2, label: 'Mirar por la ventana (casa de Benja)', text: 'Láminas de arquitectura tiradas: "achicar cotas, poner tanque en primeras láminas". En la pared, un póster de Lenglet tachado con fibra.' });
    W.sign(27.8, 1.5, -6.9, 0, 1.0, 0.7, ['LENGLET', '✗'], { bg: '#ccc', fg: '#a00', size: 34, strike: [0] });
    // cartel "¿Discord?" y pasacalles
    W.cyl(3, 1.3, -9, 0.05, 2.6, 'madera', { collide: true });
    W.sign(3, 2.3, -8.95, 0, 0.9, 0.6, '¿Discord?', { bg: '#c8b48a', fg: '#222', size: 30 });
    W.add({ id: 'discord', kind: 'look', x: 3, z: -8, r: 1.6, label: 'Leer cartel', text: 'Un cartón escrito con fibra: "¿Discord?". Nadie sabe quién lo puso.' });
    W.sign(-30, 5.2, 0, 0, 10, 0.9, 'FELICES 15 MICA ♥ TE QUEREMOS', { bg: '#f0e6d0', fg: '#c03', size: 40, bold: true, w: 1024, h: 96, double: true });
    W.sign(25, 5.2, 0, 0, 10, 0.9, 'VOLVÉ BETO, TE PERDONAMOS', { bg: '#e0e0e0', fg: '#036', size: 40, bold: true, w: 1024, h: 96, double: true });
    // zapatilla colgada del cable
    W.cable(-5, 6, -6, 5, 6, 6);
    W.box(0.3, 4.9, 0, 0.12, 0.1, 0.3, 'blanco', { collide: false });
    // PLAZA + canchita + potrero
    W.floor(6, 7, 34, 34, 'pasto', 'pasto', 0.012);
    W.floor(18, 16, 32, 32, 'tierra', 'tierra', 0.014);
    const arco = (x, z, ry) => { W.box(x - 1.5 * Math.cos(ry), 1, z + 1.5 * Math.sin(ry), 0.1, 2, 0.1, 'blanco'); W.box(x + 1.5 * Math.cos(ry), 1, z - 1.5 * Math.sin(ry), 0.1, 2, 0.1, 'blanco'); W.box(x, 2, z, ry ? 0.1 : 3, 0.1, ry ? 3 : 0.1, 'blanco', { collide: false }); };
    arco(25, 16.3, 0); arco(25, 31.7, 0);
    for (let i = 0; i < 10; i++) W.box(23.5 + i * 0.3 + (i % 3) * 0.05, 1 - (i % 4) * 0.15, 32.2, 0.02, 1.8 - (i % 4) * 0.4, 0.02, 'blanco', { collide: false }); // red rota
    W.rejaLine(18, 16, 32, 16, 2.5); W.rejaLine(18, 32, 32, 32, 2.5); W.rejaLine(18, 16, 18, 22, 2.5); W.rejaLine(18, 26, 18, 32, 2.5); W.rejaLine(32, 16, 32, 32, 2.5);
    W.floor(7, 22, 16, 33, 'tierra', 'tierra', 0.014); W.cyl(8, 0.9, 27.5, 0.07, 1.8, 'madera'); W.cyl(8, 0.9, 30, 0.07, 1.8, 'madera'); // potrero con arco de palos
    // juegos oxidados
    W.box(10, 1.25, 10.5, 0.1, 2.5, 0.1, 'oxido'); W.box(14, 1.25, 10.5, 0.1, 2.5, 0.1, 'oxido'); W.box(12, 2.5, 10.5, 4.1, 0.1, 0.1, 'oxido', { collide: false });
    W.hamacas = [W.box(11, 0.6, 10.5, 0.6, 0.06, 0.3, 'oxido', { collide: false, dynamic: true }), W.box(13, 0.6, 10.5, 0.6, 0.06, 0.3, 'oxido', { collide: false, dynamic: true })];
    W.box(9.5, 0.8, 16, 0.6, 0.1, 3.4, 'oxido', { collide: false }); W.box(9.5, 1.3, 14.3, 0.6, 2.6, 0.1, 'oxido'); // tobogán
    W.box(13, 0.4, 18, 3, 0.08, 0.25, 'oxido', { collide: false }); W.cyl(13, 0.2, 18, 0.1, 0.4, 'oxido', { collide: true }); // subibaja
    W.cyl(26, 0.25, 11, 1.6, 0.25, 'oxido', { collide: true, low: true }); // calesita
    W.tree(8, 20); W.tree(16, 12); W.tree(32, 10); W.tree(10, 33);
    W.box(16, 0.25, 20, 2, 0.5, 0.5, 'madera', { low: true }); // banco
    // PARADA de colectivo
    busShelter(W, 20, 6.2);
    W.bus = bus(W);
    // ESTACIÓN Belgrano Sur: reja con candado, andén, vías
    W.floor(56, -40, 62, 40, 'baldosa', 'baldosa', 0.015);
    W.floor(62, -64, 70, 64, 'tierra', 'tierra', -0.6);
    for (let z = -60; z < 60; z += 1.2) W.box(66, -0.55, z, 2.6, 0.08, 0.25, 'madera', { collide: false });
    W.box(65.2, -0.48, 0, 0.08, 0.08, 128, 'metal', { collide: false }); W.box(66.8, -0.48, 0, 0.08, 0.08, 128, 'metal', { collide: false });
    W.colliders.push({ x0: 61.9, x1: 70, z0: -64, z1: 64, low: true }); // borde del andén
    W.box(62, -0.3, 0, 0.1, 0.6, 80, 'cordon', { collide: false });
    for (const z of [-28, -12, 12, 28]) W.rejaLine(56, z - 8 < -36 ? -36 : z - 8, 56, z + 8 > 36 ? 36 : z + 8, 2);
    W.rejaLine(56, -36, 56, -2); W.rejaLine(56, 2, 56, 36);
    W.door('reja', 56, 0, 4, 'z', { mat: 'rejas', locked: 'codigo', lockedMsg: 'Tiene un candado de 4 números.', label: 'Reja de la estación' });
    W.add({ id: 'candado', kind: 'keypad', x: 55.4, z: 0, r: 1.8, label: 'Poner el código del candado', cond: ws => ws.step >= 3 && !ws.flags.codigo });
    W.box(59, 3, 0, 5.5, 0.15, 30, 'chapa', { collide: false });
    for (const z of [-14, 0, 14]) W.box(57, 1.5, z + 1, 0.15, 3, 0.15, 'metal');
    W.sign(57.2, 2.4, -8, PI / 2, 4, 0.7, 'LAFERRERE', { bg: '#1c3d6e', fg: '#c9d4e0', size: 50, bold: true, noise: true, w: 512, h: 96 });
    W.sign(57.2, 2.4, 8, PI / 2, 4, 0.7, 'BELGRANO SUR', { bg: '#1c3d6e', fg: '#9aa', size: 46, bold: true, noise: true, w: 512, h: 96 });
    W.box(58.5, 0.25, -4, 2, 0.5, 0.5, 'madera', { low: true });
    W.train = trainMesh(W, 66);
    // autos para esconderse
    W.car(-10, 3.2, PI / 2, '#3a4a3a'); W.hideSpot('auto1', -10, 1.6, 'Esconderte detrás del auto', [-10, 0.6, 1.4]);
    W.car(30, -3.2, PI / 2, '#4a3a3a'); W.hideSpot('auto2', 30, -1.6, 'Esconderte detrás del auto', [30, 0.6, -1.4]);
    W.car(-40.5, -20, 0, '#2a2a3a'); W.hideSpot('auto3', -38.6, -20, 'Esconderte detrás del auto', [-38.5, 0.6, -20]);
    W.car(1.5, 22, 0, '#555'); W.hideSpot('auto4', -0.3, 22, 'Esconderte detrás del auto', [-0.4, 0.6, 22]);
    // faroles de sodio: varios apagados y algunos que titilan
    let k = 0;
    for (let x = -58; x <= 52; x += 15) { W.lamp(x, (k % 2 ? 6.2 : -6.2), { broken: k % 4 === 2, flicker: k % 3 === 0 }); k++; }
    for (const sx of [-40, 0, 40]) for (let z = -56; z <= 56; z += 16) { if (Math.abs(z) < 8) continue; W.lamp(sx + 4.3, z, { broken: k % 3 === 1, flicker: k % 5 === 0, h: 5 }); k++; }
    for (const sz of [-40, 40]) for (let x = -56; x <= 50; x += 18) { if (Math.abs(x) < 6 || Math.abs(x + 40) < 6 || Math.abs(x - 40) < 6) continue; W.lamp(x, sz - 4.3, { broken: k % 3 === 0, flicker: k % 4 === 1, h: 5 }); k++; }
    W.lamp(59, -10, { h: 3.2, color: 0xdde8ff, indoor: true, range: 10 }); W.lamp(59, 10, { h: 3.2, color: 0xdde8ff, indoor: true, flicker: true, range: 10 });
    W.lamp(20, 20, { h: 6 }); W.lamp(28, 26, { h: 6, broken: true }); W.lamp(12, 28, { h: 5, flicker: true });
    // cables entre postes
    for (let x = -58; x < 50; x += 15) W.cable(x, 5.4, (x / 15) % 2 ? 6.2 : -6.2, x + 15, 5.4, -((x / 15) % 2 ? 6.2 : -6.2));
    // notas
    [[-40, -28], [-21, -13.4], [14, -6], [0, -30], [24, 24], [8, 31], [20, 7.5], [59, 20]].forEach(([x, z], i) => W.note(8 + i, x, z));
    // límites del mapa
    W.colliders.push({ x0: -70, x1: -64, z0: -70, z1: 70 }, { x0: 70, x1: 76, z0: -70, z1: 70 }, { x0: -70, x1: 76, z0: -70, z1: -64 }, { x0: -70, x1: 76, z0: 64, z1: 70 });
    // zonas
    W.zone({ id: 'kiosco', x0: -26, x1: -16, z0: -7, z1: -2 });
    W.zone({ id: 'plaza', x0: 8, x1: 32, z0: 8, z1: 30 });
    W.zone({ id: 'anden', x0: 56.5, x1: 61.8, z0: -20, z1: 20 });
    W.zone({ id: 'tren', x0: 59.5, x1: 62, z0: -12, z1: 12, all: true });
    W.zone({ id: 'parada', x0: 15, x1: 25, z0: 3, z1: 9 });
    return {
      spawns: [[-40, -27, PI], [-38.6, -26, PI], [-41.5, -25.5, PI], [-39.5, -24.5, PI]], respawn: [-40, -25],
      nodes: (() => { const n = []; for (const x of [-40, 0, 40]) for (const z of [-56, -40, -22, 0, 22, 40, 56]) n.push([x, z]); for (const x of [-56, -20, 20, 50]) for (const z of [-40, 0, 40]) n.push([x, z]); n.push([20, 20], [12, 12], [28, 12], [59, 0], [59, -15], [59, 15]); return n; })(),
      fog: [2, 30], ambient: 0.4, dog: true,
    };
  },
  steps: [
    { obj: 'Caminen hasta el kiosco 24 horas de la avenida', pin: [-21, -6] },
    { obj: 'El kiosco tiene la luz prendida y la persiana baja. Levantala', pin: [-21, -7] },
    { obj: 'Benja mandó una ubicación… ¿la mandó Benja? Vayan a la plaza', pin: [20, 20] },
    { obj: 'Cada uno tiene un número en el celu. Abran el candado de la estación', pin: [55.4, 0] },
    { obj: 'Esperen el tren en el andén', pin: [59, 0] },
    { obj: 'Súbanse todos al tren', pin: [61, 0] },
  ],
  onStart(D) {
    D.flag('noflash', false);
    D.after(2, () => D.say('benja', 'te mando la ubicación del kiosco, jijo'));
    D.after(4, () => D.sfx('dog', { x: -10, z: -50 }));
    D.every(9, () => { if (D.brain.state === 'off' || D.quintoMinDist() > 30) D.sfx('dog', { x: (Math.random() - 0.5) * 120, z: (Math.random() - 0.5) * 120 }); });
    D.after(6, () => D.msg({ as: 'grupo', text: 'los veo desde acá', time: '3:33', distorted: true }));
  },
  onStep(D, s) {
    if (s === 2) {
      D.msg({ as: 'benja', fake: true, text: '📍 Ubicación: Plaza. vengan rápido' });
      D.after(2.5, () => D.say('benja', 'yo no mandé nada, forro. ¿Quién tiene mi celu?'));
      D.after(5, () => { D.ev({ k: 'bus' }); D.sfx('bus'); });
      D.after(8, () => D.enemyOn(-40, -2, 'patrol'));
      D.after(9, () => D.msg({ as: 'grupo', text: 'jajaja', time: '3:33', distorted: true }));
    }
    if (s === 3) {
      const code = Array.from({ length: 4 }, () => (Math.random() * 10) | 0); D.flag('code', code.join(''));
      CHAR_ORDER.forEach((c, i) => {
        if (D.players[c].ctrl === 'human') D.msg({ as: 'sys', to: c, text: `🔒 Tu parte del código del candado: número ${i + 1} → ${code[i]}` });
        else D.after(2 + i * 2, () => D.msg({ as: c, text: `mi número del candado es el ${i + 1}°: ${code[i]}` }));
      });
      D.after(4, () => { const h = D.randomHuman(); if (h) D.call(h); });
      D.after(12, () => D.msg({ as: 'tahiel', fake: true, text: 'el codigo es 3333', time: '3:33' }));
    }
    if (s === 4) { D.say('tahiel', 'sean hombres, vamos al andén'); }
  },
  onAct(D, it, by, extra) {
    if (it.id === 'persiana') { if (once(D, 'persiana')) { D.scare(by, { kind: 'persiana', fake: true }); D.door('persiana', true); D.after(1, () => D.setStep(2)); } return true; }
    if (it.id === 'tvBar') { D.ev({ k: 'tvbar' }); D.toast(it.text, by); D.after(1.5, () => D.say('benja', '17 ahora 💀', { force: true, x: 14, z: -10 })); return true; }
    if (it.id === 'candado') {
      if (extra && extra.code === D.ws.flags.code) { D.flag('codigo', true); D.door('reja', true); D.sfx('door', { x: 56, z: 0 }); D.toast('Click. El candado se abrió.'); D.setStep(4); }
      else { D.toast('Código incorrecto.', by); D.sfx('static', { v: 0.3 }); if (extra && extra.code === '3333') D.scare(by, { fake: true, kind: 'codigo' }); }
      return true;
    }
    return false;
  },
  onZone(D, id, by) {
    if (id === 'kiosco' && D.ws.step === 0) D.setStep(1);
    if (id === 'plaza' && D.ws.step === 2) D.setStep(3);
    if (id === 'parada' && once(D, 'parada')) { D.ev({ k: 'bus' }); D.sfx('bus'); }
    if (id === 'anden' && D.ws.step === 4 && once(D, 'trenPasa')) {
      D.after(2, () => { D.ev({ k: 'train', mode: 'pass' }); D.sfx('train'); });
      D.after(5.5, () => D.scare(by, { kind: 'tren' }));
      D.after(14, () => { D.ev({ k: 'train', mode: 'stop' }); D.sfx('train', { dur: 6 }); D.setStep(5); });
    }
    if (id === 'tren' && D.ws.step === 5) D.end();
  },
};

// ======================================================================
// CAPÍTULO 3 — "LA LLAMADA" — un cíber de barrio
// ======================================================================
const C3 = {
  n: 3, title: 'LA LLAMADA', sub: 'Un cíber de barrio',
  build(W) {
    W.floor(-20, -20, 40, 40, 'tierra', 'tierra', -0.02);
    W.floor(-10, 14, 30, 26, 'asfalto', 'asfalto'); W.floor(-10, 14, 30, 16, 'vereda', 'baldosa', 0.01);
    W.floor(0, 0, 20, 14, 'baldosaB', 'baldosa');
    W.wall(0, 0, 20, 0, 'interiorB'); W.wall(0, 14, 20, 14, 'revoqueR', 3, [[10, 1.6]]);
    W.wall(0, 0, 0, 14, 'interiorB', 2.8, []); W.wall(20, 0, 20, 14, 'interiorB', 2.8, [[10, 1.2]]);
    W.wall(14, 0, 14, 6, 'interiorB', 2.8, [[3, 1.1]]); W.wall(14, 6, 20, 6, 'interiorB');
    W.wall(4, 0, 4, 4, 'interior', 2.8, [[2, 1]]); W.wall(0, 4, 4, 4, 'interior');
    W.ceil(0, 0, 20, 14, 2.8);
    W.sign(10, 3.3, 14.12, 0, 4, 0.6, 'CIBER "EL PIBE" — PS4 · PC · IMPRESIONES', { bg: '#101830', fg: '#6cf', size: 26, w: 512, h: 64 });
    W.door('fondo', 20, 10, 1.2, 'z', { locked: 'servidor', lockedMsg: 'La puerta del fondo no abre. Arriba dice "REINICIAR SERVIDOR".', label: 'Puerta del fondo' });
    W.box(-0.12, 1.5, 8, 0.05, 1, 2, 'vidrio', { collide: false }); // ventana
    // filas de PCs
    const pcTex = ['DISCORD', 'APEX', 'FIFA', 'CS', 'ERROR', 'hola'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const x = 2.5 + c * 2.6, z = 6 + r * 2.6;
      W.box(x, 0.4, z, 2, 0.8, 0.8, 'madera', { low: true }); W.box(x, 1.1, z - 0.2, 0.6, 0.45, 0.06, 'negro', { collide: false });
      W.sign(x, 1.1, z - 0.16, 0, 0.55, 0.38, pcTex[(r * 4 + c) % pcTex.length], { bg: '#08101c', fg: '#4ad', size: 22, w: 128, h: 96 });
    }
    W.sign(2.5 + 2.6 * 3, 1.1, 6 + 2.6 * 2 - 0.15, 0, 0.55, 0.38, ['TIENDA', '13.500 pavos'], { bg: '#2a0f3a', fg: '#fe6', size: 18, w: 128, h: 96 });
    W.add({ id: 'pavos', kind: 'look', x: 10.3, z: 11.6, r: 1.5, label: 'Mirar la pantalla', text: 'Tienda de skins de Fortnite. "Total gastado en esta cuenta: 13.500 pavos". La cuenta es de Maxi.' });
    W.sign(2.5, 1.1, 6 - 0.15, 0, 0.55, 0.38, ['Reiniciá para', 'que vaya', 'más rápido'], { bg: '#003', fg: '#fff', size: 14, w: 128, h: 96 });
    W.add({ id: 'reiniciar', kind: 'item', x: 2.5, z: 6.8, r: 1.4, label: 'Reiniciar PC ("para que la actualización vaya más rápido")', cond: ws => ws.step >= 1 });
    // mostrador + servidor
    W.box(17, 0.55, 11.2, 4.5, 1.1, 0.8, 'madera');
    W.sign(17, 1.5, 10.6, 0, 0.8, 0.5, ['SERVIDOR', 'DISCORD'], { bg: '#111', fg: '#7f7', size: 18, w: 128, h: 96 });
    W.add({ id: 'servidor', kind: 'item', x: 17, z: 10, r: 1.6, label: 'Reiniciar el servidor', cond: ws => ws.step >= 3 });
    // caja de fusibles
    W.box(19.85, 1.5, 3, 0.2, 0.7, 0.5, 'metal');
    W.add({ id: 'fusibles', kind: 'item', x: 19.2, z: 3, r: 1.6, label: 'Poner los fusibles', cond: ws => ws.step === 2 });
    const fuse = (id, x, z, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 6), new THREE.MeshBasicMaterial({ color: 0xd0a040 })); m.position.set(x, y, z); W.root.add(m); W.add({ id, kind: 'item', x, z, y, r: 1.3, label: 'Agarrar fusible', mesh: m, cond: ws => ws.step === 1 }); };
    fuse('fus1', 2.6, 0.8, 0.9); fuse('fus2', 17, 11.7, 0.3); fuse('fus3', 18.5, 0.7, 1.6);
    W.box(18.5, 1, 0.5, 2, 2, 0.5, 'metal'); // estante
    W.box(1, 0.4, 1, 0.5, 0.8, 0.6, 'blanco'); // inodoro
    W.hideSpot('mostrador', 17, 12.2, 'Esconderte abajo del mostrador', [17, 0.6, 12.4]);
    W.hideSpot('bano', 2, 2, 'Encerrarte en el baño', [1.5, 1.4, 1.5]);
    W.pila('pila1', 7.7, 11.2, 0.9); W.pila('pila2', 15.5, 1, 0.9);
    W.lamp(5, 7, { indoor: true, h: 2.75, color: 0xbfe0ff, broken: true }); W.lamp(13, 9, { indoor: true, h: 2.75, color: 0xbfe0ff, broken: true });
    W.lamp(17, 3, { indoor: true, h: 2.75, color: 0xbfe0ff, broken: true }); W.lamp(10, 18, { h: 5, flicker: true }); W.lamp(26, 18, { h: 5 });
    W.lamp(2, 2, { indoor: true, h: 2.6, color: 0xffeecc, flicker: true, range: 4, power: 0.5 });
    [[18.5, 13], [12, 4], [6, 12.8], [3, 1.5], [16, 4.5], [25, 20], [-5, 18], [7.5, 3]].forEach(([x, z], i) => W.note(16 + i, x, z));
    W.zone({ id: 'adentro', x0: 1, x1: 19, z0: 1, z1: 13 });
    W.zone({ id: 'ventana', x0: 0, x1: 2.5, z0: 6.5, z1: 9.5 });
    W.zone({ id: 'salida', x0: 20.3, x1: 26, z0: 7, z1: 13, all: true });
    W.box(23, 1.5, 6.5, 6, 3, 0.2, 'ladrillo'); W.box(23, 1.5, 13.5, 6, 3, 0.2, 'ladrillo');
    W.colliders.push({ x0: -12, x1: -10, z0: 14, z1: 26 }, { x0: 30, x1: 32, z0: 14, z1: 26 }, { x0: -12, x1: 32, z0: 26, z1: 28 }, { x0: 26, x1: 28, z0: 6, z1: 14 });
    return {
      spawns: [[8, 20, 0], [10, 21, 0], [12, 20, 0], [10, 19, 0]], respawn: [6, 22],
      nodes: [[10, 12.5], [3, 12.5], [17, 8], [6, 8], [12, 4], [17, 3], [2, 2], [10, 20], [1.5, 8]],
      fog: [1.5, 22], ambient: 0.3, indoor: true,
    };
  },
  steps: [
    { obj: 'Entren al cíber', pin: [10, 13] },
    { obj: 'Se cortó la luz. Encuentren los 3 fusibles', pin: [1, 1] },
    { obj: 'Pongan los fusibles: uno ilumina con la linterna mientras otro arregla', pin: [19.2, 3] },
    { obj: 'Reinicien el servidor de Discord en el mostrador', pin: [17, 10] },
    { obj: 'Salgan por la puerta del fondo', pin: [21, 10] },
  ],
  onStart(D) { D.after(2, () => D.say('maxi', 'amigo odio todo, ¿por qué estamos en un cíber?')); D.after(4, () => D.say('benja', 'acá está el servidor de Discord del grupo, genio')); },
  onStep(D, s) {
    if (s === 1) {
      D.msg({ as: 'sys', text: '🔊 Discord: Tahiel ya está en la llamada' });
      D.after(1.5, () => D.say('tahiel', '¿qué? si recién entro'));
      D.after(3, () => D.ev({ k: 'speakers' }));
      D.after(10, () => D.ev({ k: 'speakers' }));
      D.after(5, () => D.msg({ as: 'tahiel', fake: true, text: 'jajaja estoy en la llamada, vengan', time: '3:33' }));
      D.after(8, () => { D.enemyOn(1.5, 8, 'patrol'); D.enemy.aggro = 0.8; D.enemy.speedMul = 0.9; });
      D.ws.flags.fuses = 0;
    }
    if (s === 3) D.say('fran', 'literal volvió la luz');
    if (s === 4) { D.msg({ as: 'sys', text: '🔊 Discord: ████████ se unió a la llamada' }); D.sfx('static', { v: 0.8 }); D.enemy.aggro = 1.3; D.enemy.speedMul = 1; D.enemy.state = 'chase'; D.enemy.target = D.randomHuman() || 'tahiel'; }
  },
  onAct(D, it, by) {
    if (it.id.startsWith('fus') && it.id !== 'fusibles') {
      D.take(it.id); D.ws.flags.fuses = (D.ws.flags.fuses || 0) + 1; D.toast(`Fusible ${D.ws.flags.fuses}/3`); D.flag('fuses', D.ws.flags.fuses);
      if (D.ws.flags.fuses === 2 && once(D, 'fotoScare')) D.after(2, () => { const h = D.randomHuman(); if (h) D.msg({ as: 'fran', fake: true, to: h, photo: true, autoGrow: true, text: 'foto' }); });
      if (D.ws.flags.fuses >= 3) D.setStep(2);
      return true;
    }
    if (it.id === 'fusibles') {
      if (!D.litBy(it.x, it.z, by)) {
        D.toast('Está muy oscuro: tiene que venir OTRO a la caja y alguno de los dos iluminar con la linterna.', by);
        const ai = D.nearestAI(it.x, it.z); if (ai) { D.need({ x: it.x - 2, z: it.z + 0.5, ai }); D.say(ai, 'esperá que te ilumino'); }
        return true;
      }
      D.need(null); D.flag('luz', true); D.ev({ k: 'lights', on: true }); D.sfx('door', { x: 19, z: 3 }); D.toast('¡Volvió la luz!'); D.setStep(3); return true;
    }
    if (it.id === 'reiniciar') {
      D.toast('Reiniciando… "la actualización va a ir más rápido". Se borró el progreso de los fusibles.');
      D.say('benja', 'jijo, yo te dije que reinicies', { force: true });
      if (D.ws.step <= 3) { ['fus1', 'fus2', 'fus3'].forEach(f => delete D.ws.taken[f]); D.ws.flags.fuses = 0; D.flag('luz', false); D.ev({ k: 'lights', on: false }); D.setStep(1); }
      return true;
    }
    if (it.id === 'servidor') { D.flag('servidor', true); D.door('fondo', true); D.setStep(4); return true; }
    return false;
  },
  onZone(D, id, by) {
    if (id === 'adentro' && D.ws.step === 0) D.setStep(1);
    if (id === 'ventana' && D.ws.step >= 1 && once(D, 'ventana')) D.scare(by, { kind: 'ventana' });
    if (id === 'salida' && D.ws.step >= 4) D.end();
  },
  onLights(W, on) { W.lamps.forEach(l => { if (l.indoor && l.x > 3) { l.broken = !on; l.on = on; } }); },
};

// ======================================================================
// CAPÍTULO 4 — "EL COLEGIO" — donde se conocieron
// ======================================================================
const C4 = {
  n: 4, title: 'EL COLEGIO', sub: 'Donde se conocieron',
  build(W) {
    W.floor(-40, -30, 60, 30, 'tierra', 'tierra', -0.02);
    W.floor(-32, -2, 30, 2, 'baldosa', 'baldosa');
    // pasillo
    W.wall(-32, -2, 30, -2, 'interiorB', 3, [[-20, 1.4], [-4, 1.4], [12, 1.4]]);
    W.wall(-32, 2, 30, 2, 'interiorB', 3, [[-19, 1.6], [11, 2]]);
    W.wall(-32, -2, -32, 2, 'interiorB', 3); W.ceil(-32, -2, 30, 2, 3);
    // aulas
    const aula = (x0, x1, n) => { W.floor(x0, -12, x1, -2, 'madera', 'baldosa'); W.wall(x0, -12, x1, -12, 'interior', 3); W.wall(x0, -12, x0, -2, 'interior', 3); W.wall(x1, -12, x1, -2, 'interior', 3); W.ceil(x0, -12, x1, -2, 3); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) W.box(x0 + 2.5 + c * 3, 0.38, -9 + r * 2.2, 1.2, 0.76, 0.6, 'madera', { low: true }); W.sign((x0 + x1) / 2, 1.6, -11.88, 0, 4, 1.3, n, { bg: '#1c3324', fg: '#e8e8d8', size: 26, w: 512, h: 160 }); };
    aula(-26, -14, ['AULA 1 — 5° "B"', 'Tahiel + Maxi + Benja + Fran']); aula(-10, 2, ['todo lo que se multiplica', 'por 0 da 0', '→ casi todo, Fran']); aula(6, 18, ['AULA 3', 'no correr en los pasillos']);
    W.door('pAula1', -20, -2, 1.4, 'x', { label: 'Puerta del aula 1' });
    W.door('pAula3', 12, -2, 1.4, 'x', { label: 'Puerta del aula 3' });
    // capilla
    W.floor(-26, 2, -12, 14, 'baldosa', 'baldosa'); W.wall(-26, 14, -12, 14, 'revoque', 4); W.wall(-26, 2, -26, 14, 'revoque', 4); W.wall(-12, 2, -12, 14, 'revoque', 4); W.ceil(-26, 2, -12, 14, 4);
    for (let r = 0; r < 4; r++) { W.box(-22, 0.3, 5 + r * 2, 4, 0.6, 0.5, 'madera', { low: true }); W.box(-16, 0.3, 5 + r * 2, 4, 0.6, 0.5, 'madera', { low: true }); }
    W.box(-19, 0.5, 12.8, 3, 1, 1, 'blanco'); W.box(-19, 2.5, 13.85, 0.15, 2, 0.1, 'madera', { collide: false }); W.box(-19, 2.9, 13.85, 1, 0.15, 0.1, 'madera', { collide: false });
    W.lamp(-21, 12.5, { indoor: true, h: 1.2, color: 0xff7722, flicker: true, range: 5, power: 0.6 }); W.lamp(-17, 12.5, { indoor: true, h: 1.2, color: 0xff7722, range: 5, power: 0.6 });
    // gimnasio
    W.floor(0, 2, 22, 20, 'madera', 'baldosa'); W.wall(0, 20, 22, 20, 'ladrillo', 5); W.wall(0, 2, 0, 20, 'ladrillo', 5); W.wall(22, 2, 22, 20, 'ladrillo', 5); W.ceil(0, 2, 22, 20, 5);
    W.box(11, 3.2, 19.7, 1.8, 1.2, 0.1, 'blanco', { collide: false }); W.box(11, 1.6, 19.85, 0.12, 3.2, 0.12, 'metal', { collide: false });
    W.box(3, 0.5, 15, 2, 1, 4, 'colchon'); W.box(19, 0.6, 6, 1.5, 1.2, 1.5, 'madera');
    // patio con mástil (salida este del pasillo)
    W.floor(30, -15, 52, 15, 'vereda', 'baldosa'); W.cyl(42, 4, 0, 0.08, 8, 'metal', { collide: true });
    W.rejaLine(30, -15, 52, -15, 2.4); W.rejaLine(30, 15, 52, 15, 2.4); W.rejaLine(52, -15, 52, 15, 2.4);
    W.wall(30, -15, 30, -2, 'ladrillo', 4); W.wall(30, 2, 30, 15, 'ladrillo', 4);
    const soga = (id, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3, 4), new THREE.MeshLambertMaterial({ color: 0xbbb })); m.position.set(42, 1.5, z); W.root.add(m); W.add({ id, kind: 'lever', x: 42, z, y: 1.2, r: 1.6, label: 'Tirar de la soga', lever: m, cond: ws => ws.step >= 1 }); };
    soga('sogaA', -1.2); soga('sogaB', 1.2);
    W.flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshLambertMaterial({ map: textTex(['up ir al', 'poco 🆙'], { bg: '#7ab8e8', fg: '#fff', size: 28, w: 128, h: 96 }), side: THREE.DoubleSide }));
    W.flag.position.set(42.7, 1.2, 0); W.root.add(W.flag);
    // objetos personales
    const obj = (id, x, z, y, color, label) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.3), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); W.root.add(m); W.anim.push(t => m.rotation.y = t); W.add({ id, kind: 'item', x, z, y, r: 1.5, label, mesh: m }); };
    obj('gorra', -20, -10, 0.9, 0x111111, 'Agarrar la gorra negra de Tahiel');
    obj('joystick', 19, 6, 1.3, 0x3344aa, 'Agarrar el joystick de Maxi');
    obj('reloj', -19, 12.8, 1.1, 0xc0c0c0, 'Agarrar el reloj de Benja');
    obj('lentes', -4, -11.3, 1.0, 0x050505, 'Agarrar los lentes de Fran');
    W.add({ id: 'luzAula', kind: 'item', x: -25.3, z: -3, r: 1.4, label: 'Prender la luz del aula' });
    W.add({ id: 'pizarra', kind: 'look', x: -4, z: -10.5, r: 2, label: 'Leer la pizarra', text: '"todo lo que se multiplica por 0 da 0" — tachado. Abajo, con otra letra: "casi todo, Fran". Y más abajo, con una letra que no es de nadie: "somos 5".' });
    W.hideSpot('banco', -16, 9, 'Esconderte entre los bancos', [-16, 0.4, 9]);
    W.hideSpot('colchon', 3, 12.6, 'Esconderte detrás de las colchonetas', [3, 0.5, 12.4]);
    W.hideSpot('aula3', 16, -11, 'Esconderte abajo del escritorio', [16, 0.5, -11]);
    W.pila('pila1', -8, -3, 1); W.pila('pila2', 20, 18, 0.5); W.pila('pila3', -24, 13, 0.5);
    for (let x = -28; x < 30; x += 8) W.lamp(x, 0, { indoor: true, h: 2.95, color: 0xddeeff, broken: (x / 8 | 0) % 2 === 0, flicker: true, range: 7 });
    W.lamp(-20, -7, { indoor: true, h: 2.95, color: 0xddeeff, broken: true }); W.lamp(-4, -7, { indoor: true, h: 2.95, color: 0xddeeff, flicker: true, range: 7 });
    W.lamp(11, 11, { indoor: true, h: 4.9, color: 0xddeeff, flicker: true, range: 10 }); W.lamp(36, -10, { h: 6 }); W.lamp(48, 10, { h: 6, flicker: true });
    [[-30, 0], [-12, -6], [4, -11], [-24, 4], [10, 16], [21, 3], [50, -13], [26, 0]].forEach(([x, z], i) => W.note(24 + i, x, z));
    W.zone({ id: 'puertaSola', x0: 9, x1: 15, z0: -2, z1: 2 });
    W.zone({ id: 'mastil', x0: 36, x1: 48, z0: -6, z1: 6, all: true });
    W.colliders.push({ x0: -40, x1: -32, z0: -30, z1: 30 }, { x0: 52, x1: 60, z0: -30, z1: 30 });
    return {
      spawns: [[-30, 0, -PI / 2], [-29, 1, -PI / 2], [-29, -1, -PI / 2], [-28, 0, -PI / 2]], respawn: [-30, 0],
      nodes: [[-28, 0], [-20, 0], [-12, 0], [-4, 0], [4, 0], [12, 0], [20, 0], [28, 0], [-20, -7], [-4, -7], [12, -7], [-19, 4], [-19, 9], [11, 4], [11, 12], [5, 16], [18, 16], [36, 0], [42, -8], [42, 8]],
      fog: [1.5, 20], ambient: 0.28, indoor: true,
    };
  },
  steps: [
    { obj: 'Junten los 4 objetos: gorra de Tahiel, joystick de Maxi, reloj de Benja, lentes de Fran', pin: null },
    { obj: 'Lleven todo al mástil del patio y tiren de las dos sogas a la vez', pin: [42, 0] },
  ],
  onStart(D) {
    D.after(1, () => D.msg({ as: 'sys', text: 'Para probar quién es quién, junten lo que es de cada uno.' }));
    D.after(3, () => D.say('fran', 'bro, acá nos conocimos'));
    D.after(6, () => D.enemyOn(12, -7, 'patrol')); D.enemy.aggro = 1.25; D.enemy.speedMul = 1.05;
    D.after(15, () => D.msg({ as: 'maxi', fake: true, text: 'estoy en el gimnasio vengan', time: '3:33' }));
  },
  pinFor(ws) { const order = [['gorra', -20, -10], ['lentes', -4, -11.3], ['joystick', 19, 6], ['reloj', -19, 12.8]]; const f = order.find(o => !ws.taken[o[0]]); return f ? [f[1], f[2]] : [42, 0]; },
  onAct(D, it, by) {
    if (['gorra', 'joystick', 'reloj', 'lentes'].includes(it.id)) {
      D.take(it.id); const n = ['gorra', 'joystick', 'reloj', 'lentes'].filter(k => D.ws.taken[k]).length;
      D.toast(`${it.label.replace('Agarrar ', '')} (${n}/4)`);
      if (n >= 4) D.setStep(1);
      return true;
    }
    if (it.id === 'luzAula') { if (once(D, 'luzAula')) { D.ev({ k: 'lamp', x: -20, z: -7, on: true }); D.scare(by, { kind: 'aula' }); } else D.toast('La luz titila y se apaga otra vez.', by); return true; }
    if (it.kind === 'lever') return D.lever(it, by, ['sogaA', 'sogaB'], () => { D.ev({ k: 'flagUp' }); D.toast('La bandera del grupo sube sola. Algo se rompe en el aire.'); D.after(3, () => D.end()); });
    return false;
  },
  onZone(D, id, by) { if (id === 'puertaSola' && once(D, 'puertaSola')) { D.door('pAula3', true); D.sfx('door', { x: 12, z: -2 }); D.scare(by, { kind: 'puerta', fake: true }); } },
};

// ======================================================================
// CAPÍTULO 5 — "EL QUINTO INTEGRANTE" — la canchita bajo la lluvia
// ======================================================================
const C5 = {
  n: 5, title: 'EL QUINTO INTEGRANTE', sub: 'La canchita, bajo la lluvia',
  build(W) {
    W.floor(-40, -40, 40, 40, 'tierra', 'tierra', -0.02);
    W.floor(-15, -25, 15, 25, 'pasto', 'pasto');
    W.box(0, 0.02, 0, 0.12, 0.02, 50, 'blanco', { collide: false }); W.box(0, 0.02, 0, 30, 0.02, 0.12, 'blanco', { collide: false });
    for (const z of [-25, 25]) { W.box(-1.8, 1.1, z, 0.12, 2.2, 0.12, 'blanco'); W.box(1.8, 1.1, z, 0.12, 2.2, 0.12, 'blanco'); W.box(0, 2.2, z, 3.7, 0.12, 0.12, 'blanco', { collide: false }); }
    W.rejaLine(-15, -27, 15, -27, 4); W.rejaLine(-15, 27, 15, 27, 4); W.rejaLine(-17, -27, -17, 27, 4); W.rejaLine(17, -27, 17, 27, 4);
    W.lamp(-16, -26, { h: 8, color: 0xdde8ff, range: 22 }); W.lamp(16, 26, { h: 8, color: 0xdde8ff, range: 22, flicker: true }); W.lamp(16, -26, { h: 8, broken: true }); W.lamp(-16, 26, { h: 8, flicker: true, color: 0xdde8ff, range: 20 });
    W.lamp(0, 0, { indoor: true, h: 7, color: 0xffeedd, range: 14, power: 0.6 });
    W.sign(0, 3, -26.8, 0, 5, 0.8, 'CANCHITA "LOS PIBES" — F5', { bg: '#0a2a10', fg: '#cfc', size: 34, w: 512, h: 64 });
    [[-12, -20], [12, -20], [-12, 20], [12, 20], [0, -24], [0, 24], [-14, 0], [14, 0]].forEach(([x, z], i) => W.note(32 + i, x, z));
    W.pila('pila1', -10, 0, 0.3); W.pila('pila2', 10, 0, 0.3);
    return { spawns: [[0, 18, 0], [1.5, 19, 0], [-1.5, 19, 0], [0, 20, 0]], respawn: [0, 22], nodes: [[0, 0], [-10, -15], [10, -15], [-10, 15], [10, 15], [0, -22]], fog: [1.5, 24], ambient: 0.35, rain: true };
  },
  steps: [
    { obj: 'Algo los está copiando. Esperen en el centro de la cancha', pin: [0, 0] },
    { obj: 'Hay dos iguales. Acercate a la COPIA falsa y señalala (E). Pista: mirá cómo escribe en el chat', pin: [0, 0] },
    { obj: 'Escriban el nombre del Quinto en el celu', pin: null },
  ],
  onStart(D) {
    D.flag('mistakes', 0); D.flag('round', -1);
    D.after(2, () => D.msg({ as: 'grupo', text: 'somos cinco', time: '3:33', distorted: true }));
    D.after(4, () => D.sfx('thunder'));
    D.after(6, () => { D.setStep(1); C5.nextRound(D); });
  },
  nextRound(D) {
    const r = D.ws.flags.round + 1; D.flag('round', r);
    if (r >= 4) { D.ev({ k: 'copies', list: [] }); D.setStep(2); D.after(1, () => D.ev({ k: 'askName' })); return; }
    const c = CHAR_ORDER[r]; const fakeLeft = Math.random() < 0.5; const tell = COPY_TELLS[c];
    D.flag('fakeSide', fakeLeft ? 'L' : 'R');
    D.ev({ k: 'copies', list: [{ id: 'copyL', char: c, x: -3.5, z: 0 }, { id: 'copyR', char: c, x: 3.5, z: 0 }] });
    D.toast(`Aparecieron dos ${CHARACTERS[c].name}. Uno es la copia.`);
    const lines = [{ side: 'L', fake: fakeLeft }, { side: 'R', fake: !fakeLeft }];
    lines.forEach((l, i) => D.after(1.5 + i * 2.5, () => {
      const audio = c === 'benja' && !l.fake ? '0:47' : null;
      D.msg({ as: c, text: (l.side === 'L' ? '(el de la IZQUIERDA) ' : '(el de la DERECHA) ') + (l.fake ? tell.fake : tell.real), audio: audio ? `${l.side === 'L' ? 'IZQUIERDA' : 'DERECHA'} · 0:47` : null, whisper: false, edits: c === 'fran' && !l.fake ? [(l.side === 'L' ? '(el de la IZQUIERDA) ' : '(el de la DERECHA) ') + 'literal no estoy enojado'] : null, real: true });
      D.ev({ k: 'copySay', id: 'copy' + l.side, text: l.fake ? tell.fake : (c === 'benja' ? '🎤 audio' : tell.real) });
    }));
  },
  onAct(D, it, by) {
    if (it.kind === 'copy') {
      const fakeId = 'copy' + D.ws.flags.fakeSide;
      if (it.id === fakeId) { D.toast('¡Era la copia! Se deshace en estática.'); D.sfx('static', { v: 0.7 }); }
      else { D.flag('mistakes', D.ws.flags.mistakes + 1); D.toast('Era el de verdad… La copia se ríe.'); D.scare(by, { fake: true, kind: 'copia' }); }
      D.ev({ k: 'copies', list: [] }); D.after(2.5, () => C5.nextRound(D));
      return true;
    }
    return false;
  },
  onName(D, name, by) {
    if (D.ws.flags.ending) return; D.flag('ending', true);
    const n = name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const good = QUINTO_NAMES.includes(n) && D.ws.flags.mistakes <= 1;
    D.scare('all', { kind: 'final' });
    D.after(2.5, () => D.ev({ k: 'ending', good, secret: D.allNotes(), photo: CHAR_ORDER[(Math.random() * 4) | 0], name }));
  },
};

export const CHAPTERS = [C1, C2, C3, C4, C5];
