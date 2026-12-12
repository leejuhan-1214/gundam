import {controlMode, moveRow} from './guide-ui.js';
import {suitInfo} from './roster.js';
import {HUD as SideSevenHUD} from 'dwg-original/src/ui/hud.js?native';
import {drawOperationZone, showOperationBearing} from './operation-navigation.js';
export * from 'dwg-original/src/ui/hud.js?native';

function diamond(ctx, x, z, size) {
  ctx.beginPath();
  ctx.moveTo(x, z - size);
  ctx.lineTo(x + size, z);
  ctx.lineTo(x, z + size);
  ctx.lineTo(x - size, z);
  ctx.closePath();
  ctx.fill();
}

const guideAlias = {JA:'JA2',JA2:'JA',CS:'C1',C1R:'C1',C1L:'C1',SPC:'SP',DAF:'DA'};
const triStars = new Map([['gaia','가이아'], ['mash','매시'], ['ortega','오르테가']]);

function createTriStarPanel(objective) {
  const root = document.createElement('div');
  root.className = 'tristar-panel';
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', '검은 삼연성 체력');
  const cells = new Map();
  for (const [id, pilot] of triStars) {
    const cell = document.createElement('div');
    cell.className = 'tristar-pilot';
    const name = document.createElement('span');
    name.textContent = pilot;
    const status = document.createElement('span');
    status.className = 'tristar-status';
    const track = document.createElement('div');
    track.className = 'tristar-track';
    const lag = document.createElement('i'), fill = document.createElement('i');
    track.append(lag, fill);
    cell.append(name, status, track);
    root.append(cell);
    cells.set(id, {cell, status, meter: {root: track, fill, lag}});
  }
  objective.after(root);
  return {root, cells};
}

export class HUD extends SideSevenHUD {
  constructor(game) {
    super(game);
    // Keep a saved C preference, but start with an unobstructed battlefield.
    try { this.guideOn=localStorage.getItem('gmusou.guide')==='1'; }
    catch { this.guideOn=false; }
    this.guideButton();
    window.addEventListener('keydown',event=>{
      if(!this.guideOn || !this.guideList || !['play','guest'].includes(game.mode) ||
         !document.getElementById('pause').classList.contains('hidden'))return;
      if(event.code==='PageDown'||event.code==='PageUp'){
        event.preventDefault();
        this.guideList.scrollTop+=(event.code==='PageDown'?1:-1)*this.guideList.clientHeight*.85;
      }
    });
  }

  guideButton(){
    this.el.guideBtn.textContent='전투 중 콤보 표시'+(this.game.isTouch?'':' · C')+(this.guideOn?' 켜짐':' 꺼짐');
    this.el.guideBtn.setAttribute('aria-pressed',String(this.guideOn));
  }

  toggleGuide(){
    super.toggleGuide();
    this.guideButton();
  }

  buildGuide(info){
    const title=document.createElement('div');
    title.className='gd-head';
    title.textContent=this.game.isTouch?'콤보':'콤보 · C     PgUp / PgDn';
    this.guideMode=controlMode(this.game);
    this.guideList=document.createElement('div');
    this.guideList.className='gd-list';
    // A swipe on the optional guide scrolls the list instead of steering.
    if(this.game.isTouch)this.guideList.onpointerdown=event=>event.stopPropagation();
    this.el.guide.replaceChildren(title,this.guideList);
    this.guideRows.clear();
    for(const data of info.guide){
      const row=moveRow(data,this.guideMode);
      this.guideRows.set(data[2],row);
      this.guideList.append(row);
    }
    this.guideFor=info.id;
    this.guideState='';
    this.guideActive=null;
  }

  updateGuide(hero){
    // A held SP chooses its branch after the cut-in has started.
    if(hero.state==='musou' && hero.spKind!==this.cutinKind && !this.el.cutin.classList.contains('hidden'))
      this.specialTitle(hero);
    const el=this.el.guide;
    const info=this.guideOn && hero.suit && suitInfo(hero.suit.id);
    el.classList.toggle('hidden',!info?.guide);
    if(!info?.guide)return;
    el.classList.toggle('ducked',!this.el.dialogue.classList.contains('hidden'));
    if(this.guideFor!==info.id || this.guideMode!==controlMode(this.game))this.buildGuide(info);

    const rows=this.guideRows;
    // Keep charged SP, second air strikes and K follow-ups on their own rows.
    const attack=hero.state==='attack';
    let name=attack?hero.moveName:'';
    if(hero.state==='musou'){
      name=hero.spKind==='air'||hero.moveName?.startsWith('SPA')?'SPA':
        hero.spKind==='charge'||hero.moveName?.startsWith('SPC')?'SPC':'SP';
    }
    let hits=0;
    let nextName=attack?hero.move?.charge:'';
    if(/^N\d+$/.test(name)){
      hits=Number(name.slice(1))+Number(hero.buffer==='attack'&&!!hero.move?.next);
      name='N';
    }else if(!name && info.id==='guntank' && (hero.cool>0 || hero.combo)){
      // The tank schedules rounds without entering a named attack clip.
      name=hero.guideMove;
      if(name==='N'){
        hits=hero.guideHits;
        if(hero.combo)nextName=hero.combo>=2?'C3':'C1';
      }
    }else if(name==='JA' && hero.airAttacks===1){
      hits=2;
    }
    if(!rows.has(name))name=guideAlias[name]||'';
    const current=rows.get(name);
    const next=nextName!==name && rows.get(nextName);
    const queued=attack && hero.buffer==='charge';
    const state=[name,nextName,hits,queued,hero.guideHits,hero.moveName].join('|');
    if(state===this.guideState)return;
    this.guideState=state;
    el.classList.toggle('busy',!!current);
    // Rows can list two valid inputs. Light the one the pilot used.
    if(this.guideActive!==name){
      this.guidePrevious=this.guideActive;
      this.guideActive=name;
    }
    for(const row of rows.values()){
      const active=row===current, following=row===next;
      if(!active && !following && !row.matches('.on,.next'))continue;
      row.classList.toggle('on',active);
      row.classList.toggle('next',following);
      const from=active?this.guidePrevious:name;
      const lines=row.querySelectorAll('.gd-k');
      let choice=0;
      if(lines.length>1){
        if(info.id==='guntank')choice=Number((following?hero.combo+1:hero.guideHits)>lines[0].childElementCount);
        else if(row.dataset.move==='XJ')choice=Number(from==='N');
        else if(row.dataset.move==='AX' && from==='JA2' && lines.length>2)choice=2;
        else choice=Number(['JC','DC','DA'].includes(from));
      }
      lines.forEach((line,index)=>{
        const keys=line.querySelectorAll('b');
        const done=active?(hits||keys.length):keys.length-(queued?0:1);
        keys.forEach((key,i)=>{
          key.classList.toggle('done',index===choice && (active||following) && i<done);
          key.classList.toggle('cur',index===choice && i===done-1 && (active||following&&queued));
          key.classList.toggle('nx',index===choice && i===done && following && !queued);
        });
      });
    }
    if(current){
      const list=this.guideList;
      if(current.offsetTop<list.scrollTop || current.offsetTop+current.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=current.offsetTop-list.clientHeight*.35;
    }
  }

  setPilot(suitId) {
    super.setPilot(suitId);
    this.el.portrait.src = this.portraitFor(this.pilot);
  }

  specialTitle(hero) {
    const entry=suitInfo(hero.suit.id);
    this.cutinKind=hero.spKind;
    const type=hero.spKind==='air'?'SPA':hero.spKind==='charge'?'SPC':'SP';
    const label=entry.guide.find(row=>row[2]===type)?.[1];
    const title=this.el.cutin.querySelector('.cutin-en');
    const name=label?.split(' · ')[0];
    title.textContent=name && name.length<24 ? name : 'SP 필살기';
    title.classList.add('archive-special-title');
  }

  cutin(pilot) {
    this.specialTitle(this.game.local);
    super.cutin(pilot);
  }

  reset() {
    super.reset();
    this.triStarPanel?.root.remove();
    this.triStarPanel = null;
  }

  updateBosses() {
    let present = false, fighting = false;
    for (const c of this.game.commanders.list) {
      if (!triStars.has(c.name)) continue;
      present = true;
      this.triStarPanel ??= createTriStarPanel(this.el.objective);
      const {cell, status, meter} = this.triStarPanel.cells.get(c.name);
      const down = !c.alive || c.hp <= 0;
      fighting ||= !down;
      cell.classList.toggle('is-down', down);
      cell.classList.toggle('is-locked', !down && this.game.lock === c);
      const percent = Math.ceil(100 * c.hp / c.maxHp);
      const value = down ? '격파' : Math.min(percent, 100) + '%';
      if (status.textContent !== value) status.textContent = value;
      // Supply the native health renderer with the meter in this pilot's
      // cell. It animates damage and removes the meter when the pilot dies.
      if (c.state !== 'dead' && !this.bossEls.has(c)) {
        cell.append(meter.root);
        this.bossEls.set(c, meter);
      }
    }
    if (this.triStarPanel) {
      if (this.triStarPanel.root.hidden !== !fighting) this.triStarPanel.root.hidden = !fighting;
      if (!present) {
        this.triStarPanel.root.remove();
        this.triStarPanel = null;
      }
    }
    super.updateBosses();
  }

  updateTags() {
    super.updateTags();
    if (!this.triStarPanel) return;
    // Lock-on retains its normal reticle and name on the selected Dom.
    for (const [c, tag] of this.tagEls) {
      if (triStars.has(c.name)) tag.root.classList.toggle('hidden', true);
    }
  }

  show(on) {
    // The host's title packet takes a guest back to the lobby via HUD.show.
    if (this.game.net.role === 'guest') {
      if (on) this.game.war.guestSortiePending = true;
      else this.game.war.setChapter(null);
    }
    super.show(on);
  }

  updateMarker() {
    const point = this.game.war.waypoint;
    if (point && showOperationBearing(this, point)) return;
    super.updateMarker();
  }

  drawMap() {
    const g = this.game;
    if (!g.war.chapter) return super.drawMap();
    const ctx = this.mapCtx, canvas = this.el.map;
    const {width, height} = canvas;
    const scale = width / 190;
    const pilot = g.local, {x, z} = pilot.pos;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(g.camera.yaw + Math.PI);
    ctx.scale(scale, scale);
    ctx.translate(-x, -z);

    // The chapter's collision index contains its own cliffs, buildings and piers.
    ctx.fillStyle = 'rgba(160,179,192,.34)';
    for (const box of g.world.near(x, z, 145)) {
      ctx.fillRect(box.x0, box.z0, box.x1 - box.x0, box.z1 - box.z0);
    }
    const edge = g.world.bounds;
    ctx.strokeStyle = 'rgba(255,100,95,.55)';
    ctx.strokeRect(-edge, -edge, edge * 2, edge * 2);

    drawOperationZone(ctx, g.war.waypoint, pilot.pos, g.camera.yaw, width / (2 * scale));

    ctx.fillStyle = '#ff6555';
    for (const e of g.crowd.list) {
      if (e.alive && e.hp > 0) ctx.fillRect(e.x - 1.25, e.z - 1.25, 2.5, 2.5);
    }
    ctx.fillStyle = '#579fff';
    for (const a of g.allies.list) {
      if (a.alive && a.hp > 0) ctx.fillRect(a.x - 1.4, a.z - 1.4, 2.8, 2.8);
    }
    ctx.fillStyle = '#66ef87';
    for (const item of g.items.list) ctx.fillRect(item.x - 2, item.z - 2, 4, 4);

    for (const c of g.commanders.list) {
      if (!c.alive) continue;
      ctx.fillStyle = c.kind === 'char' ? '#ff3856' : '#ffb63f';
      diamond(ctx, c.pos.x, c.pos.z, 5);
      ctx.strokeStyle = '#ffeace';
      ctx.stroke();
    }
    ctx.fillStyle = '#a3ecff';
    for (const p of g.players) {
      if (p.alive && p !== pilot) diamond(ctx, p.pos.x, p.pos.z, 4);
    }
    ctx.restore();

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.fillStyle = 'rgba(95,208,255,.09)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, width * .45, -Math.PI / 2 - .5, -Math.PI / 2 + .5);
    ctx.fill();
    ctx.rotate(g.camera.yaw - pilot.heading);
    ctx.fillStyle = '#5fd0ff';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.fill();
    ctx.restore();
  }
}
