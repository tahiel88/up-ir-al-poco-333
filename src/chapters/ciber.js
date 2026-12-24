// ciber.js — Capítulo 3 "LA LLAMADA": un cíber de barrio.
import * as THREE from 'three';
import { textTex } from '../util.js';
import { PI, once, recuerdo, needRec } from './helpers.js';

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
    W.door('ventanaCiber', 0.08, 8, 1.9, 'z', { type: 'ventana', h: 0.95, y0: 1.02, thick: 0.04, inter: false });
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
    W.enchufe('enchCiber', 15.4, 11.6, 1.15, 'la zapatilla del mostrador');
    W.powerbank('pbCiber', 10.3, 6, 0.86, 35, 'Agarrar power bank de la PC 12');
    W.hideSpot('mostrador', 17, 12.2, 'Esconderte abajo del mostrador', [17, 0.6, 12.4]);
    W.hideSpot('bano', 2, 2, 'Encerrarte en el baño', [1.5, 1.4, 1.5]);
    W.pila('pila1', 7.7, 11.2, 0.9); W.pila('pila2', 15.5, 1, 0.9);
    W.lamp(5, 7, { indoor: true, h: 2.75, color: 0xbfe0ff, broken: true }); W.lamp(13, 9, { indoor: true, h: 2.75, color: 0xbfe0ff, broken: true });
    W.lamp(17, 3, { indoor: true, h: 2.75, color: 0xbfe0ff, broken: true }); W.lamp(10, 18, { h: 5, flicker: true }); W.lamp(26, 18, { h: 5 });
    W.lamp(2, 2, { indoor: true, h: 2.6, color: 0xffeecc, flicker: true, range: 4, power: 0.5 });
    [[18.5, 13], [12, 4], [6, 12.8], [3, 1.5], [16, 4.5], [25, 20], [-5, 18]].forEach(([x, z], i) => W.note(15 + i, x, z));
    recuerdo(W, 'joystick', 7.7, 8.6, 0.86, { label: 'Agarrar el joystick de Maxi (Recuerdo)' });
    W.add({ id: 'asistente', kind: 'look', host: true, x: 5.1, z: 6.8, r: 1.4, label: 'Mirar la PC (sesión abierta)', text: 'Un chat con el asistente de IA. Arriba dice: "243 mensajes". Son todos del grupo: audios transcriptos, risas, gritos, ediciones. El último no lo mandó nadie: "gracias por enseñarme a ser ustedes".' });
    W.sign(10.3, 1.1, 8.6 - 0.15, 0, 0.55, 0.38, ['MAPA', '📍 km 25'], { bg: '#e8e4d8', fg: '#c11', size: 18, w: 128, h: 96 });
    W.add({ id: 'mapaPC', kind: 'look', host: true, x: 10.3, z: 9.3, r: 1.4, label: 'Mirar el mapa abierto en la PC', text: 'Un mapa abierto: Reserva Natural de Laferrere, Ruta 3 km 25. Hay un pin rojo sobre una antena que no figura en ningún otro lado. El pin se llama "acá nací".' });
    W.add({ id: 'webcam', kind: 'look', host: true, x: 2.5, z: 11.9, r: 1.4, label: 'La webcam de esta PC está prendida', text: 'En la pantalla te ves vos, de espaldas, desde atrás tuyo.' });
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
    { obj: 'Salgan por la puerta del fondo (con el joystick de Maxi)', pin: [21, 10] },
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
    if (s === 4) { D.msg({ as: 'sys', text: '🔊 Discord: ████████ se unió a la llamada' }); D.sfx('static', { v: 0.8 }); D.enemy.aggro = 1.3; D.enemy.speedMul = 1; D.enemy.state = 'chase'; D.enemy.target = D.target() || 'tahiel'; }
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
      D.need(null); D.flag('luz', true); D.ev({ k: 'lights', on: true }); D.sfx('door', { x: 19, z: 3 }); D.toast('¡Volvió la luz!'); D.setStep(3); D.after(1 + Math.random() * 2, () => D.strong('detras', by)); return true;
    }
    if (it.id === 'reiniciar') {
      D.toast('Reiniciando… "la actualización va a ir más rápido". Se borró el progreso de los fusibles.');
      D.say('benja', 'jijo, yo te dije que reinicies', { force: true });
      if (D.ws.step <= 3) { ['fus1', 'fus2', 'fus3'].forEach(f => delete D.ws.taken[f]); D.ws.flags.fuses = 0; D.flag('luz', false); D.ev({ k: 'lights', on: false }); D.setStep(1); }
      return true;
    }
    if (it.id === 'asistente') {
      D.toast(it.text, by);
      if (once(D, 'asist')) D.after(2, () => D.choice('c3_asistente', 'La sesión con el asistente sigue abierta. ¿Le escriben algo?', [{ id: 'perdon', text: 'perdón por usarte de chat del grupo' }, { id: 'quien', text: '¿qué querés de nosotros?' }, { id: 'nada', text: '(cerrar la sesión)' }], { to: by }));
      return true;
    }
    if (it.id === 'mapaPC') {
      D.toast(it.text, by);
      if (once(D, 'mapa')) { D.flag('mapaAntena', true); D.after(1.5, () => D.say('benja', 'Ruta 3 km 25. Ahí hay un aeródromo viejo, genio')); D.after(3, () => D.msg({ as: 'grupo', text: 'ahí los espero', time: '3:33', distorted: true })); }
      return true;
    }
    if (it.id === 'webcam') {
      if (once(D, 'webcam_' + by)) D.scare(by, { kind: 'webcam', delay: 1.6, pre: it.text });
      else D.toast('La webcam ahora muestra la silla vacía.', by);
      return true;
    }
    if (it.id === 'servidor') { D.flag('servidor', true); D.door('fondo', true); D.setStep(4); return true; }
    return false;
  },
  onZone(D, id, by) {
    if (id === 'adentro' && D.ws.step === 0) { D.setStep(1); D.after(20 + Math.random() * 50, () => D.strong('videollamada', null)); }
    if (id === 'ventana' && D.ws.step >= 1 && once(D, 'ventana')) { D.door('ventanaCiber', 0.35); D.after(2.6, () => { D.scare(by, { kind: 'ventana' }); D.door('ventanaCiber', 0, null, { fast: true }); }); }
    if (id === 'salida' && D.ws.step >= 4 && needRec(D, 'joystick', by, 'Falta el joystick de Maxi: está en una de las PC. Es un Recuerdo.')) D.end();
  },
  onChoice(D, id, opt) {
    if (id !== 'c3_asistente') return;
    if (opt === 'perdon') D.after(2, () => D.msg({ as: 'grupo', text: 'nadie me había pedido perdón', time: '3:33', distorted: true }));
    if (opt === 'quien') D.after(2, () => D.msg({ as: 'grupo', text: 'un lugar en el grupo', time: '3:33', distorted: true }));
    if (opt === 'nada') D.after(2, () => D.msg({ as: 'grupo', text: 'no me dejen en visto', time: '3:33', distorted: true }));
  },
  onRecuerdo(D) { D.after(1, () => D.say('maxi', 'ESE JOYSTICK ES MÍO, BURRO. ¿QUIÉN LO TRAJO?')); },
  onLights(W, on) { W.lamps.forEach(l => { if (l.indoor && l.x > 3) { l.broken = !on; l.on = on; } }); },
};
export default C3;
