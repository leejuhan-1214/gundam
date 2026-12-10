// Melee, falls, death, navigation, allied capture and scoring use the published commander system.
// Extra models use its ordinary net snapshots, including their limb poses and switched weapon nodes.
import * as T from 'three';
import {Commander as Officer,Commanders as Officers} from 'dwg-original/src/game/commander.js?native';
import {poseFrom,lerpPose,P,RY} from 'dwg-original/src/core/rig.js';
import {ZeongOfficer} from './zeong-officer.js';
import {poseBoots} from './footing.js';
import {updateCharClaws} from './char-claws.js';
import {localizedOfficer} from './mission.js';
export * from 'dwg-original/src/game/commander.js?native';

const aquaCommandBeam=0xffa9ac;
const heavySocket={part:'gun',point:[0,.31,1.2],axis:[0,0,1]};
const tactics={
  gelgoog:{shots:3,interval:.23,windup:.65,near:7,far:34,damage:3.65,flash:0xff9ed4,
    shoulder:'uArmR',attacks:[['N1','N2'],['N3','N4']]},
  'char-gelgoog':{shots:4,interval:.21,windup:.62,near:7,far:38,damage:4.3,flash:0xff90ba,
    shoulder:'uArmR',attacks:[['N3','N2'],['N1','N2','N4'],['N5','N3']]},

  gouf:{shots:5,interval:.095,windup:.67,near:11,far:27,damage:1.28,flash:0xffb859,
    shoulder:'uArmL',socket:{part:'fArmL',point:[.282495,-.891596,.031474],axis:[.132554,-.990516,-.036153]},attacks:[['N1','N2'],['N3','N4']]},
  zgok:{shots:2,interval:.28,windup:.69,near:8,far:21,damage:2.40,flash:0x8de4ff,
    shoulder:'uArmR',socket:{part:'hand',point:[-.023686,-.207372,.006452],axis:[0,-1,0]},attacks:[['N1','N2'],['N3']]},
  'char-zgok':{shots:3,interval:.21,windup:.58,near:8,far:32,damage:2.9,flash:0xff8c95,
    shoulder:'uArmR',attacks:[['N3','N2'],['N1','N2','N4'],['N5','N6']]},
  dom:{shots:1,interval:0,windup:.92,near:8,far:35,damage:5.1,flash:0xff984c,
    shoulder:'uArmR',socket:heavySocket,attacks:[['N3'],['N2','N3']]},
  rickdom:{shots:2,interval:.44,windup:.82,near:8,far:42,damage:3.9,flash:0xffb44e,
    shoulder:'uArmR',socket:heavySocket,attacks:[['N1','N3'],['N3','N4']]}
};

const steady=poseFrom({
  y:-.11,torso:[.04,-.12,0],head:[-.04,.10,0],
  uArmR:[-1.43,-.03,-.12],fArmR:[-.08,0,0],hand:[1.50,.04,0],
  uArmL:[-.62,.14,.22],fArmL:[-.71,0,0],
  thighR:[-.19,0,-.12],shinR:[.27,0,0],thighL:[-.15,0,.14],shinL:[.23,0,0]
});
const finger=poseFrom({torso:[.10,.25,0],head:[-.05,-.22,0],uArmL:[-1.39,0,.08],fArmL:[-.09,0,0],
  uArmR:[-.34,0,-.41],fArmR:[-.68,0,0],hand:[0,0,0]},steady);
const claw=poseFrom({torso:[.15,-.25,0],uArmR:[-1.48,0,-.13],hand:[0,0,0],
  uArmL:[-.72,0,.37],fArmL:[-.75,0,0]},steady);

class CampaignOfficer extends Officer {
  nextComboStep(){
    super.nextComboStep();
    if(this.state==='idle'){this.cd=0;this.nextShot=this.game.time;}
  }
  update(dt){
    const previous=this.state;
    super.update(dt);
    if(this.state==='idle' && (previous==='combo'||previous==='aim')){
      this.cd=0;
      this.nextShot=this.game.time;
    }
  }
}

class AssaultOfficer extends CampaignOfficer{
  constructor(game,cfg){
    super(game,cfg);
    this.chassis=cfg.chassis || cfg.name;
    this.tactics={...tactics[this.chassis], ...cfg.tactics};
    this.isRifleBeam=this.chassis==='gelgoog'||this.chassis==='char-gelgoog';
    this.isPalmGun=this.chassis==='zgok' || this.chassis==='char-zgok';
    if (this.chassis==='char-zgok') {
      const right = cfg.def.enemySockets.muzzle;
      this.leftMuzzle = {part:'palmL', point:[-right.point[0],...right.point.slice(1)], axis:[-right.axis[0],...right.axis.slice(1)]};
      this.shudder=0;
      this.dodgeSign=1;
      this.nextDodge=0;
    }
    this.salvo=0;
    this.muzzle=new T.Vector3();
    this.bearing=new T.Vector3();
    this.aimPoint=new T.Vector3();
    this.fireAxis=new T.Vector3();
    this.targetQuaternion=new T.Quaternion();
    this.jointQuaternion=new T.Quaternion();
    this.parentQuaternion=new T.Quaternion();
    this.weaponShots=[];
    const collisionEdge=cfg.def.enemySockets?.melee;
    if(collisionEdge){
      // The engine supplies the native saber grip to the trail. Follow the real rod/claw
      // endpoint instead, once per simulated frame, including replicated guests.
      const push=this.trail.push.bind(this.trail);
      this.trail.push=(base,tip,active)=>{
        const left=this.clawSide==='L';
        const n=this.rig.nodes[left?'clawL1':collisionEdge.part];
        if(n&&active){
          this.animateGear(this.bladeReach||0);
          tip.fromArray(collisionEdge.point);
          base.fromArray(collisionEdge.axis);
          if(left){tip.x=-tip.x;base.x=-base.x;}
          n.localToWorld(tip);
          base.transformDirection(n.matrixWorld).multiplyScalar(-.25).add(tip);
        }
        push(base,tip,active);
      };
    }
  }

  setState(state){
    if (state==='guard' && this.chassis==='char-zgok' && this.game.time>=this.nextDodge) {
      this.evade();
      return;
    }
    super.setState(state);
    if(state==='aim'){this.fired=0;this.aimLocked=false;}
  }

  evade(){
    super.evade();
    if (this.chassis!=='char-zgok') return;
    const sideX=Math.cos(this.heading), sideZ=-Math.sin(this.heading);
    for (const sign of [this.dodgeSign,-this.dodgeSign]) {
      if (this.game.world.blocked(this.pos.x+sign*sideX*4,this.pos.z+sign*sideZ*4,this.radius)) continue;
      this.evadeDir={x:sign*sideX,z:sign*sideZ};
      this.dodgeSign=-sign;
      break;
    }
    this.nextDodge=this.game.time+2.8;
  }

  startCombo(){
    const combos=this.tactics.attacks;
    this.combo=combos[this.salvo++%combos.length];
    this.comboIdx=0;
    this.startComboStep();
  }

  walkPose(target,dt,post){
    if(this.chassis!=='dom'&&this.chassis!=='rickdom')return super.walkPose(target,dt,post);
    // The hover drive banks the hull as one unit. The feet stay under the skirts.
    target.set(steady);
    const forward=this.vel.x*Math.sin(this.heading)+this.vel.z*Math.cos(this.heading);
    const side=this.vel.x*Math.cos(this.heading)-this.vel.z*Math.sin(this.heading);
    target[RY]=.18;
    target[P.hips*3]=.012*forward;
    target[P.hips*3+2]=-.014*side;
    target[P.head*3+2]=.010*side;
    target[P.thighL*3]=target[P.thighR*3]=-.07;
    target[P.shinL*3]=target[P.shinR*3]=.13;
  }

  muzzleSocket(){
    if (this.leftMuzzle && this.fired%2===1) return this.leftMuzzle;
    return this.cfg.def.enemySockets?.muzzle||this.tactics.socket;
  }

  aimGun(socket,dir){
    const shoulderName=socket.part==='palmL'?'uArmL':this.tactics.shoulder;
    const rig=this.rig,n=rig.nodes[socket.part],shoulder=rig.nodes[shoulderName];
    rig.root.updateMatrixWorld(true);
    this.fireAxis.fromArray(socket.axis).transformDirection(n.matrixWorld);
    this.targetQuaternion.setFromUnitVectors(this.fireAxis,dir);
    shoulder.getWorldQuaternion(this.jointQuaternion);
    shoulder.parent.getWorldQuaternion(this.parentQuaternion).invert();
    shoulder.quaternion.copy(this.parentQuaternion.multiply(this.targetQuaternion).multiply(this.jointQuaternion)).normalize();
    const p=P[shoulderName]*3;
    this.pose[p]=shoulder.rotation.x;this.pose[p+1]=shoulder.rotation.y;this.pose[p+2]=shoulder.rotation.z;
    shoulder.updateWorldMatrix(false,true);
    n.localToWorld(this.muzzle.fromArray(socket.point));
  }

  fire(dt,hero){
    const g=this.game,a=this.tactics,rig=this.rig,socket=this.muzzleSocket();
    this.t+=dt;this.invuln=Math.max(0,this.invuln-dt);this.flash=Math.max(0,this.flash-5*dt);
    this.vel.x=0;this.vel.z=0;this.pos.y=Math.max(0,this.pos.y-dt*10);
    this.x=this.pos.x;this.y=this.pos.y;this.z=this.pos.z;
    if(!this.aimLocked){
      this.aimPoint.copy(hero.pos);this.aimPoint.y+=hero.npc?1.25:1.55;
      const desired=Math.atan2(this.aimPoint.x-this.pos.x,this.aimPoint.z-this.pos.z);
      const diff=Math.atan2(Math.sin(desired-this.heading),Math.cos(desired-this.heading));
      this.heading+=diff*(1-Math.exp(-dt*12));
    }
    const goal=this.chassis==='gouf'?finger:this.isPalmGun?claw:steady;
    lerpPose(this.pose,this.prev,goal,Math.min(1,this.t/.20));
    rig.root.position.copy(this.pos);rig.root.rotation.y=this.heading;rig.applyPose(this.pose);
    rig.nodes.gun.visible=true;rig.nodes.hawk.visible=false;rig.setFlash(this.flash,0xffffff);
    rig.root.updateMatrixWorld(true);
    const n=rig.nodes[socket.part];n.localToWorld(this.muzzle.fromArray(socket.point));
    this.bearing.subVectors(this.aimPoint,this.muzzle).normalize();
    this.aimGun(socket,this.bearing);
    // After the wind-up the line stays fixed, leaving room to evade before the projectile arrives.
    if(!this.aimLocked&&this.t>=.26){
      this.aimLocked=true;
      if(!hero.npc)g.fx.aimLine(this.muzzle,this.aimPoint,a.windup-.26+a.interval*(a.shots-1));
    }
    if(this.t>=a.windup+this.fired*a.interval&&this.fired<a.shots){
      this.bearing.subVectors(this.aimPoint,this.muzzle).normalize();
      const rounds=g.projectiles.bullets,count=rounds.length;
      g.projectiles.enemyBullet(this.muzzle,this.bearing,a.damage);
      if(this.chassis!=='gouf'&&rounds.length>count)this.weaponShots.push({round:rounds[count],last:this.muzzle.clone(),next:0});
      g.fx.muzzle(this.muzzle,this.bearing,a.flash,this.chassis==='gouf'?.54:this.isPalmGun?.89:1.42);
      if(this.chassis==='char-zgok'||this.isRifleBeam)g.audio.play('bcannon',{vol:.66,at:this.muzzle});
      if(this.chassis==='dom'||this.chassis==='rickdom')g.audio.play('bazooka',{vol:.68,at:this.muzzle});
      this.fired++;
    }
    this.trailOn=false;this.trail.mesh.visible=false;
    if(this.t>a.windup+(a.shots-1)*a.interval+.36){
      this.setState('idle');this.cd=0;this.nextShot=g.time;
    }
  }

  animateGear(melee){
    this.cfg.def.animateEnemyArmor?.(this.rig,{melee,aimYaw:this.pose[P.head*3+1],time:this.game.time});
  }

  roundEffects(dt){
    const g=this.game,beam=this.isPalmGun||this.isRifleBeam;
    for(let i=this.weaponShots.length-1;i>=0;i--){
      const shot=this.weaponShots[i],round=shot.round,live=g.projectiles.bullets.includes(round);
      shot.next-=dt;
      if(!live||shot.next<=0){
        if(beam)g.fx.streak(shot.last,round.p,this.chassis==='char-zgok'?aquaCommandBeam:0xa8ecff);
        else if(live)g.fx.puff(round.p,1,.43,.60,.38,.15);
        else if(round.life<round.max){g.fx.sparks(round.p,11,0xffaf64,8);g.fx.puff(round.p,3,.42,.76,1.1,.7);}
        shot.last.copy(round.p);shot.next=beam?.08:.13;
      }
      if(!live)this.weaponShots.splice(i,1);
    }
  }

  update(dt){
    const g=this.game,a=this.tactics;
    this.roundEffects(dt);
    const hero=this.npcTarget?.alive?this.npcTarget:g.players[this.targetIdx||0]||g.hero;
    if (this.chassis==='char-zgok' && this.state==='combo' && this.shudder<=0) {
      updateCharClaws(this,hero,dt);
      return;
    }
    this.clawSide='R';
    const away=this.home&&Math.hypot(hero.pos.x-this.home.x,hero.pos.z-this.home.z)>(this.cfg.leash||30);
    const range=Math.hypot(hero.pos.x-this.pos.x,hero.pos.z-this.pos.z);
    if(this.state==='idle'&&!away&&hero.alive&&hero.state!=='intro'&&this.cd<=0&&g.time>=this.nextShot&&range>=a.near&&range<a.far){
      this.setState('aim');
    }
    if(this.state==='aim'&&hero.alive)this.fire(dt,hero);
    else{
      if(this.state==='aim'){this.setState('idle');this.cd=.4;}
      super.update(dt);
    }
    const melee=this.state==='combo'?Math.max(0,Math.sin(Math.min(1,this.moveT/.48)*Math.PI)):0;
    this.animateGear(melee);
    this.bladeReach=melee;
  }

  netState(){
    const state={...super.netState(),blade:this.bladeReach||0};
    if(this.clawSide==='L') state.leftClaw=true;
    return state;
  }

  applyNet(snapshot,dt){
    this.clawSide=snapshot.leftClaw?'L':'R';
    this.bladeReach=snapshot.blade||0;
    super.applyNet(snapshot,dt);
    this.trailOn=snapshot.tr;
    this.animateGear(this.bladeReach);
  }
}

export class Commanders extends Officers{
  add(config){
    let c;
    const chassis=config.chassis||config.name;
    if(chassis==='zeong'||Object.hasOwn(tactics,chassis)) {
      c=chassis==='zeong'?new ZeongOfficer(this.game,config):new AssaultOfficer(this.game,config);
      c.netId=config.netId??++this.serial;
      this.list.push(c);
    } else {
      c=new CampaignOfficer(this.game,localizedOfficer(config));
      c.netId=config.netId??++this.serial;
      this.list.push(c);
    }
    if (c.rig.boots.length) {
      let previous = this.game.time;
      c.rig.poseGroundFeet = () => {
        const now = this.game.time;
        poseBoots(c.rig, c.state === 'idle', Math.max(0, now - previous));
        previous = now;
      };
    }
    return c;
  }
}
