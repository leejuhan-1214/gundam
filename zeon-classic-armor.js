import {buildGelgoog} from './gelgoog-model.js';
import {gyanTorso,gyanLimbs,gyanLoadout} from './gyan-model.js';
// Original mesh construction from the RX-78 television series mechanical drawings, in the model's +Z facing frame.
// https://gundam-official.com/series/mobile-suit-gundam
const jointMetal=0x444b57,dark=0x232a36,black=0x151a25,alloy=0x808896;
const front=[Math.PI/2,0,0],side=[0,0,Math.PI/2],tau=Math.PI*2;

// Make the front and back of an armor pressing from separate three-dimensional outlines.
// Duplicated face vertices at the folded edge give the bevels their own lighting normals.
function shell(T,p,outline,back,tint,backTint=tint){
  const middle=points=>points.reduce((acc,v)=>acc.add(new T.Vector3(...v)),new T.Vector3()).divideScalar(points.length);
  const outward=middle(outline).sub(middle(back)).normalize();
  function face(points,normal,color){
    const axis=Math.abs(normal.y)>.86?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
    const u=axis.cross(normal).normalize(),v=new T.Vector3().crossVectors(normal,u),verts=points.map(a=>new T.Vector3(...a));
    const flat=verts.map(pt=>new T.Vector2(pt.dot(u),pt.dot(v)));
    const index=T.ShapeUtils.triangulateShape(flat,[]).flat();if(!index.length)return;
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex(index);geo.computeVertexNormals();geo.userData.armorFinish=true;
    p.base.push({geo,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
  }
  face(outline,outward,tint);face(back,outward.clone().negate(),backTint);
  const center=middle(outline);
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length,edge=[outline[i],outline[j],back[j],back[i]];
    const n=middle(edge).sub(center);n.addScaledVector(outward,-n.dot(outward)).normalize();face(edge,n,backTint);
  }
}
function panel(T,p,path,tint,edge,depth=.10,bevel=.065){
  const cx=path.reduce((n,q)=>n+q[0]/path.length,0),cy=path.reduce((n,q)=>n+q[1]/path.length,0);
  const front=path.map(([x,y,z])=>[x+(cx-x)*bevel,y+(cy-y)*bevel,z+depth]);
  shell(T,p,front,path,tint,edge);
}
const mirror=(path,s)=>path.map(([x,y,z])=>[s*x,y,z]);
function port(T,p,at,n,r,ring,bore,core=null){
  const v=new T.Vector3(...n).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v);
  const layer=(color,rr,h,bias)=>{
    const pos=at.map((a,k)=>a+v.getComponent(k)*bias);
    p.disk(color,pos,rr,h);p.base[p.base.length-1].q=q;
  };
  layer(ring,r,.13,0);layer(black,r*.81,.066,.082);layer(bore,r*.57,.030,.125);
  if(core!==null)layer(core,r*.26,.029,.152);
}
function straps(p,path,tint,r=.035){for(let i=1;i<path.length;i++)p.bar(tint,path[i-1],path[i],r);}
function scanner(p,reach,r){
  p.disk(black,[0,0,reach-.035],r*1.32,.13,front);
  p.disk(jointMetal,[0,0,reach+.028],r*1.12,.070,front);
  p.ell(0xfb589c,[0,0,reach+.073],[r,r*.91,.071],undefined,true);
  p.ell(0xffd9e8,[-r*.23,r*.20,reach+.135],[r*.34,r*.34,.020],undefined,true);
}
function powerSleeve(p,at,r,h,color,n){
  for(let i=0;i<n;i++){
    const f=i/(n-1),rr=r*(.93+.08*Math.sin(f*Math.PI)),hh=h/n,yy=at[1]-f*(h-hh);
    p.hull(color,[at[0],yy,at[2]],[[-hh*.53,rr*.89,rr*.90],[-hh*.40,rr,rr*1.02],[hh*.37,rr*1.015,rr*1.01],[hh*.53,rr*.88,rr*.89]],2.16);
  }
}
function seaTorso(T,rig,p){
  const {armor,plate,torso,trim}=p,{hip,chest,head,eye}=rig;
  chest.hull(torso,[0,-.70,-.03],[[-.92,1.27,.92],[-.66,1.46,1.04],[-.46,1.48,1.05],[-.34,1.38,.98],[-.22,1.53,1.10],[.43,1.57,1.13]],2.28);
  hip.hull(armor,[0,-.16,0],[[-1.68,.47,.67,.13],[-1.34,.90,.94,.10],[-.56,1.47,1.19],[.26,1.77,1.26],[.65,1.63,1.18]],2.55);
  for(const s of [-1,1])panel(T,hip,mirror([[.08,.37,1.20],[1.39,.32,.94],[1.56,-.17,.69],[.86,-1.49,.90],[.48,-1.62,.98],[.11,-1.24,1.05]],s),armor,dark,.085);
  panel(T,hip,[[-.43,.34,1.22],[.43,.34,1.22],[.53,.03,1.25],[.37,-.24,1.26],[-.37,-.24,1.26],[-.53,.03,1.25]],torso,armor,.07);
  // The pressure hull and face are continuous. Only the shallow optical dome turns within the collar.
  chest.hull(plate,[0,.64,0],[[-.99,1.55,1.18],[-.68,2.03,1.49],[-.15,2.59,1.81],[.65,3.04,2.03],[1.48,3.13,2.04],[2.16,2.89,1.95],[2.69,2.55,1.77],[2.94,2.17,1.57]],2.23);
  // Build the louvers on the true curved pressure hull. A planar insert would cut through the shell at the corners.
  const shellRows=[[.49,2.59,1.81],[1.29,3.04,2.03],[2.12,3.13,2.04],[2.80,2.89,1.95],[3.33,2.55,1.77]];
  function faceDepth(x,y){
    let a=shellRows[0],b=shellRows[1];
    for(let i=1;i<shellRows.length-1&&y>shellRows[i][0];i++){a=shellRows[i];b=shellRows[i+1];}
    const t=(y-a[0])/(b[0]-a[0]),rx=a[1]+(b[1]-a[1])*t,rz=a[2]+(b[2]-a[2])*t;
    return rz*Math.max(0,1-Math.pow(Math.abs(x/rx),2.23))**(1/2.23);
  }
  for(const s of [-1,1]){
    const insert=(color,us,ue,vs,ve,rise)=>{
      const ps=[],ix=[];
      for(let j=0;j<=2;j++)for(let i=0;i<=8;i++){
        const u=us+(ue-us)*i/8,v=vs+(ve-vs)*j/2;
        const x=(.44+.62*v)*(1-u)+(2.49-.19*v)*u,top=2.37+.16*u,lower=1.90-.86*u,y=top+(lower-top)*v;
        ps.push(s*x,y,faceDepth(x,y)+rise);
      }
      for(let j=0;j<2;j++)for(let i=0;i<8;i++){
        const a=j*9+i;if(s>0)ix.push(a,a+9,a+1,a+1,a+9,a+10);else ix.push(a,a+1,a+9,a+1,a+10,a+9);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals();chest.base.push({geo:g,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
    };
    insert(trim,0,1,0,1,.045);insert(black,.041,.957,.055,.932,.071);
    for(const v of [.23,.45,.67])insert(trim,.075,.93,v,v+.088,.11);
    const gx=s*1.77,gy=2.96,gz=faceDepth(gx,gy)+.05,n=new T.Vector3(s*.33,.44,.83).normalize(),right=new T.Vector3(1,0,0).projectOnPlane(n).normalize(),up=new T.Vector3().crossVectors(n,right);
    port(T,chest,[gx,gy,gz],n.toArray(),.434,trim,black);
    const center=new T.Vector3(gx,gy,gz).addScaledVector(n,.155);
    for(const y of [-.19,-.09,.01,.11,.21]){
      const w=Math.sqrt(.296*.296-y*y),start=center.clone().addScaledVector(up,y);chest.bar(trim,start.clone().addScaledVector(right,-w).toArray(),start.clone().addScaledVector(right,w).toArray(),.020);
    }
    chest.hull(armor,[s*1.17,1.57,-1.63],[[-1.47,.55,.55],[-1.17,.76,.76],[1.43,.82,.78],[1.92,.69,.69],[2.18,.43,.41],[2.24,.16,.18]],2.08);
    chest.disk(dark,[s*1.17,.09,-1.63],.58,.14);
    chest.hull(torso,[s*1.17,1.53,-1.63],[[.48,.82,.796],[.58,.82,.796]],2.08);
  }
  // The oyster-shaped lower breast has one continuous stamped surface, folded very gently at its centerline.
  const rows=[[-.04,.76,1.73,1.78],[.38,1.91,1.71,2.11],[.72,2.02,1.75,2.19],[1.17,1.41,1.98,2.23],[1.62,.62,2.14,2.24],[1.86,.21,2.18,2.24]];
  const pos=[],idx=[];
  for(const [y,w,edge,crown] of rows)for(let k=0;k<=12;k++){
    const x=k/6-1;pos.push(x*w,y,crown+(edge-crown)*x*x);
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<12;i++){
    const a=(j-1)*13+i;idx.push(a,a+1,a+13,a+1,a+14,a+13);
  }
  const skin=new T.BufferGeometry();skin.setAttribute('position',new T.Float32BufferAttribute(pos,3));skin.setIndex(idx);skin.computeVertexNormals();skin.userData.armorFinish=true;
  chest.base.push({geo:skin,color:plate,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
  // A pressed crease at mid-breast and two service seams follow the form below the green hexagon.
  for(const s of [-1,1]){
    straps(chest,mirror([[.09,1.40,2.27],[.59,1.28,2.22],[1.18,1.06,2.08],[1.67,.91,1.85]],s),trim,.035);
    straps(chest,mirror([[.08,.11,1.92],[.35,.28,2.01],[.36,.56,2.17]],s),torso,.026);
  }
  panel(T,chest,[[0,2.08,2.24],[.31,1.91,2.28],[.34,1.59,2.30],[0,1.37,2.29],[-.34,1.59,2.30],[-.31,1.91,2.28]],0x84b6b1,torso,.053,.03);
  head.hull(black,[0,0,0],[[-.10,2.16,1.59,.03],[.20,2.18,1.64,.03],[.36,2.10,1.61,.04]],2.19);
  head.hull(plate,[0,0,0],[[.31,2.24,1.72,.04],[.45,2.22,1.72,.04],[.76,2.03,1.56,.04],[1.05,1.69,1.34,.02],[1.32,1.14,.96],[1.48,.62,.54],[1.52,.11,.13]],2.11);
  for(const s of [-1,1]){
    for(const [x,z,y] of [[.77,1.09,1.04],[1.61,.18,.98],[.89,-.91,1.12]])port(T,head,[s*x,y+.12,z],[s*x*.40,.87,z*.66],.30,plate,black);
    head.bar(plate,[s*1.24,-.025,1.48],[s*1.08,.37,1.60],.061);
  }
  scanner(eye,1.69,.213);
}
// Open rows keep the recessed visor, skirt underside and rolled armor cuffs visible.
function curvedPressing(T,p,color,rows,steps,point,reverse=false){
  const vertices=[],indices=[];
  for(let j=0;j<rows.length;j++)for(let k=0;k<=steps;k++){
    vertices.push(...point(rows[j],k/steps));
    if(j===0||k===0)continue;
    const d=j*(steps+1)+k,a=d-steps-2,b=a+1,c=d-1;
    if(reverse)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
  geo.computeVertexNormals();geo.userData.armorFinish=true;
  p.base.push({geo,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
}
function seaLimbs(T,r,p,s){
  const {thigh,shin,foot,arm,fore,hand}=r;
  thigh.ell(black,[0,-.18,0],[.67,.66,.67]);thigh.bar(dark,[0,-.36,0],[s*.16,-2.80,.07],.55);
  powerSleeve(thigh,[s*.05,-.69,0],.84,2.75,p.link,3);
  shin.disk(dark,[0,-.05,0],.61,1.49,side);
  shin.hull(p.armor,[0,0,0],[[-3.58,1.29,1.23,-.08],[-3.41,1.42,1.33,-.10],[-2.68,1.40,1.38,-.18],[-1.70,1.36,1.34,-.20],[-.87,1.19,1.13,-.09],[-.34,.91,.87],[-.21,.69,.69]],2.35);
  // Folded knee armor is tall and diamond-shaped. The canoe-shaped calf falls back toward the heel.
  panel(T,shin,[[-.81,-.14,.84],[-.55,.58,.87],[0,1.18,.69],[.48,.66,.89],[.82,-.16,.86],[.40,-1.06,1.17],[0,-1.43,1.23],[-.48,-.96,1.15]],p.armor,p.trim,.115,.062);
  panel(T,shin,[[-.73,-3.43,1.04],[-.51,-2.55,1.28],[0,-2.31,1.32],[.57,-2.57,1.26],[.82,-3.42,1.05]],p.armor,p.trim,.085);
  for(const dx of [-1,1])port(T,shin,[dx*1.25,-2.59,-.28],[dx,0,0],.23,p.trim,dark);
  foot.hull(dark,[0,0,0],[[-.85,1.20,1.67,.52],[-.73,1.28,1.75,.52],[-.49,1.29,1.75,.52]],3.43);
  foot.hull(p.armor,[0,0,0],[[-.53,1.28,1.75,.52],[-.22,1.33,1.76,.49],[.08,1.20,1.51,.42],[.34,.91,.99,.14],[.58,.66,.61,.01]],3.18);
  panel(T,foot,[[-.65,.18,1.87],[-.57,.42,1.44],[.56,.42,1.44],[.65,.18,1.87]],p.armor,p.trim,.055);
  arm.ell(p.link,[s*.08,-.09,0],[.83,.86,.84]);powerSleeve(arm,[s*.14,-.51,0],.91,2.27,p.link,3);
  fore.ell(dark,[0,-.05,0],[.83,.72,.83]);fore.hull(p.armor,[0,0,0],[[-2.36,1.08,1.06],[-2.17,1.17,1.12],[-1.79,1.13,1.10],[-.67,.97,.97],[-.09,.91,.90],[.28,.69,.68]],2.22);
  fore.hull(p.trim,[0,0,0],[[-2.39,1.082,1.065],[-2.28,1.132,1.084]],2.22);
  panel(T,fore,mirror([[.24,-2.12,1.05],[.77,-1.91,.89],[.76,-.58,.62],[.48,.09,.77],[.30,-.46,.95]],s),p.armor,p.trim,.065);
  hand.hull(p.trim,[0,-.13,0],[[-.46,.74,.72],[-.34,.89,.86],[.08,.87,.84],[.23,.71,.68]],2.08);
  // Three individually forged, hooked claws encircle the beam aperture; the tips sweep together.
  for(let k=0;k<3;k++){
    const a=k*tau/3+.33,dx=Math.sin(a),dz=Math.cos(a),cx=.72*dx,cz=.72*dz;
    hand.ell(jointMetal,[cx,-.27,cz],[.27,.27,.26]);
    hand.blade(p.claw,[[0,-.17,.70,.19,.20],[0,-.50,.86,.37,.34],[0,-1.02,1.09,.40,.32],[0,-1.59,1.12,.305,.233],[0,-2.16,.90,.18,.155],[0,-2.60,.69,.105,.095],[0,-2.94,.47,.012,.011]]);
    hand.base[hand.base.length-1].rot=[0,a,0];
  }
  hand.disk(black,[0,-.52,0],.44,.13);hand.disk(alloy,[0,-.60,0],.31,.08);hand.disk(0xb24f52,[0,-.65,0],.186,.04);hand.disk(0xf38f79,[0,-.681,0],.088,.027,undefined,true);
}
const gyanTools={surface:curvedPressing,port,panel};
const layout={
  zgok:{hip:7.75,breadth:1.49,arm:3.04,armY:2.71,upper:2.34,lower:2.40,knee:3.12,ankle:3.67,head:3.44,eye:.15,height:16.8},
  gyan:{hip:8.73,breadth:1.12,arm:2.33,armY:2.55,upper:2.37,lower:2.07,knee:3.42,ankle:3.93,head:3.12,eye:1.24,height:19.9},
};
export function buildClassicZeon(T,lib,kind,p){
  const family=kind.replace('char-','');
  if(family==='gelgoog')return buildGelgoog(T,lib,kind,p);
  const d=layout[family],sea=family==='zgok';
  const root=new T.Group(),joints={},paints=new Map();root.name=p.name;
  function socket(name,parent,at){
    const node=new T.Group();node.name=name;node.position.fromArray(at);(joints[parent]||root).add(node);joints[name]=node;return node;
  }
  function joint(name,parent,at){
    const node=socket(name,parent,at),paint=lib.components();paints.set(node,paint);return paint;
  }
  const hip=joint('Hip',null,[0,d.hip,0]),chest=joint('Chest','Hip',[0,sea?1.18:1.39,0]);
  const head=joint('Head','Chest',[0,d.head,0]),eye=joint('MonoEyeScanner','Head',[0,d.eye,0]);
  if(!sea)joints.Head.scale.setScalar(1.095);
  const rig={hip,chest,head,eye};
  if(sea)seaTorso(T,rig,p);else gyanTorso(T,rig,gyanTools);
  let shield;
  for(const [prefix,s] of [['L',1],['R',-1]]){
    const thigh=joint(prefix+'Thigh','Hip',[s*d.breadth,-.20,0]),shin=joint(prefix+'Shin',prefix+'Thigh',[s*(sea?.34:.13),-d.knee,.17]),foot=joint(prefix+'Foot',prefix+'Shin',[s*(sea?.22:.13),-d.ankle,-.09]);
    const arm=joint(prefix+'Arm','Chest',[s*d.arm,d.armY,0]),fore=joint(prefix+'Forearm',prefix+'Arm',[s*.18,-d.upper,.06]),hand=joint(prefix+'Hand',prefix+'Forearm',[0,-d.lower,.11]);
    const limb={thigh,shin,foot,arm,fore,hand};
    if(sea)seaLimbs(T,limb,p,s);else gyanLimbs(T,limb,p,s,gyanTools);
    if(s===1)shield=fore;
    // The shoulders rest away from the body; the driven pose adds local rotation to this neutral stance.
    joints[prefix+'Arm'].rotation.z=s*(sea?.215:.07);
  }
  const gun=joint('Gun','RHand',[0,-.32,.19]);
  if(sea){
    socket('Muzzle','RHand',[0,-.72,0]);socket('MeleeSocket','RHand',[.152,-2.94,.445]);
  }else{
    const sockets=gyanLoadout(T,{gun,shield},gyanTools);
    socket('Muzzle','LForearm',sockets.muzzle);socket('MeleeSocket','Gun',sockets.contact);
  }
  for(const [node,paint] of paints){
    for(const [parts,material] of [[paint.base,lib.coat],[paint.light,lib.glass]])if(parts.length){
      const mesh=new T.Mesh(lib.merged(parts),material);mesh.name=node.name+(material===lib.glass?'Optics':'Armor');mesh.castShadow=material!==lib.glass;mesh.receiveShadow=mesh.castShadow;node.add(mesh);
    }
  }
  root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root,true),factor=d.height/(box.max.y-box.min.y);
  root.scale.setScalar(factor);root.position.y=-box.min.y*factor;return root;
}
