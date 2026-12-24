// estadio.js — Capítulo 4 "EL ESTADIO": la cancha de Deportivo Laferrere de noche
// (Osvaldo Magnasco y Rodney). El lugar es real; todo lo que pasa adentro es ficción.
import * as THREE from 'three';
import { textTex } from '../util.js';
import { PI, once, street, houseRow, recuerdo } from './helpers.js';

// tribuna escalonada: from (x0,z0) a (x1,z1); dir = hacia dónde sube (+1/-1 en z o x)
export function tribuna(W, x0, x1, z0, z1, axis, steps = 7, mat = 'cordon') {
  const along = axis === 'z';
  for (let i = 0; i < steps; i++) {
    const h = 0.5 + i * 0.55;
    if (along) { const d = (z1 - z0) / steps; const zc = z0 + d * (i + 0.5); W.box((x0 + x1) / 2, h / 2, zc, Math.abs(x1 - x0), h, Math.abs(d), mat, { collide: false }); }
    else { const d = (x1 - x0) / steps; const xc = x0 + d * (i + 0.5); W.box(xc, h / 2, (z0 + z1) / 2, Math.abs(d), h, Math.abs(z1 - z0), mat, { collide: false }); }
  }
  W.colliders.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
}

const C4 = {
  n: 4, title: 'EL ESTADIO', sub: 'Deportivo Laferrere — Osvaldo Magnasco y Rodney, de noche',
  build(W) {
    W.floor(-70, -60, 70, 80, 'tierra', 'tierra', -0.02);
    // calles de afuera
    street(W, -70, 40, 70, 50, 'asfalto'); W.floor(-70, 37, 70, 40, 'vereda', 'baldosa', 0.01);
    houseRow(W, 'n', 50, -66, 66, [], 41);
    W.sign(-6, 2.6, 39.2, 0, 2.4, 0.5, 'OSVALDO MAGNASCO', { bg: '#1a4a8a', fg: '#fff', size: 26, bold: true, w: 256, h: 48, double: true });
    W.sign(8, 2.6, 39.2, 0, 1.6, 0.5, 'RODNEY', { bg: '#1a4a8a', fg: '#fff', size: 30, bold: true, w: 256, h: 48, double: true });
    W.cyl(-6, 1.3, 39.2, 0.04, 2.6, 'metal');
    // paredón perimetral pintado y portón
    W.wall(-46, 36, 46, 36, 'revoqueV', 4, [[0, 4]]); W.wall(-46, -40, 46, -40, 'revoqueV', 4);
    W.wall(-46, -40, -46, 36, 'revoqueV', 4); W.wall(46, -40, 46, 36, 'revoqueV', 4);
    W.sign(-14, 2.4, 36.12, 0, 9, 1.2, 'DEPORTIVO LAFERRERE', { bg: null, fg: '#1a5fb4', size: 70, bold: true, font: 'Impact, sans-serif', w: 1024, h: 128 });
    W.sign(14, 2.2, 36.12, 0, 5, 1, ['LAFE', 'CORAZÓN'], { bg: null, fg: '#ddd', size: 44, bold: true, font: 'Impact, sans-serif', w: 512, h: 128, rot: -0.05 });
    W.door('porton', 0, 36, 4, 'x', { type: 'porton', label: 'Portón del estadio', locked: 'porton', lockedMsg: 'El portón tiene una cadena. Del otro lado se escucha una hinchada… y se corta.' });
    W.add({ id: 'cadena', kind: 'item', x: 1.6, z: 37, r: 1.6, label: 'Forzar la cadena del portón' });
    // cancha
    W.floor(-30, -20, 30, 20, 'pasto', 'pasto', 0.012);
    const line = (x, z, w, d) => W.box(x, 0.02, z, w, 0.01, d, 'blanco', { collide: false });
    line(0, 0, 0.12, 40); line(0, -20, 60, 0.12); line(0, 20, 60, 0.12); line(-30, 0, 0.12, 40); line(30, 0, 0.12, 40);
    for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; W.box(Math.cos(a) * 5, 0.02, Math.sin(a) * 5, 1.4, 0.01, 0.12, 'blanco', { collide: false, ry: -a + PI / 2 }); }
    for (const x of [-30, 30]) { W.box(x, 2.2, 0, 0.12, 0.12, 7.4, 'blanco', { collide: false }); W.box(x, 1.1, -3.6, 0.12, 2.2, 0.12, 'blanco'); W.box(x, 1.1, 3.6, 0.12, 2.2, 0.12, 'blanco'); }
    W.rejaLine(-32, -22, 32, -22, 2.4); W.rejaLine(-32, 22, -8.5, 22, 2.4); W.rejaLine(-5.5, 22, 0.5, 22, 2.4); W.rejaLine(3.5, 22, 32, 22, 2.4);
    // puerta corrediza de la reja: por acá se entra a la cancha (se cierra sola cuando arranca la persecución)
    W.door('rejaCancha', 2, 22, 3, 'x', { type: 'reja', h: 2.4, label: 'Puerta de la reja', locked: 'rejaAbierta', lockedMsg: 'La reja se cerró sola y tiene candado. Del lado de adentro alguien se ríe.' }); W.rejaLine(-32, -22, -32, 22, 2.4); W.rejaLine(32, -22, 32, 22, 2.4);
    // tribunas
    tribuna(W, -30, 30, -24, -36, 'z', 8); tribuna(W, 14, 32, 24, 34, 'z', 6);
    tribuna(W, -34, -44, -20, 20, 'x', 6, 'revoque'); tribuna(W, 34, 44, -20, 20, 'x', 6, 'revoque');
    // vestuarios bajo la tribuna sur (con túnel a la cancha)
    W.floor(-14, 24, 0, 34, 'baldosaB', 'baldosa', 0.02); W.room(-14, 24, 0, 34, 'interiorB', { n: [[-7, 1.6]], e: [[29, 1.2]] }, 2.8);
    W.wall(-7, 26, -7, 34, 'interiorB', 2.8, [[28, 1.2]]);
    W.floor(-8.5, 22, -5.5, 24, 'cordon', 'baldosa', 0.02); W.wall(-8.5, 22, -8.5, 24, 'revoque', 2.6); W.wall(-5.5, 22, -5.5, 24, 'revoque', 2.6); W.ceil(-8.5, 22, -5.5, 24, 2.6);
    W.door('pVestuario', 0, 29, 1.2, 'z', { mat: 'chapa', label: 'Puerta del vestuario', locked: 'vestuario', lockedMsg: 'Trabada desde afuera.' });
    for (let i = 0; i < 4; i++) { W.box(-13.6, 2, 27 + i * 1.8, 0.1, 0.1, 0.4, 'metal', { collide: false }); }
    for (let i = 0; i < 6; i++) W.box(-3, 0.25, 26 + i * 1.3, 2.4, 0.5, 0.4, 'madera', { low: true, collide: false });
    W.colliders.push({ x0: -4.2, x1: -1.8, z0: 25.5, z1: 33.5, low: true });
    // cabina de transmisión
    W.floor(34, -34, 40, -28, 'madera', 'baldosa', 0.02); W.room(34, -34, 40, -28, 'revoqueR', { w: [[-31, 1.1]] }, 2.6);
    W.box(39.4, 0.5, -31, 0.8, 1, 3, 'madera');
    // torres de luz
    W.towers = [];
    for (const [x, z] of [[-36, -26], [36, -26], [-36, 26], [36, 26]]) {
      W.cyl(x, 10, z, 0.35, 20, 'metal', { collide: true });
      W.box(x, 20.5, z, 3.5, 2, 0.4, 'negro', { collide: false, ry: Math.atan2(-x, -z) });
      W.towers.push(W.lamp(x * 0.92, z * 0.92, { indoor: true, h: 20, color: 0xeef4ff, range: 45, power: 1.8, broken: true }));
    }
    // tablero
    W.box(-44.5, 6, 0, 0.4, 4, 9, 'negro', { collide: false });
    W.tablero = W.sign(-44.25, 6, 0, PI / 2, 8.4, 3.4, ['LAFE  3 – 33  ???', '3:33'], { bg: '#050505', fg: '#ffb000', size: 56, bold: true, w: 1024, h: 384 });
    W.cyl(-44.5, 2, -3, 0.15, 4, 'metal'); W.cyl(-44.5, 2, 3, 0.15, 4, 'metal');
    // faroles de la calle y luces de pasillo
    for (let x = -60; x <= 60; x += 20) W.lamp(x, 38.5, { h: 5, broken: x === 20, flicker: x === -20 });
    W.lamp(-7, 29, { indoor: true, h: 2.7, color: 0xcfe8ff, flicker: true, range: 7 }); W.lamp(37, -31, { indoor: true, h: 2.5, color: 0xffd9a0, range: 5, power: 0.6 });
    W.lamp(0, 30, { indoor: true, h: 3.4, color: 0xff9a3c, range: 8, power: 0.7 });
    W.pila('pila1', -12, 33, 0.9); W.pila('pila2', 38, -33, 1); W.pila('pila3', 12, 23, 0.5);
    [[-40, 30], [40, 30], [-20, -38], [20, -38], [-10, 30.5], [37, -29], [-44, -36]].forEach(([x, z], i) => W.note(22 + i, x, z));
    W.enchufe('enchVest', -13.7, 25, 0.5, 'el enchufe del vestuario');
    W.powerbank('pbCabina', 39.3, -30, 1.05, 40, 'Agarrar power bank de la cabina');
    W.hideSpot('banco', -1.5, 31, 'Esconderte abajo del banco del vestuario', [-3, 0.4, 31]);
    W.hideSpot('cabina', 39, -33, 'Esconderte abajo de la consola', [39, 0.5, -33]);
    W.hideSpot('suplentes', 12, 21, 'Esconderte en el banco de suplentes', [12, 0.6, 21]);
    W.box(12, 0.9, 21.3, 6, 1.8, 0.6, 'chapa', { collide: false });
    W.colliders.push({ x0: -70, x1: -66, z0: -60, z1: 80 }, { x0: 66, x1: 70, z0: -60, z1: 80 }, { x0: -70, x1: 70, z0: 56, z1: 60 });
    recuerdo(W, 'reloj', 0.4, 0.3, 0.12, { label: 'Agarrar el reloj de Benja (Recuerdo)', cond: ws => ws.step >= 1 && !!ws.flags.oscuro });
    // tablero de las torres en la cabina
    W.box(35.2, 1.3, -33.75, 0.8, 0.9, 0.12, 'metal', { collide: false });
    W.add({ id: 'llaveTorres', kind: 'item', x: 35.2, z: -33.2, r: 1.5, label: 'Bajar la llave de las torres de luz' });
    // el túnel parece tapiado a simple vista; por la cámara del celu se ve abierto
    { const tap = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 0.25), W.M.ladrillo); tap.position.set(-7, 1.3, 23); W.root.add(tap); W.camPassage(-8.5, 22.85, -5.5, 23.15, tap); }
    W.camText(-7, 1.7, 22.3, 0, 1.8, 0.45, 'POR ACÁ', { fg: '#ff3030' });
    W.zone({ id: 'duchas', x0: -14, x1: -11.5, z0: 26, z1: 34 });
    W.zone({ id: 'adentro', x0: -32, x1: 32, z0: -22, z1: 22 });
    W.zone({ id: 'centro', x0: -3, x1: 3, z0: -3, z1: 3 });
    W.zone({ id: 'tunel', x0: -8.5, x1: -5.5, z0: 22, z1: 26 });
    W.zone({ id: 'salida', x0: -6, x1: 6, z0: 37, z1: 48, all: true });
    W.zone({ id: 'tribuna', x0: -30, x1: 30, z0: -24, z1: -21 });
    return {
      spawns: [[0, 45, 0], [1.5, 45.5, 0], [-1.5, 45.5, 0], [0, 46.5, 0]], respawn: [4, 42],
      nodes: [[0, 42], [0, 33], [-20, 30], [20, 30], [-20, 15], [20, 15], [-20, -15], [20, -15], [0, 0], [-7, 23], [-7, 29], [-10, 29], [-3, 27], [3, 29], [10, 30], [37, -31], [40, 25], [-40, 25], [33, -30]],
      fog: [2, 34], ambient: 0.32,
    };
  },
  steps: [
    { obj: 'Entren al estadio de Deportivo Laferrere', pin: [0, 36] },
    { obj: 'El reloj de Benja sólo aparece a oscuras: uno baja la llave de las torres en la cabina y otro espera en el círculo central', pin: [0, 0] },
    { obj: 'Escapen por el túnel de los vestuarios. Parece tapiado: mirenlo con la cámara del celu (C) y crucen así', pin: [-7, 23] },
    { obj: 'Salgan por la puerta del vestuario y huyan a la calle', pin: [0, 42] },
  ],
  onStart(D) {
    D.flag('rejaAbierta', true); D.door('rejaCancha', true, null, { fast: true });
    D.after(2, () => D.say('benja', 'el estadio de Lafe, genio. ¿Qué hacemos acá?'));
    D.after(4, () => D.say('maxi', 'ODIO EL FÚTBOL DE NOCHE'));
    D.every(4, () => D.sfx('drip', { x: -13.4, z: 29, n: 4 }));
    // las torres se prenden y se apagan solas cuando nadie las toca
    D.every(7, () => { if (!D.ws.flags.oscuro && D.ws.step !== 1 && Math.random() < 0.6) { D.ev({ k: 'towers', on: true }); D.after(0.6 + Math.random(), () => !D.ws.flags.oscuro && D.ev({ k: 'towers', on: false })); } });
  },
  onStep(D, s) {
    if (s === 1) { D.ev({ k: 'towers', on: true }); D.say('tahiel', '¿quién prendió las torres?'); }
    if (s === 2) { D.door('rejaCancha', 0, null, { fast: true }); D.flag('rejaAbierta', false); D.sfx('static', { v: 0.4 }); D.toast('La reja de la cancha se cerró sola. Queda el túnel.');
      D.flag('oscuro', false); D.ev({ k: 'towers', on: false }); D.toast('Algo sale corriendo desde el arco.'); D.after(1.5, () => D.chase(29, 0)); D.after(2, () => D.say('maxi', 'BURRO CORRAN AL TÚNEL')); }
    if (s === 3) { D.flag('vestuario', true); D.door('pVestuario', true); }
  },
  onRecuerdo(D) { D.after(1, () => D.say('benja', 'mi reloj, genio. Lo perdí hace meses')); if (D.ws.step === 1) D.setStep(2); },
  onEv(G, e) { if (e.k === 'towers') G.world.towers.forEach(l => { l.broken = !e.on; }); },
  onAct(D, it, by) {
    if (it.id === 'llaveTorres') {
      if (D.ws.step !== 1) { D.toast('La llave está trabada. Arriba dice "3:33".', by); return true; }
      if (D.ws.flags.oscuro) return true;
      D.flag('oscuro', true); D.ev({ k: 'towers', on: false }); D.sfx('door', { x: 35, z: -33 }); D.need(null);
      D.toast('Se apagaron las torres. Tienen 15 segundos: el reloj brilla en el círculo central.');
      if (once(D, 'hinchada')) { D.sfx('crowd', { dur: 5 }); D.scare(by, { kind: 'hinchada', fake: true, delay: 5.1, pre: 'Desde las tribunas vacías canta una hinchada…' }); }
      D.after(15, () => { if (D.ws.step === 1) { D.flag('oscuro', false); D.ev({ k: 'towers', on: true }); D.toast('Las torres se volvieron a prender solas.'); } });
      return true;
    }
    if (it.id === 'cadena') { D.take('cadena'); D.flag('porton', true); D.door('porton', true); D.sfx('door', { x: 0, z: 36 }); D.toast('La cadena estaba floja. El portón se abre solo el resto del camino.'); return true; }
    return false;
  },
  onZone(D, id, by) {
    if (id === 'adentro' && D.ws.step === 0) {
      D.setStep(1);
      // las torres se prenden y está en el medio de la cancha (a quien esté lejos del centro)
      const go = (n = 0) => { const h = D.randomHuman(); const p = h && D.players[h]; if (p && Math.hypot(p.x, p.z) > 8 && Math.abs(p.x) < 32 && Math.abs(p.z) < 22) D.strong('torres', h); else if (n < 8) D.after(8, () => go(n + 1)); };
      D.after(12 + Math.random() * 30, go);
    }
    if (id === 'centro' && D.ws.step === 1 && once(D, 'centro')) D.say('benja', 'acá hay algo que brilla… pero sólo se ve a oscuras, genio');
    if (id === 'centro' && D.ws.step === 1 && !D.ws.flags.oscuro && D.time > (D.ws.flags.needT || 0)) {
      D.ws.flags.needT = D.time + 20; const ai = D.nearestAI(35.2, -33.2);
      if (ai) { D.need({ x: 35.2, z: -33.2, ai, act: 'llaveTorres' }); D.say(ai, 'voy a la cabina y bajo la llave'); }
      else D.toast('Alguien tiene que bajar la llave de las torres en la cabina.', by);
    }
    if (id === 'duchas' && once(D, 'duchas')) D.scare(by, { kind: 'duchas', delay: 2, pre: 'Las duchas gotean… y en una, abajo del agua, hay alguien parado de espaldas.' });
    if (id === 'tunel' && D.ws.step === 2) { D.setStep(3); D.after(0.5, () => D.strong('pasillo', by)); }
    if (id === 'salida' && D.ws.step === 3) D.end();
  },
};
export default C4;
