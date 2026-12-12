// Articulated rigid armor follows the same pivots that drive combat, ground
// contact, the launch cutscene and network puppets. Only the selected suits load.
import {
  BufferGeometry, Color, DataTexture, EquirectangularReflectionMapping, Float32BufferAttribute,
  Group, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, Quaternion, RGBAFormat, SRGBColorSpace, Vector3,
} from 'three';

import {frameShape,bindFrame} from './archive-joint-frame.js';
import {createMountedEquipment,measureHardpoints} from './archive-mounted.js';

const parts = {
  hips:null, torso:'hips', head:'torso',
  uArmR:'torso', fArmR:'uArmR', hand:'fArmR', uArmL:'torso', fArmL:'uArmL', handL:'fArmL',
  thighR:'hips', shinR:'thighR', footR:'shinR', thighL:'hips', shinL:'thighL', footL:'shinL',
};
const directory = new URL('./archive-models/', import.meta.url);
const hidden = new MeshBasicMaterial({visible:false});
const assets = new Map();
const attachedRigs = new Map();
let joints, parser, sky;

export async function prepareArchiveJoints() {
  const response = await fetch(new URL('joints.json', directory), {cache:'no-cache'});
  if (!response.ok) throw new Error('기체 관절 자료를 불러올 수 없습니다.');
  joints = await response.json();
}

export function hasArchiveAsset(id) {
  return !!joints && Object.hasOwn(joints, id);
}

export function makeArchiveFrame(id) {
  const bind = joints[id], definitions = {}, contacts = {};
  for (const [name, parent] of Object.entries(parts)) {
    const at = bind[name], origin = parent ? bind[parent] : [0, bind.hips[1], 0];
    if (!at) throw new Error(id + ' 기체 관절 누락 · ' + name);
    definitions[name] = {parent, pivot:at.map((n, i) => n - origin[i]), model:null};
    const points = bind.$support?.[name];
    let solid = null;
    if (points?.length) {
      // The launch camera and foot solver can sample the original casting
      // immediately, before the larger textured model finishes downloading.
      solid = new BufferGeometry();
      solid.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
      solid.computeBoundingBox();
    }
    contacts[name] = {solid, glow:null};
  }
  return {archiveModel:id, armorId:id, scale:1, hipHeight:bind.hips[1], parts:definitions,
    _order:Object.keys(parts), _geoms:contacts};
}

async function loader() {
  if (!parser) {
    parser = Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ]).then(([{GLTFLoader}, {MeshoptDecoder}]) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
      .catch(error => { parser = null; throw error; });
  }
  return parser;
}

async function loadAsset(id) {
  const bind = joints[id], path = new URL(id + '.glb', directory);
  if (bind.$version) path.searchParams.set('v', bind.$version);
  const {scene} = await (await loader()).loadAsync(path.href);
  scene.updateMatrixWorld(true);
  const plates = [],shells={}, equipment=new Map((bind.$equipment || []).map(record=>[record.node,record]));
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    let bone = mesh, rifle = false, mount;
    while (bone && !Object.hasOwn(parts, bone.name)) {
      if (bone.name === 'archiveRifle') rifle = true;
      mount ||= equipment.get(bone.name);
      bone = bone.parent;
    }
    if (!bone) throw new Error(id + ' · 관절에 연결되지 않은 메시 ' + mesh.name);
    const [x,y,z] = bind[bone.name];
    const pivot=mount?.pivot || [0,0,0];
    const matrix = new Matrix4().makeTranslation(-x-pivot[0],-y-pivot[1],-z-pivot[2]).multiply(mesh.matrixWorld);
    plates.push({name:mesh.name, bone:bone.name, rifle, mount, geometry:mesh.geometry, material:mesh.material, matrix});
    if(!rifle && !mount)(shells[bone.name]||=[]).push({geometry:mesh.geometry,material:mesh.material,bind:mesh.matrixWorld});
    for(const material of [mesh.material].flat()){
      // Preserve authoring color space and mip selection on steep plates and markings.
      for(const map of [material.map,material.normalMap,material.roughnessMap,material.metalnessMap]){
        if(!map || map.anisotropy>=4 || map.magFilter!==LinearFilter)continue;
        map.anisotropy=4;
        if(map.generateMipmaps) map.minFilter=LinearMipmapLinearFilter;
        map.needsUpdate=true;
      }
    }
  });
  if (!plates.length) throw new Error(id + ' 기체 장갑을 읽을 수 없습니다.');
  const positions=Object.fromEntries(Object.keys(parts).map(k=>[k,new Vector3(...bind[k])]));
  plates.frame=frameShape(positions,parts,shells);
  plates.hardpoints=measureHardpoints(id,positions,shells);
  return plates;
}

function releaseAsset(plates) {
  plates.frame?.geometry.dispose();
  const geometries = new Set(), materials = new Set(), textures = new Set();
  for (const plate of plates) {
    geometries.add(plate.geometry);
    for (const mat of [plate.material].flat()) materials.add(mat);
  }
  for (const mat of materials) {
    for (const value of Object.values(mat)) if (value?.isTexture) textures.add(value);
    mat.dispose();
  }
  for (const g of geometries) g.dispose();
  for (const map of textures) {
    map.dispose();
    map.source.data?.close?.();
  }
}

function trimCache() {
  const idle = [...assets].filter(([,slot]) => slot.plates && !slot.users);
  for (const [id,slot] of idle.slice(0, -2)) {
    assets.delete(id);
    releaseAsset(slot.plates);
  }
}

function requestAsset(id) {
  let slot = assets.get(id);
  if (!slot) {
    slot = {users:0, plates:null};
    slot.ready = loadAsset(id).then(plates => {
      slot.plates = plates;
      trimCache();
      return plates;
    }).catch(error => {
      assets.delete(id);
      throw error;
    });
    assets.set(id,slot);
  } else {
    assets.delete(id);
    assets.set(id,slot);
  }
  return slot;
}

export function waitForArchiveRig(id) {
  if (!hasArchiveAsset(id)) return Promise.resolve();
  const {ready} = requestAsset(id);
  for (const attach of attachedRigs.get(id) || []) attach();
  return ready;
}

// The field is lit by a sun and hemisphere light. Give preserved metal
// surfaces a sky reflection too, without replacing the battlefield environment.
function reflectionSky() {
  if (sky) return sky;
  const w=128, h=64, bytes=new Uint8Array(w*h*4);
  const ground=new Color(0x85786b), horizon=new Color(0xd1d8d6), top=new Color(0x91b0c6);
  const sample=new Color(),base=new Color(), softbox=new Color(0xfff3df), rim=new Color(0xd9edff);
  for (let y=0; y<h; y++) {
    const rise = 2*y/(h-1)-1;
    base.copy(horizon).lerp(rise>0?top:ground, Math.abs(rise));
    for (let x=0; x<w; x++) {
      const azimuth=2*Math.PI*x/w-Math.PI;
      const panel=Math.exp(-((azimuth+.78)**2/.30+(rise-.42)**2/.055));
      const strip=Math.exp(-((azimuth-1.67)**2/.075+(rise-.18)**2/.22));
      sample.copy(base).lerp(softbox,panel*.83).lerp(rim,strip*.71).convertLinearToSRGB();
      const i=4*(y*w+x);
      bytes[i]=Math.round(255*sample.r); bytes[i+1]=Math.round(255*sample.g);
      bytes[i+2]=Math.round(255*sample.b); bytes[i+3]=255;
    }
  }
  sky = new DataTexture(bytes,w,h,RGBAFormat);
  sky.mapping=EquirectangularReflectionMapping;
  sky.minFilter=sky.magFilter=LinearFilter;
  sky.colorSpace=SRGBColorSpace;
  sky.needsUpdate=true;
  return sky;
}

export function bindArchiveArmor(rig, shadows = true) {
  const id = rig.def.archiveModel;
  const bind = joints[id];
  for (const node of Object.values(rig.nodes)) {
    for (const child of node.children) if (child.isMesh) {
      // Keep these support points available to the launch contact solver.
      child.material=hidden; child.castShadow=false;
    }
  }

  let current=null, elements=[], palette=new Map(), lastAmount, lastColor;
  const mounted=createMountedEquipment(rig);
  let jointFrame=null;
  let rifleGrip=null, showRifle=true, aimRifle=false;
  const axis = bind.$rifleAxis && new Vector3(...bind.$rifleAxis).normalize();
  const muzzle = bind.$rifleMuzzle && new Vector3(...bind.$rifleMuzzle);
  // The imported fingers were modeled around the rifle grip. Rotate them
  // with that grip instead of rotating the rifle out of a motionless fist.
  const fist = axis && new Group();
  const raised = axis && new Quaternion().setFromUnitVectors(axis, forward);
  if (fist) rig.nodes.hand.add(fist);
  function positionRifle(dt) {
    if (!rifleGrip) return;
    rifleGrip.visible=showRifle;
    // The native aim layer turns the wrist's +Z towards the target. At rest,
    // leave the barrel at the angle authored in the original model.
    if (!axis) return;
    const target = aimRifle ? raised : lowered;
    if (showRifle && dt != null) rifleGrip.quaternion.rotateTowards(target, 18 * dt);
    else rifleGrip.quaternion.copy(target);
    fist.quaternion.copy(rifleGrip.quaternion);
  }
  function materialFor(source) {
    if (!palette.has(source)) {
      const material = source.clone();
      if (material.isMeshStandardMaterial && !material.envMap) {
        material.envMap = reflectionSky();
        material.envMapIntensity = .5;
      }
      palette.set(source,material);
    }
    return palette.get(source);
  }
  function attach() {
    if (current) return;
    const slot = current = requestAsset(id);
    slot.users++;
    slot.ready.then(plates => {
      if (current !== slot || elements.length) return;
      for (const p of plates) {
        const mat = Array.isArray(p.material) ? p.material.map(materialFor) : materialFor(p.material);
        const mesh = new Mesh(p.geometry,mat);
        mesh.name=p.name;
        mesh.matrixAutoUpdate=false;
        mesh.matrix.copy(p.matrix);
        mesh.castShadow=shadows; mesh.receiveShadow=true;
        if (p.rifle && !rifleGrip) {
          rifleGrip=new Group();
          rifleGrip.name='archiveRifle';
          rifleGrip.userData.axis=axis;rifleGrip.userData.muzzle=muzzle;
          rig.nodes.hand.add(rifleGrip);
          positionRifle();
        }
        const bone = fist && p.bone === 'hand' ? fist : rig.nodes[p.bone];
        (p.mount ? mounted.group(p.mount) : p.rifle ? rifleGrip : bone).add(mesh);
        elements.push(mesh);
      }
      jointFrame=bindFrame(rig,plates.frame,shadows);
      mounted.prepare(plates.hardpoints);
      lastAmount=undefined;
    }).catch(error => {
      if (current === slot) {
        current=null;
        slot.users--;
        console.error('기체 외장 로딩 실패 · '+id, error);
      }
    });
  }
  function detach() {
    if (!current) return;
    current.users--;
    current=null;
    for (const mesh of elements) mesh.removeFromParent();
    jointFrame?.dispose();jointFrame=null;
    mounted.clear();
    rifleGrip?.removeFromParent();
    rifleGrip=null;
    for (const mat of palette.values()) mat.dispose();
    elements=[]; palette.clear();
    trimCache();
  }
  rig.root.addEventListener('added',() => {
    if (!attachedRigs.has(id)) attachedRigs.set(id,new Set());
    attachedRigs.get(id).add(attach);
    attach();
  });
  rig.root.addEventListener('removed',() => {
    const listeners = attachedRigs.get(id);
    listeners?.delete(attach);
    if (!listeners?.size) attachedRigs.delete(id);
    detach();
  });
  return {
    // Also reattach after a recoverable load error when a pilot retries.
    attach,
    originalGun(){return rifleGrip;},
    hardpoint(out,source,side,slot){return mounted.point(out,source,side,slot);},
    hardpointDirection(out,source,side,slot){return mounted.point(out,source,side,slot,true);},
    equipment(state) {
      mounted.update(state);
      const show = state.showOriginalRifle ?? (!state.weapon || ranged.has(state.weapon));
      const aim = state.aimOriginalRifle ?? (show && state.mode !== 'idle');
      showRifle=show; aimRifle=aim;
      positionRifle(state.dt);
    },
    muzzle(out) {
      return rifleGrip?.visible && muzzle ? rifleGrip.localToWorld(out.copy(muzzle)) : null;
    },
    flash(amount,color) {
      if (lastAmount===amount && (!amount || lastColor===color)) return;
      lastAmount=amount; lastColor=color;
      const tint = flashColor.set(color);
      const light = flashLight.copy(tint).multiplyScalar(amount);
      for (const [source,material] of palette) {
        if (material.emissive) material.emissive.copy(source.emissive).add(light);
        else if (material.color) material.color.copy(source.color).lerp(tint,amount);
      }
    },
  };
}

const lowered = new Quaternion();
const flashColor = new Color(), flashLight = new Color();
const forward = new Vector3(0,0,1);
const ranged = new Set(['rifle','sniper','gatling','launcher','cannon','remote']);
