import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';

const sourceURL=new URL('../assets/gundam.glb?v=d540e88113c4',import.meta.url);
const size=.185;
const srgb=Float32Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4);
// The two five-vertex lens faces in GundamArmor. The adjacent beveled trim shares their edges.
const eyeVertices=new Set([16976,16977,16978,16979,16980,16993,16994,16995,16996,16997]);

function atlas(texture){
  const image=texture.image;
  const canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  return (u,v,offset,out)=>{
    // glTF UVs reference the top row of the atlas (GLTFLoader sets flipY to false).
    const x=Math.max(0,Math.min(canvas.width-1,Math.floor(u*canvas.width)));
    const y=Math.max(0,Math.min(canvas.height-1,Math.floor(v*canvas.height)));
    const i=(y*canvas.width+x)*4;
    out[offset]=srgb[data[i]];out[offset+1]=srgb[data[i+1]];out[offset+2]=srgb[data[i+2]];
  };
}

function pivots(T,def){
  const points={};
  function point(name){
    if(points[name])return points[name];
    const part=def.parts[name],p=new T.Vector3(...part.pivot).multiplyScalar(def.scale);
    if(part.parent)p.add(point(part.parent));
    if(name==='hips')p.y+=def.hipHeight*def.scale;
    return points[name]=p;
  }
  for(const name of Object.keys(def.parts))point(name);
  return points;
}

function translation(T,source,dest,linear){
  const shift=source.clone().applyMatrix3(linear).negate().add(dest);
  return new T.Matrix4().setFromMatrix3(linear).setPosition(shift);
}

// Straighten the angled bind limbs onto the reference pivots without banking the soles.
// Both ends of the upper arm/thigh and the wrist/knee seams map to the native joints.
function fitSegment(T,source,end,dest,to){
  const d=end.clone().sub(source),e=to.clone().sub(dest);
  const linear=new T.Matrix3().set(size,(e.x-size*d.x)/d.y,0,0,e.y/d.y,0,0,(e.z-size*d.z)/d.y,size);
  return translation(T,source,dest,linear);
}
function rigid(T,source,dest,rotation=new T.Quaternion(),s=size){
  const matrix=new T.Matrix4().makeRotationFromQuaternion(rotation).multiplyScalar(s);
  matrix.elements[15]=1;
  return matrix.setPosition(source.clone().applyMatrix4(matrix).negate().add(dest));
}

function assemble(T,source){

  const g=source.geometry,attributes=g.attributes,bones=source.skeleton.bones;
  const pos=attributes.position,norm=attributes.normal,uv=attributes.uv,skin=attributes.skinIndex;
  const joints=bones.map(b=>new T.Vector3().setFromMatrixPosition(b.matrixWorld));
  const jointByName=Object.fromEntries(bones.map((b,i)=>[b.name,joints[i]]));
  const colorMap=atlas(source.material.map),emission=atlas(source.material.emissiveMap);
  const eyeLight=new T.Color(0xffce64).multiplyScalar(1.25).toArray();
  const colors=new Float32Array(pos.count*3),light=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    colorMap(uv.getX(i),uv.getY(i),i*3,colors);
    emission(uv.getX(i),uv.getY(i),i*3,light);
  }
  const trisByJoint=new Map(),hiltIndices=[];
  const original=g.index.array;
  for(let i=0;i<original.length;i+=3){
    const a=original[i],b=original[i+1],c=original[i+2],name=bones[skin.getX(a)].name;
    if(!trisByJoint.has(name))trisByJoint.set(name,[]);
    trisByJoint.get(name).push(a,b,c);
    // The white right backpack grip is a separate casting inside the authored chest mesh.
    if(name==='Chest'&&a>=8036&&a<8806&&pos.getX(a)<0)hiltIndices.push(a,b,c);
  }

  function geometry(sets,origin,glowing=false,headOptics=false){
    const p=[],n=[],t=[],u=[],c=[],index=[],point=new T.Vector3(),normal=new T.Vector3(),tan=new T.Vector3();
    const sampleLight=[0,0,0],tangents=attributes.tangent;
    const greenCamera=(red,green)=>green>.21 && green>red*1.15;
    for(const {ids,matrix,adjust} of sets){
      if(!ids?.length)continue;
      const normals=new T.Matrix3().getNormalMatrix(matrix),linear=new T.Matrix3().setFromMatrix4(matrix),seen=new Map();
      for(let i=0;i<ids.length;i+=3){
        const x=ids[i],y=ids[i+1],z=ids[i+2];
        const lens=headOptics && eyeVertices.has(x) && eyeVertices.has(y) && eyeVertices.has(z);
        if(glowing && !lens){
          emission((uv.getX(x)+uv.getX(y)+uv.getX(z))/3,(uv.getY(x)+uv.getY(y)+uv.getY(z))/3,0,sampleLight);
          if(headOptics){
            if(!greenCamera(sampleLight[0],sampleLight[1]) &&
              !greenCamera(light[x*3],light[x*3+1]) && !greenCamera(light[y*3],light[y*3+1]) &&
              !greenCamera(light[z*3],light[z*3+1]))continue;
          }else{
            const brightest=Math.max(...sampleLight,light[x*3],light[y*3],light[z*3],light[x*3+1],light[y*3+1],light[z*3+1]);
            if(brightest<.21)continue;
          }
        }
        for(let k=0;k<3;k++){
          const j=ids[i+k];
          let dst=seen.get(j);
          if(dst===undefined){
            dst=p.length/3;seen.set(j,dst);
            point.fromBufferAttribute(pos,j).applyMatrix4(matrix);if(adjust)adjust(point);
            normal.fromBufferAttribute(norm,j).applyMatrix3(normals).normalize();
            if(glowing)point.addScaledVector(normal,.00020);
            p.push(point.x-origin.x,point.y-origin.y,point.z-origin.z);n.push(normal.x,normal.y,normal.z);
            u.push(uv.getX(j),uv.getY(j));
            if(tangents){
              tan.fromBufferAttribute(tangents,j).applyMatrix3(linear);
              tan.addScaledVector(normal,-tan.dot(normal)).normalize();t.push(tan.x,tan.y,tan.z,tangents.getW(j));
            }
            const off=j*3;
            // Fallback colors also render in a native vertex-painted mesh without the optional PBR finish.
            if(lens)c.push(...eyeLight);
            else for(let h=0;h<3;h++)c.push(glowing?light[off+h]*(.40+colors[off+h]):colors[off+h]);
          }
          index.push(dst);
        }
      }
    }
    if(!index.length)return null;
    const out=new T.BufferGeometry();
    for(const [name,ar,sz] of [['position',p,3],['normal',n,3],['uv',u,2],['color',c,3],['tangent',t,4]]){
      if(ar.length)out.setAttribute(name,new T.Float32BufferAttribute(ar,sz));
    }
    out.setIndex(index);out.computeBoundingBox();out.computeBoundingSphere();return out;
  }

  let equipment;
  function forDefinition(def){
    const t=pivots(T,def),src=jointByName,sets=Object.fromEntries(Object.keys(def.parts).map(n=>[n,[]]));
    const v=(...xyz)=>new T.Vector3(...xyz),zero=v(),up=v(0,1,0),forward=v(0,0,1);
    const add=(part,joint,matrix)=>sets[part].push({ids:trisByJoint.get(joint),matrix});
    const torso=fitSegment(T,src.Chest,src.Head,t.torso,t.head);
    add('hips','Hip',fitSegment(T,src.Hip,src.Chest,t.hips,t.torso));add('torso','Chest',torso);
    const head=rigid(T,src.Head,t.head);
    add('head','Neck',head);add('head','Head',head);
    for(const [side,s] of [['Left',1],['Right',-1]]){
      const suffix=side[0],upper='uArm'+suffix,fore='fArm'+suffix,thigh='thigh'+suffix,shin='shin'+suffix;
      const arm=src[side+'UpperArm'],elbow=src[side+'LowerArm'],wrist=src[side+'Hand'];
      // The reference right 'hand' is its weapon mount. handL is actually the shield hinge.
      // Its second saber lives on a mirrored fist socket beneath fArmL.
      const grip=wrist.clone().add(v(-s*.2312,-.6165,.9120));
      const destGrip=s<0?t.hand:t[fore].clone().add(t.hand.clone().sub(t.fArmR));
      const upperMatrix=fitSegment(T,arm,elbow,t[upper],t[fore]);
      add(upper,side+'Shoulder',upperMatrix);add(upper,side+'UpperArm',upperMatrix);
      add(fore,side+'LowerArm',fitSegment(T,elbow,grip,t[fore],destGrip));
      const originalAxis=v(-s*.099706,.302455,.947934).normalize();
      const bladeAxis=s<0?forward:v(0,-Math.sin(1.2),Math.cos(1.2));
      const gripRotation=new T.Quaternion().setFromUnitVectors(originalAxis,bladeAxis);
      add(s<0?'hand':fore,side+'Hand',rigid(T,grip,destGrip,gripRotation));
      const top=src[side+'UpperLeg'],knee=src[side+'LowerLeg'],sole=src[side+'Foot'].clone();sole.y=0;
      const ground=t[shin].clone();ground.y=0;
      add(thigh,side+'UpperLeg',fitSegment(T,top,knee,t[thigh],t[shin]));
      const greave=fitSegment(T,knee,sole,t[shin],ground);
      add(shin,side+'LowerLeg',greave);
      // Keep the fitted boot in its bind position, with an independent hinge
      // at the authored ankle height on the straightened lower-leg axis.
      const foot='foot'+suffix, ankle=t[shin].clone();
      ankle.y=src[side+'Foot'].clone().applyMatrix4(greave).y;
      t[foot]=ankle;
      def.parts[foot]={parent:shin,pivot:[0,(ankle.y-t[shin].y)/def.scale,0],model:null};
      sets[foot]=[];
      add(foot,side+'Foot',greave);
    }
    // Use the actual shield's long edge and outward skin normal to align its grip to the reference hinge.
    const face=v(.982,-.145,.121).normalize(),long=v(.184,.878,-.441).normalize();
    const breadth=v().crossVectors(face,long).normalize();long.crossVectors(breadth,face).normalize();
    const shieldBasis=new T.Matrix3().set(face.x,face.y,face.z,long.x,long.y,long.z,breadth.x,breadth.y,breadth.z).multiplyScalar(.174);
    const shieldMount=t.handL.clone().add(v(-.05,-.25,.015));
    add('handL','Shield',translation(T,src.Shield,shieldMount,shieldBasis));
    const result={};
    for(const part of Object.keys(sets))result[part]={
      solid:geometry(sets[part],t[part]),
      glow:part==='head'||part==='torso'?geometry(sets[part],t[part],true,part==='head'):null
    };
    if(!equipment){
      const m=source.material.clone();m.vertexColors=false;
      const sBore=v(0,-.8264,.5631).normalize(),sx=v(1,0,0),sy=v().crossVectors(sBore,sx).normalize();
      const barrelOffset=v(-.0031,-5.489,5.14985),longScale=1.45/barrelOffset.dot(sBore);
      const barrelMatrix=new T.Matrix3().set(size,0,0,0,size*sy.y,size*sy.z,0,longScale*sBore.y,longScale*sBore.z);
      const rifle=geometry([{ids:trisByJoint.get('BeamRifle'),matrix:translation(T,src.BeamRifle,zero,barrelMatrix),
        adjust(p){const u=T.MathUtils.smoothstep(p.z,.10,.83);p.x-=u*barrelOffset.x*size;p.y+=u*(.05-size*barrelOffset.dot(sy));}}],zero);
      rifle.name='RX-78 beam rifle';
      const handleAxis=v(-.274,.962,0).normalize(),handleCenter=v(-2.04,16.56,-1.386);
      const handle=geometry([{ids:hiltIndices,matrix:rigid(T,handleCenter,zero,new T.Quaternion().setFromUnitVectors(handleAxis,forward),.30/1.42)}],zero);
      handle.name='RX-78 detachable beam saber hilt';
      equipment={rifle:{solid:rifle,glow:null,material:m},hilt:{solid:handle,glow:null,material:m}};
    }
    return result;
  }
  // Weapon construction follows the rig in native Hero, so its fitted equipment is populated in time.
  forDefinition.equipment=part=>equipment?.[part]??null;
  forDefinition.applyPaint=rig=>{
    const target=rig.solidMat,m=source.material;
    target.vertexColors=false;target.map=m.map;target.normalMap=m.normalMap;target.normalScale.copy(m.normalScale);
    target.metalnessMap=m.metalnessMap;target.roughnessMap=m.roughnessMap;target.metalness=m.metalness;target.roughness=m.roughness;
    target.side=m.side;target.alphaTest=m.alphaTest;target.needsUpdate=true;
    // rig.setFlash still drives the armor flash. The lenses use the separate glow mesh.
  };
  return forDefinition;
}

export async function loadRxArmor(THREE){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const {scene}=await loader.loadAsync(sourceURL.href);
  scene.updateMatrixWorld(true);
  const armor=scene.getObjectByName('GundamArmor');
  if(!armor?.isSkinnedMesh)throw new Error('RX-78 armor and its rigid bind skeleton could not be loaded');
  return assemble(THREE,armor);
}
