import {GUARD_HELD} from './guard-net.js';
import {SOLO_ROSTER, suitInfo} from './roster.js';
import {DuelCombat} from './duel-combat.js';

const $ = id => document.getElementById(id);
const seconds = 180;
const params = new URLSearchParams(location.search);
const formatTime = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');

function button(id, label, click) {
  const el = document.createElement('button');
  el.id = id;
  el.type = 'button';
  el.textContent = label;
  el.onclick = click;
  return el;
}

function mainMenu() {
  const url = new URL(location.href);
  url.searchParams.delete('mode');
  url.searchParams.delete('join');
  location.assign(url);
}

function buildInterface() {
  $('app').classList.add('duel-room');
  $('title').querySelector('.logo-sub').textContent = '사이드 7 · 1대1 대전';
  $('title').querySelector('.mission').replaceChildren();
  $('title').querySelector('.mission').textContent = '상대를 격파하면 승리합니다. 3분이 지나면 남은 장갑 비율로 승부를 가립니다.';
  $('launch').textContent = '기체 선택 · 대전 시작';
  $('host-btn').after(button('duel-exit', '메인으로', mainMenu));
  $('coop-panel').querySelector('.coop-note').textContent = '초대 링크를 친구 한 명에게 보내세요.';
  $('coop-status').setAttribute('role', 'status');
  const copy = button('coop-copy', '링크 복사', async () => {
    try {
      await navigator.clipboard.writeText($('coop-link').value);
      copy.textContent = '복사됨';
      setTimeout(() => { copy.textContent = '링크 복사'; }, 1500);
    } catch {
      $('coop-link').select();
      $('coop-status').textContent = '선택된 초대 링크를 복사해 친구에게 보내세요.';
    }
  });
  $('coop-copy').replaceWith(copy);
  $('lobby').querySelector('.panel-title').textContent = 'PvP 대기실';
  $('res-title-btn').textContent = '대기실로';
  const panel = document.createElement('div');
  panel.id = 'duel-hud';
  const name = document.createElement('b'), time = document.createElement('strong');
  const hp = document.createElement('progress');
  hp.max = 1;
  hp.setAttribute('aria-label', '상대 장갑');
  panel.append(name, time, hp);
  $('hud').prepend(panel);
  return (rival, clock, paused) => {
    const caption = rival ? '상대 · ' + suitInfo(rival.suit.id).unitShort : '상대 대기 중';
    if (name.textContent !== caption) name.textContent = caption;
    hp.value = rival ? Math.max(0, rival.hp / rival.maxHp) : 0;
    const label = paused ? '일시 정지' : clock;
    if (time.textContent !== label) time.textContent = label;
  };
}

export function installDuelRoom(game) {
  const guest = params.has('join');
  const {net} = game;
  const drawHud = buildInterface();
  const combat = new DuelCombat(game);
  let countdown = 0, remaining = seconds, result = null, faceOpponent = false;
  let closing = false;
  const ready = () => !!game.slots[1]?.suit && net.connected;
  const canJoin = () => ['title','select'].includes(game.mode);

  function updateHud(paused = false) {
    const rival = game.players.find(unit => unit !== game.local);
    const time = countdown > 0 ? '개시 ' + Math.ceil(countdown) : formatTime(Math.ceil(remaining));
    drawHud(rival, time, paused);
    if (rival && faceOpponent) {
      const target = combat.target(rival);
      game.lock = target;
      const p = game.local.pos;
      game.camera.yaw = Math.atan2(rival.pos.x - p.x, rival.pos.z - p.z);
      game.camera.target.set(p.x, p.y + 2, p.z);
      faceOpponent = false;
    }
  }

  function showResult(data) {
    result = data;
    const slot = guest ? net.slot : 0;
    $('res-title').textContent = data.winner === null ? '무승부' : data.winner === slot ? '승리' : '패배';
    $('res-rank').textContent = data.reason;
    $('res-rank').classList.add('word');
    const stats = $('res-stats');
    stats.replaceChildren();
    for (const [i, unit] of data.units.entries()) {
      const name = document.createElement('div'), hp = document.createElement('div');
      name.className = 'k'; hp.className = 'v';
      name.textContent = (i === slot ? '나 · ' : '상대 · ') + suitInfo(unit.id).unitShort;
      hp.textContent = unit.hp + ' / ' + unit.max;
      stats.append(name, hp);
    }
    $('retry').textContent = '같은 기체로 재대전';
    $('retry').classList.toggle('hidden', guest || !ready());
    $('res-title-btn').textContent = guest ? '방 나가기' : '대기실로';
    $('res-buttons').classList.remove('hidden');
    $('res-wait').classList.toggle('hidden', !guest);
    $('res-wait').textContent = '방장이 재대전을 시작할 수 있습니다.';
    $('pause').classList.add('hidden');
    $('results').classList.remove('hidden');
    game.ignoreUnlock = true;
    document.exitPointerLock?.();
  }

  function finish(winner, reason) {
    if (result) return;
    game.mode = 'results';
    stage.phase = 'done';
    const units = game.players.map(p => ({id:p.suit.id, hp:Math.ceil(p.hp), max:p.maxHp}));
    showResult({winner, reason, units});
    net.snapT = 0;
  }

  const stage = {
    phase: 'lobby',
    reset() { this.phase = 'lobby'; },
    begin() {
      result = null;
      countdown = 3;
      remaining = seconds;
      this.phase = 'countdown';
      game.cutsceneT = countdown;
      game.difficulty = {...game.difficulty, dmgTaken:1, dmgDealt:1, recover:0};
      for (const [slot, unit] of game.players.entries()) {
        unit.deployOnGround(0, slot ? 10 : -10);
        unit.heading = slot ? Math.PI : 0;
        unit.rig.root.rotation.y = unit.heading;
        unit.hp = unit.maxHp;
        unit.sp = 100;
        unit.invuln = 0;
      }
      faceOpponent = true;
      updateHud();
    },
    update(dt) {
      if (game.mode !== 'play') return;
      if (this.phase === 'countdown') {
        countdown = Math.max(0, countdown - dt);
        if (!countdown) this.phase = 'fight';
      } else if (this.phase === 'fight') {
        remaining = Math.max(0, remaining - dt);
        const [a, b] = game.players;
        if (!a.alive || !b.alive) finish(a.alive === b.alive ? null : a.alive ? 0 : 1, '기체 격파');
        else if (!remaining) {
          const lead = a.hp * b.maxHp - b.hp * a.maxHp;
          finish(lead === 0 ? null : lead > 0 ? 0 : 1, '시간 종료');
        }
      }
      updateHud();
    },
  };

  game.mission = stage;
  game.stage = stage;
  game.onHeroDeath = () => {}; // Resolve both pilots after all impacts from this tick.
  game.toggleLock = () => {
    if (game.lock) { game.lock = null; return; }
    const target = combat.opponent(game.local);
    if (target?.alive) game.lock = target;
  };
  game.lockTarget = who => {
    const target = combat.opponent(who);
    if (!target?.alive) return null;
    const id = who === game.local ? game.lock?.netId : game.slots[game.slotOf(who)]?.input.lock;
    return id === target.netId ? target.pos : null;
  };

  function disconnect() {
    if (closing) return;
    closing = true;
    net.close();
  }
  addEventListener('pagehide', disconnect, {once:true});
  game.leaveCoop = mainMenu;
  if (guest) {
    $('res-title-btn').textContent = '방 나가기';
    game.toTitle = mainMenu;
    game.openGuestSelect = () => {
      if (game.mode === 'guest' || !net.connected || game.roomFull) return;
      game.mode = 'select';
      $('lobby').classList.add('hidden');
      game.select.show({
        roster:SOLO_ROSTER, current:game.guestSuit, go:'준비 완료',
        hint:'기체를 고른 뒤 준비 완료를 누르세요.',
        onGo:id => game.pickGuestSuit(id),
        onBack:() => game.guestPicked ? game.showLobby() : mainMenu(),
      });
    };
    const handle = game.onNet.bind(game);
    game.onNet = d => {
      if (d.y === 'full') {
        game.roomFull = true;
        game.showLobby('대전 방이 가득 찼습니다.');
        $('lobby-suit').classList.add('hidden');
        return;
      }
      if (d.y === 'start') {
        result = null;
        faceOpponent = true;
        game.lock = null;
      }
      handle(d);
      if (d.y === 's' && d.duel && game.mode === 'guest') {
        ({countdown, remaining} = d.duel);
        updateHud(d.paused);
        if (d.duel.result && !result) showResult(d.duel.result);
      }
    };
    game.onHostLeft = () => {
      if (closing) return;
      disconnect();
      game.ignoreUnlock = true;
      document.exitPointerLock?.();
      game.hud.show(false);
      $('results').classList.add('hidden');
      $('pause').classList.add('hidden');
      game.showLobby(game.roomFull ? '대전 방이 가득 찼습니다.' : '방장과의 연결이 끊어졌습니다.');
    };
    const pause = game.pauseGuest.bind(game);
    game.pauseGuest = on => { if (!result) pause(on); };
    return;
  }

  const accept = net.accept.bind(net);
  net.accept = conn => {
    if (!net.guests.length && canJoin()) return accept(conn);
    conn.send({y:'full'});
    setTimeout(() => conn.close(), 300);
    return false;
  };
  const packet = net.snapshot.bind(net);
  net.snapshot = () => ({...packet(), duel:{countdown, remaining, result}});
  const onInput = net.onGuestData.bind(net);
  net.onGuestData = (conn, d) => {
    if (d?.y === 'suit' && canJoin() && SOLO_ROSTER.some(suit => suit.id === d.id)) return onInput(conn, d);
    if (d?.y !== 'i' || stage.phase !== 'fight' || game.mode !== 'play') return;
    if (![d.x,d.z,d.m,d.h,d.b].every(Number.isFinite)) return;
    const scale = Math.max(1, Math.hypot(d.x,d.z));
    onInput(conn, {...d, x:d.x/scale, z:d.z/scale, m:Math.max(0, Math.min(1,d.m)), b:d.b&31, h:d.h&(31 | GUARD_HELD)});
  };
  game.coopStatus = () => {
    const slot = game.slots[1];
    $('coop-status').textContent = !slot ? '친구의 참가를 기다리는 중…'
      : slot.suit ? '상대 준비 완료 · ' + suitInfo(slot.suit).unitShort : '상대가 기체를 선택하고 있습니다.';
    $('launch').disabled = !ready();
    if (game.mode === 'select') $('sel-go').disabled = !ready();
  };
  const left = game.onGuestLeft.bind(game);
  game.onGuestLeft = n => {
    if (closing) return;
    if (game.mode === 'play' || game.mode === 'paused') finish(0, '상대 연결 종료');
    left(n);
    if (result) $('retry').classList.add('hidden');
  };

  const start = game.start.bind(game);
  game.start = () => {
    if (!ready() || !['select','results'].includes(game.mode)) return;
    for (const unit of [game.hero, game.slots[1].unit]) combat.prepare(unit);
    game.slowT = game.worldSlowT = 0;
    start({training:false});
  };
  game.openSelect = () => {
    if (game.mode !== 'title' || !ready()) return;
    game.mode = 'select';
    $('title').classList.add('hidden');
    $('sel-go').disabled = false;
    game.select.show({roster:SOLO_ROSTER, go:'대전 시작', hint:'기체를 고르고 대전을 시작하세요.'});
  };
  const title = game.toTitle.bind(game);
  game.toTitle = () => {
    result = null;
    title();
    $('retry').classList.remove('hidden');
    game.coopStatus();
  };
  const openRoom = async () => {
    $('launch').disabled = true;
    $('coop-panel').classList.remove('hidden');
    $('coop-copy').disabled = true;
    $('coop-status').textContent = '대전 방을 여는 중…';
    try {
      const code = await net.host();
      const url = new URL(location.href);
      url.searchParams.set('join', code);
      $('coop-link').value = url.href;
      $('coop-copy').disabled = false;
      game.coopStatus();
    } catch {
      net.close();
      $('coop-status').replaceChildren('대전 방을 열 수 없습니다. ', button('duel-retry', '다시 시도', openRoom));
    }
  };
  openRoom();
}
