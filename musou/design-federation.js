// Original cast armor for the two Federation frames. Coordinates are millimetre-like
// design units at 10 units per game metre. No mesh or texture source is required.
import {casting} from './design-kit.js';
export {federationGear} from './design-federation-gear.js';

const ink=0x202c3e,black=0x14202c,steel=0x65757c,light=0xafb7b4,gold=0xe2ac53;
const rx={main:0xf3ebd8,mid:0xcfcabb,under:0x8e9c9e,blue:0x2c4566,accent:0xb54940,foot:0x9b383e,lamp:0x6adfa8};
const gm={main:0xe6e9cf,mid:0xb7c9af,under:0x869e94,blue:0x617f76,accent:0xe1874f,foot:0x4e6964,lamp:0x48e8bf};
const sideAxis=[0,0,Math.PI/2],frontAxis=[Math.PI/2,0,0];
const fwd=[0,0,1],aft=[0,0,-1];
const cache=new WeakMap();

// Convex pressed metal with a flat central facet, a bevel and a closed underside.
// The panel may face in any direction, including the outboard face of the shields.
function panel(a,color,points,axis=fwd,depth=.16,edge=.12,lit=false){
  let dot=0;
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length];
    dot+=axis[0]*(p[1]-q[1])*(p[2]+q[2])+axis[1]*(p[2]-q[2])*(p[0]+q[0])+axis[2]*(p[0]-q[0])*(p[1]+q[1]);
  }
  const ring=dot<0?[...points].reverse():points,N=ring.length;
  const center=ring.reduce((c,p)=>c.map((v,k)=>v+p[k]/N),[0,0,0]);
  const map=([ratio,offset],u)=>ring[Math.round(u*N)%N].map((v,k)=>center[k]+(v-center[k])*ratio+axis[k]*offset);
  a.skin(color,[[.001,-depth],[.91,-depth]],N,map,true,false,lit);
  a.skin(color,[[.91,-depth],[1,-depth*.35],[1-edge,0]],N,map,true,false,lit);
  a.skin(color,[[1-edge,0],[.001,0]],N,map,true,false,lit);
}

// Cross sections retain flat pressed flanks while the chamfered corners carry light.
// Each row is [height,halfWidth,halfDepth,foreAftOffset,lateralOffset].
const broad=[[-.64,1],[.64,1],[1,.52],[1,-.56],[.65,-1],[-.65,-1],[-1,-.56],[-1,.52]].reverse();
const soft=Array.from({length:18},(_,i)=>{
  const t=i*Math.PI/9,curve=n=>Math.sign(n)*Math.abs(n)**.72;
  return [curve(Math.sin(t)),curve(Math.cos(t))];
});
function shell(a,col,rows,rounded=false){
  const cross=rounded?soft:broad, n=cross.length;
  const sample=([y,w,d,z=0,x=0],u)=>{
    const [vx,vz]=cross[Math.round(u*n)%n];return [x+w*vx,y,z+d*vz];
  };
  // All profiles run bottom to top. X grows from left to right on the near face.
  const p=cross[0],q=cross[1],outward=(q[0]-p[0])*p[1]-(q[1]-p[1])*p[0]>0;
  const squeeze=row=>[row[0],row[1]*.003,row[2]*.003,row[3],row[4]];
  a.skin(col,[squeeze(rows[0]),rows[0]],n,sample,true,!outward);
  a.skin(col,rows,n,sample,true,!outward);
  a.skin(col,[rows.at(-1),squeeze(rows.at(-1))],n,sample,true,!outward);
}
function xy(a,c,p,d=.16,axis=fwd,edge=.11,lit=false){panel(a,c,p,axis,d,edge,lit);}
function bilat(a,c,s,p,d=.16,edge=.11){xy(a,c,p.map(([x,y,z])=>[s*x,y,z]),d,fwd,edge);}
function proud(a,c,s,pts,delta,depth=.18){bilat(a,c,s,pts.map(([x,y,z])=>[x,y,z+delta]),depth);}
function backStripe(a,col,x,y,z,w,h){xy(a,col,[[x-w,y-.5*h,z],[x+w,y-.5*h,z],[x+w,y+.5*h,z],[x-w,y+.5*h,z]],.06,aft,.03);}

function joint(a,y,w,r,steps=12){
  a.cylinder(black,[0,y,0],r,r,w,sideAxis,steps);
  for(const s of [-1,1])a.cylinder(steel,[s*w*.5,y,0],r*.58,r*.58,.10,sideAxis,steps);
}
function rail(a,c,x,y,z,w,h,deep=.1){a.box(c,[x,y,z],[w,h,deep]);}

function helmet(a,p,isGM){
  a.cylinder(steel,[0,-.04,-.04],.79,.87,.90,undefined,14);
  if(isGM){
    shell(a,ink,[[.28,.95,.99],[.87,1.61,1.40],[2.36,1.80,1.48],[2.87,1.55,1.32]],true);
    // Rescue panoramic visor: the central lens is inset into a wrap-around sea-green glass band.
    const glass=(c,rows,recess,lit=false)=>a.skin(c,rows,16,([y,h],u)=>{
      const v=u*2-1;return [v*1.73,y+.23*v*v,1.69-.70*v*v+h+recess];
    },false,false,lit);
    glass(ink,[[1.18,0],[2.61,0]],0);
    glass(0x367f80,[[1.35,0],[2.39,.10]],.09);
    glass(0x5dd1b1,[[1.46,.02],[1.94,.11],[2.25,.10]],.13);
    glass(p.lamp,[[2.08,.11],[2.21,.12]],.16,true);
    shell(a,p.main,[[2.45,1.84,1.67,-.14],[2.69,1.98,1.78,-.12],[3.30,1.80,1.59,-.18],[3.84,1.39,1.38,-.19],[4.11,.69,.98,-.29]],true);
    xy(a,p.mid,[[-1.26,.57,1.28],[0,.26,1.59],[1.26,.57,1.28],[1.32,1.39,1.42],[.72,1.28,1.76],[-.72,1.28,1.76]],.4);
    rail(a,ink,0,.86,1.66,1.09,.22);
    for(const s of [-1,1]){
      a.cylinder(p.under,[s*1.79,1.85,-.25],.65,.65,.43,sideAxis,14);
      a.cylinder(p.main,[s*1.97,1.87,-.25],.45,.47,.12,sideAxis,10);
    }
    // Offset rescue radio and independent amber locator.
    a.tube(steel,[1.39,2.82,-.61],[1.50,4.88,-.76],.11,.055,6);
    xy(a,p.accent,[[-.55,2.93,1.57],[.32,2.97,1.60],[.21,3.39,1.43],[-.36,3.45,1.43]],.12);
    return;
  }
  shell(a,black,[[.16,.83,.90],[.72,1.35,1.28],[1.96,1.67,1.49],[2.65,1.56,1.35]],true);
  shell(a,p.main,[[2.18,1.69,1.47,-.12],[2.46,1.78,1.63,-.15],[3.02,1.58,1.49,-.20],[3.40,1.19,1.20,-.26],[3.58,.45,.70,-.29]],true);
  for(const s of [-1,1]){
    bilat(a,p.under,s,[[.81,.38,1.04],[1.43,.02,.64],[1.79,.47,.24],[1.72,1.95,.69],[1.37,2.0,1.13]],.53);
    bilat(a,p.main,s,[[.87,.54,1.20],[1.34,.27,.87],[1.61,.55,.59],[1.61,1.95,.88],[1.33,1.92,1.22]],.23);
    panel(a,0x62ac99,[[s*.21,1.55,1.84],[s*1.30,1.82,1.56],[s*1.34,2.06,1.47],[s*.24,1.80,1.89]],fwd,.08,.03);
    panel(a,p.lamp,[[s*.26,1.63,1.88],[s*1.24,1.87,1.61],[s*1.17,1.98,1.61],[s*.25,1.79,1.91]],fwd,.02,0,true);
    bilat(a,p.main,s,[[.05,1.87,1.94],[1.46,2.13,1.52],[1.41,2.38,1.52],[.05,2.14,1.88]],.22);
    // The wide white blades rise beyond the short champagne-coloured root blades.
    bilat(a,p.main,s,[[.06,2.49,1.70],[.42,2.40,1.65],[1.20,2.83,1.49],[3.64,4.83,.82],[2.27,4.00,1.18]],.18,.04);
    bilat(a,gold,s,[[.04,2.43,1.84],[.40,2.39,1.82],[1.69,3.47,1.53],[.46,2.85,1.79]],.11,.05);
    a.cylinder(p.under,[s*1.59,1.55,-.38],.67,.63,.42,sideAxis,16);
    a.cylinder(p.mid,[s*1.80,1.55,-.38],.43,.43,.08,sideAxis,14);
    a.cylinder(steel,[s*1.70,2.62,.67],.20,.20,.43,frontAxis,12);
  }
  xy(a,p.main,[[-.98,1.23,1.60],[-.67,.62,1.78],[0,.43,2.12],[.67,.62,1.78],[.98,1.23,1.60],[.38,1.55,1.87],[0,1.70,2.06],[-.38,1.55,1.87]],.37);
  for(const s of [-1,1])for(const y of [.82,1.06])bilat(a,ink,s,[[.19,y,2.049],[.65,y+.14,1.849],[.62,y+.23,1.871],[.17,y+.10,2.061]],.022);
  xy(a,p.accent,[[-.46,.56,1.87],[0,-.04,1.98],[.46,.56,1.87],[.32,.72,2.03],[-.32,.72,2.03]],.27);
  shell(a,p.mid,[[2.53,.41,1.35,-.03],[3.18,.44,1.37,-.08],[3.69,.29,.88,-.18]],false);
  xy(a,p.accent,[[-.41,2.44,1.83],[0,2.23,1.98],[.41,2.44,1.83],[.32,2.98,1.66],[-.32,2.98,1.66]],.25);
  xy(a,p.lamp,[[-.21,3.08,1.52],[.21,3.08,1.52],[.20,3.37,1.34],[-.20,3.37,1.34]],.1,fwd,.05,true);
}

function chassis(a,p,g){
  // Sliding abdominal courses narrow toward the waist; the separate chest shell
  // overhangs their top course, leaving the dark return below its lower edge.
  shell(a,ink,[[-.35,1.99,1.26],[.53,2.02,1.34],[2.91,2.33,1.39],[3.32,2.31,1.37]]);
  for(let i=0;i<3;i++){
    const y=i*.79;
    shell(a,g?p.mid:i===1?0xa34743:p.accent,[[y,2.24+i*.12,1.63],[y+.20,2.41+i*.12,1.86],[y+.69,2.49+i*.12,1.83]]);
  }
  shell(a,p.blue,[[1.99,2.69,1.97,-.09],[2.77,3.68,2.21],[4.66,4.13,2.41,-.01],[6.25,4.11,2.26],[6.92,3.47,1.87,-.15]]);
  for(const s of [-1,1]){
    // A swept return is visible under the arm when the shoulder rises.
    bilat(a,g?p.mid:0x435b79,s,[[.83,3.04,2.30],[2.30,2.68,2.15],[3.75,3.53,1.96],[4.01,5.96,1.79],[2.92,6.26,2.14],[1.04,5.54,2.42]],.43);
    const outer=g?2.99:3.33,inside=g?1.43:1.25;
    bilat(a,g?ink:gold,s,[[inside,3.67,2.50],[outer-.18,3.98,2.22],[outer,5.51,2.29],[inside+.1,5.34,2.59]],.20);
    bilat(a,black,s,[[inside+.17,3.88,2.54],[outer-.36,4.11,2.31],[outer-.23,5.30,2.35],[inside+.26,5.18,2.63]],.07);
    for(const frac of [.20,.43,.66,.89]){
      const y=3.86+1.20*frac;
      bilat(a,g?p.accent:gold,s,[[inside+.24,y,2.65],[outer-.35,y+.18,2.39],[outer-.32,y+.29,2.43],[inside+.23,y+.14,2.69]],.12,.03);
    }
    proud(a,g?p.mid:p.main,s,[[1.00,5.78,2.21],[3.34,6.01,1.95],[3.64,6.47,1.65],[2.67,6.77,1.76],[1.67,6.76,1.91]],.38,.26);
    proud(a,p.under,s,[[3.04,5.65,2.02],[3.48,5.69,1.90],[3.62,5.76,1.83],[3.16,5.80,2.00]],.23,.07);
    bilat(a,p.mid,s,[[3.12,3.12,2.15],[3.49,3.26,1.99],[3.76,3.65,1.90],[3.36,3.53,2.08]],.07);
    rail(a,light,s*3.33,5.81,2.07,.45,.065);
  }
  xy(a,g?p.main:p.blue,[[-1.12,5.58,2.45],[-.89,2.89,2.62],[0,2.28,2.60],[.89,2.89,2.62],[1.12,5.58,2.45],[.55,6.11,2.15],[-.55,6.11,2.15]],.47);
  if(g){
    xy(a,p.accent,[[-.50,3.02,2.72],[0,2.71,2.70],[.50,3.02,2.72],[.57,3.36,2.75],[-.57,3.36,2.75]],.075);
    rail(a,p.blue,0,4.67,2.62,.90,.30);rail(a,p.lamp,0,4.70,2.68,.46,.09);
  } else xy(a,p.accent,[[-.53,2.67,2.68],[0,2.21,2.69],[.53,2.67,2.68],[.57,3.14,2.76],[-.57,3.14,2.76]],.11);
  // Twin thrust bells point down and aft, with distinct inner throats visible in the game camera.
  shell(a,ink,[[2.02,2.08,1.04,-2.88],[2.65,2.65,1.11,-2.97],[5.96,2.69,1.19,-2.98],[6.62,2.20,1.03,-2.84]]);
  for(const s of [-1,1]){
    const x=s*1.40;
    xy(a,g?p.blue:p.under,[[x-.87,3.16,-4.01],[x+.87,3.16,-4.01],[x+.94,5.65,-4.11],[x+.53,6.04,-4.06],[x-.53,6.04,-4.06],[x-.94,5.65,-4.11]],.25,aft);
    xy(a,0x485861,[[x-.69,3.53,-4.28],[x+.69,3.53,-4.28],[x+.81,5.38,-4.32],[x+.45,5.75,-4.31],[x-.56,5.71,-4.31]],.21,aft,.12);
    for(let j=0;j<3;j++)backStripe(a,black,x,3.99+j*.47,-4.38,.46,.15);
    a.cylinder(steel,[x,2.77,-4.01],.54,.60,.24,frontAxis,14);
    a.cylinder(black,[x,2.77,-4.16],.37,.40,.09,frontAxis,14);
    a.cylinder(0x558c95,[x,2.77,-4.21],.23,.23,.04,frontAxis,12);
    a.tube(steel,[x,3.30,-3.31],[x,1.91,-3.83],.61,.86,16);
    a.tube(black,[x,2.07,-3.77],[x,1.87,-3.86],.65,.68,16);
    if(!g||s===1){
      const base=[s*1.78,5.35,-3.13],end=[s*(g?2.42:2.58),g?10.36:10.14,-3.82];
      a.tube(steel,base,[s*2.00,6.44,-3.38],.47,.47,14);
      a.tube(p.main,[s*1.97,6.01,-3.31],end,.34,.27,14);
      a.tube(ink,[s*(g?2.40:2.54),g?10.08:9.87,-3.77],end,.34,.33,12);
    }
  }
  a.cylinder(ink,[0,7.0,0],1.18,1.35,.62,undefined,16);
}
function waist(a,p,g){
  shell(a,ink,[[-1.18,2.66,1.66],[-.55,3.0,1.78],[1.47,2.68,1.55]]);
  for(const s of [-1,1]){
    bilat(a,p.mid,s,[[.58,1.24,1.64],[3.04,1.35,1.39],[3.50,-1.72,1.92],[2.99,-2.82,2.18],[.84,-2.49,2.41]],.53);
    bilat(a,p.main,s,[[.76,.76,1.97],[2.91,.91,1.65],[3.23,-1.73,2.15],[2.78,-2.36,2.34],[1.02,-2.18,2.52]],.27);
    bilat(a,g?p.accent:gold,s,[[1.07,.49,2.13],[2.42,.63,1.95],[2.36,-.07,2.10],[1.12,-.20,2.29]],.15);
    bilat(a,p.under,s,[[1.05,-1.88,2.54],[2.74,-1.99,2.37],[2.84,-1.82,2.36],[1.02,-1.70,2.54]],.06);
    const panelPoints=[[s*3.10,1.13,1.32],[s*3.14,1.16,-1.25],[s*3.84,-1.99,-1.61],[s*3.72,-2.28,.90]];
    panel(a,p.mid,panelPoints,[s,0,0],.42);
    xy(a,p.mid,[[s*.28,.92,-1.63],[s*2.93,1.12,-1.57],[s*3.13,-1.90,-2.02],[s*.37,-2.34,-2.23]],.35,aft);
  }
  xy(a,g?p.blue:p.accent,[[-.87,1.27,1.96],[-.61,-1.71,2.47],[0,-2.24,2.55],[.61,-1.71,2.47],[.87,1.27,1.96]],.44);
  xy(a,g?p.accent:gold,[[-.49,.61,2.29],[0,.18,2.40],[.49,.61,2.29],[.43,.93,2.23],[-.43,.93,2.23]],.12);
}
function fist(a,s,y){
  // The dark glove closes about the original +Z grip axis; joint-origin remains inside the palm.
  shell(a,black,[[y-.56,.74,.51],[y-.35,.87,.74],[y+.50,.85,.69],[y+.90,.64,.51]]);

  for(let i=0;i<4;i++){
    const x=s*(.62-.42*i);
    shell(a,i===0?steel:0x45525b,[[y-.48,.16,.28,.49,x],[y-.28,.20,.39,.55,x],[y+.23,.19,.39,.55,x],[y+.32,.14,.28,.53,x]]);
  }
  a.tube(steel,[-s*.73,y+.36,.15],[-s*.53,y+.01,.83],.24,.22,8);
}
function arm(a,p,s,g,upper){
  if(upper){
    joint(a,0,2.32,1.18,12);
    shell(a,p.under,[[-5.42,.76,.90],[-4.68,1.05,1.08],[-2.38,1.19,1.12],[-1.43,.93,.96]]);
    shell(a,p.main,[[-4.80,.97,1.12],[-4.51,1.08,1.24],[-2.28,1.28,1.28],[-1.91,1.10,1.08]]);
    const flare=g?2.06:2.32;
    shell(a,p.under,[[-2.03,1.81,1.39,0,s*.23],[-1.58,flare,1.85,-.04,s*.38],[.68,1.74,1.71,.0,s*.14]]);
    shell(a,g?p.blue:p.main,[[-1.54,flare,1.77,-.02,s*.37],[-1.17,flare+.11,1.94,-.08,s*.46],[.50,2.02,1.91,-.12,s*.26],[1.55,1.33,1.41,-.14,s*.05],[1.69,.81,1.01,-.14,s*.05]]);
    proud(a,g?p.mid:p.main,s,[[-.75,1.15,1.37],[.68,1.38,1.32],[2.37,-.45,1.19],[2.17,-1.29,1.46],[.18,-.66,1.96]],.27,.28);
    proud(a,g?p.accent:p.blue,s,[[.27,-.91,1.98],[1.96,-1.35,1.57],[2.24,-1.15,1.47],[.41,-.74,2.02]],.34,.075);
    proud(a,g?p.blue:p.under,s,[[-.30,.39,1.83],[.07,.48,1.78],[.78,-.12,1.72],[.42,-.17,1.84]],.38,.055);
    xy(a,p.mid,[[-1.16,-.66,-1.86],[.64,-1.10,-2.04],[1.56,-.46,-1.66],[.74,.46,-1.74],[-.51,.71,-1.62]],.26,aft,.10);
    backStripe(a,g?p.accent:ink,0,-.48,-2.03,.55,.12);
    rail(a,p.under,0,-3.46,1.32,1.38,.15);rail(a,p.mid,0,-3.70,1.32,1.51,.12);
  } else{
    joint(a,-.05,2.22,1.04,16);
    shell(a,steel,[[-4.97,.82,.90],[-4.01,1.06,1.18],[-1.06,1.03,.98]]);
    shell(a,p.main,[[-4.91,1.06,1.18],[-4.38,1.29,1.38,.04,s*.08],[-2.32,1.44,1.47,.04,s*.12],[-1.06,1.04,1.18],[-.74,.86,.87]]);
    bilat(a,p.mid,s,[[-.79,-3.29,1.39],[-.63,-4.31,1.43],[.76,-4.25,1.45],[1.04,-2.54,1.39],[.28,-1.47,1.38]],.18);
    rail(a,p.under,0,-3.89,1.56,1.02,.12);
    a.cylinder(ink,[0,-5.06,0],.71,.67,.70,undefined,14);
    if(s===1)fist(a,s,-5.90);
  }
}

function leg(a,p,s,g,thigh){
  if(thigh){
    joint(a,-.35,2.05,1.19,14);
    shell(a,p.under,[[-7.95,1.01,1.14],[-6.63,1.30,1.41],[-1.14,1.48,1.45],[-.75,1.14,1.18]]);
    shell(a,p.main,[[-7.01,1.19,1.33],[-6.11,1.44,1.50,.04],[-2.07,1.70,1.67,.03],[-1.23,1.42,1.40,-.03]]);
    bilat(a,p.mid,s,[[.87,-6.46,1.34],[1.31,-6.00,1.21],[1.52,-2.59,1.21],[.78,-3.03,1.66]],.14);
    bilat(a,p.under,s,[[-.74,-5.69,1.52],[-.58,-5.83,1.57],[.60,-5.32,1.65],[.88,-5.02,1.61]],.04);
    return;
  }
  joint(a,0,2.82,1.22,16);
  shell(a,p.under,[[-9.65,1.24,1.52,-.05],[-8.60,1.55,1.75,-.20],[-3.47,1.73,1.80,-.39],[-.82,1.26,1.35,-.08]]);
  shell(a,p.main,[[-8.92,1.49,1.70,-.09],[-8.38,1.73,1.88,-.11],[-4.56,g?1.65:1.85,2.17,-.41],[-2.52,1.64,1.71,-.12],[-1.25,1.21,1.40,-.04]]);
  xy(a,p.mid,[[-1.22,-7.97,1.54],[0,-8.67,1.97],[1.22,-7.97,1.54],[.99,-4.91,1.84],[0,-3.57,2.12],[-.99,-4.91,1.84]],.24);
  xy(a,p.main,[[-.85,-6.41,1.87],[0,-7.94,2.04],[.85,-6.41,1.87],[.54,-4.77,2.08],[-.54,-4.77,2.08]],.15);
  xy(a,g?p.blue:p.main,[[-1.17,.39,1.16],[-1.22,-.86,1.76],[-.62,-2.21,2.09],[0,-2.63,2.13],[.62,-2.21,2.09],[1.22,-.86,1.76],[1.17,.39,1.16],[.69,.97,1.18],[-.69,.97,1.18]],.56);
  xy(a,g?p.accent:p.under,[[-.60,-1.43,2.02],[0,-1.82,2.20],[.60,-1.43,2.02],[.64,-1.18,2.09],[0,-1.45,2.27],[-.64,-1.18,2.09]],.055);
  const axis=[s,0,0];
  panel(a,p.under,[[s*1.73,-3.42,-1.12],[s*1.90,-4.58,-1.09],[s*1.73,-6.51,-.19],[s*1.70,-4.27,.68]],axis,.12);
  for(const y of [-4.83,-5.16])panel(a,ink,[[s*1.89,y,-1.02],[s*1.89,y-.14,-1.02],[s*1.89,y+.12,-.33],[s*1.89,y+.27,-.33]],axis,.06);
  for(const x of [-.58,.58])a.tube(steel,[x,-6.43,-1.78],[x,-9.56,-1.23],.13,.11,8);
  xy(a,p.mid,[[-1.19,-3.68,-2.34],[-.91,-6.19,-2.65],[0,-7.02,-2.48],[.91,-6.19,-2.65],[1.19,-3.68,-2.34],[.73,-2.82,-2.18],[-.73,-2.82,-2.18]],.32,aft);
  xy(a,p.under,[[-.63,-4.13,-2.67],[-.56,-5.84,-2.71],[0,-6.25,-2.65],[.56,-5.84,-2.71],[.63,-4.13,-2.67]],.15,aft);
  for(const y of [-4.53,-4.87,-5.21])backStripe(a,ink,0,y,-2.76,.41,.115);
  xy(a,g?p.accent:p.under,[[-1.23,-7.12,1.65],[-.78,-7.34,1.86],[-.78,-7.15,1.86],[-1.24,-6.91,1.66]],.065);
  if(g)xy(a,p.accent,[[-1.16,-3.62,1.70],[1.11,-4.06,1.80],[1.21,-3.78,1.64],[-1.10,-3.38,1.70]],.08);
  a.cylinder(ink,[0,-9.40,0],1.09,.91,1.38,undefined,12);
  // The sole's baseline is exactly twelve units below the knee pivot.
  shell(a,black,[[-12,1.51,2.50,.66],[-11.70,1.69,2.87,.81],[-11.45,1.66,2.80,.80]]);
  shell(a,p.foot,[[-11.68,1.68,2.83,.80],[-11.12,1.64,2.86,.83],[-10.55,1.50,2.37,.66],[-10.05,1.27,1.62,.20]]);
  shell(a,p.main,[[-10.78,1.36,1.76,.42],[-10.38,1.38,1.65,.31],[-9.73,1.18,1.31,-.02],[-9.49,1.00,1.08,-.08]]);
  for(const x of [-.52,.52])xy(a,g?p.under:p.accent,[[x-.37,-11.23,3.66],[x+.37,-11.23,3.66],[x+.29,-10.93,3.41],[x-.23,-10.82,3.23]],.10);
}
function shield(a,p,g){
  const normal=[1,0,0],face=(c,pts,x,depth=.22,edge=.08)=>panel(a,c,pts.map(([z,y])=>[x-.083*Math.abs(z),y,z]),normal,depth,edge);
  // Offset clevis, hand grip and four rear braces have visible depth even in rear view.
  a.tube(steel,[-1.65,1.36,-.25],[-.04,1.36,-.25],.38,.46,12);
  a.tube(steel,[-.88,-1.75,.10],[-.01,-1.75,.10],.32,.38,12);
  for(const s of [-1,1])a.tube(ink,[-.20,1.63,s*.81],[-.24,-3.55,s*1.69],.15,.19,8);
  if(g){
    face(p.under,[[-2.52,3.33],[-1.82,4.50],[1.88,4.50],[2.57,3.51],[2.37,-6.77],[1.57,-8.64],[-1.54,-8.64],[-2.40,-7.03]],.31,.73);
    face(p.main,[[-2.38,3.28],[-1.68,4.14],[1.74,4.14],[2.40,3.38],[2.20,-6.61],[1.41,-8.18],[-1.42,-8.18],[-2.23,-6.92]],.46,.20);
    face(p.blue,[[-1.93,2.71],[-1.37,3.64],[1.45,3.64],[1.91,2.85],[1.74,-6.29],[1.11,-7.45],[-1.03,-7.45],[-1.75,-6.53]],.58,.16);
    face(p.main,[[-.35,2.12],[.35,2.12],[.35,1.09],[1.36,1.09],[1.36,.42],[.35,.42],[.35,-.62],[-.35,-.62],[-.35,.42],[-1.36,.42],[-1.36,1.09],[-.35,1.09]],.70,.08,.015);
    // High-visibility diagonal racing/rescue bars.
    face(p.accent,[[-1.68,-3.46],[1.69,-2.15],[1.70,-3.17],[-1.69,-4.49]],.68,.07,.02);
    face(p.mid,[[-1.48,-4.93],[1.49,-3.72],[1.48,-4.03],[-1.49,-5.24]],.68,.07,.02);
    return;
  }
  const back=[[-2.38,3.11],[-1.18,4.54],[1.18,4.54],[2.38,3.11],[2.63,.48],[1.93,-6.12],[.06,-8.14],[-1.93,-6.12],[-2.63,.48]];
  face(ink,back,.23,.73);
  // Two separate ivory-edged wings continue below the central armored spine,
  // deliberately leaving a deep open fork between the lower ends.
  for(const s of [-1,1]){
    const wing=[ [.13,3.95],[1.07,4.28],[2.28,3.04],[2.52,.43],[1.85,-6.09],[.65,-9.51],[.29,-6.47],[.36,-2.77] ].map(([z,y])=>[s*z,y]);
    face(p.main,wing,.44,.30);
    face(p.accent,[[.46,3.48],[.99,3.79],[1.92,2.85],[2.11,.49],[1.53,-5.94],[.76,-7.69],[.62,-5.94],[.67,-2.65]].map(([z,y])=>[s*z,y]),.59,.20,.07);
    face(p.mid,[[1.67,2.86],[1.85,2.61],[1.99,.47],[1.78,.69]].map(([z,y])=>[s*z,y]),.64,.07,.03);
  }
  face(p.blue,[[-.47,2.53],[0,3.26],[.47,2.53],[.41,-1.96],[0,-5.41],[-.41,-1.96]],.73,.26);
  face(gold,[[-.16,2.09],[0,2.48],[.16,2.09],[.16,.92],[1.39,.62],[1.50,.30],[.15,.49],[0,-2.58],[-.15,.49],[-1.50,.30],[-1.39,.62],[-.16,.92]],.83,.08,.025);
}
function gmEquipment(a,part,lod){
  switch(part){
    case 'saber':
      a.tube(steel,[0,0,-1.4],[0,0,1.55],.42,.44,8);a.tube(ink,[0,0,1.46],[0,0,2],.54,.46,10);break;
    case 'blade':{
      // A closed slender luminous lance on the same native instancing bit as its emitter.
      const circle=(t,u)=>{const[z,r]=t,angle=u*Math.PI*2;return [r*Math.cos(angle),r*Math.sin(angle),z];};
      a.skin(0xff91cf,[[2,.16],[2.38,.34],[30.5,.20],[32,.006]],8,circle,true,false,true);break;
    }
    case 'gun':
      shell(a,ink,[[-.94,.76,2.62,.79],[-.56,.98,3.37,.97],[.79,.99,3.41,.96],[1.42,.70,2.73,.57]]);
      rail(a,steel,0,.98,2.12,1.58,.59,3.87);rail(a,gm.blue,0,-1.51,2.50,1.1,1.3,1.1);
      a.tube(steel,[0,0,3.90],[0,0,7.34],.66,.52,lod?8:12);a.tube(ink,[0,0,6.95],[0,0,8],.86,.79,lod?8:12);
      a.cylinder(0x51bfaa,[0,0,8.01],.40,.40,.03,frontAxis,8,true);
      break;
  }
}
// At crowd distance keep the external sections and large paint fields. Hidden
// internal shells, return flanges, inner optics, foot pistons and fingers are omitted.
function rescueCrowd(a,n){
  const p=gm,s=n.endsWith('R')?-1:1;
  const hull=(col,rows,corners=8)=>a.hull(col,rows,.52,corners);
  const badge=(col,coords,normal=fwd)=>{
    const count=coords.length,mid=coords.reduce((c,v)=>c.map((w,k)=>w+v[k]/count),[0,0,0]);
    let dot=0;for(let i=0;i<count;i++){
      const v=coords[i],w=coords[(i+1)%count];dot+=normal[0]*(v[1]-w[1])*(v[2]+w[2])+normal[1]*(v[2]-w[2])*(v[0]+w[0])+normal[2]*(v[0]-w[0])*(v[1]+w[1]);}
    a.skin(col,[1,.001],count,(r,u)=>coords[Math.round(u*count)%count].map((v,k)=>mid[k]+(v-mid[k])*r),true,dot<0);
  };
  switch(n){
    case 'hips':
      hull(ink,[[-.95,2.75,1.78],[1.28,2.80,1.73]]);
      for(const k of [-1,1]){
        const skirt=[[k*.70,1.12,1.90],[k*3.03,1.18,1.56],[k*3.34,-2.04,2.08],[k*2.80,-2.59,2.36],[k*.97,-2.32,2.56]];
        badge(p.main,skirt);badge(p.accent,[[k*1.12,.57,2.16],[k*2.37,.62,2.02],[k*2.32,-.03,2.16],[k*1.19,-.16,2.28]]);
      }
      badge(p.blue,[[-.68,1.25,2.01],[-.54,-1.61,2.52],[0,-2.09,2.53],[.54,-1.61,2.52],[.68,1.25,2.01]]);return;
    case 'torso':
      hull(p.mid,[[-.26,2.30,1.60],[.39,2.47,1.78],[2.44,2.72,1.83]]);
      hull(p.blue,[[1.97,2.71,1.88],[3.15,3.90,2.13],[5.90,4.15,2.37],[6.80,3.36,1.73],[6.92,.40,.6]]);
      for(const k of [-1,1]){
        badge(ink,[[k*1.43,3.80,2.45],[k*2.91,4.10,2.20],[k*3.00,5.46,2.29],[k*1.51,5.26,2.58]]);
        for(const j of [0,.48])badge(p.accent,[[k*1.57,4.04+j,2.59],[k*2.75,4.23+j,2.40],[k*2.80,4.41+j,2.38],[k*1.61,4.24+j,2.62]]);
      }
      badge(p.main,[[-.92,5.64,2.47],[-.79,3.09,2.63],[0,2.33,2.61],[.79,3.09,2.63],[.92,5.64,2.47]]);
      hull(ink,[[2.17,2.05,.98,-2.90],[2.58,2.58,1.04,-3.03],[5.92,2.58,1.14,-2.98],[6.39,2.07,.96,-2.85]]);
      for(const k of [-1,1])a.tube(steel,[k*1.42,3.11,-3.37],[k*1.42,1.91,-3.83],.53,.75,6);
      a.tube(p.main,[1.79,5.47,-3.18],[2.43,10.33,-3.82],.36,.27,6);return;
    case 'head':
      a.cylinder(black,[0,-.04,-.04],.72,.76,.85,undefined,6);
      hull(ink,[[.23,.87,.85],[.69,1.52,1.38],[2.57,1.80,1.41]]);
      hull(p.main,[[2.38,1.84,1.68,-.12],[2.75,1.91,1.73,-.13],[3.53,1.62,1.46,-.20],[4.02,.72,.92,-.25],[4.09,.05,.06,-.24]],10);
      a.skin(0x5ad6b7,[[1.37,0],[2.27,.09]],6,([y,z],u)=>{const x=u*2-1;return [x*1.69,y+.22*x*x,1.88-.72*x*x+z];},false,false,true);
      badge(p.main,[[-1.19,.64,1.39],[0,.35,1.64],[1.19,.64,1.39],[1.16,1.32,1.55],[-1.16,1.32,1.55]]);
      a.tube(steel,[1.45,2.82,-.64],[1.51,4.77,-.74],.10,.05,5);return;
    case 'handL':{
      const outline=[[-2.36,3.30],[-1.77,4.33],[1.77,4.33],[2.50,3.29],[2.30,-6.58],[1.42,-8.42],[-1.44,-8.42],[-2.32,-6.84]];
      const plane=(pts,x,t=1)=>pts.map(([z,y])=>[x-.075*Math.abs(z),y*t,z*t]);
      a.skin(p.mid,[-.49,.30],8,(x,u)=>plane(outline,x)[Math.round(u*8)%8],true);
      badge(p.main,plane(outline,.33),[1,0,0]);badge(p.under,plane(outline,-.49),[-1,0,0]);
      badge(p.blue,plane(outline,.44,.83),[1,0,0]);
      badge(p.accent,plane([[-1.68,-3.46],[1.69,-2.15],[1.70,-3.17],[-1.69,-4.49]],.51),[1,0,0]);
      return;
    }
    case 'hand':hull(black,[[-.56,.70,.64],[-.21,.85,.81],[.52,.83,.77],[.87,.58,.58]]);return;
    case 'uArmL':case 'uArmR':
      hull(p.main,[[-5.38,.86,1],[-4.59,1.07,1.24],[-1.79,1.20,1.25]]);
      hull(p.blue,[[-1.69,2.00,1.72,0,s*.32],[-1.08,2.21,1.92,0,s*.41],[.57,1.91,1.80,-.10,s*.25],[1.57,1.23,1.27,-.16],[1.62,.10,.13]]);
      badge(p.accent,[[s*.44,-.76,2.16],[s*2.08,-1.32,1.65],[s*2.23,-1.10,1.62],[s*.62,-.62,2.17]]);return;
    case 'fArmL':case 'fArmR':
      a.cylinder(ink,[0,0,0],.96,.96,1.96,sideAxis,6);
      hull(p.main,[[-4.88,1.02,1.08],[-4.18,1.30,1.40],[-1.84,1.40,1.43],[-.74,.85,.90]]);
      if(s===1)hull(black,[[-6.41,.72,.66],[-5.51,.83,.75],[-4.94,.57,.58]]);
      return;
    case 'thighR':case 'thighL':
      hull(p.main,[[-7.94,1.03,1.11],[-6.21,1.39,1.45],[-2.03,1.69,1.64],[-.62,1.12,1.17]]);return;
    case 'shinR':case 'shinL':
      a.cylinder(ink,[0,0,0],1.08,1.08,2.66,sideAxis,6);
      hull(p.main,[[-9.26,1.38,1.61],[-8.56,1.72,1.86],[-4.34,1.71,2.06,-.35],[-1.25,1.24,1.41]]);
      badge(p.blue,[[-1.14,.42,1.20],[-1.18,-.74,1.80],[0,-2.44,2.12],[1.18,-.74,1.80],[1.14,.42,1.20],[0,.87,1.32]]);
      a.cylinder(ink,[0,-9.42,0],.87,.88,.94,undefined,6);
      hull(p.foot,[[-12,1.50,2.51,.65],[-11.49,1.68,2.87,.80],[-10.89,1.52,2.57,.72],[-10.17,1.28,1.60,.22],[-9.55,.99,1.08]]);
      badge(p.under,[[-.89,-7.31,1.62],[.89,-7.31,1.62],[.92,-6.97,1.71],[-.92,-6.97,1.71]]);
      return;
    default:gmEquipment(a,n,true);
  }
}

export function buildFederation(T,def,id){
  if(id!=='gundam'&&id!=='gm')return null;
  const g=id==='gm',p=g?gm:rx,lod=g&&def.R===1,scale=def.scale*(def.R||1);
  let store=cache.get(T);if(!store)cache.set(T,store=new Map());
  const key=id+'|'+String(lod)+'|'+String(scale);
  if(store.has(key))return store.get(key);
  const output={};
  for(const name of Object.keys(def.parts)){
    const a=casting(T,scale),s=name.endsWith('R')?-1:1;
    if(lod)rescueCrowd(a,name);
    else if(name==='hips')waist(a,p,g);
    else if(name==='torso')chassis(a,p,g);
    else if(name==='head')helmet(a,p,g);
    else if(name.startsWith('uArm')||name.startsWith('fArm'))arm(a,p,s,g,name[0]==='u');
    else if(name==='hand')fist(a,-1,0);
    else if(name==='handL')shield(a,p,g);
    else if(name.startsWith('thigh')||name.startsWith('shin'))leg(a,p,s,g,name[0]==='t');
    else if(g)gmEquipment(a,name,lod);
    output[name]=a.end();
  }
  store.set(key,output);return output;
}
