// The ace commits to a line at the end of its tell. Suit movement and geometry
// decide whether either attack lands; the evasion state grants no invulnerability.
export function createAceDuel(THREE, kind, index) {
  const airborne = ['zeong','elmeth','brau-bro','adzam','bigro','big-zam'].includes(kind);
  const fencer = ['gyan','gouf','char-zgok','char-gelgoog'].includes(kind);
  const direction = new THREE.Vector3(), target = new THREE.Vector3();
  let phase='', started=0, duration=0, next=4.8+index*.55, lastAttack=null;
  let dodgeReady=0, side=index%2?1:-1, distance=0, style='beam', fired=false;
  let cue='', cueKind='', swing=0;
  const enter = (value,time,seconds) => { phase=value;started=time;duration=seconds; };
  const remaining = time => Math.max(0,1-(time-started)/Math.max(.001,duration));
  function opening(time, seconds=1.3) {
    enter('opening',time,seconds);
    cue='적 자세 붕괴 · 공격 기회';cueKind='opening';
    next=time+seconds+3.4;
  }
  function tell(time, actor, enemy, fighter) {
    const p=enemy.unit.group.position;
    const gap=Math.hypot(p.x-actor.position.x,p.z-actor.position.z);
    style=!airborne && gap<(fencer?39:30) && Math.abs(p.y-actor.position.y)<11 ? 'melee' : 'beam';
    target.copy(actor.position);target.y+=fighter?1:9;
    enter('tell',time,style==='melee'?.88:1.04);
    cue=style==='melee'?'돌진 준비 · 옆으로 피하세요':'조준 경고 · 사선을 벗어나세요';cueKind='danger';
    fired=false;
  }
  function advance(time,frame,e,aware,freeRun) {
    const p=e.unit.group.position, a=frame.actor.position, blade=frame.saber?.state;
    const dx=a.x-p.x,dz=a.z-p.z,range=Math.hypot(dx,dz),scale=1/Math.max(1,range);
    const nx=dx*scale,nz=dz*scale;
    if(phase && time>=started+duration) {
      if(phase==='evade') tell(time,frame.actor,e,frame.fighter);
      else if(phase==='tell') {
        // Target is the visible pilot's location at commitment, not a tracking hit.
        target.copy(a);target.y+=frame.fighter?1:9;
        direction.set(target.x-p.x,0,target.z-p.z).normalize();
        const planned=style==='melee'?Math.min(range, (fencer?28:21)):0;
        distance=planned>0?freeRun(e,p.x,p.z,direction.x,direction.z,planned,0):0;
        enter('counter',time,style==='melee'?.52:.30);
        cue=style==='melee'?'적 돌진':'집중 사격';cueKind='danger';
      } else if(phase==='counter') opening(time,style==='melee'?1.52:1.26);
      else {phase='';cue='';cueKind='';}
    }
    const newAttack=blade?.active && ['windup','strike'].includes(blade.stage) && blade.attackId!==lastAttack;
    if(newAttack) {
      lastAttack=blade.attackId;
      // A perfect continuation, an attack from the rear, and recovery can all catch the ace.
      const facing=Math.sin(e.unit.group.rotation.y)*nx+Math.cos(e.unit.group.rotation.y)*nz;
      if(!phase && aware && range<25 && Math.abs(a.y-p.y)<15 && facing>-.15 &&
        time>=dodgeReady && blade.quality!=='perfect' && e.maneuver!=='stagger') {
        side=-side;
        let best=0;
        for(const [away,lateral] of [[.86,side*.52],[.86,-side*.52],[.28,side*.96],[.28,-side*.96]]){
          const x=-nx*away-nz*lateral,z=-nz*away+nx*lateral;
          const size=Math.hypot(x,z);
          const clear=freeRun(e,p.x,p.z,x/size,z/size,18,0);
          if(clear>best){best=clear;direction.set(x/size,0,z/size);}
          if(best>16)break;
        }
        if(best>=5.5){
          distance=best;enter('evade',time,.39);cue='에이스 회피 · 반격에 대비';cueKind='evade';
          e.maneuver='';e.warm=0;dodgeReady=time+3.25;
        }
      }
    }
    if(!phase && aware && range<143 && e.maneuver!=='stagger' && time>=next && e.sees) tell(time,frame.actor,e,frame.fighter);
    const t=Math.max(0,Math.min(1,(time-started)/Math.max(duration,.001)));
    let pace=0,boost=0;
    if(phase==='evade') {pace=distance/duration*(1.35-.70*t);boost=.98;}
    if(phase==='counter' && style==='melee'){
      pace=distance/duration*(.45+1.10*Math.sin(Math.PI*t)**2);boost=.97;
    }
    swing=phase==='tell'&&style==='melee'?-.66*t:phase==='counter'&&style==='melee'?Math.sin(Math.PI*t):0;
    return phase ? {phase,vx:direction.x*pace,vz:direction.z*pace,boost,swing,aimPoint:target,
      fire:!fired && phase==='counter' && style==='beam' && t>=.1,
      slash:!fired && phase==='counter' && style==='melee' && t>.18 && t<.92} : null;
  }
  return {
    advance, opening, remaining,
    markFired(){fired=true;},
    get phase(){return phase;},get cue(){return cue;},get cueKind(){return cueKind;},
    get exposed(){return phase==='opening';},get tell(){return phase==='tell';},
  };
}
