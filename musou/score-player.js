const albumId = '5DS6eimTpmNl0SoTmW0aEh';
let player;
let activeScore;

export function unhook(source, nodes) {
  source.onended = () => {
    for (const node of nodes) node.disconnect();
  };
}

export function prepareSoundtrack() {
  const panel = document.createElement('details');
  panel.id = 'soundtrack';
  const label = document.createElement('summary');
  label.textContent = '건담 OST';
  const mount = document.createElement('div');
  const link = document.createElement('a');
  link.href = 'https://open.spotify.com/album/' + albumId;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = 'Spotify에서 앨범 열기';
  mount.append(link);
  panel.append(label, mount);
  document.getElementById('app').append(panel);

  window.onSpotifyIframeApiReady = api => {
    api.createController(mount, {uri: 'spotify:album:' + albumId, width: '100%', height: 152}, controller => {
      // The panel is collapsed during combat. A lazy iframe would never
      // initialize until the player opened the menu.
      const frame = panel.querySelector('iframe');
      if (frame) frame.loading = 'eager';
      controller.addListener('ready', () => {
        player = controller;
        activeScore?.sync();
      });
    });
  };
  const script = document.createElement('script');
  script.src = 'https://open.spotify.com/embed/iframe-api/v1';
  script.async = true;
  document.head.append(script);
}

// The official player handles playback rights, previews and track selection.
export class Music {
  constructor(ctx) {
    this.ctx = ctx;
    this.requested = false;
    this.muted = true;
    this.playing = false;
    activeScore = this;
    ctx.addEventListener('statechange', () => this.sync());
    document.addEventListener('visibilitychange', () => this.sync());
  }

  play() {
    this.requested = true;
    this.sync();
  }

  setMuted(muted) {
    this.muted = muted;
    this.sync();
  }

  sync() {
    const play = this.requested && !this.muted && !document.hidden && this.ctx.state === 'running';
    if (!player || this.playing === play) return;
    this.playing = play;
    if (!play) player.pause();
    else if (this.started) player.resume();
    else {
      this.started = true;
      player.play();
    }
  }
}
