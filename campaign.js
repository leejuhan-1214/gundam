import {CHAPTERS} from './campaign-data.js';
export {CHAPTERS, SPEAKERS, CAMPAIGN_SOURCES} from './campaign-data.js';

const SAVE_KEY = 'gundam.side3.tv1979.campaign.v1';
const chapterById = new Map(CHAPTERS.map(chapter => [chapter.id, chapter]));
const bounded = (v, max) => Math.min(max, Math.max(0, v));
const chapterKey = id => chapterById.has(Number(id)) ? Number(id) : null;
const blankSave = () => ({version:3, chapterId:1, stageIndex:0, chapterComplete:false, completedIds:[], hasProgress:false});

function restore(store) {
  try {
    const record = JSON.parse(store?.getItem(SAVE_KEY) || 'null');
    if (!record || ![1,2,3].includes(record.version) || !chapterKey(record.chapterId)) return blankSave();
    const id=chapterKey(record.chapterId),chapter=chapterById.get(id);
    let index=Math.max(0,Math.trunc(Number(record.stageIndex)||0));
    let complete=record.chapterComplete===true;
    if(record.version===1 && id===43 && index>=1)index++;
    if(record.version<3){
      const oldSlot=chapter.legacy[bounded(index,chapter.legacy.length-1)];
      // A zero means the pilot had already passed every event retained in the new cut.
      if(oldSlot===0){complete=true;index=chapter.stages.length-1;}
      else index=oldSlot-1;
    }
    if(complete)index=chapter.stages.length-1;
    const ids=new Set((Array.isArray(record.completedIds)?record.completedIds:[]).map(chapterKey).filter(Boolean));
    if(complete)ids.add(id);
    return {version:3,chapterId:id,stageIndex:bounded(index,chapter.stages.length-1),chapterComplete:complete,
      hasProgress:true,completedIds:[...ids].sort((a,b)=>a-b)};
  } catch {
    return blankSave();
  }
}

export function createCampaign({onStage, onComplete, storage}={}) {
  if (storage === undefined) {
    try { storage=globalThis.localStorage; } catch { storage=null; }
  }
  let save = restore(storage);
  let chapter = chapterById.get(save.chapterId), index = save.stageIndex;
  let active=false,completed=false,distance=null,kills=0,altitudeOK=true;
  const stage = () => chapter.stages[index];
  const getSave = () => ({...save, completedIds:[...save.completedIds],
    completed:save.chapterComplete, index:save.stageIndex, allComplete:save.completedIds.length === CHAPTERS.length});
  function persist() {
    save.chapterId=chapter.id;
    save.stageIndex=index;
    save.chapterComplete=completed;
    save.hasProgress=true;
    try { storage?.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* Browser storage can be unavailable during private play. */ }
  }
  function getState() {
    const s=stage();
    let progress=0, remaining=null, progressText='';
    if (completed) {
      progress=1;progressText='임무 완료';
    } else if (s.type==='duel') {
      progressText='샤아와 대치 중';
    } else if (s.type==='battle') {
      const count=s.roster.length;
      progress=bounded(kills/count,1);
      remaining=Math.max(0,count-kills);
      progressText='교전 종료 '+Math.min(count,kills)+' / '+count;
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
      active,completed,finished:completed && chapter.id===CHAPTERS.length,allComplete:save.completedIds.length===CHAPTERS.length,
      point:s.point,radio:s.radio,objective:s.text,progress,remaining,progressText,kills,
      stageNumber:index+1,chapterId:chapter.id,ending:chapter.ending};
  }
  function beginStage(resumed=false,chapterChanged=false) {
    active=true;completed=false;distance=null;kills=0;altitudeOK=!stage().minAltitude&&!stage().maxAltitude;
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
    const selected=chapterKey(id) ?? (resume ? save.chapterId : 1);
    const recover=Boolean(resume && save.hasProgress && selected===save.chapterId);
    chapter=chapterById.get(selected);
    index=recover?save.stageIndex:0;
    if(recover && save.chapterComplete) return complete();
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
      kills=bounded(Number(encounter.neutralized ?? encounter.kills)||0,s.roster.length);
      // An unloaded/empty encounter must never count as a victory.
      done=kills>=s.roster.length || (encounter.cleared===true && encounter.enemies===s.roster.length);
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
    if(index+1<chapter.stages.length){index++;return beginStage();}
    return complete();
  }
  function next() {
    if(!completed || chapter.id===CHAPTERS.length) return getState();
    return start(chapter.id+1);
  }
  return {start,update,getState,getSave,next,restartStage};
}
