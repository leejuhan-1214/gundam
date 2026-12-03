import {buildSourceZgok,attachKitFittings,hasZeonKit} from './zeon-kit-models.js';
export {loadZeonKit} from './zeon-kit-models.js';
import {buildClassicZeon} from './zeon-classic-armor.js';
import { pressedArmorPaint } from './zeon-coating.js';
// Original articulated MS-14, YMS-15 and MSM-07 exteriors, built from armor cross-sections.
const libraries=new WeakMap();
let surfaceBake;
export async function loadSurfaceBake() {
  const url=new URL(import.meta.resolve('./assets/zeon-surface.bin'));
  if(url.protocol==='file:')return;
  try {
    const response=await fetch(url);if(!response.ok)return;
    const bytes=await response.arrayBuffer(),size=new DataView(bytes).getUint32(0,true);
    const joints=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)));
    surfaceBake={joints,values:new Uint8Array(bytes,4+size)};
  }catch(error){console.warn('Mobile suit contact shading unavailable.',error);}
}
function applySurfaceBake(root,kind){
  if(!surfaceBake)return;
  const {joints,values}=surfaceBake,series=kind.replace('char-','');
  root.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.material.isMeshStandardMaterial)return;
    const name=mesh.parent.name,range=joints[kind]?.[name]||joints[series]?.[name],color=mesh.geometry.getAttribute('color');
    if(!range||range[1]!==color.count)return;
    const [offset,count]=range;
    for(let i=0;i<count;i++){
      const cell=values[offset+(i>>1)],occlusion=i%2?cell&15:cell>>4;
      const shade=1-.36*occlusion/15;
      color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade);
    }
    mesh.geometry.userData.contactShading=true;
  });
}
const profiles={
  gelgoog:{name:'MS-14A Gelgoog',armor:0x899caa,plate:0xa2b1be,torso:0x677b59,trim:0x465347},
  'char-gelgoog':{name:'MS-14S Gelgoog Commander',armor:0xd98184,plate:0xe39596,torso:0x894047,trim:0x66313c,command:true},
  gyan:{name:'YMS-15 Gyan',armor:0x7894ad,plate:0xa4c4d5,torso:0x485d80,trim:0x536980},
  zgok:{name:'MSM-07 Z’Gok',armor:0x3e566e,plate:0xa5a3c7,torso:0x50536f,trim:0x6e7899,link:0x535472,claw:0xa7c2d0},
  'char-zgok':{name:'MSM-07S Z’Gok Commander',armor:0xa24149,plate:0xdc8d92,torso:0x674752,trim:0x975b62,link:0x434555,claw:0xc5c1d4},
};
export function geometryTools(T) {
  const ball=new T.SphereGeometry(1,22,14), box=new T.BoxGeometry(1,1,1), pole=new T.CylinderGeometry(1,1,1,24);
  const cone=new T.ConeGeometry(1,1,24);
  const coat=pressedArmorPaint(T);
  const glass=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const emitter=new T.MeshBasicMaterial({color:0x9ad9ff,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,side:T.DoubleSide});
  const plume=new T.ConeGeometry(.33,1.58,16,1,true);
  const paints=new Map(),v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3(),obj=new T.Object3D(),Y=new T.Vector3(0,1,0);
  const make=(geo,color,at,sz,rot,q)=>({geo,color,at,sz,rot,q});
  function shell(rows,power=2,segs=32) {
    const ps=[],idx=[];
    const curve=a=>Math.sign(a)*Math.pow(Math.abs(a),2/power);
    for(const [y,rx,rz,z=0,x=0] of rows)for(let i=0;i<segs;i++){
      const t=i*2*Math.PI/segs;ps.push(x+rx*curve(Math.cos(t)),y,z+rz*curve(Math.sin(t)));
    }
    for(let y=0;y<rows.length-1;y++)for(let i=0;i<segs;i++){
      const a=y*segs+i,b=y*segs+(i+1)%segs;idx.push(a,a+segs,b,b,a+segs,b+segs);
    }
    for(const k of [0,rows.length-1]){
      const [y,,,z=0,x=0]=rows[k],center=ps.length/3;ps.push(x,y,z);
      for(let i=0;i<segs;i++){const a=k*segs+i,b=k*segs+(i+1)%segs;if(k)idx.push(center,b,a);else idx.push(center,a,b);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(idx);g.computeVertexNormals();g.userData.armorFinish=true;return g;
  }
  function components() {
    return {base:[],light:[],
      hull(color,at,rows,power=2,rot=[0,0,0]){this.base.push(make(shell(rows,power),color,at,[1,1,1],rot));},
      ell(color,at,sz,rot=[0,0,0],glow=false){this[glow?'light':'base'].push(make(ball,color,at,sz,rot));},
      box(color,at,sz,rot=[0,0,0]){this.base.push(make(box,color,at,sz,rot));},
      bar(color,A,B,r,tip=false,glow=false){
        const av=new T.Vector3(...A),bv=new T.Vector3(...B),dir=bv.clone().sub(av);
        const l=dir.length(),q=new T.Quaternion().setFromUnitVectors(Y,dir.normalize());
        this[glow?'light':'base'].push(make(tip?cone:pole,color,av.lerp(bv,.5).toArray(),[r,l,r],null,q));
      },
      disk(color,at,r,h,rot=[0,0,0],glow=false){this[glow?'light':'base'].push(make(pole,color,at,[r,h,r],rot));},
      curve(color,pts,rad,glow=false){
        const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
        this[glow?'light':'base'].push(make(new T.TubeGeometry(path,18,rad,10,false),color,[0,0,0],[1,1,1],[0,0,0]));
      },
      plate(color,at,outline,depth,bevel=.055,rot=[0,0,0]){
        const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
        const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:6});
        g.userData.armorFinish=true;this.base.push(make(g,color,at,[1,1,1],rot));
      },
      ring(color,at,r,tube,rot=[0,0,0]){
        this.base.push(make(new T.TorusGeometry(r,tube,7,28),color,at,[1,1,1],rot));
      },
      // Tapered claws and fin flanges have a five-sided curved solid section.
      blade(col,rows,glow=false){
        const vs=[],ind=[];
        for(const [x,y,z,w,d] of rows)vs.push(x-w,y,z,x-.66*w,y,z+d,x+.66*w,y,z+d,x+w,y,z,x,y,z-d);
        for(let i=1;i<rows.length;i++)for(let k=0;k<5;k++){const a=(i-1)*5+k,b=(i-1)*5+(k+1)%5;ind.push(a,b,a+5,a+5,b,b+5);}
        ind.push(0,2,1,0,3,2,0,4,3);const e=(rows.length-1)*5;ind.push(e,e+1,e+2,e,e+2,e+3,e,e+3,e+4);
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(ind);g.computeVertexNormals();
        this[glow?'light':'base'].push(make(g,col,[0,0,0],[1,1,1],[0,0,0]));
      },
    };
  }
  function merged(parts) {
    const p=[],nor=[],col=[],uv=[],idx=[];
    for(const piece of parts){
      obj.position.fromArray(piece.at);obj.scale.fromArray(piece.sz);
      if(piece.q)obj.quaternion.copy(piece.q);else obj.rotation.set(...piece.rot);
      obj.updateMatrix();nm.getNormalMatrix(obj.matrix);
      if(!paints.has(piece.color))paints.set(piece.color,new T.Color(piece.color));
      const c=paints.get(piece.color),start=p.length/3,va=piece.geo.attributes.position,na=piece.geo.attributes.normal;
      for(let i=0;i<va.count;i++){
        v.fromBufferAttribute(va,i).applyMatrix4(obj.matrix);n.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();
        p.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);
        // Continuous projection across formed plates keeps flush joints and small access hatches on the armor.
        if(piece.geo.userData.armorFinish&&Math.max(c.r,c.g,c.b)>.098)uv.push(.43+(v.x+.42*v.z)/6.6,.32+(v.y-.24*v.z)/5.4);
        else uv.push(.012,.012);
      }
      if(piece.geo.index){for(const k of piece.geo.index.array)idx.push(start+k);}
      else for(let k=0;k<va.count;k++)idx.push(start+k);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();return g;
  }
  return {components,merged,coat,glass,emitter,plume,templates:new Map()};
}
const black=0x20252a,gunmetal=0x363d43,metal=0x69727c,brass=0xc5a26a;
const face=[Math.PI/2,0,0];

export function sculptedCampaignSuit(T,kind) {
  const palette=profiles[kind];if(!palette)return null;
  if(!libraries.has(T))libraries.set(T,geometryTools(T));
  const lib=libraries.get(T);
  const family=kind.replace('char-',''),kitReady=hasZeonKit(family),cached=lib.templates.get(kind);
  if(!cached||cached.userData.kitReady!==kitReady||cached.userData.bakeReady!==!!surfaceBake){
    const template=(family==='zgok'&&buildSourceZgok(T,lib,kind,palette))||buildClassicZeon(T,lib,kind,palette);
    attachKitFittings(T,lib,template,family,palette);applySurfaceBake(template,kind);
    template.userData.kitReady=kitReady;template.userData.bakeReady=!!surfaceBake;lib.templates.set(kind,template);
  }
  const group=lib.templates.get(kind).clone(true),j={};group.traverse(o=>{if(o.isGroup)j[o.name]=o;});
  const jets=[];
  for(const sign of [-1,1]){
    const exhaust=new T.Group();exhaust.position.set(sign*(kind.includes('zgok')?1.17:.75),kind.includes('zgok')?.09:.045,kind.includes('zgok')?-1.63:-1.53);if(group.userData.nozzlePositions)exhaust.position.fromArray(group.userData.nozzlePositions[+(sign>0)]);exhaust.name='BackpackExhaust';exhaust.userData.combatFx=true;
    const mesh=new T.Mesh(lib.plume,lib.emitter);mesh.rotation.z=Math.PI;mesh.position.y=-.77;mesh.userData.combatFx=true;exhaust.add(mesh);j.Chest.add(exhaust);jets.push(exhaust);
  }
  let animateWeapons;
  if(j.RClaw0){
    const fingerJoints=['L','R'].flatMap(prefix=>[0,1,2].map(i=>{
      const hinge=j[prefix+'Claw'+i],out=new T.Vector3(hinge.position.x,0,hinge.position.z).normalize();
      return {hinge,axis:new T.Vector3(-out.z,0,out.x),right:prefix==='R'};
    }));
    let closing=0;
    animateWeapons=(dt,pose={})=>{
      const target=Math.max(-.40,Math.min(1,pose.melee||0));closing+=(target-closing)*(1-Math.exp(-16*dt));
      for(const {hinge,axis,right} of fingerJoints)hinge.setRotationFromAxisAngle(axis,-closing*(right?.24:.095));
    };
  }
  if(j.Naginata){
    const slung=new T.Group();slung.name='Slung beam rifle';slung.position.set(-1.15,-.16,-2.10);slung.rotation.set(-1.47,0,.55,'ZXY');slung.visible=false;
    for(const mesh of j.Gun.children)if(mesh.isMesh)slung.add(mesh.clone());j.Chest.add(slung);
    let hold=0;
    animateWeapons=(dt,pose={})=>{
      const swing=pose.melee||0;hold=Math.abs(swing)>.035?.24:Math.max(0,hold-dt);
      if((pose.shot||0)>.05)hold=0;
      const drawn=hold>0;j.Naginata.visible=slung.visible=drawn;j.Gun.visible=j.NaginataClip.visible=!drawn;
      const rifle=drawn?slung:j.Gun;if(j.Muzzle.parent!==rifle)rifle.add(j.Muzzle);
      // Keep the upper blade in front of the chest as the shoulder extends into its counterstroke.
      if(drawn)j.Naginata.rotation.set(1.49-j.RArm.rotation.x-j.RForearm.rotation.x-j.Chest.rotation.x,.56-.92*Math.max(0,swing),-.34+.26*swing,'YXZ');
    };
  }
  return {group,joint:j,jets,muzzle:j.Muzzle,meleeSocket:j.MeleeSocket,animateWeapons};
}

// These pieces are mounted on the author-built rigs at load time and cloned with each actor.
export function attachFieldEquipment(T, root, kind) {
  if(!libraries.has(T))libraries.set(T,geometryTools(T));
  const lib=libraries.get(T);
  function assemble(name,parts,parent){
    const mesh=new T.Mesh(lib.merged(parts.base),lib.coat);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  if(kind==='gouf'){
    const shield=lib.components(),outline=[[-.53,2.22],[.60,2.22],[1.00,1.71],[1.09,.63],[.85,-1.25],[.38,-2.12],[.06,-2.52],[-.34,-2.17],[-.83,-1.16],[-1.06,.62],[-.93,1.65]];
    shield.plate(0x374653,[0,0,-.15],outline,.26,.071);
    shield.plate(0x77a2c0,[0,0,.06],outline.map(([x,y])=>[x*.94,y*.97]),.14,.061);
    shield.plate(0x31658a,[0,0,.19],outline.map(([x,y])=>[x*.86,y*.90]),.15,.071);
    shield.plate(0x3c7497,[0,0,.33],[[-.46,1.65],[.47,1.65],[.67,.78],[.52,-.55],[.03,-1.61],[-.51,-.55],[-.68,.78]],.09,.048);
    for(const x of [-.64,.64])for(const y of [1.33,-.65]){shield.disk(gunmetal,[x,y,.37],.068,.06,face);shield.disk(metal,[x,y,.414],.035,.024,face);}
    shield.box(gunmetal,[0,0,-.39],[1.01,.50,.45]);shield.bar(metal,[0,-.50,-.45],[0,.48,-.45],.11);
    const sh=assemble('Gouf forearm shield',shield,root.getObjectByName('LForearm'));sh.position.set(.71,-.98,.05);sh.rotation.set(-.065,.68,-.17,'YXZ');
    const gauntlet=lib.components();gauntlet.disk(gunmetal,[-.43,-1.58,.64],.29,.43,[1.08,0,-.05]);gauntlet.disk(metal,[-.43,-1.71,.87],.245,.10,[1.08,0,-.05]);gauntlet.disk(black,[-.43,-1.75,.94],.15,.07,[1.08,0,-.05]);
    assemble('Retracted heat rod port',gauntlet,root.getObjectByName('RForearm'));
  }else{
    const p=lib.components();const gripZ=-2.39;
    // The Dom carries its unlit heat saber vertically in the left-hand rear clip.
    p.bar(gunmetal,[.60,-.48,gripZ],[1.31,3.80,gripZ],.168);
    p.bar(0xf0bc67,[1.31,3.80,gripZ],[1.57,5.37,gripZ],.168);
    p.bar(brass,[.61,-.42,gripZ],[.67,-.10,gripZ],.223);
    for(let i=0;i<5;i++){const y=4.16+.20*i,x=1.31+(y-3.8)*.166;p.disk(0x9c804d,[x,y,gripZ],.17,.054,[0,0,-.165]);}
    for(const y of [.42,2.85]){const x=.6+(y+.48)*.166;p.bar(black,[x,y,gripZ+.53],[x,y,gripZ],.26);p.disk(metal,[x,y,gripZ],.243,.20,[0,0,-.165]);}
    assemble('Stowed heat saber',p,root.getObjectByName('Chest'));
  }
}
