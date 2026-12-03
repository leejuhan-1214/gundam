import {CHAPTERS} from './campaign-data.js';
export {CHAPTERS, SPEAKERS, CAMPAIGN_SOURCES} from './campaign-data.js';

const SAVE_KEY = 'gundam.side3.tv1979.campaign.v1';
const chapterById = new Map(CHAPTERS.map(chapter => [chapter.id, chapter]));
const bounded = (v, max) => Math.min(max, Math.max(0, v));
const chapterKey = id => chapterById.has(Number(id)) ? Number(id) : null;
const blankSave = () => ({version:2, chapterId:1, stageIndex:0, chapterComplete:false, completedIds:[], hasProgress:false});

function restore(store) {
  try {
    const record = JSON.parse(store?.getItem(SAVE_KEY) || 'null');
    if (!record || ![1,2].includes(record.version) || !chapterKey(record.chapterId)) return blankSave();
    const id = chapterKey(record.chapterId);
    const end = chapterById.get(id).stages.length - 1;
    const prior=Math.trunc(Number(record.stageIndex)||0);
    // In the first save format both Core Fighter legs followed the Zeong engagement directly.
    const index=prior+(record.version===1 && id===43 && prior>=1?1:0);
    return {
      version:2, chapterId:id, stageIndex:bounded(index,end),
      chapterComplete:record.chapterComplete === true, hasProgress:true,
      completedIds:[...new Set((Array.isArray(record.completedIds) ? record.completedIds : []).map(chapterKey).filter(Boolean))].sort((a,b)=>a-b)
    };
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
  let active = false, completed = false, elapsed = 0, distance = null;
  let kills = 0, highEnough = true;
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
    } else if (s.duration && distance!==null && distance<=s.radius && highEnough) {
      remaining=Math.max(0,s.duration-elapsed);
      progress=bounded(elapsed/s.duration,1);
      progressText=(s.type==='rescue'?'현장 확보 ':'구역 유지 ')+Math.ceil(remaining)+'초';
    } else {
      const alt=s.minAltitude && !highEnough?' · 고도 '+s.minAltitude+' m 이상':'';
      progressText=distance===null?'항법 표식으로 이동':Math.max(0,Math.round(distance))+' m'+alt;
    }
    return {chapter,stage:s,index,stageIndex:index,stageCount:chapter.stages.length,
      active,completed,finished:completed && chapter.id===CHAPTERS.length,allComplete:save.completedIds.length===CHAPTERS.length,
      point:s.point,radio:s.radio,objective:s.text,progress,remaining,progressText,kills,
      stageNumber:index+1,chapterId:chapter.id,ending:chapter.ending};
  }
  function beginStage(resumed=false,chapterChanged=false) {
    active=true;completed=false;elapsed=0;distance=null;kills=0;highEnough=true;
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
      highEnough=!s.minAltitude || Number(frame.altitude ?? pos.y ?? 0)>=s.minAltitude;
      const inside=distance<=s.radius && highEnough;
      if(s.duration) {
        // Stop progress on exit: the pilot must keep the evacuation/hold zone continuously safe.
        elapsed=inside?Math.min(s.duration,elapsed+Math.min(.25,dt)):0;
        done=elapsed>=s.duration;
      }else done=inside;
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
