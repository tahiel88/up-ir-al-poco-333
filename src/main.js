// main.js — arranque, menús, sala de espera (lobby) estilo chat, opciones y galería.
import './style.css';
import { Net, roomLink, clientKey } from './network.js';
import { Game } from './game.js';
import { Input, isTouch } from './input.js';
import { Audio } from './audio.js';
import { Scare } from './screamer.js';
import { CHARACTERS, CHAR_ORDER, COLLECTIBLES } from './data.js';
import { loadOptions, saveOptions, loadSave, loadGallery } from './save.js';
import { CHAPTERS } from './chapters.js';

const $ = s => document.querySelector(s);
const opts = loadOptions();
const DEBUG = new URLSearchParams(location.search).has('debug');
let game = null, net = null, lobby = null;

if (isTouch) document.body.classList.add('touch');
// textura de estática para el overlay
(() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); document.documentElement.style.setProperty('--noise', `url(${c.toDataURL()})`); })();

Input.init($('#game')); applyOpts();
document.addEventListener('pointerlockchange', () => document.body.classList.toggle('unlocked', !document.pointerLockElement));
document.body.classList.add('unlocked');

function show(id) { document.querySelectorAll('#screens .screen').forEach(s => s.classList.toggle('on', s.id === id)); }
function hideScreens() { document.querySelectorAll('#screens .screen').forEach(s => s.classList.remove('on')); }
function msgBox(title, text, ok) { $('#msg-title').textContent = title; $('#msg-text').textContent = text; show('s-msg'); $('#msg-ok').onclick = () => { ok ? ok() : show('s-menu'); }; }
function applyOpts() { Audio.setVolume(opts.volume); Input.sens = opts.sensitivity; Input.invertY = opts.invertY; Scare.setOptions(opts); Input.setGyro(opts.gyro && isTouch); }

// ---------------------------------------------------------------- advertencia
$('#w-ok').onclick = () => { Audio.init(); afterWarn(); };
$('#w-noflash').onclick = () => { opts.flashes = false; saveOptions(opts); applyOpts(); Audio.init(); afterWarn(); };
function afterWarn() {
  const sala = new URLSearchParams(location.search).get('sala');
  refreshMenu();
  if (sala) joinRoom(sala); else show('s-menu');
}
function refreshMenu() {
  const sv = loadSave(); $('#m-save').textContent = sv ? `Partida guardada en este dispositivo: Capítulo ${sv.ch}` : '';
  const fill = sel => { sel.innerHTML = ''; const max = DEBUG ? CHAPTERS.length : Math.min(CHAPTERS.length, sv ? sv.ch : 1); for (let i = 1; i <= max; i++) { const o = document.createElement('option'); o.value = i; o.textContent = `Cap. ${i}: ${CHAPTERS[i - 1].title}`; sel.appendChild(o); } sel.value = Math.min(max, sv ? sv.ch : 1); };
  fill($('#l-chapter')); fill($('#solo-chapter'));
}

// ---------------------------------------------------------------- menú
$('#m-solo').onclick = () => { renderPick($('#solo-pick'), {}, null, c => startSolo(c)); show('s-solo'); };
$('#solo-back').onclick = () => show('s-menu');
$('#m-create').onclick = () => createRoom();
$('#m-join').onclick = () => { const c = $('#m-code').value.trim(); if (/^\d{4}$/.test(c)) joinRoom(c); else msgBox('Código inválido', 'El código de la sala tiene 4 números.'); };
$('#m-code').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('#m-join').click(); });
$('#m-options').onclick = () => { optsBack = 's-menu'; openOptions(); };
$('#m-gallery').onclick = () => {
  const g = loadGallery(); $('#g-count').textContent = `${g.size}/${COLLECTIBLES.length}`;
  $('#g-list').innerHTML = COLLECTIBLES.map(([w, t], i) => g.has(i) ? `<div><b style="color:${CHARACTERS[w]?.color || '#aaa'}">${CHARACTERS[w]?.name || '???'}:</b> ${t}</div>` : `<div class="lock">${i + 1}. ????????</div>`).join('');
  show('s-gallery');
};
$('#g-back').onclick = () => show('s-menu');

// ---------------------------------------------------------------- opciones
let optsBack = 's-menu';
function openOptions() {
  for (const k of Object.keys(opts)) { const el = $('#o-' + k); if (!el) continue; if (el.type === 'checkbox') el.checked = !!opts[k]; else el.value = opts[k]; }
  show('s-options');
}
document.querySelectorAll('#s-options input, #s-options select').forEach(el => el.addEventListener('change', () => {
  const k = el.id.slice(2); opts[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; saveOptions(opts); applyOpts();
  if (game) game.opts = opts;
}));
$('#o-back').onclick = () => show(optsBack);

// ---------------------------------------------------------------- elegir personaje
function renderPick(box, taken, mine, onPick) {
  box.innerHTML = '';
  for (const id of CHAR_ORDER) {
    const c = CHARACTERS[id]; const d = document.createElement('button'); d.className = 'pick';
    const who = taken[id]; if (id === mine) d.classList.add('mine'); else if (who) d.classList.add('taken');
    d.innerHTML = `<b style="color:${c.color}">${c.name}</b><div class="ab">⚡ ${c.ability}</div><div class="who">${id === mine ? 'vos' : who ? who : 'libre (NPC)'}</div>`;
    d.title = c.abilityDesc;
    d.onclick = () => { if (!who || id === mine) onPick(id); };
    box.appendChild(d);
  }
}

// ---------------------------------------------------------------- un jugador
function startSolo(char) {
  const n = +$('#solo-chapter').value || 1;
  const roster = Object.fromEntries(CHAR_ORDER.map(c => [c, { ctrl: c === char ? 'human' : 'ai', peer: null }]));
  net = new Net(); net.startOffline();
  const sv = loadSave();
  startGame({ net, isHost: true, offline: true, myChar: char, roster, chapter: n, notes: sv?.notes, story: sv && sv.ch === n ? sv.story : null });
}

function startGame(o) {
  hideScreens(); Audio.init();
  if (isTouch) { document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); }
  game = new Game({ ...o, options: opts, onExit: () => { game = null; if ($('#dbg')) $('#dbg').style.display = 'none'; net?.close(); net = null; lobby = null; history.replaceState(null, '', location.pathname + keepPeerParam()); refreshMenu(); show('s-menu'); } });
  game.hud.pause = () => openPause();
  if (DEBUG) { window.__game = game; if (o.isHost) debugPanel(); }
  if (o.isHost && !o.offline) game.lobbyHook = (d, from) => hostLobbyMsg(d, from);
  $('#b-pause').onclick = () => openPause();
  $('#p-help').innerHTML = isTouch
    ? 'Joystick izquierdo: moverte (al borde = correr) · Arrastrá a la derecha: mirar<br>✋ acción · 🔦 linterna · ⚡ habilidad · 📱 celu · 🎙 hablar · 🔋 dar pila'
    : 'WASD moverte · Shift correr · Mouse mirar · E acción · F linterna · Q habilidad<br>TAB celu · V (mantener) hablar · G dar pila · Esc pausa';
}
// selector de capítulo para probar rápido (sólo con ?debug=1, sólo el anfitrión)
function debugPanel() {
  let d = $('#dbg'); if (!d) { d = document.createElement('div'); d.id = 'dbg'; document.body.appendChild(d); }
  d.innerHTML = '<b>DEBUG</b> ' + CHAPTERS.map(c => `<button data-n="${c.n}">${c.n}</button>`).join('') + ' <button data-s="1">paso+</button>';
  d.style.display = '';
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b || !game) return;
    if (b.dataset.n) game.emitEv({ k: 'chap', n: +b.dataset.n });
    else if (b.dataset.s) game.D.setStep(Math.min(game.chapter.steps.length - 1, game.ws.step + 1));
  };
}
function keepPeerParam() { const q = new URLSearchParams(location.search); const o = new URLSearchParams(); if (q.get('peer')) o.set('peer', q.get('peer')); if (q.has('debug')) o.set('debug', q.get('debug') || '1'); const s = o.toString(); return s ? '?' + s : ''; }
function openPause() { document.exitPointerLock?.(); show('s-pause'); }
$('#p-resume').onclick = () => { hideScreens(); if (!isTouch) $('#game').requestPointerLock?.(); };
$('#p-options').onclick = () => { optsBack = 's-pause'; openOptions(); };
$('#p-exit').onclick = () => { if (game) { game.destroy(); game.onExit(); } };

// ---------------------------------------------------------------- sala online (anfitrión)
async function createRoom() {
  net = new Net(); show('s-lobby'); setLobbyUI(true);
  $('#l-code').textContent = 'Creando sala…'; $('#l-log').innerHTML = '';
  try { await net.createRoom(); }
  catch (e) { return msgBox('No se pudo crear la sala', 'Revisá tu conexión a internet. (' + (e.type || e.message) + ')'); }
  lobby = { started: false, slots: {}, members: new Map(), log: [] };
  lobby.members.set(net.myPeerId, { key: 'host', char: null, host: true });
  const link = roomLink(net.code);
  $('#l-code').innerHTML = `Código de la sala: <b>${net.code}</b>`;
  $('#l-copy').onclick = async () => { try { await navigator.clipboard.writeText(link); $('#l-copy').textContent = '¡Copiado!'; } catch { prompt('Copiá este link:', link); } setTimeout(() => $('#l-copy').textContent = 'Copiar link para el grupo', 1500); };
  lobbyLog('Se creó el grupo "up ir al poco 🆙"');
  net.on('msg', (d, from) => hostLobbyMsg(d, from));
  net.on('leave', peer => {
    const m = lobby?.members.get(peer); if (!m) return; lobby.members.delete(peer);
    if (m.char) { if (lobby.started) game?.playerLeft(m.char); else delete lobby.slots[m.char]; lobbyLog(`${CHARACTERS[m.char].name} salió del grupo`); }
    hostBroadcastLobby();
  });
  hostRenderLobby();
}
function lobbyLog(t) { if (!lobby) return; lobby.log.push(t); if (lobby.log.length > 30) lobby.log.shift(); }
function hostLobbyMsg(d, from) {
  if (!lobby) return;
  if (d.t === 'hello') {
    // ¿vuelve alguien que se había desconectado? (mismo link, misma identidad)
    const prev = CHAR_ORDER.find(c => lobby.slots[c]?.key === d.key && ![...lobby.members.values()].some(m => m.char === c && m.key === d.key));
    lobby.members.set(from, { key: d.key, char: null });
    if (prev && lobby.started) { lobby.members.get(from).char = prev; lobby.slots[prev].peer = from; game.playerJoined(prev, from, d.key); lobbyLog(`${CHARACTERS[prev].name} volvió al grupo`); }
    else if (prev) { lobby.members.get(from).char = prev; lobby.slots[prev].peer = from; lobbyLog(`${CHARACTERS[prev].name} volvió al grupo`); }
    hostBroadcastLobby(); return;
  }
  if (d.t === 'pick') {
    const m = lobby.members.get(from); if (!m || m.char) return;
    const c = d.char; if (!CHARACTERS[c]) return;
    const takenNow = lobby.started ? game.players[c].ctrl === 'human' : !!lobby.slots[c];
    if (takenNow) return hostBroadcastLobby();
    m.char = c; lobby.slots[c] = { key: m.key, peer: from };
    lobbyLog(`${CHARACTERS[c].name} se unió al grupo`);
    if (lobby.started) game.playerJoined(c, from, m.key);
    hostBroadcastLobby();
  }
}
function lobbyState() {
  const taken = {};
  for (const c of CHAR_ORDER) {
    if (lobby.started && game) { if (game.players[c].ctrl === 'human') taken[c] = CHARACTERS[c].name; }
    else if (lobby.slots[c]) taken[c] = lobby.slots[c].peer === net.myPeerId ? 'anfitrión' : 'tomado';
  }
  return { t: 'lobby', taken, log: lobby.log, started: lobby.started, code: net.code, n: lobby.members.size };
}
function hostBroadcastLobby() {
  const st = lobbyState();
  for (const [peer, m] of lobby.members) if (!m.host) net.to(peer, { ...st, mine: m.char });
  if (!lobby.started) hostRenderLobby();
}
function hostRenderLobby() {
  const st = lobbyState(); const me = lobby.members.get(net.myPeerId);
  renderLobbyCommon(st, me.char, c => {
    if (lobby.slots[c] && lobby.slots[c].peer !== net.myPeerId) return;
    if (me.char) delete lobby.slots[me.char];
    me.char = c; lobby.slots[c] = { key: 'host', peer: net.myPeerId }; lobbyLog(`${CHARACTERS[c].name} (anfitrión) eligió personaje`); hostBroadcastLobby();
  });
  $('#l-start').disabled = !me.char;
  $('#l-start').onclick = () => hostStart();
}
function renderLobbyCommon(st, mine, onPick) {
  $('#l-log').innerHTML = st.log.map(t => `<div class="p-sys">${t.replace(/</g, '&lt;')}</div>`).join('');
  $('#l-log').scrollTop = 1e9;
  $('#l-sub').textContent = `${st.n} en la sala · ${Object.keys(st.taken).length}/4 personajes elegidos · los que falten los maneja la IA`;
  renderPick($('#l-pick'), st.taken, mine, onPick);
}
function setLobbyUI(host) {
  $('#l-start').style.display = host ? '' : 'none'; $('#l-chapter').style.display = host ? '' : 'none'; $('#l-copy').style.display = '';
  $('#l-back').onclick = () => { net?.close(); net = null; lobby = null; history.replaceState(null, '', location.pathname + keepPeerParam()); show('s-menu'); };
}
function hostStart() {
  const me = lobby.members.get(net.myPeerId); if (!me.char) return;
  const roster = Object.fromEntries(CHAR_ORDER.map(c => [c, lobby.slots[c] ? { ctrl: 'human', peer: lobby.slots[c].peer, key: lobby.slots[c].key } : { ctrl: 'ai', peer: null }]));
  const ch = +$('#l-chapter').value || 1; const notes = loadSave()?.notes || [];
  lobby.started = true;
  for (const [peer, m] of lobby.members) if (!m.host && m.char) net.to(peer, { t: 'start', you: m.char, roster, ch, notes });
  const sv = loadSave();
  startGame({ net, isHost: true, myChar: me.char, roster, chapter: ch, notes, story: sv && sv.ch === ch ? sv.story : null });
  hostBroadcastLobby();
}

// ---------------------------------------------------------------- sala online (cliente)
async function joinRoom(code) {
  net = new Net(); show('s-lobby'); setLobbyUI(false);
  $('#l-code').textContent = `Conectando a la sala ${code}…`; $('#l-log').innerHTML = ''; $('#l-pick').innerHTML = '';
  $('#l-copy').onclick = async () => { const link = roomLink(code); try { await navigator.clipboard.writeText(link); } catch { prompt('Copiá este link:', link); } };
  try { await net.joinRoom(code); }
  catch (e) { return msgBox('No se pudo entrar', `No encontré la sala ${code}. Fijate el código o que el anfitrión tenga la sala abierta.`); }
  history.replaceState(null, '', roomLink(code).replace(location.origin, ''));
  $('#l-code').innerHTML = `Sala <b>${code}</b> · conectado`;
  const key = clientKey();
  net.on('msg', d => {
    if (d.t === 'lobby') {
      if (game) return;
      renderLobbyCommon(d, d.mine, c => net.toHost({ t: 'pick', char: c }));
      if (d.started && d.mine) $('#l-sub').textContent = 'Entrando a la partida…';
      else if (d.started) $('#l-sub').textContent = 'La partida ya empezó: elegí un personaje libre (lo maneja la IA) para entrar.';
    } else if (d.t === 'start') {
      if (game) return;
      startGame({ net, isHost: false, myChar: d.you, roster: d.roster, chapter: d.ch, ws: d.ws, pos: d.pos, notes: d.notes });
    } else if (game) game.onClientMsg(d);
  });
  net.on('hostlost', () => {
    if (game) { game.destroy(); game = null; }
    msgBox('Se cortó la conexión', 'El anfitrión se desconectó o cerró la sala. Si vuelve a abrirla, entrá de nuevo con el link.', () => location.reload());
  });
  net.toHost({ t: 'hello', key });
}

// evita que el navegador haga scroll/zoom raro en el celu
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('beforeunload', () => net?.close());
