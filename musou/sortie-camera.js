import {MathUtils,Spherical,Vector3} from 'three';
import {CameraRig as FollowCamera} from 'dwg-original/src/camera.js?native';
export * from 'dwg-original/src/camera.js?native';

const {lerp,clamp,smoothstep,smootherstep}=MathUtils;
const references=new WeakMap();

function bounds(geometry) {
  if (!geometry) return null;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  return geometry.boundingBox;
}

// Sample the actual castings because some suits cast a boot and shin in one
// piece, and the fixed visor of a Z'Gok rides with its torso.
function landmarks(actor) {
  const rig=actor.rig;
  if (references.has(rig)) return references.get(rig);
  const n=rig.nodes, parts=rig.def._geoms;
  const pod=actor.suit.id==='ball', tank=actor.suit.id==='guntank';
  const head=n.scanner||n.head||n.torso;
  const headBox=bounds((parts.scanner||parts.head)?.glow)||bounds(parts.head?.solid);
  const visor=new Vector3();
  if (headBox) {
    headBox.getCenter(visor);
    visor.z=lerp(headBox.min.z,headBox.max.z,.86);
  }
  // The pod's head joint carries its top cannon. Its actual cabin window sits
  // at the front of the spherical torso.
  const bodyBox=bounds(parts.torso?.solid);
  if(pod && bodyBox) {
    bodyBox.getCenter(visor);
    visor.z=bodyBox.max.z;
  }
  const boot=actor.sortieGround?.heel?.parent;
  const contact=boot||(pod?n.palmL||n.handL:n.hips)||n.torso;
  const footBox=bounds(parts[contact.name]?.solid);
  const sole=new Vector3();
  if (footBox) {
    footBox.getCenter(sole);
    sole.y=lerp(footBox.min.y,footBox.max.y,contact===n.shinR?.15:.27);
    sole.z=lerp(footBox.min.z,footBox.max.z,.72);
    if (tank) sole.x=lerp(footBox.min.x,footBox.max.x,.8);
  }
  if (boot) {
    // An asymmetrical greave's bounding box can aim past the shoe. Frame
    // the instep above the same sole samples that support the rising actor.
    const {heel,sole:indices}=actor.sortieGround, a=heel.geometry.attributes.position;
    let x=0,z=0;
    for (const i of indices) { x+=a.getX(i); z+=a.getZ(i); }
    sole.x=x/indices.length;
    sole.z=z/indices.length;
  }
  const result={face:pod?n.torso:head,visor,hand:n.hand||n.fArmR||n.torso,
    foot:contact,sole,contactSide:boot?-1:1,upper:n.head||n.torso,torso:n.torso};
  references.set(rig,result);
  return result;
}

export class CameraRig extends FollowCamera {
  constructor(camera,world) {
    super(camera,world);
    this.launches=new WeakMap();
    this.filming=null;
    this.subject=new Vector3();
    this.eye=new Vector3();
    this.ray=new Vector3();
    this.temp=new Vector3();
    this.chaseLook=new Vector3();
    this.startOrbit=new Spherical();
    this.endOrbit=new Spherical();
  }

  film(subject) {
    if (this.filming===subject) return;
    this.filming=subject;
    globalThis.document?.documentElement.classList.toggle('sortie-film',!!subject);
  }

  sortie(actor,progress) {
    // Both native camera loops pass the owning local actor's exact position
    // object. A wingman or a reconnecting guest keeps an independent timeline.
    if (progress>=1) {
      this.launches.delete(actor.pos);
      if (this.filming===actor.pos) this.film(null);
      return;
    }
    let take=this.launches.get(actor.pos);
    if (!take) {
      take={actor,marks:landmarks(actor)};
      this.launches.set(actor.pos,take);
    }
    take.progress=clamp(progress,0,1);
  }

  update(dt,rdt,heroPos,heading,input,moving,crowdN=0) {
    const take=this.launches.get(heroPos);
    this.film(take ? heroPos : null);
    super.update(dt,rdt,heroPos,heading,take && take.progress<.96 ? null:input,moving,crowdN);
    if (!take) return;

    const p=take.progress, a=take.actor, marks=take.marks, cam=this.cam;
    const focus=this.subject, eye=this.eye, offset=this.temp;
    // Original 18 m RX-78 shot positions measured in this game's rig units.
    // The low-profile pod and tracked unit use the same carrier and lens scale.
    const unit=.188, sin=Math.sin(heading), cos=Math.cos(heading);
    const floor=a.pos.y+(a.sortieDeckHeight??0);
    const worldOffset=(out,x,y,z)=>out.set((cos*x+sin*z)*unit,y*unit,(-sin*x+cos*z)*unit);
    a.rig.root.updateWorldMatrix(true,true);
    let fov;
    if(p<.115) {
      // Hold the old launcher's berth view long enough to read the whole
      // machine and its own transport bed before cutting in to the visor.
      take.shot='berth';fov=45;
      focus.copy(heroPos).add(worldOffset(offset,0,5.7,-9));
      // From the open apron: carrier in the foreground, the 07 shutter behind it.
      eye.copy(focus).add(worldOffset(offset,Math.sin(.58)*36,10.4,Math.cos(.58)*36));
    } else if(p<.228) {
      take.shot='optics';fov=37;
      const u=smoothstep(p,.115,.228);
      focus.copy(marks.visor);
      marks.face.localToWorld(focus);
      // Stay off the polar singularity as the optics rotate from skyward to
      // horizontal. This also keeps the jaw and both lenses in the same frame.
      eye.copy(marks.visor).add(offset.set(lerp(.31,.11,u),lerp(-.88,-.71,u),
        lerp(4.70,4.18,u)).multiplyScalar(unit));
      marks.face.localToWorld(eye);
    } else if(p<.386) {
      take.shot='grip';fov=41;
      const u=smoothstep(p,.228,.386);
      marks.hand.localToWorld(focus.set(0,-.16*unit,.54*unit));
      eye.copy(focus).add(worldOffset(offset,lerp(-5.7,-4.9,u),lerp(3.8,3.35,u),3.6));
    } else if(p<.555) {
      take.shot='contact';fov=43;
      const u=smoothstep(p,.386,.555);
      marks.foot.localToWorld(focus.copy(marks.sole));
      focus.y+=.50*unit;
      eye.copy(focus).add(worldOffset(offset,marks.contactSide*lerp(8.8,7.3,u),0,lerp(4.7,6.15,u)));
      eye.y=floor+lerp(2.25,2.55,u)*unit;
    } else {
      take.shot='rise';fov=45;
      const u=smoothstep(p,.555,1);
      marks.torso.getWorldPosition(focus);
      focus.lerp(marks.upper.getWorldPosition(offset),.22);
      focus.lerp(this.ray.copy(heroPos).add(worldOffset(offset,0,10.3,.2)),u);
      const azimuth=lerp(.27,.36,u),radius=lerp(24.6,33.34,u);
      eye.copy(heroPos).add(worldOffset(offset,Math.sin(azimuth)*radius,lerp(4.3,11.4,u),Math.cos(azimuth)*radius));
    }

    const portrait=cam.aspect<.9;
    if (portrait) {
      eye.sub(focus).multiplyScalar(Math.max(1.2,.83/cam.aspect)).add(focus);
      fov+=7;
    }
    eye.y=Math.max(floor+.10,eye.y);
    // Spherical return from the original game's final 23 percent. The normal
    // camera continues evolving behind the shot. Match its real optical axis
    // as well as its position, including native wall avoidance and zoom.
    if(p>.77) {
      const w=smootherstep(p,.77,1);
      const from=this.startOrbit.setFromVector3(this.ray.subVectors(eye,focus));
      const to=this.endOrbit.setFromVector3(this.ray.subVectors(cam.position,focus));
      cam.getWorldDirection(this.chaseLook).multiplyScalar(to.radius).add(cam.position);
      const angle=to.theta-from.theta;
      let turn=Math.atan2(Math.sin(angle),Math.cos(angle));
      if (take.orbitSide===undefined) {
        // A wing berth can put a gantry in the usual return arc. Choose
        // the open side once to retain continuous motion throughout the shot.
        const other=turn-Math.sign(turn)*Math.PI*2;
        take.orbitSide=Math.sign(turn);
        if (Math.abs(turn)>Math.PI*.6) {
          const blocked=this.orbitObstructions(focus,from,to,turn);
          if (blocked && this.orbitObstructions(focus,from,to,other)<blocked) take.orbitSide=-take.orbitSide;
        }
      }
      if (take.orbitSide*turn<0) turn+=take.orbitSide*Math.PI*2;
      from.theta+=turn*w;
      from.phi=lerp(from.phi,to.phi,w);
      from.radius=lerp(from.radius,to.radius,w);
      eye.copy(this.ray.setFromSpherical(from)).add(focus);
      focus.lerp(this.chaseLook,w);
      fov=lerp(fov,cam.fov,w);
    }
    this.keepClear(focus,eye);
    cam.position.copy(eye);
    cam.lookAt(focus);
    if (Math.abs(cam.fov-fov)>.01) {
      cam.fov=fov;
      cam.updateProjectionMatrix();
    }
  }

  orbitObstructions(focus,from,to,turn) {
    let blocked=0;
    for(let i=1;i<24;i++) {
      const t=i/24, theta=from.theta+turn*t;
      const phi=lerp(from.phi,to.phi,t),radius=lerp(from.radius,to.radius,t);
      const span=Math.sin(phi)*radius;
      if(this.world.solidAt(focus.x+Math.sin(theta)*span,
        focus.y+Math.cos(phi)*radius-.1,focus.z+Math.cos(theta)*span,.55)) blocked++;
    }
    return blocked;
  }

  keepClear(focus,eye) {
    const axis=this.ray.subVectors(eye,focus),dist=axis.length();
    if (dist<.001) return;
    axis.divideScalar(dist);
    const steps=Math.ceil(dist/.20);
    for (let i=1;i<=steps;i++) {
      const d=dist*i/steps;
      if (this.world.solidAt(focus.x+axis.x*d,focus.y+axis.y*d-.10,focus.z+axis.z*d,.32)) {
        eye.copy(focus).addScaledVector(axis,Math.max(.28,d-dist/steps));
        break;
      }
    }
  }
}
