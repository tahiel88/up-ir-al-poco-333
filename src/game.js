// game.js — núcleo del juego: render, bucle, sincronización host/cliente, director de capítulos,
// efectos (screamers, cordura, lluvia), habilidades y HUD.
import * as THREE from 'three';
import { World } from './world.js';
import { CHAPTERS } from './chapters.js';
import { buildCharacter, animateCharacter, setGhost } from './characters.js';
import { buildQuinto, animateQuinto, QuintoBrain } from './enemy.js';
import { LocalPlayer, smoothRemote, updateAI, EYE } from './player.js';
import { Input, isTouch } from './input.js';
import { Audio } from './audio.js';
import { PhoneUI } from './phone-ui.js';
import { Voice } from './voice.js';
import { Scare } from './screamer.js';
import { ScareDirector } from './scaredir.js';
import { Phone, clockText, CALL_COST } from './phone.js';
import { setTarget, snapDoor, updateDoors, shakeDoor, sideAway } from './doors.js';
import { CHARACTERS, CHAR_ORDER, GROUP_NAME, COLLECTIBLES, QUINTO_LINES, RECUERDOS, RECUERDO_ORDER, STORY } from './data.js';
import { writeSave, addToGallery, loadGallery } from './save.js';
import { textTex, dist2, clamp, fmtTime, angLerp, collideCircle, colFlags } from './util.js';

const COOLDOWN = { tahiel: 22, maxi: 26, benja: 30, fran: 20 };
const $ = s => document.querySelector(s);

function segBox(x0, z0, x1, z1, c) { // segmento contra rectángulo (método de las placas)
  let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
  for (const [p, d, lo, hi] of [[x0, dx, c.x0, c.x1], [z0, dz, c.z0, c.z1]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
    let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false;
  }
  return true;
}
export class Game {
  constructor(o) {
    this.net = o.net; this.isHost = o.isHost; this.offline = !!o.offline; this.myChar = o.myChar; this.opts = o.options;
    this.onExit = o.onExit; this.story = o.story || null; this.time = 0; this.timers = []; this.msgId = 1; this.notesRun = new Set(o.notes || []);
    this.players = {}; this.roster = o.roster; this.caughtAt = {}; this.fx = []; this.copies = []; this.wsDirty = false;
    for (const id of CHAR_ORDER) this.players[id] = { id, x: 0, z: 0, ry: 0, flash: false, ghost: false, hidden: false, running: false, ctrl: o.roster[id].ctrl, peer: o.roster[id].peer, vis_speed: 0 };
    this.me = this.players[this.myChar]; this.local = new LocalPlayer(this.me);
    this.brain = new QuintoBrain(); this.enemy = { x: 0, z: -999, ry: 0, vis: false, state: 'off', tx: 0, tz: -999, tr: 0 };
    this.D = this.makeDirector(); this.SD = new ScareDirector(this);
    if (/[?&]debug\b/.test(location.search)) window.__S = Scare;
    this.initRender(); this.initHUD(); this.bindNet(); this.phone = new Phone(this);
    PhoneUI.init({
      onSend: t => this.isHost ? this.D.msg({ as: this.myChar, text: t, real: true, human: true }) : this.net.toHost({ t: 'chat', text: t }),
      onOpen: () => { Input.typing = true; document.exitPointerLock?.(); this.isHost ? this.chapter?.onPhone?.(this.D) : this.net.toHost({ t: 'phone' }); },
      onClose: () => { Input.typing = false; },
      onPhoto: m => Scare.glitch(),
      onMemory: id => this.playMemory(id),
      onAudio: m => this.playAudioMsg(m),
      onApp: a => { if (a === 'cam') this.phone.setCam(true); if (a === 'light') this.phone.toggleLight(); },
      onTab: t => { if (t === 'map') this.phone.mapT = 0; },
      onChoice: (id, opt) => this.isHost ? this.hostChoice(this.myChar, id, opt) : this.net.toHost({ t: 'choice', id, opt }),
    });
    PhoneUI.clear();
    PhoneUI.setMembers(CHAR_ORDER.map(c => ({ name: CHARACTERS[c].name, color: CHARACTERS[c].color })));

    this.last = performance.now();
    if (o.ws) { this.loadChapter(o.ws.ch); this.applyWs(o.ws); if (o.pos) { this.me.x = o.pos[0]; this.me.z = o.pos[1]; } }
    else this.loadChapter(o.chapter || 1);
    if (this.opts.voice && !this.offline) this.startVoice();
    this.running = true; requestAnimationFrame(t => this.loop(t));
  }

  // ------------------------------------------------------------------ render
  initRender() {
    const q = this.opts.quality; this.quality = q;
    const canvas = $('#game'); canvas.classList.remove('hidden');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q === 'alta', powerPreference: 'high-performance' });
    const dpr = devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'baja' ? Math.min(dpr, 1) * 0.55 : q === 'media' ? Math.min(dpr, 1.5) * 0.7 : Math.min(dpr, 2) * 0.9);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x040509); this.scene.fog = new THREE.Fog(0x040509, 2, 26);
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.08, 40); this.scene.add(this.camera);
    this.hemi = new THREE.HemisphereLight(0x22283a, 0x0a0806, 0.35); this.scene.add(this.hemi);
    // linterna propia
    this.flash = new THREE.SpotLight(0xfff0d0, 0, 24, 0.5, 0.55, 1.2); this.flash.position.set(0.15, -0.15, 0);
    this.camera.add(this.flash); const tgt = new THREE.Object3D(); tgt.position.set(0, -0.2, -5); this.camera.add(tgt); this.flash.target = tgt;
    // linterna de un compañero (sólo media/alta)
    this.mateFlash = new THREE.SpotLight(0xfff0d0, 0, 18, 0.5, 0.6, 1.3); this.scene.add(this.mateFlash); this.scene.add(this.mateFlash.target);
    // pool de luces para faroles
    const n = q === 'baja' ? 2 : q === 'media' ? 4 : 6; this.pool = [];
    for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xff8a2a, 0, 15, 1.3); this.scene.add(l); this.pool.push(l); }
    // modelos
    this.models = {};
    for (const id of CHAR_ORDER) { const m = buildCharacter(id); this.scene.add(m); this.models[id] = m; }
    this.qModel = buildQuinto(); this.qModel.visible = false; this.scene.add(this.qModel);
    // post-proceso: grano, viñeta, aberración cromática, flash rojo
    if (q !== 'baja') {
      this.rt = new THREE.WebGLRenderTarget(4, 4); // 8 bits: el blending funciona en todos los celulares
      this.rt.texture.colorSpace = THREE.SRGBColorSpace; // guardado en sRGB: más precisión en los oscuros (sin bandas)
      this.post = new THREE.ShaderMaterial({
        uniforms: { tDiffuse: { value: this.rt.texture }, camv: { value: 0 }, time: { value: 0 }, ca: { value: 0 }, grain: { value: 0.06 }, vig: { value: 0.3 }, red: { value: 0 }, stat: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `uniform sampler2D tDiffuse; uniform float time,ca,grain,vig,red,stat,camv; varying vec2 vUv;
          float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
          void main(){ vec2 uv=vUv; vec2 d=uv-.5; float a=ca*.014;
            vec3 c=vec3(texture2D(tDiffuse,uv+d*a).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d*a).b);
            float v=smoothstep(.95,.25,length(d)*(1.+vig)); c*=mix(1.,v,.9);
            c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.8,1.1,.85)*1.25,camv*.75);
            gl_FragColor=vec4(c,1.);
            #include <colorspace_fragment>
            float n=rnd(floor(uv*vec2(640.,360.))+fract(time)*91.);
            gl_FragColor.rgb+=(n-.5)*grain*.06; gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(n*.5),stat); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.55,0.,0.),red);
            // dithering triangular por píxel: rompe las bandas de los degradés oscuros
            vec2 q=gl_FragCoord.xy+fract(time*7.)*vec2(37.,17.); gl_FragColor.rgb+=(rnd(q)+rnd(q+.71)-1.)/255.;
          }`,
        depthTest: false, depthWrite: false,
      });
      this.postScene = new THREE.Scene(); this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post));
    }
    this.resize = () => {
      const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
      if (this.rt) { const v = new THREE.Vector2(); this.renderer.getDrawingBufferSize(v); this.rt.setSize(v.x, v.y); }
    };
    addEventListener('resize', this.resize); this.resize();
    // lluvia
    const N = q === 'baja' ? 500 : 1400; const g = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 30; pos[i * 3 + 1] = Math.random() * 12; pos[i * 3 + 2] = (Math.random() - 0.5) * 30; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8899aa, size: 0.05, transparent: true, opacity: 0.6 })); this.rain.visible = false; this.scene.add(this.rain);
  }

  // ------------------------------------------------------------------ red
  bindNet() {
    if (this.offline) return;
    this.net.on('msg', (d, from) => this.isHost ? this.onHostMsg(d, from) : this.onClientMsg(d));
    this.net.on('call', call => Voice.incoming(call));
  }
  onHostMsg(d, from) {
    const ch = CHAR_ORDER.find(c => this.players[c].peer === from && this.players[c].ctrl === 'human');
    if (d.t === 'hello' || d.t === 'pick') return this.lobbyHook?.(d, from);
    if (!ch) return;
    const p = this.players[ch];
    if (d.t === 'in') { p.tx = d.x; p.tz = d.z; p.tr = d.ry; p.flash = d.f; p.hidden = d.h; p.running = d.r; p.sanity = d.s; p.bat = d.b; if (p.running) this.brain.hear(p.x, p.z, 1); }
    else if (d.t === 'act') this.hostAct(ch, d.id, d.extra || {});
    else if (d.t === 'abil') this.hostAbility(ch, d);
    else if (d.t === 'chat') this.D.msg({ as: ch, text: String(d.text).slice(0, 200), real: true, human: true });
    else if (d.t === 'noise') this.brain.hear(d.x, d.z, d.v || 1);
    else if (d.t === 'give') this.emitEv({ k: 'give', to: d.to, from: ch, bat: d.bat });
    else if (d.t === 'choice') this.hostChoice(ch, String(d.id), String(d.opt));
    else if (d.t === 'phone') this.chapter?.onPhone?.(this.D);
    else if (d.t === 'name') this.chapter?.onName?.(this.D, String(d.text), ch);
  }
  onClientMsg(d) {
    if (d.t === 'snap') {
      for (const [id, x, z, ry, f] of d.p) {
        const p = this.players[id]; p.ghost = !!(f & 2);
        if (id === this.myChar) continue;
        p.tx = x; p.tz = z; p.tr = ry; p.flash = !!(f & 1); p.hidden = !!(f & 4); p.running = !!(f & 8);
      }
      const e = d.e; this.enemy.tx = e[0]; this.enemy.tz = e[1]; this.enemy.tr = e[2]; this.enemy.vis = !!e[3]; this.enemy.state = e[4];
      if (!this.enemy.wasVis && this.enemy.vis) { this.enemy.x = e[0]; this.enemy.z = e[1]; } this.enemy.wasVis = this.enemy.vis;
    } else if (d.t === 'ws') this.applyWs(d.ws);
    else if (d.t === 'ev') this.onEvent(d.e);
    else if (d.t === 'roster') this.setRoster(d.roster);
  }
  setRoster(r) {
    this.roster = r;
    for (const id of CHAR_ORDER) { this.players[id].ctrl = r[id].ctrl; this.players[id].peer = r[id].peer; }
    if (this.isHost && !this.offline) this.net.broadcast({ t: 'roster', roster: r });
    if (Voice.enabled) Voice.connectAll(CHAR_ORDER.filter(c => r[c].ctrl === 'human' && c !== this.myChar).map(c => r[c].peer).filter(Boolean));
  }
  // Un jugador se desconectó: su personaje queda como NPC.
  playerLeft(char) { const r = { ...this.roster }; r[char] = { ...r[char], ctrl: 'ai', peer: null }; this.setRoster(r); this.D.msg({ as: 'sys', text: `${CHARACTERS[char].name} se desconectó. Queda como NPC hasta que vuelva.` }); }
  playerJoined(char, peer, key) {
    const r = { ...this.roster }; r[char] = { ctrl: 'human', peer, key }; this.setRoster(r);
    const p = this.players[char]; p.tx = p.x; p.tz = p.z; p.tr = p.ry;
    this.net.to(peer, { t: 'start', you: char, roster: r, ws: this.ws, pos: [p.x, p.z], notes: [...this.notesRun] });
    this.D.msg({ as: 'sys', text: `${CHARACTERS[char].name} volvió al grupo.` });
  }
  emitEv(e) { this.onEvent(e); if (!this.offline && this.isHost) this.net.broadcast({ t: 'ev', e }); }
  async startVoice() {
    try { await Voice.enable(this.net); this.hud.toast(isTouch ? 'Micrófono listo: mantené 🎙 para hablar.' : 'Micrófono listo: mantené V para hablar.'); this.setRoster(this.roster); }
    catch { this.hud.toast('Chat de voz desactivado (sin permiso de micrófono).'); }
  }

  // ------------------------------------------------------------------ capítulos
  loadChapter(n) {
    this.timers = []; this.clearFx();
    if (this.world) this.world.dispose();
    const ch = CHAPTERS[n - 1]; this.chapter = ch;
    const W = new World(this.scene); this.world = W; const cfg = ch.build(W); this.chapterCfg = cfg;
    W.root.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial) m.dithering = true; }); // sin bandas en las zonas oscuras
    // punto de reaparición: un "celular" gigante con luz verde
    const rp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.08), new THREE.MeshBasicMaterial({ map: textTex(['RESCATE', '💬'], { bg: '#0b2a14', fg: '#7f7', size: 26, w: 128, h: 256 }) }));
    rp.position.set(cfg.respawn[0], 1, cfg.respawn[1]); W.root.add(rp); W.anim.push(t => { rp.rotation.y = t * 0.8; });
    W.add({ id: 'respawn', kind: 'rescue', x: cfg.respawn[0], z: cfg.respawn[1], r: 2.2, label: 'Rescatar a los que quedaron "en el grupo"', cond: () => Object.values(this.players).some(p => p.ghost) });
    W.finalize();
    const [fn, ff] = cfg.fog || [2, 26]; this.fogBase = [fn, ff]; this.scene.fog.near = fn; this.scene.fog.far = ff; this.camera.far = ff + 6; this.camera.updateProjectionMatrix();
    this.hemi.intensity = cfg.ambient ?? 0.3; this.rain.visible = !!cfg.rain;
    Audio.startDrone(); if (cfg.rain) Audio.startRain(); else Audio.stopRain();
    CHAR_ORDER.forEach((id, i) => { const p = this.players[id]; const s = cfg.spawns[i]; p.x = p.tx = s[0]; p.z = p.tz = s[1]; p.ry = p.tr = s[2]; p.ghost = false; p.hidden = false; p.flash = false; setGhost(this.models[id], false); });
    this.local.pitch = 0; this.local.hist = []; this.local.hideSpot = null; this.doorsReady = false;
    if (this.phone) { this.phone.stopCharge(); this.phone.setCamQuiet(); } this.dread = 0;
    this.enemy = { x: 0, z: -999, ry: 0, vis: false, state: 'off', tx: 0, tz: -999, tr: 0 };
    if (this.isHost) {
      this.brain = new QuintoBrain(); this.brain.nodes = cfg.nodes; this.caughtAt = {};
      this.story = normStory(this.story, n); this.SD.reset(n);
      this.ws = { ch: n, step: 0, flags: {}, taken: {}, doors: {}, levers: {}, need: null, story: this.story, clock: 0, fakePins: [] };
      for (const it of W.inter) if (it.kind === 'recuerdo' && this.story.rec[it.id]) this.ws.taken[it.id] = true;
      this.saveRun();
      ch.onStart?.(this.D); this.wsDirty = true;
    }
    this.lastStep = -1; this.pinShared = 0;
    if (cfg.dog) this.spawnDog();
    PhoneUI.add({ sys: true, text: `— Capítulo ${n}: ${ch.title} —` });
    if (n === 1) PhoneUI.add({ sys: true, text: STORY.lastMessage });
    this.hud.chapterCard(n, ch.title, ch.sub);
  }
  applyWs(ws) {
    if (!this.chapter || ws.ch !== this.chapter.n) { if (!this.isHost && ws.ch) { this.loadChapter(ws.ch); } else return; }
    this.ws = ws; if (ws.story) { this.story = ws.story; PhoneUI.setRecuerdos(ws.story.rec); }
    for (const id in this.world.doors) {
      const d = this.world.doors[id], v = ws.doors[id] === true ? 1 : (ws.doors[id] || 0);
      if (!this.doorsReady) snapDoor(d, v); else { setTarget(d, v, { fast: d.nextFast }); d.nextFast = false; }
    }
    this.doorsReady = true;
    for (const it of this.world.inter) if (it.mesh) it.mesh.visible = !ws.taken[it.id];
    if (this.chapter.onLights && ws.flags.luz !== undefined) this.chapter.onLights(this.world, !!ws.flags.luz);
    if ((ws.clock || 0) !== (this.lastClock || 0)) { if ((ws.clock || 0) > (this.lastClock || 0)) { Audio.notif(true); this.hud.peek(`Son las ${clockText(ws.clock)}. Algo se acerca.`); } this.lastClock = ws.clock || 0; }
    if (ws.step !== this.lastStep) { if (this.lastStep >= 0) Audio.notif(); this.lastStep = ws.step; this.hud.objective(); }
  }
  // ------------------------------------------------------------------ director (sólo anfitrión)
  makeDirector() {
    const G = this;
    const D = {
      get ws() { return G.ws; }, get players() { return G.players; }, get time() { return G.time; },
      get brain() { return G.brain; }, get enemy() { return G.brain; },
      after(s, fn) { G.timers.push({ t: G.time + s, fn }); },
      every(s, fn) { const rep = () => { fn(); G.timers.push({ t: G.time + s, fn: rep }); }; G.timers.push({ t: G.time + s, fn: rep }); },
      flag(k, v) { G.ws.flags[k] = v; G.wsDirty = true; },
      take(id) { G.ws.taken[id] = true; G.wsDirty = true; },
      // abrir hacia el lado contrario de quien empuja (by) · número = apertura exacta (0.1 = entreabierta)
      door(id, open, by, o = {}) {
        const d = G.world.doors[id]; if (!d) return;
        let v = open;
        if (open === true) { const p = G.players[by] || G.players[D.randomHuman() || G.myChar]; v = p ? sideAway(d, p.x, p.z) : 1; }
        else if (!open) v = 0;
        if (o.fast) G.emitEv({ k: 'doorFx', id, fast: true });
        G.ws.doors[id] = v; G.wsDirty = true;
      },
      slam(id) { if (G.ws.doors[id]) D.door(id, 0, null, { fast: true }); },
      ajar(id, by) { const d = G.world.doors[id], p = G.players[by]; if (d && !G.ws.doors[id]) D.door(id, (p ? sideAway(d, p.x, p.z) : 1) * 0.12); },
      setStep(n) { if (G.ws.step === n) return; G.ws.step = n; G.wsDirty = true; G.chapter.onStep?.(D, n); },
      need(n) { G.ws.need = n; G.wsDirty = true; },
      get story() { return G.story; },
      hasRec(id) { return !!G.story.rec[id]; },
      recCount() { return RECUERDO_ORDER.filter(id => G.story.rec[id]).length; },
      ev(e) { G.emitEv(e); },
      toast(text, to) { G.emitEv({ k: 'toast', text, to }); },
      say(char, text, o = {}) { if (G.players[char].ctrl === 'human' && !o.force) return; G.emitEv({ k: 'say', char, text, x: o.x, z: o.z }); },
      sfx(name, a = {}, to) { G.emitEv({ k: 'sfx', name, ...a, to }); },
      // momento chico (ahora es sólo tensión: sin cara)
      scare(to, o = {}) { G.emitEv({ k: 'scr', ...o, to: to === 'all' ? undefined : to }); },
      // susto FUERTE (máx. 2 por capítulo, sin repetir). to: id, 'all' o null = el que está más solo
      strong(kind, to, o = {}) { return G.SD.strong(kind, to, o); },
      canStrong(kind) { return G.SD.can(kind); },
      tension(to, kind) { G.SD.tension(to, kind); },
      call(to, o = {}) { G.emitEv({ k: 'call', to, ...o }); },
      // respuestas para elegir en el chat: options [{id, text}]; si nadie elige, va la primera
      choice(id, prompt, options, o = {}) {
        if (G.story.choices[id]) return; G.pendingChoice = G.pendingChoice || {}; G.pendingChoice[id] = options;
        G.emitEv({ k: 'choice', id, prompt, options, to: o.to });
        D.after(o.timeout || 30, () => { if (!G.story.choices[id]) G.hostChoice(o.to || D.randomHuman() || G.myChar, id, options[o.def || 0].id, true); });
      },
      fakePin(x, z) { G.ws.fakePins = (G.ws.fakePins || []).concat([[x, z]]).slice(-3); G.wsDirty = true; },
      msg(m) {
        if (m.human && CHARACTERS[m.as] && G.story) { G.story.huella[m.as] = (G.story.huella[m.as] || 0) + (m.audio ? 2 : 1); G.wsDirty = true; }
        const e = { k: 'msg', id: 'm' + (G.msgId++), text: m.text, to: m.to, trap: m.trap, clue: m.clue, edits: m.edits, audio: m.audio, photo: m.photo, autoGrow: m.autoGrow, whisper: m.whisper, distorted: m.distorted, from: m.as };
        const realTime = fmtTime(1 + Math.floor(G.time / 60));
        if (m.as === 'sys') e.sys = true;
        else if (m.as === 'grupo') { e.name = GROUP_NAME; e.color = '#e0e0e0'; e.time = m.time || '3:33'; e.read = true; }
        else {
          e.name = CHARACTERS[m.as].name; e.color = CHARACTERS[m.as].color;
          if (m.fake) {
            // con más Huella, el Quinto imita mejor: a veces el mensaje falso no tiene ninguna pista
            const h = G.story?.huella?.[m.as] || 0, tell = Math.max(0.3, 1 - h / 25);
            if (!m.time && Math.random() > tell) { e.time = realTime; e.read = true; e.distorted = false; e.perfect = true; }
            else { if (m.time || Math.random() < 0.5) { e.time = '3:33'; e.read = true; } else { e.time = realTime; e.read = false; } e.distorted = true; }
          }
          else { e.time = m.time || realTime; e.read = true; }
        }
        G.emitEv(e);
      },
      enemyOn(x, z, state = 'patrol', tx, tz) { G.brain.nodes = G.chapterCfg.nodes; G.brain.activate(x, z, state); if (tx !== undefined) { G.brain.tx = tx; G.brain.tz = tz; G.brain.timer = 10; } },
      enemyOff() { G.brain.deactivate(); },
      // persecución directa: va contra el elegido del Quinto (si eligieron mal en el chat) o contra alguien al azar
      chase(x, z, to) {
        D.enemyOn(x, z, 'chase'); const t = to || D.target();
        if (t) { G.brain.target = t; G.brain.cool = 0; G.brain.lostT = 0; const p = G.players[t]; G.brain.tx = p.x; G.brain.tz = p.z; }
      },
      target() { const t = G.story?.target; const p = t && G.players[t]; return p && p.ctrl === 'human' && !p.ghost ? t : D.randomHuman(); },
      noise(x, z, v = 1) { G.brain.hear?.(x, z, v); },
      tp(char, x, z) { const p = G.players[char]; if (!p) return; if (p.ctrl === 'ai') { p.x = x; p.z = z; } G.emitEv({ k: 'tp', to: char, x, z }); },
      bat(char) { return char === G.myChar ? G.phone.bat : (G.players[char]?.bat ?? 34); },
      randomHuman() { const h = CHAR_ORDER.filter(c => G.players[c].ctrl === 'human' && !G.players[c].ghost); return h[(Math.random() * h.length) | 0]; },
      nearestAI(x, z) { return CHAR_ORDER.filter(c => G.players[c].ctrl === 'ai' && !G.players[c].ghost).sort((a, b) => dist2(G.players[a].x, G.players[a].z, x, z) - dist2(G.players[b].x, G.players[b].z, x, z))[0]; },
      // "uno ilumina mientras otro arregla": tiene que haber al menos 2 en la caja y alguien con la linterna prendida
      litBy(x, z, by) { const near = CHAR_ORDER.filter(c => !G.players[c].ghost && dist2(G.players[c].x, G.players[c].z, x, z) < 6.5); return near.includes(by) && near.length >= 2 && near.some(c => G.players[c].flash); },
      quintoMinDist() { return Math.min(...CHAR_ORDER.map(c => dist2(G.players[c].x, G.players[c].z, G.brain.x, G.brain.z))); },
      allNotes() { return loadGallery().size >= COLLECTIBLES.length; },
      lever(it, by, ids, onBoth) {
        G.ws.levers[it.id] = G.time; G.wsDirty = true; G.emitEv({ k: 'lever', id: it.id }); G.leverBy = G.leverBy || {}; G.leverBy[it.id] = by;
        // una traba sigue levantada 10 s, o mientras quien la levantó se quede al lado
        const up = i => { if (G.ws.levers[i] === undefined) return false; if (G.time - G.ws.levers[i] < 10) return true; const q = G.players[G.leverBy[i]], li = G.world.inter.find(k => k.id === i); return q && !q.ghost && li && dist2(q.x, q.z, li.x, li.z) < 2.5; };
        if (ids.every(up)) { G.ws.need = null; onBoth(); }
        else {
          D.toast('¡Rápido! Alguien tiene que levantar la otra al mismo tiempo (10 s).');
          const other = ids.find(i => !up(i)); const oi = G.world.inter.find(i => i.id === other); const ai = D.nearestAI(oi.x, oi.z);
          if (ai) { D.need({ x: oi.x, z: oi.z, ai, act: other }); D.say(ai, 'voy, voy'); }
        }
        return true;
      },
      end() {
        const n = G.chapter.n;
        if (n >= CHAPTERS.length) return;
        G.emitEv({ k: 'chap', n: n + 1 });
      },
      // punto de control: si atrapan a todos, vuelven acá con lo que ya hicieron
      checkpoint(x, z, name) { G.ws.cp = { x, z, name }; G.wsDirty = true; G.emitEv({ k: 'toast', text: `Punto de control: ${name}` }); },
      restart() {
        const cp = G.ws.cp;
        if (!cp) { G.emitEv({ k: 'toast', text: 'Los atraparon a todos. El grupo escribe: "hola" 👋' }); D.after(2.5, () => G.emitEv({ k: 'chap', n: G.chapter.n })); return; }
        G.emitEv({ k: 'toast', text: `Los atraparon a todos. Vuelven a: ${cp.name}` });
        const st = G.brain.state; G.brain.deactivate();
        D.after(2.2, () => {
          G.emitEv({ k: 'cpRespawn', x: cp.x, z: cp.z });
          if (st !== 'off') D.after(10, () => { const n = G.chapterCfg.nodes, f = n.slice().sort((a, b) => dist2(b[0], b[1], cp.x, cp.z) - dist2(a[0], a[1], cp.x, cp.z))[0]; D.enemyOn(f[0], f[1], 'patrol'); });
        });
      },
    };
    return D;
  }

  hostAct(by, id, extra = {}) {
    const p = this.players[by]; if (!p) return;
    const W = this.world;
    if (id.startsWith('ev:')) { this.chapter?.onPlayer?.(this.D, id.slice(3), by, extra); return; }
    if (id === 'respawn') {
      if (p.ghost || dist2(p.x, p.z, this.chapterCfg.respawn[0], this.chapterCfg.respawn[1]) > 3.5) return;
      const ids = CHAR_ORDER.filter(c => this.players[c].ghost); if (!ids.length) return;
      this.emitEv({ k: 'revive', ids, by }); return;
    }
    if (p.ghost) return;
    const it = W.inter.find(i => i.id === id); if (!it) return;
    if (this.ws.taken[id]) return;
    if (it.cond && it.cond(this.ws) === false) return;
    if (dist2(p.x, p.z, it.x, it.z) > it.r + 3) return;
    if (this.chapter.onAct?.(this.D, it, by, extra)) return;
    if (it.kind === 'recuerdo') {
      this.D.take(id); this.story.rec[id] = true; this.wsDirty = true;
      this.emitEv({ k: 'recuerdo', id, by, n: this.D.recCount() });
      this.chapter.onRecuerdo?.(this.D, id, by); this.saveRun(); return;
    }
    if (it.kind === 'door') {
      const d = W.doors[id];
      if (it.locked && !this.ws.flags[it.locked]) { this.D.toast(it.lockedMsg || 'Está cerrada con llave.', by); this.emitEv({ k: 'doorShake', id }); return; }
      // baño: si la cerrás desde adentro queda trabada; desde afuera no abre
      const inside = d && d.T.traba && sideAway(d, p.x, p.z) === -(it.inside || 1);
      const tk = 'traba_' + id;
      if (this.ws.flags[tk] && !this.ws.doors[id]) {
        if (inside) { this.ws.flags[tk] = false; this.D.toast('Destrabaste la puerta.', by); this.D.door(id, true, by); }
        else { this.D.toast('Está trabada desde adentro.', by); this.emitEv({ k: 'doorShake', id }); }
        return;
      }
      if (this.ws.doors[id] && Math.abs(+this.ws.doors[id]) < 0.5) { this.D.door(id, true, by); return; } // entreabierta: E la termina de abrir
      if (this.ws.doors[id]) { this.D.door(id, 0); if (inside) { this.ws.flags[tk] = true; this.D.toast('Cerraste y pusiste la traba. Desde afuera no se puede abrir.', by); } }
      else this.D.door(id, true, by);
      return;
    }
    if (it.opens) this.D.door(it.opens, true, by);
    if (it.kind === 'pila') { this.D.take(id); this.emitEv({ k: 'pila', to: by }); return; }
    if (it.kind === 'powerbank') { this.D.take(id); this.emitEv({ k: 'charge', to: by, v: it.v || 40 }); return; }
    if (it.kind === 'note') { this.D.take(id); this.notesRun.add(it.idx); this.emitEv({ k: 'note', idx: it.idx, by }); return; }
    if (it.kind === 'look' && it.text) this.D.toast(it.text, by);
  }
  hostChoice(by, id, opt, auto) {
    if (!this.story || this.story.choices[id]) return;
    const o = (this.pendingChoice?.[id] || []).find(x => x.id === opt); if (!o) return;
    this.story.choices[id] = opt; this.wsDirty = true;
    this.emitEv({ k: 'choiceDone', id, opt, by });
    if (!auto || this.players[by]?.ctrl === 'human') this.D.msg({ as: by, text: o.text, real: true, human: !auto });
    this.chapter.onChoice?.(this.D, id, opt, by); this.saveRun();
  }
  hostAbility(by, d) {
    const p = this.players[by];
    if (by === 'tahiel') this.emitEv({ k: 'laugh', x: p.x, z: p.z, by });
    if (by === 'maxi') { this.emitEv({ k: 'shout', x: p.x, z: p.z, ry: p.ry, by }); if (this.brain.state !== 'off' && dist2(p.x, p.z, this.brain.x, this.brain.z) < 15) this.brain.stunFor(4.5, p.x, p.z); }
    if (by === 'benja') { const x = p.x - Math.sin(p.ry) * 1.2, z = p.z - Math.cos(p.ry) * 1.2; this.emitEv({ k: 'decoy', x, z }); this.decoy = { x, z, t: 10 }; this.emitEv({ k: 'pin' }); }
    if (by === 'fran') {
      // rebobinar a un compañero atrapado hace poco y cerca
      for (const c of CHAR_ORDER) { const ca = this.caughtAt[c]; if (c !== by && ca && this.players[c].ghost && this.time - ca.t < 6 && dist2(p.x, p.z, ca.x, ca.z) < 9) this.emitEv({ k: 'revive', ids: [c], by, at: { [c]: [ca.x0, ca.z0] } }); }
      this.emitEv({ k: 'rewind', by });
    }
  }
  onCatch(id) {
    const p = this.players[id]; if (p.ghost) return;
    const h = this.posHist?.[id]; this.caughtAt[id] = { t: this.time, x: p.x, z: p.z, x0: h ? h.x : p.x, z0: h ? h.z : p.z };
    this.emitEv({ k: 'caught', id });
    if (CHAR_ORDER.every(c => this.players[c].ghost)) this.D.restart();
  }

  // ------------------------------------------------------------------ eventos (todos)
  onEvent(e) {
    if (e.to && e.to !== this.myChar) return;
    const me = this.me; const W = this.world;
    switch (e.k) {
      case 'chap': this.loadChapter(e.n); break;
      case 'toast': this.hud.toast(e.text); break;
      case 'say': {
        const p = this.players[e.char]; const x = e.x ?? p.x, z = e.z ?? p.z;
        this.hud.subtitle(CHARACTERS[e.char].name, e.text, CHARACTERS[e.char].color);
        Audio.babble(Math.min(16, 4 + e.text.length / 4), { tahiel: 160, maxi: 120, benja: 110, fran: 135 }[e.char], 0.2, x, z);
        break;
      }
      case 'msg': W.onNotif?.(); {
        const mine = !e.sys && e.from === this.myChar && e.read && e.time !== '3:33' && !e.distorted;
        const m = { ...e, mine };
        if (!mine && !e.sys) { PhoneUI.typing(e.name || GROUP_NAME, true); setTimeout(() => { PhoneUI.typing('', false); PhoneUI.add(m); }, 1100); }
        else PhoneUI.add(m);
        if (e.distorted) { Audio.vibrate(); }
        if (!PhoneUI.open && !mine) this.hud.peek(e.sys ? e.text : `${e.name}: ${e.photo ? '📷 Foto' : e.audio ? '🎤 Audio' : e.text}`);
        break;
      }
      case 'sfx': this.playSfx(e); break;
      case 'scr': {
        if (e.strong) { Scare.play(e, this); break; }
        // los sustos chicos de antes ahora son sólo tensión: el texto, un silencio y un poco de estática
        if (e.pre) this.hud.toast(e.pre);
        setTimeout(() => { Audio.staticBurst(0.25, 0.08); Scare.tensionMoment({ kind: 'silencio' }, this); this.local.damageSanity(e.fake ? 4 : 8); if (e.post) setTimeout(() => this.hud.toast(e.post), 1500); }, (e.delay || 0) * 1000);
        break;
      }
      case 'tens': Scare.tensionMoment(e, this); break;
      case 'call': this.incomingCall(e); break;
      case 'sanity': if (e.to === this.myChar) this.local.damageSanity(e.v || 10); break;
      case 'doorShake': { const d = W.doors[e.id]; if (d) shakeDoor(d); break; }
      case 'doorFx': { const d = W.doors[e.id]; if (d) d.nextFast = !!e.fast; break; }
      case 'tp': if (e.to === this.myChar) { if (me.hidden) this.unhide(); me.x = e.x; me.z = e.z; this.phone.stopCharge(); } break;
      case 'choice': PhoneUI.choice(e); if (!PhoneUI.open) this.hud.peek('Tenés que elegir qué contestar en el chat 📱'); break;
      case 'choiceDone': PhoneUI.choiceDone(e.id, e.opt, CHARACTERS[e.by]?.name || '?'); break;
      case 'charge': this.phone.add(e.v); Audio.pickup(); this.hud.toast(`Power bank: +${e.v}% de batería. Celu al ${Math.floor(this.phone.bat)}%.`); break;
      case 'caught': {
        const p = this.players[e.id]; p.ghost = true; setGhost(this.models[e.id], true);
        if (e.id === this.myChar) {
          Scare.caught(this); this.local.damageSanity(30);
          if (me.hidden) this.unhide(); this.phone.stopCharge(); this.phone.setCamQuiet(); this.phone.light = false; this.local.flashOn = false;
          setTimeout(() => { me.x = this.chapterCfg.respawn[0] + 1.5; me.z = this.chapterCfg.respawn[1]; this.hud.toast('Quedaste "en el grupo". Tus amigos te pueden rescatar en el punto de RESCATE.'); }, 1400);
        } else { this.hud.toast(`${CHARACTERS[e.id].name} quedó "en el grupo".`); Audio.staticBurst(0.5, 0.3); }
        if (this.isHost && p.ctrl === 'ai') { p.x = this.chapterCfg.respawn[0] + 1; p.z = this.chapterCfg.respawn[1] + 1; }
        break;
      }
      case 'cpRespawn': {
        CHAR_ORDER.forEach((id, i) => {
          const p = this.players[id], ox = e.x + (i % 2 ? 0.6 : -0.6) * (i > 1 ? 1 : 0.5), oz = e.z + (i > 1 ? 0.6 : -0.6) * 0.5;
          p.ghost = false; setGhost(this.models[id], false);
          if (id === this.myChar) { if (me.hidden) this.unhide(); me.x = ox; me.z = oz; this.local.sanity = Math.max(this.local.sanity, 60); this.local.zeroT = 0; }
          else if (this.isHost && p.ctrl === 'ai') { p.x = p.tx = ox; p.z = p.tz = oz; }
        });
        this.caughtAt = {}; Audio.pickup(); break;
      }
      case 'revive': {
        for (const id of e.ids) {
          const p = this.players[id]; p.ghost = false; setGhost(this.models[id], false);
          if (id === this.myChar) { const at = e.at?.[id]; if (at) { me.x = at[0]; me.z = at[1]; } this.local.sanity = Math.max(this.local.sanity, 60); this.hud.toast(e.by === 'fran' && at ? 'Fran te rebobinó. Se editó este mensaje.' : '¡Te rescataron! Volviste.'); }
          else if (this.isHost && p.ctrl === 'ai' && e.at?.[id]) { p.x = e.at[id][0]; p.z = e.at[id][1]; }
        }
        Audio.pickup(); break;
      }
      case 'pila': this.local.pilas++; Audio.pickup(); this.hud.toast(`Pila (+1). Tenés ${this.local.pilas}. ${isTouch ? '🔋' : 'G'} para darle una a un compañero.`); if (this.local.battery < 60) this.usePila(); break;
      case 'give': if (e.to === this.myChar) { if (e.bat) { this.phone.add(e.bat); this.hud.toast(`${CHARACTERS[e.from].name} te pasó ${e.bat}% de batería del celu.`); } else { this.local.pilas++; this.hud.toast(`${CHARACTERS[e.from].name} te dio una pila.`); if (this.local.battery < 60) this.usePila(); } } break;
      case 'note': {
        const [who, txt] = COLLECTIBLES[e.idx]; addToGallery([e.idx]); Audio.notif();
        this.hud.note(`"${txt}" — ${who === '???' ? '???' : CHARACTERS[who].name}`, loadGallery().size);
        break;
      }
      case 'laugh': { Audio.laugh(230, 8, e.x, e.z); this.hud.subtitle('Tahiel', 'JAJSJSJS', CHARACTERS.tahiel.color); if (dist2(me.x, me.z, e.x, e.z) < 10) { this.local.sanity = Math.min(100, this.local.sanity + 40); this.highlightT = 8; } break; }
      case 'shout': this.burro(e); break;
      case 'decoy': this.spawnDecoy(e.x, e.z); break;
      case 'pin': this.pinShared = 40; if (this.myChar !== 'benja') this.hud.toast('Benja compartió la ubicación del objetivo (mini-mapa).'); break;
      case 'rewind': if (e.by !== this.myChar) Audio.staticBurst(0.3, 0.15); break;
      case 'lever': { const it = W.inter.find(i => i.id === e.id); if (it?.lever) { it.lever.rotation.x = -1; setTimeout(() => { if (!this.ws?.flags?.trabas) it.lever.rotation.x = 0; }, 10000); } Audio.click(); break; }
      case 'bus': this.fx.push(busFx(W)); break;
      case 'train': this.fx.push(trainFx(W, e.mode, this)); break;
      case 'speakers': ['tahiel', 'maxi', 'benja', 'fran'].forEach((c, i) => setTimeout(() => { Audio.babble(8, 150 - i * 10, 0.22, 3 + i * 4, 3, true); this.hud.subtitle('🔊 Parlantes', CHARACTERS[c].phrases[0], CHARACTERS[c].color); }, i * 900)); break;
      case 'lights': this.chapter.onLights?.(W, e.on); break;
      case 'lamp': { const l = W.lamps.slice().sort((a, b) => dist2(a.x, a.z, e.x, e.z) - dist2(b.x, b.z, e.x, e.z))[0]; if (l) { l.broken = false; l.on = true; setTimeout(() => { l.broken = true; }, 1800); } break; }
      case 'flagUp': this.fx.push({ t: 0, update(dt) { this.t += dt; W.flag.position.y = Math.min(7.4, 1.2 + this.t * 2.5); return this.t < 4; } }); break;
      case 'copies': this.setCopies(e.list); break;
      case 'copySay': { const c = this.copies.find(k => k.id === e.id); if (c) this.bubble(c.model, e.text); break; }
      case 'askName': PhoneUI.askName(t => this.isHost ? this.chapter.onName(this.D, t, this.myChar) : this.net.toHost({ t: 'name', text: t })); break;
      case 'tvbar': { Audio.babble(10, 180, 0.3, 14, -7, true); this.hud.subtitle('📺 Relator', '¡GOOOL! ¡GOL DE DEMBÉLÉ!', '#bfb'); const b = buildCharacter('benja', { label: false }); b.position.set(16.5, 0, -5.8); b.rotation.y = -PI2 / 4; this.scene.add(b); setTimeout(() => this.scene.remove(b), 4500); break; }
      case 'recuerdo': {
        const r = RECUERDOS[e.id], c = CHARACTERS[r.char]; Audio.pickup();
        this.hud.recuerdo(`${r.icon} RECUERDO ${e.n}/4`, r.name, e.by === this.myChar ? 'Lo agarraste vos. Se desbloqueó un audio viejo del grupo.' : `Lo agarró ${CHARACTERS[e.by].name}. Se desbloqueó un audio viejo del grupo.`);
        PhoneUI.add({ name: c.name, color: c.color, time: r.when, read: true, audio: `${r.dur} · audio viejo`, memory: e.id, text: '' });
        setTimeout(() => this.playMemory(e.id), 2500);
        break;
      }
      case 'ending': this.ending(e); break;
      default: this.chapter.onEv?.(this, e);
    }
  }
  playSfx(e) {
    const n = e.name;
    if (n === 'knock') Audio.knock(e.n || 3, e.x, e.z);
    else if (n === 'vibrate') Audio.vibrate();
    else if (n === 'static') Audio.staticBurst(1, e.v || 0.4);
    else if (n === 'door') { if (!Object.values(this.world.doors).some(d => dist2(d.x, d.z, e.x, e.z) < 4)) Audio.door(e.x, e.z); } // las puertas animadas ya suenan solas
    else if (n === 'locked') { Audio.tone(200, 0.08, 'square', 0.1, e.x, e.z); Audio.tone(160, 0.08, 'square', 0.1, e.x, e.z, 0.1); }
    else if (n === 'dog') { if (!this.enemy.vis || this.quintoDist() > 25) Audio.dogBark(e.x, e.z, 2 + (Math.random() * 3 | 0)); }
    else if (n === 'train') Audio.train(e.x, e.z, e.dur || 9);
    else if (n === 'bus') Audio.bus(7);
    else if (n === 'howl') { if (!this.enemy.vis || this.quintoDist() > 25) Audio.howl(e.x, e.z); }
    else if (n === 'drip') Audio.drip(e.x, e.z, e.n || 6);
    else if (n === 'crowd') Audio.crowd(e.dur || 5);
    else if (n === 'truck') Audio.truck(e.x, e.z);
    else if (n === 'cumbia') Audio.cumbia(e.x, e.z, e.dur || 8);
    else if (n === 'thunder') { Audio.thunder(); this.lightning(); }
  }

  // ------------------------------------------------------------------ bucle
  loop(now) {
    if (!this.running) return;
    requestAnimationFrame(t => this.loop(t));
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.time += dt;
    const inp = Input.read(); const me = this.me; const L = this.local;
    // botones
    if (inp.pressed.has('phone')) { if (!PhoneUI.open && !this.phone.on) this.phone.showOff(); else PhoneUI.toggle(); }
    if (inp.pressed.has('cam') && !PhoneUI.open) this.phone.setCam();
    if (inp.pressed.has('esc') && !PhoneUI.open) this.hud.pause?.();
    if (!PhoneUI.open) {
      if (inp.pressed.has('flash')) this.toggleFlash();
      if (inp.pressed.has('act')) this.interact();
      if (inp.pressed.has('abil')) this.useAbility();
      if (inp.pressed.has('give')) this.givePila();
    }
    Voice.setTalking(inp.talk && this.opts.voice); this.hud.mic(Voice.talking);
    if (Voice.talking && this.time - (this.lastNoise || 0) > 1) { const lv = Voice.micLevel(); if (lv > 0.18) { this.lastNoise = this.time; this.sendNoise(me.x, me.z, 1.5); } }
    const noise = this.phone.withCam(() => L.update(dt, PhoneUI.open ? { ...inp, mx: 0, mz: 0, run: false } : inp, this));
    this.phone.update(dt);
    me.flash = !me.ghost && !me.hidden && (L.flashOn || this.phone.light); me.bat = this.phone.bat;
    if (noise > 0.5 && this.isHost) this.brain.hear(me.x, me.z, 1);
    if (L.battery <= 8 && L.pilas > 0) this.usePila();
    // cámara
    const hs = this.local.hideSpot;
    if (me.hidden && hs) this.camera.position.set(hs.cam[0], hs.cam[1], hs.cam[2]);
    else { const bob = Math.sin(L.bob) * 0.045 * Math.min(1, L.speed / 3); this.camera.position.set(me.x, (me.ghost ? EYE + 0.2 : EYE) + bob, me.z); }
    this.shake = Math.max(0, (this.shake || 0) - dt * 2.5);
    this.camera.rotation.set(L.pitch + (Math.random() - 0.5) * this.shake * 0.08, me.ry + (Math.random() - 0.5) * this.shake * 0.08, 0, 'YXZ');
    Audio.setListener(me.x, me.z, me.ry);

    if (this.isHost) this.hostTick(dt);
    else {
      this.sendT = (this.sendT || 0) - dt;
      if (this.sendT <= 0) { this.sendT = 1 / 15; this.net.toHost({ t: 'in', x: +me.x.toFixed(2), z: +me.z.toFixed(2), ry: +me.ry.toFixed(3), f: me.flash, h: me.hidden, r: me.running, s: L.sanity | 0, b: Math.round(this.phone.bat) }); if (me.running) this.sendNoise(me.x, me.z, 1); }
      const E = this.enemy; const k = 1 - Math.exp(-dt * 10);
      if (Math.hypot(E.tx - E.x, E.tz - E.z) > 8) { E.x = E.tx; E.z = E.tz; } else { E.x += (E.tx - E.x) * k; E.z += (E.tz - E.z) * k; }
      E.ry = angLerp(E.ry, E.tr, k);
    }
    // jugadores remotos
    for (const id of CHAR_ORDER) {
      const p = this.players[id]; if (p === me) continue;
      if (!this.isHost || p.ctrl === 'human') smoothRemote(p, dt);
    }
    this.updateModels(dt);
    this.updateEnemyFx(dt);
    this.updateLamps(dt);
    this.updateInteract();
    for (const f of this.world.anim) f(this.time);
    // puertas: no atraviesan a nadie (jugadores y compañeros)
    this.doorBodies = this.doorBodies || []; this.doorBodies.length = 0;
    for (const id of CHAR_ORDER) { const p = id === this.myChar ? this.me : this.players[id]; if (p && !p.ghost) this.doorBodies.push(p); }
    updateDoors(this.world, dt, this.doorBodies);
    this.fx = this.fx.filter(f => f.update(dt) !== false);
    this.updateCopies(dt);
    if (this.rain.visible) this.updateRain(dt);
    if (this.dog) this.updateDog(dt);
    if (Voice.remotes.size) Voice.update(pid => this.voiceInfo(pid));
    this.hud.update(dt);
    this.render();
  }
  hostTick(dt) {
    // temporizadores del guion
    const due = this.timers.filter(t => t.t <= this.time); this.timers = this.timers.filter(t => t.t > this.time);
    due.forEach(t => { try { t.fn(); } catch (err) { console.error('guion:', err); } });
    // NPCs
    // el Quinto y los compañeros con IA atraviesan los pasos que sólo se ven por la cámara
    colFlags.cam = true;
    for (const id of CHAR_ORDER) { const p = this.players[id]; if (p.ctrl === 'ai') updateAI(p, dt, this); }
    // historial de posiciones (para Fran)
    this.posHistT = (this.posHistT || 0) - dt;
    if (this.posHistT <= 0) { this.posHistT = 0.5; this.posHistBuf = this.posHistBuf || []; this.posHistBuf.push(Object.fromEntries(CHAR_ORDER.map(c => [c, { x: this.players[c].x, z: this.players[c].z }]))); if (this.posHistBuf.length > 7) this.posHistBuf.shift(); this.posHist = this.posHistBuf[0]; }
    // señuelo de Benja
    if (this.decoy) { this.decoy.t -= dt; if (this.brain.state !== 'chase') { this.brain.state = 'hear'; this.brain.tx = this.decoy.x; this.brain.tz = this.decoy.z; this.brain.timer = 3; } if (this.decoy.t <= 0) this.decoy = null; }
    // Quinto
    const list = CHAR_ORDER.map(c => this.players[c]);
    this.brain.update(dt, list, this.world.colliders, id => this.onCatch(id));
    colFlags.cam = false;
    // Maxi NPC grita si lo persiguen
    const mx = this.players.maxi;
    if (mx.ctrl === 'ai' && !mx.ghost && this.brain.state === 'chase' && dist2(mx.x, mx.z, this.brain.x, this.brain.z) < 7 && this.time > (this.maxiAiCd || 0)) { this.maxiAiCd = this.time + 30; this.hostAbility('maxi', {}); }
    // el Quinto se hace pasar por alguien en el chat
    if (this.brain.state !== 'off' && this.time > (this.fakeMsgT || 30)) { this.fakeMsgT = this.time + 45 + Math.random() * 40; const c = CHAR_ORDER[(Math.random() * 4) | 0]; this.D.msg({ as: c, fake: true, text: QUINTO_LINES[(Math.random() * QUINTO_LINES.length) | 0] }); }
    this.enemy.x = this.brain.x; this.enemy.z = this.brain.z; this.enemy.ry = this.brain.ry; this.enemy.vis = this.brain.visible && this.brain.state !== 'off'; this.enemy.state = this.brain.state;
    // zonas
    this.zoneT = (this.zoneT || 0) - dt;
    if (this.zoneT <= 0) {
      this.zoneT = 0.25;
      const humans = CHAR_ORDER.filter(c => this.players[c].ctrl === 'human' && !this.players[c].ghost).map(c => this.players[c]);
      for (const z of this.world.zones) {
        const inside = humans.filter(p => p.x >= z.x0 && p.x <= z.x1 && p.z >= z.z0 && p.z <= z.z1);
        if (z.all ? (humans.length && inside.length === humans.length) : inside.length) this.chapter.onZone?.(this.D, z.id, inside[0].id);
        else if (z.all && inside.length && this.ws.step === this.chapter.steps.length - 1 && this.time > (this.waitToastT || 0)) { this.waitToastT = this.time + 6; this.D.toast('Esperando a que lleguen todos…', inside[0].id); }
      }
    }
    // la hora: siempre 3:33… salvo cuando el Quinto se acerca. A las 3:40 empieza la persecución.
    if (this.brain.state !== 'off') {
      const near = CHAR_ORDER.some(c => { const p = this.players[c]; return !p.ghost && dist2(p.x, p.z, this.brain.x, this.brain.z) < 14; });
      this.dread = Math.max(0, (this.dread || 0) + dt * (near ? 1 : -0.15));
    } else this.dread = Math.max(0, (this.dread || 0) - dt * 0.6);
    const minute = Math.min(7, Math.floor(this.dread / 7));
    if (minute !== (this.ws.clock || 0)) {
      this.ws.clock = minute; this.wsDirty = true;
      if (minute === 7 && this.brain.state !== 'off') {
        const t = this.D.randomHuman(); if (t) { this.brain.state = 'chase'; this.brain.target = t; this.brain.cool = 0; this.brain.lostT = 0; }
        this.D.msg({ as: 'grupo', text: '3:40', time: '3:40', distorted: true }); this.dread = 5 * 7; this.D.sfx('static', { v: 0.6 });
      }
    }
    this.hostDoors(dt); this.hostGhosts(); this.SD.update(dt);
    // pines falsos del Quinto en el mapa
    if (this.brain.state !== 'off' && this.time > (this.fakePinT ?? 25)) {
      this.fakePinT = this.time + 50 + Math.random() * 40; const n = this.chapterCfg.nodes[(Math.random() * this.chapterCfg.nodes.length) | 0];
      if (n) this.D.fakePin(n[0] + (Math.random() - 0.5) * 6, n[1] + (Math.random() - 0.5) * 6);
    }
    this.me.bat = this.phone.bat;
    // envío de estado
    if (this.wsDirty) { this.wsDirty = false; this.applyWs(this.ws); if (!this.offline) this.net.broadcast({ t: 'ws', ws: this.ws }); }
    this.snapT = (this.snapT || 0) - dt;
    if (this.snapT <= 0 && !this.offline) {
      this.snapT = 1 / 15;
      const b = this.brain;
      this.net.broadcast({ t: 'snap', p: CHAR_ORDER.map(c => { const p = this.players[c]; return [c, +p.x.toFixed(2), +p.z.toFixed(2), +p.ry.toFixed(3), (p.flash ? 1 : 0) | (p.ghost ? 2 : 0) | (p.hidden ? 4 : 0) | (p.running ? 8 : 0)]; }), e: [+b.x.toFixed(2), +b.z.toFixed(2), +b.ry.toFixed(2), this.enemy.vis ? 1 : 0, b.state] });
    }
  }
  // Puertas del anfitrión: el Quinto las abre cuando persigue, y a veces se entreabren o dan portazos solas.
  // nadie queda trabado como fantasma: si en 40 s nadie lo rescató, vuelve solo al punto de rescate
  hostGhosts() {
    for (const c of CHAR_ORDER) {
      const p = this.players[c], ca = this.caughtAt[c];
      if (p.ghost && ca && this.time - ca.t > 40 && !CHAR_ORDER.every(k => this.players[k].ghost)) { ca.t = this.time; this.emitEv({ k: 'revive', ids: [c], by: c }); this.emitEv({ k: 'toast', text: `${CHARACTERS[c].name} volvió solo del grupo.` }); }
    }
  }
  hostDoors(dt) {
    if ((this.doorT = (this.doorT || 0) - dt) > 0) return; this.doorT = 0.3;
    const W = this.world, b = this.brain, ws = this.ws, D = this.D;
    for (const id in W.doors) {
      const d = W.doors[id], it = W.inter.find(i => i.id === id);
      // el Quinto abre de un golpe la puerta que tiene adelante (salvo con llave o trabada)
      if (b.state !== 'off' && b.visible && !ws.doors[id] && d.segs.length && dist2(b.x, b.z, d.x, d.z) < 1.9) {
        if ((it?.locked && !ws.flags[it.locked]) || ws.flags['traba_' + id]) { if (this.time > (d.bangT || 0)) { d.bangT = this.time + 2; this.emitEv({ k: 'doorShake', id }); D.sfx('knock', { n: 2, x: d.x, z: d.z }); } }
        else D.door(id, sideAway(d, b.x, b.z), null, { fast: b.state !== 'patrol' });
      }
      // portazo atrás tuyo: pasaste por una puerta abierta y ya te alejaste
      const humans = CHAR_ORDER.filter(c => this.players[c].ctrl === 'human' && !this.players[c].ghost);
      for (const c of humans) {
        const p = this.players[c], dd = dist2(p.x, p.z, d.x, d.z);
        d.near = d.near || {};
        if (dd < 1.2) d.near[c] = this.time;
        else if (ws.doors[id] && d.near[c] && dd > 2.6 && dd < 5 && this.time - d.near[c] < 3 && this.time > (this.slamT || 40) && !(it?.locked) && d.segs.length) {
          d.near[c] = 0; if (Math.random() < 0.35) { this.slamT = this.time + 45 + Math.random() * 30; D.after(0.6, () => { D.slam(id); D.ev({ k: 'sanity', to: c, v: 6 }); }); }
        }
      }
    }
    // se entreabre sola unos centímetros, cerca de alguien
    if (this.time > (this.ajarT ?? 25)) {
      this.ajarT = this.time + 35 + Math.random() * 35;
      const c = D.randomHuman(), p = c && this.players[c];
      if (p) { const cand = Object.values(W.doors).filter(d => !ws.doors[d.id] && d.T.move === 'hinge' && !ws.flags['traba_' + d.id] && !(W.inter.find(i => i.id === d.id)?.locked) && dist2(p.x, p.z, d.x, d.z) > 3 && dist2(p.x, p.z, d.x, d.z) < 12); const d = cand[(Math.random() * cand.length) | 0]; if (d) D.ajar(d.id, c); }
    }
  }
  inVideoCall() { this.vcallEl = this.vcallEl || $('#vcall'); return this.vcallEl.classList.contains('on'); }
  objectivePin() { const st = this.chapter.steps[this.ws?.step || 0]; return this.chapter.pinFor && this.ws ? this.chapter.pinFor(this.ws) : st?.pin; }
  // Llamada: atender = pista o susto (gasta batería); no atender = suena y vibra, y eso atrae al Quinto.
  incomingCall(e) {
    if (!this.phone.on) return;
    const me = this.me;
    PhoneUI.incomingCall(e.from ? `${CHARACTERS[e.from].name}${e.video === false ? '' : ' (videollamada)'}` : '████████ (videollamada)', ans => {
      if (ans) {
        this.phone.add(-CALL_COST);
        if (e.clue) { const v = $('#vcall'); v.querySelector('.v-name').textContent = e.from ? CHARACTERS[e.from].name : '████████'; v.querySelector('.v-text').textContent = e.clue; v.classList.add('on'); Audio.staticBurst(0.5, 0.15); setTimeout(() => v.classList.remove('on'), 4500 + e.clue.length * 40); }
        else { const v = $('#vcall'); v.querySelector('.v-name').textContent = '████████'; v.querySelector('.v-text').textContent = '(la cámara muestra una pieza a oscuras… y se escucha respirar)'; v.classList.add('on'); Audio.breath(me.x + 1, me.z); this.local.damageSanity(10); setTimeout(() => v.classList.remove('on'), 4000); }
      } else if (ans === false) { this.hud.toast('Cortaste.'); this.local.damageSanity(4); }
      else { this.hud.toast(`Llamada perdida de ${e.from ? CHARACTERS[e.from].name : '████████'}. Sonó todo el tiempo…`); this.local.damageSanity(8); }
    }, { video: e.video, onRing: () => this.sendNoise(me.x, me.z, 1.3) });
  }
  // Audios del chat: se escuchan con el celu en la oreja. Algunos son pista; otros, trampa.
  playAudioMsg(m) {
    if (!this.phone.on) return this.phone.showOff();
    const me = this.me; this.phone.ear(m.trap ? 3 : 4);
    Audio.staticBurst(0.6, 0.18);
    if (m.silent) { Audio.staticBurst(0.3, 0.05); this.hud.subtitle('🎧 audio · 0:47', '(…silencio total. Ni respiración.)', '#889'); return; }
    if (m.trap) { Audio.whisper(3, 0.45); this.local.damageSanity(12); this.sendNoise(me.x, me.z, 1.4); this.hud.subtitle('🎧 audio', '(respiración… y tu nombre, muy bajito)', '#c66'); }
    else if (m.clue) { Audio.babble(14, 140, 0.18); this.hud.subtitle(`🎧 ${m.name || 'audio'}`, m.clue, m.color || '#9c9'); }
    else { Audio.babble(12, m.pitch || 150, 0.18); Audio.whisper(2, 0.2); }
  }
  // susto mientras cargás el celu (por ahora tensión; el screamer completo llega con el rediseño del Quinto)
  chargeScare() {
    const me = this.me;
    if (this.ws?.ch === 5 && !this.ws.story?.scares?.used?.includes('carga')) { this.sendAct('ev:carga'); return; }
    if (Math.random() < 0.5) { Audio.knock(3, me.x - Math.sin(me.ry) * -4, me.z - Math.cos(me.ry) * -4); this.hud.toast('Golpearon atrás tuyo. No te muevas o se corta la carga.'); }
    else { Audio.whisper(2.5, 0.35); this.hud.toast('En la pantalla negra del celu se refleja alguien atrás tuyo.'); this.local.damageSanity(10); }
  }
  saveRun() { if (this.isHost && this.ws) writeSave({ ch: this.ws.ch, notes: [...this.notesRun], story: this.story }); }
  // Audio viejo del grupo: subtítulos en secuencia con la "voz" del personaje.
  playMemory(id) {
    const r = RECUERDOS[id]; if (!r) return; const c = CHARACTERS[r.char];
    if (!this.phone.on) return this.phone.showOff();
    this.phone.ear(r.lines.reduce((a, l) => a + 2.6 + l.length * 0.035, 0));
    clearTimeout(this.memT); let i = 0;
    const pitch = { tahiel: 160, maxi: 120, benja: 110, fran: 135 }[r.char];
    const next = () => {
      if (i >= r.lines.length || !this.running) return;
      const l = r.lines[i++]; this.hud.subtitle(`🎧 ${c.name} (${r.when})`, l, c.color);
      Audio.babble(Math.min(18, 5 + l.length / 4), pitch, 0.16); Audio.staticBurst(0.15, 0.05);
      this.memT = setTimeout(next, 2600 + l.length * 35);
    };
    next();
  }
  sendNoise(x, z, v) { if (this.isHost) this.brain.hear(x, z, v); else this.net.toHost({ t: 'noise', x, z, v }); }

  // ------------------------------------------------------------------ acciones locales
  toggleFlash() {
    const me = this.me; if (me.ghost) return;
    const L = this.local;
    // sin linterna de verdad (o sin pilas), se usa la del celu, que es más débil y gasta batería
    if (this.ws?.flags?.noflash || (!L.flashOn && L.battery <= 0 && L.pilas <= 0)) { this.phone.toggleLight(); this.onFlashToggle?.(this.phone.light); if (this.phone.light) this.hud.toast('Linterna del celu: alumbra poco y gasta batería.'); return; }
    if (L.battery <= 0 && !L.flashOn) this.usePila();
    L.flashOn = !L.flashOn; if (L.flashOn) this.phone.light = false; Audio.click(); this.onFlashToggle?.(L.flashOn);
    if (L.flashOn) this.sendNoise(me.x, me.z, 0.4);
  }
  usePila() { if (this.local.pilas <= 0) return; this.local.pilas--; this.local.battery = Math.min(100, this.local.battery + 55); this.hud.toast(`Cambiaste las pilas. Batería ${this.local.battery | 0}%`); }
  givePila() {
    const me = this.me; const mate = CHAR_ORDER.filter(c => c !== this.myChar && !this.players[c].ghost).map(c => this.players[c]).sort((a, b) => dist2(a.x, a.z, me.x, me.z) - dist2(b.x, b.z, me.x, me.z))[0];
    if (!mate || dist2(mate.x, mate.z, me.x, me.z) > 3) { this.hud.toast('Acercate a un compañero para darle una pila.'); return; }
    let bat = 0;
    if (this.local.pilas > 0) { this.local.pilas--; this.hud.toast(`Le diste una pila a ${CHARACTERS[mate.id].name}.`); }
    else if (this.phone.bat > 15) { bat = 10; this.phone.add(-bat); this.hud.toast(`Le pasaste ${bat}% de batería del celu a ${CHARACTERS[mate.id].name}.`); }
    else { this.hud.toast('No tenés pilas ni batería de sobra para pasar.'); return; }
    if (mate.ctrl === 'human') { if (this.isHost) this.emitEv({ k: 'give', to: mate.id, from: this.myChar, bat }); else this.net.toHost({ t: 'give', to: mate.id, bat }); }
  }
  interact() {
    const me = this.me;
    if (me.hidden) { this.unhide(); return; }
    if (me.ghost) { this.hud.toast('Estás del otro lado. No podés tocar nada.'); return; }
    const it = this.focus; if (!it) return;
    if (it.kind === 'hide') {
      this.local.hideSpot = it; this.local.preHide = [me.x, me.z]; me.hidden = true; this.local.flashOn = false; this.phone.light = false; this.phone.setCamQuiet();
      this.hud.toast(isTouch ? 'Escondido. ✋ para salir.' : 'Escondido. E para salir.'); Audio.door(); this.sendAct('ev:hide', { spot: it.id }); return;
    }
    if (it.kind === 'look' && !it.host) { this.hud.examine(it.text); if (it.ev) this.sendAct('ev:' + it.ev, { spot: it.id }); return; }
    if (it.kind === 'enchufe') { this.phone.startCharge(it); return; }
    if (it.kind === 'fakedoor') { Audio.knock(1, it.x, it.z); this.hud.examine(this.phone.cam ? 'Por la cámara se ve clarito: no hay puerta. Es pared.' : 'El picaporte no gira. Es como si del otro lado no hubiera nada… Mirala con la cámara del celu.'); return; }
    if (it.kind === 'keypad') { this.hud.keypad(code => this.sendAct(it.id, { code })); return; }
    this.sendAct(it.id, {});
  }
  unhide() { const me = this.me; me.hidden = false; const p = this.local.preHide; if (p) { me.x = p[0]; me.z = p[1]; } this.local.hideSpot = null; }
  sendAct(id, extra) { if (this.isHost) this.hostAct(this.myChar, id, extra); else this.net.toHost({ t: 'act', id, extra }); }
  useAbility() {
    const L = this.local, me = this.me; if (me.ghost) return;
    if (L.cool > 0) { this.hud.toast(`Habilidad recargando (${Math.ceil(L.cool)} s)`); return; }
    L.cool = COOLDOWN[this.myChar];
    if (this.myChar === 'fran') { L.rewind(); Scare.glitch(); this.hud.subtitle('Fran', 'Se editó este mensaje', CHARACTERS.fran.color); }
    if (this.isHost) this.hostAbility(this.myChar, {}); else this.net.toHost({ t: 'abil' });
  }

  // ------------------------------------------------------------------ actualización visual
  updateModels(dt) {
    for (const id of CHAR_ORDER) {
      const p = this.players[id], m = this.models[id];
      m.visible = id !== this.myChar && !p.hidden;
      m.position.set(p.x, p.ghost ? 0.25 + Math.sin(this.time * 2) * 0.1 : 0, p.z); m.rotation.y = p.ry + Math.PI;
      m.userData.parts.cone.visible = p.flash && !p.ghost && dist2(p.x, p.z, this.me.x, this.me.z) > 3.5;
      animateCharacter(m, id === this.myChar ? this.local.speed : (p.vis_speed || 0), dt, this.time);
    }
    // luz del compañero más cercano con linterna
    if (this.quality !== 'baja') {
      const mate = CHAR_ORDER.filter(c => c !== this.myChar && this.players[c].flash && !this.players[c].ghost).map(c => this.players[c]).sort((a, b) => dist2(a.x, a.z, this.me.x, this.me.z) - dist2(b.x, b.z, this.me.x, this.me.z))[0];
      if (mate && dist2(mate.x, mate.z, this.me.x, this.me.z) < 25) {
        this.mateFlash.intensity = 30; this.mateFlash.position.set(mate.x, 1.4, mate.z);
        this.mateFlash.target.position.set(mate.x - Math.sin(mate.ry) * 5, 0.6, mate.z - Math.cos(mate.ry) * 5);
      } else this.mateFlash.intensity = 0;
    }
    // linterna propia
    const L = this.local; const qd = this.quintoDist();
    const real = L.flashOn && this.me.flash, cel = !real && this.me.flash;
    let fi = real ? 55 * (L.battery < 20 ? 0.4 + L.battery / 35 : 1) : cel ? 16 : 0;
    this.flash.distance = real ? 24 : 11; this.flash.angle = real ? 0.5 : 0.62;
    if (qd < 12 && this.me.flash && Math.random() < 0.15 * (1 - qd / 12) * 3) fi *= Math.random() * 0.3;
    if (Scare.tension && Math.random() < 0.12) fi *= Math.random() * 0.2; // antes de un susto, la linterna falla
    this.flash.intensity = fi;
  }
  quintoDist() { return this.enemy.vis ? dist2(this.enemy.x, this.enemy.z, this.me.x, this.me.z) : 999; }
  updateEnemyFx(dt) {
    const E = this.enemy, q = this.qModel; q.visible = E.vis;
    const d = this.quintoDist();
    if (E.vis) {
      q.position.set(E.x, 0, E.z); q.rotation.y = E.ry;
      const glitch = E.state === 'chase' ? 0.06 : 0.01; q.scale.set(1 + (Math.random() - 0.5) * glitch, 1 + (Math.random() - 0.5) * glitch, 1);
      animateQuinto(q, dt, this.camera.position, E.state === 'chase' ? 1 : 0);
    }
    const near = clamp(1 - d / 16, 0, 1); this.qNear = near;
    Audio.setStatic(near * 0.12);
    Audio.heartbeat(Math.max(near, this.local.sanity < 30 ? 0.4 : 0, this.forceHeart || 0), dt);
    // cerca y sin perseguirte: se lo escucha respirar
    this.breathT = (this.breathT || 0) - dt;
    if (E.vis && E.state !== 'chase' && d < 9 && this.breathT <= 0) { this.breathT = 2.5 + Math.random() * 2; Audio.breath(E.x, E.z); }
    this.vibT = (this.vibT || 0) - dt;
    if (near > 0.3 && this.vibT <= 0) { this.vibT = 2.2 - near * 1.5; try { navigator.vibrate?.(60 + near * 120); } catch { } }
    if (E.state === 'chase' && !this.wasChase && d < 20) { Audio.staticBurst(0.6, 0.3); if (this.dog) this.dog.gone = true; }
    this.wasChase = E.state === 'chase';
    // alucinaciones
    for (const h of this.hallu || []) { h.t -= dt; if (h.q) animateQuinto(h.m, dt, this.camera.position, 0.5); if (h.t <= 0 || dist2(h.m.position.x, h.m.position.z, this.me.x, this.me.z) < 3) { this.scene.remove(h.m); h.dead = true; if (h.t > 0) Audio.staticBurst(0.3, 0.2); } }
    if (this.hallu) this.hallu = this.hallu.filter(h => !h.dead);
  }
  updateLamps(dt) {
    const W = this.world, E = this.enemy, t = this.time, me = this.me;
    for (const l of W.lamps) {
      let on = !l.broken;
      if (on && E.vis && dist2(l.x, l.z, E.x, E.z) < 12) on = false; // los faroles se apagan cuando pasa
      if (on && l.flicker) on = Math.sin(t * 13 + l.x) + Math.sin(t * 7.1 + l.z * 3) > -1.2;
      if (on && Scare.tension && Math.sin(t * 23 + l.x * 2) + Math.sin(t * 9.3 + l.z) > 1.1) on = false; // antes de un susto las luces fallan
      l.on = on; l.bulb.material.color.setHex(on ? (l.indoor ? 0xffe8c8 : 0xffa040) : 0x1a1a1a);
    }
    this.lampT = (this.lampT || 0) - dt;
    if (this.lampT <= 0) {
      this.lampT = 0.2;
      this.nearLamps = W.lamps.filter(l => !l.broken && dist2(l.x, l.z, me.x, me.z) < 34).sort((a, b) => dist2(a.x, a.z, me.x, me.z) - dist2(b.x, b.z, me.x, me.z)).slice(0, this.pool.length);
    }
    this.pool.forEach((pl, i) => {
      const l = this.nearLamps?.[i];
      if (!l || !l.on) { pl.intensity = 0; return; }
      pl.position.set(l.x, l.y, l.z); pl.color.copy(l.color); pl.distance = l.range; pl.intensity = 9 * l.power * (l.flicker ? 0.8 + Math.random() * 0.2 : 1);
    });
    // LOD básico: chunks lejanos invisibles
    const far = this.scene.fog.far + 22;
    for (const c of W.chunks) c.mesh.visible = Math.abs(c.x - me.x) < far && Math.abs(c.z - me.z) < far;
    // cordura baja: la niebla se cierra
    const s = this.local.sanity / 100; this.scene.fog.far = this.fogBase[1] * (0.6 + 0.4 * s); this.scene.fog.near = this.fogBase[0];
  }
  litAt(x, z) { for (const l of this.world.lamps) if (l.on && dist2(l.x, l.z, x, z) < l.range * 0.55) return true; return false; }
  nearTeammates(p, r) { return CHAR_ORDER.filter(c => this.players[c] !== p && !this.players[c].ghost && dist2(this.players[c].x, this.players[c].z, p.x, p.z) < r).length; }
  // ¿hay una pared o puerta cerrada entre (x, z) y el objeto? (muebles bajos no tapan)
  canSee(x, z, it) {
    const W = this.world, ex = it.x, ez = it.z, L = Math.hypot(ex - x, ez - z); if (L < 0.35) return true;
    const k = Math.max(0, (L - 0.3) / L), tx = x + (ex - x) * k, tz = z + (ez - z) * k; // el último tramo es el mueble donde está apoyado
    for (const c of W.colliders) {
      if (c.off || c.low || c.cam || (c.door && c.door === it.id)) continue;
      if (segBox(x, z, tx, tz, c)) return false;
    }
    return true;
  }
  updateInteract() {
    const me = this.me; let best = null, bs = 1e9; const W = this.world; const ws = this.ws || { taken: {}, flags: {} };
    const fx = -Math.sin(me.ry), fz = -Math.cos(me.ry);
    // elige lo que estás MIRANDO (con la inclinación de la cámara) y nunca a través de paredes o puertas cerradas
    const pc = Math.cos(this.local.pitch), py = Math.sin(this.local.pitch);
    if (!me.hidden && !me.ghost) for (const it of W.inter) {
      if (ws.taken[it.id] || (it.cond && it.cond(ws) === false)) continue;
      const dx = it.x - me.x, dz = it.z - me.z, d = Math.hypot(dx, dz); if (d > it.r) continue;
      const dy = (it.y ?? 1) - 1.55, d3 = Math.hypot(d, dy) || 1;
      const dot = (dx * fx * pc + dz * fz * pc + dy * py) / d3;
      if (dot < (d < 0.8 ? 0.2 : 0.72)) continue;
      if (!this.canSee(me.x, me.z, it)) continue;
      const s = (1 - dot) * 6 + d * 0.15; if (s < bs) { bs = s; best = it; }
    }
    this.focus = best;
    let label = null;
    if (me.hidden) label = 'Salir del escondite';
    else if (best) {
      label = best.label;
      if (best.kind === 'door') {
        const d = W.doors[best.id], inside = d?.T.traba && sideAway(d, me.x, me.z) === -(best.inside || 1);
        if (ws.doors[best.id] && Math.abs(+ws.doors[best.id]) < 0.5) label = 'Abrir';
        else if (ws.doors[best.id]) label = inside ? 'Cerrar y trabar' : 'Cerrar';
        else if (ws.flags['traba_' + best.id]) label = inside ? 'Destrabar y abrir' : 'Está trabada';
      }
    }
    this.hud.prompt(label);
    // resaltado (risa de Tahiel)
    if (this.highlightT > 0) { this.highlightT -= 1 / 60; this.hud.highlights(W.inter.filter(i => !ws.taken[i.id] && (!i.cond || i.cond(ws) !== false) && dist2(i.x, i.z, me.x, me.z) < 18), this.camera); }
    else this.hud.highlights(null);
  }
  render() {
    const sanity = this.local.sanity / 100;
    // la cámara del celu muestra la imagen con un poquito de retraso
    const cam = this.phone.cam, r0 = this.camera.rotation.y, p0 = this.camera.rotation.x;
    if (cam) { this.camera.rotation.y = this.phone.lag.ry; this.camera.rotation.x = this.phone.lag.pitch; }
    // un susto puede mostrar otra cámara (la foto desde atrás tuyo, la videollamada con vos mismo)
    const o = this.camOverride, mine = this.models[this.myChar];
    if (o) { this.savedCam = this.savedCam || [new THREE.Vector3(), new THREE.Quaternion()]; this.savedCam[0].copy(this.camera.position); this.savedCam[1].copy(this.camera.quaternion); this.camera.position.set(o.x, o.y, o.z); this.camera.lookAt(o.lx, o.ly, o.lz); if (o.self && mine) mine.visible = true; }
    this.renderInner(sanity);
    if (o) { this.camera.position.copy(this.savedCam[0]); this.camera.quaternion.copy(this.savedCam[1]); if (o.self && mine) mine.visible = false; }
    if (cam) { this.camera.rotation.y = r0; this.camera.rotation.x = p0; }
    this.hud.lowFx(sanity, this.qNear);
  }
  renderInner(sanity) {
    if (this.post) {
      const u = this.post.uniforms; u.time.value = this.time;
      u.ca.value = (1 - sanity) * 1.4 + this.qNear * 0.8 + (this.local.zeroT > 0 ? 1.5 : 0);
      u.vig.value = 0.3 + (1 - sanity) * 0.7; u.grain.value = 0.5 + (1 - sanity) * 0.8; u.stat.value = this.qNear * 0.25 + Scare.staticAmt;
      u.red.value = Scare.redAmt; u.camv.value = this.phone.cam ? 1 : 0; if (this.phone.cam) u.grain.value += 0.45;
      this.renderer.setRenderTarget(this.rt); this.renderer.render(this.scene, this.camera);
      this.renderer.setRenderTarget(null); this.renderer.render(this.postScene, this.postCam);
    } else this.renderer.render(this.scene, this.camera);
  }

  // ------------------------------------------------------------------ efectos varios
  hallucinate() {
    this.hud.toast('No estás bien. Respirá.'); Audio.whisper(4, 0.4);
    this.hallu = this.hallu || [];
    for (let i = 0; i < 2; i++) {
      const m = buildQuinto(); const a = this.me.ry + (Math.random() - 0.5) * 1.5; const d = 6 + Math.random() * 5;
      const [x, z] = collideCircle(this.me.x - Math.sin(a) * d, this.me.z - Math.cos(a) * d, 0.4, this.world.colliders);
      m.position.set(x, 0, z); this.scene.add(m); this.hallu.push({ m, t: 7, q: true });
    }
    // compañero falso
    const c = CHAR_ORDER.filter(k => k !== this.myChar)[(Math.random() * 3) | 0]; const f = buildCharacter(c);
    f.position.set(this.me.x - Math.sin(this.me.ry + 0.6) * 5, 0, this.me.z - Math.cos(this.me.ry + 0.6) * 5); f.rotation.y = this.me.ry; this.scene.add(f);
    this.hallu.push({ m: f, t: 6 });
  }
  burro(e) {
    Audio.shout(e.x, e.z); this.hud.subtitle('Maxi', 'BURROOOO', CHARACTERS.maxi.color);
    if (dist2(e.x, e.z, this.me.x, this.me.z) < 8) this.shake = 0.6;
    const letters = 'BURRO'.split('');
    letters.forEach((ch, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(ch, { w: 64, h: 64, bg: null, fg: '#ff3b3b', size: 56, bold: true, font: 'Impact, sans-serif' }), transparent: true, fog: false }));
      s.position.set(e.x, 1.7, e.z); s.scale.setScalar(0.7); this.scene.add(s);
      const a = e.ry + (i - 2) * 0.18; const v = new THREE.Vector3(-Math.sin(a) * 7, 1.5 + Math.random(), -Math.cos(a) * 7);
      this.fx.push({ t: 0, update: (dt) => { s.position.addScaledVector(v, dt); v.y -= 2 * dt; s.material.opacity = Math.max(0, 1 - s.t2 / 1.6); s.t2 = (s.t2 || 0) + dt; s.scale.setScalar(0.7 + s.t2); if (s.t2 > 1.6) { this.scene.remove(s); return false; } } });
    });
  }
  spawnDecoy(x, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.16), new THREE.MeshBasicMaterial({ color: 0x55ff77 })); m.position.set(x, 0.02, z); this.scene.add(m);
    let t = 10, beat = 0;
    this.fx.push({ update: dt => { t -= dt; beat -= dt; if (beat <= 0) { beat = 1.3; Audio.babble(6, 115, 0.3, x, z, true); } m.material.color.setHex(Math.sin(t * 8) > 0 ? 0x55ff77 : 0x113311); if (t <= 0) { this.scene.remove(m); return false; } } });
    this.hud.subtitle('Benja', 'esperá que te grabo un audio', CHARACTERS.benja.color);
  }
  lightning() {
    if (!this.opts.flashes) return;
    const h = this.hemi; const base = h.intensity; h.intensity = 2.5; setTimeout(() => h.intensity = base, 90); setTimeout(() => h.intensity = 1.8, 160); setTimeout(() => h.intensity = base, 230);
  }
  updateRain(dt) {
    const pos = this.rain.geometry.attributes.position; const me = this.me;
    for (let i = 0; i < pos.count; i++) { let y = pos.getY(i) - 14 * dt; if (y < 0) y += 12; pos.setY(i, y); }
    pos.needsUpdate = true; this.rain.position.set(me.x, 0, me.z);
    this.thunderT = (this.thunderT ?? 12) - dt;
    if (this.thunderT <= 0) { this.thunderT = 14 + Math.random() * 18; this.playSfx({ name: 'thunder' }); }
  }
  spawnDog() {
    const g = new THREE.Group(); const m = new THREE.MeshLambertMaterial({ color: 0x6b4a2a });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.6), m); b.position.y = 0.4; g.add(b);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.25), m); h.position.set(0, 0.55, 0.38); g.add(h);
    for (const [x, z] of [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), m); l.position.set(x, 0.15, z); g.add(l); }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.25), m); tail.position.set(0, 0.5, -0.38); tail.rotation.x = 0.6; g.add(tail);
    g.position.set(this.me.x + 2, 0, this.me.z + 1); this.scene.add(g);
    this.dog = { g, tail, x: this.me.x + 2, z: this.me.z + 1, gone: false };
  }
  updateDog(dt) {
    const d = this.dog, me = this.me;
    if (d.gone || this.quintoDist() < 18) { if (d.g.visible) { d.g.visible = false; Audio.dogYelp(d.x, d.z); this.hud.toast('El perrito desapareció.'); } d.gone = true; d.goneT = (d.goneT || 0) + dt; if (d.goneT > 25 && this.quintoDist() > 30) { d.gone = false; d.goneT = 0; d.g.visible = true; d.x = me.x + 3; d.z = me.z + 3; } return; }
    const dx = me.x - d.x, dz = me.z - d.z, l = Math.hypot(dx, dz);
    if (l > 2) { const sp = Math.min(l - 2, (l > 6 ? 5 : 2.8) * dt); [d.x, d.z] = collideCircle(d.x + dx / l * sp, d.z + dz / l * sp, 0.25, this.world.colliders); }
    if (l > 30) { d.x = me.x + 2; d.z = me.z + 2; }
    d.g.position.set(d.x, 0, d.z); d.g.rotation.y = Math.atan2(dx, dz); d.tail.rotation.y = Math.sin(this.time * 12) * 0.5;
  }
  setCopies(list) {
    for (const c of this.copies) { this.scene.remove(c.model); const i = this.world.inter.indexOf(c.it); if (i >= 0) this.world.inter.splice(i, 1); }
    this.copies = list.map(c => {
      const model = buildCharacter(c.char); model.position.set(c.x, 0, c.z); model.rotation.y = Math.PI; this.scene.add(model);
      const it = { id: c.id, kind: 'copy', x: c.x, z: c.z, y: 1, r: 2.2, label: `Señalar a este ${CHARACTERS[c.char].name}: "¡Vos sos la copia!"` }; this.world.inter.push(it);
      Audio.staticBurst(0.4, 0.3);
      return { ...c, model, it };
    });
  }
  updateCopies(dt) { for (const c of this.copies) { c.model.rotation.y = Math.atan2(this.me.x - c.x, this.me.z - c.z); animateCharacter(c.model, 0, dt, this.time); } }
  bubble(model, text) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(text, { w: 512, h: 96, bg: '#e8efe9', fg: '#111', size: 30 }), fog: false }));
    s.scale.set(2.4, 0.45, 1); s.position.y = 2.6; model.add(s); setTimeout(() => model.remove(s), 6000);
  }
  clearFx() {
    this.fx = []; if (this.dog) { this.scene.remove(this.dog.g); this.dog = null; }
    for (const h of this.hallu || []) this.scene.remove(h.m); this.hallu = [];
    this.setCopies([]); this.decoy = null;
  }
  voiceInfo(pid) {
    const c = CHAR_ORDER.find(k => this.players[k].peer === pid); if (!c) return null;
    const p = this.players[c]; const d = dist2(p.x, p.z, this.me.x, this.me.z);
    const qn = this.enemy.vis ? clamp(1 - Math.min(dist2(this.enemy.x, this.enemy.z, p.x, p.z), dist2(this.enemy.x, this.enemy.z, this.me.x, this.me.z)) / 12, 0, 1) : 0;
    return { d, quintoNear: qn, deadSpeaker: p.ghost, iAmDead: this.me.ghost };
  }
  ending(e) {
    this.running = false; Audio.stopDrone(); Audio.stopRain(); Voice.stop(); document.exitPointerLock?.();
    this.hud.ending(e, () => { this.destroy(); this.onExit?.(); });
  }
  destroy() {
    this.running = false; removeEventListener('resize', this.resize); this.world?.dispose(); this.renderer.dispose();
    $('#game').classList.add('hidden'); this.hud.hide(); Voice.stop(); Audio.stopDrone(); Audio.stopRain();
  }
  initHUD() { this.hud = makeHUD(this); }
}
const PI2 = Math.PI * 2;

// --------------------------------------------------------------------- efectos de vehículos
function busFx(W) {
  const b = W.bus; if (!b) return { update: () => false }; b.visible = true; let t = 0;
  return { update(dt) { t += dt; b.position.set(-75 + t * 22, 0, 2.5); if (t > 7) { b.visible = false; return false; } } };
}
function trainFx(W, mode, G) {
  const tr = W.train; if (!tr) return { update: () => false }; let t = 0;
  let q = null, faces = null;
  if (mode === 'pass') {
    q = buildQuinto(); q.scale.setScalar(0.8); q.position.set(-1.2, 0, 18.5); tr.add(q);
    // el Quinto en todas las ventanillas: la misma cara, mirando para el mismo lado
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#b9b9b2'; c.beginPath(); c.ellipse(32, 36, 17, 24, 0, 0, 7); c.fill();
    c.fillStyle = '#000'; c.fillRect(20, 28, 9, 7); c.fillRect(36, 28, 9, 7); c.fillStyle = '#fff'; c.fillRect(24, 31, 2, 2); c.fillRect(40, 31, 2, 2); c.fillStyle = '#200'; c.fillRect(18, 48, 28, 2);
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide });
    faces = new THREE.Group(); const geo = new THREE.PlaneGeometry(0.7, 0.8);
    // en todos los vagones menos el último (el de atrás, i = 0): ése pasa vacío
    for (let i = 1; i < 4; i++) for (let k = -3; k <= 3; k++) for (const sx of [-1.53, 1.53]) { const f = new THREE.Mesh(geo, mat); f.position.set(sx, 1.45, i * 18.5 + k * 2.2); f.rotation.y = sx > 0 ? PI2 / 4 : -PI2 / 4; faces.add(f); }
    tr.add(faces);
  }
  return {
    update(dt) {
      t += dt;
      if (mode === 'pass') { tr.position.z = -160 + t * 36; if (q) animateQuinto(q, dt, G.camera.position, 0); if (t > 9) { if (q) tr.remove(q); if (faces) tr.remove(faces); tr.position.z = -200; return false; } }
      else { const k = Math.min(1, t / 6); tr.position.z = -150 + (1 - (1 - k) * (1 - k)) * 120; if (t > 6.5) return false; }
    },
  };
}

// --------------------------------------------------------------------- HUD
function makeHUD(G) {
  const hud = $('#hud'); hud.classList.remove('hidden');
  const el = id => document.getElementById(id);
  const ch = CHARACTERS[G.myChar];
  el('h-char').textContent = ch.name; el('h-char').style.color = ch.color;
  el('h-abil').textContent = ch.ability; el('b-abil').textContent = '⚡';
  const mm = el('minimap'), mctx = mm.getContext('2d');
  let toastT = 0, subT = 0, peekT = 0, exT = 0, mmT = 0;
  const marks = [];
  const H = {
    toast(t) { const d = el('toast'); d.textContent = t; d.classList.add('on'); toastT = 4 + t.length / 25; },
    subtitle(name, text, color) { const d = el('subs'); d.innerHTML = `<b style="color:${color}">${name}:</b> ${text.replace(/</g, '&lt;')}`; d.classList.add('on'); subT = 3.5; },
    peek(t) { const d = el('peek'); d.textContent = '💬 ' + t; d.classList.add('on'); peekT = 4; },
    examine(t) { const d = el('examine'); d.textContent = t; d.classList.add('on'); exT = 5 + t.length / 30; },
    recuerdo(top, name, sub) { const d = el('examine'); d.innerHTML = `<small>${top}</small><br><b>${name.replace(/</g, '&lt;')}</b><br><small>${sub}</small>`; d.classList.add('on'); exT = 6; },
    note(t, n) { const d = el('examine'); d.innerHTML = `<small>MENSAJE PERDIDO ${n}/40</small><br>${t.replace(/</g, '&lt;')}`; d.classList.add('on'); exT = 6; },
    prompt(label) { const d = el('prompt'); if (label) { d.textContent = (isTouch ? '✋ ' : '[E] ') + label; d.classList.add('on'); } else d.classList.remove('on'); },
    mic(on) { el('h-mic').style.display = on ? 'block' : 'none'; },
    objective() {
      const s = G.chapter.steps[G.ws?.step || 0]; el('h-obj').textContent = s ? s.obj : '';
    },
    chapterCard(n, title, sub) {
      const c = el('card'); c.innerHTML = `<div class="c-n">CAPÍTULO ${n}</div><div class="c-t">${title}</div><div class="c-s">${sub}</div>`;
      c.classList.add('on'); setTimeout(() => c.classList.remove('on'), 4200); setTimeout(() => H.objective(), 100);
    },
    highlights(list, cam) {
      const box = el('marks');
      if (!list) { if (box.childElementCount) box.innerHTML = ''; return; }
      box.innerHTML = '';
      const v = new THREE.Vector3();
      for (const it of list) { v.set(it.x, (it.y || 1) + 0.4, it.z).project(cam); if (v.z > 1) continue; const d = document.createElement('div'); d.className = 'mark'; d.textContent = '◆'; d.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; box.appendChild(d); }
    },
    keypad(cb) {
      const k = el('keypad'); k.classList.add('on'); document.exitPointerLock?.(); Input.typing = true;
      let code = ''; const disp = k.querySelector('.k-disp'); disp.textContent = '____';
      k.querySelectorAll('button').forEach(b => b.onclick = () => {
        const v = b.dataset.k; Audio.click();
        if (v === 'x') { k.classList.remove('on'); Input.typing = false; return; }
        if (v === 'c') code = ''; else if (code.length < 4) code += v;
        disp.textContent = code.padEnd(4, '_');
        if (code.length === 4) { setTimeout(() => { k.classList.remove('on'); Input.typing = false; cb(code); }, 250); }
      });
    },
    lowFx(s, qn) {
      el('vignette').style.opacity = (0.55 + (1 - s) * 0.45).toFixed(2);
      el('static').style.opacity = Math.min(0.6, qn * 0.35 + Scare.staticAmt * 0.6).toFixed(2);
      el('ghostfx').style.opacity = G.me.ghost ? 1 : 0;
      el('red').style.opacity = G.post ? 0 : Scare.redAmt.toFixed(2);
    },
    update(dt) {
      if ((toastT -= dt) <= 0) el('toast').classList.remove('on');
      if ((subT -= dt) <= 0) el('subs').classList.remove('on');
      if ((peekT -= dt) <= 0) el('peek').classList.remove('on');
      if ((exT -= dt) <= 0) el('examine').classList.remove('on');
      if (G.pinShared > 0) G.pinShared -= dt;
      const L = G.local;
      el('bar-san').style.width = L.sanity + '%'; el('bar-bat').style.width = L.battery + '%'; el('bar-sta').style.width = L.stamina + '%';
      el('h-pilas').textContent = '🔋×' + L.pilas;
      const pb = G.phone.bat; el('bar-cel').style.width = pb + '%'; el('t-cel').textContent = `CELU ${Math.ceil(pb)}%`;
      el('h-clock').textContent = clockText(G.ws?.clock); el('h-clock').classList.toggle('late', !!G.ws?.clock);
      el('b-cam').classList.toggle('active', G.phone.cam);
      el('h-cd').textContent = L.cool > 0 ? Math.ceil(L.cool) + 's' : 'LISTA';
      el('b-abil').classList.toggle('cd', L.cool > 0);
      el('b-flash').classList.toggle('active', G.me.flash);
      el('bar-bat').parentNode.style.opacity = G.ws?.flags?.noflash ? 0.35 : 1;
      if ((mmT -= dt) <= 0) { mmT = 0.15; drawMap(); }
    },
    pause: null,
    hide() { hud.classList.add('hidden'); },
    ending(e, done) {
      const box = el('ending'); box.classList.remove('dawn'); box.classList.add('on'); box.innerHTML = '<div class="e-chat"></div>';
      const chat = box.querySelector('.e-chat'); let t = 0;
      const line = (html, cls = 'e-msg', delay = 1600) => { t += delay; setTimeout(() => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; chat.appendChild(d); box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' }); Audio.notif(cls.includes('bad')); }, t); };
      const nm = (c) => `<b style="color:${CHARACTERS[c].color}">${CHARACTERS[c].name}</b>`;
      const type = e.type || (e.good ? 'good' : 'bad'), ch = e.choices || {};
      const esc2 = x => String(x).replace(/</g, '&lt;');
      if (type === 'good') {
        // amanece: la pantalla pasa de negro a celeste y naranja, y se escucha la Ruta 3
        box.classList.add('dawn'); Audio.bus(14); setTimeout(() => Audio.bus(10), 6000);
        line(`<i>${GROUP_NAME}</i>`, 'e-sys', 400);
        line(`Escribieron: "${esc2(e.name)}"`, 'e-sys');
        line('████████ salió del grupo', 'e-sys', 2200);
        line('<small>amanece sobre la Ruta 3. Pasa un camión. Después, otro.</small>', 'e-sys', 2200);
        line(`${nm('tahiel')}: ¿murió alguien? JAJSJSJS`);
        line(`${nm('fran')}: literal no estoy enojado <small>(Se editó este mensaje)</small>`);
        line(`${nm('maxi')}: bueno, ¿alguien quiere jugar Apex?`);
        line(`${nm('benja')}: jijo`);
        if (e.bat != null) line(`<small>🔋 ${Math.round(e.bat)}% de batería. ${e.bat < 25 ? 'Llegaron raspando.' : 'Les sobró para mandar un sticker.'}</small>`, 'e-sys');
        if (ch.c5_quinto === 'perdon') line('<small>Antes de irse, el Quinto marcó como leído el "perdón".</small>', 'e-sys');
        line('<h2>FINAL BUENO</h2><h3>SALIÓ DEL GRUPO</h3><p>Son cuatro otra vez.</p>', 'e-end', 2600);
      } else if (type === 'bitter') {
        const tr = e.trapped || 'tahiel';
        line(`<i>${GROUP_NAME}</i>`, 'e-sys', 400);
        line('🔋 1%', 'e-sys'); line('El celu se apagó al pie de la antena.', 'e-sys', 2000);
        line('<small>pantalla negra. tu reflejo. la luz roja, arriba, sigue titilando.</small>', 'e-sys', 2400);
        line(`<b>Participantes:</b><br>${CHAR_ORDER.map(c => c === tr ? `<span class="e-gray">${CHARACTERS[c].name} · últ. vez 3:33</span>` : nm(c)).join('<br>')}<br><b>████████</b>`, 'e-sys', 2400);
        line(`${nm(tr)}: <span class="e-gray">chicos</span>`, 'e-msg bad', 2400);
        line(`${nm(tr)}: <span class="e-gray">sigo acá</span>`, 'e-msg bad', 2000);
        line(`<h2>FINAL AMARGO</h2><h3>SIN BATERÍA</h3><p>${CHARACTERS[tr].name} era el que más le había enseñado al Quinto. Se quedó adentro del grupo.</p>`, 'e-end', 2600);
      } else {
        line(`<i>${GROUP_NAME}</i>`, 'e-sys', 400);
        line(`Escribieron: "${esc2(e.name)}"`, 'e-sys');
        line('████████ se unió al grupo', 'e-sys', 2200);
        line(`${nm('tahiel')}: JAJSJSJS`, 'e-msg', 2200);
        line('📷 <small>La cámara del celu muestra a Tahiel, solo, en la reserva. No tiene el celu en la mano. No se está riendo.</small>', 'e-sys', 2600);
        line(`${nm('tahiel')}: JAJSJSJS`, 'e-msg bad', 2400);
        line(`<b>Participantes:</b><br>${CHAR_ORDER.map(c => nm(c)).join('<br>')}<br><b>████████</b> <i>(foto de perfil: ${CHARACTERS[e.photo || 'tahiel'].name})</i>`, 'e-sys');
        line('<h2>FINAL MALO</h2><h3>SE UNIÓ AL GRUPO</h3><p>Eligieron mal. Ahora son cinco, y uno de los cinco escribe exactamente como Tahiel.</p>', 'e-end', 2600);
      }
      line(`<div class="credits">UP IR AL POCO: 3:33<br><br>Tahiel · Maxi · Benja · Fran<br>Gregorio de Laferrere, La Matanza<br><small>Los lugares son reales. Todo lo demás es ficción.</small><br><br>Gracias por jugar.</div>`, 'e-end', 3000);
      if (e.secret) {
        line('<small>escena post-créditos</small>', 'e-sys', 4000);
        line('<small>mensaje 244</small>', 'e-sys', 1500);
        line(`<span class="e-typing">████████ está escribiendo…</span>`, 'e-sys', 1500);
        line('████████: nueve meses es mucho tiempo sin hablar. no lo vuelvan a hacer', 'e-msg bad', 3200);
        line('████████ salió del grupo', 'e-sys', 2600);
        line('<h2>FINAL SECRETO</h2><h3>EL MENSAJE 244</h3>', 'e-end', 2500);
      }
      t += 3500; setTimeout(() => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Volver al menú'; b.onclick = () => { box.classList.remove('on'); done(); }; chat.appendChild(b); }, t);
    },
  };
  function drawMap() {
    const W = G.world, me = G.me, S = 140, R = 32, k = S / (2 * R);
    mctx.fillStyle = 'rgba(5,8,10,0.85)'; mctx.fillRect(0, 0, S, S);
    mctx.save(); mctx.translate(S / 2, S / 2); mctx.rotate(me.ry); mctx.translate(-me.x * k, -me.z * k);
    mctx.fillStyle = '#3b4148';
    for (const b of W.colliders) { if (b.off || b.door) continue; if (b.x1 < me.x - R * 1.5 || b.x0 > me.x + R * 1.5 || b.z1 < me.z - R * 1.5 || b.z0 > me.z + R * 1.5) continue; mctx.fillRect(b.x0 * k, b.z0 * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); }
    const rp = G.chapterCfg.respawn; mctx.fillStyle = '#4f4'; mctx.fillRect(rp[0] * k - 2, rp[1] * k - 2, 4, 4);
    for (const id of CHAR_ORDER) { if (id === G.myChar) continue; const p = G.players[id]; mctx.fillStyle = p.ghost ? '#88a' : CHARACTERS[id].color; mctx.beginPath(); mctx.arc(p.x * k, p.z * k, 3, 0, 7); mctx.fill(); }
    // pin rojo de Benja (o compartido)
    const pin = G.objectivePin();
    if (pin && (G.myChar === 'benja' || G.pinShared > 0)) { mctx.fillStyle = '#f33'; mctx.beginPath(); mctx.arc(pin[0] * k, pin[1] * k - 4, 4, 0, 7); mctx.fill(); mctx.beginPath(); mctx.moveTo(pin[0] * k - 3, pin[1] * k - 3); mctx.lineTo(pin[0] * k + 3, pin[1] * k - 3); mctx.lineTo(pin[0] * k, pin[1] * k + 3); mctx.fill(); }
    mctx.restore();
    mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(S / 2, S / 2 - 6); mctx.lineTo(S / 2 - 4, S / 2 + 4); mctx.lineTo(S / 2 + 4, S / 2 + 4); mctx.fill();
  }
  return H;
}

// Estado de la historia que viaja entre capítulos (lo maneja el anfitrión y va dentro de ws.story).
// rec: Recuerdos conseguidos · huella: cuánto "aprendió" el Quinto de cada uno · choices: decisiones.
function normStory(st, ch) {
  const s = st ? JSON.parse(JSON.stringify(st)) : {};
  s.rec = s.rec || {}; s.huella = s.huella || {}; s.choices = s.choices || {};
  for (const c of CHAR_ORDER) s.huella[c] = s.huella[c] || 0;
  // los Recuerdos son obligatorios para terminar su capítulo: si se empieza más adelante, ya los tienen
  for (const id of RECUERDO_ORDER) if (RECUERDOS[id].ch < ch) s.rec[id] = true;
  return s;
}
