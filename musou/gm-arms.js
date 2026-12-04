// RGM-79 forearms and BR-M-79C-1 beam spray gun. The dimensions are in the GM's
// design units (0.1 world units); +Z is forward along both weapon sockets.
// The HGUC 020 kit shows the open carry handle, vented emitter and exposed condenser rings:
// https://www.dalong.net/reviews/hg/h20/p/h20_4.jpg
const shell=0xd5e2d7,lip=0xe6ede0,shade=0xa5b9af,socket=0x414d50;
const gasket=0x313a41,finger=0x46515c,knuckle=0x53616c,recess=0x252d34;
const gun=0x44505b,gunDark=0x34404b,castSteel=0x64717a,black=0x212c33;
const tau=Math.PI*2,across=[0,0,Math.PI/2],axial=[Math.PI/2,0,0];
const chamfer=[[.74,1],[1,.71],[1,-.72],[.73,-1],[-.74,-1],[-1,-.71],[-1,.72],[-.73,1]];

// Eight flats with small bent return edges. Separate strips give the broad faces
// planar normals and round the form only across its shoulders and pressed cuff.
function armorPress(a,color,rows){
  for(let i=0;i<8;i++){
    const p=chamfer[i],q=chamfer[(i+1)%8];
    a.skin(color,rows,1,([y,w,d,z=0,x=0],u)=>[x+w*(p[0]+u*(q[0]-p[0])),y,z+d*(p[1]+u*(q[1]-p[1]))]);
  }
}

// A closed side elevation extruded across the gun's x-axis, with a shallow bevel.
// The sections are [z, y], read like the reference side view.
function sidePlate(a,color,outline,half,x=0,bevel=.10){
  let area=0;
  const n=outline.length;
  for(let i=0;i<n;i++){const p=outline[i],q=outline[(i+1)%n];area+=p[0]*q[1]-q[0]*p[1];}
  const ring=area>0?outline:outline.slice().reverse();
  const z=ring.reduce((v,p)=>v+p[0]/n,0),y=ring.reduce((v,p)=>v+p[1]/n,0);
  const rows=[[-half,.002],[-half,1-bevel],[-half*.69,1],[half*.69,1],[half,1-bevel],[half,.002]];
  a.skin(color,rows,n,([s,k],u)=>{const p=ring[Math.round(u*n)%n];return [x+s,y+k*(p[1]-y),z+k*(p[0]-z)];},true,true);
}

// Concentric surfaces are open through the bore. Chamfers run around the physical
// muzzle annulus; its outer and inner lips both end at the native +0.8m firing plane.
function turned(a,color,rows,n,start=0,arc=tau){
  a.skin(color,rows,n,([z,r],u)=>[r*Math.cos(start+u*arc),r*Math.sin(start+u*arc),z],arc===tau);
}

function palm(a,s,left,detail){
  const y=left?-5.90:0;
  if(!detail){
    // Separate pads only along the exposed outer edge; the back and enclosed
    // fingertips read as one volume at the crowd's normal screen distance.
    armorPress(a,finger,[[y-.98,.56,.71,-.08],[y-.72,.78,.86,-.05],[y+.58,.69,.74,-.04],[y+.73,.08,.09,-.04]]);
    for(let i=0;i<4;i++)a.box(i%2?finger:knuckle,[-s*.17,y-.72+.15*(i===3),-.62+i*.43],[1.02,.65,.34]);
    a.tube(knuckle,[-s*.55,y+.43,-.23],[-s*.78,y-.12,.58],.28,.23,6);
    return;
  }
  // Dorsum is on the outside of the forearm. Rounded pads leave the trigger finger
  // above the lower three knuckles and a socket through the palm for the saber.
  armorPress(a,finger,[[y-1.02,.44,.65,-.08,s*.12],[y-.81,.77,.87,-.08,s*.12],
    [y+.43,.79,.83,-.02,s*.10],[y+.76,.51,.66,-.07,s*.10],[y+.78,.02,.02,-.07,s*.10]]);
  const outside=s*.69;
  if(detail){
    sidePlate(a,knuckle,[[-.69,y-.49],[-.52,y+.29],[-.17,y+.50],[.48,y+.22],[.58,y-.52],[.23,y-.72]],.15,outside);
    for(const offset of [-.32,.14])a.box(finger,[s*.83,y-.11,offset],[.08,.69,.085],[.16,0,0]);
  }
  for(let i=0;i<4;i++){
    const z=-.64+i*.43,index=i===3,base=y+(index?.06:-.18),w=index?.35:.34;
    armorPress(a,i%2?finger:0x414c56,[
      [base-.92,.43,w*.41,z-.04,-s*.11],
      [base-.76,.58,w*.51,z-.03,-s*.09],
      [base-.33,.60,w*.55,z,-s*.07],
      [base-.12,.45,w*.51,z+.02,-s*.09]
    ]);
    if(detail)sidePlate(a,knuckle,[[z-.13,base-.76],[z-.16,base-.43],[z+.13,base-.37],[z+.15,base-.69]],.075,-s*.66);
  }
  a.tube(knuckle,[-s*.55,y+.57,-.26],[-s*.88,y+.22,.19],.26,.30,detail?9:6);
  a.tube(finger,[-s*.86,y+.24,.17],[-s*.75,y-.19,.62],.30,.21,detail?9:6);
}

function forearm(a,s,detail){
  // The rotating elbow remains visible in the triangular opening above the
  // gauntlet. Its hinge is exactly at the parent upper arm's end.
  const n=detail?16:9;
  a.cylinder(socket,[0,-.05,-.02],.88,.88,2.12,across,n);
  if(detail){
    a.cylinder(shade,[s*1.07,-.05,-.02],.70,.70,.17,across,16);
    a.cylinder(gasket,[s*1.17,-.05,-.02],.43,.43,.08,across,14);
    a.cylinder(knuckle,[s*1.22,-.05,-.02],.22,.22,.07,across,12);
  }
  // The upper opening is canted and the cuff flares a little at the wrist.
  // Along the rear ridge the two halves have a shallow crease rather than thick decoration.
  armorPress(a,shell,[[-4.73,1.18,1.20,.015],[-4.55,1.45,1.44,.025],[-4.09,1.50,1.45,.04],
    [-2.62,1.40,1.37,.11],[-1.16,1.22,1.16,.15],[-.74,1.04,1.01,.18],[-.63,.69,.70,.19],[-.63,.02,.02,.19]]);
  armorPress(a,shade,[[-4.99,.98,1.03,.00],[-4.88,1.30,1.30,.015],[-4.62,1.46,1.43,.028],[-4.53,1.41,1.39,.030]]);
  a.cylinder(gasket,[0,-5.14,-.02],.89,.72,.71,undefined,detail?14:8);
  if(detail){
    for(const x of [-.73,.73])a.box(shade,[x,-1.11,1.22],[.11,.11,.35],[.12,0,0]);
    sidePlate(a,lip,[[-.68,-1.27],[.54,-1.32],[.80,-1.65],[.83,-3.67],[.67,-4.06],[-.65,-4.12],[-.83,-3.84],[-.76,-1.67]],.045,s*1.39);
    for(const z of [-.69,.69])a.box(shade,[s*1.416,-3.56,z],[.055,.49,.055]);
    // Inset pair of screws sits on the back, visible in the normal chase view.
    for(const x of [-.84,.84])a.cylinder(shade,[x,-4.22,-1.38],.105,.10,.065,axial,8);
  }
  if(s>0){
    // handL is exclusively the independently animated shield. Only a short trunnion
    // leads to it, with the left glove staying at the actual end of the forearm.
    a.cylinder(socket,[1.78,-3,.0],.59,.60,.78,across,detail?14:8);
    palm(a,s,true,detail);
  }
}

function hilt(a,detail){
  if(!detail){
    turned(a,shade,[[-1.17,.38],[-.97,.47],[.90,.4],[1.30,.55],[1.68,.52]],8);
    turned(a,socket,[[1.65,.52],[1.94,.48],[1.98,.22]],8);
    return;
  }
  const n=16;
  turned(a,shade,[[-1.17,.36],[-1.12,.48],[-.86,.49],[.76,.40],[1.51,.48]],n);
  if(detail)for(const z of [-.67,-.30,.07])turned(a,socket,[[z,.40],[z+.14,.40]],n);
  turned(a,lip,[[.82,.42],[1.04,.54],[1.57,.58],[1.72,.52]],n);
  turned(a,socket,[[1.68,.52],[1.88,.54],[1.98,.45],[1.98,.22]],n);
  a.cylinder(gasket,[0,0,1.94],.23,.23,.04,axial,n);
}

function sprayGun(a,detail){
  if(!detail){
    // Broad planes and the open carry handle carry the kit silhouette past
    // the player. The milled slots and individual fasteners are hero details.
    a.box(gun,[0,.02,.61],[1.65,1.78,4.72]);
    turned(a,gunDark,[[-3.32,.44],[-3.12,.59],[-1.70,.59]],8);
    a.tube(gunDark,[0,.70,-1.60],[0,2.07,-.68],.35,.31,5);
    a.box(gun,[0,2.12,.49],[.82,.46,2.62]);
    a.tube(gunDark,[0,2.06,1.72],[0,.88,2.87],.32,.39,5);
    a.box(gunDark,[0,-1.69,-.06],[.85,1.78,.84],[-.20,0,0]);
    a.box(gun,[0,-1.90,1.08],[.46,.27,1.75]);
    a.box(gun,[0,-1.39,1.86],[.46,1.14,.32],[-.13,0,0]);
    a.box(gunDark,[0,-1.48,3.41],[1.44,1.52,1.80],[-.05,0,0]);
    turned(a,black,[[2.91,.70],[4.73,.67]],8);
    for(const z of [3.18,3.76,4.30])turned(a,gun,[[z,.72],[z+.10,.86],[z+.30,.76]],8);
    turned(a,gun,[[4.49,.72],[4.79,.87],[7.76,.60]],10);
    turned(a,gunDark,[[7.69,.60],[7.88,.65],[8,.59],[8,.40],[7.66,.34]],10);
    return;
  }
  const n=20;
  // Rear power cell, main receiver and stepped emitter are coaxial. Tall carrying
  // handle and underslung condenser give the BR-M-79C-1 its distinctive profile.
  sidePlate(a,gun,[[-2.17,-.47],[-1.76,-.97],[1.70,-.98],[3.17,-.72],[3.47,-.25],
    [3.40,.77],[2.76,1.03],[-.98,1.05],[-2.02,.70]],.86);
  turned(a,gunDark,[[-3.32,.43],[-3.18,.59],[-2.31,.62],[-2.11,.53],[-1.78,.53]],n);
  if(detail)turned(a,castSteel,[[-2.25,.58],[-2.21,.63],[-2.04,.63],[-1.99,.57]],n);
  // Three parts form a real opening under the carry handle.
  sidePlate(a,gunDark,[[-1.88,.71],[-1.17,.78],[-.36,1.95],[-.67,2.26],[-.99,2.18]],.43);
  sidePlate(a,gun,[[-.98,2.08],[-.66,1.87],[1.55,1.87],[1.94,2.15],[1.66,2.37],[-.64,2.37]],.43);
  sidePlate(a,gunDark,[[1.35,1.98],[1.81,2.27],[3.14,1.01],[2.69,.81],[2.31,.88]],.46);
  // The receiver strap bridges the upper rear of the pistol grip. A negative
  // space between guard and trigger stays visible when the hand closes around it.
  sidePlate(a,gunDark,[[-.53,-.72],[.52,-.71],[.36,-1.47],[.04,-2.62],[-.61,-2.59],[-.73,-2.40]],.46);
  sidePlate(a,gun,[[.10,-2.10],[.29,-1.84],[1.51,-1.75],[1.66,-.92],[1.99,-.91],[1.93,-1.98],[1.66,-2.15]],.24);
  if(detail)sidePlate(a,castSteel,[[.66,-.84],[.95,-.84],[.93,-1.25],[.62,-1.51],[.47,-1.42],[.66,-1.15]],.15);
  sidePlate(a,gunDark,[[2.49,-.75],[4.22,-.76],[4.41,-2.07],[4.19,-2.30],[2.68,-2.27],[2.47,-2.01]],.74);
  turned(a,black,[[2.99,.68],[3.21,.76],[4.77,.73],[4.93,.66]],n);
  for(const z of [3.29,3.79,4.27])turned(a,gun,[[z,.70],[z+.07,.87],[z+.25,.88],[z+.34,.72]],n);
  turned(a,black,[[4.48,.66],[4.64,.72],[7.87,.54],[7.96,.44],[7.58,.33]],n);
  const segments=detail?4:3;
  for(let i=0;i<segments;i++){
    const gap=detail?.12:.17,start=i*tau/segments+gap,arc=tau/segments-2*gap;
    turned(a,gun,[[4.54,.72],[4.75,.87],[5.04,.86],[7.57,.63],[7.88,.62],[8,.56]],detail?7:4,start,arc);
  }
  turned(a,gunDark,[[7.79,.57],[7.90,.65],[8,.59],[8,.40],[7.73,.36]],n);
  a.cylinder(black,[0,0,7.66],.36,.36,.04,axial,n);
  if(detail)for(const s of [-1,1]){
    sidePlate(a,gunDark,[[-1.44,-.25],[-.30,-.31],[-.06,.30],[-1.52,.37]],.03,s*.83);
    for(let j=0;j<3;j++)sidePlate(a,black,[[-1.44+j*.35,-.15],[-1.30+j*.35,-.16],[-1.23+j*.35,.37],[-1.36+j*.35,.36]],.032,s*.89);
    sidePlate(a,castSteel,[[.50,.20],[1.81,.20],[1.95,.39],[.56,.40]],.031,s*.86);
    for(let j=0;j<2;j++)sidePlate(a,black,[[2.78,-1.21-j*.39],[4.07,-1.21-j*.39],[4.04,-1.39-j*.39],[2.80,-1.39-j*.39]],.025,s*.75);
  }
}

export function drawGmArm(a,part,def){
  const detail=(def.R||1)>1;
  switch(part){
    case 'fArmR': forearm(a,-1,detail);return true;
    case 'fArmL': forearm(a,1,detail);return true;
    case 'hand': palm(a,-1,false,detail);return true;
    case 'gun': sprayGun(a,detail);return true;
    case 'saber': hilt(a,detail);return true;
    default: return false;
  }
}
