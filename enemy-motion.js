const pi = Math.PI, tau=2*pi;
const clip=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const mix=(a,b,t)=>a+(b-a)*t;

/** Body-independent rigid gait. The ankle follows a level support trajectory then a raised return arc. */
export function enemyMotion(j, kind, jets=[]) {
  const rest=j.Hip.position.clone();
  const limbs=['L','R'].map((s,i)=>{
    const thigh=j[s+'Thigh'],shin=j[s+'Shin'],foot=j[s+'Foot'];
    const a=shin.position, b=foot.position;
    return {s,sign:i?-1:1,offset:i*.5,thigh,shin,foot,upper:Math.hypot(a.y,a.z),lower:Math.hypot(b.y,b.z),
      depth:-a.y-b.y,reach:a.z+b.z,p0:Math.atan2(a.z,-a.y),p1:Math.atan2(b.z,-b.y)};
  });
  const length=(limbs[0].upper+limbs[0].lower+limbs[1].upper+limbs[1].lower)*.5;
  const slides=kind==='dom'||kind==='rick-dom';
  const claw=kind.includes('zgok'), fencing=kind==='gyan'||kind==='gouf';
  const baseline=j.Gun?.userData.restPitch||(slides ? .299 : 0);
  const la=j.LArm.rotation.clone(),ra=j.RArm.rotation.clone();
  let t=0,phase=.05,pace=0,groundSpeed=0,air=0,boost=0,aim=.5,turn=0,hit=0,land=0,strafe=0,vertical=0,yaw=0,pitch=0,fire=0,blade=0;
  function update(dt,s={}) {
    dt=clip(Number(dt)||0,0,.1);t+=dt;
    const relax=(old,target,rate)=>mix(old,target,1-Math.exp(-rate*dt));
    const speed=Math.abs(Number(s.speed)||0);
    groundSpeed=relax(groundSpeed,speed,4.8);
    const target=clip(groundSpeed/6);
    pace=relax(pace,target,target>pace?5.8:7);
    air=relax(air,clip(Number(s.airborne)||0),5.8);
    boost=relax(boost,clip(Number(s.boost)||0),8);
    const a=s.aim && typeof s.aim==='object'?1:s.aim===undefined ? .52 : Number(s.aim);
    aim=relax(aim,clip(a||0),aim<a?10:6);
    turn=relax(turn,clip(s.turn||0,-1,1),5.5);
    strafe=relax(strafe,clip(s.strafe||0,-1,1),5.3);
    vertical=relax(vertical,clip(s.vertical||0,-1,1),5.3);
    const h=clip(Number(s.hit)||0),l=clip(Number(s.land)||0),f=clip(Number(s.shot||s.fire||s.firing)||0);
    hit=relax(hit,h,h>hit?23:8);land=relax(land,l,l>land?14:5);fire=relax(fire,f,f>fire?32:11);
    const m=clip(Number(s.melee)||0);blade=relax(blade,m,m>blade?18:8);
    yaw=relax(yaw,s.aim && typeof s.aim==='object'?clip(s.aim.yaw||0,-.92,.92):0,7);
    pitch=relax(pitch,s.aim && typeof s.aim==='object'?clip(s.aim.pitch||0,-.75,.75):0,7);
    const gait=pace*(1-air)*(slides ? .17 : 1);
    const stepping=clip(pace+Math.abs(turn)*.22)*(1-air);
    const freq=.52+.48*pace;
    phase=(phase+dt*freq*clip(stepping*6))%1;
    const wave=Math.cos(phase*tau), cross=Math.sin(phase*tau);
    const drop=-length*(.002+.058*gait+.013*Math.cos(phase*tau*2)*gait+.052*land);
    j.Hip.position.set(rest.x+length*.021*gait*cross,rest.y+drop+(slides?stepping*(.075+.025*Math.sin(t*3)) : 0),rest.z);
    j.Hip.rotation.z=-.045*strafe*air;
    j.Chest.rotation.set(.052*gait+.095*boost+.065*land-.14*hit-.042*fire,
      -.070*wave*gait+.105*turn-.13*blade,-strafe*(.03*pace+.12*air)+hit*.055, 'YXZ');
    j.Head.rotation.set(-.04*gait-.10*boost-.19*pitch, yaw*.45+.19*turn+Math.sin(t*.74)*(.07-.04*aim), .016*turn, 'YXZ');
    if(j.MonoEyeScanner)j.MonoEyeScanner.rotation.y=(kind==='zaku'||kind==='char-zaku'?-.19:0)+.41*yaw+.15*turn+Math.sin(t*(.68+.52*aim))*(.12+.14*(1-aim));
    for(const k of limbs){
      const u=(phase+k.offset)%1,support=.61;
      const swing=u>=support,part=swing?(u-support)/(1-support):u/support;
      const travel=swing?-Math.cos(pi*part):1-2*part;
      const lift=swing?Math.sin(pi*part)**1.55:0;
      // The stance boot moves backward at the ground speed while the pelvis advances.
      const step=Math.min(length*.31,groundSpeed*support/(2*freq))*clip(pace*3)*(slides ? .12 : 1);
      const fore=k.reach+travel*step*(1-air)*(1-.6*Math.abs(strafe))+turn*k.sign*travel*.20*stepping;
      const depth=k.depth+drop-length*.116*lift*gait;
      const dist=clip(Math.hypot(fore,depth),Math.abs(k.upper-k.lower)+.0001,k.upper+k.lower-.0001);
      const forward=Math.atan2(fore,depth)+Math.acos(clip((k.upper*k.upper+dist*dist-k.lower*k.lower)/(2*k.upper*dist),-1,1));
      const fold=Math.acos(clip((dist*dist-k.upper*k.upper-k.lower*k.lower)/(2*k.upper*k.lower),-1,1));
      const hipX=k.p0-forward, kneeX=fold-(k.p0-k.p1);
      k.thigh.rotation.x=mix(hipX,-.17-k.sign*.09+.19*boost-.12*vertical,air);
      k.shin.rotation.x=mix(kneeX,.43+k.sign*.10+.18*boost,air);
      const sidePitch=strafe*travel*.16*stepping;
      k.thigh.rotation.z=mix(sidePitch,strafe*.105,air);
      k.foot.rotation.z=-k.thigh.rotation.z*(1-air);
      k.foot.rotation.x=mix(-hipX-kneeX+(swing?Math.sin(part*tau)*.12*gait:0),.08+.10*boost,air);
    }
    j.LArm.rotation.set(la.x+wave*.27*gait-.10*air-.28*blade,la.y+.10*blade,la.z+air*.07,'YXZ');
    j.LForearm.rotation.x=-.06-.18*Math.max(0,-wave)*gait-.20*air-.34*blade;
    j.RArm.rotation.set(ra.x+.12*(1-aim)-.10*aim-.12*wave*gait-.62*blade+(fire+hit)*.055,
      ra.y+.27*blade,ra.z-.31*blade-air*.045,'YXZ');
    j.RForearm.rotation.x=.10*(1-aim)-.07*aim-.48*blade;
    if(kind==='gouf'){
      j.LArm.rotation.x-=aim*(.83+.36*pitch);
      j.LForearm.rotation.x-=aim*(.63+.38*pitch);
    }
    if(claw){
      j.RArm.rotation.x-=aim*.70;j.RForearm.rotation.x-=aim*.47;
      j.LArm.rotation.x-=aim*.20;
    }
    if(fencing)j.RHand.rotation.z=-.62*blade;
    if(j.Gun && !claw && kind!=='gouf' && kind!=='gyan')j.Gun.rotation.x=baseline*aim-(j.RArm.rotation.x-ra.x+j.RForearm.rotation.x+j.Chest.rotation.x)*aim-.63*pitch;
    for(let i=0;i<jets.length;i++){
      const p=clip(boost+.27*air+(slides?pace*.48:0));jets[i].visible=p>.05;
      jets[i].scale.set(.55+.5*p,(.30+p*1.25)*(1+.08*Math.sin(t*48+i*2)),.55+.5*p);
    }
  }
  update(0);
  return update;
}
