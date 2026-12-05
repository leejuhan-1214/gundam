// MSZ-006 transformation. The binders and tail are rigid sections of the
// original textured exhibit. Their pivots are recorded in its GLB manifest.
import * as T from 'three';
import {Clip} from 'dwg-original/src/core/rig.js';
import {casting} from './roster-armor.js';

const smooth=T.MathUtils.smoothstep;
const nose=2.68, flightHeight=1.54;
const folded={pitch:1.53,torso:[-.07,0,0],head:[.83,0,0],
  uArmR:[.22,-.22,-.10],uArmL:[.22,.22,.10],fArmR:[-1.92,0,0],fArmL:[-1.92,0,0],
  hand:[.48,0,0],handL:[.48,0,0],thighR:[-.64,0,-.16],thighL:[-.64,0,.16],
  shinR:[1.14,0,0],shinL:[1.14,0,0]};
const endRun=1.18, endMove=1.76;
export function waveRiderMoves(stance,ready){
  const k=(t,p)=>({t,p});
  const upright={...ready,pitch:0,roll:0,yaw:0,head:[0,0,0],hand:[.43,0,0],handL:[.30,0,0]};
  const windup=air=>({sp:true,isAir:air,armor:true,dur:.64,wpn:[[0,'rifle']],
    spNext:air?'SPA_ATTACK':'SP_ATTACK',...(!air&&{spHold:'SPC_CH'}),
    clip:new Clip([k(0,upright),k(.57,folded),k(.64,folded)],stance),ev:[[.09,'burst']]});
  const run=air=>({sp:true,isAir:air,armor:true,dur:endMove,wpn:[[0,'rifle']],
    clip:new Clip([k(0,folded),k(.54,{...folded,roll:.09}),k(.88,{...folded,roll:-.055}),
      k(endRun,folded),k(endMove,upright)],stance)});
  return {SP_IN:windup(false),SPA_IN:windup(true),SP_ATTACK:run(false),SPA_ATTACK:{...run(true),rate:1,dur:3.88,clip:new Clip([k(0,folded),
      k(.80,{...folded,roll:-.66}),k(1.75,{...folded,roll:.65}),k(2.48,{...folded,roll:.28}),
      k(3.12,{...folded,pitch:1.86,roll:-.20}),k(3.36,folded),k(3.88,upright)],stance)},
    SPC_CH:{sp:true,armor:true,chargeAura:true,dur:.78,spcStep:.55,spNext:'SP_ATTACK',wpn:[[0,'rifle']],
      clip:new Clip([k(0,folded),k(.78,folded)],stance),ev:[[.03,'charge']]}};
}
export function foldAmount(state){
  if(state.mode!=='special')return 0;
  if(state.moveName.endsWith('_IN'))return smooth(state.elapsed,0,.57);
  if(state.moveName==='SPA_ATTACK')return 1-smooth(state.elapsed,3.36,3.88);
  if(state.moveName.endsWith('_ATTACK'))return 1-smooth(state.elapsed,endRun,endMove);
  return state.moveName==='SPC_CH'?1:0;
}
let shieldShape;
function noseShield(){
  if(!shieldShape){
    const a=casting(T,1);
    // Shield chine, recessed blue-grey panel and the pointed red prow.
    function shell(color,sections){
      const rim=[[0,1],[.80,.70],[1,.08],[.69,-.75],[0,-.93],[-.69,-.75],[-1,.08],[-.80,.70]];
      a.skin(color,sections,8,([z,y,w,h],u)=>{
        const [x,d]=rim[Math.round(u*8)%8];return [x*w,y+d*h,z];
      },true);
    }
    shell(0x893e3e,[[-.71,0,.03,.04],[-.65,0,.30,.13],[-.37,0,.39,.17],
      [.20,0,.36,.15],[.78,0,.23,.11],[1.29,0,.13,.075],[1.77,0,.018,.025],[1.80,0,0,0]]);
    shell(0x354356,[[-.64,.115,0,.005],[-.54,.14,.22,.045],[-.24,.16,.28,.055],
      [.18,.15,.22,.045],[.65,.11,.105,.025],[.93,.089,0,.009]]);
    for(const side of [-1,1])a.box(0xdbd5cc,[side*.293,.089,-.34],[.031,.024,.28]);
    a.box(0xd39a51,[0,.21,-.30],[.17,.018,.047]);
    shieldShape=new T.Mesh(a.end().solid,new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.50,side:T.DoubleSide}));
    shieldShape.name='Z 실드 · 웨이브 라이더 기수';
  }
  return shieldShape.clone();
}
const vec=(x,y,z)=>new T.Vector3(x,y,z);
export function waveRiderRig(rig){
  const shield=noseShield(),arm=rig.nodes.fArmL;
  rig.root.add(shield);shield.castShadow=true;
  const restPos=vec(.23,-.32,.02),restRot=new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(vec(0,0,-1),vec(1,0,0),vec(0,-1,0)));
  const nosePos=vec(0,flightHeight,nose-1.80),gunPos=vec(-.04,1.86,-.50);
  const local=vec(0,0,0),q=new T.Quaternion(),inverse=new T.Quaternion(),axis=new T.Quaternion();
  const shifts=[['head',0,-.48,-.12],['torso',0,-.18,0],['uArmR',.21,-.29,.02],['uArmL',-.21,-.29,.02],
    ['thighR',-.14,.18,.02],['thighL',.14,.18,.02]].map(([name,x,y,z])=>[rig.nodes[name],rig.nodes[name].position.clone(),vec(x,y,z)]);
  return (state,gun)=>{
    const b=foldAmount(state);
    rig.body.position.set(0,flightHeight*b,-2.19*b);
    for(const foot of rig.boots)if(b>0)foot.rotation.x=-.92*b;
    for(const [node,home,delta] of shifts)node.position.copy(home).addScaledVector(delta,b);
    rig.root.worldToLocal(arm.localToWorld(local.copy(restPos)));
    inverse.copy(rig.root.getWorldQuaternion(q)).invert();
    arm.getWorldQuaternion(q).premultiply(inverse).multiply(restRot);
    shield.position.copy(local).lerp(nosePos,b);
    shield.quaternion.copy(q).slerp(axis,b);
    if(gun?.userData.muzzle && gun.parent){
      gun.position.set(0,0,0);gun.quaternion.identity();
      if(b>0){
        gun.position.lerp(gun.parent.worldToLocal(rig.root.localToWorld(local.copy(gunPos))),b);
        gun.parent.getWorldQuaternion(inverse).invert();
        gun.quaternion.slerp(rig.root.getWorldQuaternion(q).premultiply(inverse),b);
      }
    }
  };
}

// The same swept nose that players see decides contacts. Each enemy can be
// rammed once per pass, including where the charge begins at point blank.
export function advanceWaveRider(hero,t){
  if(!hero.moveName.endsWith('_ATTACK') || hero.state!=='musou')return;
  const g=hero.game, w=g.world;
  let run=hero.waveRun;
  if(!run){
    const aim=g.lockTarget?.(hero)||hero.aimAt(hero.heading,36,.98);
    const yaw=aim?Math.atan2(aim.x-hero.pos.x,aim.z-hero.pos.z):hero.heading;
    run=hero.waveRun={start:hero.pos.clone(),yaw,dx:Math.sin(yaw),dz:Math.cos(yaw),
      distance:0,swept:0,previousY:hero.pos.y+flightHeight,hit:new Set(),serial:++g.projectiles.serial,stopped:false};
  }
  const {start,dx,dz}=run;
  hero.heading=run.yaw;
  const dist=23*smooth(t,.05,endRun);
  while(!run.stopped && run.distance<dist){
    const next=Math.min(dist,run.distance+.32),lead=next+nose;
    const x=start.x+dx*lead,z=start.z+dz*lead;
    if(w.blocked(x,z,.68)||w.blocked(start.x+dx*next,start.z+dz*next,1.10)){
      run.stopped=true;break;
    }
    run.distance=next;
  }
  hero.pos.x=start.x+dx*run.distance;hero.pos.z=start.z+dz*run.distance;
  if(hero.spKind==='air'){
    hero.spAirY=T.MathUtils.lerp(start.y,.35,smooth(t,.04,.75));
    hero.pos.y=hero.spAirY;
  }
  if(t<.05 || run.stopped && !run.distance)return;
  const end=run.distance+nose;
  if(end<=run.swept)return;
  const rear=vec(-dx,0,-dz);
  for(const side of [-.55,.55]){
    const jet=vec(hero.pos.x-1.62*dx+side*dz,hero.pos.y+flightHeight,hero.pos.z-1.62*dz-side*dx);
    g.fx.thruster(jet,rear,0xa9dfff,1.30);
  }
  const y=hero.pos.y+flightHeight,from=start.clone().add(vec(dx*run.swept,run.previousY-start.y,dz*run.swept));
  g.combat.beamSweep(from.x,from.y,from.z,start.x+dx*end,y,start.z+dz*end,1.0,(enemy,boss)=>{
    if(run.hit.has(enemy))return;
    run.hit.add(enemy);
    // A full pass concentrates this special's former multi-hit damage in one impact.
    const damage=270*g.combat.dmgMul(hero);
    const ok=boss?enemy.damage(damage,12,4,from.x,from.z,run.serial,{sp:true}):
      g.crowd.damage(enemy,damage,12,4,from.x,from.z,run.serial);
    if(ok){
      const p=enemy.pos||enemy,at=vec(p.x,(p.y??0)+1.6,p.z);
      g.fx.hit(at,0xffa9ca,true);g.fx.ring(at,.3,2.4,0xffb5d9,.24);
      g.combat.registerHits(1,{sp:true},hero);
    }
  });
  run.swept=end;run.previousY=y;
}
