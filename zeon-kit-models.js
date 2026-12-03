// Authored Blender body and two functional model-kit fittings. The per-family credits travel with their binary data.
const files={zgok:'msm07-zgok.bin',gyan:'yms15-pauldron.bin',gelgoog:'ms14-shoulder.bin'};
const kits=new Map();
export function hasZeonKit(family){return kits.has(family);}
export function installZeonKit(family,bytes){
  const length=new DataView(bytes).getUint32(0,true);
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,length)));
  kits.set(family,{header,bytes,start:4+length});
}
export async function loadZeonKit(family){
  if(kits.has(family))return;
  const response=await fetch(new URL('./assets/'+files[family],import.meta.url));
  if(!response.ok)throw new Error('Model kit could not load: '+family);
  installZeonKit(family,await response.arrayBuffer());
}
function geometry(T,source,part,paint){
  const [,offset,count,indices]=part,base=source.start+offset;
  const raw=new Int16Array(source.bytes,base,count*3),snorm=new Int8Array(source.bytes,base+count*6,count*3);
  const pigments=new Uint8Array(source.bytes,base+count*9,count),positions=new Float32Array(count*3),normal=new Float32Array(count*3),colors=new Uint8Array(count*3),uv=new Float32Array(count*2);
  const palette=paint.map(v=>new T.Color(v));
  for(let i=0;i<count;i++){
    const p=i*3,c=palette[pigments[i]],x=raw[p]*.001,y=raw[p+1]*.001,z=raw[p+2]*.001;
    positions.set([x,y,z],p);normal[p]=snorm[p]/127;normal[p+1]=snorm[p+1]/127;normal[p+2]=snorm[p+2]/127;
    colors[p]=Math.round(255*c.r);colors[p+1]=Math.round(255*c.g);colors[p+2]=Math.round(255*c.b);
    uv[i*2]=.47+(x+.38*z)/7.4;uv[i*2+1]=.38+(y-.21*z)/6.8;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));
  g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(new T.BufferAttribute(new Uint16Array(source.bytes,base+count*10,indices),1));g.computeBoundingSphere();return g;
}
export function buildSourceZgok(T,lib,kind,p){
  const source=kits.get('zgok');if(!source)return null;
  const group=new T.Group(),j={};group.name=p.name;group.userData.modelSource='kxkx5150 / char_zgok.blend';group.userData.nozzlePositions=source.header.jets;
  for(const [name,parent,offset] of source.header.joints){
    const node=new T.Group();node.name=name;node.position.fromArray(offset);(j[parent]||group).add(node);j[name]=node;
  }
  const paint=[p.plate,0x18202d,0xff56a0,0x98c5bc,p.trim,p.armor,p.plate,0xb3c5cd,p.trim,p.link,p.armor];
  for(const part of source.header.parts){
    const eye=part[0]==='MonoEyeScanner';const m=new T.Mesh(geometry(T,source,part,paint),eye?lib.glass:lib.coat);
    m.name=part[0]+(eye?'Optics':'Armor');m.castShadow=m.receiveShadow=!eye;j[part[0]].add(m);
  }
  // The Blender original is static. Recessed bearings bridge the new moving joints while leaving its silhouette intact.
  function insert(parent,name,make){
    const g=new T.Group();g.name=name;parent.add(g);const pieces=lib.components();make(pieces);
    const m=new T.Mesh(lib.merged(pieces.base),lib.coat);m.castShadow=m.receiveShadow=true;m.name=name+'Armor';g.add(m);
  }
  insert(j.Chest,'Pelvic bearing',a=>a.ell(p.link,[0,-.12,-.04],[1.50,.55,1.08]));
  for(const [prefix,side] of [['R',-1],['L',1]]){
    insert(j[prefix+'Shin'],prefix+'KneeBearing',a=>a.ell(p.link,[0,.04,-.05],[.73,.70,.68]));
    insert(j[prefix+'Forearm'],prefix+'ElbowBearing',a=>a.ell(p.link,[0,.03,.00],[.68,.57,.66]));
    insert(j[prefix+'Hand'],prefix+'PalmCannon',a=>{
      const cx=side*.11,cy=-.97;a.disk(0x434c5a,[cx,cy+.13,0],.37,.23);a.disk(0x212836,[cx,cy-.02,0],.30,.11);
      a.disk(0xb16c74,[cx,cy-.085,0],.142,.042);a.disk(0xffb4a4,[cx,cy-.115,0],.066,.025);
    });
  }
  return group;
}
export function attachKitFittings(T,lib,group,family,p){
  if(family==='zgok')return;
  const source=kits.get(family);if(!source)return;
  const isGyan=family==='gyan',g=geometry(T,source,source.header.parts[0],[isGyan?0x858fbb:p.trim]);
  for(const [prefix,s] of [['L',1],['R',-1]]){
    const joint=group.getObjectByName(prefix+'Arm');if(!joint)continue;
    const socket=new T.Group();socket.name=prefix+(isGyan?'PauldronBearing':'ShoulderVent');joint.add(socket);
    const m=new T.Mesh(s>0?g:g.clone(),lib.coat);m.name=socket.name+'Armor';m.castShadow=m.receiveShadow=true;socket.add(m);
    if(isGyan){socket.position.set(s*.39,-.42,-.01);socket.rotation.x=Math.PI*.5;socket.scale.setScalar(2.42);}
    else{socket.position.set(s*.87,.55,-.85);socket.rotation.set(-.62,Math.PI+s*.32,s*.22);socket.scale.set(1.36,1.90,1.38);}
  }
}
