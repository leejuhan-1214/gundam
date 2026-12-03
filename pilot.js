// Local +Z is the mobile suit's forward axis. All distances use metres.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const response = (rate, dt) => 1 - Math.exp(-rate * dt);
const deltaAngle = (to, from) => Math.atan2(Math.sin(to-from),Math.cos(to-from));

export function createDrive(actor, world) {
  const s = {};
  function reset() {
    Object.assign(s,{yaw:0,vx:0,vz:0,vy:0,speed:0,energy:100,altitude:0,airborne:false,
      hold:false,holdHeight:0,boost:false,crouch:false,turn:0,reverse:false,
      exhausted:false,power:0,forward:0,lateral:0,status:'대기',braking:false});
    actor.position.set(0,world.heightAt(0,0)+(world.isSpace?12:0),0);
    if(world.isSpace){s.airborne=true;s.altitude=12;}
    actor.rotation.set(0,0,0);
  }
  function toggleHold() {
    if(s.airborne && !s.exhausted) {
      s.hold=!s.hold;
      s.holdHeight=actor.position.y;
    }
  }
  function step(dt, input) {
    const p=actor.position;
    const x=input.right,z=input.forward;
    const freeFlight=world.isSpace || Boolean(input.fighter);
    const wasAir=s.airborne || freeFlight;
    const priorHeight=p.y;
    const lift=Boolean(input.lift) && !s.exhausted;
    s.crouch=input.lower && !wasAir && !lift;
    s.braking=input.brake;
    const pushing=input.boost && !s.exhausted && !input.brake && !s.crouch;
    let turn=0;
    const manualYaw=input.yaw+(wasAir||input.mouseLook?0:-x);
    if(manualYaw) turn=clamp(manualYaw,-1,1)*(wasAir?1.8:2.25)*dt;
    else if(input.mouseLook && Number.isFinite(input.aimYaw))
      turn=clamp(deltaAngle(input.aimYaw,s.yaw),-3.5*dt,3.5*dt);
    s.yaw+=turn;
    s.turn+=(clamp(turn/Math.max(.0001,2.25*dt),-1,1)-s.turn)*response(8,dt);

    // Heading controls steer on the pavement; free lateral jets take over in flight.
    const throttle=s.crouch || input.brake?0:(z || (pushing?1:0));
    const strafe=(wasAir || input.mouseLook) && !input.brake ? x : 0;
    s.reverse=throttle<0;
    s.forward=throttle;
    s.lateral=strafe;
    s.boost=pushing && Boolean(throttle || strafe);
    const pitch=input.mouseLook&&Number.isFinite(input.aimPitch)?input.aimPitch:0;
    const takeoff=s.boost&&pitch*throttle>.17;
    const flying=wasAir||takeoff||lift;
    // In flight, thrust uses the camera basis immediately; the torso turns to catch up.
    const followSight=flying&&input.mouseLook&&!s.exhausted&&!s.hold&&throttle!==0;
    const flightYaw=flying&&input.mouseLook&&Number.isFinite(input.aimYaw)?input.aimYaw:s.yaw;
    const planar=followSight?Math.cos(pitch):1;
    const norm=Math.max(1,Math.hypot(throttle,strafe));
    const dx=(Math.sin(flightYaw)*throttle*planar-Math.cos(flightYaw)*strafe)/norm;
    const dz=(Math.cos(flightYaw)*throttle*planar+Math.sin(flightYaw)*strafe)/norm;
    const dy=followSight?Math.sin(pitch)*throttle/norm:0;
    const top=s.boost?(flying?88:56):flying?38:16;
    // Jets spool up and retain momentum until the pilot brakes or turns.
    const damping=input.brake?7.5:flying?((throttle||strafe)?1.65:.75):(throttle||strafe?4.2:7.0);
    const k=response(damping,dt);
    s.vx+=(dx*top-s.vx)*k; s.vz+=(dz*top-s.vz)*k;
    const radius=2.25, walkStep=wasAir?.36:1.1;
    const limit=world.bounds-radius;
    const minFoot=p.y+walkStep;
    if(!world.blocks(clamp(p.x+s.vx*dt,-limit,limit),p.z,radius,minFoot)) p.x=clamp(p.x+s.vx*dt,-limit,limit);
    else s.vx=0;
    if(!world.blocks(p.x,clamp(p.z+s.vz*dt,-limit,limit),radius,minFoot)) p.z=clamp(p.z+s.vz*dt,-limit,limit);
    else s.vz=0;
    const floor=world.landingAt(p.x,p.z,priorHeight+walkStep);
    if(lift || input.lower || s.exhausted) s.hold=false;
    if(lift) s.vy+=(34-s.vy)*response(2.8,dt);
    else if(input.lower && wasAir) s.vy+=(-36-s.vy)*response(2.5,dt);
    else if(s.hold) s.vy+=(clamp((s.holdHeight-p.y)*2.2,-9,9)-s.vy)*response(3.8,dt);
    else if(input.brake&&wasAir)s.vy*=Math.exp(-dt*7.5);
    else if(followSight)s.vy+=(top*dy-s.vy)*k;
    else if(freeFlight)s.vy*=Math.exp(-dt*.9);
    else s.vy=Math.max(-24,s.vy-11.5*dt);
    const bottom=floor+(freeFlight?1.6:0);
    p.y=clamp(p.y+s.vy*dt,bottom,175);
    if(p.y<=bottom+.015&&s.vy<=0&&!lift){p.y=bottom;s.vy=0;s.hold=false;}
    if(p.y>=174.99 && s.vy>0) s.vy=0;
    s.altitude=Math.max(0,p.y-floor);
    s.airborne=freeFlight || s.altitude>.09 || lift && s.vy>0.1;
    s.power=clamp((lift?1:s.hold?.39:0)+(s.boost?.9:0)+(s.airborne && strafe?.19:0)+(s.airborne && input.brake?.22:0),0,1);
    const drain=(lift?4.2:0)+(s.boost?3.25:followSight&&!freeFlight?.85:0)+(s.hold?1.65:0)+(s.airborne && strafe?1.15:0)+(s.airborne && input.brake?.7:0);
    s.energy=clamp(s.energy+(drain?-drain:freeFlight?7:s.airborne?0:10)*dt,0,100);
    if(s.energy<=.02){s.exhausted=true;s.hold=false;}
    else if(s.energy>12)s.exhausted=false;
    s.speed=Math.hypot(s.vx,s.vy,s.vz);
    s.status=s.exhausted?'추진제 회복':s.hold?'고도 유지':input.brake?'제동':lift?'상승 분사':s.boost?'추진 가속':s.airborne?(s.vy< -1?'하강':s.vy>1?'상승':'비행'):s.crouch?'웅크리기':s.speed>.3?'보행':Math.abs(turn)>.001?'선회':'대기';
    actor.rotation.y=s.yaw;
  }
  reset();
  return {state:s,reset,step,toggleHold};
}
