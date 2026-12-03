// Local +Z is forward. Yaw is unbounded so successive mouse turns can cross north freely.
export function createView(T,camera,actor,world) {
  const anchor=new T.Vector3(),eye=new T.Vector3(),seat=new T.Vector3(),forward=new T.Vector3();
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode='chase',heading=0,pitch=-.09,radius=34,requestedRadius=34,hasAim=false;
  let transition=0,blend=0;
  function reset(yaw=0){
    heading=yaw;pitch=-.09;hasAim=false;
    blend=transition=Number(mode==='cockpit');
    radius=requestedRadius;
  }
  function turn(dx,dy){
    if(!Number.isFinite(dx)||!Number.isFinite(dy)||(!dx&&!dy))return;
    heading-=dx*.0036;pitch=T.MathUtils.clamp(pitch-dy*.0032,-1.1,1.18);hasAim=true;
  }
  function steer(dt,input,vehicle,mouseLook){
    if(mouseLook)hasAim=true;
    if(hasAim)heading+=input.yaw*(vehicle.airborne?1.8:2.25)*dt;
    else heading=vehicle.yaw;
    input.aimYaw=heading;input.aimPitch=hasAim?pitch:0;input.mouseLook=hasAim;
  }
  function update(dt,vehicle,isFighter=false){
    if(!hasAim)heading=vehicle.yaw;
    const requested=Number(mode==='cockpit');
    if(reduced||!dt)transition=requested;
    else transition+=T.MathUtils.clamp(requested-transition,-dt/.36,dt/.36);
    blend=T.MathUtils.smootherstep(transition,0,1);
    radius=T.MathUtils.damp(radius,requestedRadius,13,dt);
    const sn=Math.sin(heading),cs=Math.cos(heading),cosPitch=Math.cos(pitch);
    forward.set(sn*cosPitch,Math.sin(pitch),cs*cosPitch);
    seat.copy(actor.position);
    seat.y+=isFighter?1.22:vehicle.crouch?8.9:12.6;
    const nose=isFighter?1.6:-.9;
    seat.x+=Math.sin(vehicle.yaw)*nose;seat.z+=Math.cos(vehicle.yaw)*nose;
    if(blend===1)camera.position.copy(seat);
    else{
      anchor.copy(actor.position);anchor.y+=isFighter?2:vehicle.crouch?10:14.4;
      const distance=radius*(isFighter?.72:1)*(camera.aspect<.9?1.12:1);
      const shoulder=isFighter?1.1:3.45;
      eye.copy(anchor).addScaledVector(forward,-distance);
      eye.x-=cs*shoulder;eye.z+=sn*shoulder;eye.y+=isFighter?1.3:3.2;
      const steps=Math.ceil(distance/1.7);
      for(let i=1;i<=steps;i++){
        const t=i/steps,x=T.MathUtils.lerp(anchor.x,eye.x,t),y=T.MathUtils.lerp(anchor.y,eye.y,t),z=T.MathUtils.lerp(anchor.z,eye.z,t);
        if(world.blocks(x,z,.32,y,.5)){eye.lerpVectors(anchor,eye,Math.max(.08,(i-1)/steps));break;}
      }
      eye.y=Math.max(eye.y,world.heightAt(eye.x,eye.z)+.65);
      camera.position.lerpVectors(eye,seat,blend);
    }
    anchor.copy(camera.position).add(forward);
    camera.lookAt(anchor);camera.updateMatrixWorld();
  }
  return {get mode(){return mode;},get cockpitBlend(){return blend;},
    toggle(){mode=mode==='chase'?'cockpit':'chase';return mode;},
    turn,steer,update,reset,zoom(s){requestedRadius=T.MathUtils.clamp(requestedRadius*s,22,64);}};
}
