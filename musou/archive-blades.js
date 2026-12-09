// Hilts are measured from the palm. Recorded blade endpoints drive the combat trail.
import * as T from 'three';
import {BLADE} from 'dwg-original/src/game/moves.js';
import {casting} from './roster-armor.js';

const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.44});
const forward=[Math.PI/2,0,0];
const pink=0xff83bc, gold=0xffd258;
const cache=new Map(), beamMaterials=new Map();
const hilts={
  'gundam-mk-ii':{body:0xcbd0cc,ring:0x78848b,square:true},
  'zeta-gundam':{body:0xd3d7d5,ring:0x787d89},
  'gundam-f91':{body:0xe3e2db,ring:0x9c9c98},
  'gundam-alex':{body:0xd4dce2,ring:0x82909d},
  'gundam-ez8':{body:0xb2b6ae,ring:0x777d78},
  'gundam-ground-type':{body:0xc3c5b9,ring:0x777f79},
  'ex-s-gundam':{body:0xdedbce,ring:0x7d838a},
  'hi-nu':{body:0x8a88a8,ring:0x65677c,doubleEmitter:true},
  virtue:{body:0xebe9dc,ring:0xc4c0a7,gn:true},
};

export function archiveBladeColor(suit){
  return suit.id==='sazabi'||suit.id==='sinanju'?gold:pink;
}
function beamMaterial(color,halo=false) {
  const key=halo?-color:color;
  if(!beamMaterials.has(key))beamMaterials.set(key,new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide,
    transparent:halo,opacity:halo?.48:1,depthWrite:!halo}));
  return beamMaterials.get(key);
}
function solid(group,shape) {
  const geometry=shape.end().solid;
  const body=new T.Mesh(geometry,metal);body.castShadow=true;
  group.add(body);
}
function glowBlade(group,path,depth,color) {
  const geometry=new T.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:8});
  geometry.rotateX(Math.PI/2);geometry.translate(0,depth/2,0);
  group.add(new T.Mesh(geometry,beamMaterial(color)));
}
function taperedBeam(group,length,base,r,color,halo=false) {
  const profile=[[.000,0],[.037,r*.78],[.105,r],[length*.78,r*.83],[length*.93,r*.59],[length,0]];
  const geometry=new T.LatheGeometry(profile.map(([z,x])=>new T.Vector2(x,z)),12).rotateX(Math.PI/2);
  geometry.translate(0,0,base);
  group.add(new T.Mesh(geometry,beamMaterial(color,halo)));
}
function saber(id,group){
  const h=hilts[id];if(!h)return false;
  const a=casting(T,1),r=h.gn?.061:.055,base=.265;
  if(h.square){
    a.box(h.body,[0,0,-.015],[.10,.095,.34]);
    a.box(h.ring,[0,0,.174],[.125,.114,.088]);
  }else a.cylinder(h.body,[0,0,-.017],r*.92,r,.39,forward,16);
  a.cylinder(h.ring,[0,0,-.198],r*1.06,r*.8,.052,forward,16);
  for(const z of [-.095,-.047,.028])a.cylinder(h.ring,[0,0,z],r*1.02,r*1.02,.012,forward,16);
  a.cylinder(h.body,[0,0,.15],r*1.1,r,.083,forward,18);
  a.cylinder(h.ring,[0,0,.210],r*1.31,r*1.04,.073,forward,18);
  a.cylinder(h.body,[0,0,.248],r*.94,r*1.31,.035,forward,18);
  if(h.doubleEmitter)a.cylinder(h.ring,[0,0,-.22],r*1.19,r,.060,forward,16);
  if(h.gn)for(const s of [-1,1])a.box(0x9dad80,[s*r,0,.106],[.014,.024,.097]);
  solid(group,a);
  taperedBeam(group,BLADE,base,r*1.47,pink,true);
  taperedBeam(group,BLADE,base,r*.81,0xffd9e8);
  group.userData.edgeBase=new T.Vector3(0,0,base);
  group.userData.edgeTip=new T.Vector3(0,0,base+BLADE);
  return true;
}
function tomahawkHousing(group) {
  const a=casting(T,1), alloy=0x655f65, inset=0x37353a, edge=0x958786, garnet=0x862f36;
  const collar=(color,z,bottom,top,length)=>a.cylinder(color,[0,0,z],top,bottom,length,forward,12);
  collar(alloy,-.04,.053,.051,.73);
  collar(inset,-.061,.055,.055,.32);
  for(const z of [-.190,-.148,-.106,-.064,-.022,.020,.062]){
    collar(0x4e4950,z,.057,.057,.017);
  }
  collar(edge,-.369,.078,.066,.056);
  collar(inset,-.407,.056,.076,.031);
  collar(edge,.160,.057,.075,.044);
  collar(alloy,.266,.058,.080,.204);
  collar(inset,.336,.076,.086,.062);

  function panel(color,outline,depth,bevel,y=0) {
    const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)));
    const profile=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel*.62,
      bevelSegments:2,steps:1,curveSegments:1});
    profile.rotateX(Math.PI/2);
    a.add(profile,color,[0,y+depth*.5,0]);
  }

  panel(inset,[[-.09,.30],[.079,.31],[.108,.52],[.185,.64],[.373,.776],[.34,.935],
    [.253,.924],[.068,.867],[-.11,.89],[-.299,.977],[-.384,.915],[-.303,.758],[-.142,.631]],.132,.016);
  for(const side of [-1,1]){
    panel(garnet,[[-.073,.37],[.057,.374],[.102,.59],[.166,.687],[.130,.781],
      [-.054,.777],[-.111,.62]],.012,.010,side*.075);
    panel(alloy,[[-.337,.905],[-.261,.938],[-.097,.873],[.103,.853],[.321,.912],
      [.338,.832],[.146,.771],[-.112,.781],[-.294,.849]],.034,.011,side*.070);
    panel(inset,[[-.102,.834],[.081,.818],[.226,.859],[.214,.830],[.085,.794],
      [-.103,.810]],.010,.004,side*.094);
    for(const [x,z] of [[-.279,.877],[.271,.869],[-.044,.516],[.038,.612]]){
      a.cylinder(edge,[x,side*.092,z],.020,.020,.014,[0,0,0],8);
      a.cylinder(inset,[x,side*.102,z],.010,.010,.008,[0,0,0],6);
    }
  }
  // Three recessed ceramic emitters meet the luminous blade along the housing.
  for(const [x,z,w,angle] of [[-.251,.913,.14,-.40],[0,.877,.14,0],[.257,.912,.14,.35]]){
    a.box(0xc1a486,[x,0,z],[w,.083,.074],[0,angle,0]);
    a.box(0xe3b36a,[x,0,z+.029],[w*.74,.064,.047],[0,angle,0]);
  }
  solid(group,a);
}

function tomahawkPlasma(group) {
  const curve=(...points)=>new T.CubicBezierCurve(...points.map(p=>new T.Vector2(...p)));
  const heel=[-.548,1.564], toe=[.648,1.686];
  const rim=[
    curve(heel,[-.423,1.303],[-.135,1.252],[.062,1.296]),
    curve([.062,1.296],[.272,1.343],[.488,1.457],toe),
  ];
  const root=[
    curve(heel,[-.525,1.240],[-.350,.907],[-.055,.850]),
    curve([-.055,.850],[.272,.796],[.630,1.119],toe),
  ];
  const gold=new T.Color(0xffbd38), hot=new T.Color(0xfff9c7), ember=new T.Color(0xcc5223);
  const pointOn=(pair,t)=>pair[t<.5?0:1].getPoint(t<.5?t*2:t*2-1);
  const columns=32, rows=8, stride=rows+1, faceSize=(columns+1)*stride;
  const positions=[],colors=[],indices=[];
  for(const face of [-1,1]){
    const offset=face<0?0:faceSize;
    for(let j=0;j<=columns;j++){
      const t=j/columns, a=pointOn(root,t), b=pointOn(rim,t);
      const full=Math.sin(Math.PI*t)**.55;
      for(let i=0;i<=rows;i++){
        const v=i/rows, p=a.clone().lerp(b,v);
        const h=full*.053*(1-v)*(.76+.24*Math.sin(Math.PI*v));
        const white=.84*Math.exp(-((v-.86)**2)/.020);
        const base=ember.clone().lerp(gold,Math.min(1,v*2.25)).lerp(hot,white);
        positions.push(p.x,face*h,p.y);colors.push(base.r,base.g,base.b);
        if(i===rows || j===columns)continue;
        const n=offset+j*stride+i,r=n+stride;
        if(face<0)indices.push(n,n+1,r,n+1,r+1,r);
        else indices.push(n,r,n+1,n+1,r,r+1);
      }
    }
  }
  for(let j=0;j<columns;j++){
    const a=j*stride,b=a+stride;
    indices.push(a,b,a+faceSize,b,b+faceSize,a+faceSize);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const blade=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  blade.name='Sazabi tomahawk plasma';
  group.add(blade);
  const inner=pointOn(root,.5);
  group.userData.edgeBase=new T.Vector3(inner.x,0,inner.y);
  group.userData.edgeTip=new T.Vector3(heel[0],0,heel[1]);
}

function sazabiTomahawk(group) {
  tomahawkHousing(group);
  tomahawkPlasma(group);
}

function axe(group) {
  const a=casting(T,1),colour=0x454950;
  a.cylinder(colour,[0,0,.18],.052,.057,1.02,forward,16);
  for(const z of [-.27,-.18,-.10,.32,.41])a.cylinder(0x34383e,[0,0,z],.065,.068,.035,forward,16);
  a.tube(colour,[0,0,.49],[-.10,0,.90],.080,.090);
  a.tube(colour,[-.10,0,.90],[.42,0,1.06],.092,.065);
  a.box(0x67666b,[0,0,.53],[.093,.115,.17]);
  solid(group,a);
  const blade=new T.Shape();
  blade.moveTo(-.08,.77);blade.quadraticCurveTo(.07,.95,.43,1.005);
  blade.quadraticCurveTo(.59,1.10,.73,1.55);blade.quadraticCurveTo(.83,1.88,.72,2.16);
  blade.quadraticCurveTo(.50,1.67,.16,1.49);blade.quadraticCurveTo(-.21,1.33,-.26,1.08);blade.lineTo(-.08,.77);
  glowBlade(group,blade,.043,gold);
  group.userData.edgeBase=new T.Vector3(-.08,0,.76);
  group.userData.edgeTip=new T.Vector3(.72,0,2.16);
}
export function makeArchiveBlade(id,token){
  if(!['saber','dual','axe'].includes(token))return null;
  const key=id+'-'+(token==='axe'?'axe':'saber');
  if(!cache.has(key)){
    const group=new T.Group();group.name=key;
    if(token==='axe'){
      if(id==='sazabi')sazabiTomahawk(group);
      else axe(group);
    }
    else if(!saber(id,group))return null;
    cache.set(key,group);
  }
  const sample=cache.get(key),item=sample.clone();
  // Object3D.clone JSON-copies userData. Keep these measured THREE vectors.
  item.userData.edgeBase=sample.userData.edgeBase;
  item.userData.edgeTip=sample.userData.edgeTip;
  return item;
}
