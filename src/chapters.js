// chapters.js — índice de los 6 capítulos. Cada capítulo vive en src/chapters/<lugar>.js:
// build(W) arma el mapa y devuelve config; steps = objetivos; onStart/onStep/onAct/onZone/
// onPhone/onName reciben el "director" D (ver game.js) y los ejecuta sólo el anfitrión.
// onEv(G, e) recibe eventos propios del capítulo en todos los clientes.
import C1 from './chapters/casa.js';
import C2 from './chapters/barrio.js';
import C3 from './chapters/ciber.js';
import C4 from './chapters/estadio.js';
import C5 from './chapters/estacion.js';
import C6 from './chapters/reserva.js';

export const CHAPTERS = [C1, C2, C3, C4, C5, C6];
