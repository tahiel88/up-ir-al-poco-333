// audio.js — todo el sonido sintetizado con Web Audio API (sin archivos).
let ctx = null, master, sfx, amb, hb, noiseBuf;
let listener = { x: 0, z: 0, ry: 0 };
let droneNodes = null, rainNodes = null, heartTimer = 0, heartRate = 0;
let staticGain = null;

export const Audio = {
  get ctx() { return ctx; },
  init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    // limitador final: ningún susto pasa de un volumen seguro
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15; lim.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(lim);
    // compresor para que los screamers no saturen feo
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6;
    comp.connect(master);
    sfx = ctx.createGain(); sfx.connect(comp);
    amb = ctx.createGain(); amb.gain.value = 0.7; amb.connect(comp);
    hb = ctx.createGain(); hb.gain.value = 1; hb.connect(comp); // latidos: siguen sonando cuando se apaga todo lo demás
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // canal de estática continuo (sube cuando el Quinto está cerca)
    const n = this.noise(true); staticGain = ctx.createGain(); staticGain.gain.value = 0;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    n.connect(hp); hp.connect(staticGain); staticGain.connect(amb); n.start();
  },
  setVolume(v) { if (master) master.gain.value = v; },
  setListener(x, z, ry) { listener.x = x; listener.z = z; listener.ry = ry; },
  out() { return sfx; },

  noise(loop = false) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = loop;
    if (!loop) s.loopStart = 0; return s;
  },

  // Devuelve un nodo de entrada posicionado (paneo estéreo + atenuación).
  spatial(x, z, maxDist = 40, base = 1) {
    const g = ctx.createGain(); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (x === undefined) { g.gain.value = base; g.connect(sfx); return g; }
    const dx = x - listener.x, dz = z - listener.z; const dist = Math.hypot(dx, dz);
    const vol = base * Math.max(0, 1 - dist / maxDist) ** 1.6;
    g.gain.value = vol;
    if (p) {
      // derecha de la cámara = (cos ry, -sin ry) con forward (-sin ry, -cos ry)
      const rx = Math.cos(listener.ry), rz = -Math.sin(listener.ry);
      p.pan.value = Math.max(-1, Math.min(1, (dx * rx + dz * rz) / (dist + 0.001)));
      g.connect(p); p.connect(sfx);
    } else g.connect(sfx);
    return g;
  },

  env(node, t0, a, peak, dur) {
    peak = Math.max(peak, 0.0002);
    node.gain.setValueAtTime(0.0001, t0);
    node.gain.exponentialRampToValueAtTime(peak, t0 + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  },

  tone(freq, dur, type = 'sine', vol = 0.3, x, z, delay = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + delay; const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain(); this.env(g, t, 0.01, vol, dur); o.connect(g); g.connect(this.spatial(x, z));
    o.start(t); o.stop(t + dur + 0.05); return o;
  },

  burst(dur, filterType, freq, vol, x, z, delay = 0, q = 1) {
    if (!ctx) return;
    const t = ctx.currentTime + delay; const n = this.noise(); const f = ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain();
    this.env(g, t, 0.005, vol, dur); n.connect(f); f.connect(g); g.connect(this.spatial(x, z));
    n.start(t, Math.random()); n.stop(t + dur + 0.05);
  },

  // ---------- ambientes ----------
  startDrone() {
    if (!ctx || droneNodes) return;
    const g = ctx.createGain(); g.gain.value = 0.18; g.connect(amb);
    const o1 = ctx.createOscillator(); o1.frequency.value = 43; o1.type = 'sawtooth';
    const o2 = ctx.createOscillator(); o2.frequency.value = 43.7; o2.type = 'sine';
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 60;
    lfo.connect(lg); lg.connect(lp.frequency);
    o1.connect(lp); o2.connect(lp); lp.connect(g);
    const n = this.noise(true); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 0.6;
    const ng = ctx.createGain(); ng.gain.value = 0.05; n.connect(bp); bp.connect(ng); ng.connect(g);
    [o1, o2, lfo, n].forEach(s => s.start());
    droneNodes = { g, stop: () => { [o1, o2, lfo, n].forEach(s => s.stop()); g.disconnect(); } };
  },
  stopDrone() { if (droneNodes) { droneNodes.stop(); droneNodes = null; } },
  setStatic(v) { if (staticGain) staticGain.gain.setTargetAtTime(v, ctx.currentTime, 0.2); },

  startRain() {
    if (!ctx || rainNodes) return;
    const g = ctx.createGain(); g.gain.value = 0.25; g.connect(amb);
    const n = this.noise(true); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    n.connect(hp); hp.connect(lp); lp.connect(g); n.start();
    const n2 = this.noise(true); const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 400;
    const g2 = ctx.createGain(); g2.gain.value = 0.5; n2.connect(lp2); lp2.connect(g2); g2.connect(g); n2.start();
    rainNodes = { stop: () => { n.stop(); n2.stop(); g.disconnect(); } };
  },
  stopRain() { if (rainNodes) { rainNodes.stop(); rainNodes = null; } },

  // latidos: rate 0 = apagado, 1 = rápido
  beat(f, d, v, delay) { if (!ctx) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); this.env(g, t, 0.01, v, d); o.connect(g); g.connect(hb); o.start(t); o.stop(t + d + 0.05); },
  // anticipación: el ambiente se apaga casi del todo (quedan los latidos)
  duck(on, secs = 0.8) { if (!ctx) return; const t = ctx.currentTime; for (const n of [sfx, amb]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(on ? 0.06 : n === amb ? 0.7 : 1, t, secs / 3); } },
  // después del susto: silencio total un segundo
  silence(secs = 1) { if (!ctx) return; const t = ctx.currentTime, v = master.gain.value || 0.8; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0, t); master.gain.setValueAtTime(0, t + secs); master.gain.linearRampToValueAtTime(v, t + secs + 0.4); },
  // respiración húmeda: aire filtrado con un gorgoteo, del lado donde está
  breath(x, z) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const [d0, len, f] of [[0, 1.1, 520], [1.3, 1.4, 380]]) {
      const n = this.noise(), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.4;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + d0); g.gain.exponentialRampToValueAtTime(0.32, t + d0 + len * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + d0 + len);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 9 + Math.random() * 5; lg.gain.value = 0.12; lfo.connect(lg); lg.connect(g.gain);
      n.connect(bp); bp.connect(g); g.connect(this.spatial(x, z, 12, 1.1)); n.start(t + d0, Math.random()); n.stop(t + d0 + len + 0.05); lfo.start(t + d0); lfo.stop(t + d0 + len);
    }
  },
  // pasos en el techo: golpes sordos y lentos arriba tuyo
  roofSteps(n = 5) { for (let i = 0; i < n; i++) { const d = i * (0.55 + Math.random() * 0.1); this.tone(52, 0.16, 'sine', 0.5, undefined, undefined, d); this.burst(0.06, 'lowpass', 260, 0.35, undefined, undefined, d); } },
  // risa de Tahiel (JAJSJSJS) deformada: sílabas cortadas que bajan de tono
  laughWarped(delay = 0, vol = 0.5) {
    if (!ctx) return;
    for (let i = 0; i < 8; i++) {
      const t = ctx.currentTime + delay + i * 0.11, o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(420 - i * 28 + Math.random() * 40, t); o.frequency.exponentialRampToValueAtTime(150 - i * 8, t + 0.09);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = i % 2 ? 2600 : 900; f.Q.value = 3;
      const g = ctx.createGain(); this.env(g, t, 0.005, vol, 0.1); o.connect(f); f.connect(g); g.connect(sfx); o.start(t); o.stop(t + 0.12);
      if (i % 2) this.burst(0.06, 'highpass', 4000, vol * 0.5, undefined, undefined, delay + i * 0.11);
    }
  },
  // "BURRO" de Maxi, estirado y desafinado: dos sílabas con formantes
  burroWarped(delay = 0, vol = 0.6) {
    if (!ctx) return;
    [[0, 0.22, 180, 700], [0.24, 0.5, 150, 520]].forEach(([d, len, f0, form]) => {
      const t = ctx.currentTime + delay + d, o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 0.55, t + len);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = form; f.Q.value = 4;
      const ws = ctx.createWaveShaper(); ws.curve = distCurve(60);
      const g = ctx.createGain(); this.env(g, t, 0.01, vol, len); o.connect(ws); ws.connect(f); f.connect(g); g.connect(sfx); o.start(t); o.stop(t + len + 0.05);
    });
    this.burst(0.05, 'bandpass', 1800, vol * 0.6, undefined, undefined, delay); // la "b"
  },
  heartbeat(rate, dt) {
    heartRate = rate; if (!ctx || rate <= 0.05) return;
    heartTimer -= dt;
    if (heartTimer <= 0) {
      heartTimer = 1.1 - rate * 0.65;
      const v = 0.25 + rate * 0.5;
      this.beat(55, 0.12, v, 0); this.beat(48, 0.14, v * 0.8, 0.18);
    }
  },

  // ---------- efectos ----------
  footstep(surface, x, z, vol = 0.25) {
    if (surface === 'tierra') this.burst(0.09, 'lowpass', 500, vol * 1.3, x, z);
    else if (surface === 'baldosa') { this.burst(0.05, 'highpass', 2500, vol, x, z); this.tone(900, 0.03, 'triangle', vol * 0.2, x, z); }
    else if (surface === 'pasto') this.burst(0.12, 'bandpass', 3000, vol * 0.6, x, z, 0, 0.5);
    else if (surface === 'agua') { this.burst(0.15, 'bandpass', 1200, vol * 1.2, x, z, 0, 2); }
    else this.burst(0.07, 'bandpass', 1400, vol, x, z, 0, 0.8); // asfalto
  },
  knock(n = 3, x, z) {
    for (let i = 0; i < n; i++) {
      const d = i * 0.28 + Math.random() * 0.05;
      this.tone(70, 0.18, 'sine', 0.9, x, z, d); this.burst(0.05, 'lowpass', 900, 0.6, x, z, d);
    }
  },
  dogBark(x, z, count = 3) {
    if (!ctx) return;
    for (let i = 0; i < count; i++) {
      const t = ctx.currentTime + i * (0.32 + Math.random() * 0.15);
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(520 + Math.random() * 80, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.15);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
      const g = ctx.createGain(); this.env(g, t, 0.01, 0.35, 0.18);
      o.connect(f); f.connect(g); g.connect(this.spatial(x, z, 120)); o.start(t); o.stop(t + 0.25);
    }
  },
  // ---------- puertas ----------
  doorHandle(x, z, p = 1, kind) {
    const f = kind === 'metal' ? 2600 : 1700;
    this.burst(0.03, 'bandpass', f * p, 0.35, x, z, 0, 6); this.burst(0.04, 'bandpass', f * 0.7 * p, 0.3, x, z, 0.09, 6);
  },
  // crujido de bisagra: "stick-slip", un tren de pulsos por un filtro resonante que se desafina
  doorCreak(x, z, p = 1, dur = 0.8, kind) {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sawtooth';
    const base = (kind === 'gate' ? 18 : kind === 'metal' ? 34 : 26) * p;
    o.frequency.setValueAtTime(base, t);
    for (let i = 1; i <= 6; i++) o.frequency.linearRampToValueAtTime(base * (0.7 + Math.random() * 0.8), t + dur * i / 6);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = kind === 'metal' ? 14 : 8;
    const fc = (kind === 'metal' ? 1500 : kind === 'gate' ? 420 : 760) * p;
    bp.frequency.setValueAtTime(fc, t); bp.frequency.linearRampToValueAtTime(fc * (1.25 + Math.random() * 0.3), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.06);
    g.gain.setValueAtTime(0.5, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); bp.connect(g); g.connect(this.spatial(x, z, 30)); o.start(t); o.stop(t + dur + 0.05);
  },
  doorThud(x, z, p = 1, v = 0.5, delay = 0, kind) {
    this.tone(70 * p, 0.22, 'sine', v, x, z, delay); this.burst(0.08, 'lowpass', 700 * p, v * 0.8, x, z, delay);
    if (kind === 'metal') { this.tone(310 * p, 0.6, 'triangle', v * 0.25, x, z, delay); this.tone(467 * p, 0.5, 'triangle', v * 0.15, x, z, delay); }
    if (v > 0.8) this.burst(0.35, 'bandpass', 220, v * 0.4, x, z, delay + 0.03, 1); // portazo: retumba
  },
  doorRattle(x, z, p = 1, kind) {
    for (let i = 0; i < 5; i++) { const d = i * 0.07 + Math.random() * 0.02; this.burst(0.03, 'bandpass', (kind === 'metal' || kind === 'slide' ? 2400 : 1400) * p, 0.3, x, z, d, 5); }
    this.tone(90 * p, 0.12, 'sine', 0.25, x, z, 0.05);
  },
  doorSlide(x, z, p = 1) { for (let i = 0; i < 9; i++) this.burst(0.05, 'bandpass', 1800 * p + Math.random() * 600, 0.18, x, z, i * 0.08, 4); this.tone(160 * p, 0.2, 'square', 0.06, x, z, 0.75); },
  doorRoll(x, z, p = 1, up = true) { for (let i = 0; i < 14; i++) this.burst(0.025, 'bandpass', (up ? 900 + i * 40 : 1500 - i * 40) * p, 0.22, x, z, i * 0.06, 6); },
  doorRatchet(x, z, p = 1) { for (let i = 0; i < 4; i++) this.burst(0.02, 'highpass', 3000 * p, 0.3, x, z, i * 0.12); this.tone(1200 * p, 0.05, 'square', 0.05, x, z, 0.5); },
  doorDrawer(x, z, p = 1) { this.burst(0.4, 'bandpass', 600 * p, 0.25, x, z, 0, 2); this.burst(0.06, 'bandpass', 2400, 0.2, x, z, 0.38, 3); },
  fridgePop(x, z) { this.burst(0.06, 'lowpass', 400, 0.4, x, z); this.tone(55, 1.2, 'sawtooth', 0.04, x, z, 0.1); },
  howl(x, z) {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(380, t); o.frequency.linearRampToValueAtTime(620, t + 0.8); o.frequency.linearRampToValueAtTime(560, t + 2.2); o.frequency.linearRampToValueAtTime(300, t + 3);
    const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5; vg.gain.value = 12; v.connect(vg); vg.connect(o.frequency);
    const g = ctx.createGain(); this.env(g, t, 0.4, 0.18, 3); o.connect(g); g.connect(this.spatial(x, z, 140)); o.start(t); v.start(t); o.stop(t + 3.1); v.stop(t + 3.1);
  },
  drip(x, z, n = 6) { for (let i = 0; i < n; i++) { const d = i * (0.5 + Math.random() * 0.4); this.tone(1400 + Math.random() * 500, 0.06, 'sine', 0.12, x, z, d); } },
  // hinchada fantasma: muchas voces graves con un canto que se corta de golpe
  crowd(dur = 5) {
    if (!ctx) return;
    const t = ctx.currentTime, n = this.noise(true), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 1.2); g.gain.setValueAtTime(0.5, t + dur); g.gain.setValueAtTime(0.0001, t + dur + 0.02);
    n.connect(bp); bp.connect(g); g.connect(sfx); n.start(t); n.stop(t + dur + 0.1);
    for (let i = 0; i < dur * 2; i++) { const f = [220, 247, 262, 247][i % 4]; for (const k of [1, 1.01, 0.5]) this.tone(f * k, 0.42, 'sawtooth', 0.035, undefined, undefined, 0.6 + i * 0.5); }
  },
  truck(x, z) {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
    o.connect(lp); lp.connect(g); g.connect(this.spatial(x, z, 80, 1.2)); o.start(t); o.stop(t + 3.5);
  },
  // cumbia bajita de un vecino: bajo y güiro
  cumbia(x, z, dur = 8) {
    if (!ctx) return;
    const bass = [98, 98, 131, 123], st = 0.4;
    for (let i = 0; i < dur / st; i++) { this.tone(bass[(i >> 1) % 4], 0.22, 'triangle', 0.09, x, z, i * st); if (i % 2) this.burst(0.12, 'highpass', 5000, 0.05, x, z, i * st + 0.2); }
  },
  dogYelp(x, z) { this.tone(900, 0.35, 'sawtooth', 0.2, x, z); },
  train(x, z, dur = 9) {
    if (!ctx) return;
    const t = ctx.currentTime; const n = this.noise(true); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(lp); lp.connect(g); g.connect(sfx); n.start(t); n.stop(t + dur);
    for (let i = 0; i < dur * 3; i++) this.burst(0.06, 'bandpass', 600, 0.25 * Math.sin(Math.PI * i / (dur * 3)), undefined, undefined, i / 3 + (i % 2) * 0.12);
    this.tone(311, 1.3, 'sawtooth', 0.12, undefined, undefined, dur * 0.3); this.tone(370, 1.3, 'sawtooth', 0.12, undefined, undefined, dur * 0.3);
  },
  bus(dur = 6) {
    if (!ctx) return;
    const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 38;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + dur / 2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur);
  },
  staticBurst(dur = 0.6, vol = 0.4) { this.burst(dur, 'highpass', 1500, vol); },
  vibrate() {
    if (!ctx) return;
    for (let i = 0; i < 2; i++) this.tone(150, 0.35, 'square', 0.08, undefined, undefined, i * 0.5);
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch { }
  },
  notif(distorted = false) {
    if (!ctx) return;
    if (!distorted) { this.tone(880, 0.09, 'sine', 0.2); this.tone(1320, 0.12, 'sine', 0.18, undefined, undefined, 0.09); return; }
    const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'square';
    o.frequency.setValueAtTime(880, t); o.frequency.linearRampToValueAtTime(400, t + 0.4);
    const ws = ctx.createWaveShaper(); ws.curve = distCurve(80); const g = ctx.createGain(); this.env(g, t, 0.01, 0.15, 0.5);
    o.connect(ws); ws.connect(g); g.connect(sfx); o.start(t); o.stop(t + 0.55); this.staticBurst(0.3, 0.15);
  },
  whisper(dur = 2.5, vol = 0.25, x, z) {
    if (!ctx) return;
    const t = ctx.currentTime; const n = this.noise(true); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6;
    for (let i = 0; i < dur * 8; i++) bp.frequency.setValueAtTime(800 + Math.random() * 2400, t + i / 8);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    for (let i = 0; i < dur * 6; i++) g.gain.setValueAtTime(Math.random() < 0.7 ? vol * Math.random() : 0, t + i / 6);
    g.gain.setValueAtTime(0, t + dur); n.connect(bp); bp.connect(g); g.connect(this.spatial(x, z)); n.start(t); n.stop(t + dur + 0.1);
  },
  // "voz" sintética: sierra + formantes, sílabas a ritmo de habla
  babble(syllables = 8, pitch = 140, vol = 0.18, x, z, distort = false) {
    if (!ctx) return;
    const t0 = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = pitch;
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 7;
    const g = ctx.createGain(); g.gain.value = 0; const mix = ctx.createGain(); mix.gain.value = 1.4;
    o.connect(f1); o.connect(f2); f1.connect(mix); f2.connect(mix); mix.connect(g);
    let outNode = g;
    if (distort) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(120); g.connect(ws); outNode = ws; }
    outNode.connect(this.spatial(x, z));
    const vowels = [[730, 1090], [270, 2290], [530, 1840], [570, 840], [300, 870]];
    let t = t0;
    for (let i = 0; i < syllables; i++) {
      const v = vowels[(Math.random() * vowels.length) | 0]; const d = 0.1 + Math.random() * 0.12;
      f1.frequency.setValueAtTime(v[0], t); f2.frequency.setValueAtTime(v[1], t);
      o.frequency.setValueAtTime(pitch * (0.9 + Math.random() * 0.3), t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.linearRampToValueAtTime(0.0001, t + d);
      t += d + 0.03;
    }
    o.start(t0); o.stop(t + 0.1);
  },
  laugh(pitch = 220, n = 6, x, z, distort) {
    if (!ctx) return;
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * 0.13; const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(pitch * (1.1 - i * 0.03), t);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800; f.Q.value = 3;
      const g = ctx.createGain(); this.env(g, t, 0.01, 0.25, 0.1); o.connect(f);
      if (distort) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(150); f.connect(ws); ws.connect(g); } else f.connect(g);
      g.connect(this.spatial(x, z)); o.start(t); o.stop(t + 0.12);
    }
  },
  shout(x, z) {
    if (!ctx) return;
    const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260, t);
    o.frequency.linearRampToValueAtTime(180, t + 0.9);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 2;
    const ws = ctx.createWaveShaper(); ws.curve = distCurve(40); const g = ctx.createGain(); this.env(g, t, 0.02, 0.6, 1.0);
    o.connect(f); f.connect(ws); ws.connect(g); g.connect(this.spatial(x, z)); o.start(t); o.stop(t + 1.1);
  },
  // golpe de sonido del susto (< 1 s): ruido distorsionado + tono agudo disonante + la risa o el "BURRO" deformados
  screamer(kind = 'full', voice) {
    if (!ctx) return;
    const t = ctx.currentTime, short = kind === 'short', vol = short ? 0.4 : 0.55, dur = short ? 0.45 : 0.8;
    const n = this.noise(); const ws = ctx.createWaveShaper(); ws.curve = distCurve(400);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(ws); ws.connect(g); g.connect(sfx); n.start(t); n.stop(t + dur);
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(2400, t); o.frequency.exponentialRampToValueAtTime(900, t + dur);
    const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(3100, t); o2.frequency.exponentialRampToValueAtTime(1300, t + dur);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(vol * 0.35, t); g2.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g2); o2.connect(g2); g2.connect(sfx); o.start(t); o2.start(t); o.stop(t + dur); o2.stop(t + dur);
    this.tone(40, dur, 'sine', vol); this.tone(1760, dur * 0.8, 'sine', 0.14); this.tone(1865, dur * 0.8, 'sine', 0.14);
    if (!short) { const v = voice || (Math.random() < 0.5 ? 'risa' : 'burro'); if (v === 'risa') this.laughWarped(0.03, 0.4); else this.burroWarped(0.03, 0.45); }
  },
  // sonido "normal" de fondo que después se corta de golpe (aviso de susto). Devuelve { stop() }.
  normal(kind = 'cumbia', x, z) {
    if (!ctx) return null;
    const out = ctx.createGain(); out.gain.value = 1; out.connect(this.spatial(x, z, 30, 1)); const t = ctx.currentTime, nodes = [];
    const osc = (f, type, at, len, v, dest = out) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = ctx.createGain(); this.env(g, t + at, 0.01, v, len); o.connect(g); g.connect(dest); o.start(t + at); o.stop(t + at + len + 0.05); nodes.push(o); };
    const nz = (at, len, type, f, v, dest = out) => { const b = this.noise(); const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const g = ctx.createGain(); this.env(g, t + at, 0.005, v, len); b.connect(fl); fl.connect(g); g.connect(dest); b.start(t + at, Math.random()); b.stop(t + at + len + 0.05); nodes.push(b); };
    if (kind === 'cumbia') { const bass = [98, 98, 131, 123]; for (let i = 0; i < 30; i++) { osc(bass[(i >> 1) % 4], 'triangle', i * 0.4, 0.22, 0.16); if (i % 2) nz(i * 0.4 + 0.2, 0.1, 'highpass', 5000, 0.08); if (i % 4 === 0) osc(392 + (i % 8 ? 0 : 49), 'square', i * 0.4, 0.3, 0.03); } }
    else if (kind === 'tele') { for (let i = 0; i < 24; i++) osc(150 + Math.random() * 90, 'sawtooth', i * 0.26, 0.18, 0.04); nz(0, 8, 'bandpass', 1500, 0.05); }
    else if (kind === 'radio') { for (let i = 0; i < 20; i++) osc([262, 330, 392, 330][i % 4] * (1 + (i % 8 > 3) * 0.12), 'triangle', i * 0.35, 0.3, 0.06); nz(0, 8, 'highpass', 3000, 0.04); }
    else { for (let i = 0; i < 9; i++) { osc(520 + Math.random() * 120, 'sawtooth', i * 0.7 + Math.random() * 0.2, 0.12, 0.12); osc(380, 'sawtooth', i * 0.7 + 0.16, 0.1, 0.08); } }
    return { stop() { const n = ctx.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(0, n); nodes.forEach(o => { try { o.stop(n + 0.01); } catch { } }); } };
  },
  ringtone(times = 3) { for (let i = 0; i < times; i++) { this.tone(660, 0.3, 'triangle', 0.18, undefined, undefined, i * 1.1); this.tone(880, 0.3, 'triangle', 0.18, undefined, undefined, i * 1.1 + 0.35); } },
  pickup() { this.tone(660, 0.07, 'triangle', 0.15); this.tone(990, 0.1, 'triangle', 0.15, undefined, undefined, 0.07); },
  click() { this.tone(1800, 0.02, 'square', 0.08); },
  door(x, z) { const o = this.tone(120, 0.8, 'sawtooth', 0.08, x, z); if (o) o.frequency.linearRampToValueAtTime(260, ctx.currentTime + 0.8); },
  thunder() { this.burst(2.5, 'lowpass', 160, 0.9); this.burst(0.4, 'lowpass', 900, 0.6); },
};

function distCurve(k) {
  const n = 2048, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (3 + k) * x * 20 * Math.PI / 180 / (Math.PI + k * Math.abs(x)); }
  return c;
}
export { distCurve };
