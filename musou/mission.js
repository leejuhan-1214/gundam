// These encounters are additions to the Side 7 game's crossover mission.
import {Stage as SideSeven, officerCfg as originalOfficer, setTimeoutGame} from 'dwg-original/src/game/stage.js?native';
import {assaultDef,CMD_COLORS} from './definitions.js';
import {suitInfo} from './roster.js';
import {EarthCampaign, campaignOfficers, earthOperations} from './earth-campaign.js';
import {selectedChapter} from './campaign-select.js';
import {insideSortieYard} from './sortie-yard.js';
import {LZ_SITES} from 'dwg-original/src/game/bases.js';
import {ARENA} from 'dwg-original/src/world/world.js';
export * from 'dwg-original/src/game/stage.js?native';

const enemies = {
  gouf:    {title:'구프 · 강습소대', jp:'MS-07B', hp:460, speed:7.5, dmg:32, strafe:1, trail:0xffa555},
  zgok:    {title:'즈고크 · 상륙소대', jp:'MSM-07', hp:480, speed:6.8, dmg:36, strafe:-1, trail:0x82d7f3, leash:38},
  dom:     {title:'돔 · 기갑소대', jp:'MS-09', hp:560, speed:8.2, dmg:37, strafe:1, trail:0xe8b447, leash:38},
  rickdom: {title:'릭 돔 · 우주돌격대', jp:'MS-09R', hp:720, speed:9.0, dmg:42, strafe:-1, trail:0xf5bd55}
};
const originalNames = {
  denim: {title:'데님 · 자쿠 II 지휘관기', jp:'MS-06F', unit:'denim'},
  gene: {title:'진 · 자쿠 II', jp:'MS-06F', unit:'gene'},
  captain: {title:'자쿠 소대장', jp:'MS-06F', unit:'captain'},
  char: {title:'샤아 아즈나블 · 전용 자쿠 II', jp:'MS-06S', unit:'zaku2s'}
};
const paint = {
  zeong:{DG:0x434e67,LG:0x9caaa8},gelgoog:{DG:0x3a5650,LG:0x9caa93},'char-gelgoog':{DG:0xa34c5b,LG:0xf78689},
  gouf:{DG:0x285477,LG:0x609ac8},zgok:{DG:0x394b64,LG:0x7b91a8},
  dom:{DG:0x42394c,LG:0x8269a3},rickdom:{DG:0x343040,LG:0x786397}
};
const fieldLeaders = {ALPHA:'zgok', BRAVO:'dom'};
const playerCalls = {
  zaku: {name:'자쿠 II', launch:'자쿠 II, 출격합니다. 머신건으로 광장 진입로를 열겠습니다.'},
  gouf: {name:'구프', launch:'구프, 출격합니다. 히트 로드로 선두를 묶겠습니다.'},
  zgok: {name:'즈고크', launch:'즈고크, 출격합니다. 접근하는 기체는 클로로 맡겠습니다.'}
};

export function localizedOfficer(cfg){
  const label=originalNames[cfg.name];return label?{...cfg,...label}:cfg;
}

export function officerCfg(name){
  const ace = campaignOfficers[name];
  if (ace) {
    const frame = ace.chassis;
    const colors = frame === 'char-zgok' ? {DG:0xa24149, LG:0xdc8d92} : paint[frame];
    return {...enemies[frame], ...ace, name, unit:frame, kind:frame === 'char-zgok' ? 'char' : 'officer',
      colors:{...CMD_COLORS,...colors}, def:assaultDef(frame)};
  }
  if(!Object.hasOwn(enemies,name))return localizedOfficer(originalOfficer(name));
  const kind=name==='zgok'||name==='dom'?'captain':'officer';
  return {...enemies[name],name,unit:name,kind,colors:{...CMD_COLORS,...paint[name]},def:assaultDef(name)};
}

const enemyAttack = 1.5;

export class Stage extends SideSeven {
  constructor(game) {
    super(game);
    const npcHit = game.allies.npcHit.bind(game.allies);
    game.allies.npcHit = (ally, damage, ...args) =>
      npcHit(ally, game.stage === this ? damage * enemyAttack : damage, ...args);
  }

  begin() {
    // start() selects a fresh difficulty for each sortie. Chapters share it.
    const base = this.game.difficulty;
    this.game.difficulty = {...base, dmgTaken:base.dmgTaken * enemyAttack, dropEvery:base.dropEvery * 1.25};
    const chapter = selectedChapter();
    if (Object.hasOwn(earthOperations, chapter)) {
      this.earth.enter(chapter);
      return;
    }
    super.begin();
    this.game.hud.setObjective('사이드 7 · 출격 준비');
  }

  garrison(x,z,count,base,drop=false){
    // The launch bay occupies the old southwestern post. Its squad now
    // guards the west approach, with room for the full native formation.
    if(this.phase==='launch' && !base && insideSortieYard(x,z)) {
      x=-24;z=-11;
    }
    return super.garrison(x,z,count,base,drop);
  }

  get lines(){
    const chosen = this.game.hero.suit.archive;
    if (chosen) return {...super.lines,
      order:chosen.name + ', 광장에 적 기체 진입. 출격하라!',
      launch:chosen.name + ', 출격합니다.', bases:'착륙 지점 셋을 차례로 확보하겠다.',
      denim:'지휘관기 격파. 다음 목표로 이동한다.', zone:'적 보급선에 틈이 생겼다. 계속 전진하라.',
      warn:'붉은 기체 접근! 속도에 주의하라.', char:'어디, 그 기체의 성능을 보여 다오.',
      meet:'붉은 기체를 포착했다. 교전한다!', kit:'보급품을 투하했다. 수신 바란다.',
      bye:'이만 물러나지. 다시 만나게 될 거다.'};
    const call = playerCalls[this.game.hero.suit.id];
    if (!call) return super.lines;
    return {...super.lines,
      order:'짐 소대, 광장에 적이 들어왔다. 노획한 기체의 아군 식별 신호를 켜고 출격해!',
      launch:call.launch,
      char:'아군 기종에서 연방의 식별 신호라… 조종 솜씨를 보겠다.',
      meet:'붉은 기체 포착. 내가 샤아를 맡겠다!'
    };
  }

  wingmanSay(unit){
    if(unit.suit.archive){
      const a=unit.suit.archive;
      this.game.hud.say(unit.suit.pilot,a.pilotName,a.name+' 합류. 측면을 엄호한다.',3);
      return;
    }
    const call = playerCalls[unit.suit.id];
    if (!call) return super.wingmanSay(unit);
    const pilot = suitInfo(unit.suit.id);
    this.game.hud.say(pilot.pilot, pilot.pilotName, call.name + ' 합류했습니다. 측면을 엄호하겠습니다.', 3.2);
  }

  reset(){
    super.reset();
    this.earth = new EarthCampaign(this, officerCfg);
    this.gouf=null;
    this.rickDom=null;
    this.plazaHeld=false;
  }

  addOfficer(which,at=null){
    let name=which;
    if(which==='captain'&&at){
      const zone=LZ_SITES.find(site=>Math.hypot(site.x+3.5-at.x,site.z+3.5-at.z)<1);
      name=fieldLeaders[zone?.name]||which;
    }
    if(!Object.hasOwn(enemies,name))return super.addOfficer(name,at);
    const g=this.game,hero=g.hero.pos;
    let x=at?.x,z=at?.z;
    if(!at){
      const yaw=g.hero.heading||0;
      for(const turn of [.28,-.58,.97,-1.29,1.70,-2.20,2.70,Math.PI]){
        const theta=yaw+turn;
        x=Math.max(-ARENA+5,Math.min(ARENA-5,hero.x+Math.sin(theta)*18));
        z=Math.max(-ARENA+5,Math.min(ARENA-5,hero.z+Math.cos(theta)*18));
        if(!g.world.blocked(x,z,1.8))break;
      }
      [x,z]=g.world.resolve(x,z,1.8,[x,z]);
    }
    const cfg={...officerCfg(name),x,z,drop:true,yaw:Math.atan2(hero.x-x,hero.z-z)};
    if(at)cfg.home={x,z};
    const c=g.commanders.add(cfg);
    if(!at){g.showcase(c,2.2);this.rally(name==='gouf'?12:16);}
    return c;
  }

  onSupportKill(enemy) {
    this.earth.onGruntDown(enemy);
  }

  onKill(enemy){
    if (this.earth.operation) {
      if (this.phase === 'sortie-march' || this.phase === 'sortie-wave' ||
          this.phase === 'sortie-intercept' || this.phase === 'sortie-boss') {
        super.onKill(enemy);
        this.earth.onGruntDown(enemy);
      }
      return;
    }
    if(this.phase==='plaza'&&!this.gouf&&this.plazaKos+1>=16)this.gouf=this.addOfficer('gouf');
    super.onKill(enemy);
  }

  startBases(){
    if(this.phase!=='plaza')return;
    if(this.gouf?.alive){
      this.plazaHeld=true;
      this.game.hud.setObjective('광장 돌파를 저지하라 · 구프 격파');
      return;
    }
    this.plazaHeld=false;
    super.startBases();
  }

  startChar(){
    if(this.phase!=='prechar')return;
    if(!this.rickDom){
      this.phase='rickdom';
      this.game.hud.setObjective('우주돌격대 요격 · 릭 돔 격파');
      this.game.audio.play('alarm');
      this.rickDom=this.addOfficer('rickdom');
      return;
    }
    if(!this.rickDom.alive)super.startChar();
  }

  onCharRetreated() {
    if (this.phase === 'char') {
      this.earth.advance('desert', '사이드 7 방어 성공', '화이트 베이스, 지구 강하');
    }
  }

  update(dt) {
    if (this.earth.operation || this.phase === 'advance') this.earth.update(dt);
    else super.update(dt);
  }

  onCommanderDefeated(c){
    if (this.earth.operation) {
      this.earth.onOfficerDown(c);
      return;
    }
    if (c.name === 'char') {
      super.onCommanderDefeated(c);
      this.onCharRetreated();
      return;
    }
    if(c.name==='gouf'){
      if(this.phase==='plaza'&&this.plazaHeld)this.startBases();
    }else if(c.name==='zgok'||c.name==='dom'){
      if(this.phase==='bases'&&c.lz&&c.lz.captain===c)this.onZoneTaken(c.lz,c.byNpc);
    }else if(c.name!=='rickdom'){
      super.onCommanderDefeated(c);
    }
  }

  onCommanderExploded(c){
    if (this.earth.operation || this.phase === 'advance') return;
    if(!Object.hasOwn(enemies,c.name))return super.onCommanderExploded(c);
    if(c===this.rickDom&&this.phase==='rickdom'){
      this.phase='prechar';
      const defeated=c;
      setTimeoutGame(this.game,1.45,()=>{
        if(this.phase==='prechar'&&this.rickDom===defeated)this.startChar();
      });
    }
  }
}
