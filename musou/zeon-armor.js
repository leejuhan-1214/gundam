import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {MeshoptSimplifier} from '../vendor/meshopt_simplifier.mjs';
import {preloadZaku,createUnits} from '../units.js';
import {HEAT_HAWK_EDGE_PAINT} from '../classic-zeon-gear.js';

// Original MS-06 armor is authored at 17.5 metres with a permanently bent rifle arm.
// The reference rig has separate weapon visibility channels and starts with straight arms.
const joints={Hip:'hips',Chest:'torso',Head:'head',MonoEyeScanner:'head',CommanderFin:'head',
  LArm:'uArmL',LForearm:'fArmL',LHand:'fArmL',RArm:'uArmR',RForearm:'fArmR',RHand:'hand',
  LThigh:'thighL',LShin:'shinL',LFoot:'footL',RThigh:'thighR',RShin:'shinR',RFoot:'footR'};
function makePaint(T,suits){
  const entries=new Map(),tile=1024,pad=2,size=tile*2;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,size,size);
  for(const unit of suits)unit.traverse(mesh=>{
    const m=mesh.material,src=m?.map;
    if(!src?.image||!['ArmorRed','ArmorGreen','Rifle'].includes(m.name)||entries.has(src))return;
    const n=entries.size,x=(n%2)*tile,y=Math.floor(n/2)*tile,k=tile-2*pad;
    ctx.drawImage(src.image,x+pad,y+pad,k,k);
    // Extend the outer texels into the guard band so mipmapped panel edges stay the same color.
    ctx.drawImage(canvas,x+pad,y+pad,1,k,x,y+pad,pad,k);
    ctx.drawImage(canvas,x+tile-pad-1,y+pad,1,k,x+tile-pad,y+pad,pad,k);
    ctx.drawImage(canvas,x,y+pad,tile,1,x,y,tile,pad);
    ctx.drawImage(canvas,x,y+tile-pad-1,tile,1,x,y+tile-pad,tile,pad);
    entries.set(src,{x:(x+pad)/size,y:(y+pad)/size,s:k/size});
  });
  const texture=new T.CanvasTexture(canvas);texture.name='MS-06 field, commander and rifle paint';texture.flipY=false;
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return {texture,entries};
}
function pile(){return {position:[],attr:[],idx:[]};}
function makeGeometry(T,b,ratio,coat){
  if(!b.idx.length)return null;
  const srcPos=new Float32Array(b.position),attrs=new Float32Array(b.attr);let idx=new Uint32Array(b.idx);
  const goal=Math.min(idx.length,Math.max(30,Math.floor(idx.length*ratio/3)*3));
  if(idx.length>goal&&MeshoptSimplifier.supported){
    [idx]=MeshoptSimplifier.simplifyWithAttributes(idx,srcPos,3,attrs,8,[.10,.10,.10,.13,.14,.13,.70,.70],null,goal,.038,['Permissive','Prune']);
  }
  const pos=[],norm=[],col=[],uv=[],remap=new Map(),compact=[];
  for(const id of idx){
    if(!remap.has(id)){
      remap.set(id,pos.length/3);for(let j=0;j<3;j++){pos.push(srcPos[id*3+j]);norm.push(attrs[id*8+j]);col.push(attrs[id*8+j+3]);}
      uv.push(attrs[id*8+6],attrs[id*8+7]);
    }
    compact.push(remap.get(id));
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  if(coat){g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.userData.armorMap=coat.texture;}
  g.setIndex(compact);g.computeBoundingSphere();g.computeBoundingBox();return g;
}
function adapt(T,def,body,tools,variant,coat){
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),I=()=>new T.Matrix4(),pos=name=>body.getObjectByName(name).getWorldPosition(v()),
    target=name=>v().fromArray(def.parts[name].pivot).multiplyScalar(def.scale),scale=(x,y,z)=>I().makeScale(x,y,z),translate=p=>I().makeTranslation(p.x,p.y,p.z),
    remove=p=>I().makeTranslation(-p.x,-p.y,-p.z),base=.19/(body.getObjectByName('LArm').getWorldPosition(v()).x/3.24),frames={};
  const stretch=(from,to,child,thickness)=>{
    const start=pos(from),along=pos(to).sub(start),span=typeof child==='string'?target(child):child;
    const ry=span.length()/along.length(),turn=new T.Quaternion().setFromUnitVectors(along.normalize(),span.clone().normalize());
    return scale(thickness,ry,thickness).multiply(I().makeRotationFromQuaternion(turn)).multiply(remove(start));
  };
  const chestToHead=pos('Head').y-pos('Chest').y;
  frames.Hip=scale(.96*base,(target('torso').y)/(pos('Chest').y-pos('Hip').y),.95*base).multiply(remove(pos('Hip')));
  frames.Chest=scale(base*1.06,target('head').y/chestToHead,base*.99).multiply(remove(pos('Chest')));
  frames.Head=scale(base*1.18,base*1.13,base*1.13).multiply(remove(pos('Head')));frames.CommanderFin=frames.MonoEyeScanner=frames.Head;
  for(const side of ['L','R']){
    const upper=side+'Arm',lower=side+'Forearm',hand=side+'Hand',thigh=side+'Thigh',shin=side+'Shin',foot=side+'Foot';
    frames[upper]=stretch(upper,lower,'fArm'+side,base*.89);
    const handDst=target('hand');frames[lower]=stretch(lower,hand,handDst,base*.88);
    const oldFist=pos(hand),armBasis=frames[lower].clone().setPosition(0,0,0);
    // Grip origin is inside the palm, while the source wrist is behind its knuckles.
    const offset=side==='R'?v(-.04,.01,-.10):handDst;
    frames[hand]=translate(offset).multiply(armBasis).multiply(remove(oldFist));
    frames[thigh]=stretch(thigh,shin,'shin'+side,base*.94);
    const knee=pos(shin),ankle=pos(foot),kneeHeight=def.hipHeight*def.scale+target('thigh'+side).y+target('shin'+side).y;
    const sy=kneeHeight/knee.y;
    // Keep boot soles parallel to the ground and remove the source's static spread between knee and ankle.
    const shear=I().set(1,-(ankle.x-knee.x)/(ankle.y-knee.y),0,0,0,1,0,0,0,-(ankle.z-knee.z)/(ankle.y-knee.y),1,0,0,0,0,1);
    frames[shin]=scale(base*.95,sy,base*.96).multiply(shear).multiply(remove(knee));
    def.parts['foot'+side]={parent:'shin'+side,pivot:[0,(ankle.y-knee.y)*sy/def.scale,0],model:null};
    frames[foot]=scale(base*.95,sy,base*.96).multiply(remove(ankle));
  }
  const bins=Object.fromEntries(Object.keys(def.parts).map(n=>[n,{solid:pile(),glow:pile()}]));
  const p=v(),n=v(),view=new T.Matrix3(),heatEdge=new T.Color(HEAT_HAWK_EDGE_PAINT);
  function collect(mesh,node,xf){
    if(!bins[node]||!mesh.geometry)return;
    const g=mesh.geometry,position=g.attributes.position,normal=g.attributes.normal,uv=g.attributes.uv,paint=g.attributes.color;
    const material=mesh.material,glowing=material.name==='OpticalLens'||material.name==='OpticalReticle';
    const mat=material.color||{r:1,g:1,b:1},tile=coat.entries.get(material.map),world=xf.clone().multiply(mesh.matrixWorld);view.getNormalMatrix(world);
    const total=g.index?.count??position.count;
    const ids=[new Map(),new Map()];
    for(let t=0;t<total;t+=3){
      const first=g.index?g.index.getX(t):t;
      const heatedEdge=node==='hawk'&&paint&&Math.abs(paint.getX(first)-heatEdge.r)<1e-4
        &&Math.abs(paint.getY(first)-heatEdge.g)<1e-4&&Math.abs(paint.getZ(first)-heatEdge.b)<1e-4;
      const hot=glowing||heatedEdge;
      const bucket=bins[node][hot?'glow':'solid'],cache=ids[hot?1:0];
      for(let k=0;k<3;k++){
        const i=g.index?g.index.getX(t+k):t+k;
        if(!cache.has(i)){
          p.fromBufferAttribute(position,i).applyMatrix4(world);n.fromBufferAttribute(normal,i).applyMatrix3(view).normalize();
          let r=mat.r,b=mat.b,gc=mat.g;
          let tx=.79,ty=.79;
          if(tile&&uv){const u=uv.getX(i),v=uv.getY(i);tx=tile.x+tile.s*(u>=0&&u<=1?u:u-Math.floor(u));ty=tile.y+tile.s*(v>=0&&v<=1?v:v-Math.floor(v));}
          if(paint&&material.vertexColors){r*=paint.getX(i);gc*=paint.getY(i);b*=paint.getZ(i);}
          if(glowing){const reticle=material.name==='OpticalReticle';r=reticle?3:2.6;gc=reticle?.46:.018;b=reticle?1.4:.36;}
          else if(hot){r=1.85;gc=.40;b=.041;}
          else if(variant==='captain'&&material.name==='ArmorGreen'){r*=1.28;gc*=1.08;b*=.89;}
          cache.set(i,bucket.position.length/3);bucket.position.push(p.x,p.y,p.z);bucket.attr.push(n.x,n.y,n.z,r,gc,b,tx,ty);
        }
        bucket.idx.push(cache.get(i));
      }
    }
  }
  body.traverseVisible(mesh=>{
    if(!mesh.isMesh)return;
    let joint=null;for(let a=mesh;a&&a!==body;a=a.parent){
      if(a.name==='Gun'||a.name==='Field heat hawk'||a.name==='BackpackExhaust')return;
      if(!joint&&joints[a.name])joint=a.name;
    }
    if(joint)collect(mesh,joints[joint],frames[joint]);
  });
  // The original game swings along +Z and switches either the axe or the gun at the right-hand socket.
  const gun=tools.getObjectByName('Gun'),muzzle=tools.getObjectByName('Muzzle'),grip=gun.getWorldPosition(v()),barrel=muzzle.getWorldPosition(v()).sub(grip);
  const gunRot=I().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(barrel.clone().normalize(),v(0,0,1)));
  const gunXf=translate(v(0,.055,0)).multiply(scale(.16,.16,1.19/barrel.length())).multiply(gunRot).multiply(remove(grip));
  gun.traverseVisible(mesh=>{if(mesh.isMesh)collect(mesh,'gun',gunXf);});
  const hawk=tools.getObjectByName('Field heat hawk');
  // Align the shaft to +Z through the cast right fist, with the cutting edge below the knuckles.
  const axeXf=I().set(0,0,-.19,.056,-.27,0,0,-.14,0,.27,0,-.023,0,0,0,1).multiply(hawk.matrixWorld.clone().invert());
  collect(hawk,'hawk',axeXf);
  const out={};for(const [key,b] of Object.entries(bins)){
    const regular=variant==='zaku',ratio=regular?(key==='head'?.23:.115):.33;
    const solidRatio=key==='hawk'?1:key==='hand'?.55:ratio;
    // Crowd armor is decimated, but the sparse blade profile is the weapon's silhouette.
    out[key]={solid:makeGeometry(T,b.solid,solidRatio,coat),glow:makeGeometry(T,b.glow,key==='hawk'?1:regular?.34:.69)};
  }
  out.hawk.contact=hawk.getObjectByName('AxeContact').getWorldPosition(v()).applyMatrix4(axeXf).toArray();
  return out;
}

export async function loadZeonArmor(T){
  const ok=await preloadZaku(T,new GLTFLoader(),['zaku']);if(!ok)throw new Error('MS-06 armor could not be loaded');
  await MeshoptSimplifier.ready;
  const units=createUnits(T),green=units.createEnemy('zaku').group,red=units.createEnemy('char-zaku').group;
  green.updateMatrixWorld(true);red.updateMatrixWorld(true);
  const coat=makePaint(T,[green,red]),cache=new Map();
  return function zeonArmor(def,id='zaku'){
    if(!def?.parts?.hawk||!def.parts.gun)return null;
    const key=String(id).toLowerCase(),variant=key.includes('char')||key==='zaku2s'?'char':key.includes('capt')?'captain':
      /commander|officer|denim|gene|zaku2c/.test(key)?'officer':'zaku';
    if(!cache.has(variant)){
      green.getObjectByName('CommanderFin').visible=variant==='officer'||variant==='captain';
      const geometry=adapt(T,def,variant==='char'?red:green,green,variant,coat);
      cache.set(variant,{geometry,ankles:['L','R'].map(side=>def.parts['foot'+side].pivot[1]*def.scale)});
    }
    const {geometry,ankles}=cache.get(variant);
    def.heatHawkEdge=geometry.hawk.contact;
    for(const [i,side] of ['L','R'].entries()) {
      def.parts['foot'+side]={parent:'shin'+side,pivot:[0,ankles[i]/def.scale,0],model:null};
    }
    return geometry;
  };
}
