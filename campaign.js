import {CHAPTERS} from './campaign-data.js';
import {ASSAULT_CHAPTERS} from './assault-campaign.js';
export {CHAPTERS, SPEAKERS, CAMPAIGN_SOURCES} from './campaign-data.js';
export {ASSAULT_CHAPTERS} from './assault-campaign.js';

const bounded = (v, max) => Math.min(max, Math.max(0, v));
function count(value,max) {
  const n=typeof value==='number'||typeof value==='string'?Number(value):NaN;
  return Number.isFinite(n)?bounded(Math.trunc(n),max):0;
}
const rosterSize = stage => stage.roster?.length || 0;
const sortieSize = chapter => chapter.stages.reduce((sum, stage) => sum + rosterSize(stage), 0);

export function createCampaign({mode='story', onStage, onComplete, storage}={}) {
  const assault=mode==='assault',chapters=assault?ASSAULT_CHAPTERS:CHAPTERS;
  const storageKey=assault?'gundam.side3.assault.v1':'gundam.side3.tv1979.campaign.v1';
  const byId=new Map(chapters.map(chapter=>[chapter.id,chapter]));
  const first=chapters[0].id,last=chapters[chapters.length-1].id;
  const chapterKey=value=>(typeof value==='number'||typeof value==='string')&&byId.has(Number(value)) ? Number(value) : null;

  function emptySave() {
    const record={version:assault?1:3,chapterId:first,stageIndex:0,chapterComplete:false,completedIds:[],hasProgress:false};
    if(assault)record.stageKOs=[];
    return record;
  }

  function restore() {
    const result=emptySave();
    try {
      const record=JSON.parse(storage?.getItem(storageKey)||'null');
      if(!record || !(assault?record.version===1:[1,2,3].includes(record.version)))return result;
      const id=chapterKey(record.chapterId);
      if(id===null)return result;
      const chapter=byId.get(id),finalIndex=chapter.stages.length-1;
      let index=count(record.stageIndex,Number.MAX_SAFE_INTEGER),complete=record.chapterComplete===true;
      if(!assault && record.version<3){
        if(record.version===1 && id===43 && index>=1)index++;
        const slot=chapter.legacy[bounded(index,chapter.legacy.length-1)];
        // Zero denotes a television checkpoint beyond every event retained in the current cut.
        if(slot===0)complete=true;
        else index=slot-1;
      }
      index=complete?finalIndex:bounded(index,finalIndex);
      const ids=new Set((Array.isArray(record.completedIds)?record.completedIds:[]).map(chapterKey).filter(id=>id!==null));
      if(complete)ids.add(id);
      Object.assign(result,{chapterId:id,stageIndex:index,chapterComplete:complete,hasProgress:true,completedIds:[...ids].sort((a,b)=>a-b)});
      if(assault){
        // A checkpoint owns KOs from cleared stages only. Restarting the current wave respawns its units.
        const credited=Array.isArray(record.stageKOs)?record.stageKOs:[];
        result.stageKOs=chapter.stages.slice(0,index+Number(complete)).map((s,i)=>count(credited[i],rosterSize(s)));
      }
    } catch { /* Unavailable or malformed storage starts a fresh campaign. */ }
    return result;
  }

  if(storage===undefined){
    try{storage=globalThis.localStorage;}catch{storage=null;}
  }
  const save=restore();
  let chapter=byId.get(save.chapterId),index=save.stageIndex;
  const stage=()=>chapter.stages[index];
  let active=false,completed=assault&&save.chapterComplete,distance=null,altitudeOK=true;
  let neutralized=completed?rosterSize(stage()):0,kills=completed?save.stageKOs[index]:0;
  let pending=assault&&!completed?rosterSize(stage()):0,sortieTotal=assault?sortieSize(chapter):0;
  const getSave=()=>({...save,completedIds:[...save.completedIds],...(assault?{stageKOs:[...save.stageKOs]}:{}),
    completed:save.chapterComplete,index:save.stageIndex,allComplete:save.completedIds.length===chapters.length});
  function persist() {
    save.chapterId=chapter.id;
    save.stageIndex=index;
    save.chapterComplete=completed;
    save.hasProgress=true;
    try{storage?.setItem(storageKey,JSON.stringify(save));}catch{ /* A private session can keep playing in memory. */ }
  }
  function getState() {
    const s=stage();
    let progress=0, remaining=null, progressText='';
    if (completed) {
      progress=1;progressText='임무 완료';
      if(assault&&s.type==='battle')remaining=0;
    } else if (s.type==='duel') {
      progressText='샤아와 대치 중';
    } else if (s.type==='battle') {
      const total=rosterSize(s);
      progress=total?neutralized/total:0;
      remaining=total-neutralized;
      progressText='교전 종료 '+neutralized+' / '+total;
      if(assault&&pending)progressText+=' · 증원 대기 '+pending;
    } else {
      const height = !altitudeOK?(s.minAltitude?' · 고도 '+s.minAltitude+' m 이상':' · 고도 '+s.maxAltitude+' m 이하'):'';
      const metres=distance===null?'항법 표식으로 이동':Math.round(distance)+' m';
      if(s.action){
        const hint={fire:'표적을 조준해 사격',saber:'빔 사벨로 표적 타격',interact:'표적 조준 · R 상호작용',boost:'스러스터 가동'}[s.action.input];
        const near=distance!==null && distance<=s.radius;
        progressText=s.action.input==='fire'||s.action.input==='saber'?hint+height:(near&&altitudeOK?hint:metres+height+' · '+hint);
      }else progressText=metres+height;
    }
    return {chapter,stage:s,index,stageIndex:index,stageCount:chapter.stages.length,
      active,completed,finished:completed && chapter.id===last,allComplete:save.completedIds.length===chapters.length,
      mode:assault?'assault':'story',storyId:chapter.storyId??chapter.id,
      point:s.point,radio:s.radio,objective:s.text,progress,remaining,progressText,kills:assault?kills:neutralized,
      ...(assault?{neutralized,pending,sortieTotal,sortieKills:save.stageKOs.reduce((sum,n)=>sum+n,0)+(completed?0:kills)}:{}),
      stageNumber:index+1,chapterId:chapter.id,ending:chapter.ending};
  }
  function beginStage(resumed=false,chapterChanged=false) {
    active=true;completed=false;distance=null;neutralized=0;kills=0;
    pending=assault?rosterSize(stage()):0;
    altitudeOK=!stage().minAltitude&&!stage().maxAltitude;
    if(assault)save.stageKOs.length=index;
    persist();
    onStage?.({...getState(),resumed,chapterChanged});
    return getState();
  }
  function complete() {
    active=false;completed=true;
    if(!save.completedIds.includes(chapter.id)) save.completedIds=[...save.completedIds,chapter.id].sort((a,b)=>a-b);
    persist();
    onComplete?.(getState());
    return getState();
  }
  function start(id,{resume=false}={}) {
    const selected=chapterKey(id) ?? (resume ? save.chapterId : first);
    const recover=Boolean(resume && save.hasProgress && selected===save.chapterId);
    chapter=byId.get(selected);
    index=recover?save.stageIndex:0;
    if(assault)sortieTotal=sortieSize(chapter);
    if(recover && save.chapterComplete){
      if(assault){kills=save.stageKOs[index];neutralized=rosterSize(stage());pending=0;}
      return complete();
    }
    return beginStage(recover,true);
  }
  function restartStage() { return beginStage(false,false); }
  function update(dt, frame={}) {
    if (!active || completed || frame.active===false || frame.combat?.defeated || !Number.isFinite(dt) || dt<=0) return getState();
    const s=stage();
    let done=false;
    if(s.type==='duel'){
      done=frame.duelComplete===true;
    }else if(s.type==='battle'){
      const encounter=frame.combat;
      if(!encounter) return getState();
      const total=rosterSize(s);
      if(!total)return getState();
      if(assault){
        // The roster includes scheduled reinforcements. An empty field between waves is still live.
        if(encounter.enemies!==total)return getState();
        pending=count(encounter.pending,total);
        neutralized=count(encounter.neutralized??encounter.kills,total-pending);
        kills=count(encounter.kills,neutralized);
        done=pending===0 && neutralized===total && encounter.cleared!==false;
      }else{
        neutralized=count(encounter.neutralized??encounter.kills,total);
        done=neutralized===total || (encounter.cleared===true && encounter.enemies===total);
      }
    }else{
      const pos=frame.position;
      if(!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return getState();
      distance=Math.hypot(pos.x-s.point.x,pos.z-s.point.z);
      const alt=Number(frame.altitude??pos.y??0);
      altitudeOK=(!s.minAltitude||alt>=s.minAltitude)&&(!s.maxAltitude||alt<=s.maxAltitude);
      const inside=distance<=s.radius && altitudeOK;
      if(!s.action)done=inside;
      else switch(s.action.input){
        case 'interact': done=inside&&frame.interactPressed===true;break;
        case 'boost': done=inside&&frame.boosting===true;break;
        case 'fire':
        case 'saber': {
          // The game records the actual projectile/blade collision on this stage's mesh.
          const hit=frame.storyHit;
          const weaponOK=s.action.input==='saber'?hit?.weapon==='saber':hit?.weapon==='rifle'||hit?.weapon==='vulcan';
          done=altitudeOK&&hit?.stageId===s.id&&weaponOK;
          break;
        }
      }
    }
    if(!done) return getState();
    if(assault)save.stageKOs[index]=kills;
    if(index+1<chapter.stages.length){index++;return beginStage();}
    return complete();
  }
  function next() {
    if(!completed || chapter.id===last) return getState();
    return start(chapters[chapters.indexOf(chapter)+1].id);
  }
  return {start,update,getState,getSave,next,restartStage};
}
