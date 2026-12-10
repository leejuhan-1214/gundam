import {snapshot} from './room.js';
import {roster} from './roster.js';

const endpoint = 'https://gundam-front-relay.magic-shark-7297.chatgpt.site/rooms';
async function request(path, body) {
  const res = await fetch(endpoint + path, {
    method: 'POST',
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(6500),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!res.ok) {
    const error = new Error('전장 연결 ' + res.status);
    error.status = res.status;
    throw error;
  }
  return res.json();
}
function encode(rows) {
  return btoa(String.fromCharCode(...new Uint8Array(rows.buffer, rows.byteOffset, rows.byteLength)));
}
function decode(value) {
  return new Int16Array(Uint8Array.from(atob(value), (s) => s.charCodeAt(0)).buffer);
}
const edgeKeys = ['fire', 'melee', 'special', 'lift'];
export class RelayRoom {
  constructor(battle, onData, onLeave, unit) {
    this.battle = battle;
    this.onData = onData;
    this.onLeave = onLeave;
    this.unit = unit;
    this.role = null;
    this.controls = new Map();
    this.pilots = new Map();
    this.sequence = -1;
    this.lastEvent = 0;
    this.input = {};
    this.edges = {};
    this.events = [];
    this.closed = false;
    this.ready = false;
  }
  async host() {
    this.role = 'host';
    const team = roster.get(this.unit).team;
    const {code, token} = await request('', {team});
    this.code = code;
    this.token = token;
    this.schedule(0);
    return code;
  }
  async join(code) {
    this.role = 'guest';
    this.code = code.toUpperCase();
    const {seat, token} = await request('/' + this.code + '/join', {id: this.unit, team: roster.get(this.unit).team});
    this.seat = seat;
    this.token = token;
    this.schedule(0);
  }
  schedule(delay) {
    if (!this.closed) this.timer = setTimeout(() => this.exchange(), delay);
  }
  send(input) {
    if (input.y !== 'front-input') return;
    for (const key of edgeKeys) if (input[key] && !this.input[key]) this.edges[key] = true;
    this.input = input;
  }
  publish(events) {
    this.ready = true;
    this.dirty = true;
    this.events.push(...events);
    if (this.events.length > 85) this.events.splice(0, this.events.length - 85);
  }
  async exchange() {
    if (this.closed) return;
    const host = this.role === 'host',
      body = {token: this.token};
    let sent = false;
    if (host) {
      if (this.ready && this.dirty && (this.pilots.size || this.battle.winner !== null)) {
        const s = snapshot(this.battle, this.events);
        s.rows = encode(s.rows);
        body.world = s;
        this.dirty = false;
        sent = true;
      }
    } else {
      body.input = {...this.input, ...this.edges};
      this.edges = {};
      body.since = this.sequence;
      body.seat = this.seat;
    }
    try {
      const result = await request('/' + this.code + '/' + (host ? 'host' : 'guest'), body);
      if (this.closed) return;
      this.failedAt = 0;
      if (host) {
        const next = new Map(result.pilots.map(([i, token, id, input]) => [i, {token, id, input}]));
        for (const [i, old] of this.pilots)
          if (old.token !== next.get(i)?.token) {
            this.battle.release(i);
            this.controls.delete(i);
          }
        for (const [i, p] of next) {
          const team = Math.floor(i / 51),
            unit = roster.get(p.id);
          if (!unit || unit.team !== team) continue;
          if (p.token !== this.pilots.get(i)?.token) {
            this.battle.assign(team, p.id, i % 51);
            this.dirty = true;
          }
          this.controls.set(i, p.input);
        }
        this.pilots = next;
      } else if (result.world && result.sequence > this.sequence) {
        const world = result.world;
        world.rows = decode(world.rows);
        world.events = world.events.filter((e) => e.n > this.lastEvent);
        for (const e of world.events) this.lastEvent = Math.max(this.lastEvent, e.n);
        this.sequence = result.sequence;
        if (!this.ready && world.humans.some(([i, id]) => i === this.seat && id === this.unit)) {
          this.ready = true;
          this.onData({y: 'front-slot', i: this.seat});
        }
        if (this.ready) this.onData(world);
      }
      this.schedule(host && !this.pilots.size ? 600 : 75);
    } catch (e) {
      if (sent) this.dirty = true;
      if (!host) for (const key of edgeKeys) if (body.input[key]) this.edges[key] = true;
      this.failedAt ||= Date.now();
      if (e.status === 404 || e.status === 403 || Date.now() - this.failedAt > 20000) {
        this.close();
        this.onLeave();
        return;
      }
      this.schedule(500);
    }
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.timer);
    if (this.code && this.token)
      fetch(endpoint + '/' + this.code + '/leave', {
        method: 'POST',
        body: JSON.stringify({seat: this.seat, token: this.token}),
        keepalive: true,
        credentials: 'omit',
      }).catch(() => {});
  }
}
