// The simulation clock exposes real seconds to the HUD and scaled seconds to every actor.
const DURATION = 4;
const RECHARGE = 9;
const SLOW_SCALE = .35;
const ATTACK = .24;
const RELEASE = .30;

const ease = t => t*t*(3-2*t);
const easeIntegral = t => t*t*t*(1-.5*t);

export function createTimeFocus({reducedMotion=false}={}) {
  const state = {mode:'ready', active:false, ready:true, remaining:0, cooldown:0,
    scale:1, intensity:0, visualIntensity:0, duration:DURATION, recharge:RECHARGE};
  let elapsed=0, releaseElapsed=0, releaseFrom=0;

  function setIntensity(value) {
    state.intensity=value;
    state.visualIntensity=reducedMotion ? 0 : value;
    state.scale=1-(1-SLOW_SCALE)*value;
  }

  function reset() {
    elapsed=0;releaseElapsed=0;releaseFrom=0;
    Object.assign(state,{mode:'ready',active:false,ready:true,remaining:0,cooldown:0});
    setIntensity(0);
  }

  function startRelease() {
    state.mode='releasing';
    releaseElapsed=0;releaseFrom=state.intensity;state.remaining=RELEASE;
  }

  function activate() {
    if(state.mode==='active'){startRelease();return true;}
    if(!state.ready)return false;
    state.mode='active';state.active=true;state.ready=false;state.remaining=DURATION;elapsed=0;
    return true;
  }

  // Integrating the eased scale makes a 30 Hz frame, a 144 Hz frame or a frame
  // straddling the end of the effect advance the same total simulated distance.
  function step(realDelta,paused=false) {
    if(paused||!Number.isFinite(realDelta)||realDelta<=0)return 0;
    let left=realDelta, simDelta=0;
    if(state.mode==='active'){
      const start=elapsed, limit=DURATION-RELEASE;
      const time=Math.min(left,limit-start);
      elapsed+=time;left-=time;
      const from=Math.min(1,start/ATTACK),to=Math.min(1,elapsed/ATTACK);
      const area=ATTACK*(easeIntegral(to)-easeIntegral(from))
        +Math.max(0,elapsed-ATTACK)-Math.max(0,start-ATTACK);
      simDelta+=time-(1-SLOW_SCALE)*area;
      state.remaining=DURATION-elapsed;setIntensity(ease(to));
      if(elapsed>=limit)startRelease();
    }
    if(state.mode==='releasing'){
      const start=releaseElapsed,time=Math.min(left,RELEASE-start);
      releaseElapsed+=time;left-=time;
      const from=start/RELEASE,to=releaseElapsed/RELEASE;
      const area=releaseFrom*(time-RELEASE*(easeIntegral(to)-easeIntegral(from)));
      simDelta+=time-(1-SLOW_SCALE)*area;
      state.remaining=RELEASE-releaseElapsed;setIntensity(releaseFrom*(1-ease(to)));
      if(releaseElapsed>=RELEASE){
        Object.assign(state,{mode:'cooldown',active:false,remaining:0,cooldown:RECHARGE});
        setIntensity(0);
      }
    }
    if(state.mode==='cooldown'){
      state.cooldown=Math.max(0,state.cooldown-left);
      if(state.cooldown===0)reset();
    }
    return simDelta+left;
  }

  return {activate,step,reset,state};
}
