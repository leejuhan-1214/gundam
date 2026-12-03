import {buildGuncannon} from './rx77-model.js';
// Original 3D sculpt based on the 1979 TV mechanical setting sheets.
// RX-75: https://gundam-official.com/mecha/qdecwpa9xw0xtloz6awdxz59
// RX-77-2: https://gundam-official.com/mecha/lqncfgpee52rnn2ma40fcux1
const C={
  vermilion:0xb73439,scarlet:0xcf4647,redShadow:0x8a2933,redEdge:0xe4675c,
  indigo:0x394269,blue:0x4a547d,deepBlue:0x272e4c,seam:0x313545,
  sage:0x93a7a1,sageLight:0xb3c3b8,sageShade:0x707f79,barrel:0x54676a,
  purpleGun:0x625d71,gunShade:0x403f4d,gunEdge:0x898393,
  charcoal:0x293038,steel:0x535b5d,grey:0x859394,metal:0xa0a7a3,
  ivory:0xdde6d9,white:0xefeee4,canopy:0x3aa89d,visor:0x408e8c,glint:0x7bdaca,
  yellow:0xe3a746,amber:0xf3c76b,black:0x171f28,track:0x65716b,tire:0x353f3c
};
const HALF=Math.PI/2,TAU=2*Math.PI;
function joint(T,p,name,x=0,y=0,z=0){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;
}

// Bake paint and geometry by rigid link. Each drum, knee, wrist and foot keeps its own pivot.
function foundry(T){
  const boxG=new T.BoxGeometry(),ball=new T.SphereGeometry(1,28,18),cylinders=new Map();
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.48});
  const glass=new T.MeshStandardMaterial({vertexColors:true,metalness:.39,roughness:.155,emissive:0x123c39,emissiveIntensity:.36});
  const trays=new Map(),temp=new T.Object3D(),v=new T.Vector3(),nmat=new T.Matrix3(),tint=new T.Color();
  function add(g,geo,c,pos,scale=[1,1,1],rot=[0,0,0],lit=false,quat=null){
    if(!trays.has(g))trays.set(g,[[],[]]);
    temp.position.fromArray(pos);temp.scale.fromArray(scale);if(quat)temp.quaternion.copy(quat);else temp.rotation.set(...rot);
    temp.updateMatrix();trays.get(g)[lit?1:0].push([geo,c,temp.matrix.clone()]);
  }
  const box=(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(g,boxG,c,[x,y,z],[w,h,d],[rx,ry,rz]);
  const ell=(g,c,x,y,z,w,h,d,glow=false)=>add(g,ball,c,[x,y,z],[w,h,d],undefined,glow);
  function cylinder(rt,rb,n=24){
    const key=rt+','+rb+','+n;if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(rt,rb,1,n));return cylinders.get(key);
  }
  function tube(g,c,x,y,z,r,length,rx=0,rz=0,lower=r,sections=28){
    add(g,cylinder(1,lower/r,sections),c,[x,y,z],[r,length,r],[rx,0,rz]);
  }
  function bar(g,c,a,b,width,top=width,sections=16){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start),length=dir.length();
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
    add(g,cylinder(top,width,sections),c,start.lerp(end,.5).toArray(),[1,length,1],undefined,false,q);
  }
  function loft(g,c,x,y,z,rows,squareness=3,rot=[0,0,0],glow=false){
    const pos=[],idx=[],n=32;
    for(const [h,w,d,dz=0,dx=0] of rows)for(let i=0;i<n;i++){
      const a=TAU*i/n,co=Math.cos(a),si=Math.sin(a);
      pos.push(dx+w*Math.sign(co)*Math.abs(co)**(2/squareness),h,dz+d*Math.sign(si)*Math.abs(si)**(2/squareness));
    }
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
      const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n);
    }
    for(const j of [0,rows.length-1]){
      const center=pos.length/3;pos.push(rows[j][4]||0,rows[j][0],rows[j][3]||0);
      for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;if(j)idx.push(center,b,a);else idx.push(center,a,b);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    add(g,geo,c,[x,y,z],[1,1,1],rot,glow);
  }
  // An XY silhouette extruded in +Z. These beveled sections form planar armor around openings.
  function plate(g,c,x,y,z,outline,depth,bevel=.04,rot=[0,0,0],glow=false){
    const s=new T.Shape();outline.forEach(([xx,yy],i)=>i?s.lineTo(xx,yy):s.moveTo(xx,yy));s.closePath();
    const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:5});
    add(g,geo,c,[x,y,z],[1,1,1],rot,glow);
  }
  // Turn a section along the cannon's +Z axis. The return surface is part
  // of the bore, so the rifled opening has a real inside wall at an oblique angle.
  function turning(g,c,x,y,profile,segments=32){
    const path=profile.map(([z,r])=>new T.Vector2(r,z));
    const geo=new T.LatheGeometry(path,segments);
    add(g,geo,c,[x,y,0],[1,1,1],[HALF,0,0]);
  }
  function skin(g,c,rows,glazed=false){
    const vs=[],index=[],cols=rows[0].length;
    for(const row of rows)for(const xyz of row)vs.push(...xyz);
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<cols-1;i++){
      const a=j*cols+i,b=a+1;index.push(a,b,a+cols,b,b+cols,a+cols);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));
    geo.setIndex(index);geo.computeVertexNormals();add(g,geo,c,[0,0,0],[1,1,1],undefined,glazed);
  }
  function sculpt(list,glazed=false){
    const pos=[],nor=[],rgb=[],idx=[];
    for(const [geo,c,m]of list){
      const start=pos.length/3,attr=geo.attributes.position,n=geo.attributes.normal,colors=geo.attributes.color;tint.setHex(c);nmat.getNormalMatrix(m);
      for(let i=0;i<attr.count;i++){
        v.fromBufferAttribute(attr,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nmat).normalize();nor.push(v.x,v.y,v.z);
        const pane=glazed?1+.28*Math.max(-.8,Math.min(1,attr.getY(i)))+.12*Math.max(0,n.getZ(i)):1;
        rgb.push(tint.r*pane*(colors?colors.getX(i):1),tint.g*pane*(colors?colors.getY(i):1),tint.b*pane*(colors?colors.getZ(i):1));
      }
      if(geo.index){for(const i of geo.index.array)idx.push(start+i);}else for(let i=0;i<attr.count;i++)idx.push(start+i);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeBoundingSphere();return geo;
  }
  function finish(movingLinks){
    // Fixed subassemblies share a draw on their nearest animated link. In particular
    // the two gun tubes must move with their recoil slides, independently of the head.
    if(movingLinks){
      const folded=new Map(),inverse=new T.Matrix4(),relative=new T.Matrix4();
      for(const [part,bins] of trays){
        let owner=part;while(owner&&!movingLinks.has(owner))owner=owner.parent;
        if(!owner)owner=part;
        owner.updateWorldMatrix(true,false);part.updateWorldMatrix(true,false);
        relative.multiplyMatrices(inverse.copy(owner.matrixWorld).invert(),part.matrixWorld);
        if(!folded.has(owner))folded.set(owner,[[],[]]);
        for(let j=0;j<2;j++)for(const [shape,color,transform] of bins[j]){
          folded.get(owner)[j].push([shape,color,transform.clone().premultiply(relative)]);
        }
      }
      trays.clear();for(const [owner,bins] of folded)trays.set(owner,bins);
    }
    for(const [g,bins] of trays)for(let j=0;j<2;j++)if(bins[j].length){
      const mesh=new T.Mesh(sculpt(bins[j],j===1),j?glass:mat);mesh.castShadow=!j;mesh.receiveShadow=true;g.add(mesh);
    }
    trays.clear();
  }
  function instanceGeometry(g){const geo=sculpt(trays.get(g)[0]);trays.delete(g);return geo;}
  return {add,box,tube,bar,loft,ell,plate,turning,skin,finish,instanceGeometry,mat};
}

function radiator(w,g,s,tank){
  const {plate,box}=w,rot=[-.12,s*.24,s*.08];
  const x=s*(tank?1.78:1.54),y=2.58,z=tank?1.48:1.39;
  const outline=[[-.78,-.49],[.69,-.49],[.80,-.33],[.80,.44],[-.73,.48],[-.81,.32]];
  plate(g,tank?C.deepBlue:C.redShadow,x,y,z-.13,outline,.19,.065,rot);
  plate(g,C.charcoal,x,y,z+.055,outline.map(([a,b])=>[a*.87,b*.77]),.064,.025,rot);
  for(const h of [-.205,.18]){
    const points=[[-.64,h-.11],[-.62,h+.08],[.48,h+.13],[.63,h+.035],[.62,h-.11]];
    plate(g,h>0?C.amber:C.yellow,x,y,z+.135,points,.10,.035,rot);
  }
}
function numberMark(w,g,text,x,y,z,unit){
  const glyph={0:'abcdef',1:'bc',5:'afgcd',7:'abc',8:'abcdefg'};
  const loc={a:[0,1,1,0],b:[.51,.52,0,1],c:[.51,-.52,0,1],d:[0,-1,1,0],e:[-.51,-.52,0,1],f:[-.51,.52,0,1],g:[0,0,1,0]};
  for(let i=0;i<text.length;i++)for(const edge of glyph[text[i]]){
    const [dx,dy,h]=loc[edge];
    w.box(g,C.ivory,x+(dx+(i-(text.length-1)/2)*1.46)*unit,y+dy*unit,z,(h?.85:.16)*unit,(h?.14:.82)*unit,.012);
  }
}
function upperHull(T,w,unit){
  const {waist,chest,tank}=unit,{loft,box,tube,plate,bar}=w;
  const base=tank?C.indigo:C.vermilion,light=tank?C.blue:C.scarlet,dark=tank?C.deepBlue:C.redShadow;
  const scale=tank?1.1:1;
  // The core block is covered by separate fanned side skirts; the forward center stays exposed.
  loft(waist,C.charcoal,0,.03,0,[[-1.15,1.23,1.02],[-.67,1.80,1.18],[.73,1.82,1.22],[1.07,1.36,1.02]],3.12);
  for(const s of [-1,1]){
    loft(waist,C.vermilion,s*1.09,-.12,.03,[[-1.05,.82,1.05,.05,s*.19],[-.86,.93,1.17,.05,s*.18],[-.06,.92,1.23],[.72,.70,.96],[.89,.59,.82]],3.1,[0,s*.07,-s*.08]);
    loft(waist,C.redShadow,s*.72,-.08,-.87,[[-.97,.70,.50,-.17],[-.80,.77,.53,-.14],[.70,.68,.44],[.83,.53,.33]],3.4);
    for(let j=0;j<3;j++)box(waist,C.redShadow,s*1.84,-.17+j*.19,.35,.16,.056,.61,0,s*.08,-s*.10);
    if(tank){
      tube(waist,C.charcoal,s*2.095,-.11,.29,.43,.15,0,HALF);
      tube(waist,C.yellow,s*2.18,-.11,.29,.36,.09,0,HALF);tube(waist,C.amber,s*2.235,-.11,.29,.21,.06,0,HALF);
    }
  }
  loft(waist,C.redShadow,0,-.05,1.08,[[-1.14,.42,.26,.27],[-.91,.85,.43,.17],[.40,.73,.42],[.76,.51,.21]],3.5);
  if(tank){
    plate(waist,C.scarlet,0,-.29,1.48,[[-.91,-1.11],[.91,-1.11],[.75,.61],[.48,.92],[-.48,.92],[-.75,.61]],.17,.06,[-.21,0,0]);
    for(const x of [-.44,0,.44])box(waist,C.redShadow,x,-.66,1.86,.105,.73,.07,-.17);
  }else loft(waist,C.scarlet,0,0,1.28,[[-.98,.44,.23,.27],[-.62,.76,.31,.15],[.36,.64,.28],[.58,.46,.16]],3.2);
  loft(chest,C.charcoal,0,.30,-.02,[[-.76,1.19,1.03],[-.54,1.48,1.17],[.75,1.82,1.21],[.96,1.55,1.01]],2.8);
  for(const s of [-1,1]){
    loft(chest,dark,s*1.24,.71,0,[[-.89,.43,.86],[-.57,.68,1.10],[.68,.86,1.20],[.96,.72,.99]],3.5,[0,0,-s*.07]);
    loft(chest,base,s*1.25,.60,.11,[[-.67,.46,.92],[-.38,.67,1.04],[.60,.76,1.08],[.77,.64,.91]],3.3,[0,0,-s*.06]);
  }
  // Sloping pectoral banks and the projecting keel differ from the RX-78's flat cockpit hatch.
  loft(chest,base,0,2.34,-.08,[[-1.15,1.51,1.12],[-.86,2.10*scale,1.37],[.62,2.37*scale,1.40],[1.18,1.98*scale,1.05,-.09],[1.42,1.45,.90,-.07]],3.24);
  for(const s of [-1,1]){
    loft(chest,light,s*1.45,2.51,.36,[[-1.10,.53,.67],[ -.73,.86,.94,.10],[.38,.97,.91],[1.00,.69,.62,-.18],[1.18,.39,.47,-.28]],3.25,[0,s*.13,-s*.095]);
    radiator(w,chest,s,tank);
    for(const z of [-.26,.13,.52])box(chest,dark,s*(tank?2.57:2.39),2.54,z,.064,.31,.11,0,0,s*.09);
    box(chest,C.metal,s*1.75,1.88,1.45,.29,.038,.031,0,s*.28);
    const guard=[[-.46,-.04],[.46,-.10],[.51,1.33],[.19,1.83],[-.38,1.26]];
    plate(chest,dark,s*1.86,3.24,-.72,guard,.58,.055,[.23,0,-s*.16]);
  }
  loft(chest,dark,0,1.32,1.17,[[-1.17,.47,.28,.10],[-.48,.71,.40,.18],[.43,.84,.42,.09],[1.04,.65,.26],[1.17,.40,.14]],3.45);
  loft(chest,base,0,1.37,1.40,[[-1.02,.45,.17,.13],[-.44,.65,.26,.12],[.47,.72,.28],[.94,.53,.18,-.05]],3.3);
  loft(chest,tank?base:C.scarlet,0,3.24,.32,[[-.47,.56,.93],[.01,.91,.98],[.62,1.11,.70,-.12],[.77,.83,.58,-.12]],3.6);
  if(tank)for(const s of [-1,1])for(let i=0;i<3;i++)box(chest,C.deepBlue,s*.37,3.26+i*.19,1.30-i*.12,.43,.075,.038,-.33);
  else{
    box(chest,C.redShadow,0,3.53,1.115,.065,.65,.036,-.36);
    box(waist,C.yellow,0,.52,1.48,.63,.16,.10,-.25);
  }
  loft(chest,C.charcoal,0,3.83,-.05,[[0,.84,.65],[.17,.99,.77],[.39,.85,.68]]);
  // Rear is visible from the player's normal pursuit camera: two ejector bells, a service spine and louvers.
  loft(chest,tank?C.deepBlue:C.redShadow,0,1.90,-1.28,[[-1.50,1.12,.42],[-1.27,1.43,.73],[1.18,1.48,.70],[1.41,1.14,.56]],3.6);
  for(const s of [-1,1]){
    loft(chest,base,s*.86,2.11,-1.79,[[-1.30,.49,.30],[-1.02,.61,.47],[.86,.56,.44],[1.12,.38,.32]],3.55);
    box(chest,C.charcoal,s*.76,2.32,-2.22,.78,1.22,.10);
    for(let i=0;i<5;i++)box(chest,C.steel,s*.76,1.86+i*.22,-2.30,.69,.071,.15,-.22);
    tube(chest,C.charcoal,s*.82,.58,-1.76,.46,.71,-.25,0,.60);tube(chest,C.metal,s*.82,.23,-1.66,.57,.10,-.25);
    tube(chest,C.black,s*.82,.16,-1.64,.42,.06,-.25);
    bar(chest,C.grey,[s*1.39,1.60,-1.72],[s*1.63,2.77,-1.27],.10);
  }
}

function federationArmor(w,u){
  const {chest,waist,tank}=u,{plate,loft,box,bar,tube}=w;
  const main=tank?C.indigo:C.vermilion,edge=tank?C.blue:C.scarlet,shadow=tank?C.deepBlue:C.redShadow;
  // The core block nests between two separately cast pectoral shoulders.
  for(const side of [-1,1]){
    const points=[[-.86,-.20],[-.67,.23],[-.28,.56],[.48,.67],[.82,.40],[.81,.16],[.55,.02],[-.52,-.15]];
    plate(chest,main,side*1.30,3.15,.98,points.map(([x,y])=>[side*x,y]),.19,.074,[-.39,side*.16,-side*.055]);
    plate(chest,edge,side*1.31,3.15,1.125,points.map(([x,y])=>[side*x*.90,y*.82+.045]),.079,.052,[-.39,side*.16,-side*.055]);
    const rear=[[-.36,-.97],[.36,-.97],[.51,-.70],[.48,.83],[.36,1.16],[-.34,1.16],[-.50,.84],[-.48,-.66]];
    plate(chest,shadow,side*1.13,2.55,-1.81,rear,.50,.09,[0,Math.PI,0]);
    plate(chest,main,side*1.13,2.57,-2.25,rear.map(([x,y])=>[x*.82,y*.84]),.12,.065,[0,Math.PI,0]);
    for(let j=0;j<4;j++)box(chest,C.charcoal,side*1.13,2.48+j*.137,-2.485,.55,.058,.095,-.13);
    bar(chest,C.steel,[side*1.42,1.44,-2.17],[side*1.42,1.00,-2.17],.052);
    bar(chest,C.sageShade,[side*1.42,1.00,-2.17],[side*1.18,.94,-2.17],.050);
    if(tank){
      // Raised diaphragm and keyed access disk on either side of the rotating RX-75 waist.
      for(let j=0;j<8;j++){
        const a=j*TAU/8;tube(waist,C.scarlet,side*2.22,-.11+Math.sin(a)*.475,.29+Math.cos(a)*.475,.044,.045,0,HALF,undefined,9);
      }
    }
  }
  if(!tank){
    loft(chest,shadow,0,4.03,-.045,[[-.33,.96,.78],[-.19,1.15,.90],[.10,1.03,.80],[.17,.82,.65]],3.55);
    for(const side of [-1,1]){
      plate(chest,edge,side*.57,3.90,.724,[[-.31,-.11],[.25,-.12],[.37,.23],[.10,.35],[-.31,.24]],.16,.034,[-.23,side*.31,0]);
    }
  }
}

function heads(w,{head:g,tank}){
  const {loft,plate,tube,box,bar}=w;
  loft(g,C.steel,0,-.15,0,[[-.38,.53,.48],[-.22,.66,.59],[.14,.66,.58]]);
  if(tank){
    // The RX-75 has a low, raked, uninterrupted canopy. Its painted red aerials project from the ear pods.
    loft(g,C.sageShade,0,.17,-.02,[[-.34,.76,.60],[-.22,1.03,.88],[.37,1.11,.97],[.49,1.04,.89]],3.6);
    loft(g,C.ivory,0,.28,-.04,[[-.42,.81,.72],[-.26,1.06,.91],[.18,1.10,.98],[.31,1.06,.96],[.39,.98,.86]],3.55);
    // The RX-75 cockpit is a wraparound observation canopy. The forward bank,
    // side panes and rear coaming follow one section, leaving the canopy higher at the brow.
    const lower=[[-.99,.52,.03],[-1.04,.54,.45],[-.81,.57,.91],[-.45,.57,1.04],[.45,.57,1.04],[.81,.57,.91],[1.04,.54,.45],[.99,.52,.03]];
    const upper=[[-.74,1.11,-.37],[-.83,1.22,.03],[-.68,1.31,.38],[-.38,1.365,.55],[.38,1.365,.55],[.68,1.31,.38],[.83,1.22,.03],[.74,1.11,-.37]];
    const dark=lower.map(([x,y,z])=>[x*.97,y+.045,z*.97]);
    w.skin(g,C.charcoal,[lower,dark]);
    const interpolate=(t,row=lower)=>row.map((a,i)=>a.map((x,d)=>x*(1-t)+upper[i][d]*t));
    const panes=[.036,.33,.73,.97].map(t=>interpolate(t));
    w.skin(g,0x338c8b,panes,true);
    for(let n=0;n<lower.length-1;n++){
      bar(g,C.sageShade,lower[n],lower[n+1],.055);
      bar(g,C.ivory,upper[n],upper[n+1],.061);
    }
    for(const n of [0,1,6,7])bar(g,n===0||n===7?C.ivory:C.sageShade,lower[n],upper[n],n===0||n===7?.079:.041);
    // Reflections follow the side facets only, leaving the single broad front viewport clear.
    for(const n of [1,5]){
      const a=interpolate(.80),b=interpolate(.84);
      w.skin(g,0x65b8ab,[[a[n],a[n+1]],[b[n],b[n+1]]],true);
    }
    loft(g,C.ivory,0,.99,-.27,[[-.37,.89,.58],[.04,.84,.57],[.29,.71,.47],[.39,.51,.34]],3.1);
    plate(g,C.sageLight,0,.32,.87,[[-1.00,.20],[1.00,.20],[.88,-.37],[.67,-.48],[-.68,-.48],[-.89,-.34]],.22,.062,[-.08,0,0]);
    for(const y of [.22,.378])plate(g,C.charcoal,0,y,1.17,[[-.68,-.045],[.68,-.045],[.72,.025],[.64,.042],[-.66,.042]],.035,.009);
    for(const s of [-1,1]){
      tube(g,C.redShadow,s*.98,.73,-.12,.49,.29,0,HALF);tube(g,C.scarlet,s*1.12,.74,-.12,.40,.115,0,HALF);
      bar(g,C.redShadow,[s*1.02,.99,-.15],[s*1.09,1.75,-.36],.094,.026);
      bar(g,C.vermilion,[s*1.09,1.69,-.34],[s*1.20,2.02,-.51],.055,.012);
      box(g,C.sageShade,s*.93,.52,.69,.15,.41,.15,-.28,s*.24);
    }
    box(g,C.sageShade,0,.79,-.93,.92,.35,.12);for(let i=0;i<2;i++)box(g,C.charcoal,0,.71+i*.15,-1.002,.70,.045,.025);
  }else{
    loft(g,C.sageShade,0,.20,.02,[[-.51,.57,.55],[-.30,.83,.78],[.38,.97,.88],[.51,.87,.77]],2.7);
    loft(g,C.ivory,0,.66,-.02,[[-.64,.70,.68],[-.43,.97,.88],[.32,1.04,.97],[.85,.98,.88,-.04],[1.16,.70,.65,-.07],[1.35,.28,.26,-.07]],2.25);
    plate(g,C.charcoal,0,.63,.78,[[-1,.38],[.99,.38],[.92,-.09],[.70,-.36],[-.68,-.36],[-.93,-.10]],.20,.060,[-.13,0,0]);
    const lens=[[-.83,.285],[.83,.285],[.80,-.06],[.63,-.255],[-.62,-.255],[-.81,-.045]];
    plate(g,C.visor,0,.64,1.00,lens,.062,.039,[-.13,0,0],true);
    // Continuous T-shaped visor: the lens bends towards the temples under
    // a forward-projecting red crest. These curves read in silhouette from the side.
    for(const side of [-1,1]){
      const segment=[
        [[side*.57,.40,1.078],[side*.82,.53,.979],[side*.99,.62,.65]],
        [[side*.57,.84,1.080],[side*.86,.88,.971],[side*.99,.83,.66]]
      ];
      w.skin(g,0x397f7f,side>0?segment:segment.map(row=>row.slice().reverse()),true);
    }
    plate(g,C.scarlet,0,1.04,.91,[[-1.0,-.12],[-.76,.06],[-.20,.18],[.15,.16],[.82,.06],[.98,-.11],[.36,-.028],[-.30,-.03]],.16,.030);
    plate(g,C.redShadow,-.135,1.105,.87,[[-.72,-.087],[-.52,.139],[-.24,.42],[.105,.54],[.45,.36],[.71,.119],[.68,-.047],[.015,-.066]],.22,.031,[0,HALF,0]);
    plate(g,C.scarlet,-.105,1.121,.87,[[-.69,-.078],[-.46,.17],[-.21,.38],[.09,.47],[.41,.29],[.67,.10],[.51,-.013],[.02,-.05]],.171,.023,[0,HALF,0]);
    loft(g,C.ivory,0,.12,.90,[[-.49,.50,.20,.06],[-.35,.57,.31,.09],[.14,.53,.26,.11],[.31,.28,.13,.08]],4);
    plate(g,C.white,0,.03,1.215,[[-.37,-.30],[.37,-.30],[.43,.045],[.17,.30],[-.17,.30],[-.43,.045]],.071,.024,[-.09,0,0]);
    for(const s of [-1,1]){
      loft(g,C.ivory,s*.76,.28,.61,[[-.43,.15,.25],[-.32,.29,.34],[.40,.23,.33],[.62,.13,.16]],3.3,[.03,s*.19,-s*.12]);
      for(let i=0;i<3;i++)box(g,C.charcoal,s*.90,.13+i*.115,.889,.27,.043,.065,.025,s*.59,-s*.16);
      tube(g,C.sageShade,s*.96,.72,-.14,.34,.16,0,HALF);tube(g,C.ivory,s*1.057,.72,-.14,.235,.066,0,HALF);
      tube(g,C.yellow,s*.83,1.30,.37,.13,.18,0,HALF);
      bar(g,C.grey,[s*.78,1.17,-.32],[s*.90,2.16,-.49],.052,.017);
    }
    plate(g,C.sageShade,0,1.15,-.931,[[-.36,-.147],[.36,-.147],[.32,.14],[-.32,.14]],.052,.024,[0,Math.PI,0]);
    plate(g,C.visor,0,1.16,-.995,[[-.248,-.069],[.248,-.069],[.223,.07],[-.223,.07]],.016,.011,[0,Math.PI,0],true);
    for(const side of [-1,1])for(const y of [.0,.16,.32]){
      plate(g,C.charcoal,side*.79,.12+y,.81,[[-.13,-.016],[.13,-.016],[.13,.026],[-.13,.025]],.045,.009,[0,side*.49,-side*.09]);
    }
  }
}

function cannonsAndArms(T,w,u){
  const {chest,tank}=u,{tube,plate,box,loft,ell,bar,turning}=w;
  for(const [i,s] of [-1,1].entries()){
    const pivot=joint(T,chest,'Cannon elevation '+i,s*(tank?2.03:1.66),3.63,-.75);
    pivot.rotation.x=tank?-.92:-.84;u.mount.push(pivot);
    tube(chest,C.charcoal,s*(tank?2.03:1.66),3.63,-.75,.61,1.15,0,HALF);
    tube(chest,C.steel,s*(tank?2.60:2.22),3.63,-.75,.48,.11,0,HALF);
    const gun=joint(T,pivot,'Recoil slide '+i);u.slide.push(gun);
    const length=tank?11.85:5.82,main=tank?C.barrel:C.purpleGun,shade=tank?C.steel:C.gunShade,edge=tank?C.sageShade:C.gunEdge;
    box(gun,shade,0,-.18,-.35,.76,.71,1.86);
    tube(gun,shade,0,.13,.05,tank?.52:.62,1.44,HALF);
    tube(gun,main,0,.13,tank?1.74:1.42,tank?.42:.56,tank?3.1:2.57,HALF,0,tank?.53:.61);
    if(tank){
      tube(gun,edge,0,.13,3.37,.435,.16,HALF,0,.46);
      tube(gun,main,0,.13,4.61,.31,2.46,HALF,0,.413);
      turning(gun,main,0,.13,[[5.76,.306],[6.28,.30],[8.9,.235],[length-.55,.213]]);
      turning(gun,C.steel,0,.13,[[length-.60,.213],[length-.43,.225],[length-.32,.225],[length-.24,.215]]);
    }else{
      for(let j=0;j<8;j++){
        const a=j*TAU/8;box(gun,shade,.57*Math.cos(a),.13+.57*Math.sin(a),1.87,.071,.074,.52,0,0,a);
      }
      for(const z of [2.81,3.03,3.24])tube(gun,shade,0,.13,z,.488,.091,HALF);
      turning(gun,main,0,.13,[[3.20,.444],[3.50,.440],[length-.66,.389],[length-.34,.389]]);
      turning(gun,edge,0,.13,[[length-.61,.392],[length-.53,.413],[length-.41,.413],[length-.35,.400]]);
      for(const side of [-1,1])box(gun,edge,side*.48,.21,1.39,.095,.119,1.10);
    }
    // Recessed bore, retaining rim and dark interior share the cylinder centerline.
    const outer=tank?.216:.400, inner=tank?.150:.304;
    turning(gun,main,0,.13,[[length-.39,outer],[length+.043,outer],[length+.084,outer*.955],[length+.097,inner*1.09],[length+.088,inner]]);
    turning(gun,shade,0,.13,[[length+.089,inner],[length-.29,inner*.98],[length-.465,inner*.84]]);
    turning(gun,C.black,0,.13,[[length-.465,inner*.84],[length-.54,inner*.78],[length-.55,0]]);
    for(const side of [-1,1]){
      // Recoil guides travel with the gun; the trunnion bearing stays on the elevation yoke.
      bar(pivot,C.charcoal,[side*.321,-.50,-1.04],[side*.321,-.48,.19],tank?.13:.115);
      bar(gun,C.metal,[side*.321,-.48,-.03],[side*.321,-.40,1.12],tank?.078:.064);
      plate(gun,shade,side*.46,-.18,.08,[[-.73,-.26],[.34,-.37],[.66,-.12],[.57,.20],[-.52,.22]],.10,.026,[0,side*HALF,0]);
    }
    u.muzzles.push(joint(T,gun,'Bore '+i,0,.13,length+.106));
    const at=joint(T,chest,'Shoulder '+i,s*(tank?3.10:2.86),2.85,.02);u.shoulder.push(at);
    ell(at,C.charcoal,0,-.30,0,.78,.78,.77);
    // Both suits use the Federation's segmented sage pauldron and a split lower shoulder lip.
    loft(at,C.sageShade,0,-.34,0,[[-.81,.77,.74],[-.67,.98,.91],[.23,1.09,1.00],[.74,.82,.75],[.95,.42,.43]],2.1);
    loft(at,C.sage,0,-.26,.02,[[-.35,1.06,.97],[-.15,1.11,1.02],[.47,1.02,.96],[.87,.70,.67],[1.00,.41,.34]],2.1);
    loft(at,C.charcoal,0,-.49,.02,[[-.14,1.049,.978],[-.06,1.063,.991]],2.12);
    loft(at,C.sageShade,0,-.61,.018,[[-.36,.87,.83],[-.20,1.017,.95],[.045,1.031,.961]],2.1);
    tube(at,C.sageShade,s*1.04,-.29,-.10,.38,.13,0,HALF);
    tube(at,C.sage,s*1.114,-.29,-.10,.28,.063,0,HALF);
    const armPaint=tank?C.sage:C.vermilion,armLight=tank?C.sageLight:C.scarlet;
    loft(at,armPaint,0,-1.36,0,[[-.89,.52,.54],[-.72,.67,.68],[.49,.70,.75],[.75,.52,.56]],2.5);
    tube(at,C.steel,0,-2.18,0,.54,.26);
    const fore=joint(T,at,'Elbow '+i,0,-2.26,.02);u.elbow.push(fore);
    tube(fore,C.sageShade,0,-.02,0,.53,1.10,0,HALF);
    for(const y of [-.12,-.32,-.52])tube(fore,C.sage,0,y,.04,.535,.095);
    if(tank){
      loft(fore,C.sage,0,-1.05,0,[[-1.04,.64,.66],[-.91,.79,.80],[-.49,.81,.83],[.60,.68,.68],[.78,.54,.54]],2.5);
      loft(fore,C.sageShade,0,-1.88,.035,[[-.22,.71,.72],[-.07,.81,.79],[.035,.80,.79]],2.9);
      // Four separate finger-like Bop missile launchers with stepped barrels and bored ends.
      for(const dx of [-.322,.322])for(const dz of [-.31,.31]){
        tube(fore,C.sageShade,dx,-2.18,dz,.306,.70,0,0,.245);
        tube(fore,C.sage,dx,-2.56,dz+.025,.252,.48,-.08,0,.216);
        tube(fore,C.sageShade,dx,-2.84,dz+.066,.213,.19,-.08,0,.198);
        tube(fore,C.black,dx,-2.943,dz+.085,.145,.027,-.08);
      }
      for(const z of [-.39,0,.39])box(fore,C.steel,s*.74,-1.73,z,.078,.24,.083);
    }else{
      loft(fore,C.vermilion,0,-1.22,.02,[[-1.10,.61,.58],[-.89,.77,.74],[-.32,.79,.83],[.62,.61,.68],[.82,.48,.54]],3.05);
      loft(fore,armLight,s*.52,-.94,.01,[[-.98,.18,.49],[-.77,.32,.66],[.51,.35,.73],[1.12,.23,.51],[1.31,.12,.28]],2.7,[.04,0,-s*.08]);
      box(fore,C.redShadow,0,-1.89,.756,.72,.045,.035);
      loft(fore,C.sageShade,0,-2.42,.08,[[-.55,.41,.40],[-.38,.54,.49],[.22,.55,.52],[.39,.47,.43]],3.45);
      for(let j=0;j<4;j++){
        const xx=(j-1.5)*.223;
        box(fore,C.sage,xx,-2.65,.53,.193,.41,.27,-.26);
        box(fore,C.sageShade,xx,-2.90,.48,.187,.21,.24,.25);
      }
      ell(fore,C.sage,-s*.49,-2.50,.35,.21,.34,.24);
      if(!i)rifle(T,w,fore);
    }
  }
}
function rifle(T,w,fore){
  const {box,tube,plate}=w;
  const gun=joint(T,fore,'RX-77-2 beam rifle',0,-2.71,.54);
  gun.rotation.x=.17;
  const profile=[[-1.48,-.27],[-1.12,-.56],[-.45,-.46],[-.22,-.23],[.72,-.21],[.95,-.03],[.82,.36],[.27,.46],[-.71,.38],[-1.48,.19]];
  plate(gun,C.purpleGun,0,.19,.17,profile,.42,.071,[0,HALF,0]);
  box(gun,C.gunShade,0,.08,-1.32,.40,.52,1.45,-.09);box(gun,C.purpleGun,0,.18,-1.96,.48,.80,.21,-.09);
  box(gun,C.gunShade,0,-.26,-.17,.36,.65,.43,-.18);box(gun,C.gunEdge,.27,.29,.51,.06,.29,.74);
  tube(gun,C.gunShade,0,.12,1.60,.255,2.10,HALF);
  tube(gun,C.purpleGun,0,.12,3.15,.160,1.68,HALF,0,.204);
  tube(gun,C.gunShade,0,.12,4.13,.19,.67,HALF);tube(gun,C.gunEdge,0,.12,4.49,.196,.10,HALF);
  tube(gun,C.black,0,.12,4.55,.128,.035,HALF);
  box(gun,C.grey,0,.58,.48,.24,.43,.29);
  tube(gun,C.purpleGun,0,.96,.58,.34,.77,HALF,0,.245);
  tube(gun,C.gunEdge,0,.96,.986,.34,.10,HALF);
  tube(gun,C.yellow,0,.96,1.05,.255,.045,HALF);
}

function tankLower(T,w,{body}){
  const {plate,loft,tube,box,bar}=w;
  // The two crawler pods flank a low, indigo wedge. Its projecting nose is a recessed intake, not a flat glacis.
  loft(body,C.deepBlue,0,1.65,.05,[[-1.02,1.58,2.78,.05],[-.80,2.12,3.49,.07],[.11,2.43,4.08,.30],[.55,2.62,3.98,.24],[.88,2.48,3.28,-.30]],4.65);
  loft(body,C.indigo,0,2.90,-.02,[[-.77,2.74,4.00,.42],[-.59,2.83,4.20,.28],[.12,2.65,3.68,.04],[.72,2.38,2.75,-.43],[.96,1.94,2.21,-.51]],4.0);
  plate(body,C.deepBlue,0,2.20,4.36,[[-2.36,-.40],[2.36,-.40],[2.46,.01],[2.27,.28],[-2.27,.28],[-2.48,.01]],.11,.07,[-.14,0,0]);
  plate(body,C.black,0,2.20,4.49,[[-1.54,-.16],[1.54,-.16],[1.66,.13],[-1.66,.13]],.035,.025,[-.15,0,0]);
  box(body,C.blue,0,2.26,4.56,2.68,.085,.10,-.17);
  for(const s of [-1,1]){
    tube(body,C.gunShade,s*1.99,2.17,4.53,.24,.12,HALF);
    tube(body,C.grey,s*1.99,2.17,4.61,.16,.068,HALF);
    loft(body,C.deepBlue,s*1.31,3.47,1.42,[[-.22,.43,.85],[.05,.51,.74,-.14],[.24,.35,.48,-.35]],3.5);
    for(let i=0;i<4;i++)box(body,C.blue,s*1.32,3.735,.92+i*.13,.51,.044,.062,.20);
    for(let i=0;i<5;i++)box(body,C.deepBlue,s*1.32,3.64,-2.27-i*.18,.76,.091,.09,-.20);
  }
  for(const side of [-1,1]){
    // Independent sprocket housings surround the rear maintenance grille.
    plate(body,C.deepBlue,side*1.26,2.33,-3.69,[[-.76,-.48],[.78,-.48],[.89,-.10],[.54,.57],[-.52,.57],[-.86,.09]],.30,.053,[0,Math.PI,0]);
    for(let j=0;j<5;j++)box(body,C.steel,side*1.26,2.02+j*.14,-4.01,.96,.059,.100,-.25);
    for(const off of [-.24,.24])bar(body,C.sageShade,[side*1.99+off,1.96,4.07],[side*1.99+off,1.62,4.26],.052);
    bar(body,C.sageShade,[side*1.99-.24,1.62,4.26],[side*1.99+.24,1.62,4.26],.052);
  }
  tube(body,C.black,0,3.87,-.16,1.79,.30);
  tube(body,C.steel,0,4.02,-.16,1.71,.15);
  const wheels=[];
  function wheel(x,y,z,r,outer,style){
    const g=joint(T,body,style+' wheel',x,y,z);wheels.push([g,r]);
    tube(g,style==='idler'?C.sageShade:C.tire,0,0,0,r,1.13,0,HALF);
    const s=outer,xx=s*.64;
    tube(g,C.sageShade,xx,0,0,r*.89,.20,0,HALF);tube(g,C.steel,xx+s*.09,0,0,r*.72,.11,0,HALF);
    tube(g,C.track,xx+s*.15,0,0,r*.61,.075,0,HALF);
    const count=style==='drive'?10:6;
    for(let i=0;i<count;i++){
      const a=TAU*i/count,y=Math.sin(a)*r*.46,z=Math.cos(a)*r*.46;
      tube(g,C.charcoal,xx+s*.20,y,z,r*.095,.042,0,HALF,undefined,12);
      if(style!=='bogie')tube(g,C.grey,xx+s*.225,y,z,r*.045,.033,0,HALF,undefined,8);
    }
    tube(g,C.sageShade,xx+s*.23,0,0,r*.27,.12,0,HALF);tube(g,C.grey,xx+s*.31,0,0,r*.13,.07,0,HALF,undefined,10);
  }
  const trackX=3.37;
  for(const s of [-1,1]){
    const x=s*trackX;
    // An angular inboard plate backs the bogie suspension but leaves the outer track run fully exposed.
    plate(body,C.deepBlue,x-s*.65,0,0,[[-3.62,.77],[3.71,.86],[4.12,1.91],[2.72,3.30],[.35,3.90],[-2.20,2.86],[-3.80,1.98]],.50,.07,[0,-HALF,0]);
    for(const z of [-2.45,-.81,.83,2.45]){
      bar(body,C.steel,[x+s*.31,1.06,z],[x+s*.31,2.32,z-.53],.19);
      wheel(x,1.04,z,.907,s,'bogie');
    }
    wheel(x,1.24,-3.68,1.01,s,'drive');wheel(x,2.13,3.73,1.055,s,'idler');
    wheel(x,2.89,.05,.53,s,'return');
    // Armored inserts protect the top run from the inside. The leading idler can be seen from the nose.
    plate(body,C.indigo,x-s*.28,0,-.02,[[-3.45,1.99],[-.17,3.71],[1.81,3.60],[3.23,3.17],[3.59,2.82],[.09,3.17],[-2.63,1.91]],.50,.055,[0,-HALF,0]);
    const cheek=[[-3.4,1.78],[-2.75,2.40],[-.31,3.31],[1.67,3.41],[2.77,2.91],[2.61,2.38],[.41,2.29],[-1.49,1.86]];
    plate(body,C.deepBlue,x+s*.53,0,-.045,cheek,.12,.050,[0,-HALF,0]);
    plate(body,C.indigo,x+s*.62,0,-.045,cheek.map(([z,y])=>[z*.95,2.52+(y-2.52)*.85]),.10,.052,[0,-HALF,0]);
    for(const z of [-2.45,-.55,1.83])tube(body,C.steel,x-s*.54,2.21,z,.39,1.31,0,HALF);
  }
  // The loop climbs above its idler before descending to the rear, as on the RX-75 setting sheet.
  const rail=[[-3.79,.15],[-2.17,.11],[.10,.11],[2.18,.12],[3.19,.32],[4.17,.98],[4.75,1.67],[4.80,2.38],[4.41,2.99],[3.28,3.57],[1.55,4.07],[.01,4.10],[-1.35,3.56],[-2.77,2.85],[-3.91,2.39],[-4.56,1.88],[-4.75,1.20],[-4.43,.52]];
  const path=new T.CatmullRomCurve3(rail.map(([z,y])=>new T.Vector3(0,y,z)),true,'centripetal');
  const count=53,length=path.getLength(),sample=512;
  const curve=Array.from({length:sample+1},(_,i)=>path.getPointAt((i%sample)/sample));
  // Continuous dark belt leaves no daylight between pads. Pin bores, end connectors, guide horns and grousers are modeled into each shoe.
  for(const s of [-1,1]){
    const pos=[],idx=[],n=112;
    for(let i=0;i<n;i++){
      const q=path.getPointAt(i/n),t=path.getTangentAt(i/n),dy=-t.z,dz=t.y;
      for(const [dx,o]of [[-.80,-.085],[.80,-.085],[.80,.045],[-.80,.045]])pos.push(s*trackX+dx,q.y+dy*o,q.z+dz*o);
    }
    for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4,k=((i+1)%n)*4;idx.push(a,b,k+j,b,k+(j+1)%4,k+j);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:C.tire,side:T.DoubleSide,metalness:.27,roughness:.76}));body.add(mesh);
  }
  const pad=new T.Group(),pitch=length/count;
  box(pad,C.track,0,0,0,1.91,.125,pitch*.94);
  box(pad,C.sageShade,0,.106,-.025,1.33,.103,pitch*.52);
  for(const s of [-1,1]){
    box(pad,C.steel,s*.81,.080,0,.22,.080,pitch*.87);
    tube(pad,C.track,s*.89,-.015,pitch*.34,.105,.31,0,HALF,undefined,12);
    tube(pad,C.charcoal,s*1.05,-.015,pitch*.34,.057,.028,0,HALF,undefined,10);
  }
  box(pad,C.charcoal,0,-.13,.035,.16,.20,.20);
  const shoes=new T.InstancedMesh(w.instanceGeometry(pad),w.mat,count*2);
  shoes.name='Linked track shoes';shoes.instanceMatrix.setUsage(T.DynamicDrawUsage);shoes.frustumCulled=false;
  shoes.castShadow=true;shoes.receiveShadow=true;body.add(shoes);
  const pose=new T.Object3D();
  return function moveTracks(travel,turn=0){
    for(let row=0;row<2;row++){
      const side=row?1:-1,phase=travel+turn*side*trackX;
      for(let i=0;i<count;i++){
        const k=(((i/count-phase/length)%1)+1)%1*sample,j=Math.floor(k),s=k-j;
        const a=curve[j],b=curve[j+1];
        pose.position.set(side*trackX,a.y+(b.y-a.y)*s,a.z+(b.z-a.z)*s);
        // Rail is wound noseward along the bottom run, so the shoe outer normal points down there.
        pose.rotation.x=Math.PI-Math.atan2(b.y-a.y,b.z-a.z);pose.updateMatrix();shoes.setMatrixAt(row*count+i,pose.matrix);
      }
    }
    shoes.instanceMatrix.needsUpdate=true;
    for(const [g,r]of wheels)g.rotation.x=(travel+Math.sign(g.position.x)*turn*trackX)/r;
  };
}

function cannonLegs(T,w,u){
  const {loft,tube,bar,box,plate}=w;
  for(const [i,s] of [-1,1].entries()){
    const hip=joint(T,u.waist,'Hip '+i,s*1.17,-.48,.005);u.thigh.push(hip);
    const knee=joint(T,hip,'Knee '+i,0,-3.47,0);u.shin.push(knee);
    const ankle=joint(T,knee,'Ankle '+i,0,-3.56,.04);u.foot.push(ankle);
    tube(hip,C.charcoal,0,-.04,0,.64,1.30,0,HALF);
    loft(hip,C.redShadow,0,-1.59,0,[[-1.73,.59,.66],[-1.45,.83,.91],[-.41,.91,1.02],[.69,.89,.96],[1.26,.67,.73]],2.70);
    loft(hip,C.scarlet,0,-1.71,.16,[[-1.43,.61,.67],[-1.19,.82,.89],[-.35,.92,1.01],[.67,.86,.97],[1.27,.59,.63]],2.82);
    loft(hip,C.vermilion,s*.52,-1.81,.08,[[-1.32,.29,.67],[-1.12,.40,.79],[.58,.37,.78],[1.05,.26,.57]],3,[0,0,-s*.04]);
    box(hip,C.redShadow,0,-2.20,1.091,.047,.86,.025,-.085);
    tube(knee,C.charcoal,0,.0,0,.69,1.57,0,HALF);
    tube(knee,C.redShadow,s*.76,.0,0,.52,.16,0,HALF);tube(knee,C.vermilion,s*.865,.0,0,.38,.08,0,HALF);
    tube(knee,C.steel,s*.914,.0,0,.14,.038,0,HALF,undefined,12);
    const shield=[[-.69,.32],[-.52,.81],[-.15,1.04],[.23,.96],[.61,.53],[.70,-.10],[.50,-.60],[.09,-.87],[-.29,-.73],[-.65,-.23]];
    plate(knee,C.redShadow,0,-.02,.60,shield,.40,.095);
    loft(knee,C.scarlet,0,-.025,.83,[[-.79,.16,.16],[-.60,.40,.35],[-.08,.60,.40],[.35,.54,.41],[.72,.31,.33],[.88,.12,.19]],2.40);
    // The patella is a broad divided shield with a central fold, over a separate knee hinge.
    for(const half of [-1,1]){
      const branch=[[0,.85],[.34,.63],[.60,.23],[.58,-.26],[.27,-.67],[.06,-.74]];
      plate(knee,half===-1?C.scarlet:C.vermilion,0,-.025,1.15,branch.map(([x,y])=>[half*x,y]),.095,.045,[.08,half*.29,0]);
    }
    // The shin shells flare around the ankle actuator and form a continuous front ridge below the kneecap.
    loft(knee,C.redShadow,0,-1.95,-.04,[[-1.63,.81,.84],[-1.42,1.00,1.08],[-.35,1.05,1.24,-.12],[.57,.95,1.05,-.08],[1.31,.63,.69]],2.85);
    loft(knee,C.vermilion,0,-1.95,.22,[[-1.45,.78,.81,.03],[-1.28,.97,1.01],[-.49,.99,1.055,-.01],[.60,.85,.91,-.03],[1.15,.59,.65]],3.05);
    loft(knee,C.scarlet,0,-2.08,.91,[[-1.21,.44,.28,.13],[-1.03,.58,.38,.10],[.70,.53,.38],[1.01,.40,.23]],3.42);
    box(knee,C.redShadow,0,-2.13,1.348,.046,1.52,.029,-.036);
    for(const xx of [-.35,.35])bar(knee,C.steel,[xx,-2.83,-.81],[xx,-3.55,-.38],.12);
    tube(ankle,C.sageShade,0,-.03,0,.64,1.61,0,HALF);
    tube(ankle,C.sage,s*.82,-.03,0,.51,.14,0,HALF);tube(ankle,C.steel,s*.905,-.03,0,.29,.047,0,HALF);
    // The gray boots have an angular toe, raised dark sole, ankle cuff and a distinct heel.
    loft(ankle,C.charcoal,0,-.78,.43,[[-.45,.94,1.65],[-.31,1.08,1.82],[-.08,1.08,1.83],[.02,.97,1.68]],4.1);
    loft(ankle,C.sageShade,0,-.72,.43,[[-.25,1.03,1.73],[-.13,1.08,1.81],[.26,1.02,1.60,-.11],[.52,.89,1.09,-.29]],3.9);
    loft(ankle,C.sage,0,-.58,.70,[[-.25,.94,1.42,.18],[-.06,1.02,1.56,.11],[.30,.91,1.19,-.13],[.60,.67,.68,-.35]],3.62);
    const toe=[[-.89,-.11],[.86,-.11],[.81,.12],[.64,.25],[-.62,.25],[-.83,.13]];
    plate(ankle,C.sageShade,0,-.75,2.17,toe,.054,.019,[-.42,0,0]);
    for(const z of [-.59,-.11,.38,.86,1.34])box(ankle,C.grey,s*1.016,-1.00,z,.053,.097,.22);
    // The sole has two recessed heel blocks and a front toe bumper on its visible leading edge.
    for(const side of [-1,1]){
      plate(ankle,C.sageShade,side*.53,-.42,1.01,[[-.38,-.22],[.35,-.22],[.44,.15],[.32,.40],[-.21,.41],[-.41,.10]],.11,.032,[-.52,side*.16,side*.026]);
      box(ankle,C.charcoal,side*.63,-1.04,-.90,.49,.159,.48);
    }
    if(i===1)numberMark(w,knee,'108',.39,-1.91,1.357,.080);
  }
}

export function buildArtillerySuit(T,root,id){
  const tank=id==='guntank',w=foundry(T);
  if(!tank)return buildGuncannon(T,root,w);
  const body=joint(T,root,'Suspension');
  const waist=joint(T,body,'Core block',0,tank?4.99:8.75,tank?-.16:0);
  const chest=joint(T,waist,'Upper hull',0,tank?1.16:1.00,0);
  const head=joint(T,chest,'Head',0,tank?4.21:4.47,.11);
  const u={root,body,waist,chest,head,tank,shoulder:[],elbow:[],thigh:[],shin:[],foot:[],mount:[],slide:[],muzzles:[],treads:null};
  upperHull(T,w,u);federationArmor(w,u);heads(w,u);cannonsAndArms(T,w,u);
  if(tank){u.treads=tankLower(T,w,u);u.treads(0);}
  else cannonLegs(T,w,u);
  w.finish();return u;
}
