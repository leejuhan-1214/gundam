// Hilts are measured from the palm. Recorded blade endpoints drive the combat trail.
import * as T from 'three';
import {casting} from './roster-armor.js';

const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.44});
const forward=[Math.PI/2,0,0];
const pink=0xff83bc, gold=0xffd258;
const cache=new Map(), beamMaterials=new Map();
const hilts={
  'gundam-mk-ii':{body:0xcbd0cc,ring:0x78848b,length:1.88,square:true},
  'zeta-gundam':{body:0xd3d7d5,ring:0x787d89,length:1.98},
  'gundam-f91':{body:0xe3e2db,ring:0x9c9c98,length:1.74},
  'gundam-alex':{body:0xd4dce2,ring:0x82909d,length:1.76},
  'gundam-ez8':{body:0xb2b6ae,ring:0x777d78,length:1.72},
  'gundam-ground-type':{body:0xc3c5b9,ring:0x777f79,length:1.73},
  'ex-s-gundam':{body:0xdedbce,ring:0x7d838a,length:1.92},
  'hi-nu':{body:0x8a88a8,ring:0x65677c,length:1.98,doubleEmitter:true},
  freedom:{body:0xe3e2df,ring:0xb1a9a6,length:1.90,prongs:true},
  virtue:{body:0xebe9dc,ring:0xc4c0a7,length:1.95,gn:true},
  'dynames-repair-iii':{body:0x4d5954,ring:0x89958a,length:1.96,gn:true},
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
  const a=casting(T,1),r=h.gn?.061:.055,base=h.prongs?.301:.265;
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
  if(h.prongs)for(const s of [-1,1])a.box(h.body,[s*.061,0,.266],[.025,.055,.11]);
  if(h.gn)for(const s of [-1,1])a.box(0x9dad80,[s*r,0,.106],[.014,.024,.097]);
  solid(group,a);
  taperedBeam(group,h.length,base,r*.97,pink,true);
  taperedBeam(group,h.length*1.004,base,r*.57,0xffd9e8);
  group.userData.edgeBase=new T.Vector3(0,0,base);
  group.userData.edgeTip=new T.Vector3(0,0,base+h.length*1.004);
  return true;
}
function axe(id,group) {
  const sazabi=id==='sazabi',a=casting(T,1),colour=sazabi?0x62575b:0x454950;
  const shaft=sazabi?.81:.90;
  a.cylinder(colour,[0,0,.18],.052,.057,1.02,forward,16);
  for(const z of [-.27,-.18,-.10,.32,.41])a.cylinder(0x34383e,[0,0,z],.065,.068,.035,forward,16);
  a.tube(colour,[0,0,.49],[-.10,0,shaft],.080,.090);
  a.tube(colour,[-.10,0,shaft],[sazabi?.23:.42,0,1.06],.092,.065);
  a.box(sazabi?0x9a4143:0x67666b,[0,0,.53],[.093,.115,.17]);
  solid(group,a);
  const blade=new T.Shape();
  if(sazabi){
    blade.moveTo(-.08,.72);blade.quadraticCurveTo(-.30,1.03,-.46,1.19);
    blade.quadraticCurveTo(-.53,1.45,-.39,1.64);
    blade.quadraticCurveTo(-.16,1.33,.18,1.36);blade.quadraticCurveTo(.50,1.39,.61,1.56);
    blade.quadraticCurveTo(.58,1.16,.24,.99);blade.lineTo(-.08,.72);
  }else{
    blade.moveTo(-.08,.77);blade.quadraticCurveTo(.07,.95,.43,1.005);
    blade.quadraticCurveTo(.59,1.10,.73,1.55);blade.quadraticCurveTo(.83,1.88,.72,2.16);
    blade.quadraticCurveTo(.50,1.67,.16,1.49);blade.quadraticCurveTo(-.21,1.33,-.26,1.08);blade.lineTo(-.08,.77);
  }
  glowBlade(group,blade,.043,gold);
  group.userData.edgeBase=new T.Vector3(-.08,0,.76);
  group.userData.edgeTip=new T.Vector3(sazabi?-.39:.72,0,sazabi?1.64:2.16);
}
export function makeArchiveBlade(id,token){
  if(!['saber','dual','axe'].includes(token))return null;
  const key=id+'-'+(token==='axe'?'axe':'saber');
  if(!cache.has(key)){
    const group=new T.Group();group.name=key;
    if(token==='axe')axe(id,group);
    else if(!saber(id,group))return null;
    cache.set(key,group);
  }
  const sample=cache.get(key),item=sample.clone();
  // Object3D.clone JSON-copies userData. Keep these measured THREE vectors.
  item.userData.edgeBase=sample.userData.edgeBase;
  item.userData.edgeTip=sample.userData.edgeTip;
  return item;
}
