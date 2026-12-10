import {Battle, sites, bases, baseMax} from './battle.js';
import {Field} from './field.js';
import {FrontRoom, receive} from './room.js';
import {RelayRoom} from './relay.js';
import {units, roster, factions, guns} from './roster.js';
const uri = new URL(location.href),
  home = new URL('../', import.meta.url);
function route(params) {
  const url = new URL(home);
  url.searchParams.set('mode', 'front');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  if (uri.searchParams.has('localnet')) url.searchParams.set('localnet', '');
  return url;
}
const stamp = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
export async function openFront(game) {
  game.renderer.setAnimationLoop(null);
  game.mode = 'front';
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./front.css?v=2b5ab41707bd', import.meta.url);
  document.head.append(css);
  await new Promise((res, rej) => {
    css.onload = res;
    css.onerror = rej;
  });
  const el = document.createElement('main');
  el.id = 'front';
  el.innerHTML = `<section class="menu"><h1>대규모전</h1><p>51 대 51 · 궤도 조선소<br>거점을 점령하고 적 모함을 격파하세요.</p>
 <fieldset><legend>출격 진영</legend><div class="row"><button data-team="0">연방 연합</button><button data-team="1">지온 연합</button></div></fieldset>
 <label for="front-unit">기체</label><select id="front-unit"></select><small class="armament"></small>
 <button class="deploy">출격</button><details class="friends"><summary>친구와 출격</summary><div class="row"><button class="host">방 만들기</button><input aria-label="방 코드" placeholder="방 코드" maxlength="6"><button class="join">참가</button></div><div class="invite"></div></details>
 <p class="status" role="status"></p><div class="links"><a class="home">메인 메뉴</a><a class="credits" target="_blank" rel="noopener">모델 제작 정보</a></div></section>
 <section class="hud" hidden><div class="score"><div class="bars"><progress max="16000"></progress><span class="time"></span><progress style="--ink:#ff907b" max="16000"></progress></div><span class="posts"></span></div>
 <button class="back" aria-label="전장 메뉴">Ⅱ</button><div class="controls" hidden><p>WASD 이동 · 마우스 조준<br>좌클릭 사격 · 우클릭 근접 공격<br>Shift 부스트 · Space 상승 · L 정면 방어<br>I 집중 일제사격</p><button class="resume">복귀</button> <a class="leave">전장 나가기</a></div>
 <label class="replacement" hidden>재출격 기체<select aria-label="재출격 기체"></select></label><div class="cross"></div><div class="readout"><strong></strong><small class="health"></small><progress max="100"></progress><small class="energy"></small></div>
 <canvas class="map" width="146" height="214" aria-label="거점과 기체 위치"></canvas>
 <div class="touch"><div class="stick"></div><div><button data-act="boost">부스트</button> <button data-act="lift">상승</button> <button data-act="guard">방어</button><br><button data-act="special">SP</button> <button data-act="melee">근접</button> <button data-act="fire">사격</button></div></div></section>
 <section class="result" hidden><h2></h2><p></p><a class="again">다시 출격</a></section>`;
  const canvas = game.renderer.domElement;
  canvas.className = 'field';
  el.prepend(canvas);
  document.getElementById('app').hidden = true;
  document.body.append(el);
  document.body.classList.add('front-open');
  document.title = '대규모전 · 건담';
  const q = (sel) => el.querySelector(sel),
    qa = (sel) => [...el.querySelectorAll(sel)];
  q('.home').href = home;
  q('.leave').href = home;
  q('.again').href = route({});
  q('.credits').href = new URL('./CREDITS.txt', import.meta.url);
  const b = new Battle(),
    inputs = new Map(),
    keys = new Set(),
    touch = {},
    status = q('.status'),
    select = q('#front-unit'),
    go = q('.deploy');
  let team = 0,
    idx = 0,
    stage = 'menu',
    current = 'gundam',
    generation = 0,
    room,
    netClock = 0,
    pendingEvents = [],
    yaw = 0,
    pitch = -0.072,
    last = 0,
    acc = 0,
    paused = false,
    zoomed = false,
    hit = 0,
    stickX = 0,
    stickZ = 0,
    hudTime = 0;
  const fail = (msg, e) => {
    status.textContent = msg;
    console.warn(msg, e);
  };
  const field = new Field(game, fail),
    user = () => b.actors[idx];
  b.blocks = field.blocks;
  const data = (d) => {
    if (d.y === 'hello') {
      if (d.mode !== 'front') {
        rejectRoom('대규모전 방 코드를 확인하세요.');
        return;
      }
      room.send({y: 'front-pick', id: current});
    }
    if (d.y === 'full') {
      rejectRoom('방이 가득 찼습니다.');
      return;
    }
    if (d.y === 'front-slot') {
      idx = d.i;
      begin();
    }
    if (d.y === 'front-world' && room?.role === 'guest') {
      receive(b, d);
      if (stage === 'play') effects(d.events);
    }
  };
  function rejectRoom(message) {
    room?.close();
    room = null;
    controlsLock(false);
    go.disabled = false;
    status.textContent = message;
  }
  function connect() {
    const Transport = uri.searchParams.has('localnet') ? FrontRoom : RelayRoom;
    return new Transport(
      b,
      data,
      () => {
        if (stage !== 'end') finish('방 연결 종료', '방장과의 연결이 끊어졌습니다.');
      },
      current
    );
  }
  function controlsLock(lock) {
    qa('.host,.join,#front-unit,[data-team]').forEach((o) => (o.disabled = lock));
  }
  function choose(t, id) {
    team = t;
    qa('[data-team]').forEach((btn) => btn.setAttribute('aria-pressed', String(+btn.dataset.team === team)));
    select.replaceChildren(
      ...units.filter((u) => u.team === team).map((u) => new Option(u.code + ' · ' + u.name, u.id))
    );
    select.value = id || select.options[0].value;
    const old = idx;
    idx = team * 51;
    if (old !== idx) b.release(old);
    current = select.value;
    b.assign(team, current, 0);
    const ticket = ++generation;
    go.disabled = true;
    q('.armament').textContent = guns[roster.get(current).kit][0];
    status.textContent = '기체 준비 중…';
    field
      .ensure(user(), true)
      .then(() => {
        if (ticket === generation) {
          go.disabled = false;
          status.textContent = '';
        }
      })
      .catch((e) => {
        if (ticket === generation) fail('모델을 불러오지 못했습니다. 기체를 다시 선택하세요.', e);
      });
  }
  choose(0, 'gundam');
  qa('[data-team]').forEach((btn) => (btn.onclick = () => choose(+btn.dataset.team)));
  select.onchange = () => choose(team, select.value);
  function begin() {
    const list = q('.replacement select');
    list.replaceChildren(...units.filter((u) => u.team === team).map((u) => new Option(u.name, u.id)));
    list.value = current;
    list.onfocus = () => document.exitPointerLock?.();
    stage = 'play';
    q('.menu').hidden = true;
    q('.hud').hidden = false;
    field.resetCamera = true;
    yaw = user().team ? Math.PI : 0;
    pitch = -0.065;
    controlsLock(true);
  }
  function finish(title, detail) {
    stage = 'end';
    document.exitPointerLock?.();
    q('.controls').hidden = true;
    q('.result').hidden = false;
    q('.result h2').textContent = title;
    q('.result p').textContent = detail;
  }
  go.onclick = () => {
    if (!room || room.role !== 'guest') {
      game.audio.resume();
      begin();
    }
  };
  q('.host').onclick = async () => {
    controlsLock(true);
    status.textContent = '방을 여는 중…';
    room = connect();
    try {
      const code = await room.host(),
        a = document.createElement('a');
      a.href = route({room: code});
      a.textContent = '초대 링크 · ' + code;
      q('.invite').replaceChildren(a);
      status.textContent = '방을 열었습니다. 출격하면 전투가 시작됩니다.';
    } catch (e) {
      room.close();
      room = null;
      controlsLock(false);
      fail('방 연결에 실패했습니다. 다시 시도하세요.', e);
    }
  };
  async function join() {
    const code = q('.friends input').value.trim();
    if (!/^[A-Z0-9]{6}$/i.test(code)) {
      status.textContent = '6자리 방 코드를 입력하세요.';
      return;
    }
    controlsLock(true);
    go.disabled = true;
    status.textContent = '전장에 연결하는 중…';
    room = connect();
    try {
      await room.join(code);
      if (stage === 'menu') status.textContent = '참가했습니다. 방장이 출격하면 전투가 시작됩니다.';
    } catch (e) {
      room.close();
      room = null;
      controlsLock(false);
      go.disabled = false;
      fail(
        e.status === 409
          ? '참가할 수 없습니다. 방 코드와 진영의 남은 자리를 확인하세요.'
          : '방을 찾지 못했습니다. 코드를 확인하세요.',
        e
      );
    }
  }
  q('.join').onclick = join;
  if (uri.searchParams.has('room')) {
    q('.friends').open = true;
    q('.friends input').value = uri.searchParams.get('room').slice(0, 6);
    go.hidden = true;
  }
  function pause(flag) {
    paused = flag;
    q('.controls').hidden = !flag;
    keys.clear();
    for (const k of Object.keys(touch)) touch[k] = false;
    if (flag) document.exitPointerLock?.();
  }
  q('.back').onclick = () => pause(!paused);
  q('.resume').onclick = () => pause(false);
  const key = (e, down) => {
    if (stage !== 'play' || e.target === q('.replacement select')) return;
    if (e.code === 'Escape' && down && !e.repeat) pause(!paused);
    if (paused) return;
    down ? keys.add(e.code) : keys.delete(e.code);
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  window.addEventListener('keydown', (e) => key(e, true), true);
  window.addEventListener('keyup', (e) => key(e, false), true);
  const stop = () => {
    keys.clear();
    for (const k of Object.keys(touch)) touch[k] = false;
    stickX = stickZ = 0;
  };
  window.addEventListener('blur', stop);
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (stage !== 'play' || paused || user().dead) return;
    if (e.pointerType === 'mouse') {
      canvas.requestPointerLock?.()?.catch(() => {});
      touch[e.button === 2 ? 'melee' : 'fire'] = true;
    } else {
      canvas.setPointerCapture(e.pointerId);
      canvas.dataset.drag = e.pointerId;
    }
  };
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') touch[e.button === 2 ? 'melee' : 'fire'] = false;
    if (canvas.dataset.drag == e.pointerId) delete canvas.dataset.drag;
  });
  const look = (x, y) => {
    yaw -= x * 0.00235;
    pitch = Math.max(-0.7, Math.min(0.75, pitch - y * 0.00235));
  };
  window.addEventListener('pointermove', (e) => {
    if (stage === 'play' && !paused && (document.pointerLockElement === canvas || canvas.dataset.drag == e.pointerId))
      look(e.movementX, e.movementY);
  });
  for (const btn of qa('[data-act]')) {
    btn.onpointerdown = (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      touch[btn.dataset.act] = true;
    };
    btn.onlostpointercapture = () => (touch[btn.dataset.act] = false);
  }
  const stick = q('.stick');
  function stickPos(e) {
    const r = stick.getBoundingClientRect();
    stickX = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 0.4)));
    stickZ = Math.max(-1, Math.min(1, (r.top + r.height / 2 - e.clientY) / (r.height * 0.4)));
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId);
    stickPos(e);
  };
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) stickPos(e);
  };
  stick.onlostpointercapture = () => {
    stickX = stickZ = 0;
  };
  function input() {
    if (paused) return {pick: q('.replacement select').value};
    const f = Number(keys.has('KeyW')) - Number(keys.has('KeyS')) + stickZ,
      r = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + stickX;
    const [ay, ap] = field.aim(user(), b, yaw, pitch);
    return {
      pick: q('.replacement select').value,
      mx: f * Math.sin(yaw) - r * Math.cos(yaw),
      mz: f * Math.cos(yaw) + r * Math.sin(yaw),
      yaw: ay,
      pitch: ap,
      boost: keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space') || touch.boost || touch.lift,
      lift: keys.has('Space') || touch.lift,
      special: keys.has('KeyI') || touch.special,
      guard: keys.has('KeyL') || touch.guard,
      fire: touch.fire || keys.has('KeyK'),
      melee: touch.melee || keys.has('KeyJ'),
    };
  }
  function effects(events) {
    for (const e of events || []) {
      const a = b.actors[e.i];
      if (!a) continue;
      field.trace(e, a);
      if (a.i === idx) {
        if (e.hit) hit = 0.18;
        if (!e.m) game.audio.play('rifle', {vol: 0.4});
      }
    }
  }
  function hud() {
    const a = user(),
      hp = Math.ceil(a.hp),
      replacement = q('.replacement');
    if (a.dead && replacement.hidden) {
      replacement.hidden = false;
      document.exitPointerLock?.();
    }
    if (!a.dead && !replacement.hidden) {
      replacement.hidden = true;
      q('.replacement select').blur();
    }
    q('.time').textContent = stamp(b.left);
    qa('.bars progress').forEach((p, i) => {
      p.value = b.bases[i];
      p.title = factions[i] + ' ' + Math.ceil((p.value / baseMax) * 100) + '%';
    });
    q('.posts').replaceChildren(
      ...b.points.map((p, i) => {
        const n = document.createElement('b');
        n.textContent =
          'ABC'[i] +
          ' ' +
          (Math.abs(p) < 0.01 ? '중립' : (p < 0 ? '연' : '지') + ' ' + Math.round(Math.abs(p) * 100) + '%');
        n.style.color = p < 0 ? '#88ebeb' : p > 0 ? '#ffab98' : '#e4debb';
        return n;
      })
    );
    q('.readout strong').textContent = roster.get(a.id).name;
    q('.health').textContent = a.dead ? '재출격 ' + Math.ceil(a.dead) + '초' : '내구도 ' + hp + ' / ' + a.maxHp;
    q('.readout progress').value = a.energy;
    q('.energy').textContent = '부스트 ' + Math.ceil(a.energy) + '% · SP ' + Math.floor(a.sp) + '% · 격파 ' + a.kills;
    const map = q('.map'),
      c = map.getContext('2d'),
      px = (x) => 73 + x,
      pz = (z) => 107 - z * 0.92;
    c.clearRect(0, 0, map.width, map.height);
    for (const [i, z] of bases.entries()) {
      c.fillStyle = i ? '#ff9377' : '#75dbdf';
      c.fillRect(px(0) - 5, pz(z) - 3, 10, 6);
    }
    for (const [i, [x, z]] of sites.entries()) {
      c.strokeStyle = b.points[i] < 0 ? '#75dbdf' : b.points[i] > 0 ? '#ff9377' : '#eee';
      c.strokeRect(px(x) - 5, pz(z) - 5, 10, 10);
    }
    for (const v of b.actors) {
      if (v.dead) continue;
      c.fillStyle = v.i === idx ? 'white' : v.team ? '#ea957f' : '#81bdc7';
      const r = v.i === idx ? 4 : 2;
      c.fillRect(px(v.x) - r / 2, pz(v.z) - r / 2, r, r);
    }
  }
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight;
    game.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    game.renderer.setSize(w, h, false);
    field.camera.aspect = w / h;
    field.camera.updateProjectionMatrix();
    field.camera.setViewOffset(
      w,
      h,
      stage === 'menu' && w > 650 ? -w * 0.13 : 0,
      stage === 'menu' && w <= 650 ? h * 0.2 : 0,
      w,
      h
    );
  }
  game.resize = resize;
  new ResizeObserver(resize).observe(el);
  resize();
  function frame(time) {
    const dt = Math.min(0.08, Math.max(0, (time - last) / 1000));
    last = time;
    if (stage === 'play') {
      if (!zoomed) {
        resize();
        zoomed = true;
      }
      const p = input();
      netClock += dt;
      if (room?.role === 'guest') {
        if (netClock >= 0.05) {
          room.send({...p, y: 'front-input'});
          netClock = 0;
        }
      } else {
        inputs.set(idx, p);
        if (room) {
          for (const i of inputs.keys()) if (i !== idx && !room.controls.has(i)) inputs.delete(i);
          for (const [i, k] of room.controls) inputs.set(i, k);
        }
        acc += dt;
        while (acc >= 1 / 30) {
          b.step(1 / 30, inputs);
          effects(b.events);
          if (room) pendingEvents.push(...b.events);
          acc -= 1 / 30;
        }
        if (room && (netClock >= 0.075 || b.winner !== null)) {
          room.publish(pendingEvents);
          pendingEvents = [];
          netClock = 0;
        }
      }
      hit = Math.max(0, hit - dt);
      q('.cross').classList.toggle('hit', hit > 0);
      if ((hudTime -= dt) <= 0) {
        hud();
        hudTime = 0.12;
      }
      if (b.winner !== null)
        finish(
          b.winner === 2 ? '무승부' : b.winner === user().team ? '작전 승리' : '작전 패배',
          '모함 내구도 · 연방 ' +
            Math.ceil((b.bases[0] / baseMax) * 100) +
            '% / 지온 ' +
            Math.ceil((b.bases[1] / baseMax) * 100) +
            '%'
        );
    }
    field.render(dt, b, user(), yaw, pitch, stage === 'menu');
  }
  game.renderer.setAnimationLoop(frame);
  window.addEventListener('pagehide', () => room?.close(), {once: true});
}
