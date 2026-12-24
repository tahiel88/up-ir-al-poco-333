// phone-ui.js — el celular dentro del juego: chat grupal oscuro y genérico.
// Mensajes de la historia, de los jugadores reales y del Quinto haciéndose pasar por ellos.
// PISTA: los mensajes falsos no tienen la doble palomita de leído, o llegan con hora 3:33.
import { GROUP_NAME, RECUERDOS, RECUERDO_ORDER, CHARACTERS } from './data.js';
import { Audio } from './audio.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const PhoneUI = {
  open: false, unread: 0, cb: {}, members: [], msgs: new Map(),
  init(cb) {
    this.cb = cb; if (this.el) return;
    this.el = document.getElementById('phone');
    this.list = this.el.querySelector('.p-list');
    this.input = this.el.querySelector('.p-input');
    this.typingEl = this.el.querySelector('.p-typing');
    this.el.querySelector('.p-title').textContent = GROUP_NAME;
    this.el.querySelector('.p-send').addEventListener('click', () => this.send());
    this.input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') this.send(); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); this.toggle(false); } });
    this.input.addEventListener('focus', () => this.cb.onTyping?.(true));
    this.input.addEventListener('blur', () => this.cb.onTyping?.(false));
    this.el.querySelector('.p-close').addEventListener('click', () => this.toggle(false));
    this.el.querySelector('.p-head').addEventListener('click', () => this.showMembers());
    this.badge = document.getElementById('phone-badge');
    this.recEl = this.el.querySelector('.p-rec');
    this.el.querySelectorAll('.p-tabs button').forEach(b => b.addEventListener('click', () => this.tab(b.dataset.tab)));
    this.recEl.addEventListener('click', e => { const b = e.target.closest('[data-mem]'); if (b) this.cb.onMemory?.(b.dataset.mem); });
    this.setRecuerdos({});
  },
  toggle(v = !this.open) {
    this.open = v; this.el.classList.toggle('open', v);
    if (v) { this.unread = 0; this.updBadge(); this.list.scrollTop = 1e9; this.cb.onOpen?.(); }
    else { this.input.blur(); this.cb.onClose?.(); }
  },
  // pestañas del celu: chat / recuerdos
  tab(name) {
    this.cur = name; this.el.dataset.tab = name;
    this.el.querySelectorAll('.p-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  },
  setRecuerdos(rec) {
    const k = JSON.stringify(rec || {}); if (k === this.recKey) return; this.recKey = k;
    const n = RECUERDO_ORDER.filter(id => rec?.[id]).length;
    this.recEl.innerHTML = `<div class="r-head">RECUERDOS ${n}/4<br><small>Los 4 son necesarios para la antena.</small></div>` + RECUERDO_ORDER.map(id => {
      const r = RECUERDOS[id], c = CHARACTERS[r.char];
      return rec?.[id] ? `<div class="r-item"><span class="r-ic">${r.icon}</span><div><b>${r.name}</b><br><small style="color:${c.color}">audio de ${c.name} · ${r.when}</small></div><button data-mem="${id}">▶ ${r.dur}</button></div>`
        : `<div class="r-item lock"><span class="r-ic">?</span><div><b>????????</b><br><small>Capítulo ${r.ch}</small></div></div>`;
    }).join('');
  },
  updBadge() { this.badge.textContent = this.unread || ''; this.badge.style.display = this.unread ? 'block' : 'none'; },
  send() {
    const t = this.input.value.trim(); if (!t) return; this.input.value = '';
    if (this.nameCb) { const cb = this.nameCb; this.nameCb = null; this.input.placeholder = 'Mensaje'; cb(t); return; }
    this.cb.onSend?.(t);
  },
  setMembers(list) { this.members = list; this.el.querySelector('.p-sub').textContent = list.map(m => m.name).join(', '); },
  showMembers() {
    const box = document.createElement('div'); box.className = 'p-sys';
    box.innerHTML = '<b>Participantes</b><br>' + this.members.map(m => `<span style="color:${m.color}">● ${esc(m.name)}</span>${m.photo ? ' <i>(foto de ' + esc(m.photo) + ')</i>' : ''}`).join('<br>');
    this.list.appendChild(box); this.list.scrollTop = 1e9;
  },
  clear() { this.list.innerHTML = ''; this.msgs.clear(); this.recKey = null; this.setRecuerdos({}); this.tab('chat'); },
  typing(name, on) { this.typingEl.textContent = on ? `${name} está escribiendo…` : ''; },

  // msg: {id, name, color, text, time, read, mine, sys, audio, photo, edits, distorted}
  add(m) {
    const div = document.createElement('div');
    if (m.sys) { div.className = 'p-sys'; div.textContent = m.text; this.list.appendChild(div); this.after(m); return; }
    div.className = 'p-msg' + (m.mine ? ' mine' : '');
    const ticks = m.mine || m.read ? '<span class="tick read">✓✓</span>' : (m.read === false ? '<span class="tick">✓</span>' : '');
    let body = esc(m.text);
    if (m.audio) body = `<button class="p-audio">▶</button> <span class="p-wave">▁▃▅▂▇▃▁▅▂▃▆▂</span> ${m.audio}`;
    if (m.photo) body = `<div class="p-photo">📷 Foto</div>`;
    div.innerHTML = `${m.mine ? '' : `<div class="p-name" style="color:${m.color}">${esc(m.name)}</div>`}<div class="p-text">${body}</div><div class="p-meta"><span class="p-edit"></span>${esc(m.time)} ${ticks}</div>`;
    this.list.appendChild(div); this.list.scrollTop = 1e9;
    if (m.id) this.msgs.set(m.id, div);
    if (m.audio && m.memory) div.querySelector('.p-audio').addEventListener('click', () => this.cb.onMemory?.(m.memory));
    else if (m.audio) div.querySelector('.p-audio').addEventListener('click', () => {
      Audio.staticBurst(0.8, 0.25); if (m.whisper !== false) Audio.whisper(2.5, 0.3); else Audio.babble(14, m.pitch || 150, 0.2);
    });
    if (m.photo) div.querySelector('.p-photo').addEventListener('click', () => this.cb.onPhoto?.(m));
    if (m.edits && m.edits.length) this.runEdits(div, m.edits);
    this.after(m);
  },
  after(m) {
    if (!m.mine) { Audio.notif(!!m.distorted); if (!this.open) { this.unread++; this.updBadge(); } }
    if (m.photo && m.autoGrow) setTimeout(() => this.cb.onPhoto?.(m), 2500);
  },
  // Mensaje que se edita solo frente al jugador.
  runEdits(div, edits) {
    let i = 0; const t = div.querySelector('.p-text'), e = div.querySelector('.p-edit');
    const step = () => {
      if (i >= edits.length) return;
      t.textContent = edits[i++]; e.textContent = 'Se editó este mensaje · '; div.classList.add('flash');
      setTimeout(() => div.classList.remove('flash'), 300); Audio.staticBurst(0.15, 0.1);
      setTimeout(step, 1600 + Math.random() * 600);
    };
    setTimeout(step, 1800);
  },
  editMessage(id, text) { const d = this.msgs.get(id); if (!d) return; d.querySelector('.p-text').textContent = text; d.querySelector('.p-edit').textContent = 'Se editó este mensaje · '; },

  // Videollamada entrante.
  incomingCall(name, onAnswer) {
    const c = document.getElementById('call'); c.querySelector('.c-name').textContent = name; c.classList.add('open');
    Audio.ringtone(4); Audio.vibrate();
    const done = (ans) => { c.classList.remove('open'); c.querySelector('.c-yes').onclick = c.querySelector('.c-no').onclick = null; clearTimeout(to); onAnswer(ans); };
    c.querySelector('.c-yes').onclick = () => done(true); c.querySelector('.c-no').onclick = () => done(false);
    // táctil
    c.querySelector('.c-yes').ontouchend = e => { e.preventDefault(); done(true); }; c.querySelector('.c-no').ontouchend = e => { e.preventDefault(); done(false); };
    const to = setTimeout(() => done(true), 9000); // si no atendés… atiende solo
  },
  // Pedir que escriban el nombre del Quinto.
  askName(cb) { this.nameCb = cb; this.tab('chat'); this.toggle(true); this.input.placeholder = 'Escribí su nombre…'; this.add({ sys: true, text: '¿Quién es el quinto integrante? Escribí su nombre para sacarlo del grupo.' }); setTimeout(() => this.input.focus(), 100); },
};
