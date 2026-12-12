import {SuitSelect as OriginalSelect} from 'dwg-original/src/ui/select.js?native';
import {hasArchiveAsset, waitForArchiveRig} from './archive-rig.js';
import {archiveUnits} from './archive-index.js';
import {unitSprite} from './insignia.js';
import {suitInfo} from './roster.js';
import {MoveBook, controlMode} from './guide-ui.js';
export * from 'dwg-original/src/ui/select.js?native';

const pageSize=6;
function pageButton(text,action,label){
  const button=document.createElement('button');
  button.type='button';button.textContent=text;
  button.setAttribute('aria-label',label);button.addEventListener('click',action);
  return button;
}
function creditLink(text,url){
  const a=document.createElement('a');
  a.href=url;a.textContent=text;a.target='_blank';a.rel='noopener noreferrer';return a;
}
export class SuitSelect extends OriginalSelect {
  constructor(game){
    super(game);
    const bar=document.createElement('div');bar.className='archive-picker';
    const label=document.createElement('label');label.htmlFor='archive-choice';label.textContent='기체 선택';
    this.jump=document.createElement('select');
    this.jump.id=label.htmlFor;
    this.jump.addEventListener('change',()=>this.pick(Number(this.jump.value)));
    this.jump.addEventListener('keydown',e=>{
      if(e.key==='Escape'){this.jump.blur();e.preventDefault();}
      e.stopPropagation();
    });
    this.previous=pageButton('이전',()=>this.changePage(-1),'이전 기체 묶음');
    this.next=pageButton('다음',()=>this.changePage(1),'다음 기체 묶음');
    this.pageText=document.createElement('span');
    bar.append(label,this.jump,this.previous,this.pageText,this.next);
    this.cards.before(bar);
    const orbit=document.createElement('div');
    orbit.className='hangar-orbit';orbit.tabIndex=0;
    orbit.setAttribute('role','slider');orbit.setAttribute('aria-label','기체 회전');
    orbit.setAttribute('aria-valuemin','0');orbit.setAttribute('aria-valuemax','359');
    const hint=document.createElement('span');hint.textContent='드래그로 회전';orbit.append(hint);
    this.el.append(orbit);this.orbit=orbit;
    const compact=matchMedia('(max-width:650px)');
    const render=game.render.bind(game);
    game.render=(...args)=>{
      if(!this.open || !compact.matches)return render(...args);
      const cam=game.cam, w=this.el.clientWidth,h=this.el.clientHeight,preview=orbit.clientHeight;
      if(!w || !h || !preview)return render(...args);
      // Fit the complete suit into the touch area above the scrolling controls.
      const a=game.titleT*.12, r=4.9*h/(preview*2*Math.tan(cam.fov*Math.PI/360));
      cam.position.set(Math.sin(a)*r,2.2+r*.10,Math.cos(a)*r);
      cam.lookAt(0,2.05,0);
      cam.setViewOffset(w,h,0,(h-preview)/2,w,h);
      try{return render(...args);}
      finally{cam.clearViewOffset();}
    };
    let pointer=null, previous=0;
    orbit.addEventListener('pointerdown', e=>{
      if(pointer!==null || e.button!==0)return;
      pointer=e.pointerId;previous=e.clientX;orbit.setPointerCapture(pointer);
      this.rotateBy(0);e.preventDefault();
    });
    orbit.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer)return;
      this.rotateBy((previous-e.clientX)*.012);previous=e.clientX;
    });
    orbit.addEventListener('lostpointercapture',()=>{pointer=null;});
    orbit.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      if(e.key==='Home')this.orbitAngle=0;
      this.rotateBy(e.key==='Home'?0:e.key==='ArrowLeft'?-.18:.18);
    });
    this.loadState=document.createElement('span');this.loadState.className='archive-load';
    this.loadState.setAttribute('role','status');
    this.book=new MoveBook(game);
    const moves=this.moveButton=pageButton('전체 콤보',()=>this.book.open(this.roster[this.idx]),'전체 콤보와 필살기 보기');
    moves.id='sel-guide';
    moves.addEventListener('keydown',event=>{
      if(event.code==='Enter'||event.code==='Space')event.stopPropagation();
    });
    document.getElementById('sel-go').after(moves,this.loadState);
    const pause=document.getElementById('pause');
    const list=pageButton('전체 콤보와 필살기',()=>this.book.open(suitInfo(game.local.suit.id)),'현재 기체의 전체 콤보와 필살기');
    list.id='pause-guide';
    document.getElementById('guide-btn').before(list);
    // A co-op host can end the mission while a guest is still reading.
    new MutationObserver(()=>{
      if(pause.classList.contains('hidden') && !this.open)this.book.dialog.close();
    }).observe(pause,{attributes:true,attributeFilter:['class']});
  }
  rotateBy(delta){
    this.orbitAngle=((this.orbitAngle??this.game.titleT*.12)+delta)%(2*Math.PI);
    const degrees=Math.round(this.orbitAngle*180/Math.PI+360)%360;
    this.orbit.setAttribute('aria-valuenow',String(degrees));
  }
  key(code){
    if(code==='KeyC')this.moveButton.click();
    else super.key(code);
  }
  pad(act, mx, dt){
    const mode=controlMode(this.game);
    if(this.moveButton.dataset.mode!==mode){
      this.moveButton.dataset.mode=mode;
      this.moveButton.textContent=mode==='touch'?'전체 콤보':mode==='pad'?'전체 콤보 · Y':'전체 콤보 · C';
    }
    if(this.book.dialog.open){
      if(mode==='pad'){
        this.book.body.scrollTop-=this.game.input.move.y*dt*540;
        if(act.dodge||act.charge)this.book.dialog.close();
      }
      return;
    }
    if(mode==='pad' && act.charge){this.moveButton.click();return;}
    super.pad(act,mx,dt);
    if(this.orbitAngle!=null && this.open) this.game.titleT=this.orbitAngle/.12-dt;
  }
  changePage(direction){
    const pages=Math.ceil(this.roster.length/pageSize);
    const target=(this.page+direction+pages)%pages;
    this.pick(Math.min(target*pageSize+this.idx%pageSize,this.roster.length-1));
  }
  configure(opts){
    super.configure(opts);
    this.orbitAngle=null;
    this.orbit.setAttribute('aria-valuenow',String(Math.round(this.game.titleT*.12*180/Math.PI)%360));
    this.page=-1;
    this.jump.replaceChildren();
    const groups=new Map();
    this.cardEls=this.cardEls.map((old,i)=>{
      const s=this.roster[i],section=s.archive?.group || (s.reinforcement ? '추가 기체' : '기본 기체');
      if(!groups.has(section)){
        const g=document.createElement('optgroup');g.label=section;groups.set(section,g);this.jump.append(g);
      }
      groups.get(section).append(new Option(s.archive?s.archive.code+' · '+s.unit:s.unit,i));
      // A single click previews the model. Launch is an explicit button so
      // browsing a large roster by mouse or touch cannot start a sortie.
      const b=old.cloneNode(true);old.replaceWith(b);b.type='button';
      b.addEventListener('click',()=>this.pick(i));
      if(s.archive || s.reinforcement)b.classList.add('archive-card');
      b.querySelector('.sc-pilot').textContent=s.pilotName;
      return b;
    });
  }
  refreshPortraits(){
    if(this.page<0)return;
    const start=this.page*pageSize;
    this.roster.slice(start,start+pageSize).forEach((s,j)=>{
      const img=this.cardEls[start+j].querySelector('img:not(.sc-suit)');
      img.src=unitSprite(s.id);
      img.alt=s.unit;
    });
  }
  pick(i, quiet=false){
    const next=(i+this.roster.length)%this.roster.length;
    if(this.idx===next && this.rendered && !quiet)return;
    this.pending=null;this.loadState.textContent='';
    super.pick(next,quiet);
    this.jump.value=String(this.idx);
    const page=Math.floor(this.idx/pageSize);
    if(this.page!==page){
      this.page=page;
      this.cardEls.forEach((b,n)=>{b.hidden=Math.floor(n/pageSize)!==page;});
      this.refreshPortraits();
      this.pageText.textContent=(page+1)+' / '+Math.ceil(this.roster.length/pageSize);
    }
    this.cardEls.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===this.idx)));
    const chosen=this.roster[this.idx];
    if(chosen.reinforcement){
      const link=creditLink('모델 제작 정보',new URL('./reinforcements/CREDITS.txt',import.meta.url));this.detail.append(link);
      this.loadState.textContent='기체 불러오는 중…';
      this.waitForModel(chosen).then(()=>{if(this.roster[this.idx]===chosen)this.loadState.textContent='';})
        .catch(()=>{if(this.roster[this.idx]===chosen)this.loadState.textContent='출격을 눌러 기체를 다시 불러오세요.';});return;
    }
    const unit=chosen.archive;
    if(!unit)return;
    const details=document.createElement('details');details.className='archive-credit';
    const summary=document.createElement('summary');
    summary.textContent='전시 모델 이식 · 제작 정보';
    const by=document.createElement('div');
    by.append('모델 제작 ',creditLink(unit.credit.artist,unit.credit.source),' · ',
      creditLink(unit.credit.license,unit.credit.licenseUrl),' · 게임용 관절 분할 및 경량화');
    const sheet=creditLink(archiveUnits.length+'기 모델 비교표',new URL('./cards/archive-lineup.png?v=3abb1ea739ea',import.meta.url).href);
    details.append(summary,by,sheet);this.detail.append(details);
    if(hasArchiveAsset(unit.id)) {
      this.loadState.textContent='기체 불러오는 중…';
      waitForArchiveRig(unit.id).then(()=>{
        if(this.roster[this.idx]?.id===unit.id && this.open && !this.pending)this.loadState.textContent='';
      }).catch(()=>{
        if(this.roster[this.idx]?.id===unit.id && this.open)this.loadState.textContent='기체를 불러오지 못했습니다. 출격을 눌러 다시 시도하세요.';
      });
    }
  }
  waitForModel(entry){
    if(!entry.reinforcement)return waitForArchiveRig(entry.id);
    const g=this.game;
    const actor=[g.hero,g.heroes?.[entry.id],...Object.values(g.slots||{}).map(s=>s.units?.[entry.id])].find(h=>h?.suit.id===entry.id);
    if(actor)return actor.loadModel();
    return import('./reinforcements/models.js').then(m=>m.pilotModel(entry.id));
  }
  confirm(){
    const id=this.roster[this.idx].id;
    if(!hasArchiveAsset(id)&&!this.roster[this.idx].reinforcement){super.confirm();return;}
    if(this.pending)return;
    const request={};this.pending=request;
    this.loadState.textContent='기체 준비 중…';
    this.waitForModel(this.roster[this.idx]).then(()=>{
      if(this.pending!==request || !this.open || this.roster[this.idx].id!==id)return;
      this.pending=null;this.loadState.textContent='';super.confirm();
    }).catch(()=>{
      if(this.pending!==request)return;
      this.pending=null;this.loadState.textContent='기체를 불러오지 못했습니다. 출격을 눌러 다시 시도하세요.';
    });
  }
  hide(){this.book.dialog.close();this.pending=null;this.loadState.textContent='';super.hide();}
}
