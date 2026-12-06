import * as T from 'three';
import {Commander} from 'dwg-original/src/game/commander.js?native';
import {P,RPITCH,RROLL} from 'dwg-original/src/core/rig.js';
import {sceneryLimit} from './zeon-tracers.js';
import {installArchiveSpecialFX,specialShape} from './archive-special-fx.js';

const pink=0xff73b7, gold=0xffb780;
const smooth=T.MathUtils.smoothstep;
const damp=T.MathUtils.damp;
const armRests=['fArmR','fArmL'];
const cableMaterial=new T.LineBasicMaterial({color:0xd0a09f});
const axis=new T.Vector3(0,-1,0);

export class ZeongOfficer extends Commander{
  constructor(game,config){
    super(game,config);
    installArchiveSpecialFX(game);
    this.radius=2.05;
    this.height=5.9;
    this.round=0;
    this.clock=0;
    this.cool=2.3;
    this.flight=0;
    this.showHead=false;
    this.angle=0;
    this.origin=new T.Vector3();
    this.forward=new T.Vector3();
    this.targetPoint=new T.Vector3();
    this.armSockets=armRests.map((name,i)=>{
      const arm=this.rig.nodes[name],hand=this.rig.nodes[i?'handL':'hand'];
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(21),3));
      const cable=new T.Line(geometry,cableMaterial);
      cable.name='지옹 유선 암';cable.frustumCulled=false;cable.visible=false;
      this.rig.root.add(cable);
      return {arm,hand,cable,rest:arm.position.clone(),sign:i?1:-1,tip:new T.Vector3()};
    });
  }

  setArms(){
    const spread=this.flight;
    for(const socket of this.armSockets){
      const {arm,hand,cable,rest,sign,tip}=socket;
      arm.position.copy(rest);
      arm.position.addScaledVector(tip.set(sign*(3.1+Math.cos(this.angle)*.72),.57+Math.sin(this.angle)*.32,2.55),spread);
      arm.updateWorldMatrix(true,true);
      cable.visible=this.alive&&spread>.035;
      if(!cable.visible)continue;
      const after=this.rig.root.worldToLocal(hand.getWorldPosition(new T.Vector3()));
      const begin=this.rig.root.worldToLocal(arm.parent.localToWorld(rest.clone()));
      const path=cable.geometry.attributes.position;
      for(let i=0;i<path.count;i++){
        const f=i/(path.count-1);
        tip.copy(begin).lerp(after,f);
        tip.y-=Math.sin(Math.PI*f)*spread*.54;
        tip.z+=Math.sin(Math.PI*f)*spread*.36;
        path.setXYZ(i,tip.x,tip.y,tip.z);
      }
      path.needsUpdate=true;
    }
  }

  gunOrigin(side){
    if(side===2)return this.rig.nodes.head.localToWorld(this.origin.set(0,-.34,.74));
    return this.armSockets[side].hand.localToWorld(this.origin.fromArray(this.cfg.def.enemySockets.fingers[side]));
  }

  startSalvo(target){
    const furious=this.hp<this.maxHp*.50;
    const head=furious&&this.round%2===1;
    const guns=head?[2,2]:furious?[0,1,0,1]:[0,1,0];
    this.attack={head,locked:false,guns,shots:0,time:0};
    this.round++;
    this.targetPoint.copy(target.pos).add(new T.Vector3(0,1.4,0));
    this.state='aim';
    this.game.hud.toast(head?'지옹 · 두부 메가 입자포':'지옹 · 유선 암 교차 사격','#ffc0db');
  }

  beam(side,warning){
    const g=this.game,from=this.gunOrigin(side);
    const dir=this.forward.copy(this.targetPoint).sub(from).normalize();
    const range=sceneryLimit(g.world,from,dir,46);
    const end=from.clone().addScaledVector(dir,range);
    if(warning){
      g.fx.aimLine(from,end,this.attack.head?.82:.70);
      return;
    }
    const width=side===2?1.25:.67,color=side===2?gold:pink;
    specialShape(this,'beam',from,end,color,side===2?.31:.20,width*.50);
    g.fx.muzzle(from,dir,color,2.0);
    g.audio.play('bcannon',{at:from,vol:.75});
    for(const pilot of g.players){
      if(!pilot.alive)continue;
      const offset=pilot.pos.clone().add(new T.Vector3(0,1.35,0)).sub(from), along=offset.dot(dir);
      const body=width+(pilot.radius||1)*.47;
      if(along>=0&&along<=range&&offset.addScaledVector(dir,-along).lengthSq()<=body*body){
        pilot.takeHit(this.cfg.dmg*(side===2?1.45:1),from.x,from.z,true,'beam');
      }
    }
  }

  update(dt){
    if(!this.alive){super.update(dt);return;}
    const g=this.game;
    const target=g.players.filter(p=>p.alive).reduce((nearest,p)=>
      !nearest||p.pos.distanceToSquared(this.pos)<nearest.pos.distanceToSquared(this.pos)?p:nearest,null);
    if(!target)return;
    this.clock+=dt;
    this.invuln=Math.max(0,this.invuln-dt);
    this.flash=Math.max(0,this.flash-dt*5);
    this.poise=Math.max(0,this.poise-dt*this.maxHp*.04);
    const dx=target.pos.x-this.pos.x,dz=target.pos.z-this.pos.z,range=Math.hypot(dx,dz);
    if(this.state==='hurt'||this.state==='air'){
      // Light contact shakes the hull. A heavy hit interrupts a charge.
      if(this.state==='air'&&this.attack){this.attack=null;this.cool=.86;}
      this.state=this.attack?'aim':'idle';
    }
    let attack=this.attack;
    if(!attack){
      this.cool-=dt;
      if(range<38 && this.cool<=0 && g.cutsceneT<=0){
        this.startSalvo(target);
        attack=this.attack;
      }
    }
    const face=Math.atan2(dx,dz), turn=face-this.heading;
    if(!attack?.locked)this.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*6));
    if(!attack && range>.01){
      const drive=range>14?this.speed:range<7?-this.speed*.7:0;
      const orbit=Math.sin(this.clock*.91)*4.7;
      this.pos.x+=dt*(dx*drive+dz*orbit)/range;
      this.pos.z+=dt*(dz*drive-dx*orbit)/range;
      [this.pos.x,this.pos.z]=g.world.resolve(this.pos.x,this.pos.z,this.radius,this._r);
    }
    this.pos.y=damp(this.pos.y,.49+Math.sin(this.clock*3)*.16,8,dt);
    this.x=this.pos.x;this.y=this.pos.y;this.z=this.pos.z;
    this.angle=this.clock*3.9;
    if(attack)attack.time+=dt;
    this.flight=damp(this.flight,attack&&!attack.head?smooth(attack.time,.06,.46):0,8.6,dt);
    this.showHead=!!attack?.head;
    this.updatePose(dt);
    if(!attack)return;

    const warning=attack.head?.36:.51, fire=attack.head?1.18:1.21;
    if(!attack.locked){
      this.targetPoint.copy(target.pos);this.targetPoint.y+=1.45;
      if(attack.time>=warning){
        attack.locked=true;
        for(const side of new Set(attack.guns))this.beam(side,true);
      }
    }
    if(attack.time>=fire+attack.shots*.27 && attack.shots<attack.guns.length){
      this.beam(attack.guns[attack.shots++],false);
    }
    if(attack.shots===attack.guns.length&&attack.time>=fire+(attack.shots-1)*.27+.43){
      this.attack=null;this.state='idle';
      this.cool=this.hp<this.maxHp*.50?1.42:1.95;
    }
  }

  updatePose(dt){
    this.pose[RROLL]=Math.sin(this.clock*2.5)*.078;
    this.pose[RPITCH]=this.showHead?.24:.03;
    this.pose[P.uArmL*3]=this.pose[P.uArmR*3]=-this.flight*.61;
    this.pose[P.fArmL*3]=this.pose[P.fArmR*3]=-this.flight*.80;
    this.pose[P.uArmR*3+2]=-.21-this.flight*.19;
    this.pose[P.uArmL*3+2]=.21+this.flight*.19;
    this.pose[P.head*3]=this.showHead?-.19:0;
    const rig=this.rig;
    rig.root.position.copy(this.pos);
    rig.root.rotation.y=this.heading;
    rig.applyPose(this.pose);
    rig.nodes.scanner.rotation.y=Math.sin(this.clock*2.2)*.21;
    this.setArms();
    if(this.flight<.1 && Math.random()<dt*16){
      const flame=this.pos.clone().add(new T.Vector3(0,.27,-.35));
      this.game.fx.thruster(flame,axis,0xa1d7ff,1.4);
    }
  }

  netState(){
    return {...super.netState(),flight:this.flight,angle:this.angle,scan:this.rig.nodes.scanner.rotation.y};
  }
  applyNet(state,dt){
    super.applyNet(state,dt);
    this.flight=state.flight||0;
    this.angle=state.angle||0;
    this.rig.nodes.scanner.rotation.y=state.scan||0;
    this.setArms();
  }
  dispose(){
    for(const {cable} of this.armSockets)cable.geometry.dispose();
    super.dispose();
  }
}
