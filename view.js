// A pointer location corresponds to a stable viewing direction relative to the pilot's heading reference.
export function createView(T,camera,actor,world) {
  const eye=new T.Vector3(),target=new T.Vector3(),forward=new T.Vector3();
  const lerpAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
  let mode='chase',reference=0,offset=0,elevation=-.09,yaw=0,pitch=-.09,radius=34,hasMouse=false,settled=false;
  function reset(heading=0){
    reference=yaw=heading;offset=0;pitch=elevation=-.09;hasMouse=false;settled=false;
  }
  function look(x,y){offset=-x*Math.PI*.95;elevation=T.MathUtils.clamp(-y*.94-.035,-.94,.82);hasMouse=true;}
  function orbit(dx,dy){offset-=dx*.006;elevation=T.MathUtils.clamp(elevation+dy*.005,-.98,.9);hasMouse=true;}
  function steer(dt,input,vehicle){
    if(hasMouse)reference+=input.yaw*2.25*dt;
    else reference=vehicle.yaw;
    input.aimYaw=reference+offset;input.mouseLook=hasMouse;
  }
  function update(dt,vehicle,isFighter=false){
    if(!hasMouse)reference=vehicle.yaw;
    const blend=settled?1-Math.exp(-21*dt):1;
    yaw=lerpAngle(yaw,reference+offset,blend);pitch=T.MathUtils.lerp(pitch,elevation,blend);
    forward.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    target.copy(actor.position);
    if(mode==='cockpit'){
      target.y+=isFighter?1.22:vehicle.crouch?8.9:12.6;
      target.x+=Math.sin(vehicle.yaw)*(isFighter?1.6:-.9);target.z+=Math.cos(vehicle.yaw)*(isFighter?1.6:-.9);
      camera.position.copy(target);target.addScaledVector(forward,80);
    }else{
      target.y+=isFighter?2.0:vehicle.crouch?10:14.4;
      const distance=radius*(isFighter?.72:1)*(camera.aspect<.9?1.12:1);
      eye.copy(target).addScaledVector(forward,-distance);eye.y+=isFighter?1.3:3.2;
      const steps=Math.ceil(distance/1.7);
      for(let i=1;i<=steps;i++){
        const t=i/steps,x=T.MathUtils.lerp(target.x,eye.x,t),y=T.MathUtils.lerp(target.y,eye.y,t),z=T.MathUtils.lerp(target.z,eye.z,t);
        if(world.blocks(x,z,.32,y,.5)){eye.lerpVectors(target,eye,Math.max(.08,(i-1)/steps));break;}
      }
      eye.y=Math.max(eye.y,world.heightAt(eye.x,eye.z)+.65);
      camera.position.copy(eye);target.addScaledVector(forward,31);
    }
    camera.lookAt(target);camera.updateMatrixWorld();settled=true;
  }
  return {get mode(){return mode;},toggle(){mode=mode==='chase'?'cockpit':'chase';settled=false;return mode;},look,orbit,steer,update,reset,zoom(s){radius=T.MathUtils.clamp(radius*s,22,64);}};
}
