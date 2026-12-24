// scaredir.js — director de sustos (sólo anfitrión).
// Reglas: máximo 2 sustos FUERTES por capítulo y ninguno se repite en la partida.
// Cada fuerte elige cómo se avisa: silencio total, un sonido normal que se corta, o (1 o 2 veces en todo el
// juego) sin ningún aviso. A veces hay "falsa calma": la tensión sube, no pasa nada, y llega 10 s después.
// En online casi todos los fuertes los ve UN solo jugador (así los demás no le creen).
// Entre susto y susto hay momentos de tensión sin susto (unos 3 por cada fuerte).
import { CHAR_ORDER } from './data.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];

// momentos de tensión (sin cara) que puede haber en cada capítulo
const TENSION = {
  1: ['techo', 'pieza', 'escribiendo', 'corte', 'sombra', 'silencio', 'puerta'],
  2: ['escribiendo', 'sombra', 'corte', 'perros', 'silencio', 'pasos'],
  3: ['escribiendo', 'pieza', 'corte', 'sombra', 'silencio', 'puerta'],
  4: ['escribiendo', 'pasos', 'corte', 'sombra', 'silencio', 'techo'],
  5: ['escribiendo', 'pasos', 'corte', 'sombra', 'silencio'],
  6: ['escribiendo', 'pasos', 'perros', 'sombra', 'silencio', 'corte'],
};

export class ScareDirector {
  constructor(G) { this.G = G; this.reset(1); }
  reset(n) { this.n = n; this.count = 0; this.tensT = rnd(25, 40); this.pending = 0; }
  get story() { const s = this.G.story; s.scares = s.scares || { used: [], nowarnLeft: Math.random() < 0.5 ? 1 : 2, total: 0 }; return s.scares; }
  can(kind) { return this.count < 2 && !this.story.used.includes(kind); }
  // cómo se avisa este susto ('scene' = la escena misma es la preparación: no se suma aviso)
  warn(kind, forced) {
    const st = this.story;
    if (forced) return forced;
    // sin aviso: 1 o 2 en todo el juego; si llegamos al final sin usarlo, se fuerza en el 5 o el 6
    const late = this.n >= 5 && st.nowarnLeft > 0 && st.nowarnLeft >= (7 - this.n);
    if (st.nowarnLeft > 0 && (Math.random() < 0.18 || late)) { st.nowarnLeft--; return 'none'; }
    return Math.random() < 0.55 ? 'silence' : 'cut';
  }
  // un jugador solo: el que está más lejos de los demás (si es online), o el que se indique
  lonely() {
    const G = this.G, hs = CHAR_ORDER.filter(c => G.players[c].ctrl === 'human' && !G.players[c].ghost);
    if (!hs.length) return null; if (hs.length === 1) return hs[0];
    const iso = c => Math.min(...hs.filter(o => o !== c).map(o => Math.hypot(G.players[o].x - G.players[c].x, G.players[o].z - G.players[c].z)));
    return hs.sort((a, b) => iso(b) - iso(a))[0];
  }
  // dispara un susto fuerte. to: id de personaje, 'all' o null (= el que está más solo)
  strong(kind, to, o = {}) {
    if (!this.can(kind)) return false;
    // nunca en el medio de una persecución: se reintenta en unos segundos
    if (this.G.brain?.state === 'chase' && !o.anyway) { if ((o.tries = (o.tries || 0) + 1) < 12) this.G.D.after(6, () => this.strong(kind, to, o)); return false; }
    const G = this.G, target = to === 'all' ? 'all' : (to || this.lonely()); if (!target) return false;
    this.count++; this.story.used.push(kind); this.story.total++; G.wsDirty = true;
    const warn = this.warn(kind, o.warn), calm = warn !== 'none' && warn !== 'scene' && !o.noCalm && Math.random() < 0.3;
    G.emitEv({ ...o, k: 'scr', strong: true, kind, warn, calm, to: target === 'all' ? undefined : target });
    this.tensT = rnd(30, 45); // la próxima tensión, lejos de éste
    return true;
  }
  // momento de tensión sin susto
  tension(to, kind) {
    const G = this.G, h = to || this.pickHuman(); if (!h) return;
    const p = G.players[h], a = Math.random() * Math.PI * 2, d = rnd(6, 11);
    G.emitEv({ k: 'tens', kind: kind || pick(TENSION[this.n] || TENSION[1]), to: h, x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d });
  }
  pickHuman() { const G = this.G, hs = CHAR_ORDER.filter(c => G.players[c].ctrl === 'human' && !G.players[c].ghost); return hs.length ? pick(hs) : null; }
  update(dt) {
    const G = this.G; if (G.ws?.flags?.ending) return;
    this.tensT -= dt;
    if (this.tensT <= 0) { this.tensT = rnd(28, 55); this.tension(); }
  }
}
