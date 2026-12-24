// estacion.js — Capítulo 5 "LA ESTACIÓN": estación Gregorio de Laferrere (Belgrano Sur).
// La estación es real; el tren de las 3:33 y todo lo que pasa adentro, no.
import * as THREE from 'three';
import { textTex } from '../util.js';
import { PI, once, street, houseRow, trainMesh, recuerdo, needRec } from './helpers.js';
import { CHAR_ORDER } from '../data.js';

const C5 = {
  n: 5, title: 'LA ESTACIÓN', sub: 'Gregorio de Laferrere — línea Belgrano Sur',
  build(W) {
    W.floor(-60, -70, 50, 70, 'tierra', 'tierra', -0.02);
    // calle de acceso y casas de enfrente
    street(W, -40, -70, -30, 70, 'asfalto'); W.floor(-30, -70, -26, 70, 'vereda', 'baldosa', 0.01);
    houseRow(W, 'e', -40, -66, 66, [], 51);
    // edificio de la estación (hall con boletería y molinetes)
    W.floor(-26, -8, -4, 8, 'baldosa', 'baldosa', 0.02);
    W.wall(-26, -8, -4, -8, 'ladrillo', 3.4); W.wall(-26, 8, -4, 8, 'ladrillo', 3.4);
    W.wall(-26, -8, -26, 8, 'ladrillo', 3.4, [[0, 3]]); W.ceil(-26, -8, -4, 8, 3.4);
    W.sign(-26.15, 3.8, 0, -PI / 2, 7, 0.8, 'GREGORIO DE LAFERRERE', { bg: '#1c3d6e', fg: '#e8eef5', size: 44, bold: true, noise: true, w: 1024, h: 112 });
    W.box(-20, 0.55, -6.5, 6, 1.1, 1.2, 'madera'); W.sign(-20, 1.9, -5.88, 0, 2.4, 0.5, 'BOLETERÍA — CERRADO', { bg: '#222', fg: '#f66', size: 28, w: 512, h: 96 });
    W.sign(-13, 2.4, -7.88, 0, 3, 1.6, ['PRÓXIMOS TRENES', 'GONZÁLEZ CATÁN  3:33', 'GONZÁLEZ CATÁN  3:33', 'GONZÁLEZ CATÁN  3:33'], { bg: '#050a12', fg: '#ffb000', size: 24, w: 512, h: 256 });
    // molinetes: fila de barreras con dos pasos (puertas tipo molinete)
    for (const z of [-7, -4.6, -2.2, 2.2, 4.6, 7]) W.box(-10, 0.5, z, 0.8, 1, 0.25, 'metal');
    W.door('molineteA', -10, -1.1, 1.2, 'z', { mat: 'metal', label: 'Pasar el molinete', locked: 'sube', lockedMsg: 'El molinete no gira. La pantalla dice: "SALDO INSUFICIENTE: -3,33".' });
    W.door('molineteB', -10, 1.1, 1.2, 'z', { mat: 'metal', label: 'Pasar el molinete', locked: 'sube', lockedMsg: 'El molinete no gira. La pantalla dice: "SALDO INSUFICIENTE: -3,33".' });
    W.add({ id: 'tablero', kind: 'item', x: -19, z: 6.6, r: 1.6, label: 'Abrir el tablero eléctrico de los molinetes' });
    W.box(-19, 1.4, 7.8, 1, 1.2, 0.2, 'metal', { collide: false });
    W.wall(-4, -8, -4, 8, 'ladrillo', 3.4, [[0, 4]]);
    // reja del andén con candado de código
    W.door('reja', -4, 0, 4, 'z', { mat: 'rejas', locked: 'codigo', lockedMsg: 'La reja del andén tiene un candado de 4 números.', label: 'Reja del andén' });
    W.add({ id: 'candado', kind: 'keypad', x: -4.8, z: 0, r: 1.8, label: 'Poner el código del candado', cond: ws => ws.step >= 2 && !ws.flags.codigo });
    // andén 1
    W.floor(-4, -60, 4, 60, 'baldosa', 'baldosa', 0.015);
    W.box(3.95, 0.02, 0, 0.3, 0.01, 120, 'amarillo', { collide: false });
    W.box(0, 3.2, 0, 7.5, 0.15, 40, 'chapa', { collide: false });
    for (const z of [-18, -6, 6, 18]) W.box(-3, 1.6, z, 0.15, 3.2, 0.15, 'metal');
    W.sign(-3.2, 2.4, -12, PI / 2, 4, 0.7, 'LAFERRERE', { bg: '#1c3d6e', fg: '#c9d4e0', size: 50, bold: true, noise: true, w: 512, h: 96, double: true });
    W.sign(-3.2, 2.4, 12, PI / 2, 4, 0.7, 'BELGRANO SUR', { bg: '#1c3d6e', fg: '#9aa', size: 46, bold: true, noise: true, w: 512, h: 96, double: true });
    for (const z of [-10, 0, 10]) W.box(-2.6, 0.25, z + 3, 0.5, 0.5, 2, 'madera', { low: true });
    W.rejaLine(-4, -60, -4, -8); W.rejaLine(-4, 8, -4, 60);
    // vías (más bajas) y andén 2
    W.floor(4, -70, 16, 70, 'tierra', 'tierra', -0.6);
    for (const xr of [7, 13]) { for (let z = -68; z < 68; z += 1.2) W.box(xr, -0.55, z, 2.6, 0.08, 0.25, 'madera', { collide: false }); W.box(xr - 0.8, -0.48, 0, 0.08, 0.08, 136, 'metal', { collide: false }); W.box(xr + 0.8, -0.48, 0, 0.08, 0.08, 136, 'metal', { collide: false }); }
    W.colliders.push({ x0: 4.05, x1: 15.95, z0: -70, z1: -38, low: true }, { x0: 4.05, x1: 15.95, z0: -30, z1: 70, low: true });
    // paso a nivel peatonal (z -38..-30) con tablones
    for (let x = 4.5; x < 16; x += 0.6) W.box(x, -0.3, -34, 0.5, 0.06, 7.6, 'madera', { collide: false });
    W.floor(4, -38, 16, -30, 'madera', 'madera', -0.28);
    W.sign(0, 1.6, -33, PI / 2, 1.6, 1, ['PARE', 'MIRE', 'ESCUCHE'], { bg: '#eee', fg: '#c00', size: 28, bold: true, double: true });
    W.floor(16, -60, 24, 60, 'baldosa', 'baldosa', 0.015);
    W.box(16.05, 0.02, 0, 0.3, 0.01, 120, 'amarillo', { collide: false });
    W.box(20, 3.2, 10, 7.5, 0.15, 30, 'chapa', { collide: false });
    for (const z of [0, 12, 24]) W.box(23, 1.6, z, 0.15, 3.2, 0.15, 'metal');
    W.box(22.6, 0.25, 6, 0.5, 0.5, 2, 'madera', { low: true }); // banco (acá van los lentes de Fran)
    W.rejaLine(24, -60, 24, 60, 2);
    // puente peatonal sobre las vías (visual; se cruza por el paso a nivel)
    W.box(10, 5, 28, 14, 0.2, 2.4, 'metal', { collide: false }); W.box(10, 5.6, 26.8, 14, 1, 0.06, 'rejas', { collide: false }); W.box(10, 5.6, 29.2, 14, 1, 0.06, 'rejas', { collide: false });
    for (const x of [3.5, 16.5]) { W.box(x, 2.5, 28, 0.3, 5, 0.3, 'metal'); }
    W.train = trainMesh(W, 13);
    // luces
    for (const z of [-20, -6, 8, 22]) W.lamp(0, z, { indoor: true, h: 3.05, color: 0xdde8ff, range: 9, broken: z === -6, flicker: z === 22 });
    for (const z of [0, 14]) W.lamp(20, z, { indoor: true, h: 3.05, color: 0xdde8ff, range: 9, flicker: true });
    W.lamp(-15, 0, { indoor: true, h: 3.3, color: 0xffe8c8, flicker: true, range: 10 });
    for (let z = -60; z <= 60; z += 20) W.lamp(-30.5, z, { h: 5, broken: z === 20 });
    W.lamp(10, -34, { h: 4, color: 0xff3020, range: 6, power: 0.5, flicker: true });
    W.pila('pila1', -20, -6.2, 1.15); W.pila('pila2', 2, 15, 0.9); W.pila('pila3', 21, -20, 0.9);
    [[-24, 6], [-13, -7], [3, -40], [-2, 25], [20, 30], [22, -40]].forEach(([x, z], i) => W.note(29 + i, x, z));
    W.enchufe('enchBol', -22.5, -6.2, 1.15, 'el enchufe de la boletería');
    W.powerbank('pbAnden', -2.6, 13, 0.52, 35, 'Agarrar power bank del banco');
    W.hideSpot('boleteria', -20, -5.6, 'Esconderte atrás de la boletería', [-20, 0.6, -6.8]);
    W.hideSpot('banco2', 22.2, 4.4, 'Agacharte detrás del banco', [22.8, 0.5, 6]);
    W.colliders.push({ x0: -60, x1: -56, z0: -70, z1: 70 }, { x0: 24, x1: 30, z0: -70, z1: 70 }, { x0: -60, x1: 30, z0: -74, z1: -70 }, { x0: -60, x1: 30, z0: 70, z1: 74 });
    recuerdo(W, 'lentes', 22.6, 6.5, 0.56, { label: 'Agarrar los lentes de Fran (Recuerdo)' });
    // carteles del andén
    W.sign(0, 2.6, -20, 0, 2.6, 0.55, 'NO CRUCE LAS VÍAS', { bg: '#f2f2f2', fg: '#b00', size: 34, bold: true, double: true, w: 512, h: 96 });
    W.sign(20, 2.6, -18, 0, 3, 0.55, 'ANDÉN 2 → Ruta 3', { bg: '#0b3a7a', fg: '#fff', size: 34, bold: true, double: true, w: 512, h: 96 });
    W.sign(0, 2.6, 18, 0, 3, 0.6, ['PRÓXIMO TREN', '3:33'], { bg: '#111', fg: '#ff9a00', size: 30, double: true, w: 512, h: 128 });
    W.zone({ id: 'paso', x0: -4, x1: 24, z0: -38, z1: -30 });
    W.zone({ id: 'boleteriaZ', x0: -23, x1: -17, z0: -6, z1: -2 });
    W.zone({ id: 'hall', x0: -25, x1: -11, z0: -7, z1: 7 });
    W.zone({ id: 'anden1', x0: -3.5, x1: 3.8, z0: -30, z1: 30 });
    W.zone({ id: 'anden2', x0: 16.2, x1: 23.8, z0: -30, z1: 30 });
    W.zone({ id: 'tren', x0: 16.2, x1: 18, z0: -12, z1: 12, all: true });
    return {
      spawns: [[-34, 0, -PI / 2], [-34, 1.5, -PI / 2], [-34, -1.5, -PI / 2], [-35.5, 0, -PI / 2]], respawn: [-32, 4],
      nodes: [[-33, 0], [-20, 0], [-12, 0], [-8, 0], [0, 0], [0, -20], [0, 20], [0, -34], [10, -34], [20, -34], [20, -15], [20, 0], [20, 15], [-33, -30], [-33, 30]],
      fog: [1.8, 30], ambient: 0.3,
    };
  },
  steps: [
    { obj: 'Entren a la estación', pin: [-25, 0] },
    { obj: 'Los molinetes no giran. Busquen el tablero eléctrico', pin: [-19, 6.6] },
    { obj: 'Cada uno tiene un número en el celu. Abran el candado de la reja del andén', pin: [-4.8, 0] },
    { obj: 'Crucen al andén 2 por el paso a nivel', pin: [10, -34] },
    { obj: 'Esperen el último tren en el andén 2. En un banco hay algo de Fran', pin: [22.6, 6.5] },
    { obj: 'Súbanse todos al último tren', pin: [17, 0] },
  ],
  onStart(D) {
    D.after(2, () => D.say('fran', 'literal la estación de Lafe a esta hora'));
    D.after(5, () => D.msg({ as: 'grupo', text: 'el último tren sale 3:33', time: '3:33', distorted: true }));
  },
  onStep(D, s) {
    if (s === 2) {
      const code = Array.from({ length: 4 }, () => (Math.random() * 10) | 0); D.flag('code', code.join(''));
      CHAR_ORDER.forEach((c, i) => {
        if (D.players[c].ctrl === 'human') D.msg({ as: 'sys', to: c, text: `🔒 Tu parte del código del candado: número ${i + 1} → ${code[i]}` });
        else D.after(2 + i * 2, () => D.msg({ as: c, text: `mi número del candado es el ${i + 1}°: ${code[i]}` }));
      });
      D.after(12, () => D.msg({ as: 'tahiel', fake: true, text: 'el codigo es 3333', time: '3:33' }));
    }
    if (s === 3) D.after(4, () => D.enemyOn(0, 40, 'patrol'));
    if (s === 5) D.after(2, () => D.choice('c5_quinto', 'Benja: "si llegamos a la antena, ¿qué le decimos al Quinto?"', [{ id: 'perdon', text: 'perdón por dejar el grupo muerto' }, { id: 'andate', text: 'que se vaya del grupo y listo' }], { timeout: 20 }));
    if (s === 4) {
      D.after(3, () => { D.ev({ k: 'train', mode: 'pass' }); D.sfx('train'); });
      D.after(6.5, () => { D.toast('En cada ventanilla hay una cara. Es la misma cara.'); D.sfx('static', { v: 0.3 }); });
      // el último vagón pasa vacío… y él queda parado en el andén de UNO solo
      D.after(7, () => D.strong('tren', null, { warn: 'scene', anyway: true, after: 4200 }));
      D.after(18, () => { D.ev({ k: 'train', mode: 'stop', track: 2 }); D.sfx('train', { dur: 6 }); D.setStep(5); });
    }
  },
  onPlayer(D, what, by) { if (what === 'carga') D.strong('carga', by, { noCalm: true }); },
  onAct(D, it, by, extra) {
    if (it.id === 'tablero') { if (once(D, 'sube')) { D.flag('sube', true); D.sfx('static', { v: 0.4 }); D.toast('Bajaste la palanca. Los molinetes quedan libres… y la pantalla dice "bienvenidos".'); D.setStep(2); } return true; }
    if (it.id === 'candado') {
      if (extra && extra.code === D.ws.flags.code) { D.flag('codigo', true); D.door('reja', true); D.sfx('door', { x: -4, z: 0 }); D.toast('Click. El candado se abrió.'); D.setStep(3); }
      else { D.toast('Código incorrecto.', by); D.sfx('static', { v: 0.3 }); if (extra && extra.code === '3333') D.scare(by, { fake: true, kind: 'codigo' }); }
      return true;
    }
    return false;
  },
  onRecuerdo(D) { D.after(1, () => D.say('fran', 'literal mis lentes. Los perdí en el tren hace un mes')); },
  onZone(D, id, by) {
    if (id === 'hall' && D.ws.step === 0) D.setStep(1);
    if (id === 'anden2' && D.ws.step === 3) D.setStep(4);
    if (id === 'paso' && D.ws.step === 3 && once(D, 'pasoChase')) { D.sfx('static', { v: 0.5 }); D.toast('La barrera del paso a nivel baja sola. Y algo corre por las vías.'); D.chase(10, 30); }
    if (id === 'boleteriaZ' && D.ws.step <= 1 && once(D, 'boleteria')) D.scare(by, { kind: 'boleteria', delay: 2.4, pre: 'Detrás del vidrio de la boletería hay alguien. Te está por vender un boleto.' });
    if (id === 'tren' && D.ws.step === 5 && needRec(D, 'lentes', by, 'Falta algo: los lentes de Fran están en el banco del andén 2. Es un Recuerdo.')) D.end();
  },
};
export default C5;
