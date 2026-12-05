// Mobile suit-specific castings that move with the native arm, back and leg sockets.
import {lacquer,shell,panel,mirrored,foil} from './archive-au-shells.js';
const {steel,edge,graphite,slit,white,blue,gold,red}=lacquer;
const axial=[Math.PI/2,0,0], cross=[0,0,Math.PI/2];
const rose=0xff83bc, lime=0x8aed69;
const ribs=(a,c,x,y,z,n,r,step)=>{for(let i=0;i<n;i++)a.cylinder(c,[x,y,z+i*step],r,r,.16,axial,12);};

// Closed four-sided, longitudinal blade sections. Widths remain local to the
// cutting edge instead of using flat billboards. z follows the fist's forward axis.
function edgeBlade(a,c,bright,x,y,start,len,width,bend=0){
  const rows=[[0,.34,0],[.08,1,0],[.66,.82,.37],[.89,.51,.72],[1,.012,1]];
  const tips=[[-1,0],[0,1],[1,0],[0,-1]];
  for(let i=0;i<4;i++)a.skin(i<2?c:bright,rows,1,([t,w,b],u)=>{
    const [side,face]=tips[(i+u)%4];
    return [x+side*w*width+bend*b,y+face*w*.17,start+t*len];
  });
}
function rifle(a,id,p){
  const twin=id==='wing-zero-ew',large=twin?1.20:1;
  a.box(graphite,[0,.76,2.62],[1.28,1.54,6.10]);
  a.box(steel,[0,.58,-1.77],[1.13,1.35,3.10],[-.11,0,0]);
  a.cylinder(graphite,[0,0,0],.39,.36,2.38);
  a.box(p.frame,[0,-.55,2.42],[.45,.34,2.60]);a.tube(p.frame,[0,-.50,3.68],[0,.68,4.09],.16);
  const lengths=twin?[10.4,15.5,18.2]:[6.8,10.2,11.6];
  a.cylinder(steel,[0,1.0,lengths[0]],.42*large,.51*large,twin?7.0:4.5,axial,12);
  a.cylinder(graphite,[0,1.0,lengths[1]],.32*large,.40*large,twin?5.2:3.0,axial,12);
  a.cylinder(steel,[0,1.0,lengths[2]],.43*large,.45*large,.85,axial,12);
  a.cylinder(slit,[0,1.0,lengths[2]+.45],.30,.30,.08,axial,12);
  ribs(a,graphite,0,1,twin?7.8:5.11,4,.55*large,.44);
  a.box(twin?0x54576a:p.chest,[0,1.67,2.82],[1.09,.52,3.53]);a.tube(edge,[0,1.98,2.21],[0,1.98,4.12],.25,.32);
  a.cylinder(p.eyes,[0,1.98,4.15],.20,.20,.09,axial,12,true);
  if(twin){a.box(0xc0ac73,[0,.22,3.11],[1.53,.38,6.9]);for(const s of [-1,1])a.tube(steel,[s*.63,.55,3.85],[s*.49,.56,11.9],.16,.12,10);}
  if(id==='aerial'){a.box(0x4c6b92,[0,1.56,7.05],[1.29,.37,3.12]);a.box(blue,[0,.74,5.12],[1.5,.83,1.39]);}
}
function katana(a){
  a.cylinder(0x403336,[0,0,-.21],.34,.34,3.61,axial,12);
  for(let i=0;i<8;i++){a.tube(0xbeb8a4,[-.29,.17,-1.62+i*.41],[.29,.17,-1.22+i*.41],.070,.070,6);}
  a.cylinder(gold,[0,0,1.68],.88,.95,.38,axial,7);
  edgeBlade(a,0xe9edef,0x8d9a9c,0,0,1.76,15.4,.66,-1.16);
}
function scythe(a){
  a.cylinder(steel,[0,0,2.44],.29,.29,17.0,axial,12);
  for(const z of [-5.93,-3.80,.95,8.9,10.82])a.cylinder(graphite,[0,0,z],.39,.39,.65,axial,10);
  a.box(0x4e5362,[0,0,10.70],[1.11,.99,1.83]);a.cylinder(steel,[0,0,11.39],.55,.55,1.10,cross,12);
  // The beam sweeps through the XZ plane, curving back towards the haft.
  const rows=[[.0,11.35,.69],[1.44,11.54,1.07],[3.95,11.05,1.29],[6.67,9.99,1.12],[8.89,8.32,.80],[10.63,6.33,.40],[11.52,4.71,.025]];
  const face=[[0,-1],[1,0],[0,1],[-1,0]];
  for(let i=0;i<4;i++)a.skin(i<2?0xc8ffaa:lime,rows,1,([x,z,w],u)=>{
    const [y,side]=face[(i+u)%4];return [-x,y*w*.24,z+w*side];
  },false,true,true);
}
function saber(a,c){
  a.cylinder(edge,[0,0,-.03],.30,.29,2.67,axial,12);ribs(a,graphite,0,0,-.93,4,.36,.48);
  a.cylinder(steel,[0,0,1.24],.41,.35,.53,axial,12);
  a.cylinder(c,[0,0,7.50],.07,.25,12.30,axial,12,true);
  a.ball(c,[0,0,13.64],[.07,.07,.11],true);
}
function rapier(a){
  a.cylinder(graphite,[0,0,-.29],.28,.30,2.81,axial,10);a.ball(steel,[0,0,-1.81],[.39,.39,.54]);
  a.cylinder(0x697ca2,[0,0,1.16],.87,.62,.72,axial,9);
  a.tube(steel,[.72,0,1.0],[.73,0,-1.16],.13,.17,8);
  edgeBlade(a,0xd1dae6,0x637798,0,0,1.50,14.2,.30);
}
function rotary(a,x,y,z,l){
  a.cylinder(0x36424f,[x,y,z+l*.25],.88,.95,l*.50,axial,14);
  for(const t of [.09,.52,.80,.94])a.cylinder(steel,[x,y,z+t*l],1.06,1.06,.40,axial,16);
  for(let i=0;i<6;i++){
    const q=i*2*Math.PI/6,bx=x+Math.cos(q)*.58,by=y+Math.sin(q)*.58;
    a.cylinder(0x354857,[bx,by,z+l*.59],.244,.26,l*.84,axial,10);
    a.cylinder(0x141d26,[bx,by,z+l*1.012],.17,.17,.07,axial,9);
  }
}
function gatlings(a,s){
  a.box(0x335569,[s*.5,.65,.93],[3.56,2.53,5.38]);a.box(0x212f3b,[s*.42,-.13,-2.01],[2.88,1.51,2.22]);
  a.box(steel,[s*.5,1.89,1.44],[2.63,.29,3.69]);
  for(const x of [-1.07,1.07])rotary(a,x+s*.47,.66,3.40,9.94);
  a.tube(steel,[s*1.80,.71,0],[s*2.68,1.28,-2.90],.34,.30,12);
}
function deathCloak(a,s,inner){
  const base=inner?0x39404c:0x262b35,shadow=0x444754,scale=inner?.83:1.35;
  const points=[[0,1.91,-.18],[2.26,3.19,-.22],[5.59,3.07,-.63],[9.32,1.20,-1.04],[12.05,-4.07,-1.90],[10.87,-2.56,-1.50],[9.33,-9.38,-1.77],[8.36,-6.56,-1.50],[6.52,-12.21,-2.10],[5.79,-8.85,-1.97],[3.53,-13.00,-1.19],[.38,-7.55,-.57]].map(([x,y,z])=>[x*scale,y*scale,z]);
  mirrored(a,base,s,points,.58);
  for(const [x,y] of [[11.58,-3.69],[9.10,-8.97],[6.35,-11.61],[3.61,-12.29]]){
    const mid=[x*.49*scale,1.18*scale,-.19];
    foil(a,shadow,base,s,[.61*scale,1.12*scale,.16],mid,[x*scale,y*scale,-1.03],[x*.48*scale,(y*.39)*scale,-.56],.24);
    mirrored(a,0xac4352,s,[[x*scale-.26,y*scale+.74,-1.00],[x*scale+.24,y*scale+.67,-1.04],[x*scale,y*scale-.22,-1.03]],.14);
  }
  // The reverse side faces the chase camera. Structural ribs run to each hook.
  for(const [x,y] of [[11.58,-3.69],[9.10,-8.97],[6.35,-11.61],[3.61,-12.29]]){
    const bend=[s*x*.57*scale,1.42*scale,-1.66];
    a.tube(0x4c4c58,[s*.54*scale,1.03*scale,-1.20],bend,.24,.18,8);
    a.tube(0x41424e,bend,[s*x*scale,y*scale+.28,-1.85],.20,.075,8);
    a.tube(0xaa3949,[s*x*scale,y*scale+.51,-1.85],[s*x*scale,y*scale-.39,-1.83],.15,.012,8);
  }
  a.tube(steel,[s*.28,.8,-.41],[s*1.74,2.20,-.48],.37,.36,12);
}
function feathers(a,s,inner){
  const k=inner?.86:1.45;
  const points=values=>values.map(([x,y,z])=>[x*k,y*k,z]);
  mirrored(a,white,s,points([[0,-1.78,-.13],[0,2.39,.06],[2.30,4.30,-.24],[6.05,4.47,-.80],[9.66,2.38,-1.11],[8.03,.77,-1.03],[4.10,-1.23,-.51]]),.71);
  // Each flight feather has a separate quill, overlapping its neighbor.
  for(let row=0;row<2;row++)for(let i=0;i<(row?6:9);i++){
    const t=i/(row?5:8),x=(1.52+t*7.20)*k, y=(1.12+Math.sin(t*Math.PI)*1.52+row*1.16)*k;
    const z=-.45-t*.72+row*.43,span=(row?3.0:5.10)*k,drop=(row?4.04:8.97-1.53*t)*k;
    foil(a,row?white:0xd3dce0,row?0xc9d2d7:0xb4c2c9,s,[x,y,z],[x+span*.46,y-.16*k,z+.16],[x+span*(.17+t*.97),y-drop,z-.68],[x-.67*k,y-drop*.37,z+.18],.20);
  }
  for(let i=0;i<8;i++){
    const t=i/7,x=(1.76+t*7.2)*k,y=(1.38+Math.sin(Math.PI*t)*1.5)*k,span=(.59+t*4.5)*k;
    a.tube(0xb4c0c9,[s*x,y,-1.06-t*.72],[s*(x+span*.61),y-(4.41-.64*t)*k,-1.28-t*.72],.16,.08,8);
  }
  a.ball(0xd5dde0,[s*1.27*k,1.58*k,.04],[1.33*k,1.59*k,.71]);
}
function flightWing(a,id,s){
  if(id==='deathscythe-hell')return deathCloak(a,s,false);
  if(id==='wing-zero-ew')return feathers(a,s,false);
  const strike=id==='aile-strike',body=strike?0x222b39:0x9e324b,trim=strike?0xba4049:0xe3bdc0;
  mirrored(a,body,s,[[0,1.48,-.08],[2.75,3.22,-.48],[11.65,5.03,-2.22],[8.31,2.05,-2.10],[2.15,-.30,-.56],[0,-1.30,-.11]],.56);
  mirrored(a,trim,s,[[2.75,3.22,-.12],[11.66,5.03,-1.89],[10.14,3.70,-1.77],[2.12,1.99,-.03]],.18);
  for(const j of [0,1]){
    a.tube(j?steel:body,[s*.39,.78-j*.18,-.88],[s*(6.87+j),2.90-j*.24,-2.10],.185,.080,8);
  }
  if(strike){
    mirrored(a,0x454b55,s,[[.43,-.48,-.1],[2.25,-.35,-.55],[4.95,-8.42,-2.12],[2.86,-5.26,-2.02],[.58,-2.27,-.47]],.94);
    a.tube(steel,[s*1.01,.16,-.16],[s*3.13,-5.82,-1.58],.61,.96,16);
    a.tube(slit,[s*3.15,-5.82,-1.59],[s*3.22,-6.0,-1.66],.77,.77,14);
  }else{
    mirrored(a,0x65283a,s,[[1.42,.86,-.46],[7.42,2.08,-1.54],[10.64,-.59,-2.87],[6.02,-.45,-1.83],[1.81,-.24,-.61]],.31);
    a.tube(steel,[s*.87,-.07,-2.3],[s*.87,.66,4.12],.31,.27,12);
  }
}
function shield(a,id,p,s){
  const strike=id==='aile-strike',justice=id==='infinite-justice',astray=id==='astray-red-frame';
  const edgeColor=strike||justice?white:graphite,field=astray?white:id==='aerial'?white:p.trim;
  const outline=[[-1.98,4.32,1.39],[.15,5.20,1.68],[2.13,3.30,1.21],[1.56,-4.35,1.52],[.19,-7.78,1.81],[-1.72,-4.41,1.57]];
  panel(a,edgeColor,outline,.74);
  panel(a,field,outline.map(([x,y,z])=>[x*.83,y*.91,z+.19]),.32);
  if(strike){
    panel(a,gold,[[-.36,3.14,1.91],[.32,3.16,1.91],[.46,.94,2.04],[1.23,.82,1.94],[1.12,.24,1.97],[.37,.13,2.05],[.20,-4.85,2.13],[-.14,-4.85,2.13],[-.27,.15,2.06],[-1.13,.17,1.96],[-1.19,.82,1.96],[-.38,.92,2.04]],.13);
  }else if(justice){
    panel(a,0x934259,[[-.44,3.56,1.98],[.47,3.59,1.94],[.79,1.47,2.04],[.34,-4.28,2.04],[0,-5.11,2.06],[-.38,-3.98,2.05]],.23);
    a.cylinder(steel,[0,1.73,1.97],.61,.75,.52,axial,12);
  }else if(astray){panel(a,red,[[-.27,4.44,1.98],[.74,3.20,1.94],[.46,-3.06,2.12],[.10,-5.72,2.11],[-.25,-.76,2.10]],.16);}
}
const bits=[
  [0,2.95,1.17,1.27,2.02],[1.0,1.93,1.08,.83,2.20],[-1.0,1.93,1.08,.83,2.20],
  [1.54,-.08,.83,.73,2.72],[-1.54,-.08,.83,.73,2.72],[.63,-.74,1.46,.77,2.56],[-.63,-.74,1.46,.77,2.56],
  [1.21,-3.58,1.18,.68,2.12],[-1.21,-3.58,1.18,.68,2.12],[.51,-5.06,1.47,.64,2.34],[-.51,-5.06,1.47,.64,2.34]
];
export const bitCount=bits.length;
export function bitSocket(i){return bits[i].slice(0,3);}
function gundBit(a,i){
  const [,,,w,h]=bits[i],side=i%2?-1:1;
  panel(a,0x6e839c,[[-w*.82,h*.66,.07],[w*.39,h*.85,.16],[w*.85,h*.27,.16],[w*.58,-h*.58,.22],[.15,-h*.99,.19],[-w*.69,-h*.48,.11]],.38);
  panel(a,i===0||i===5||i===6?blue:white,[[-w*.70,h*.57,.23],[w*.35,h*.76,.32],[w*.70,h*.21,.34],[w*.39,-h*.50,.38],[.12,-h*.83,.35],[-w*.55,-h*.42,.29]],.15);
  a.box(0x5997b5,[side*w*.22,h*.15,.38],[.14,h*.56,.07]);
}
function magazine(a,s){
  shell(a,0x4c6293,[[-5.66,.49,.97,-1.45],[-4.88,.93,1.22,-1.2],[2.15,1.04,1.16,-.24],[2.98,.70,.99,-.06]],.30);
  for(let i=0;i<3;i++){const z=-1.19+i*.70;a.tube(edge,[s*.83,2.10,z+.43],[s*.82,-4.60,z-.51],.16,.13,8);}
}
export function drawAUEquipment(a,name,id,p){
  const side=name.endsWith('R')?-1:1;
  if(name.startsWith('archiveBit'))return gundBit(a,Number(name.slice(10)));
  if(name.startsWith('archiveWing'))return flightWing(a,id,side);
  if(name.startsWith('archiveInner'))return id==='wing-zero-ew'?feathers(a,side,true):deathCloak(a,side,true);
  if(name.startsWith('archiveGatling'))return gatlings(a,side);
  if(name.startsWith('archiveGun'))return rifle(a,id,p);
  if(name.startsWith('archiveBlade')){
    if(id==='deathscythe-hell')return scythe(a);
    if(id==='astray-red-frame')return katana(a);
    if(id==='vidar')return rapier(a);
    return saber(a,id==='wing-zero-ew'?lime:rose);
  }
  if(name==='archiveShield')return shield(a,id,p,side);
  if(name==='archiveScabbard'){
    a.tube(0xdee0d9,[0,1.31,1.14],[.42,-5.93,-10.16],.66,.41,8);
    for(const t of [0,.45,.97])a.tube(gold,[.42*t,1.31-7.24*t,1.14-11.30*t],[.43*t,1.11-7.24*t,.84-11.30*t],.66-.24*t,.66-.24*t,8);
  }
  if(name.startsWith('archiveMag'))magazine(a,side);
  if(name.startsWith('archiveDoor')){
    mirrored(a,0x344f60,side,[[.20,1.38,0],[1.62,1.29,-.12],[2.37,.79,-.33],[2.24,-1.12,0],[.26,-1.07,.22]],.50);
    mirrored(a,edge,side,[[.37,-.72,.23],[1.84,-.83,.11],[1.85,-.70,.09],[.37,-.57,.22]],.08);
  }
  if(name.startsWith('archiveHipBlade')){
    foil(a,0xffabd7,rose,side,[0,.58,0],[.51,.72,.03],[2.81,-7.99,.15],[.38,-1.95,.02],.13,true);
  }
}
