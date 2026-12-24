// reserva.js — Capítulo 6 "LA RESERVA": Reserva Natural de Laferrere, Ruta 3 km 25.
// El aeródromo abandonado y su antena son una leyenda inventada para el juego.
import * as THREE from 'three';
import { textTex, rng } from '../util.js';
import { PI, once } from './helpers.js';
import { COPY_TELLS, CHAR_ORDER, CHARACTERS, QUINTO_NAMES } from '../data.js';

export const ANTENNA = [0, -72];
const COPY_Z = -62;

const C6 = {
  n: 6, title: 'LA RESERVA', sub: 'Ruta 3, km 25 — Reserva Natural de Laferrere',
  build(W) {
    const R = rng(606);
    W.floor(-90, -100, 90, 100, 'pasto', 'pasto', -0.02);
    // Ruta 3 (al sur) con banquina y cartel de km
    W.floor(-90, 80, 90, 92, 'asfalto', 'asfalto', 0.006); W.floor(-90, 77, 90, 80, 'tierra', 'tierra', 0.008);
    for (let x = -88; x < 90; x += 7) W.box(x, 0.012, 86, 3, 0.01, 0.15, 'blanco', { collide: false });
    W.cyl(12, 1, 78.5, 0.05, 2, 'metal'); W.sign(12, 2.1, 78.5, 0, 1, 0.7, ['RUTA 3', 'KM 25'], { bg: '#1a6a2a', fg: '#fff', size: 30, bold: true, double: true });
    W.sign(-8, 1.8, 77.6, 0, 3.2, 1, ['RESERVA NATURAL', 'LAFERRERE'], { bg: '#2d4a22', fg: '#eee', size: 34, bold: true, double: true });
    W.cyl(-9.4, 0.9, 77.6, 0.06, 1.8, 'madera'); W.cyl(-6.6, 0.9, 77.6, 0.06, 1.8, 'madera');
    // alambrado y tranquera
    for (let x = -88; x < 88; x += 4) { if (Math.abs(x) < 3) continue; W.cyl(x, 0.7, 74, 0.06, 1.4, 'madera'); }
    W.box(-45.5, 1.1, 74, 85, 0.02, 0.02, 'metal', { collide: false }); W.box(45.5, 1.1, 74, 85, 0.02, 0.02, 'metal', { collide: false });
    W.colliders.push({ x0: -90, x1: -2, z0: 73.9, z1: 74.1, low: true }, { x0: 2, x1: 90, z0: 73.9, z1: 74.1, low: true });
    W.door('tranquera', 0, 74, 4, 'x', { mat: 'madera', label: 'Abrir la tranquera' });
    // senderos de tierra
    W.floor(-1.5, -60, 1.5, 74, 'tierra', 'tierra', 0.004);
    W.floor(-40, 30, 40, 33, 'tierra', 'tierra', 0.004);
    // lagunas con niebla baja
    for (const [x, z, w, d] of [[-38, 10, 30, 22], [36, -6, 26, 30], [-30, -40, 18, 14]]) { W.floor(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 'agua', 'agua', 0.01); W.colliders.push({ x0: x - w / 2 + 1, x1: x + w / 2 - 1, z0: z - d / 2 + 1, z1: z + d / 2 - 1, low: true }); }
    // árboles retorcidos
    for (let i = 0; i < 46; i++) {
      const x = (R() - 0.5) * 170, z = (R() - 0.5) * 160; if (Math.abs(x) < 6 || (Math.abs(x) < 26 && z < -20 && z > -90)) continue;
      W.cyl(x, 1.4, z, 0.2, 2.8, 'madera', { collide: true, r2: 0.1 });
      W.box(x + 0.6, 2.6, z, 1.4, 0.12, 0.12, 'madera', { collide: false, ry: R() * 3 }); W.box(x - 0.4, 2.2, z + 0.3, 1, 0.1, 0.1, 'madera', { collide: false, ry: R() * 3 });
      if (i % 3 === 0) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), W.M.verde); c.position.set(x, 3.2, z); c.scale.set(1.4, 0.7, 1); W.addStatic(c); }
    }
    // basural
    for (let i = 0; i < 30; i++) { const x = -50 + R() * 16, z = 44 + R() * 14; W.box(x, 0.2, z, 0.5 + R(), 0.3 + R() * 0.4, 0.5 + R(), ['negro', 'chapa', 'colchon', 'rojo', 'blanco'][i % 5], { collide: false, ry: R() * 3 }); }
    W.colliders.push({ x0: -50, x1: -34, z0: 44, z1: 58, low: true });
    W.car(-30, 50, 0.4, '#3a2a22');
    // AERÓDROMO abandonado: pista, manga de viento, hangar caído, avioneta y torrecita
    W.floor(-8, -66, 8, 24, 'asfalto', 'asfalto', 0.005);
    for (let z = -60; z < 22; z += 8) W.box(0, 0.012, z, 0.3, 0.01, 4, 'blanco', { collide: false });
    W.cyl(16, 3, -48, 0.07, 6, 'metal', { collide: true });
    W.box(16.8, 5.7, -48, 1.6, 0.5, 0.5, 'rojo', { collide: false, ry: 0.4 }); // manga rota caída
    // hangar caído
    W.box(-24, 1.2, -46, 14, 2.4, 0.3, 'chapa'); W.box(-31, 1.2, -52, 0.3, 2.4, 12, 'chapa'); W.box(-24, 2.1, -53, 14, 0.25, 13, 'chapa', { collide: false, ry: 0.1 });
    W.box(-17, 0.8, -54, 0.3, 1.6, 9, 'chapaRoja', { collide: false });
    W.colliders.push({ x0: -31, x1: -17, z0: -58, z1: -46 });
    // avioneta
    const av = new THREE.Group(); av.position.set(4, 0, -30); av.rotation.y = 0.5;
    const add = (x, y, z, w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), W.M[m]); b.position.set(x, y, z); av.add(b); };
    add(0, 0.9, 0, 1.1, 1.1, 5.5, 'blanco'); add(0, 1.3, 0.4, 8.5, 0.12, 1.3, 'blanco'); add(0, 1.4, -2.5, 0.12, 1.2, 0.8, 'rojo'); add(0, 1.0, -2.5, 2.6, 0.1, 0.7, 'blanco'); add(0, 0.9, 2.8, 0.15, 1.4, 0.12, 'negro');
    W.root.add(av); av.updateMatrixWorld(true); av.children.forEach(c => W.statics.push(c)); W.root.remove(av);
    W.colliders.push({ x0: 1.5, x1: 6.5, z0: -33, z1: -27, low: true });
    // torre de control chiquita (bitácora)
    W.floor(16, -26, 22, -20, 'madera', 'baldosa', 0.02); W.room(16, -26, 22, -20, 'revoque', { w: [[-23, 1.2]] }, 3);
    W.box(21.4, 0.45, -23, 0.8, 0.9, 3, 'madera');
    W.add({ id: 'bitacora', kind: 'look', x: 20.6, z: -23, r: 1.6, label: 'Leer la bitácora', text: 'Bitácora de la radio (letra a mano, tinta corrida): "03:33 — transmite sola." "03:33 — transmite sola." "03:33 — transmite sola." Todas las páginas dicen lo mismo.' });
    // LA ANTENA: torre reticulada oxidada con luz roja
    const [ax, az] = ANTENNA;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) W.cyl(ax + dx * 1.2, 14, az + dz * 1.2, 0.08, 28, 'oxido', { r2: 0.05 });
    for (let y = 2; y < 28; y += 3) { W.box(ax, y, az - 1.2 + y * 0.012, 2.4 - y * 0.05, 0.06, 0.06, 'oxido', { collide: false }); W.box(ax - 1.2 + y * 0.012, y, az, 0.06, 0.06, 2.4 - y * 0.05, 'oxido', { collide: false }); }
    W.colliders.push({ x0: ax - 1.4, x1: ax + 1.4, z0: az - 1.4, z1: az + 1.4 });
    W.box(ax, 0.5, az + 2.2, 1.6, 1, 0.8, 'metal'); // gabinete de la radio
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff1a1a, fog: false }));
    red.position.set(ax, 28.4, az); W.root.add(red); W.antennaLight = red;
    W.anim.push(t => { red.material.color.setHex(Math.sin(t * 3.3) > 0.2 ? 0xff1a1a : 0x220000); });
    W.lamp(ax, az + 3.5, { h: 3, color: 0xff2a2a, range: 9, power: 0.6, flicker: true });
    W.lamp(0, 76, { h: 5, flicker: true }); W.lamp(19, -23, { indoor: true, h: 2.9, color: 0xffd9a0, range: 5, power: 0.5, flicker: true });
    W.pila('pila1', 21, -21, 0.95); W.pila('pila2', -20, -45, 0.4); W.pila('pila3', 1.5, 30, 0.3);
    [[-44, 50], [30, 20], [-24, -44], [7.5, -28], [19, -25]].forEach(([x, z], i) => W.note(35 + i, x, z));
    W.powerbank('pbTorre', 21.4, -24.2, 0.95, 40, 'Agarrar power bank de la torre');
    W.enchufe('enchAntena', 0, -69.4, 0.7, 'el gabinete de la radio', 3);
    W.hideSpot('avioneta', 4, -26.3, 'Esconderte abajo del ala', [4, 0.4, -28.2]);
    W.hideSpot('hangar', -22, -44.8, 'Esconderte bajo la chapa del hangar', [-22, 0.5, -47]);
    W.colliders.push({ x0: -94, x1: -90, z0: -100, z1: 100 }, { x0: 90, x1: 94, z0: -100, z1: 100 }, { x0: -94, x1: 94, z0: -104, z1: -100 }, { x0: -94, x1: 94, z0: 92, z1: 96 });
    W.zone({ id: 'adentro', x0: -88, x1: 88, z0: -98, z1: 70 });
    W.zone({ id: 'antena', x0: ax - 10, x1: ax + 10, z0: az - 6, z1: az + 14, all: true });
    return {
      spawns: [[0, 84, PI], [1.5, 84.5, PI], [-1.5, 84.5, PI], [0, 85.5, PI]], respawn: [3, 79],
      nodes: [[0, 76], [0, 60], [0, 40], [0, 20], [0, 0], [0, -20], [0, -45], [0, -60], [-20, 31], [20, 31], [10, -48], [19, -23], [-12, -40], [-40, 40], [30, 40]],
      fog: [1.2, 26], ambient: 0.3,
    };
  },
  steps: [
    { obj: 'Entren a la reserva y sigan el sendero hasta la antena', pin: [0, -60] },
    { obj: 'Algo los está copiando. Quédense juntos al pie de la antena', pin: [0, COPY_Z] },
    { obj: 'Hay dos iguales. Acercate a la COPIA falsa y señalala (E). Pista: mirá cómo escribe en el chat', pin: [0, COPY_Z] },
    { obj: 'Escriban el nombre del Quinto en el celu', pin: null },
  ],
  onStart(D) {
    D.flag('mistakes', 0); D.flag('round', -1);
    D.after(2, () => D.say('benja', 'Ruta 3 km 25. La antena es esa luz roja, genio'));
    D.after(5, () => D.msg({ as: 'grupo', text: 'los estoy esperando', time: '3:33', distorted: true }));
  },
  onStep(D, s) {
    if (s === 1) { D.msg({ as: 'grupo', text: 'somos cinco', time: '3:33', distorted: true }); D.after(4, () => { D.setStep(2); C6.nextRound(D); }); }
  },
  nextRound(D) {
    const r = D.ws.flags.round + 1; D.flag('round', r);
    if (r >= 4) { D.ev({ k: 'copies', list: [] }); D.setStep(3); D.after(1, () => D.ev({ k: 'askName' })); return; }
    const c = CHAR_ORDER[r]; const fakeLeft = Math.random() < 0.5; const tell = COPY_TELLS[c];
    D.flag('fakeSide', fakeLeft ? 'L' : 'R');
    D.ev({ k: 'copies', list: [{ id: 'copyL', char: c, x: -3.5, z: COPY_Z }, { id: 'copyR', char: c, x: 3.5, z: COPY_Z }] });
    D.toast(`Aparecieron dos ${CHARACTERS[c].name}. Uno es la copia.`);
    [{ side: 'L', fake: fakeLeft }, { side: 'R', fake: !fakeLeft }].forEach((l, i) => D.after(1.5 + i * 2.5, () => {
      const pre = l.side === 'L' ? '(el de la IZQUIERDA) ' : '(el de la DERECHA) ';
      const audio = c === 'benja' && !l.fake ? `${l.side === 'L' ? 'IZQUIERDA' : 'DERECHA'} · 0:47` : null;
      D.msg({ as: c, text: pre + (l.fake ? tell.fake : tell.real), audio, whisper: false, edits: c === 'fran' && !l.fake ? [pre + 'literal no estoy enojado'] : null, real: true });
      D.ev({ k: 'copySay', id: 'copy' + l.side, text: l.fake ? tell.fake : (c === 'benja' ? '🎤 audio' : tell.real) });
    }));
  },
  onAct(D, it, by) {
    if (it.kind === 'copy') {
      const fakeId = 'copy' + D.ws.flags.fakeSide;
      if (it.id === fakeId) { D.toast('¡Era la copia! Se deshace en estática.'); D.sfx('static', { v: 0.7 }); }
      else { D.flag('mistakes', D.ws.flags.mistakes + 1); D.toast('Era el de verdad… La copia se ríe.'); D.scare(by, { fake: true, kind: 'copia' }); }
      D.ev({ k: 'copies', list: [] }); D.after(2.5, () => C6.nextRound(D));
      return true;
    }
    return false;
  },
  onZone(D, id) {
    if (id === 'adentro' && D.ws.step === 0 && once(D, 'entro')) D.after(3, () => D.say('maxi', 'AMIGO NO SE VE NADA CON ESTE PASTO'));
    if (id === 'antena' && D.ws.step === 0) D.setStep(1);
  },
  onName(D, name) {
    if (D.ws.flags.ending) return; D.flag('ending', true);
    const n = name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const good = QUINTO_NAMES.includes(n) && D.ws.flags.mistakes <= 1 && D.recCount() === 4;
    D.scare('all', { kind: 'final' });
    D.after(2.5, () => D.ev({ k: 'ending', good, secret: D.allNotes(), photo: CHAR_ORDER[(Math.random() * 4) | 0], name }));
  },
};
export default C6;
