// Mouse look accumulates motion; the camera can pass the same heading any number of times.
export function createView(T,camera,actor,world) {
  const eye=new T.Vector3(),target=new T.Vector3(),forward=new T.Vector3();
  let mode='chase',heading=0,pitch=-.09,radius=34,hasAim=false;
  function reset(yaw=0){heading=yaw;pitch=-.09;hasAim=false;}
  function turn(dx,dy){
    if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
    heading-=dx*.0036;pitch=T.MathUtils.clamp(pitch-dy*.0032,-1.1,1.18);hasAim=true;
  }
  function steer(dt,input,vehicle,ndc,freeCursor,captured){
    if(captured)hasAim=true;
    if(!hasAim&&!freeCursor)heading=vehicle.yaw;
    if(hasAim||freeCursor)heading+=input.yaw*(vehicle.airborne?1.8:2.25)*dt;
    if(freeCursor){
      // At the edge of an uncaptured canvas the pilot can keep turning without dragging.
      const edge=n=>Math.sign(n)*T.MathUtils.smoothstep(Math.abs(n),.81,.997);
      heading-=edge(ndc.x)*2.5*dt;
      pitch=T.MathUtils.clamp(pitch+edge(ndc.y)*1.65*dt,-1.1,1.18);
      hasAim=true;
    }
    const tangent=Math.tan(T.MathUtils.degToRad(camera.fov)*.5);
    const right=ndc.x*tangent*camera.aspect;
    const ahead=Math.cos(pitch)-ndc.y*tangent*Math.sin(pitch);
    input.aimYaw=heading-Math.atan2(right,ahead);
    input.mouseLook=hasAim||freeCursor;
  }
  function update(dt,vehicle,isFighter=false){
    if(!hasAim)heading=vehicle.yaw;
    const sn=Math.sin(heading),cs=Math.cos(heading);
    forward.set(sn*Math.cos(pitch),Math.sin(pitch),cs*Math.cos(pitch));
    target.copy(actor.position);
    if(mode==='cockpit'){
      target.y+=isFighter?1.22:vehicle.crouch?8.9:12.6;
      target.x+=Math.sin(vehicle.yaw)*(isFighter?1.6:-.9);target.z+=Math.cos(vehicle.yaw)*(isFighter?1.6:-.9);
      camera.position.copy(target);
    }else{
      target.y+=isFighter?2:vehicle.crouch?10:14.4;
      const distance=radius*(isFighter?.72:1)*(camera.aspect<.9?1.12:1);
      const shoulder=isFighter?1.1:3.45;
      eye.copy(target).addScaledVector(forward,-distance);
      eye.x-=cs*shoulder;eye.z+=sn*shoulder;eye.y+=isFighter?1.3:3.2;
      const steps=Math.ceil(distance/1.7);
      for(let i=1;i<=steps;i++){
        const t=i/steps,x=T.MathUtils.lerp(target.x,eye.x,t),y=T.MathUtils.lerp(target.y,eye.y,t),z=T.MathUtils.lerp(target.z,eye.z,t);
        if(world.blocks(x,z,.32,y,.5)){eye.lerpVectors(target,eye,Math.max(.08,(i-1)/steps));break;}
      }
      eye.y=Math.max(eye.y,world.heightAt(eye.x,eye.z)+.65);
      camera.position.copy(eye);
    }
    target.copy(camera.position).addScaledVector(forward,80);
    camera.lookAt(target);camera.updateMatrixWorld();
  }
  return {get mode(){return mode;},toggle(){mode=mode==='chase'?'cockpit':'chase';return mode;},turn,steer,update,reset,zoom(s){radius=T.MathUtils.clamp(radius*s,22,64);}};
}
