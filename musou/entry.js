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

async function start() {
  await mountInterface();
  bridgeAssetOrigin();
  const { prepareMusouModels } = await import('./models.js');
  await prepareMusouModels();
  await import('dwg-original/src/main.js');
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
