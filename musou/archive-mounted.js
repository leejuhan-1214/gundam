// Original articulated equipment stays part of its owner's rig, including
// during flight. The same elapsed move time drives host and remote actors.
import {foldAmount} from './wave-rider.js';
import {
  AdditiveBlending, BufferGeometry, CylinderGeometry, DataTexture, Float32BufferAttribute, Group, Line, LineBasicMaterial, LinearFilter, Mesh, MeshStandardMaterial, Points, PointsMaterial, Quaternion, RGBAFormat, Vector3,
} from 'three';

const zero=new Quaternion(), forward=new Vector3(0,0,1), up=new Vector3(0,1,0);
let glowMap;
const jets=new Map();
function jetMaterial(id){
  if(!glowMap){
    const n=24,pixels=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const at=(y*n+x)*4, d=Math.hypot((x+.5)*2/n-1,(y+.5)*2/n-1);
      pixels[at]=pixels[at+1]=pixels[at+2]=255;
      pixels[at+3]=Math.round(255*Math.max(0,1-d)**2.4);
    }
    glowMap=new DataTexture(pixels,n,n,RGBAFormat);glowMap.magFilter=glowMap.minFilter=LinearFilter;glowMap.needsUpdate=true;
  }
  if(!jets.has(id))jets.set(id,new PointsMaterial({size:id==='sazabi'?.52:.38,
    color:id==='hi-nu'?0xbdd9ff:0xffcf99,map:glowMap,blending:AdditiveBlending,
    transparent:true,opacity:.86,depthWrite:false,toneMapped:false}));
  return jets.get(id);
}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const ease=(a,b,c,d,t)=>smooth(a,b,t)*(1-smooth(c,d,t));
const rod=new CylinderGeometry(1,1,1,10), jointSteel=new MeshStandardMaterial({color:0x626a71,roughness:.48,metalness:.54});
const cableColor=new LineBasicMaterial({color:0x7a8791});
const remoteRoles=new Set(['fin-funnel','funnel','reflector-incom']);
const beamRoles=new Set(['vesbr','railgun','plasma-cannon','shoulder-cannon','gn-cannon']);
const sourceFor={'vesbr':'waist','railgun':'waist','plasma-cannon':'shoulders','shoulder-cannon':'shoulders','gn-cannon':'shoulders'};
const remoteSuits=new Set(['hi-nu','sazabi','ex-s-gundam']);
const onAttack=s=>/ATTACK/.test(s.moveName||'');
const onWindup=s=>/SP.*(?:START|IN|CH)/.test(s.moveName||'');

export function measureHardpoints(id,positions,shells){
  const points=[];
  function measure(source,bone,side,x,y){
    if(!shells[bone]?.length)return;
    // Pick a point on the forward-facing casting at the specified lateral
    // and vertical fractions, keeping fire tied to the moving shell.
    const origin=positions[bone], p=new Vector3(), extent=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for(const shell of shells[bone]){const a=shell.geometry.attributes.position;for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(shell.bind).sub(origin);
      for(let j=0;j<3;j++){const v=p.getComponent(j);extent[j]=Math.min(extent[j],v);extent[j+3]=Math.max(extent[j+3],v);}
    }}
    const width=extent[3]-extent[0],height=extent[4]-extent[1],depth=extent[5]-extent[2];
    const aimX=extent[0]+width*x,aimY=extent[1]+height*y;
    let best=Infinity;const tip=new Vector3();
    for(const shell of shells[bone]){const a=shell.geometry.attributes.position;for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(shell.bind).sub(origin);
      const dx=(p.x-aimX)/Math.max(.1,width),dy=(p.y-aimY)/Math.max(.1,height),dz=(extent[5]-p.z)/Math.max(depth,.1);
      const cost=dx*dx+dy*dy+dz*dz*.15;
      if(cost<best){best=cost;tip.copy(p);}
    }}
    points.push({source,bone,side,tip});
  }
  if(id==='sazabi'||id==='gundam-ez8')measure('belly','torso',0,id==='sazabi'?.50:.66,id==='sazabi'?.18:.68);
  for(const side of [-1,1]){
    if(id==='gundam-ez8'||id==='gundam-mk-ii'||id==='gundam-f91')measure('head','head',side,side<0?.25:.75,.59);
    if(id==='zeta-gundam')measure('forearm','fArm'+(side<0?'R':'L'),side,.5,.36);
    if(id==='virtue')measure('battery','torso',side,side<0?.11:.89,.91);
  }
  return points;
}

export function createMountedEquipment(rig){
  const id=rig.def.archiveModel, records=new Map();
  const x=new Vector3(), goal=new Vector3(), direction=new Vector3(), q=new Quaternion(), worldQ=new Quaternion();
  const socket=new Vector3(), control=new Vector3(), aimPoint=new Vector3(), temp=new Vector3();
  const rememberedAim=new Vector3();
  let exhaust=null;
  let surfaces=[], last={mode:'idle'}, spread=0, hinge=0, hasAim=false, flightClock=0, wasDeploying=false;
  function group(rec){
    let m=records.get(rec.node);if(m)return m.node;
    const node=new Group(),p=rig.nodes[rec.parent],home=new Vector3(...rec.pivot);
    node.name=rec.node;node.position.copy(home);p.add(node);
    const match=rec.node.match(/([RL])(\d+)?$/), side=match?.[1]==='R'?-1:1;
    m={node,home,p,rec,side,deployed:rec.deployedPivot?new Vector3(...rec.deployedPivot):null,slot:Math.max(0,Number(match?.[2]||1)-1),
      axis:new Vector3(...(rec.axis||[0,0,1])).normalize(), tip:new Vector3(...(rec.muzzle||[0,0,0])), lastWorld:new Vector3(), recallFrom:new Vector3()};
    if(rec.role==='vesbr'||rec.role==='plasma-cannon'||rec.role==='railgun'){
      m.link=new Mesh(rod,jointSteel);m.link.name='equipment-rail-arm';m.link.visible=false;p.add(m.link);
    }
    if(rec.role==='reflector-incom'){
      const geometry=new BufferGeometry();geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array(15),3));
      m.wire=new Line(geometry,cableColor);m.wire.name='incom-wire';m.wire.frustumCulled=false;m.wire.visible=false;
      rig.root.add(m.wire);
    }
    records.set(rec.node,m);
    return node;
  }
  function clear(){
    for(const o of records.values()){o.node.removeFromParent();o.link?.removeFromParent();if(o.wire){o.wire.removeFromParent();o.wire.geometry.dispose();}}
    records.clear();surfaces=[];
    if(exhaust){exhaust.removeFromParent();exhaust.geometry.dispose();exhaust=null;}
  }
  function avoidWorld(p,world){
    p.y=Math.max(.72,p.y);
    if(!world?.near)return;
    const pad=1.50;
    for(const b of world.near(p.x,p.z,pad)){
      const dx=Math.max(b.x0-p.x,p.x-b.x1,0),dz=Math.max(b.z0-p.z,p.z-b.z1,0);
      const distance=Math.hypot(dx,dz);
      if(distance<pad)p.y=Math.max(p.y,(b.h+.76)*(1-smooth(0,pad,distance)));
    }
    if(world.bounds){p.x=clamp(p.x,-world.bounds+.5,world.bounds-.5);p.z=clamp(p.z,-world.bounds+.5,world.bounds-.5);}
  }
  function flight(m,s,amount,recalling){
    const {node,p,home,side,slot,rec}=m;
    const fin=rec.role==='fin-funnel', reflector=rec.role==='reflector-incom';
    if(amount<.001){
      node.position.copy(home);node.quaternion.identity();p.localToWorld(m.lastWorld.copy(home));if(m.wire)m.wire.visible=false;
      return;
    }
    const clock=flightClock, phase=slot*.70+clock*(fin?1.12:1.35);
    rig.root.worldToLocal(socket.copy(p.localToWorld(x.copy(home))));
    if(hasAim)rig.root.worldToLocal(aimPoint.copy(rememberedAim));
    else aimPoint.set(0,2.05,reflector?7.8:9.4);
    // A bounded flight envelope around the target. Both flanks pass behind
    // the target's shoulders, while the third pair covers its forward arc.
    const reach=reflector?21:35;
    goal.copy(aimPoint);const distance=Math.hypot(goal.x,goal.z);
    if(distance>reach){goal.x*=reach/distance;goal.z*=reach/distance;}
    const bearing=side*(reflector?1.43:[.73,1.72,2.62][slot%3])+Math.sin(phase)*.17;
    const radius=(reflector?2.75:fin?4.3:3.55)+Math.sin(phase*1.2)*.32;
    goal.x+=Math.sin(bearing)*radius;
    goal.z+=Math.cos(bearing)*radius;
    goal.y=Math.max(2.35,goal.y+(reflector?.84:1.72)+slot*.46+Math.sin(phase)*.52);
    control.copy(socket).addScaledVector(up,1.30+slot*.15);
    control.x+=side*(fin?.95:.47);control.z-=.35;
    x.copy(socket).lerp(control,Math.min(1,amount*1.75)).lerp(goal,smooth(.10,1,amount));
    // On an interruption the target, move name and timer may clear together.
    // Recall from the last physical position to the moving rack.
    if(recalling){
      rig.root.worldToLocal(goal.copy(m.recallFrom));x.copy(socket).lerp(goal,smooth(0,1,amount/m.recallAt));
      x.y+=Math.sin(Math.PI*clamp(amount/m.recallAt,0,1))*.65;
    }
    rig.root.localToWorld(x);
    if(amount>.06)avoidWorld(x,s.world);
    m.lastWorld.copy(x);rig.root.worldToLocal(temp.copy(x));
    const current=temp;
    node.position.copy(p.worldToLocal(x));
    direction.copy(aimPoint).sub(current).normalize();
    rig.root.getWorldQuaternion(worldQ);direction.applyQuaternion(worldQ);
    p.getWorldQuaternion(worldQ).invert();direction.applyQuaternion(worldQ);
    q.setFromUnitVectors(m.axis,direction);node.quaternion.copy(zero).slerp(q,smooth(.19,.89,amount));
    if(m.wire){
      const a=m.wire.geometry.attributes.position;
      m.wire.visible=true;const length=current.distanceTo(socket);
      for(let i=0;i<5;i++){
        const f=i/4;goal.copy(socket).lerp(current,f);goal.y-=Math.sin(Math.PI*f)*Math.min(.43,length*.12);
        a.setXYZ(i,goal.x,goal.y,goal.z);
      }
      a.needsUpdate=true;
    }
  }
  function swing(m,s,amount){
    const {role}=m.rec;
    m.node.position.copy(m.home);
    if(m.link){
      if(m.deployed)m.node.position.lerp(m.deployed,amount);
      else if(role==='vesbr')m.node.position.addScaledVector(x.set(m.side*.34,-.72,.24),amount);
      else if(role==='railgun')m.node.position.x+=m.side*.20*amount;
      else m.node.position.x+=m.side*.37*amount;
      x.subVectors(m.node.position,m.home);const length=x.length();
      m.link.visible=length>.015;
      if(m.link.visible){m.link.position.copy(m.home).addScaledVector(x,.5);m.link.scale.set(.044,length,.044);m.link.quaternion.setFromUnitVectors(up,x.normalize());}
    }
    if(amount<.001){m.node.quaternion.identity();return;}
    direction.copy(forward);
    const target=s.target;
    if(target?.isVector3){
      m.p.worldToLocal(direction.copy(target)).sub(m.node.position).normalize();
      const traverse=role==='vesbr'?1.05:.62;
      const yaw=clamp(Math.atan2(direction.x,direction.z),-traverse,traverse);
      const pitch=clamp(Math.asin(clamp(direction.y,-1,1)),-.69,.68);
      direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    }
    q.setFromUnitVectors(m.axis,direction);
    m.node.quaternion.copy(zero).slerp(q,amount);
  }
  function prepare(measured){
    surfaces=measured;
    const mobile=[...records.values()].filter(m=>m.rec.role==='funnel'||m.rec.role==='fin-funnel');
    if(mobile.length){
      const geometry=new BufferGeometry();
      geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array(mobile.length*3),3));
      exhaust=new Points(geometry,jetMaterial(id));exhaust.name='remote-verniers';
      exhaust.frustumCulled=false;exhaust.visible=false;rig.root.add(exhaust);
      mobile.forEach((m,i)=>m.nozzle=i);
    }
    update(last,true);
  }
  function update(s,force=false){
    last=s;
    if(!records.size)return;
    const dt=clamp(s.dt??1/30,0,.1), clock=s.elapsed??0, progress=s.progress??0;
    const special=s.mode==='special', strike=special&&onAttack(s);
    const remote=remoteSuits.has(id), deploy=remote&&(strike || s.mode==='ranged'&&s.weapon==='remote');
    if(deploy && s.target?.isVector3){rememberedAim.copy(s.target);hasAim=true;}
    if(deploy)flightClock=clock;
    const recalling=!deploy&&spread>.0001;
    if(recalling&&wasDeploying)for(const m of records.values()){
      if(remoteRoles.has(m.rec.role)){m.recallFrom.copy(m.lastWorld);m.recallAt=spread;}
    }
    if(deploy){
      if(strike)spread=ease(.035,.39,s.duration-.51,s.duration-.02,clock);
      else spread=ease(.015,.33,.82,1,progress);
    }else spread=Math.max(0,spread-dt*3.8);
    wasDeploying=deploy;
    if(!deploy && !spread)hasAim=false;
    let h=0;
    if(id==='gundam-f91'){
      if(strike&&s.weapon==='vsbr')h=(.30+.70*smooth(0,.43,clock))*(1-smooth(s.duration-.50,s.duration,clock));
      else if(special&&s.weapon==='vsbr'&&onWindup(s))h=.30*smooth(0,.40,clock);
      else if(s.mode==='ranged'&&s.weapon==='vsbr')h=ease(0,.24,.76,1,progress);
    }else if(id==='virtue' && s.weapon==='cannon' && s.mode!=='idle')h=1;
    hinge=h>hinge||force?h:Math.max(h,hinge-dt*4.0);
    if(exhaust)exhaust.visible=spread>.15;
    for(const m of records.values()){
      if(remoteRoles.has(m.rec.role)){
        flight(m,s,spread,recalling);
        if(exhaust?.visible && m.nozzle!==undefined){
          const flame=exhaust.geometry.attributes.position;
          rig.root.worldToLocal(m.node.localToWorld(x.copy(m.axis).multiplyScalar(-.065)));
          flame.setXYZ(m.nozzle,x.x,x.y,x.z);flame.needsUpdate=true;
        }
      }
      else if(m.rec.role==='funnel-hatch')m.node.rotation.z=m.side*1.22*smooth(0,.25,spread);
      else if(m.rec.role==='wing-binder'){
        const b=foldAmount(s);
        m.node.position.copy(m.home);m.node.position.x+=m.side*.44*b;m.node.position.y-=.58*b;
        m.node.rotation.set(-.10*b,m.side*.09*b,m.side*.98*b);
      }else if(m.rec.role==='tail-stabilizer'){
        const b=foldAmount(s);m.node.position.copy(m.home);m.node.position.y-=.83*b;m.node.rotation.x=.40*b;
      }else if(beamRoles.has(m.rec.role))swing(m,s,hinge);
    }
  }
  function point(out,source,side=-1,slot=0,orientation=false){
    const s=side<0?-1:1;
    for(const m of records.values()){
      if(m.side!==s)continue;
      const bit=source==='orbit'&&remoteRoles.has(m.rec.role)&&m.slot===slot%3;
      if(!bit && sourceFor[m.rec.role]!==source && !(source==='battery'&&sourceFor[m.rec.role]==='shoulders'))continue;
      if(orientation)return out.copy(m.axis).applyQuaternion(m.node.getWorldQuaternion(worldQ));
      return m.node.localToWorld(out.copy(m.tip));
    }
    if(orientation)return null;
    const mark=surfaces.find(p=>p.source===source&&(p.side===0||p.side===s));
    return mark?rig.nodes[mark.bone].localToWorld(out.copy(mark.tip)):null;
  }
  return {group,clear,point,update,prepare};
}
