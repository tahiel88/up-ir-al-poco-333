// barrio.js — Capítulo 2 "EL BARRIO": calles de Laferrere, la plaza y el cruce de la Ruta 21.
import * as THREE from 'three';
import { textTex } from '../util.js';
import { PI, once, street, houseRow, block, shop, busShelter, bus } from './helpers.js';

const C2 = {
  n: 2, title: 'EL BARRIO', sub: 'Laferrere, La Matanza — calles y Ruta 21',
  build(W) {
    W.floor(-64, -64, 80, 64, 'tierra', 'tierra', -0.02);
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
    W.enchufe('enchKiosco', -18, -11.6, 1.05, 'el enchufe del mostrador del kiosco');
    W.powerbank('pbKiosco', -24.3, -12.8, 1.2, 40, 'Agarrar power bank de la góndola');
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
    // RUTA 21 (Av. Luro / Cristianía en la vida real; acá sólo "Ruta 21"): cuatro carriles y el cíber del otro lado
    W.floor(56, -64, 70, 64, 'asfalto', 'asfalto', 0.006);
    for (let z = -62; z < 64; z += 6) { W.box(60, 0.012, z, 0.15, 0.01, 3, 'blanco', { collide: false }); W.box(66, 0.012, z, 0.15, 0.01, 3, 'blanco', { collide: false }); }
    W.box(63, 0.12, 0, 0.6, 0.24, 128, 'cordon', { collide: false }); // cantero central bajito
    W.floor(70, -64, 74, 64, 'vereda', 'baldosa', 0.01);
    W.sign(55.5, 2.6, -8, PI / 2, 2.4, 0.6, 'RUTA 21', { bg: '#1a4a8a', fg: '#fff', size: 40, bold: true, w: 256, h: 64, double: true });
    // semáforos que titilan en amarillo
    W.semaforos = [];
    for (const [x, z] of [[55.6, 6.5], [70.4, -6.5]]) { W.cyl(x, 1.6, z, 0.06, 3.2, 'metal', { collide: true }); W.box(x, 3.4, z, 0.3, 0.7, 0.3, 'negro', { collide: false }); W.semaforos.push(W.lamp(x, z, { indoor: true, h: 3.45, color: 0xffb000, range: 6, power: 0.7, flicker: true })); }
    // botón del semáforo peatonal: mientras alguien lo aprieta (o 5 s después), los camiones frenan
    W.cyl(55.3, 0.6, -3, 0.05, 1.2, 'metal', { collide: true }); W.box(55.3, 1.25, -3, 0.18, 0.28, 0.14, 'amarillo', { collide: false });
    W.add({ id: 'pulsador', kind: 'item', x: 55, z: -3, r: 1.6, label: 'Apretar el botón del semáforo peatonal (alguien tiene que quedarse)' });
    W.add({ id: 'bondi', kind: 'item', x: 20, z: 4.3, r: 2.4, label: 'Subirte al 333 (no lo maneja nadie)', cond: ws => !!ws.flags.bondi });
    // el cíber, del otro lado de la ruta
    W.house(78, 0, 12, 8, { ry: -PI / 2, open: true, mat: 'revoqueR' });
    W.sign(73.9, 3.4, 0, -PI / 2, 5, 0.6, 'CIBER "EL PIBE"', { bg: '#101830', fg: '#6cf', size: 40, w: 512, h: 64 });
    W.box(73.98, 1.1, 0, 0.05, 2.2, 1.6, 'negro', { collide: false });
    W.lamp(72.5, 0, { h: 3.2, color: 0xbfe0ff, indoor: true, flicker: true, range: 7 });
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
        W.lamp(20, 20, { h: 6 }); W.lamp(28, 26, { h: 6, broken: true }); W.lamp(12, 28, { h: 5, flicker: true });
    // cables entre postes
    for (let x = -58; x < 50; x += 15) W.cable(x, 5.4, (x / 15) % 2 ? 6.2 : -6.2, x + 15, 5.4, -((x / 15) % 2 ? 6.2 : -6.2));
    // notas
    [[-40, -28], [-21, -13.4], [14, -6], [0, -30], [24, 24], [8, 31], [20, 7.5]].forEach(([x, z], i) => W.note(8 + i, x, z));
    // límites del mapa
    W.colliders.push({ x0: -70, x1: -64, z0: -70, z1: 70 }, { x0: 74, x1: 80, z0: -70, z1: -5 }, { x0: 74, x1: 80, z0: 5, z1: 70 }, { x0: -70, x1: 80, z0: -70, z1: -64 }, { x0: -70, x1: 80, z0: 64, z1: 70 });
    // zonas
    W.zone({ id: 'kiosco', x0: -26, x1: -16, z0: -7, z1: -2 });
    W.zone({ id: 'plaza', x0: 8, x1: 32, z0: 8, z1: 30 });
    W.zone({ id: 'ruta', x0: 56.5, x1: 69.5, z0: -20, z1: 20 });
    W.zone({ id: 'ciber', x0: 70.5, x1: 73.8, z0: -3, z1: 3, all: true });
    W.zone({ id: 'parada', x0: 15, x1: 25, z0: 3, z1: 9 });
    return {
      spawns: [[-40, -27, PI], [-38.6, -26, PI], [-41.5, -25.5, PI], [-39.5, -24.5, PI]], respawn: [-40, -25],
      nodes: (() => { const n = []; for (const x of [-40, 0, 40]) for (const z of [-56, -40, -22, 0, 22, 40, 56]) n.push([x, z]); for (const x of [-56, -20, 20, 50]) for (const z of [-40, 0, 40]) n.push([x, z]); n.push([20, 20], [12, 12], [28, 12], [63, 0], [63, -15], [63, 15], [72, 0]); return n; })(),
      fog: [2, 30], ambient: 0.4, dog: true,
    };
  },
  steps: [
    { obj: 'Caminen hasta el kiosco 24 horas de la avenida', pin: [-21, -6] },
    { obj: 'El kiosco tiene la luz prendida y la persiana baja. Levantala', pin: [-21, -7] },
    { obj: 'Benja mandó una ubicación… ¿la mandó Benja? Vayan a la plaza', pin: [20, 20] },
    { obj: 'Crucen la Ruta 21: el cíber está del otro lado', pin: [72, 0] },
  ],
  onStart(D) {
    D.flag('noflash', false); C2.onStart2(D);
    D.after(2, () => D.say('benja', 'te mando la ubicación del kiosco, jijo'));
    D.after(4, () => D.sfx('dog', { x: -10, z: -50 }));
    D.every(9, () => { if (D.brain.state === 'off' || D.quintoMinDist() > 30) D.sfx('dog', { x: (Math.random() - 0.5) * 120, z: (Math.random() - 0.5) * 120 }); });
    D.after(6, () => D.msg({ as: 'grupo', text: 'los veo desde acá', time: '3:33', distorted: true }));
  },
  onStep(D, s) {
    // la foto que se agranda sola: llega en algún momento del recorrido (distinto cada partida)
    if (s === 1) D.after(15 + Math.random() * 45, () => D.ws.step < 3 && D.strong('foto', null));
    if (s === 2) {
      D.msg({ as: 'benja', fake: true, text: '📍 Ubicación: Plaza. vengan rápido' }); D.fakePin(-40, 40); D.fakePin(30, -40);
      D.after(2.5, () => D.say('benja', 'yo no mandé nada, forro. ¿Quién tiene mi celu?'));
      D.after(5, () => { D.ev({ k: 'bus' }); D.sfx('bus'); });
      D.after(8, () => D.enemyOn(-40, -2, 'patrol'));
      D.after(9, () => D.msg({ as: 'grupo', text: 'jajaja', time: '3:33', distorted: true }));
    }
    if (s === 3) {
      D.say('maxi', 'AMIGO ODIO ESTE BARRIO, VAMOS AL CÍBER');
      D.after(4, () => D.choice('c2_cruce', 'Los camiones de la Ruta 21 no frenan. En la parada está el 333 con el cartel "3:33". ¿Cómo cruzan?', [{ id: 'ruta', text: 'crucemos la ruta con el semáforo' }, { id: 'bondi', text: 'subámonos al 333' }], { timeout: 25 }));
      D.after(16, () => D.chase(-40, 0));
      D.after(3, () => D.msg({ as: 'grupo', text: 'los espero en el cíber', time: '3:33', distorted: true }));
    }
  },
  // camiones sin conductor, con las luces altas: el anfitrión los simula y avisa a todos
  onStart2(D) {
    C2.trucks = []; C2.nextTruck = 0; C2.presser = null;
    D.every(0.1, () => {
      const now = D.time, f = D.ws.flags;
      if (f.cruce && now > f.cruceHold && !C2.holding(D)) { D.flag('cruce', false); D.ev({ k: 'cruce', on: false }); }
      if (!f.cruce && now > (C2.nextTruck || 4)) {
        C2.nextTruck = now + 2.2 + Math.random() * 2.4; const dir = Math.random() < 0.5 ? 1 : -1, x = dir > 0 ? 58 + Math.random() * 3 : 65 + Math.random() * 3;
        C2.trucks.push({ x, dir, t0: now }); D.ev({ k: 'truck', x, dir });
      }
      C2.trucks = C2.trucks.filter(t => now - t.t0 < 5.5);
      for (const t of C2.trucks) {
        const z = t.dir * (-70 + (now - t.t0) * 26);
        for (const c of Object.keys(D.players)) {
          const p = D.players[c]; if (p.ghost || Math.abs(p.x - t.x) > 1.9 || Math.abs(p.z - z) > 4) continue;
          if (D.time < (D.ws.flags['hit' + c] || 0)) continue; D.ws.flags['hit' + c] = D.time + 3;
          D.tp(c, 54, p.z); D.ev({ k: 'sanity', to: c, v: 20 }); D.toast('Un camión pasó rozándote con las luces altas. No había nadie manejando.', c); D.sfx('truck', { x: t.x, z });
        }
      }
    });
  },
  holding(D) { const p = D.players[C2.presser]; return p && !p.ghost && Math.hypot(p.x - 55, p.z + 3) < 2.5; },
  onChoice(D, id, opt) {
    if (id !== 'c2_cruce') return;
    if (opt === 'bondi') { D.flag('bondi', true); D.ev({ k: 'bondi', on: true }); D.say('benja', 'jijo, ¿el 333? ese ramal no existe, genio'); }
    else D.say('fran', 'literal alguien tiene que quedarse apretando el botón');
  },
  onEv(G, e) {
    const W = G.world;
    if (e.k === 'truck') {
      const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.2, 9), W.M.chapa); body.position.y = 1.9; g.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 2), W.M.rojo); cab.position.set(0, 1.5, 5.4 * e.dir); g.add(cab);
      const hm = new THREE.MeshBasicMaterial({ color: 0xffffee }), beam = new THREE.MeshBasicMaterial({ color: 0xfff4cc, transparent: true, opacity: 0.03, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      for (const sx of [-0.8, 0.8]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.1), hm); h.position.set(sx, 1, 6.45 * e.dir); g.add(h); }
      const cone = new THREE.Mesh(new THREE.ConeGeometry(3.5, 22, 12, 1, true), beam); cone.rotation.x = e.dir > 0 ? -PI / 2 : PI / 2; cone.position.set(0, 1.2, 6.45 * e.dir + 11 * e.dir); g.add(cone);
      g.position.set(e.x, 0, -70 * e.dir); W.root.add(g); let t = 0;
      if (Math.abs(G.me.x - e.x) < 30) G.playSfx({ name: 'truck', x: e.x, z: G.me.z });
      G.fx.push({ update(dt) { t += dt; g.position.z = e.dir * (-70 + t * 26); if (t > 5.5) { W.root.remove(g); return false; } } });
    }
    if (e.k === 'cruce') W.semaforos?.forEach(l => { const c = e.on ? 0xff2020 : 0xffb000; l.color.setHex(c); l.bulb.material.color.setHex(c); l.flicker = !e.on; });
    if (e.k === 'bondi') {
      const b = W.bus; if (!b) return; b.visible = true; let t = 0;
      W.busSign = W.busSign || (() => { const s = W.sign(0, 2.7, 0, 0, 2, 0.5, '333 · 3:33', { bg: '#000', fg: '#ff9000', size: 40, w: 256, h: 64 }); W.root.remove(s); s.position.set(5.6, 2.6, 0); s.rotation.y = PI / 2; b.add(s); return s; })();
      G.fx.push({ update(dt) { t += dt; b.position.set(Math.min(14, -75 + t * 22), 0, 2.5); return t < 5; } });
    }
  },
  onAct(D, it, by, extra) {
    if (it.id === 'pulsador') {
      C2.presser = by; D.flag('cruceHold', D.time + 5); if (!D.ws.flags.cruce) { D.flag('cruce', true); D.ev({ k: 'cruce', on: true }); D.sfx('locked', { x: 55, z: -3 }); }
      D.toast('El semáforo se pone en rojo. Los camiones frenan mientras te quedes acá (y 5 s más). ¡Que crucen los demás!', by);
      const ai = D.nearestAI(55, -3); if (ai && ai !== by) D.say(ai, 'dale, cruzo');
      return true;
    }
    if (it.id === 'bondi') {
      if (once(D, 'bondiScare')) D.scare(by, { kind: 'bondi', delay: 0.6, pre: 'Subís. Todos los asientos están ocupados por la misma persona.' });
      D.after(2.2, () => { D.tp(by, 72, 1.5 + Math.random()); D.toast('El 333 te dejó del otro lado de la ruta. No paró en ninguna otra parada.', by); });
      return true;
    }
    if (it.id === 'persiana') { if (once(D, 'persiana')) { D.scare(by, { kind: 'persiana', fake: true }); D.door('persiana', true); D.after(1, () => D.setStep(2)); } return true; }
    if (it.id === 'tvBar') { D.ev({ k: 'tvbar' }); D.toast(it.text, by); D.after(1.5, () => D.say('benja', '17 ahora 💀', { force: true, x: 14, z: -10 })); return true; }
    return false;
  },
  onZone(D, id, by) {
    if (id === 'kiosco' && D.ws.step === 0) D.setStep(1);
    if (id === 'plaza' && D.ws.step === 2) { D.setStep(3); if (once(D, 'hamaca')) { D.scare(by, { kind: 'hamaca', delay: 2.2, pre: 'Las hamacas se mueven solas. Las dos. Al mismo ritmo.' }); D.after(9 + Math.random() * 8, () => D.strong('camara', by)); } }
    if (id === 'parada' && once(D, 'parada')) { D.ev({ k: 'bus' }); D.sfx('bus'); }
    if (id === 'ruta' && D.ws.step === 3 && once(D, 'ruta')) D.sfx('bus');
    if (id === 'ciber' && D.ws.step === 3) D.end();
  },
};
export default C2;
