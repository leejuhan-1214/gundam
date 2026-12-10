import {SuitSelect as OriginalSelect} from 'dwg-original/src/ui/select.js?native';
import {hasArchiveAsset, waitForArchiveRig} from './archive-rig.js';
import {archiveUnits} from './archive-index.js';
import {unitSprite} from './insignia.js';
import {portrait, renderingFor} from './archive-portraits.js';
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
    this.loadState=document.createElement('span');this.loadState.className='archive-load';
    this.loadState.setAttribute('role','status');
    document.getElementById('sel-go').after(this.loadState);
  }
  changePage(direction){
    const pages=Math.ceil(this.roster.length/pageSize);
    const target=(this.page+direction+pages)%pages;
    this.pick(Math.min(target*pageSize+this.idx%pageSize,this.roster.length-1));
  }
  configure(opts){
    super.configure(opts);
    this.page=-1;
    this.jump.replaceChildren();
    const groups=new Map();
    this.cardEls=this.cardEls.map((old,i)=>{
      const s=this.roster[i],section=s.archive?.group || (s.reinforcement ? s.reinforcement.id.startsWith('sd-')?'SD 기체':'추가 기체' : '기본 기체');
      if(!groups.has(section)){
        const g=document.createElement('optgroup');g.label=section;groups.set(section,g);this.jump.append(g);
      }
      groups.get(section).append(new Option(s.archive?s.archive.code+' · '+s.unit:s.unit,i));
      // A single click previews the model. Launch is an explicit button so
      // browsing a large roster by mouse or touch cannot start a sortie.
      const b=old.cloneNode(true);old.replaceWith(b);b.type='button';
      b.addEventListener('click',()=>this.pick(i));
      if(s.archive || s.reinforcement){
        b.classList.add('archive-card');
        b.querySelector('.sc-pilot').textContent=(s.archive||s.reinforcement).code;
      }
      return b;
    });
  }
  refreshPortraits(){
    if(this.page<0)return;
    const start=this.page*pageSize;
    this.roster.slice(start,start+pageSize).forEach((s,j)=>{
      const img=this.cardEls[start+j].querySelector('img:not(.sc-suit)');
      img.src=(s.archive||s.reinforcement)?unitSprite(s.id):portrait(s.pilot,'#0b1424','idle');
      img.style.imageRendering=(s.archive||s.reinforcement)?'auto':renderingFor(s.pilot);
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
  hide(){this.pending=null;this.loadState.textContent='';super.hide();}
}
