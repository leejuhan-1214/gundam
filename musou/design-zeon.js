import {casting} from './design-kit.js';

// Mobile-suit hardware drawn in centimetre-scale design units about the game's joint centres.
const colors={
  zaku:      [0x758559,0x485b43,0x96a378,0xdcb654,0x262e28],
  captain:   [0x8b865c,0x535744,0xb0aa78,0xf0b64e,0x313328],
  commander: [0x62806b,0x394f49,0x93a695,0xcbba81,0x26312e],
  denim:     [0x396859,0x294b43,0x698675,0xcab46f,0x202d2b],
  gene:      [0xabc2a3,0x5b7868,0xc8d3b7,0xc17a4e,0x303f38],
  char:      [0xa54d54,0x632d3e,0xd2807b,0xe7b899,0x392833]
};
const graphite=0x30363a,alloy=0x677173,edge=0x9aa49c,black=0x161f21,glass=0x352736,
  lens=0xff407e,amber=0xe2a153,face=[Math.PI/2,0,0],flank=[0,0,Math.PI/2];
const ink=0xf0e0c3,known=new Set(Object.keys(colors));
const rad=Math.PI/180;

// These polygons stand in local YZ planes. A thin, separately shaded bevel runs around each casting.
function sidePlate(a,color,x,profile,thickness=.35){
  const front=profile.map(([y,z])=>[x,y,z]),sign=x>0?1:-1,far=x-sign*thickness;
  const cy=profile.reduce((v,p)=>v+p[0],0)/profile.length,cz=profile.reduce((v,p)=>v+p[1],0)/profile.length;
  const winding=profile.reduce((sum,p,i)=>{const next=profile[(i+1)%profile.length];return sum+p[0]*next[1]-p[1]*next[0];},0);
  const rows=[[far,.002],[far,.91],[x-sign*.12,1],[x,1],[x+sign*.035,.86],[x+sign*.06,.002]];
  a.skin(color,rows,profile.length,([px,s],u)=>{const p=front[Math.round(u*profile.length)%profile.length];return [px,cy+(p[1]-cy)*s,cz+(p[2]-cz)*s];},true,Math.sign(winding)!==sign);
}
function nose(a,color,rows,count=14){a.hull(color,rows,.73,count);}
function ell(a,c,at,sz,steps=12){
  const [x,y,z]=at,[w,h,d]=sz;
  a.hull(c,[[-1,.005],[-.76,.65],[-.37,.93],[0,1],[.46,.88],[.8,.6],[1,.005]].map(([k,r])=>[y+k*h,w*r,d*r,z,x]),.9,steps);
}
function pathTube(a,c,path,r,n=9){
  for(let i=1;i<path.length;i++)a.tube(c,path[i-1],path[i],r,r,n);
}
function segmentedHose(a,c,path,r){
  pathTube(a,graphite,path,r*.82,8);
  for(let k=1;k<path.length;k++){
    const u=path[k-1],v=path[k],length=Math.hypot(...v.map((x,i)=>x-u[i])),count=Math.max(1,Math.round(length/(r*1.4)));
    for(let i=0;i<count;i++){
      const point=f=>u.map((x,j)=>x+(v[j]-x)*f);a.tube(c,point((i+.095)/count),point((i+.89)/count),r,r*1.02,8);
    }
  }
}
function badge(a,c,x,y,z,n){
  for(let i=0;i<n;i++)a.plate(c,[[x-.16+i*.48,y-.30,z],[x+.03+i*.48,y+.33,z],[x+.27+i*.48,y+.33,z],[x+.09+i*.48,y-.30,z]],.055,0);
}
function slit(a,color,x,y,z,w,h){a.plate(color,[[x-w,y+h,z],[x+w,y+h,z],[x+w*.87,y-h,z+.015],[x-w*.91,y-h,z+.015]],.07,.08);}
function nozzle(a,x,y,z,r){
  a.cylinder(graphite,[x,y,z],r*.72,r*1.04,1.20,[.18,0,0],12);
  a.cylinder(alloy,[x,y-.56,z-.11],r*1.03,r*1.10,.27,[.18,0,0],12);
  a.cylinder(black,[x,y-.69,z-.14],r*.87,r*.87,.045,[.18,0,0],12);
  a.cylinder(0xa78357,[x,y-.72,z-.15],r*.38,r*.38,.05,[.18,0,0],9);
}
function helmet(a,m,id){
  const [shell,dark,light,signal]=m,wide=id==='gene'?2.68:id==='char'?2.42:2.56;
  a.cylinder(graphite,[0,.10,-.23],.85,1.05,1.10,[0,0,0],12);
  nose(a,dark,[[-.17,.24,.36],[.13,1.27,1.35,-.19],[.63,2.12,1.74,-.22],[1.53,2.42,2.04,-.12],[1.69,2.28,2.06,-.12]],16);
  // A dark optical carousel runs below an independent overhanging brow; the lens is recessed inside its slot.
  nose(a,black,[[1.35,2.21,1.92,-.08],[1.53,2.37,2.17,-.08],[2.51,2.32,2.22,-.10],[2.60,2.28,2.06,-.12]],20);
  nose(a,glass,[[1.72,2.32,2.13,-.05],[1.91,2.37,2.23,-.04],[2.28,2.26,2.18,-.03]],20);
  const top=id==='char'?5.14:id==='gene'?4.48:id==='denim'?4.75:4.86;
  a.hull(shell,[[2.27,wide+.05,2.42,-.04],[2.43,wide+.14,2.49,-.08],[2.72,wide+.05,2.34,-.15],[3.45,wide*.91,2.19,-.29],[4.05,wide*.71,1.94,-.31],[top-.22,wide*.44,1.35,-.46],[top,.42,.64,-.54],[top+.05,.03,.05,-.55]],.89,24);
  for(const s of [-1,1]){
    a.plate(dark,[[s*.56,1.43,2.17],[s*1.62,1.59,1.87],[s*1.96,1.35,1.51],[s*1.57,.78,1.78],[s*.93,.73,2.17]],.27,.06);
    a.plate(light,[[s*1.02,2.56,2.22],[s*1.92,2.61,1.73],[s*1.93,2.72,1.69],[s*1.04,2.68,2.20]],.09,.02);
    a.tube(dark,[s*.79,4.29,.98],[s*1.41,3.86,1.14],.071,.060,6);
  }
  const x=id==='denim'?-.32:id==='gene'?.23:0;
  a.cylinder(alloy,[x,2.02,2.13],.44,.48,.19,face,14);a.cylinder(0x8f4269,[x,2.02,2.26],.36,.36,.10,face,14);
  a.cylinder(lens,[x,2.02,2.33],.29,.29,.07,face,16,true);a.cylinder(0xffcede,[x-.062,2.10,2.372],.105,.105,.027,face,9,true);
  nose(a,shell,[[-.31,.42,.35,1.72],[.02,.89,.79,1.84],[.35,1.08,.78,2.02],[.86,1.01,.66,2.14],[1.18,.76,.54,2.05],[1.34,.27,.18,2.04]],11);
  slit(a,graphite,0,.50,2.84,.60,.23);
  for(let i=-1;i<=1;i++)a.box(alloy,[i*.28,.50,2.89],[.09,.30,.11]);
  for(const s of [-1,1]){
    segmentedHose(a,id==='char'?0x928076:light,[[s*.75,.38,2.33],[s*1.67,.20,1.85],[s*2.12,.42,.86],[s*2.13,.86,-.42],[s*1.74,1.03,-1.38]],.24);
    a.cylinder(dark,[s*2.14,1.24,-.55],.59,.67,.49,flank,10);
  }
  // Different radio and sensor fittings change the silhouette of each command helmet from the side as well.
  if(id==='zaku')sidePlate(a,dark,.14,[[3.84,1.19],[4.94,-.24],[4.76,-1.52],[4.48,-1.68]],.28);
  if(id==='captain'){
    sidePlate(a,signal,.23,[[3.59,1.49],[4.92,.74],[6.65,-.72],[6.23,-1.18],[4.34,-.96]],.46);
    for(const s of [-1,1])a.tube(alloy,[s*1.85,2.88,-1.26],[s*2.14,4.89,-1.85],.16,.08,7);
  }
  if(id==='commander'||id==='denim'){
    const s=id==='denim'?1:-1;a.cylinder(alloy,[s*1.72,3.77,-.68],.38,.52,1.07,[0,0,0],9);
    sidePlate(a,light,s*1.72,[[4.04,-.39],[6.74,-.92],[id==='denim'?9.63:7.87,-2.15],[id==='denim'?8.83:7.43,-2.56],[5.22,-1.64],[4.14,-1.14]],.20);
    if(id==='denim'){a.tube(signal,[1.71,6.26,-1.14],[1.71,6.55,-1.26],.16,.14,7);a.tube(alloy,[-1.61,3.66,-1.22],[-1.71,5.06,-1.73],.13,.07,7);}
  }
  if(id==='gene'){
    sidePlate(a,light,.20,[[3.73,1.53],[5.03,2.22],[6.05,3.04],[5.78,1.18],[4.84,-.60],[4.43,-1.03]],.40);
    a.cylinder(dark,[-2.29,1.97,.37],.62,.62,.54,flank,12);
  }
  if(id==='char'){
    sidePlate(a,shell,.20,[[3.56,1.65],[4.77,1.37],[6.57,.40],[8.88,-1.17],[8.04,-1.30],[5.13,-.73],[4.29,-1.30]],.40);
    for(const s of [-1,1])sidePlate(a,dark,s*1.70,[[3.11,.30],[4.18,-.72],[5.29,-2.35],[3.68,-2.05],[2.93,-1.42]],.32);
  }
}
function pack(a,m,id){
  const [shell,dark,light,signal]=m;
  a.hull(graphite,[[1.91,2.36,1.02,-3.68],[2.22,3.16,1.37,-3.70],[6.83,3.14,1.57,-3.69],[7.63,2.36,1.22,-3.72]],.49,12);
  if(id==='denim'||id==='commander'){
    a.box(dark,[-1.50,5.13,-4.81],[2.74,4.67,1.95],[.10,0,0]);a.box(light,[1.61,5.19,-4.86],[1.72,3.74,1.86]);
    for(const s of [-1,1])a.tube(alloy,[1.68+s*.29,6.48,-5.27],[1.68+s*.54,s<0?9.05:10.05,-5.72],.13,.069,7);
    nozzle(a,-1.42,1.57,-4.25,1.04);nozzle(a,1.32,1.88,-4.03,.69);
  }else if(id==='gene'){
    a.cylinder(light,[-2.15,4.47,-4.66],1.10,1.10,4.2,[.17,0,0],12);
    a.box(dark,[.89,4.72,-4.79],[3.39,3.65,2.05]);nozzle(a,.69,1.70,-4.48,1.00);
  }else if(id==='char'){
    for(const s of [-1,1]){
      nose(a,shell,[[2.03,1.02,1.07,-4.04,s*2.22],[2.77,1.41,1.34,-4.30,s*2.49],[6.28,1.24,1.77,-4.45,s*2.63],[8.26,.62,1.22,-4.45,s*2.27],[8.87,.07,.41,-4.13,s*2.03]],12);
      nozzle(a,s*2.56,1.64,-4.69,1.25);sidePlate(a,light,s*3.28,[[4.65,-4.31],[7.73,-4.22],[8.82,-6.64],[6.38,-6.08]],.28);
    }
  }else{
    for(const s of [-1,1]){a.box(dark,[s*1.55,4.95,-4.31],[2.53,4.23,2.21],[.12,0,0]);nozzle(a,s*1.54,2.39,-4.13,1.01);}
    if(id==='captain'){a.box(signal,[0,6.48,-5.21],[.70,2.49,.80],[-.22,0,0]);a.tube(alloy,[0,7.26,-5.47],[0,9.24,-5.77],.11,.06,6);}
  }
}
function torso(a,m,id){
  const [shell,dark,light,signal,frame]=m;
  nose(a,frame,[[-.64,2.11,1.68,-.18],[-.41,2.80,2.25,-.14],[2.16,3.22,2.25,-.04],[4.88,3.65,2.44,-.24],[7.63,3.07,2.17,-.46],[8.65,1.74,1.34,-.35]],14);
  a.hull(dark,[[.55,2.49,1.98],[.94,3.43,2.18],[2.64,4.30,2.66],[5.42,4.83,2.72,-.23],[7.19,4.51,2.48,-.38],[8.09,3.29,1.86,-.39],[8.42,2.04,1.53,-.37]],.74,18);
  for(const s of [-1,1]){
    a.hull(shell,[[2.43,1.09,1.35,.46,s*2.78],[2.79,1.73,1.62,.51,s*2.61],[5.45,1.97,1.80,.49,s*2.60],[6.96,1.85,1.77,.14,s*2.75],[7.72,.98,1.25,-.10,s*2.69],[7.85,.13,.30,-.13,s*2.69]],.60,14);
    a.plate(light,[[s*1.24,6.67,2.06],[s*2.52,7.41,1.79],[s*4.31,7.10,1.70],[s*3.96,6.67,2.00],[s*2.51,6.86,2.09]],.19,.04);
    a.tube(alloy,[s*3.98,6.15,-.01],[s*6.65,6.04,-.05],1.13,.94,12);
    segmentedHose(a,id==='char'?0x967e76:light,[[s*2.70,.76,1.10],[s*3.60,1.18,.64],[s*3.90,1.98,-.78],[s*3.68,3.09,-2.49]],.31);
  }
  a.plate(graphite,[[-1.79,5.99,2.53],[-.71,6.70,2.61],[.86,6.66,2.58],[1.78,5.74,2.49],[1.20,2.78,2.79],[.02,2.31,2.95],[-1.34,2.86,2.80]],.67,.07);
  a.plate(dark,[[-1.22,5.83,2.61],[-.70,6.27,2.68],[.72,6.27,2.68],[1.27,5.62,2.58],[.83,3.47,2.82],[.03,3.10,2.92],[-.94,3.45,2.85]],.09,.03);
  // Two different depths keep the radiator mouths and their canted slats readable under direct light.
  for(const s of [-1,1]){
    const x=s*2.80,z=2.47;
    a.plate(dark,[[x-1.05,5.61,z],[x-.84,6.05,z],[x+.86,6.00,z],[x+1.02,5.62,z],[x+.76,4.10,z+.05],[x-.68,4.12,z+.05]],.44,.12);
    for(let i=0;i<3;i++){
      slit(a,black,x,5.58-i*.47,z+.065,.74-i*.035,.13);
      a.box(id==='char'?signal:alloy,[x,5.57-i*.47,z+.12],[1.29-i*.07,.10,.14],[-.24,0,0]);
    }
    a.cylinder(alloy,[s*1.00,3.65,2.90],.13,.13,.12,face,8);
  }
  a.plate(light,[[-.72,4.63,2.84],[.69,4.63,2.84],[.47,4.15,2.90],[.03,3.89,2.92],[-.57,4.15,2.88]],.09,.06);
  a.box(graphite,[0,1.76,2.75],[3.54,.41,.36]);
  a.cylinder(alloy,[0,8.39,-.09],1.64,1.79,.64,[0,0,0],14);
  if(id==='char'||id==='gene')for(const s of [-1,1])a.plate(id==='char'?shell:light,[[s*2.08,6.94,1.96],[s*3.27,7.77,1.62],[s*4.77,7.54,1.22],[s*4.27,6.85,1.87],[s*3.31,6.55,2.21]],.33,.09);
  badge(a,signal,2.44,3.80,2.40,id==='captain'?3:id==='zaku'?1:2);pack(a,m,id);
}
function pelvis(a,m){
  const [shell,dark,light,signal,frame]=m;
  nose(a,frame,[[-2.24,1.06,1.01],[-1.68,2.51,1.72],[-.61,3.27,2.21],[.92,3.25,2.10],[1.49,2.56,1.65]],12);
  a.hull(dark,[[.06,3.53,2.29],[.29,3.84,2.52],[1.20,3.65,2.44],[1.54,3.20,2.11]],.62,14);
  for(const s of [-1,1]){
    a.plate(shell,[[s*.39,.25,2.70],[s*3.05,.47,2.48],[s*3.71,-2.83,3.14],[s*2.85,-3.59,3.25],[s*.63,-3.25,3.19]],.69,.085);
    a.plate(dark,[[s*1.00,-1.06,3.01],[s*2.64,-.94,2.94],[s*2.91,-2.69,3.15],[s*1.13,-2.64,3.17]],.09,.04);
    sidePlate(a,shell,s*3.79,[[.20,1.88],[.66,-1.50],[-2.87,-2.53],[-3.53,-.82],[-2.85,2.48]],.85);
  }
  a.plate(light,[[-.84,.76,2.58],[.84,.76,2.58],[.59,-1.78,2.95],[0,-2.10,3.00],[-.61,-1.73,2.95]],.37,.05);
  a.box(signal,[0,.49,2.67],[.80,.24,.11]);a.box(dark,[0,-.98,-2.20],[6.00,3.56,1.03],[.13,0,0]);
}
const shieldProfiles={
  zaku:[[3.15,2.43],[3.47,-1.44],[2.26,-2.40],[-3.80,-2.50],[-5.11,-1.53],[-4.83,1.94],[-3.14,2.96]],
  captain:[[3.89,2.33],[3.95,.58],[4.48,-.16],[3.69,-.89],[3.21,-2.72],[-3.75,-2.66],[-5.81,-.08],[-4.42,2.31]],
  commander:[[3.77,2.18],[4.32,-1.40],[2.91,-2.57],[-3.87,-2.54],[-5.08,-.65],[-3.72,2.52]],
  denim:[[4.83,1.04],[5.37,-2.27],[3.13,-3.42],[-2.88,-3.18],[-5.41,-1.54],[-4.62,1.83],[1.42,2.25]],
  gene:[[2.85,3.41],[3.71,.22],[2.57,-1.61],[-1.81,-1.85],[-3.47,-.45],[-2.37,2.50]],
  char:[[3.17,2.82],[4.17,-.61],[3.93,-3.84],[1.58,-3.08],[-4.51,-4.32],[-6.43,-2.48],[-3.89,.69],[-.91,2.88]]
};
function shield(a,m,id){
  const [shell,dark,light,signal]=m,outer=-2.75,prof=shieldProfiles[id];
  a.tube(alloy,[-.76,.02,-.14],[-2.82,.03,-.14],.81,.99,10);
  sidePlate(a,dark,outer,prof,.65);
  const mid=prof.reduce((v,p)=>[v[0]+p[0]/prof.length,v[1]+p[1]/prof.length],[0,0]);
  const inset=(y,z)=>prof.map(p=>[mid[0]+(p[0]-mid[0])*y,mid[1]+(p[1]-mid[1])*z]);
  sidePlate(a,shell,outer-.12,inset(.89,.91),.22);
  const leading=id==='gene'?2.38:id==='denim'?1.54:1.93;
  sidePlate(a,signal,outer-.21,[[2.30,leading],[1.79,leading+.13],[.15,-.36],[.73,-.56]],.12);
  if(id==='char')for(let i=0;i<3;i++)sidePlate(a,graphite,outer-.24,[[-.11-i*.57,-.15],[-.38-i*.57,-.13],[-1.11-i*.57,-2.38],[-.88-i*.57,-2.44]],.13);
  if(id==='captain'||id==='commander')sidePlate(a,light,outer-.25,[[2.66,-1.19],[2.23,-1.30],[-2.53,-1.29],[-2.96,-1.89],[2.43,-1.79]],.17);
  if(id==='gene')sidePlate(a,light,-2.24,[[-1.80,1.88],[-.81,-1.60],[-3.81,-2.29],[-5.04,-1.26],[-3.75,1.24]],.49);
  if(id==='denim')a.tube(alloy,[outer,2.75,-2.13],[outer,6.55,-3.55],.16,.08,8);
}
function shoulder(a,m,id,right){
  const [shell,dark,light,signal]=m,s=right?-1:1;
  a.cylinder(graphite,[0,.15,0],1.09,1.09,2.33,flank,12);
  a.hull(dark,[[-4.67,.78,.91,0],[-4.34,1.13,1.22,.06],[-2.51,1.22,1.33,.01],[-1.74,.94,.98,-.02],[-1.29,.70,.72]],.69,12);
  a.tube(alloy,[s*.59,-4.84,-.04],[s*.83,-2.43,-.39],.29,.31,8);
  if(right){
    nose(a,shell,[[-2.13,1.13,1.23],[-1.62,1.64,1.62,.03],[-.43,1.78,1.85,-.16],[.87,1.74,1.60,-.10],[1.71,.86,1.10,-.20],[1.96,.05,.14,-.25]],12);shield(a,m,id);return;
  }
  const x=id==='gene'?1.12:.63,w=id==='gene'?2.85:2.46;
  a.hull(dark,[[-1.81,w*.79,2.03,-.18,x],[-1.55,w*.94,2.34,-.20,x],[-1.11,w*.94,2.34,-.20,x],[-.95,w*.79,2.18,-.20,x]],.83,16);
  a.hull(shell,[[-1.26,w*.99,2.49,-.16,x],[-.71,w*1.09,2.72,-.18,x], [.34,w*1.11,2.85,-.27,x],[1.41,w*.95,2.55,-.35,x],[2.35,w*.69,1.78,-.30,x],[2.97,w*.27,.82,-.29,x],[3.09,.04,.06,-.32,x]],.91,18);
  a.plate(dark,[[.12,-.17,2.51],[1.40,-.28,2.53],[2.14,.21,2.17],[1.63,.75,2.37],[.60,.77,2.50]],.13,.05);
  badge(a,id==='gene'?graphite:signal,.55,.29,2.59,id==='captain'?2:1);
  const studs=id==='captain'?[[0,2.76,-.19,.00,1.82,-.08],[2.78,.44,.23,1.73,.60,.54],[2.22,.21,1.74,1.11,.24,1.36]]:
    id==='gene'?[[2.96,.56,1.06,2.37,.39,1.79],[2.71,1.53,-.31,.79,2.12,-.05]]:
    id==='char'?[[2.85,.45,.45,2.08,1.05,-.55],[2.23,1.87,-.75,1.03,2.35,-1.02],[1.36,.48,-2.25,.42,.40,-2.45]]:
    id==='denim'?[[2.88,.69,.43,1.82,.43,.71],[1.62,2.57,-.22,.31,1.78,-.78]]:
    [[2.89,.56,.59,1.59,.53,.78],[1.82,2.26,-.47,.77,1.89,-.60],[1.49,.67,-2.38,.24,.41,-1.68]];
  for(const [px,py,pz,dx,dy,dz] of studs){
    const p=[px,py,pz],socket=[px+dx*.17,py+dy*.17,pz+dz*.17];a.tube(dark,p,socket,.60,.54,10);a.tube(id==='char'?light:shell,socket,[px+dx,py+dy,pz+dz],.55,.045,11);
  }
  if(id==='gene')sidePlate(a,dark,3.01,[[.58,-1.99],[-.09,-2.41],[-2.83,-1.81],[-2.24,.52],[-1.20,1.14]],.44);
  if(id==='commander'||id==='captain')a.box(signal,[.54,.17,2.57],[1.73,.25,.15],[0,0,.15]);
}
function fist(a,m,x,y,z,s){
  const leather=m[4];a.box(leather,[x,y-.19,z],[1.71,1.62,1.57],[.08,0,0]);
  for(let j=0;j<3;j++){
    a.box(graphite,[x+s*.64,y-.79+j*.55,z+.23],[.71,.41,1.24],[-.12,0,s*.08]);
    a.box(alloy,[x+s*.89,y-.79+j*.55,z+.37],[.25,.28,.68],[-.12,0,s*.08]);
  }
  a.box(leather,[x-s*.63,y+.10,z+.70],[.64,.71,.92],[-.23,s*.21,s*.14]);
}
function lowerArm(a,m,s){
  const [shell,dark,light]=m;a.cylinder(graphite,[0,-.04,0],1.07,1.07,2.31,flank,12);
  a.cylinder(alloy,[s*1.20,-.05,0],.69,.69,.16,flank,11);
  a.hull(shell,[[-5.40,.98,1.06,.27],[-4.94,1.28,1.37,.18],[-3.06,1.66,1.58,.12],[-1.65,1.49,1.49,-.11],[-.90,.91,1.09,-.17],[-.83,.36,.40,-.17]],.67,14);
  a.plate(light,[[s*.22,-1.70,1.34],[s*1.02,-2.02,1.23],[s*1.06,-4.34,1.27],[s*.42,-4.95,1.42],[s*.16,-4.36,1.39]],.18,.08);
  sidePlate(a,dark,s*1.38,[[-1.62,.52],[-2.00,-.92],[-3.87,-1.00],[-4.57,.17],[-3.39,.82]],.31);
  for(let i=0;i<2;i++)a.box(alloy,[s*1.43,-2.62-i*.52,-.04],[.15,.13,.93],[.03,0,s*.07]);
  a.cylinder(dark,[0,-5.40,.18],1.10,.95,.58,[0,0,0],12);
  if(s>0)fist(a,m,0,-6.04,.15,s);
}
function thigh(a,m,s){
  const [shell,dark,light]=m;ell(a,graphite,[0,-.42,.02],[1.37,1.14,1.42]);
  a.hull(dark,[[-6.86,1.02,1.29,.22],[-6.32,1.53,1.52,.29],[-4.40,1.75,1.79,.23],[-2.00,1.89,1.84,.02],[-1.19,1.01,1.43,-.06]],.76,14);
  a.plate(shell,[[s*.17,-1.60,1.72],[s*1.27,-1.93,1.46],[s*1.44,-4.28,1.48],[s*.76,-5.75,1.74],[s*.09,-5.48,1.89]],.20,.08);
}
function lowerLeg(a,m,id,s){
  const [shell,dark,light,signal]=m;
  a.cylinder(graphite,[0,0,-.03],1.12,1.12,2.68,flank,12);
  a.cylinder(alloy,[s*1.37,0,-.03],.69,.69,.19,flank,12);
  a.hull(shell,[[-6.66,1.46,1.41,-.17],[-6.20,2.16,2.04,-.34],[-5.35,2.44,2.32,-.50],[-3.89,2.58,2.65,-.54],[-2.43,2.13,2.34,-.41],[-1.11,1.58,1.67,-.12],[-.59,1.15,1.27,-.12]],.85,16);
  a.plate(dark,[[-1.08,.03,1.23],[-.42,.71,1.49],[.54,.67,1.49],[1.16,-.19,1.21],[.95,-2.04,1.99],[.14,-3.00,2.12],[-.72,-2.43,2.04]],.69,.14);
  a.plate(light,[[s*.98,-3.31,1.95],[s*1.70,-3.43,1.59],[s*1.74,-4.88,1.51],[s*1.27,-5.37,1.69]],.25,.07);
  a.hull(graphite,[[-7.97,2.08,2.70,.37],[-7.75,2.28,3.19,.50],[-7.36,2.20,3.12,.52],[-7.15,1.95,2.75,.41]],.51,14);
  a.hull(dark,[[-7.45,2.18,3.01,.57],[-7.12,2.13,2.98,.58],[-6.48,1.72,2.25,.63],[-6.22,1.13,1.45,.26]],.56,14);
  a.plate(shell,[[-1.57,-7.24,3.60],[1.54,-7.24,3.60],[1.46,-6.88,3.27],[.68,-6.56,2.67],[-.88,-6.62,2.69],[-1.47,-6.89,3.24]],.32,.10);
  for(const sign of [-1,1])a.tube(alloy,[sign*.99,-.99,-.49],[sign*1.57,-2.92,-.97],.19,.17,7);
  sidePlate(a,dark,s*2.32,[[-2.99,.54],[-3.82,-1.40],[-4.91,-1.82],[-5.39,-1.23],[-4.27,.97]],.38);
  for(let j=0;j<2;j++)a.box(alloy,[s*2.43,-4.03-j*.37,-.48],[.13,.15,1.30],[.51,0,0]);
  a.plate(light,[[-1.64,-7.19,3.61],[-1.49,-7.01,3.49],[1.41,-7.01,3.49],[1.55,-7.19,3.61]],.11,.06);
  if(id==='char')for(let j=0;j<2;j++)a.box(graphite,[s*2.34,-4.31-j*.49,-.20],[.23,.22,1.73],[.13,0,s*.08]);
  if(id==='captain'&&s===1)badge(a,signal,-.48,-4.18,2.13,2);
}
function rifle(a,m,id){
  const [shell,dark,light,signal]=m;
  a.box(graphite,[0,.12,2.43],[1.30,1.55,5.90]);
  a.plate(alloy,[[-.58,-.46,-.02],[-.62,.63,-.02],[.47,.73,-.02],[.60,.19,-.02],[.45,-.47,-.02]],.68,.10);
  a.box(dark,[0,.09,-2.62],[1.18,1.34,2.77],[.10,0,0]);a.box(graphite,[0,.08,-4.15],[1.33,1.76,.49]);
  a.box(black,[0,-1.02,0],[.68,1.24,.66],[-.17,0,0]);a.tube(alloy,[0,-1.33,.20],[0,-1.13,1.40],.12,.11,7);a.tube(alloy,[0,-1.13,1.40],[0,-.23,1.58],.11,.13,7);
  a.cylinder(dark,[-.93,.10,3.29],1.27,1.27,1.07,flank,14);a.cylinder(alloy,[-1.51,.10,3.29],.86,.92,.16,flank,12);
  a.tube(black,[0,.24,4.75],[0,.24,11.97],.38,.31,10);a.tube(alloy,[0,.24,4.66],[0,.24,7.44],.60,.54,12);
  a.tube(graphite,[0,.24,10.58],[0,.24,11.92],.45,.45,10);a.cylinder(black,[0,.24,12.007],.29,.29,.19,face,12);
  a.box(graphite,[0,1.09,2.47],[.53,.35,2.24]);a.tube(alloy,[0,1.28,1.54],[0,1.28,3.83],.29,.25,10);
  a.cylinder(id==='char'?0xcc5839:signal,[0,1.28,3.87],.18,.18,.08,face,10);
}
function axe(a,m){
  a.tube(alloy,[0,0,-2.74],[0,0,6.44],.34,.43,10);a.tube(graphite,[0,0,-1.64],[0,0,1.27],.43,.45,10);
  a.tube(m[3],[0,0,4.15],[0,0,4.54],.54,.52,10);
  const back=[[.84,4.46],[1.07,5.63],[.45,6.73],[-.05,7.15],[-3.01,7.56],[-4.35,6.75],[-2.81,5.24],[-1.29,4.55]];
  sidePlate(a,graphite,.31,back,.62);
  const hot=[[-.12,7.10],[-.48,7.85],[-1.78,8.14],[-3.57,7.74],[-5.01,6.64],[-3.91,6.79],[-2.07,6.91],[-.99,6.71]];
  const mid=hot.reduce((v,p)=>[v[0]+p[0]/hot.length,v[1]+p[1]/hot.length],[0,0]);
  for(const s of [-1,1]){
    a.skin(0xffa349,[[s*.28,1],[s*.32,.91],[s*.33,.001]],hot.length,([x,k],u)=>{const p=hot[Math.round(u*hot.length)%hot.length];return [x,mid[0]+(p[0]-mid[0])*k,mid[1]+(p[1]-mid[1])*k];},true,s>0,true);
  }
}
// Hundreds of soldiers use these same castings. Mechanical collars need fewer radial segments at formation distance.
function fieldCasting(T,scale){
  const a=casting(T,scale),steps=n=>Math.max(6,Math.round(n*.63));
  return {...a,hull:(color,rows,e,n=24)=>a.hull(color,rows,e,steps(n)),
    cylinder:(color,at,rt,rb,len,ang,n=20,lit=false)=>a.cylinder(color,at,rt,rb,len,ang,steps(n),lit),
    tube:(color,p,q,r,tail=r,n=14)=>a.tube(color,p,q,r,tail,steps(n))};
}
const cached=new WeakMap();
export function buildZeon(T,def,id){
  if(!known.has(id)||!def.parts.hawk||!def.parts.gun)return null;
  if(!cached.has(T))cached.set(T,new Map());
  const scale=def.scale*(def.R||1),key=id+'/'+scale,cache=cached.get(T);
  if(!cache.has(key)){
    const parts={},m=colors[id];
    for(const n of Object.keys(def.parts)){
      const a=id==='zaku'?fieldCasting(T,scale):casting(T,scale),s=n.endsWith('R')?-1:1;
      if(n==='head')helmet(a,m,id);else if(n==='torso')torso(a,m,id);else if(n==='hips')pelvis(a,m);
      else if(n.startsWith('uArm'))shoulder(a,m,id,s<0);else if(n.startsWith('fArm'))lowerArm(a,m,s);
      else if(n.startsWith('thigh'))thigh(a,m,s);else if(n.startsWith('shin'))lowerLeg(a,m,id,s);
      else if(n==='hand')fist(a,m,0,-.04,.09,-1);else if(n==='gun')rifle(a,m,id);else if(n==='hawk')axe(a,m);
      parts[n]=a.end();
    }
    cache.set(key,parts);
  }
  return cache.get(key);
}
