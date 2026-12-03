// Original articulated MS-14, YMS-15 and MSM-07 exteriors, built from armor cross-sections.
const libraries=new WeakMap();
const profiles={
  gelgoog:{name:'MS-14A Gelgoog',armor:0x859581,plate:0xa3aca0,torso:0x536155,trim:0xb8c0b2},
  'char-gelgoog':{name:'MS-14S Gelgoog Commander',armor:0xac6867,plate:0xcf8581,torso:0x663f45,trim:0xdeaaa0},
  gyan:{name:'YMS-15 Gyan',armor:0x899bc1,plate:0xb9c5d8,torso:0x58659d,trim:0xd3e1ec},
  zgok:{name:'MSM-07 Z’Gok',armor:0x648aa9,plate:0x8faac0,torso:0x36495e,trim:0xb3c7ca},
  'char-zgok':{name:'MSM-07S Z’Gok Commander',armor:0xb55f60,plate:0xd58a81,torso:0x643a43,trim:0xe1aea2},
};
function geometryTools(T) {
  const ball=new T.SphereGeometry(1,28,18), box=new T.BoxGeometry(1,1,1), pole=new T.CylinderGeometry(1,1,1,24);
  const cone=new T.ConeGeometry(1,1,24);
  const coat=new T.MeshStandardMaterial({vertexColors:true,metalness:.30,roughness:.56});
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
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(idx);g.computeVertexNormals();return g;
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
    const p=[],nor=[],col=[],idx=[];
    for(const piece of parts){
      obj.position.fromArray(piece.at);obj.scale.fromArray(piece.sz);
      if(piece.q)obj.quaternion.copy(piece.q);else obj.rotation.set(...piece.rot);
      obj.updateMatrix();nm.getNormalMatrix(obj.matrix);
      if(!paints.has(piece.color))paints.set(piece.color,new T.Color(piece.color));
      const c=paints.get(piece.color),start=p.length/3,va=piece.geo.attributes.position,na=piece.geo.attributes.normal;
      for(let i=0;i<va.count;i++){
        v.fromBufferAttribute(va,i).applyMatrix4(obj.matrix);n.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();
        p.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);
      }
      for(const k of piece.geo.index.array)idx.push(start+k);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeBoundingSphere();return g;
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
  const hip=joint('Hip',null,[0,9.2,0]);
  hip.hull(gunmetal,[0,0,0],[[-.88,1.1,.87],[-.56,1.52,1.05],[.35,1.72,1.0],[.78,1.38,.91]],2.8);
  if(sea){
    hip.hull(torso,[0,.17,0],[[-.78,1.62,1.13],[-.53,2.06,1.23],[.09,2.23,1.36],[.48,1.88,1.12]],2.6);
  }else{
    for(const s of [-1,1]){
      hip.hull(armor,[s*.89,-.38,1.0],[[-1.02,.86,.30,.30,s*.14],[-.79,.91,.35,.26],[.49,.70,.28],[.73,.51,.20]],3.3,[.08,0,s*.10]);
      hip.hull(armor,[s*1.58,-.40,-.10],[[-1.16,.49,1.00,0,s*.25],[-.87,.69,1.13,0,s*.17],[.46,.44,.84],[.70,.33,.61]],3.0);
      hip.hull(torso,[s*.77,-.40,-.90],[[-1.05,.86,.32,-.14],[.36,.73,.31]],3.2);
      hip.box(trim,[s*.85,-.88,1.59],[.68,.043,.045],[0,0,s*.12]);
    }
    hip.hull(torso,[0,-.06,1.20],[[-.80,.28,.23,.25],[-.56,.53,.31,.15],[.49,.41,.24],[.61,.29,.18]],3.5);
  }
  const chest=joint('Chest','Hip',[0,1.26,0]);
  if(sea){
    // The amphibious suit carries the missile launchers in its domed upper hull.
    chest.hull(torso,[0,.96,0],[[-1.46,1.10,.87],[-1.04,1.86,1.29],[-.32,2.25,1.46],[.58,2.43,1.57],[.92,2.30,1.50]],2.35);
    chest.hull(armor,[0,2.10,0],[[-.78,2.23,1.43],[-.41,2.80,1.70],[.26,2.93,1.76],[1.03,2.74,1.59],[1.54,2.37,1.36],[1.83,1.77,1.09],[1.97,1.22,.88]],2.28);
    for(const s of [-1,1]){
      chest.ell(torso,[s*1.56,2.56,1.36],[.62,.22,.16],[0,s*.28,s*.16]);
      for(let i=0;i<3;i++)chest.box(metal,[s*1.53,2.45+i*.09,1.53],[.65,.024,.09],[0,s*.29,s*.14]);
      for(let i=0;i<3;i++){const x=s*(.56+i*.49),y=4.06-i*.13,z=.65+i*.05;
        chest.disk(gunmetal,[x,y,z],.25,.15,[.29,0,s*.22]);chest.disk(black,[x,y+.095,z+.025],.18,.025,[.29,0,s*.22]);}
    }
  }else{
    chest.hull(torso,[0,1.43,.02],[[-1.52,1.13,.87],[-1.21,1.50,1.12],[-.1,1.85,1.21],[1.12,2.11,1.22],[1.63,1.62,.94]],2.8);
    for(const s of [-1,1]){
      chest.hull(armor,[s*1.18,2.22,.47],[[-.69,.63,.50,.12],[-.39,.91,.79],[.51,.96,.67,-.12],[.92,.73,.44,-.16]],2.7,[0,s*.12,-s*.12]);
      chest.box(gunmetal,[s*1.2,2.15,1.25],[.86,.33,.09],[0,s*.20,0]);
      for(let k=0;k<4;k++)chest.box(metal,[s*1.2,2.02+k*.081,1.31],[.72,.031,.038],[0,s*.2,0]);
    }
    chest.hull(knight?plate:torso,[0,1.68,.87],[[-1.03,.43,.29,.19],[-.46,.75,.52,.11],[.84,.59,.48],[1.14,.39,.27]],3.1,[.05,0,0]);
    if(knight)chest.hull(plate,[0,2.87,-.10],[[0,1.45,.86],[.10,1.50,.90],[.25,1.26,.76]],2.65);
  }
  chest.hull(gunmetal,[0,1.63,-1.13],[[-1.15,1.06,.48],[-.85,1.28,.67],[.84,1.25,.65],[1.13,1.06,.52]],3.6);
  for(const s of [-1,1]){
    chest.hull(black,[s*.72,.90,-1.66],[[-.78,.50,.53],[-.61,.53,.56],[-.05,.39,.40],[.32,.41,.41]],2);
    chest.disk(metal,[s*.72,.10,-1.66],.45,.12);chest.disk(black,[s*.72,.023,-1.66],.34,.04);
  }
  const head=joint('Head','Chest',sea?[0,2.69,1.18]:[0,3.03,0]),eye=joint('MonoEyeScanner','Head',sea?[0,.16,.02]:[0,1.12,-.01]);
  let eyeZ=1.05;
  if(sea){
    head.hull(torso,[0,0,0],[[-.58,1.02,.24],[-.36,1.37,.38],[.19,1.35,.41],[.41,1.12,.30]],3.4);
    head.ell(black,[0,-.05,.355],[1.18,.285,.23]);eyeZ=.54;
  }else if(knight){
    head.hull(plate,[0,0,0],[[.06,.55,.55],[.28,.83,.79],[.60,1.02,.91],[1.08,1.08,.96],[1.41,.97,.91],[1.60,.71,.73],[1.74,.44,.48],[1.84,.12,.17]],2.15);
    head.ell(black,[0,.94,.87],[.20,.59,.18]);head.ell(black,[0,1.11,.86],[.86,.16,.18]);
    head.bar(plate,[0,1.70,.08],[0,2.71,-.18],.25,true);eyeZ=1.035;
  }else{
    head.hull(armor,[0,0,0],[[.05,.80,.60],[.30,.98,.86],[.78,1.11,.98],[1.10,1.09,.94]],2.5);
    head.hull(black,[0,0,0],[[.97,1.09,.96],[1.24,1.12,.97],[1.36,1.02,.91]],2.13);
    head.hull(plate,[0,0,0],[[1.31,1.20,1.05],[1.46,1.17,1.06],[1.73,.96,.91],[1.99,.61,.57],[2.09,.19,.22]],2.2);
    head.hull(armor,[0,.19,.78],[[-.08,.48,.35],[.22,.68,.53,.11],[.48,.76,.73,.18],[.63,.62,.59,.12]],3.4);
    for(const s of [-1,1]){
      head.ell(black,[s*.37,.63,1.54],[.13,.13,.055]);
      head.blade(plate,[[s*.86,.83,-.14,.19,.22],[s*1.1,1.43,-.29,.24,.26],[s*1.40,1.98,-.54,.06,.10],[s*1.49,2.06,-.59,.01,.02]]);
    }
    if(kind==='char-gelgoog')head.blade(armor,[[0,1.74,-.01,.20,.25],[0,2.20,-.18,.17,.19],[0,2.76,-.48,.018,.026]]);
    eyeZ=.985;
  }
  const eyeY=sea?-.19:0;
  eye.ell(gunmetal,[0,eyeY,eyeZ],[.245,.218,.11]);
  eye.ell(rose,[0,eyeY,eyeZ+.07],[.174,.153,.078],undefined,true);
  eye.ell(0xffd4e5,[-.02,eyeY+.01,eyeZ+.13],[.083,.088,.032],undefined,true);
  for(const [prefix,s] of [['L',1],['R',-1]]){
    const thigh=joint(prefix+'Thigh','Hip',[s*(sea?1.39:1.12),-.20,.02]);
    thigh.ell(black,[0,-.25,0],[.60,.62,.60]);
    if(sea){
      for(let k=0;k<5;k++)thigh.hull(torso,[0,-.75-k*.53,0],[[-.30,.75,.77],[-.19,.89,.90],[.14,.91,.91],[.25,.77,.79]],2);
    }else{
      thigh.hull(plate,[0,0,0],[[-3.39,.54,.64,.08],[-3.08,.82,.80,.08],[-1.26,.94,.91],[-.64,.89,.88],[-.38,.63,.65]],2.68);
      thigh.hull(armor,[s*.61,-1.77,-.14],[[-.78,.27,.57],[.55,.35,.63]],2.8);
    }
    const shin=joint(prefix+'Shin',prefix+'Thigh',[s*.10,-3.65,.12]);
    shin.disk(gunmetal,[0,0,0],.59,1.44,side);shin.disk(metal,[s*.75,.02,0],.39,.09,side);
    shin.hull(sea?torso:armor,[0,-1.90,0],[[-2.17,1.17,1.01],[-2.01,1.25,1.09],[-1.44,1.19,1.10],[-.09,.96,1.04,-.12],[1.08,.77,.85],[1.42,.60,.60]],sea?2.05:2.7);
    shin.hull(plate,[0,-.28,.51],[[-.61,.57,.40],[.22,.71,.56,.15],[.67,.51,.49],[.76,.39,.32]],2.8);
    for(let i=0;i<3;i++)shin.box(gunmetal,[0,-2.31-i*.20,1.024],[.66,.065,.05]);
    if(pig)shin.blade(plate,[[s*.60,-3.05,-.3,.21,.20],[s*1.14,-2.31,-.48,.26,.30],[s*1.01,-.32,-.91,.06,.10]]);
    const foot=joint(prefix+'Foot',prefix+'Shin',[s*.13,-4.15,-.12]);
    foot.hull(black,[0,0,0],[[-1.20,.85,1.41,.43],[-1.10,1.05,1.61,.51],[-.84,1.07,1.59,.54],[-.76,.99,1.49,.54]],3.5);
    foot.hull(sea?armor:torso,[0,0,0],[[-.85,1.02,1.58,.54],[-.69,1.06,1.62,.56],[-.39,.95,1.41,.46],[-.07,.81,1.02,.30],[.19,.62,.52,.07]],3);
    foot.box(trim,[0,-.53,1.954],[.65,.055,.075]);
    const arm=joint(prefix+'Arm','Chest',[s*(sea?2.6:2.14),sea?2.38:2.52,0]);
    arm.ell(gunmetal,[s*.18,-.17,0],[.74,.73,.75]);
    if(sea){
      arm.hull(plate,[s*.12,-.38,0],[[-.74,.69,.74],[-.57,1.07,1.02],[.18,1.10,1.04],[.61,.77,.78],[.69,.62,.65]],2.35);
      for(let k=0;k<3;k++)arm.hull(torso,[s*.21,-1.14-k*.42,0],[[-.27,.66,.70],[-.14,.78,.8],[.15,.78,.80],[.23,.64,.65]],2.25);
    }else{
      arm.hull(plate,[s*.28,0,0],knight?[[-.72,.95,.95],[-.48,1.17,1.03],[.02,1.26,1.10],[.42,1.08,1.01],[.86,.52,.58],[.98,.19,.22]]:[[-.65,1.06,1.06],[-.37,1.49,1.19],[.28,1.36,1.16],[.78,1.16,.90],[1.06,.59,.53]],knight?2:3.8);
      if(pig)arm.blade(armor,[[s*.76,-.31,-.14,.50,.52],[s*1.38,.45,-.22,.51,.44],[s*1.77,1.19,-.52,.20,.21],[s*1.88,1.48,-.68,.018,.05]]);
      arm.hull(armor,[s*.19,-.71,0],[[-1.44,.58,.56],[-1.17,.74,.65],[-.19,.71,.67],[.12,.57,.55]],3.0);
    }
    const fore=joint(prefix+'Forearm',prefix+'Arm',[s*.21,-2.44,.08]);
    fore.disk(gunmetal,[0,.01,0],.49,1.26,side);
    if(sea){
      for(let k=0;k<4;k++)fore.hull(torso,[0,-.30-k*.48,0],[[-.28,.66,.70],[-.14,.81,.81],[.13,.80,.81],[.25,.65,.68]],2.12);
    }else{
      fore.hull(armor,[0,-.16,0],[[-2.03,.51,.59,.13],[-1.82,.68,.72,.13],[-.62,.82,.82],[-.33,.72,.74],[-.13,.51,.55]],knight?2.2:3.0);
      fore.hull(plate,[s*.38,-.97,.24],[[-.65,.37,.35],[.48,.49,.48]],3.2);
    }
    const hand=joint(prefix+'Hand',prefix+'Forearm',[0,-2.03,.16]);
    if(sea){
      hand.hull(armor,[0,-.27,0],[[-.72,.58,.61],[-.58,.74,.72],[.36,.79,.75],[.64,.59,.59]],2.3);
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3+.25,dx=Math.sin(a),dz=Math.cos(a);
        hand.blade(edge,[[dx*.54,-.45,dz*.54,.18,.16],[dx*.98,-1.2,dz*.98,.245,.18],[dx*.99,-1.95,dz*.99,.175,.15],[dx*.50,-2.72,dz*.50,.018,.027]]);
      }
      hand.disk(black,[0,-.92,0],.32,.14);hand.disk(0xff8771,[0,-1.01,0],.13,.04,undefined,true);
    }else{
      hand.disk(black,[0,.08,0],.36,.24);hand.ell(gunmetal,[0,-.27,.06],[.49,.58,.39]);
      for(let i=0;i<4;i++)hand.ell(gunmetal,[(i-1.5)*.21,-.51,.29],[.125,.29,.15]);
      hand.ell(metal,[-s*.38,-.27,.34],[.15,.26,.14],[.35,0,s*.22]);
    }
  }
  const gun=joint('Gun','RHand',[0,-.44,.22]);
  if(knight){
    gun.bar(metal,[0,-.22,-.57],[0,-.02,1.08],.17);gun.disk(brass,[0,-.01,.81],.37,.15,face);
    gun.bar(0xffd75f,[0,0,.93],[0,.39,6.55],.148,true,true);gun.bar(0xfff6bd,[0,.01,1.01],[0,.36,6.18],.052,true,true);
    // Radial missile shield, layered rim and detachable circular boss.
    const sh=parts.get('LForearm').paint;const shieldStart=sh.base.length;
    sh.ell(torso,[.44,-.72,.86],[1.61,1.62,.44]);sh.ell(0x8b5d67,[.44,-.72,1.16],[1.52,1.55,.27]);
    sh.ell(0xba7777,[.44,-.72,1.35],[.86,.88,.24]);sh.ell(brass,[.44,-.72,1.54],[.29,.29,.16]);
    for(let i=0;i<16;i++){const a=i*tau/16;const x=.44+1.18*Math.cos(a),y=-.72+1.18*Math.sin(a);
      sh.disk(brass,[x,y,1.38],.155,.12,face);sh.disk(black,[x,y,1.47],.105,.035,face);}
    for(const piece of sh.base.slice(shieldStart)){piece.at[0]=.60+(piece.at[0]-.44)*1.43;piece.at[1]=-.66+(piece.at[1]+.72)*1.43;piece.sz[0]*=1.43;piece.sz[1]*=1.43;if(piece.rot===face)piece.sz[2]*=1.43;}
  }else if(pig){
    gun.hull(gunmetal,[0,.20,1.01],[[-.27,.36,1.39],[-.13,.46,1.57],[.26,.44,1.52],[.42,.34,1.31]],3.8);
    gun.bar(gunmetal,[0,.14,2.30],[0,.14,5.18],.22);gun.bar(metal,[0,.14,4.62],[0,.14,5.21],.27);
    gun.bar(black,[0,.14,5.18],[0,.14,5.25],.15);gun.box(metal,[0,.58,1.34],[.34,.26,.75]);
    const sh=parts.get('LForearm').paint;
    sh.hull(torso,[.47,-.62,.89],[[-2.0,.33,.19],[-1.49,.85,.24],[.07,1.10,.36],[1.35,.77,.28],[1.79,.36,.17]],2.2);
    sh.hull(plate,[.47,-.62,1.04],[[-1.85,.22,.17],[-1.30,.72,.23],[.05,.96,.29],[1.24,.61,.20],[1.61,.25,.11]],2.2);
    sh.box(brass,[.47,-.42,1.34],[.42,.10,.04]);
    // Twin-bladed naginata carried on the rack, visible above shoulder and behind the shield.
    chest.bar(metal,[-1.03,-.26,-1.62],[1.02,3.79,-1.62],.12);
    chest.curve(0xd2c48d,[[1.02,3.79,-1.62],[1.58,4.75,-1.69],[1.81,5.50,-1.73]],.082);
  }
  joint('Muzzle',knight?'LForearm':'Gun',knight?[.60,1.00,1.56]:pig?[0,.14,5.25]:[0,-.64,.01]);
  joint('MeleeSocket',knight?'Gun':'LHand',knight?[0,.33,5.42]:sea?[.16,-1.97,.21]:[0,-.56,.40]);
  const root=new T.Group();root.name=palette.name;
  for(const [name,{g,parent,paint}] of parts){
    (parent?parts.get(parent).g:root).add(g);
    const layers=[[paint.base,lib.coat],[paint.light,lib.glass]];
    for(const [shapes,mat] of layers)if(shapes.length){
      const mesh=new T.Mesh(lib.merged(shapes),mat);mesh.name=name+'Armor';mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);
    }
  }
  if(sea)root.scale.set(1.07,.945,1.06);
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
  if(!lib.templates.has(kind))lib.templates.set(kind,build(T,lib,kind));
  const group=lib.templates.get(kind).clone(true),j={};group.traverse(o=>{if(o.isGroup)j[o.name]=o;});
  const jets=[];
  for(const sign of [-1,1]){
    const exhaust=new T.Group();exhaust.position.set(sign*.72,.08,-1.66);exhaust.name='BackpackExhaust';exhaust.userData.combatFx=true;
    const mesh=new T.Mesh(lib.plume,lib.emitter);mesh.rotation.z=Math.PI;mesh.position.y=-.77;mesh.userData.combatFx=true;exhaust.add(mesh);j.Chest.add(exhaust);jets.push(exhaust);
  }
  return {group,joint:j,jets,muzzle:j.Muzzle,meleeSocket:j.MeleeSocket};
}

// MA-04X has a fixed forward scattering cannon between the two jaw plates.
export function createZakrello(T) {
  if(!libraries.has(T))libraries.set(T,geometryTools(T));
  const lib=libraries.get(T);
  if(!lib.templates.has('zakrello')){
    const root=new T.Group();root.name='MA-04X Zakrello';
    const data=[];
    function pivot(name,parent,x,y,z){const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);
      const art=lib.components();data.push([o,art]);return [o,art];}
    const ochre=0xc89a32,gold=0xdfb348,yellow=0xeec657,maroon=0x813442,red=0xc44a57,trim=0xc5c3a6;
    const [hip,bay]=pivot('Hip',root,0,4,0);
    bay.ell(gunmetal,[0,.04,-.72],[3.15,2.31,4.16]);bay.hull(ochre,[0,.33,-.50],[[-2.35,1.35,2.43],[-1.67,2.65,3.26],[-.48,3.34,4.05],[.56,3.27,4.31],[1.87,2.46,3.52],[2.36,1.50,2.67]],2.85);
    const [body,ch]=pivot('Chest',hip,0,.26,0),[head,mask]=pivot('Head',body,0,.46,2.39);
    mask.hull(gold,[0,.52,0],[[-.35,3.11,2.02],[-.08,3.38,2.56],[.62,3.24,2.63],[1.36,2.61,2.18,-.18],[1.74,1.57,1.73,-.44]],2.75);
    mask.ell(black,[0,-.48,1.79],[2.57,1.04,1.08]);
    mask.hull(ochre,[0,-1.02,1.29],[[-.69,1.63,1.27],[-.41,2.73,1.63],[.02,2.77,1.65],[.20,2.32,1.39]],3);
    for(let k=-3;k<=3;k++)mask.box(metal,[k*.44,-.85,2.78],[.23,.115,.22]);
    mask.disk(gunmetal,[0,-.52,2.83],.64,.23,face);mask.disk(black,[0,-.52,2.982],.50,.045,face);
    mask.disk(0xff7860,[0,-.52,3.005],.21,.022,face,true);
    pivot('Muzzle',head,0,-.52,3.06);
    const eyes=pivot('Optics',head,0,.42,2.18)[1];
    for(const [s,k] of [[-1,'R'],[1,'L']]){
      mask.ell(black,[s*1.45,.48,2.24],[1.18,.56,.27],[.03,s*.33,s*.17]);
      eyes.ell(red,[s*1.45,.07,.26],[.91,.41,.185],[.04,s*.33,s*.17],true);
      for(let i=0;i<4;i++)eyes.ell(0xffad95,[s*(1.15+i*.18),.065+(i%2)*.095,.405-(i-1)*.015],[.072,.077,.038],[0,s*.34,0],true);
      mask.bar(trim,[s*2.19,.05,2.38],[s*1.88,-1.03,2.82],.29,true);
      mask.bar(0xe8dfb8,[s*.90,-.07,2.68],[s*.75,-.65,2.81],.16,true);
      // Port and starboard rocket nacelles sit well behind the gold armored face.
      ch.ell(ochre,[s*2.95,.30,-2.54],[1.35,1.39,3.55]);
      ch.bar(gold,[s*2.95,.31,-.26],[s*2.95,.31,-4.52],1.23);
      for(const z of [-1.21,-3.10,-4.42])ch.disk(gunmetal,[s*2.95,.30,z],1.245,.13,face);
      ch.bar(metal,[s*2.95,.30,-4.96],[s*2.95,.30,-6.52],1.08);
      ch.disk(black,[s*2.95,.30,-6.58],.96,.13,face);ch.disk(0xfba561,[s*2.95,.30,-6.66],.53,.062,face,true);
      ch.blade(gold,[[s*2.91,.50,-2.85,.40,.96],[s*3.65,1.11,-3.66,.36,.86],[s*4.84,1.75,-4.75,.025,.12]]);
      // Four round missile canisters are mounted into the broad shoulders.
      ch.hull(ochre,[s*3.58,-.76,.33],[[-1.18,.67,1.22],[-.87,1.02,1.40],[.67,1.11,1.42],[1.04,.78,1.09]],3.0);
      for(const xx of [-.31,.31])for(const yy of [-.31,.31]){
        ch.disk(gunmetal,[s*3.60+xx,yy-.73,1.74],.21,.16,face);ch.disk(black,[s*3.60+xx,yy-.73,1.855],.155,.041,face);
      }
      const [arm,a]=pivot(k+'Arm',body,s*3.83,-.80,.00);
      a.ell(maroon,[0,0,0],[.82,.83,.88]);a.ell(red,[s*.32,0,.02],[.64,.68,.66]);
      a.bar(gunmetal,[s*.2,-.09,.05],[s*1.12,-1.32,1.53],.39);a.bar(yellow,[s*.30,-.24,.18],[s*.99,-1.12,1.31],.51);
      const [elbow,f]=pivot(k+'Forearm',arm,s*1.11,-1.30,1.49);
      f.ell(maroon,[0,.03,.05],[.62,.60,.62]);f.bar(ochre,[0,.0,.23],[s*.43,-.52,2.0],.36);
      f.ell(red,[s*.44,-.49,2.02],[.51,.52,.51]);
      f.blade(trim,[[s*.41,-.52,1.94,.20,.36],[s*.39,-.70,2.92,.29,.42],[s*-.06,-.60,3.92,.36,.45],[s*-.88,-.16,4.73,.21,.22],[s*-1.68,.38,5.18,.018,.03]]);
      if(s<0)pivot('MeleeSocket',elbow,s*-1.07,-.08,4.53);
    }
    for(const [o,a] of data){
      for(const [parts,mat] of [[a.base,lib.coat],[a.light,lib.glass]])if(parts.length){const m=new T.Mesh(lib.merged(parts),mat);m.name=o.name+'Exterior';m.castShadow=true;m.receiveShadow=true;o.add(m);}
    }
    root.updateMatrixWorld(true);
    const bb=new T.Box3().setFromObject(root,true), scale=25/(bb.max.z-bb.min.z);
    root.scale.setScalar(scale);root.position.y=-bb.min.y*scale;root.userData.height=(bb.max.y-bb.min.y)*scale;
    lib.templates.set('zakrello',root);
  }
  const group=lib.templates.get('zakrello').clone(true),hip=group.getObjectByName('Hip'),ch=group.getObjectByName('Chest');
  const arm=['L','R'].map(s=>[group.getObjectByName(s+'Arm'),group.getObjectByName(s+'Forearm')]);let t=0,swipe=0,bank=0,lift=0;
  function update(dt,s={}) {
    dt=Math.max(0,Math.min(.1,dt||0));t+=dt;const ease=1-Math.exp(-dt*6);
    swipe+=(Math.min(1,Number(s.melee)||0)-swipe)*ease;bank+=((s.turn||0)-bank)*ease;lift+=((s.vertical||0)-lift)*ease;
    hip.position.y=4+.16*Math.sin(t*1.68);ch.rotation.z=-.24*bank;ch.rotation.x=.16*lift;
    for(let i=0;i<2;i++){const sign=i===0?1:-1;arm[i][0].rotation.y=sign*(-.12+.13*Math.sin(t*1.8+i)-swipe*.60);arm[i][1].rotation.x=-.13*Math.sin(t*1.74+i)-.43*swipe;}
  }
  update(0);return {group,update,muzzle:group.getObjectByName('Muzzle'),meleeSocket:group.getObjectByName('MeleeSocket'),height:group.userData.height};
}
