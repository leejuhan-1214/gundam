import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {loadZeonKit, sculptedCampaignSuit} from '../campaign-suits.js';
import {finishZeong} from '../zeong-castings.js';
import {pressedArmorPaint} from '../zeon-coating.js';

const zeongURL = new URL('../assets/zeong.glb', import.meta.url);
const models = new Map();
let zeongSource;
const shared = {
  Hip:['hips',null], Chest:['torso','hips'], Head:['head','torso'],
  ArmR:['uArmR','torso'], ForearmR:['fArmR','uArmR'], HandR:['hand','fArmR'],
  ArmL:['uArmL','torso'], ForearmL:['fArmL','uArmL'], HandL:['handL','fArmL'],
};
const gelgoogJoints = {
  Hip:shared.Hip, Chest:shared.Chest, Head:shared.Head,
  RArm:shared.ArmR, RForearm:shared.ForearmR, RHand:shared.HandR,
  LArm:shared.ArmL, LForearm:shared.ForearmL, LHand:shared.HandL,
  RThigh:['thighR','hips'],RShin:['shinR','thighR'],RFoot:['footR','shinR'],
  LThigh:['thighL','hips'],LShin:['shinL','thighL'],LFoot:['footL','shinL'],
  Gun:['gun','hand'],Naginata:['hawk','hand'],
};
const zeongJoints = {...shared, Eye:['scanner','head']};
const marker = new T.Vector3();
const armorPaint = pressedArmorPaint(T);

function buildBinding(source, joints, height, weapon){
  source.updateMatrixWorld(true);
  const bounds = new T.Box3();
  source.traverseVisible(mesh=>{
    if (mesh.isMesh && !mesh.parent.userData.combatFx) bounds.expandByObject(mesh);
  });
  const scale=height/(bounds.max.y-bounds.min.y), floor=bounds.min.y;
  const rest=new Map(), shells=[];
  const placed = node => node.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,-floor,0)).multiplyScalar(scale);
  for (const [sourceName,[name,parent]] of Object.entries(joints)) {
    rest.set(name,{at:placed(source.getObjectByName(sourceName)),parent});
  }
  const global = new T.Matrix4().makeScale(scale,scale,scale);
  global.elements[13] = -floor*scale;
  source.traverse(mesh=>{
    if (!mesh.isMesh || mesh.parent.userData.combatFx || mesh.parent.name==='Slung beam rifle') return;
    let pivot=mesh.parent;
    while(pivot && !Object.hasOwn(joints,pivot.name)) pivot=pivot.parent;
    if(!pivot) return;
    const [bone]=joints[pivot.name], at=rest.get(bone).at;
    const matrix=new T.Matrix4().makeTranslation(-at.x,-at.y,-at.z).multiply(global).multiply(mesh.matrixWorld);
    let material=mesh.material;
    if(material.name==='Zeong enamel') material=armorPaint;
    shells.push({bone,matrix,geometry:mesh.geometry,material,name:mesh.name});
  });
  const socket=(mark,bone)=>placed(source.getObjectByName(mark)).sub(rest.get(bone).at).toArray();
  return {rest,shells,sockets:weapon?{
    muzzle:{part:'gun',point:socket('Muzzle','gun'),axis:[0,0,1]},
    melee:{part:'hawk',point:socket('MeleeSocket','hawk'),axis:[0,1,0]},
  }:{fingers:[socket('Muzzle','hand'),socket('MeleeSocket','handL')]}};
}

function createArmor(def,id){
  if(!models.has(id)){
    if(id==='zeong'){
      finishZeong(T,zeongSource);
      models.set(id,buildBinding(zeongSource,zeongJoints,5.9,false));
    }else{
      const {group}=sculptedCampaignSuit(T,id);
      models.set(id,buildBinding(group,gelgoogJoints,3.82,true));
    }
  }
  const {rest,sockets}=models.get(id);
  def.hipHeight=rest.get('hips').at.y/def.scale;
  for (const [name,{at,parent}] of rest) {
    marker.copy(at);
    if(parent)marker.sub(rest.get(parent).at);
    else marker.y-=def.hipHeight*def.scale;
    def.parts[name]={parent,model:null,pivot:marker.multiplyScalar(1/def.scale).toArray()};
  }
  if(sockets)def.enemySockets=sockets;
  for (const part of Object.values(def.parts)) part.model=null;
  return {};
}
createArmor.applyPaint=rig=>{
  const {shells}=models.get(rig.def.armorId);
  for(const shell of shells){
    const mesh=new T.Mesh(shell.geometry,shell.material);
    mesh.name=shell.name;
    mesh.matrixAutoUpdate=false;
    mesh.matrix.copy(shell.matrix);
    mesh.castShadow=mesh.receiveShadow=!shell.material.isMeshBasicMaterial;
    rig.nodes[shell.bone].add(mesh);
  }
};

export async function loadOrbitalArmor(){
  const [zeong]=await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(zeongURL.href),
    loadZeonKit('gelgoog'),
  ]);
  zeongSource=zeong.scene;
  return createArmor;
}
