// All craft face local +Z. Mission rings stay at campaign coordinates independently of each airframe.
import {createWhiteBase} from './white-base.js';
import {createAirframes} from './support-airframes.js';
import {createStoryProps} from './story-props.js';

function rescueParty(T){
  const root=new T.Group();
  root.name='Evacuation party';
  const suit=new T.MeshStandardMaterial({color:0xffffff,roughness:.83});
  const shell=new T.SphereGeometry(.5,10,8),form=new T.CapsuleGeometry(.5,1,3,8);
  const buckets=new Map([[shell,[]],[form,[]]]);
  const add=(shape,color,x,y,z,w,h,d,rx=0,rz=0)=>buckets.get(shape).push({color,x,y,z,w,h,d,rx,rz});
  [[-.85,.87,0xd5b990],[-.08,-.68,0x637b88],[.94,.21,0xc7c5b8],[.91,1.55,0xa87862]].forEach(([x,z,color],i)=>{
    const h=i===1?.84:1;
    add(shell,0xb99074,x,1.59*h,z,.32*h,.41*h,.33*h);
    add(shell,i%2?0x51515a:0x594e48,x,1.71*h,z-.035,.34*h,.24*h,.34*h);
    add(form,color,x,1.06*h,z,.48*h,.28*h,.34*h);
    for(const s of [-1,1]){
      add(form,0x52616b,x+s*.11*h,.47*h,z,.19*h,.39*h,.22*h,0,-s*.05);
      const wave=!i&&s===1;
      add(form,color,x+s*(wave?.32:.25)*h,(wave?1.47:1.04)*h,z,.14*h,.22*h,.16*h,wave?.18:0,wave?-.62:s*.11);
      add(shell,0xb99074,x+s*(wave?.44:.28)*h,(wave?1.74:.83)*h,z+.025,.11*h,.15*h,.13*h);
    }
  });
  const dummy=new T.Object3D(),paint=new T.Color();
  for(const [geometry,parts] of buckets){
    const batch=new T.InstancedMesh(geometry,suit,parts.length);
    parts.forEach((p,i)=>{
      dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx,0,p.rz);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();
      batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,paint.setHex(p.color));
    });
    batch.castShadow=true;root.add(batch);
  }
  return root;
}

export function createSupportCraft(T) {
  const airframes=createAirframes(T);
  const fighter=airframes.fighter,story=createStoryProps(T,airframes);
  const carrier=createWhiteBase(T);
  const models=new Map([['white-base',carrier.ship]]);
  const marker=new T.Group();marker.name='Mission objective';
  const ring=new T.Mesh(new T.RingGeometry(5.6,5.9,56),new T.MeshBasicMaterial({color:0xf2c77c,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;
  ring.raycast=()=>{};
  ring.userData.combatFx=true;marker.add(ring,story.root);
  carrier.ship.visible=false;marker.add(carrier.ship);
  function setObjective(stage,world){
    story.releaseCarrier();
    marker.visible=Boolean(stage?.point);
    for(const model of models.values())model.visible=false;
    if(!marker.visible){story.set(null,world);return;}
    const p=stage.point,ground=world.navigationSurfaceAt?.(p.x,p.z)??world.heightAt(p.x,p.z);
    marker.position.set(p.x,ground+.24,p.z);
    marker.updateWorldMatrix(true,false);story.set(stage,world);
    const key=stage.landmark;if(!key||key===stage.action?.prop)return;
    if(!models.has(key)){
      const model=key==='survivors'?rescueParty(T):key==='medea'?airframes.medea:key==='shuttle'?airframes.shuttle:null;
      if(!model)return;models.set(key,model);marker.add(model);
    }
    const chosen=models.get(key);
    if(!chosen)return;
    chosen.visible=true;
    if(chosen===carrier.ship){carrier.place(world,p,ground);carrier.ready.catch(err=>console.warn('White Base asset unavailable.',err));return;}
    if(key==='survivors'){chosen.position.set(0,world.isSpace?1:0,0);return;}
    // Park beside the rendezvous so pilots can approach on foot or in a mobile suit.
    const yaw=Math.atan2(-p.x,-p.z||.001)+.57;
    const clearance=key==='medea'?24:11;
    const dx=-clearance*Math.sin(yaw),dz=-clearance*Math.cos(yaw);
    const parking=world.navigationSurfaceAt?.(p.x+dx,p.z+dz)??world.heightAt(p.x+dx,p.z+dz);
    chosen.position.set(dx,world.isSpace?2:parking-ground,dz);
    chosen.rotation.y=yaw;
  }
  return {fighter,marker,setObjective,storyTarget:story.root,traceStoryRay:story.trace,
    storyCenter:story.center,hitStoryRay:story.hitRay,hitStoryBlade:story.hitBlade,canInteractStory:story.canInteract,pushStory:story.push,
    get ready(){return carrier.ready;}};
}
