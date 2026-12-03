import {buildArtillerySuit} from './allied-armor.js';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function group(T,parent,name){
  const node=new T.Group();node.name=name;parent.add(node);return node;
}
export function createAllies(T,scene,world,onShot) {
  const formation=group(T,scene,'White Base artillery section'),cache=new Map();
  const probe=new T.Vector3(),muzzle=new T.Vector3(),bearing=new T.Vector3(),direction=new T.Vector3();
  const PULSE=.18;
  const flashGeo=new T.SphereGeometry(1,12,8),flashMaterial=new T.MeshBasicMaterial({color:0xffe6a1,toneMapped:false});
  let members=[];
  function set(ids=[]){
    const previous=members;
    members=[];
    for(const id of new Set(ids)){
      if(id!=='guntank'&&id!=='guncannon')continue;
      let u=cache.get(id);
      if(!u){
        const root=group(T,formation,id==='guntank'?'RX-75 Guntank':'RX-77-2 Guncannon');
        u=buildArtillerySuit(T,root,id);
        u.flashes=u.muzzles.map(socket=>{
          const f=new T.Mesh(flashGeo,flashMaterial);socket.add(f);f.userData.combatFx=true;f.position.z=1.18;f.visible=false;return f;
        });
        cache.set(id,u);
      }
      if(!previous.includes(u)){
        u.root.visible=false;u.placed=false;u.clock=0;u.cool=u.tank?2.8:1.7;u.barrel=0;u.kick=0;
        u.velocity=0;u.offsetT=0;u.treadTravel=0;u.treadTurn=0;u.treadAt=0;
      }
      members.push(u);
    }
    for(const u of previous)if(!members.includes(u)){
      u.root.visible=false;
      for(const f of u.flashes)f.visible=false;
    }
  }
  function floorAt(x,z){return world.heightAt(x,z)||0;}
  function desiredAltitude(u,x,z,playerY){
    const floor=floorAt(x,z);
    return world.isSpace?Math.max(floor,playerY+(u.tank?2:1)):floor;
  }
  function clearAt(u,x,y,z){
    const limit=world.bounds||610;
    return Math.max(Math.abs(x),Math.abs(z))<limit-6&&!world.blocks?.(x,z,u.tank?4.9:3.5,y+.2,u.tank?12.5:16);
  }
  function station(u,frame,spawn=false){
    const actor=frame.actor.position,yaw=frame.yaw||0,side=u.tank?1:-1;
    // Wingmen are offset in front of the pilot so their actions can be read from the chase camera.
    const radius=u.tank?22:17,lead=u.tank?17:24,reach=spawn?12:5;
    for(let k=0;k<reach;k++){
      const a=yaw+(k?((k+1)>>1)*.37*(k%2?1:-1):0);
      const x=actor.x+Math.cos(a)*side*radius+Math.sin(a)*lead;
      const z=actor.z-Math.sin(a)*side*radius+Math.cos(a)*lead;
      const y=desiredAltitude(u,x,z,actor.y);
      if(clearAt(u,x,y,z)){probe.set(x,y,z);return true;}
    }
    return false;
  }
  function advance(u,frame,dt){
    if(!station(u,frame,!u.placed))return 0;
    const p=u.root.position;
    if(!u.placed){p.copy(probe);u.root.rotation.set(0,frame.yaw||0,0);u.placed=true;u.root.visible=true;return 0;}
    const dx=probe.x-p.x,dz=probe.z-p.z,dist=Math.hypot(dx,dz);
    const speed=Math.min(u.tank?36:40,Math.max(0,dist-1.6)*1.6);
    const step=Math.min(dist,dt*speed);
    let moved=0;
    if(step>.001){
      const base=Math.atan2(dx,dz);
      for(const off of [0,.62,-.62,1.20,-1.20]){
        const nx=p.x+Math.sin(base+off)*step,nz=p.z+Math.cos(base+off)*step;
        const y=desiredAltitude(u,nx,nz,frame.actor.position.y);
        if(!clearAt(u,nx,y,nz)||(!world.isSpace&&Math.abs(floorAt(nx,nz)-floorAt(p.x,p.z))>2.8))continue;
        p.x=nx;p.z=nz;moved=step;u.travelYaw=base+off;break;
      }
    }
    const targetY=desiredAltitude(u,p.x,p.z,frame.actor.position.y);
    p.y=T.MathUtils.damp(p.y,targetY,world.isSpace?2.1:14,dt);
    return moved;
  }

  function animate(u,dt,traveled,target,frame){
    const p=u.root.position,activity=T.MathUtils.damp(u.velocity,clamp(traveled/(17*dt),0,1),6,dt);
    u.velocity=activity;u.clock+=dt;
    u.offsetT+=dt*(world.isSpace?1.0:3.8)+traveled*.23;
    const wave=Math.sin(u.offsetT),free=world.isSpace?0:activity;
    const travelYaw=traveled>.005?u.travelYaw:frame.yaw||0;
    const aimYaw=target?Math.atan2(target.x-p.x,target.z-p.z):travelYaw;
    const lowerYaw=u.tank&&activity>.15?travelYaw:aimYaw;
    const turn=angle(u.root.rotation.y,lowerYaw)*(1-Math.exp(-dt*3.7));
    u.root.rotation.y+=turn;
    const upperYaw=target?clamp(angle(u.root.rotation.y,aimYaw),u.tank?-Math.PI:-.62,u.tank?Math.PI:.62):0;
    u.waist.rotation.y+=angle(u.waist.rotation.y,upperYaw)*(1-Math.exp(-dt*5));
    u.head.rotation.y=T.MathUtils.damp(u.head.rotation.y,target?clamp(angle(u.root.rotation.y+u.waist.rotation.y,aimYaw),-.43,.43):.08*Math.sin(u.clock*.9),5,dt);
    const muzzleBase=p.y+u.waist.position.y+u.chest.position.y+u.mount[0].position.y;
    const aimY=target?(target.aimY??(target.y??floorAt(target.x,target.z))+(target.height||17)*.54):muzzleBase;
    const range=target?Math.hypot(p.x-target.x,p.z-target.z):0;
    const pitch=target?-Math.atan2(aimY-muzzleBase,Math.max(range,3)):u.tank?-.92:-.84;
    u.kick=Math.max(0,u.kick-dt);
    for(let j=0;j<2;j++){
      const W=wave*(j?1:-1),recoil=u.barrel===j?u.kick/PULSE:0;
      u.mount[j].rotation.x=T.MathUtils.damp(u.mount[j].rotation.x,clamp(pitch,-1.2,.49),5.1,dt);
      u.slide[j].position.z=-recoil*.68;
      const spark=u.flashes[j];spark.visible=recoil>.43;
      if(spark.visible)spark.scale.set(.56*recoil,.56*recoil,2.16*recoil);
      if(u.tank){
        u.shoulder[j].rotation.x=target?-.59:-.26;u.elbow[j].rotation.x=target?-.95:-.80;
      }else{
        u.thigh[j].rotation.x=W*.45*free+(world.isSpace?-.27:.014);
        u.shin[j].rotation.x=Math.max(0,-W)*.70*free+(world.isSpace?.60:.04);
        u.foot[j].rotation.x=-(u.thigh[j].rotation.x+u.shin[j].rotation.x)*.76;
        u.shoulder[j].rotation.x=-.10-W*.35*free;u.elbow[j].rotation.x=-.27-Math.max(0,-W)*.22*free;
      }
    }
    if(u.tank){
      if(!world.isSpace){
        u.treadTravel+=traveled;u.treadTurn-=turn;
        if((traveled>.001||Math.abs(turn)>.0003)&&u.clock>=u.treadAt){
          u.treads(u.treadTravel,u.treadTurn);u.treadAt=u.clock+.035;
        }
      }
    }
    else u.body.position.y=world.isSpace?.13*Math.sin(u.clock*1.12):.21*Math.abs(wave)*free;
    if(!target)return;
    u.cool-=dt;
    if(u.cool>0||range<6||range>238)return;
    const next=(u.barrel+1)%2;
    u.muzzles[next].getWorldPosition(muzzle);u.muzzles[next].getWorldDirection(bearing);
    direction.set(target.x,aimY,target.z).sub(muzzle).normalize();
    if(bearing.dot(direction)<.985)return;
    u.barrel=next;u.kick=PULSE;u.cool=u.tank?3.2:2.75;
    onShot?.(muzzle.clone(),direction.clone(),u.root);
  }
  function update(delta,frame,blips=[]){
    if(!frame?.active||!frame.actor||!members.length||!(delta>0))return;
    const dt=Math.min(delta,.12);
    for(const u of members){
      const traveled=advance(u,frame,dt);
      if(!u.placed)continue;
      let target=null,best=238**2;
      for(const b of blips||[]){
        const d=(b.x-u.root.position.x)**2+(b.z-u.root.position.z)**2;
        if(d<best){best=d;target=b;}
      }
      animate(u,dt,traveled,target,frame);
    }
  }
  return {set,update,group:formation};
}
