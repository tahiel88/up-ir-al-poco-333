// network.js — multijugador P2P con PeerJS (WebRTC). Sin servidor propio:
// usa el servidor público gratuito de PeerJS sólo para el emparejamiento.
// Topología estrella: el ANFITRIÓN es autoritativo, los clientes le hablan sólo a él.
import { Peer } from 'peerjs';

const PREFIX = 'upiralpoco333-sala-';

function peerOptions() {
  // ?peer=localhost:9000 permite usar un PeerServer propio (útil para probar sin internet).
  const q = new URLSearchParams(location.search).get('peer');
  const base = { debug: 1, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }] } };
  if (q) { const [host, port] = q.split(':'); return { ...base, host, port: +port || 9000, path: '/', secure: false }; }
  return base;
}

export function roomLink(code) {
  const u = new URL(location.href); u.search = ''; u.hash = '';
  const keep = new URLSearchParams(location.search).get('peer');
  u.searchParams.set('sala', code); if (keep) u.searchParams.set('peer', keep);
  if (new URLSearchParams(location.search).has('debug')) u.searchParams.set('debug', '');
  return u.toString();
}

// Identidad estable del jugador para poder volver a la sala con el mismo link.
export function clientKey() {
  let k = localStorage.getItem('upiap333_key');
  if (!k) { k = Math.random().toString(36).slice(2, 10); localStorage.setItem('upiap333_key', k); }
  return k;
}

export class Net {
  constructor() {
    this.peer = null; this.isHost = false; this.offline = false; this.code = null;
    this.conns = new Map(); // host: peerId -> conn
    this.host = null; // client: conn al host
    this.handlers = {}; this.myPeerId = null;
  }
  on(t, fn) { this.handlers[t] = fn; }
  emit(t, ...a) { this.handlers[t] && this.handlers[t](...a); }

  startOffline() { this.offline = true; this.isHost = true; return Promise.resolve(); }

  // Crear sala: código de 4 dígitos.
  createRoom(tries = 0) {
    this.isHost = true;
    const code = String(1000 + Math.floor(Math.random() * 9000));
    return new Promise((res, rej) => {
      const p = new Peer(PREFIX + code, peerOptions());
      let done = false;
      p.on('open', id => { done = true; this.peer = p; this.code = code; this.myPeerId = id; this.bindHost(); res(code); });
      p.on('error', e => {
        if (!done && e.type === 'unavailable-id' && tries < 5) { p.destroy(); this.createRoom(tries + 1).then(res, rej); }
        else if (!done) rej(e); else this.emit('error', e);
      });
      p.on('disconnected', () => { try { p.reconnect(); } catch { } });
    });
  }
  bindHost() {
    this.peer.on('connection', conn => {
      conn.on('open', () => { this.conns.set(conn.peer, conn); });
      conn.on('data', d => this.emit('msg', d, conn.peer));
      conn.on('close', () => { this.conns.delete(conn.peer); this.emit('leave', conn.peer); });
      conn.on('error', () => { this.conns.delete(conn.peer); this.emit('leave', conn.peer); });
    });
    this.peer.on('call', call => this.emit('call', call));
  }

  joinRoom(code) {
    this.isHost = false; this.code = code;
    return new Promise((res, rej) => {
      const p = new Peer(undefined, peerOptions()); this.peer = p;
      let done = false;
      const t = setTimeout(() => { if (!done) rej(new Error('timeout')); }, 15000);
      p.on('open', id => {
        this.myPeerId = id;
        const c = p.connect(PREFIX + code, { reliable: true, serialization: 'json' });
        c.on('open', () => { done = true; clearTimeout(t); this.host = c; res(); });
        c.on('data', d => this.emit('msg', d, c.peer));
        c.on('close', () => this.emit('hostlost'));
        c.on('error', () => this.emit('hostlost'));
      });
      p.on('error', e => { if (!done) { clearTimeout(t); rej(e); } else this.emit('error', e); });
      p.on('call', call => this.emit('call', call));
      p.on('disconnected', () => { try { p.reconnect(); } catch { } });
    });
  }

  // ---- envío ----
  toHost(msg) { if (this.host && this.host.open) this.host.send(msg); }
  to(peerId, msg) { const c = this.conns.get(peerId); if (c && c.open) c.send(msg); }
  broadcast(msg, except) { for (const [id, c] of this.conns) if (id !== except && c.open) c.send(msg); }
  close() { try { this.peer && this.peer.destroy(); } catch { } this.conns.clear(); }
}
