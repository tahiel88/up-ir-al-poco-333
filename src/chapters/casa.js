// casa.js — Capítulo 1 "3:33": la casa de Tahiel en Laferrere.
import * as THREE from 'three';
import { textTex } from '../util.js';
import { PI, once, recuerdo, needRec } from './helpers.js';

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
    W.door('puertaBano', 2, 9, 1, 'x', { type: 'bano', inside: 1, label: 'Puerta del baño' });
    W.door('puertaPieza', 7, 9, 1, 'x', { label: 'Puerta de la pieza' });
    W.door('puertaPatio', 13, 12, 1, 'x', { locked: 'llaves', lockedMsg: 'Cerrada con llave. Las llaves tienen que estar en algún lado.', label: 'Puerta al patio' });
    W.door('porton', 8, 22, 2.4, 'x', { locked: 'trabas', lockedMsg: 'El portón tiene dos trabas. Hay que levantarlas a la vez.', type: 'porton', label: 'Portón de chapa' });
    // living: sillón, tele con la Play en pausa, colchones en el piso (se quedaron a dormir)
    W.box(1, 0.4, 3.5, 1, 0.8, 3, 'tela');
    W.box(7.5, 0.5, 3.5, 0.5, 1, 2, 'madera');
    W.sign(7.2, 1.3, 3.5, -PI / 2, 1.6, 0.9, ['FIFA', '⏸ PAUSA', 'MAXI 3 - 0 FRAN'], { bg: '#0d1b2a', fg: '#9ad', size: 18 });
    W.box(3.5, 0.08, 5.5, 2, 0.16, 1.4, 'colchon', { collide: false }); W.box(5.5, 0.08, 5.8, 2, 0.16, 1.4, 'colchon', { collide: false });
    W.box(4, 0.25, 3, 1.2, 0.5, 0.7, 'madera', { low: true });
    // cocina
    const fr = W.box(15.55, 0.95, 1.2, 0.7, 1.9, 0.8, 'blanco');
    W.door('puertaHeladera', 15.17, 1.2, 0.78, 'z', { type: 'heladera', side: -1, h: 1.86, y0: 0.02, thick: 0.06, inter: false });
    W.door('cajonCocina', 13.6, 0.68, 0.5, 'x', { type: 'cajon', side: 1, h: 0.16, y0: 0.7, thick: 0.4, inter: false });
    { const iman = W.sign(15.1, 1.4, 1.2, -PI / 2, 0.35, 0.25, ['Mi top 3:', 'Rumba', 'Surtidas', 'Block'], { bg: '#f5f0d0', fg: '#222', w: 128, h: 128, size: 20 }); const hg = W.doors.puertaHeladera.groups[0].g; W.root.updateMatrixWorld(true); hg.attach(iman); } // el imán viaja con la puerta
    W.box(12, 0.45, 0.4, 6, 0.9, 0.7, 'madera'); // mesada
    W.box(12, 0.4, 4, 2, 0.8, 1.2, 'madera', { low: true }); // mesa
    W.box(11.6, 0.86, 4, 0.25, 0.12, 0.15, 'rojo', { collide: false }); // papitas picantes
    const keys = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 4, 8), new THREE.MeshBasicMaterial({ color: 0xd8b84a })); keys.position.set(10.2, 0.95, 0.45); W.root.add(keys);
    // baño
    W.box(0.5, 0.4, 11.3, 0.5, 0.8, 0.6, 'blanco'); W.box(3.3, 0.8, 11.6, 0.6, 0.3, 0.4, 'blanco');
    const mirror = W.sign(3.3, 1.6, 11.88, PI, 0.6, 0.8, ' ', { bg: '#1a2328' });
    // pieza de Tahiel
    W.box(8.95, 0.25, 11.25, 2.1, 0.5, 1.4, 'colchon', { low: true }); // cama a lo ancho, contra la pared: queda paso libre a la mesa de luz
    W.box(4.45, 1.1, 11.4, 0.7, 2.2, 1.0, 'madera'); // placard de dos hojas
    W.door('placard', 4.84, 11.4, 0.96, 'z', { type: 'placard', side: 1, h: 2.1, y0: 0.05, label: 'Abrir el placard', face: 0.6 });
    W.add({ id: 'placardAdentro', kind: 'look', x: 5.2, z: 11.4, r: 1.2, label: 'Mirar adentro del placard', ev: 'look', text: 'Camperas, la mochila del colegio y, atrás de todo, una caja de zapatillas con fotos del grupo. En todas hay un espacio vacío, como si faltara alguien.', cond: ws => !!ws?.doors?.placard });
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
    W.inter.filter(i => i.kind === 'lever').forEach(i => { i.cond = ws => !ws.flags.trabas; });
    // interactivos
    W.add({ id: 'heladera', kind: 'look', host: true, x: 15.1, z: 1.2, r: 1.6, label: 'Abrir heladera', text: 'Un frasco de cheddar, medio sachet de mayonesa y un imán: "Mi top 3: Rumba, Surtidas, Block".' });
    W.add({ id: 'papitas', kind: 'look', x: 11.6, z: 4, r: 1.5, label: 'Mirar la mesa', text: 'Papitas picantes rojas. Alguien dejó el paquete abierto. Están todas mordidas a la mitad.' });
    W.add({ id: 'tele', kind: 'look', x: 7, z: 3.5, r: 1.8, label: 'Mirar la tele', text: 'El FIFA quedó en pausa. Maxi 3 - 0 Fran. El control está tibio.' });
    W.add({ id: 'espejo', kind: 'look', host: true, x: 3.3, z: 11.2, r: 1.3, label: 'Mirarte al espejo', text: 'Tu reflejo te mira. Parpadea medio segundo tarde.' });
    W.add({ id: 'linterna', kind: 'item', x: 9.6, z: 9.4, y: 0.6, r: 1.4, label: 'Agarrar linterna', mesh: lint });
    W.add({ id: 'llaves', kind: 'item', x: 10.2, z: 0.8, y: 0.95, r: 1.4, label: 'Agarrar llaves del patio', mesh: keys, cond: ws => ws.step >= 1 });
    W.hideSpot('cama', 8.95, 11.25, 'Meterte debajo de la cama', [8.95, 0.25, 11.25]);
    W.hideSpot('placard', 4.5, 11.0, 'Esconderte en el placard', [4.5, 1.5, 11.3]);
    // cargas: cargador en la mesa de luz, zapatilla abajo del escritorio, power bank en el cajón, cargador enchufado en el living, pilas del control
    W.enchufe('cargMesa', 9.95, 9.25, 0.62, 'el cargador de la mesa de luz');
    W.box(6.3, 0.4, 11.5, 1.3, 0.8, 0.6, 'madera', { low: true }); // escritorio
    W.enchufe('zapatilla', 6.3, 11.05, 0.12, 'la zapatilla abajo del escritorio', 5);
    W.powerbank('pbCocina', 13.6, 0.68, 0.8, 45, 'Abrir el cajón de los cubiertos (power bank)'); W.inter.find(i => i.id === 'pbCocina').opens = 'cajonCocina';
    W.enchufe('cargLiving', 0.25, 6.1, 0.35, 'el cargador enchufado del living');
    W.pila('pila1', 4, 3, 0.55, 'Sacarle las pilas al control remoto');
    // sólo por la cámara: la pared del living y las pisadas desde la puerta
    W.camText(0.12, 1.6, 3.6, Math.PI / 2, 3, 1.1, 'ya somos 5');
    W.footprints(4, 0.4, 7, 8.4, 16); W.pila('pila2', 15.3, 11.4, 1.0);
    // luces
    W.lamp(4, 3.5, { indoor: true, h: 2.75, color: 0xffd9a0, flicker: true, range: 7 });
    W.lamp(12, 3.5, { indoor: true, h: 2.75, color: 0xffd9a0, broken: true });
    W.lamp(8, 8, { indoor: true, h: 2.75, color: 0xffd9a0, flicker: true, range: 6, power: 0.6 });
    W.lamp(8, 26, { h: 5, color: 0xffa040, range: 14 }); // farol de la calle de atrás: con el portón abierto se ve la salida
    W.lamp(3, -5, { h: 5 }); W.lamp(19, -5, { h: 5, flicker: true }); W.lamp(13, 13.5, { indoor: true, h: 2.5, color: 0xff9a3c, range: 9 });
    // notas
    [[1, 1], [6.5, 6.5], [15, 6], [0.8, 9.6], [7.45, 11.6], [15.5, 9.6], [1, 13], [15, 21]].forEach(([x, z], i) => W.note(i, x, z));
    recuerdo(W, 'gorra', 9.0, 10.85, 0.55, { label: 'Agarrar la gorra negra de Tahiel (Recuerdo)' });
    W.zone({ id: 'salida', x0: 6, x1: 10, z0: 22.6, z1: 27, all: true });
    W.zone({ id: 'patio', x0: 0, x1: 16, z0: 12.5, z1: 22 });
    W.zone({ id: 'pasilloZ', x0: 0.5, x1: 15.5, z0: 7.3, z1: 8.7 });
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
    { obj: 'Salgan todos por el portón (sin olvidarse la gorra de Tahiel)', pin: [8, 24] },
  ],
  onStart(D) {
    D.flag('noflash', true);
    // sustos fuertes de esta partida: dónde aparece el "Fran" de espaldas y cuál es el segundo
    D.flag('s1loc', Math.random() < 0.5 ? 'pasilloZ' : 'patio'); D.flag('s2', Math.random() < 0.5 ? 'espejo' : 'placard');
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
      D.after(9, () => D.choice('c1_puerta', '"Fran" dice que está afuera. ¿Qué contestás?', [{ id: 'nadie', text: 'no abran a nadie' }, { id: 'fran', text: 'fran si estás acá adentro' }, { id: 'quien', text: '¿quién sos?' }]));
      D.after(24, () => D.players.benja.ctrl !== 'human' && D.msg({ as: 'benja', text: 'audio', audio: '0:09', clue: 'las llaves del patio las vi en la cocina, al lado de la mesada. Y no abran la puerta, jijo', real: true }));
      D.after(13, () => D.msg({ as: 'fran', fake: true, text: 'chicos no estoy enojado', edits: ['chicos no estoy', 'chicos estoy', 'chicos estoy afuera de tu casa'] }));
      D.after(20, () => D.say('fran', 'literal yo no edité nada'));
    }
    if (s === 2) {
      D.after(2, () => D.say('tahiel', 'las llaves del patio las dejé en la cocina, creo'));
      D.after(6, () => D.msg({ as: 'maxi', fake: true, text: 'audio', audio: '0:07', trap: true }));
      D.after(14, () => { const h = D.randomHuman(); if (h) D.call(h, { from: 'fran', clue: 'Fran, en la videollamada, susurra: "en la pared del living hay algo escrito. Miralo con la cámara del celu."' }); });
    }
    if (s === 3) {
      D.sfx('static', { v: 0.6 }); D.door('puerta', 1, null, { fast: true });
      D.msg({ as: 'grupo', text: 'ya entré', time: '3:33', distorted: true });
      D.after(1.5, () => D.chase(4, -1.5));
      D.after(3, () => D.say('maxi', 'BURRO CORRAN'));
    }
    if (s === 4) { D.say('benja', 'genio, salgan, salgan'); }
  },
  onAct(D, it, by) {
    if (it.id === 'linterna') { D.take('linterna'); D.checkpoint(8.2, 9.6, 'la linterna'); D.flag('noflash', false); D.toast('Encontraron la linterna. F / 🔦 para prenderla. Las pilas se gastan.'); if (D.ws.step < 2) D.setStep(2); return true; }
    if (it.id === 'llaves') { D.take('llaves'); D.flag('llaves', true); D.toast('Tienen las llaves del patio.'); D.checkpoint(11, 1.8, 'las llaves'); D.setStep(3); return true; }
    if (it.id === 'heladera') { D.door('puertaHeladera', true, by); D.after(4.5, () => D.door('puertaHeladera', 0)); }
    if (it.id === 'heladera') { if (once(D, 'scr_hel_' + by)) D.scare(by, { kind: 'heladera', post: it.text }); else D.toast(it.text, by); return true; }
    if (it.id === 'espejo') { if (D.ws.flags.s2 === 'espejo' && D.ws.step >= 2 && D.strong('espejo', by, { noCalm: true })) return true; if (once(D, 'scr_esp_' + by)) D.scare(by, { kind: 'espejo', delay: 1.4, pre: 'Tu reflejo te mira. Parpadea un segundo tarde.' }); else D.toast('Ahora tu reflejo hace todo bien. Demasiado bien.', by); return true; }
    if (it.kind === 'lever') return D.lever(it, by, ['trabaA', 'trabaB'], () => { D.flag('trabas', true); D.door('porton', true); D.sfx('door', { x: 8, z: 22 }); D.toast('¡Se abrió el portón!'); D.checkpoint(8, 20.3, 'el portón'); D.setStep(4); });
    return false;
  },
  onPlayer(D, what, by, x = {}) {
    // el placard: te escondés (o mirás adentro) y él ya está ahí
    if ((what === 'hide' || what === 'look') && /placard/i.test(x.spot || '') && D.ws.flags.s2 === 'placard' && D.ws.step >= 2) D.strong('placard', by, { warn: what === 'hide' ? 'scene' : undefined, noCalm: true });
  },
  onZone(D, id, by) {
    // "Fran" de espaldas en el pasillo (buscando las llaves) o en el patio (antes de salir)
    if (id === D.ws.flags.s1loc && D.ws.step >= (id === 'patio' ? 4 : 2) && D.canStrong('amigo') && once(D, 's1go')) D.after(Math.random() * 3, () => D.strong('amigo', by, { who: 'fran', loc: 'la cocina' }));
    if (id === 'salida' && D.ws.step >= 4 && needRec(D, 'gorra', by, 'Falta algo. La gorra negra de Tahiel quedó en su pieza: es un Recuerdo y sin ella no se puede seguir.')) D.end(); },
  onChoice(D, id, opt, by) {
    if (id !== 'c1_puerta') return;
    // el que le preguntó quién era le llamó la atención: el Quinto lo va a buscar primero en las persecuciones
    if (opt === 'quien') { D.story.target = by; D.after(2, () => D.msg({ as: 'grupo', text: `el quinto. y vos me caés bien, ${by}`, time: '3:33', distorted: true })); }
    if (opt === 'fran') D.after(2, () => D.msg({ as: 'fran', fake: true, text: 'si, estoy adentro. al lado tuyo' }));
    if (opt === 'nadie') D.after(2, () => D.say('maxi', 'ESO, NO ABRAN A NADIE'));
  },
  onRecuerdo(D) { D.after(1, () => D.say('tahiel', '¿mi gorra? JAJSJSJS ¿por qué brilla?')); },
};
export default C1;
