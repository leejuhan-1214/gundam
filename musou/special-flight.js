// Local flight paths, in fractions of the move. Lateral offsets and altitude
// are in battlefield units. Forward distance is a fraction of the attack run.
const paths={
  orbit:[[0,0,0,4],[.20,5,.22,7.4],[.46,7,.84,6],[.70,0,1.25,6],[.88,-6,.87,4.3],[1,-5,.59,2.2]],
  cross:[[0,0,0,4],[.15,-3,.72,1.2],[.34,3.6,1,1.2],[.49,4.6,1.1,5.2],[.59,-2,.88,1.1],[.78,-3.2,1.1,1.6],[.89,.5,1,4],[.95,0,1,.12],[1,0,1,0]],
  helix:[[0,0,0,4],[.13,3.7,.64,1.6],[.33,2.3,1.18,1.6],[.5,-3.2,1.16,1.4],[.68,-3.1,.75,4.5],[.8,1.5,.76,1.4],[.89,.5,1,4.2],[.95,0,1,.12],[1,0,1,0]],
  dive:[[0,0,0,4],[.08,0,.30,6],[.17,0,.94,.12],[.40,-2,.95,.5],[.62,2,1.03,.5],[.78,0,1,2],[.92,0,1,.12],[1,0,1,0]],
  strafe:[[0,0,0,4],[.17,-5,.28,5.7],[.40,-4,.74,4],[.65,5,.78,4],[.84,3,.96,2.7],[.92,1,1,.40],[1,0,1,0]],
  recoil:[[0,0,0,4],[.22,1,-.15,7.6],[.48,3,-.28,6.5],[.74,-1,-.35,4.4],[1,-2,-.25,1.0]],
  flyby:[[0,0,0,4],[.20,-4,.25,7.5],[.48,-6,1.08,8.5],[.66,3,1.51,6.7],[.83,5,1.25,5.6],[.94,0,1,.5],[1,0,1,.4]],
};
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export function beginFlight(hero){
  const start=hero.pos.clone(),target=hero.game.lockTarget?.(hero)||hero.game.combat.acquire(hero.pos,hero.heading,43,2.8);
  const p=target?.pos||target;
  const direction=p?Math.atan2(p.x-start.x,p.z-start.z):hero.heading;
  return {start,altitude:start.y,distance:p?clamp(Math.hypot(p.x-start.x,p.z-start.z),3,22):14,
    sn:Math.sin(direction),cs:Math.cos(direction)};
}
export function flyPath(hero,run,style,t,dt){
  const keys=paths[style],end=keys.findIndex((key,i)=>i>0&&key[0]>=t);
  const index=end<0?keys.length-1:end;
  const a=keys[index-1],b=keys[index],u=clamp((t-a[0])/(b[0]-a[0]),0,1),f=u*u*(3-2*u);
  const side=a[1]+(b[1]-a[1])*f,forward=(a[2]+(b[2]-a[2])*f)*run.distance;
  const altitude=index===1?run.altitude:a[3],y=altitude+(b[3]-altitude)*f;
  const {start,sn,cs}=run,dx=start.x+sn*forward+cs*side-hero.pos.x,dz=start.z+cs*forward-sn*side-hero.pos.z;
  const distance=Math.hypot(dx,dz),step=Math.min(distance,Math.max(0,dt)*45),count=Math.ceil(step/.4);
  const w=hero.game.world,r=hero.radius||1;
  for(let i=0;i<count;i++){
    const x=hero.pos.x+dx/distance*step/count,z=hero.pos.z+dz/distance*step/count;
    if(!w.blocked(x,z,r)){hero.pos.x=x;hero.pos.z=z;}
    else if(!w.blocked(x,hero.pos.z,r))hero.pos.x=x;
    else if(!w.blocked(hero.pos.x,z,r))hero.pos.z=z;
    else break;
  }
  hero.spAirY=hero.pos.y=y;
  const target=hero.game.lockTarget?.(hero)||hero.game.combat.acquire(hero.pos,hero.heading,44,Math.PI);
  const p=target?.pos||target;
  if(p && Math.hypot(p.x-hero.pos.x,p.z-hero.pos.z)>.9){
    const want=Math.atan2(p.x-hero.pos.x,p.z-hero.pos.z),d=want-hero.heading;
    hero.heading+=clamp(Math.atan2(Math.sin(d),Math.cos(d)),-5.5*dt,5.5*dt);
  }
}
