import {installKorean} from './korean.js';
import {installCampaignSelect} from './campaign-select.js';

// The import map is registered against this deployment, before the native UI
// gets its original asset base. All game, UI and co-op modules use the same pin.
const reference = new URL('.', document.getElementById('native-style').href);
const originalGame = 'https://jonathanjtan.github.io/dwg/';

function externalLink(label, url) {
  const link = document.createElement('a');
  link.textContent = label;
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}

async function mountInterface() {
  const chapterStyle = document.createElement('link');
  chapterStyle.rel = 'stylesheet';
  chapterStyle.href = new URL('./campaign-select.css?v=8c5a1efc3a98', import.meta.url).href;
  document.head.append(chapterStyle);
  const response = await fetch(new URL('index.html', reference));
  if (!response.ok) throw new Error('Reference interface returned HTTP ' + response.status);
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  const app = page.getElementById('app');
  if (!app?.querySelector('#game') || !app.querySelector('#loading')) {
    throw new Error('The reference interface could not be loaded.');
  }
  // Mount the native UI in our document. The original import map and entry
  // script stay in the inert document, so the renderer only starts once.
  for (const node of app.querySelectorAll('script,iframe,object,embed,base')) node.remove();
  for (const node of app.querySelectorAll('*')) {
    for (const name of node.getAttributeNames()) if (name.startsWith('on')) node.removeAttribute(name);
  }
  const base = document.createElement('base');
  base.href = reference.href;
  document.head.append(base);
  document.title = page.title;
  const mounted = document.importNode(app, true);
  document.body.replaceChildren(mounted);
  installKorean(mounted);
  installCampaignSelect(mounted);
}

function bridgeAssetOrigin() {
  // Native portrait code crops sprite sheets with Canvas. Anonymous CORS
  // preserves readback across the CDN origin while keeping its actual sheets.
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  const portraits = new URL('assets/portraits/', reference).href;
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    ...src,
    set(value) {
      if (this.crossOrigin === null && typeof value === 'string' &&
          (value.startsWith('assets/portraits/') || value.startsWith(portraits))) {
        this.crossOrigin = 'anonymous';
      }
      src.set.call(this, value);
    }
  });
  // The native lobby discards ?join=... with location.pathname. Resolve that
  // pathname against the room's real origin rather than the CDN asset base.
  const replaceState = history.replaceState;
  history.replaceState = function(state, title, url) {
    if (url === location.pathname) url = new URL(url, location.href).href;
    return replaceState.call(this, state, title, url);
  };
}

// The original post pass simulates a 48-level display. Preserve the color
// gradients and small markings on the articulated models at battle distance.
async function preparePicture() {
  const {POST} = await import('dwg-original/src/post.js');
  Object.assign(POST, {
    levels:255, dither:.45, grain:0, focusBand:.62, nearBlur:.75, farBlur:.85,
    bloom:.47, bloomRadius:.28, bloomThreshold:1.03, sat:1.04,
  });
}

function fitDisplay(game) {
  const budget = game.isTouch ? 1800000 : 3600000;
  const resize = game.resize.bind(game);
  let initial=true;
  game.resize=()=>{
    const size=game.viewport();
    if(!size)return;
    const pixels=size[0]*size[1];
    game.maxPixelRatio=Math.max(game.minPixelRatio,Math.min(devicePixelRatio,2,Math.sqrt(budget/pixels)));
    const ratio=initial?game.maxPixelRatio:Math.min(game.pixelRatio,game.maxPixelRatio);
    initial=false;
    if(game.pixelRatio!==ratio){
      game.pixelRatio=ratio;
      game.renderer.setPixelRatio(ratio);
    }
    resize();
  };
  game.resize();
}

async function start() {
  await mountInterface();
  bridgeAssetOrigin();
  const { prepareMusouModels } = await import('./models.js');
  await Promise.all([prepareMusouModels(),preparePicture()]);
  const duel = new URLSearchParams(location.search).get('mode') === 'pvp';
  const arena = duel ? await import('./duel-room.js') : null;
  await import('dwg-original/src/main.js');
  if (new URLSearchParams(location.search).get('mode') === 'front') {
    const {openFront}=await import('../front/main.js');
    await openFront(window.game);
    return;
  }
  if (duel) {
    arena.installDuelRoom(window.game);
  } else {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'pvp-btn';
    button.className = 'coop-btn';
    button.textContent = 'PvP 대전';
    const detail = document.createElement('small');
    detail.textContent = '친구와 1대1';
    button.append(detail);
    button.onclick = () => {
      const url = new URL(location.href);
      url.searchParams.delete('join');
      url.searchParams.set('mode', 'pvp');
      location.assign(url);
    };
    const front = document.createElement('button');
    front.type='button';front.className='coop-btn';front.id='front-btn';front.textContent='대규모전';
    const subtitle=document.createElement('small');subtitle.textContent='연방 · 지온 거점전';front.append(subtitle);
    front.onclick=()=>{const url=new URL(location.href);url.searchParams.delete('join');url.searchParams.set('mode','front');location.assign(url);};
    document.getElementById('host-btn').after(button,front);
  }
  fitDisplay(window.game);
}

start().catch(error => {
  console.error('Gundam Musou could not start.', error);
  const panel = document.createElement('main');
  panel.id = 'boot-message';
  panel.setAttribute('role', 'alert');
  const message = document.createElement('p');
  message.textContent = '사이드 7을 불러오지 못했습니다.';
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = '다시 시도';
  retry.addEventListener('click', () => location.reload());
  panel.append(message, retry, externalLink('원작 게임 열기', originalGame));
  document.body.replaceChildren(panel);
});
