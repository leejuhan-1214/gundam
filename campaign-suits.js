import { pressedArmorPaint } from './zeon-coating.js';
// Original articulated MS-14, YMS-15 and MSM-07 exteriors, built from armor cross-sections.
const libraries=new WeakMap();
let surfaceBake;
export async function loadSurfaceBake() {
  const url=new URL('./assets/zeon-surface.bin',import.meta.url);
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
  gelgoog:{name:'MS-14A Gelgoog',armor:0x8d9878,plate:0xa4b290,torso:0x65735c,trim:0xc6ceaa},
  'char-gelgoog':{name:'MS-14S Gelgoog Commander',armor:0xcd666b,plate:0xe98486,torso:0x863c48,trim:0xeab3a1},
  gyan:{name:'YMS-15 Gyan',armor:0xa2acbf,plate:0xc2cee0,torso:0x524992,trim:0xe1e5ef},
  zgok:{name:'MSM-07 Z’Gok',armor:0x394d67,plate:0x9caebf,torso:0x333e61,trim:0xc4d2ca},
  'char-zgok':{name:'MSM-07S Z’Gok Commander',armor:0x964451,plate:0xd97c72,torso:0x454451,trim:0xf1b5a1},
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
const black=0x20252a,gunmetal=0x363d43,metal=0x69727c,edge=0x8994a0,brass=0xc5a26a,rose=0xff448e;
const face=[Math.PI/2,0,0],side=[0,0,Math.PI/2];

function build(T,lib,kind) {
  const palette=profiles[kind],{armor,plate,torso,trim}=palette;
  const sea=kind.includes('zgok'),knight=kind==='gyan',pig=kind.includes('gelgoog');
  const parts=new Map();
  function joint(name,parent,xyz){
    const g=new T.Group();g.name=name;g.position.fromArray(xyz);const paint=lib.components();
    parts.set(name,{g,parent,paint});return paint;
  }
  const violet=0x494189,slate=0x687387,navy=0x283549,gold=0xe1aa39;
  const mirror=(outline,s)=>outline.map(([x,y])=>[s*x,y]);
  const stencil=(p,x,y,z,s=1)=>{
    for(let i=0;i<2;i++)p.box(trim,[x+i*.17*s,y,z],[.082*s,.30*s,.014],[0,0,-.35]);
  };
  const hip=joint('Hip',null,[0,9.2,0]);
  hip.hull(black,[0,.14,0],[[-1.12,.80,.72],[-.69,1.52,.97],[.38,1.55,.97],[.72,1.23,.79]],2.55);
  if(sea){
    hip.hull(armor,[0,-.14,.01],[[-1.63,.26,.56,.29],[-1.17,.63,.77,.18],[-.06,1.47,1.09],[.53,1.66,1.09],[.81,1.21,.85]],2.65);
    hip.plate(armor,[0,-.02,1.01],[[-.67,.52],[.67,.52],[.36,-.77],[0,-1.41],[-.36,-.77]],.09);
    hip.disk(metal,[0,.26,1.19],.27,.09,face);hip.disk(torso,[0,.26,1.246],.20,.035,face);
  }else if(knight){
    hip.hull(plate,[0,.01,0],[[-.33,1.76,1.05],[-.19,1.83,1.09],[.31,1.72,.99],[.46,1.53,.88]],2.3);
    hip.plate(slate,[0,.10,1.06],[[-.28,.27],[.28,.27],[.43,-.17],[.27,-.38],[-.27,-.38],[-.43,-.17]],.13);
    for(const s of [-1,1]){
      hip.hull(violet,[s*.88,-.94,.69],[[-1.06,.79,.41,.24,s*.24],[-.87,.87,.46,.21,s*.18],[.40,.66,.34],[.61,.49,.23]],3.6,[.15,0,s*.055]);
      hip.hull(torso,[s*1.61,-.80,-.20],[[-1.17,.55,.88,0,s*.32],[-.93,.67,1.02,0,s*.27],[.37,.42,.82],[.54,.34,.62]],3);
      hip.hull(torso,[s*.80,-.92,-.78],[[-1.01,.78,.42,-.20],[.57,.66,.29]],3);
    }
  }else{
    hip.hull(torso,[0,-.59,-.14],[[-1.65,1.91,1.28],[-1.47,2.06,1.46],[-.75,1.96,1.34],[.37,1.69,1.00],[.71,1.46,.88]],2.20);
    for(const s of [-1,1]){
      hip.hull(torso,[s*.98,-.71,.82],[[-1.17,.85,.44,.39,s*.14],[-.98,.92,.49,.30,s*.11],[.36,.73,.38],[.62,.57,.24]],2.7,[.13,s*.18,0]);
      hip.hull(armor,[s*1.56,-.91,.03],[[-1.17,.53,.89,0,s*.35],[-.95,.70,1.09,0,s*.24],[.60,.43,.76],[.87,.29,.54]],2.25);
      hip.curve(0x694650,[[s*.98,-.26,1.25],[s*1.20,-.91,1.42],[s*1.34,-1.48,1.57]],.021);
    }
    hip.hull(torso,[0,-.55,1.17],[[-1.27,.16,.18,.28],[-.82,.49,.31,.20],[.46,.51,.25],[.65,.36,.15]],3.45);
  }
  const chest=joint('Chest','Hip',[0,1.26,0]);
  if(sea){
    chest.hull(torso,[0,.42,0],[[-1.20,1.12,.86],[-.81,1.34,1.00],[.19,1.60,1.16],[.73,1.47,1.06]],2.45);
    chest.hull(plate,[0,1.95,0],[[-1.85,1.37,1.14],[-1.45,2.00,1.44],[-.38,2.57,1.71],[.64,2.80,1.74],[1.06,2.59,1.63],[1.13,2.48,1.55]],2.12);
    chest.plate(plate,[0,.90,1.47],[[-1.63,.91],[0,1.29],[1.63,.91],[1.25,-.37],[0,-.91],[-1.25,-.37]],.12,.068,[.18,0,0]);
    chest.plate(trim,[0,1.97,1.67],[[-.19,.19],[.19,.19],[.28,0],[.10,-.22],[-.10,-.22],[-.28,0]],.11,.022);
    for(const s of [-1,1]){
      // Angled cooling gills and twin forward torpedo tubes sit below the visor.
      const at=[s*1.41,2.04,1.51],angle=[.03,s*.48,-s*.36];
      chest.plate(torso,at,[[-.75,.31],[.65,.28],[.86,.08],[.54,-.35],[-.66,-.21]],.09,.045,angle);
      for(let i=0;i<3;i++)chest.box(black,[s*(1.35+.057*i),2.21-.14*i,1.66],[1.04-.13*i,.044,.085],angle);
      chest.disk(torso,[s*1.67,2.91,1.37],.365,.14,[1.20,s*.40,s*.12]);
      chest.disk(black,[s*1.67,2.96,1.445],.264,.08,[1.20,s*.40,s*.12]);
      chest.hull(armor,[s*1.03,1.56,-1.44],[[-1.07,.59,.56],[-.88,.71,.68],[1.48,.73,.70],[1.80,.64,.61],[2.02,.39,.37],[2.10,.08,.09]],2.08);
      chest.hull(torso,[s*1.03,1.49,-1.44],[[.43,.739,.712],[.54,.739,.712]],2.08);
      chest.disk(gunmetal,[s*1.03,.42,-1.44],.54,.14);chest.disk(black,[s*1.03,.345,-1.44],.40,.05);
    }
  }else if(knight){
    chest.hull(slate,[0,.69,.01],[[-.81,1.17,.76],[-.55,1.40,.96],[.78,1.54,1.08],[1.15,1.31,.88]],2.80);
    chest.hull(plate,[0,.05,0],[[-.51,1.44,.96],[-.36,1.57,1.09],[.43,1.64,1.16],[.70,1.46,1.03]],2.6);
    chest.hull(torso,[0,1.9,.02],[[-1.19,1.39,.96],[-.87,1.81,1.20],[.68,2.09,1.12],[1.05,1.67,.92]],3.45);
    for(const s of [-1,1]){
      chest.plate(torso,[0,1.93,1.08],mirror([[.12,.86],[1.63,.75],[1.95,.35],[1.57,-.78],[.45,-.94]],s),.18,.058,[0,s*.06,0]);
      chest.curve(0x8076b1,[[s*.38,1.12,1.25],[s*.84,1.12,1.29],[s*1.51,1.20,1.27]],.022);
    }
    chest.plate(plate,[0,1.14,1.18],[[0,.69],[.26,-.44],[-.26,-.44]],.22,.025);
    chest.hull(slate,[0,2.98,0],[[0,1.13,.80],[.15,1.28,.88],[.31,1.16,.80],[.35,1.02,.73]],2.08);
  }else{
    chest.hull(torso,[0,1.56,.02],[[-1.73,1.20,.87],[-1.33,1.55,1.09],[-.28,1.70,1.26],[.70,2.00,1.26],[1.19,2.19,1.16],[1.49,1.63,.93]],2.86);
    chest.hull(torso,[0,.18,.09],[[-.65,1.38,.91],[-.49,1.60,1.04],[.30,1.56,1.08],[.58,1.38,.99]],3.02);
    for(const s of [-1,1]){
      chest.plate(torso,[0,2.09,1.085],mirror([[.38,.66],[1.40,.78],[1.78,.38],[1.49,-.49],[.52,-.71]],s),.18,.064,[0,s*.065,0]);
      chest.plate(black,[s*1.24,2.61,1.31],[[-.46,.105],[.49,.105],[.41,-.11],[-.41,-.11]],.018,.015,[0,s*.12,0]);
      for(let i=0;i<3;i++)chest.box(metal,[s*(1.06+i*.165),2.61,1.34],[.041,.135,.025],[0,0,-s*.20]);
    }
    chest.plate(torso,[0,1.33,1.09],[[-.51,.51],[.51,.51],[.50,-.47],[.29,-.64],[-.29,-.64],[-.50,-.47]],.21,.057);
  }
  if(!sea){
    chest.hull(gunmetal,[0,1.71,-1.08],[[-1.2,.87,.44],[-.81,1.17,.66],[.78,1.17,.63],[1.05,.91,.47]],3.30);
    for(const s of [-1,1]){chest.hull(slate,[s*.72,.70,-1.49],[[-.63,.50,.55],[-.51,.54,.58],[.12,.37,.43],[.37,.31,.35]],2);chest.disk(black,[s*.72,.045,-1.49],.402,.075);}
  }
  const head=joint('Head','Chest',sea?[0,3.16,0]:[0,3.06,0]);
  const eye=joint('MonoEyeScanner','Head',sea?[0,.10,0]:[0,1.01,0]);
  let lensDepth;
  if(sea){
    // The band turns within an armored slot running around the front of the dome.
    head.hull(black,[0,0,0],[[-.14,2.50,1.59,.07],[.07,2.47,1.62,.075],[.29,2.33,1.55,.075]],2.1);
    head.hull(plate,[0,0,0],[[.24,2.45,1.66,.07],[.33,2.44,1.64,.07],[.63,2.22,1.48,.04],[.93,1.80,1.18],[1.14,1.26,.91],[1.23,.73,.57],[1.25,.22,.20]],2.1);
    for(const s of [-1,1]){
      head.bar(plate,[s*1.28,-.11,1.49],[s*1.14,.29,1.49],.075);head.bar(plate,[s*2.04,-.11,1.04],[s*1.93,.29,1.08],.077);
      for(const [x,y,z] of [[.64,1.165,.57],[1.52,.88,.64],[1.33,.94,-.70]]){
        const normal=new T.Vector3(s*x*.25,1,z*.37).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal);
        const socket=lib.components();socket.disk(torso,[s*x,y,z],.238,.105);socket.disk(black,[s*x+normal.x*.064,y+.060,z+normal.z*.064],.171,.043);
        for(const piece of socket.base){piece.q=q;head.base.push(piece);}
      }
    }
    lensDepth=1.74;
  }else if(knight){
    head.hull(plate,[0,0,0],[[-.12,.37,.42],[.12,.51,.60],[.40,.69,.73],[.76,.82,.82],[1.15,.89,.87],[1.39,.80,.81],[1.64,.60,.65],[1.96,.29,.36],[2.06,.10,.15]],2.29);
    head.plate(black,[0,.83,.78],[[-.08,.31],[.09,.31],[.074,-.48],[0,-.74],[-.064,-.50]],.073,.012);
    head.ell(black,[0,1.04,.67],[.83,.122,.22]);
    head.hull(plate,[0,2.01,0],[[-.17,.22,.27],[.05,.18,.20],[.92,.056,.075],[1.15,.018,.025]],2.1);
    for(const s of [-1,1])head.curve(slate,[[s*.65,.55,.47],[s*.57,.37,.52],[s*.43,.14,.53]],.026);
    lensDepth=.912;
  }else{
    head.hull(armor,[0,0,0],[[.01,.62,.58],[.30,.82,.85],[.73,1.0,.95],[.94,.95,.90]],2.31);
    head.hull(black,[0,0,0],[[.81,1.01,.94],[1.04,1.037,.979],[1.21,1.0,.93]],2.04);
    head.hull(plate,[0,0,0],[[1.17,1.12,1.02],[1.28,1.13,1.055],[1.49,1.02,1.0],[1.76,.79,.77],[1.93,.43,.48],[1.98,.17,.23]],2.13);
    head.hull(armor,[0,.10,.69],[[.02,.43,.49],[.19,.51,.68,.09],[.46,.63,.74,.13],[.60,.52,.65,.08]],3.01);
    for(const s of [-1,1]){
      head.disk(gunmetal,[s*.235,.49,1.53],.142,.095,face);head.disk(black,[s*.235,.49,1.59],.094,.03,face);
      head.plate(armor,[s*.88,.86,-.012],mirror([[-.12,-.25],[.23,-.42],[.56,.16],[.54,.83],[.41,.90],[.15,.34]],s),.25,.042,[0,s*.38,0]);
    }
    if(kind==='char-gelgoog')head.blade(plate,[[0,1.67,.16,.13,.19],[0,2.13,.12,.13,.14],[0,2.72,.01,.056,.065],[0,2.82,-.012,.012,.016]]);
    lensDepth=1.025;
  }
  eye.disk(gunmetal,[0,0,lensDepth-.035],sea?.245:.192,.085,face);
  eye.ell(0xff4490,[0,0,lensDepth+.029],sea?[.184,.158,.067]:[.139,.124,.052],undefined,true);
  eye.ell(0xffbdd8,[-.026,.028,lensDepth+.077],[.044,.043,.019],undefined,true);
  for(const [prefix,s] of [['L',1],['R',-1]]){
    const thigh=joint(prefix+'Thigh','Hip',[s*(sea?1.29:1.05),-.20,.02]);
    thigh.ell(black,[0,-.16,0],[.62,.61,.64]);
    if(sea){
      thigh.hull(black,[0,-1.73,0],[[-1.48,.59,.67],[.01,.77,.76],[1.47,.57,.64]],2.1);
      for(let k=0;k<3;k++)thigh.hull(torso,[0,-.89-k*.96,0],[[-.47,.67,.70],[-.31,.81,.83],[.31,.84,.84],[.46,.72,.72]],2.20);
    }else{
      thigh.hull(knight?torso:plate,[0,0,0],[[-3.38,.50,.59,.08],[-3.06,.70,.73,.08],[-1.52,.86,.85],[-.73,.84,.80],[-.37,.59,.64]],knight?2.44:2.64);
      if(!knight)thigh.curve(armor,[[s*.57,-1.18,.60],[s*.65,-1.92,.58],[s*.48,-2.71,.58]],.027);
    }
    const shin=joint(prefix+'Shin',prefix+'Thigh',[s*.16,-3.65,.12]);
    shin.disk(gunmetal,[0,0,0],.49,1.39,side);shin.disk(metal,[s*.70,0,.02],.305,.097,side);
    if(sea){
      shin.hull(armor,[0,0,0],[[-3.95,1.11,1.03,-.07],[-3.77,1.29,1.17,-.07],[-3.25,1.31,1.23,-.12],[-1.66,1.23,1.23,-.16],[-.68,1.05,1.0,-.04],[-.39,.81,.82]],2.35);
      shin.hull(armor,[s*.63,-1.59,-.04],[[-1.60,.36,.82,-.07],[-1.23,.57,.96,-.13],[-.34,.53,.88],[.79,.28,.56],[1.18,.14,.38]],2.38);
      shin.plate(armor,[0,-.04,.48],[[-.57,-1.20],[-.63,-.22],[-.42,.64],[0,1.09],[.42,.64],[.63,-.22],[.57,-1.20]],.36,.109,[-.16,0,0]);
      shin.hull(torso,[0,0,0],[[-3.56,1.296,1.19,-.08],[-3.47,1.304,1.204,-.09]],2.35);
      for(const d of [-1,1])shin.disk(metal,[d*1.16,-2.75,-.18],.26,.17,side);
    }else if(knight){
      shin.hull(plate,[0,0,0],[[-4.03,1.21,1.21,-.08],[-3.88,1.30,1.32,-.09],[-3.49,1.06,1.15,-.04],[-2.45,.78,.89],[-1.37,.75,.81],[-.50,.89,.89,.04],[-.19,.80,.77,.04]],2.1);
      shin.hull(plate,[0,-.12,.32],[[-1.09,.64,.42],[.07,.77,.65,.04],[.72,.62,.49],[1.10,.18,.30]],2.15);
      shin.ell(torso,[0,-.05,.88],[.48,.59,.22]);shin.ell(violet,[0,.01,1.01],[.41,.49,.14]);
      shin.curve(slate,[[s*.57,-1.32,.57],[s*.57,-2.25,.63],[s*.72,-3.39,.76]],.027);
      shin.disk(gunmetal,[0,-3.86,-1.12],.346,.20,[1.97,0,0]);
    }else{
      shin.hull(armor,[0,0,0],[[-4.03,1.20,1.15,-.14],[-3.84,1.37,1.32,-.17],[-3.19,1.34,1.41,-.21],[-2.11,1.19,1.33,-.17],[-1.14,.96,1.05,-.11],[-.47,.67,.74],[.11,.64,.69]],2.32);
      shin.plate(plate,[0,-.05,.66],[[-.43,-.47],[-.48,.11],[-.31,.76],[0,.96],[.33,.76],[.49,.11],[.46,-.47]],.23,.075,[-.19,0,0]);
      shin.plate(torso,[0,.04,1.07],[[-.26,.39],[.26,.39],[.285,.10],[.18,-.23],[-.18,-.23],[-.285,.10]],.035,.026,[-.20,0,0]);
      shin.curve(torso,[[s*.32,-.83,.82],[s*.62,-1.64,.88],[s*.82,-2.35,.97],[s*.92,-3.16,.96]],.033);
      shin.hull(torso,[0,-3.54,-.97],[[-.37,.71,.50],[.21,.60,.48]],2.12);
    }
    const foot=joint(prefix+'Foot',prefix+'Shin',[s*.15,-4.15,-.12]);
    foot.hull(black,[0,0,0],[[-1.20,.91,1.44,.46],[-1.08,1.08,1.64,.50],[-.77,1.08,1.65,.50],[-.67,.96,1.52,.49]],sea?2.55:3.02);
    foot.hull(sea?armor:knight?torso:gunmetal,[0,0,0],[[-.81,1.065,1.63,.51],[-.61,1.09,1.66,.50],[-.36,.99,1.43,.39],[-.11,.88,1.02,.27],[.14,.63,.57,.08]],sea?2.42:3.10);
    if(knight)foot.hull(violet,[0,-.43,.63],[[-.22,1.04,1.54,.10],[-.11,1.09,1.51,.13],[.34,.82,.98]],3.1);
    else foot.curve(sea?torso:metal,[[-.80,-.72,1.79],[-.36,-.72,2.07],[.34,-.72,2.07],[.80,-.72,1.79]],.025);
    const arm=joint(prefix+'Arm','Chest',[s*(sea?2.43:2.18),sea?2.53:2.65,0]);
    arm.ell(gunmetal,[s*.12,-.11,0],[.71,.69,.70]);
    if(sea){
      for(let k=0;k<3;k++)arm.hull(torso,[s*.19,-.56-k*.73,0],[[-.36,.67,.74],[-.23,.82,.86],[.23,.83,.88],[.41,.69,.73]],2.2);
    }else if(knight){
      arm.hull(slate,[s*.26,-.10,0],[[-.68,.95,.89],[-.53,1.04,1.01],[-.42,1.04,.99]],2);
      arm.hull(plate,[s*.26,0,0],[[-.58,.94,.96],[-.37,1.13,1.05],[.04,1.20,1.13],[.47,1.07,1.00],[.79,.79,.75],[1.00,.39,.40],[1.035,.12,.14]],2.08);
      arm.hull(plate,[s*.16,-1.37,0],[[-.80,.51,.56],[-.61,.69,.69],[.38,.72,.70],[.66,.55,.58]],2.60);
    }else{
      arm.hull(armor,[s*.24,-.04,0],[[-.69,1.05,1.07],[-.53,1.24,1.17],[.14,1.34,1.21],[.47,1.21,1.14],[.72,.95,.88],[.82,.61,.66]],3.15,[0,0,-s*.08]);
      // The shoulder continues straight into the wing, seen clearly in profile.
      arm.plate(plate,[s*.29,-.01,-.54],mirror([[.30,-.52],[1.22,-.63],[1.56,.12],[1.73,1.43],[1.60,1.54],[1.02,.81],[.27,.56]],s),.98,.103,[0,s*.11,0]);
      arm.hull(plate,[s*.12,-1.43,0],[[-.81,.53,.52],[-.66,.65,.67],[.38,.68,.66],[.66,.55,.57]],3.1);
    }
    const fore=joint(prefix+'Forearm',prefix+'Arm',[s*.24,-2.45,.04]);
    fore.disk(gunmetal,[0,.01,0],.45,1.20,side);
    if(sea){
      fore.hull(armor,[0,0,0],[[-2.39,.62,.63],[-2.21,.86,.87],[-1.83,.98,.98],[-.61,.98,1.00],[-.16,.86,.88],[.12,.66,.71]],2.35);
      fore.plate(armor,[s*.58,-.53,-.31],mirror([[-.05,-.80],[.30,-1.07],[.54,-.82],[.58,.58],[.43,1.43],[.34,1.54],[.15,.65]],s),.56,.054,[0,0,-s*.05]);
      fore.hull(torso,[0,-2.18,0],[[-.10,.83,.85],[.025,.86,.87]],2.28);
    }else{
      fore.hull(slate,[0,-.10,0],[[-1.69,.45,.46],[-1.49,.64,.60],[-.03,.64,.64],[.12,.51,.55]],2.7);
      fore.hull(knight?plate:armor,[0,-.25,-.03],[[-1.83,.51,.56,.08],[-1.66,.68,.72,.09],[-.65,.84,.80],[-.07,.75,.67],[.22,.55,.51]],knight?2.70:3.21);
      fore.plate(knight?plate:armor,[0,-.80,.52],[[-.52,.36],[.03,.61],[.53,.36],[.43,-.69],[.16,-.89],[-.42,-.62]],.19,.06);
      fore.disk(metal,[s*.65,.01,-.09],.29,.115,side);
    }
    const hand=joint(prefix+'Hand',prefix+'Forearm',[0,sea?-2.31:-2.09,.14]);
    if(sea){
      hand.hull(metal,[0,-.13,0],[[-.42,.57,.58],[-.29,.69,.70],[.12,.68,.68],[.25,.51,.56]],2.12);
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3+.35,dx=Math.sin(a),dz=Math.cos(a);
        // Claw cross-sections follow the curved sweep in their own radial planes.
        const claw=lib.components();claw.blade(0xd1d7cd,[[0,-2.47,.24,.016,.018],[0,-1.93,.66,.105,.15],[0,-1.36,.84,.17,.22],[0,-.87,.83,.24,.245],[0,-.39,.60,.235,.18],[0,-.24,.54,.17,.12]]);
        const f=claw.base[0];f.rot=[0,a,0];hand.base.push(f);
        hand.ell(gunmetal,[dx*.49,-.36,dz*.49],[.216,.175,.205]);
      }
      hand.disk(black,[0,-.52,0],.36,.18);hand.disk(gunmetal,[0,-.63,0],.25,.10);hand.disk(0xff8676,[0,-.696,0],.136,.035,undefined,true);
    }else{
      hand.disk(black,[0,.09,0],.36,.30);hand.hull(gunmetal,[0,-.20,.01],[[-.46,.41,.33],[-.35,.48,.38],[.16,.45,.36],[.30,.32,.28]],3.6);
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.195;hand.box(metal,[x,-.31,.36],[.158,.23,.15],[-.13,0,0]);
        hand.box(gunmetal,[x,-.54,.31],[.17,.24,.19],[.31,0,0]);hand.box(gunmetal,[x,-.63,.16],[.15,.13,.19],[.19,0,0]);
      }
      hand.ell(metal,[-s*.37,-.31,.32],[.145,.27,.155],[.42,0,s*.16]);
    }
  }
  const gun=joint('Gun','RHand',[0,-.39,.18]);
  if(knight){
    gun.bar(gunmetal,[0,-.04,-.75],[0,0,.94],.158);
    for(let i=0;i<4;i++)gun.disk(brass,[0,-.015,-.58+i*.30],.16,.075,face);
    gun.disk(gold,[0,0,.84],.43,.18,face);gun.disk(brass,[0,0,.99],.26,.18,face);
    gun.bar(0xffdb51,[0,0,1.07],[0,.36,6.7],.145,true,true);gun.bar(0xffffbe,[0,.014,1.11],[0,.33,6.52],.067,true,true);
    const sh=parts.get('LForearm').paint,cx=.76,cy=-.74,mul=2.18;
    sh.disk(gunmetal,[cx,cy,.65],mul,.34,face);sh.disk(0x823f46,[cx,cy,1.10],mul*1.09,.69,face);
    const shroud=lib.components();shroud.hull(0xb1504d,[0,0,0],[[-.35,2.36,2.36],[-.22,2.39,2.39],[.24,2.25,2.25],[.43,2.15,2.15]],2);
    const shell=shroud.base[0];shell.at=[cx,cy,1.53];shell.rot=face;sh.base.push(shell);
    sh.ell(gold,[cx,cy,1.83],[2.17,2.17,.56]);sh.ring(brass,[cx,cy,1.91],2.095,.065);
    for(let i=0;i<16;i++){
      const a=(i+.5)*tau/16,dx=Math.cos(a),dy=Math.sin(a);
      sh.bar(0x74363c,[cx+2.29*dx,cy+2.29*dy,1.16],[cx+2.18*dx,cy+2.18*dy,1.84],.060);
      const x=cx+1.67*dx,y=cy+1.67*dy;
      sh.disk(0xc38e2b,[x,y,2.170],.237,.107,face);sh.disk(0x573d29,[x,y,2.231],.172,.033,face);
      sh.disk(0x805236,[x,y,2.25],.100,.023,face);
    }
    sh.ell(0xf1be4a,[cx,cy,2.29],[.72,.72,.36]);sh.disk(brass,[cx,cy,2.59],.29,.10,face);
  }else if(pig){
    gun.plate(gunmetal,[-.20,.05,1.0],[[-.23,.06],[.34,.20],[.26,-.47],[.09,-.58],[-.10,-.53]],.30,.034,[0,1.57,0]);
    gun.hull(gunmetal,[0,.27,.72],[[-.32,.255,1.43],[-.21,.34,1.63],[.21,.35,1.62],[.36,.25,1.46]],3.6);
    gun.hull(black,[0,.19,-1.04],[[-.42,.23,.64],[-.21,.30,.80],[.29,.28,.77]],3.4,[-.12,0,0]);
    gun.bar(gunmetal,[0,.26,1.95],[0,.26,5.47],.169);gun.bar(metal,[0,.26,2.05],[0,.26,3.12],.27);
    for(let i=0;i<5;i++)gun.disk(gunmetal,[0,.26,2.20+i*.165],.275,.085,face);
    gun.bar(gunmetal,[0,.26,4.91],[0,.26,5.54],.231);gun.disk(black,[0,.26,5.552],.146,.04,face);
    gun.box(metal,[0,.67,1.42],[.22,.22,.34]);gun.bar(gunmetal,[0,.82,.79],[0,.82,1.84],.165);
    gun.disk(0xd8a464,[0,.82,1.89],.132,.06,face);
    const sh=parts.get('LForearm').paint;
    // The shield's yellow beaded edge surrounds a raised indigo almond, with the rib continuing to both tips.
    const shield=(col,at,width,length,depth)=>sh.hull(col,at,[[-length,.025,.042],[-.84*length,.45*width,.40*depth],[-.49*length,.83*width,.80*depth],[0,width,depth],[.49*length,.83*width,.83*depth],[.84*length,.44*width,.46*depth],[length,.025,.045]],2.32,[.04,.19,-.12]);
    shield(gunmetal,[.83,-.22,.79],1.40,3.34,.37);shield(gold,[.86,-.22,1.00],1.49,3.45,.37);shield(navy,[.88,-.22,1.17],1.32,3.15,.34);
    sh.hull(0x37475a,[.93,-.22,1.34],[[-2.40,.02,.04],[-1.16,.10,.13],[.06,.13,.22],[1.43,.09,.10],[2.31,.02,.04]],2.7,[.04,.16,-.12]);
    stencil(sh,.40,-1.05,1.48,.55);
    // The stored beam naginata is an unlit physical grip, clipped to the rear waist.
    hip.bar(metal,[-.88,-.72,-1.43],[1.04,.62,-1.46],.138);
    for(const [x,y] of [[-.91,-.74],[.99,.57]])hip.disk(black,[x,y,-1.46],.18,.19,[0,0,-.96]);
  }
  joint('Muzzle',knight?'LForearm':'Gun',knight?[1.086,.898,2.27]:pig?[0,.26,5.59]:[0,-.31,-.18]);
  joint('MeleeSocket',knight?'Gun':'LHand',knight?[0,.30,5.72]:sea?[0,-2.23,.33]:[0,-.57,.34]);
  const root=new T.Group();root.name=palette.name;
  for(const [name,{g,parent,paint}] of parts){
    (parent?parts.get(parent).g:root).add(g);
    const layers=[[paint.base,lib.coat],[paint.light,lib.glass]];
    for(const [shapes,mat] of layers)if(shapes.length){
      const mesh=new T.Mesh(lib.merged(shapes),mat);mesh.name=name+'Armor';mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);
    }
  }
  if(sea)root.scale.set(1.09,.96,1.02);
  root.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(root,true);
  const height=sea?16.8:knight?19.9:19.2;
  const factor=height/(bounds.max.y-bounds.min.y);root.scale.multiplyScalar(factor);root.position.y=-bounds.min.y*factor;
  return root;
}
const tau=Math.PI*2;
export function sculptedCampaignSuit(T,kind) {
  const palette=profiles[kind];if(!palette)return null;
  if(!libraries.has(T))libraries.set(T,geometryTools(T));
  const lib=libraries.get(T);
  if(!lib.templates.has(kind)){
    const template=build(T,lib,kind);applySurfaceBake(template,kind);lib.templates.set(kind,template);
  }
  const group=lib.templates.get(kind).clone(true),j={};group.traverse(o=>{if(o.isGroup)j[o.name]=o;});
  const jets=[];
  for(const sign of [-1,1]){
    const exhaust=new T.Group();exhaust.position.set(sign*(kind.includes('zgok')?1.03:.72),kind.includes('zgok')?.38:.06,kind.includes('zgok')?-1.40:-1.49);exhaust.name='BackpackExhaust';exhaust.userData.combatFx=true;
    const mesh=new T.Mesh(lib.plume,lib.emitter);mesh.rotation.z=Math.PI;mesh.position.y=-.77;mesh.userData.combatFx=true;exhaust.add(mesh);j.Chest.add(exhaust);jets.push(exhaust);
  }
  return {group,joint:j,jets,muzzle:j.Muzzle,meleeSocket:j.MeleeSocket};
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
