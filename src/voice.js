// voice.js — chat de voz de PROXIMIDAD por WebRTC (llamadas de PeerJS).
// Cada jugador con micrófono "llama" a los demás (llamada de una vía: manda su voz).
// Cada voz entrante pasa por: ganancia por distancia + mezcla de estática (Quinto cerca / muerto).
import { Audio, distCurve } from './audio.js';

export const Voice = {
  enabled: false, stream: null, net: null, calls: new Map(), remotes: new Map(), analyser: null, level: 0,
  talking: false,

  async enable(net) {
    this.net = net;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Sin micrófono');
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    this.stream.getAudioTracks().forEach(t => t.enabled = false); // push-to-talk
    const ctx = Audio.ctx; const src = ctx.createMediaStreamSource(this.stream);
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 512; src.connect(this.analyser);
    this.enabled = true;
  },
  setTalking(on) {
    if (!this.stream) return; if (on === this.talking) return; this.talking = on;
    this.stream.getAudioTracks().forEach(t => t.enabled = on);
  },
  // nivel del micrófono (0..1) para que el Quinto escuche si alguien grita
  micLevel() {
    if (!this.analyser || !this.talking) return 0;
    const a = new Uint8Array(this.analyser.fftSize); this.analyser.getByteTimeDomainData(a);
    let s = 0; for (const v of a) { const x = (v - 128) / 128; s += x * x; } return Math.sqrt(s / a.length);
  },
  // Llamar a todos los peers de la lista (si tengo micrófono).
  connectAll(peerIds) {
    if (!this.enabled || !this.net?.peer) return;
    for (const pid of peerIds) {
      if (pid === this.net.myPeerId || this.calls.has(pid)) continue;
      try { const c = this.net.peer.call(pid, this.stream, { metadata: { voice: 1 } }); this.calls.set(pid, c); c.on('close', () => this.calls.delete(pid)); c.on('error', () => this.calls.delete(pid)); } catch { }
    }
  },
  // Llamada entrante: la atendemos sin mandar nada (sólo recibimos su voz).
  incoming(call) {
    call.answer();
    call.on('stream', s => this.addRemote(call.peer, s));
    call.on('close', () => this.removeRemote(call.peer));
  },
  addRemote(pid, stream) {
    this.removeRemote(pid);
    const ctx = Audio.ctx;
    const el = new window.Audio(); el.srcObject = stream; el.muted = true; el.play().catch(() => { }); // Chrome necesita esto para que fluya el audio
    const src = ctx.createMediaStreamSource(stream);
    const dist = ctx.createGain(); const clean = ctx.createGain(); const dirty = ctx.createGain(); dirty.gain.value = 0;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 2.5;
    const ws = ctx.createWaveShaper(); ws.curve = distCurve(200);
    const noise = Audio.noise(true); const ng = ctx.createGain(); ng.gain.value = 0; noise.connect(ng); noise.start();
    src.connect(clean); src.connect(bp); bp.connect(ws); ws.connect(dirty);
    clean.connect(dist); dirty.connect(dist); ng.connect(dist); dist.connect(Audio.out());
    this.remotes.set(pid, { el, src, dist, clean, dirty, ng, noise });
  },
  removeRemote(pid) { const r = this.remotes.get(pid); if (!r) return; try { r.noise.stop(); r.dist.disconnect(); r.el.srcObject = null; } catch { } this.remotes.delete(pid); },
  // Cada frame: volumen según distancia; distorsión si el Quinto está cerca o si el que habla está muerto.
  update(getInfo) {
    for (const [pid, r] of this.remotes) {
      const inf = getInfo(pid); if (!inf) { r.dist.gain.value = 0; continue; }
      const { d, quintoNear, deadSpeaker, iAmDead } = inf;
      let vol = Math.max(0, 1 - d / 25); vol = vol * vol;
      let dirt = Math.min(1, quintoNear);
      if (deadSpeaker !== iAmDead) { vol = Math.max(vol, 0.35); dirt = 1; } // "del otro lado": se escucha, pero con interferencia
      r.dist.gain.value = vol * 1.6;
      r.clean.gain.value = 1 - dirt; r.dirty.gain.value = dirt * 0.8; r.ng.gain.value = dirt * 0.06 * (0.5 + Math.random());
    }
  },
  stop() {
    this.calls.forEach(c => { try { c.close(); } catch { } }); this.calls.clear();
    [...this.remotes.keys()].forEach(k => this.removeRemote(k));
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.enabled = false;
  },
};
