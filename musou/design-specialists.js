// Independent three-dimensional panel designs in the joint-local space of the published animation rigs.
import {casting} from './design-kit.js';

const DARK=0x252a33, STEEL=0x4e5864, LINK=0x829099, GOLD=0xe6b64a, BRASS=0x92692f;
const RED=0xb94347, WINE=0x803341, WHITE=0xe4e2d7, IVORY=0xf1ebd9, LINER=0xa5b0ad;
const BLUE=0x304c73, NAVY=0x26364b, NIGHT=0x30313d, MINT=0x83f4c9;
const SLATE=0x8294a5, GRAY=0xa2adb6, SHALE=0x556b80, FLIGHT=0x394b62;
const FACE=[Math.PI/2,0,0],SIDE=[0,0,Math.PI/2], TAU=2*Math.PI;
const cache=new WeakMap();
const specs={
  deltaplus:{type:'delta',base:SLATE,light:GRAY,shade:SHALE,heavy:FLIGHT,accent:BRASS,thigh:8.5,lower:13.5,arm:5.4,fore:5.8},
  f91:{type:'formula',base:WHITE,light:IVORY,shade:LINER,heavy:BLUE,accent:RED,thigh:7,lower:9.5,arm:5,fore:5.4},
  x1kai:{type:'pirate',base:0xd7d8cf,light:IVORY,shade:0x99a4a6,heavy:NIGHT,accent:WINE,thigh:8,lower:12,arm:5.6,fore:5.8}
};
const signs=[-1,1];
const mirror=(points,s)=>points.map(([x,y,z])=>[s*x,y,z]);
const mid=(arr,k)=>arr.reduce((n,v)=>n+v[k],0)/arr.length;
function orient(points){
  let area=0;
  for(let j=0;j<points.length;j++){
    const p=points[j],q=points[(j+1)%points.length];area+=p[0]*q[1]-q[0]*p[1];
  }
  return area<0?points.slice().reverse():points;
}
// Closed convex armor press. A tucked return behind the perimeter, a narrow folded flange,
// and two progressively shallower surfaces catch highlights independently under a moving light.
function press(a,color,outline,rise=.20,depth=.27,bulge){
  const p=orient(outline),cx=bulge?.[0]??mid(p,0),cy=bulge?.[1]??mid(p,1),cz=mid(p,2);
  const rings=[[.004,-depth],[.87,-depth],[1,-depth*.53],[1,-.03],[.90,rise*.60],[.46,rise],[.003,rise+.005]];
  a.skin(color,rings,p.length,([f,h],u)=>{
    const v=p[Math.round(u*p.length)%p.length];return [cx+(v[0]-cx)*f,cy+(v[1]-cy)*f,cz+(v[2]-cz)*f+h];
  },true);
}
function inset(a,c,p,d=.031,glow=false){a.plate(c,orient(p),d,.012,glow);}
function trim(a,color,p,q,w,z=.035){
  const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,nx=-dy*w/(2*l),ny=dx*w/(2*l);
  inset(a,color,[[p[0]-nx,p[1]-ny,p[2]],[q[0]-nx,q[1]-ny,q[2]],[q[0]+nx,q[1]+ny,q[2]],[p[0]+nx,p[1]+ny,p[2]]],z);
}
function pin(a,c,x,y,z,r){a.cylinder(c,[x,y,z],r,r,.10,FACE,12);}
function collar(a,c,y,w,d,z=0){a.hull(c,[[y-.12,w*.93,d*.93,z],[y-.07,w,d,z],[y+.07,w,d,z],[y+.12,w*.93,d*.93,z]],.65,18);}
function joint(a,y,r,len){
  a.cylinder(DARK,[0,y,0],r,r,len,SIDE,20);
  for(const s of signs)a.cylinder(STEEL,[s*len*.49,y,0],r*.72,r*.72,.18,SIDE,16);
}
function rearJet(a,x,y,z,rad){
  a.cylinder(STEEL,[x,y,z],rad*.72,rad,rad*1.11,FACE,18);
  a.cylinder(DARK,[x,y,z-rad*.57],rad*.80,rad*.87,rad*.11,FACE,18);
  a.cylinder(0x484952,[x,y,z-rad*.64],rad*.46,rad*.49,.09,FACE,14);
}
function gundamFace(a,k){
  const delta=k.type==='delta',pirate=k.type==='pirate',h=delta?3.72:pirate?3.62:3.37;
  const optic=delta?0x75dfbb:pirate?0x95f2ca:0x9ee8b6;
  a.hull(STEEL,[[-.46,.65,.66],[.05,.82,.79],[.88,.72,.68]],.68,16);
  // Split helmet. The rear skirt drops below the chin at the occiput and both ear pods.
  a.skin(k.base,[0,.12,.42,.62,.80,.94,1],32,(t,u)=>{
    const q=u*TAU,front=Math.cos(q),x=Math.sin(q),factor=Math.sqrt(Math.max(.002,1-t*t));
    return [x*1.61*factor,h*.59+h*.41*t-(1-t)*(.65*Math.max(0,-front)+.12*x*x),-.16+front*1.62*factor];
  },true);
  a.hull(DARK,[[.37,1,1],[.81,1.39,1.41],[1.52,1.56,1.51],[2.12,1.59,1.60],[2.29,1.44,1.40]],.76,24);
  for(const s of signs){
    const cheek=delta?[[.82,.58,1.63],[1.44,.08,1.18],[2.12,.77,.22],[1.81,2.36,.38],[1.28,2.12,1.47]]:[[.77,.94,1.48],[1.09,.23,1.36],[1.54,.03,.87],[1.91,.74,.15],[1.75,2.11,.34],[1.28,2.19,1.34]];
    press(a,k.base,mirror(cheek,s),.09,.76);
    a.cylinder(k.shade,[s*1.62,1.49,-.17],.65,.67,.35,SIDE,22);
    a.cylinder(k.light,[s*1.82,1.49,-.17],.43,.48,.15,SIDE,20);
    press(a,k.heavy,mirror([[.12,1.76,1.69],[1.21,1.58,1.34],[1.42,1.96,1.32],[.22,2.20,1.69]],s),.022,.13);
    inset(a,optic,mirror([[.18,1.89,1.82],[1.08,1.74,1.52],[1.23,1.93,1.50],[.23,2.09,1.81]],s),.06,true);
    if(delta){
      press(a,k.light,mirror([[.48,2.27,1.54],[1.45,2.09,1.30],[2.37,3.93,-.20],[1.24,3.03,.61]],s),.085,.20);
    }else{
      const top=pirate?5.22:4.69,w=pirate?3.44:2.79;
      press(a,GOLD,mirror([[.12,2.43,1.83],[.29,2.83,1.83],[w,top,.62],[w-.35,top-.70,.88],[.58,2.34,1.75]],s),.03,.17);
      if(!pirate)press(a,k.light,mirror([[.26,2.57,1.46],[.45,3.04,1.41],[2.24,5.12,.20],[1.91,4.20,.47]],s),.036,.20);
    }
  }
  press(a,k.light,[[-1.06,1.30,1.56],[-.65,.49,1.69],[0,.15,1.77],[.65,.49,1.69],[1.06,1.30,1.56],[.29,1.69,1.85],[-.29,1.69,1.85]],.19,.19,[0,.96]);
  press(a,delta?FLIGHT:pirate?WINE:RED,[[-.46,.58,1.86],[0,-.02,1.74],[.46,.58,1.86],[.26,.88,1.89],[-.26,.88,1.89]],.115,.14);
  for(const s of signs)for(let i=0;i<(pirate?3:2);i++)trim(a,STEEL,[s*.34,.72+i*.20,1.967],[s*.70,.90+i*.20,1.89],.078);
  if(delta){
    press(a,SHALE,[[-.37,2.10,1.70],[-.17,2.91,1.58],[.02,5.40,-.27],[.32,4.41,.30],[.38,2.21,1.70]],.13,.53);
    inset(a,MINT,[[-.20,2.38,1.88],[.20,2.38,1.88],[.30,2.72,1.82],[-.21,2.76,1.82]],.02,true);
  }else{
    press(a,pirate?k.heavy:RED,[[-.60,2.32,1.73],[-.41,3.28,1.24],[.37,3.28,1.25],[.60,2.33,1.73],[0,2.09,1.80]],.16,.28);
    if(pirate)pirateSeal(a,0,2.66,1.91,.40);else inset(a,MINT,[[-.24,2.73,1.81],[.24,2.73,1.81],[.26,3.00,1.72],[-.26,3,1.72]],.02,true);
  }
}
function pirateSeal(a,x,y,z,k){
  const proj=(p,d=0)=>p.map(([u,v])=>[x+k*u,y+k*v,z+d]);
  press(a,IVORY,proj([[-.71,.23],[-.60,.65],[-.31,.84],[.34,.83],[.66,.57],[.71,.12],[.47,-.24],[.32,-.30],[.30,-.66],[-.30,-.66],[-.34,-.28],[-.60,-.17]]),k*.095,k*.17);
  for(const s of signs)inset(a,NIGHT,proj([[s*.11,.17],[s*.53,.29],[s*.48,.00],[s*.19,-.05]],k*.12),.02);
  inset(a,NIGHT,proj([[-.12,-.21],[0,-.04],[.12,-.21]],k*.126),.01);
  for(const i of [-1,0,1])trim(a,NIGHT,[x+i*k*.135,y-k*.61,z+k*.116],[x+i*k*.135,y-k*.40,z+k*.119],k*.04);
}

function pelvis(a,k){
  const d=k.type==='delta',f=k.type==='formula';
  a.hull(STEEL,[[-1.55,1.83,1.34],[-.81,2.61,1.72],[.88,2.68,1.64],[1.65,2.26,1.52]],.54,22);
  collar(a,k.heavy,1.12,2.69,1.82);
  for(const s of signs){
    const skirt=d?[[.67,1.21,1.96],[2.58,1.21,1.79],[3.58,-2.86,2.49],[2.88,-4.54,2.77],[1.22,-3.48,2.69]]:f?[[.69,1.05,1.83],[2.35,1.35,1.63],[3.06,-1.24,2.15],[2.90,-2.88,2.20],[1.24,-2.54,2.39]]:[[.69,1.29,1.85],[2.52,1.34,1.63],[3.22,-2.86,2.43],[2.34,-3.96,2.70],[1.08,-3.05,2.62]];
    press(a,k.base,mirror(skirt,s),.20,.54);
    trim(a,k.shade,[s*1.05,.79,2.09],[s*(d?3.00:2.50),.68,1.90],.13);
    const low=d?-2.92:f?-1.64:-2.81;
    trim(a,k.shade,[s*1.43,low+.14,2.56],[s*2.61,low-.10,2.53],.10);
    a.hull(k.shade,[[low-.38,.35,1.25,-.18,s*3.14],[low+.08,.64,1.56,-.25,s*3.15],[.36,.59,1.35,-.23,s*2.95],[1.19,.36,.97,-.18,s*2.76]],.51,18);
    a.hull(k.base,[[low,.27,1.01,-.12,s*3.50],[low+.44,.44,1.29,-.17,s*3.44],[.70,.36,1.25,-.19,s*3.31],[1.07,.19,.78,-.17,s*3.13]],.54,16);
    press(a,k.shade,mirror([[.51,1.02,-1.58],[2.29,1.10,-1.64],[2.98,-2.59,-2.25],[1.24,-2.99,-2.25]],s),.12,.40);
  }
  press(a,k.heavy,[[-.81,1.47,1.90],[-.88,-1.35,2.44],[0,-2.30,2.35],[.88,-1.35,2.44],[.81,1.47,1.90]],.22,.40);
  inset(a,d?GRAY:f?RED:GOLD,[[-.56,.59,2.26],[-.40,-.02,2.48],[.40,-.02,2.48],[.56,.59,2.26]]);
}
function back(a,k){
  const f=k.type==='formula';
  a.hull(k.heavy,[[2.05,1.49,1.02,-2.81],[2.47,2.50,1.37,-2.87],[5.65,2.64,1.45,-2.86],[6.84,2.16,1.22,-2.69]],.47,20);
  for(const s of signs){
    rearJet(a,s*1.30,3.42,-4.27,.80);
    a.cylinder(STEEL,[s*(f?1.20:1.40),1.81,f?-3.00:-3.40],.56,.91,1.13,undefined,18);
    a.cylinder(DARK,[s*(f?1.20:1.40),1.22,f?-3.00:-3.40],.69,.75,.08,undefined,18);
    for(let j=0;j<3;j++)a.box(STEEL,[s*1.25,4.80+j*.30,-4.23],[1.55,.12,.21]);
    if(f)a.cylinder(STEEL,[s*2.01,4.09,-3.13],.71,.71,.63,SIDE,18);
  }
}
function wingPair(a){
  for(const s of signs){
    // Main plane, separate outboard control surface and forward slat. The root bends
    // rearward and outward, with a small shadow gap along the real hinge line.
    const plane=[[1.37,3.37,-3.06],[3.24,2.34,-3.26],[5.30,6.34,-4.77],[9.30,15.58,-7.42],[7.37,14.82,-7.13],[3.10,9.40,-4.88]];
    press(a,FLIGHT,mirror(plane,s),.15,.65);
    press(a,SHALE,mirror([[3.39,3.31,-3.43],[4.49,4.82,-4.06],[8.85,15.14,-7.23],[7.91,14.94,-7.06],[4.35,8.53,-4.80]],s),.15,.19);
    press(a,SLATE,mirror([[2.96,4.23,-3.32],[3.72,3.60,-3.52],[5.48,9.04,-5.07],[4.56,8.59,-4.81]],s),.12,.28);
    press(a,GRAY,mirror([[4.81,9.83,-5.11],[5.31,9.66,-5.23],[8.83,15.36,-7.28],[7.63,14.65,-7.03]],s),.09,.12);
    press(a,FLIGHT,mirror([[3.34,3.24,-4.12],[5.34,3.25,-4.96],[9.18,10.93,-7.78],[6.31,8.29,-6.04]],s),.09,.37);
    trim(a,BRASS,[s*4.90,8.43,-4.80],[s*6.18,8.77,-5.58],.17);
    a.tube(STEEL,[s*2.43,4.29,-3.23],[s*4.76,6.83,-4.72],.23,.17);
  }
}
function torso(a,k){
  const d=k.type==='delta',f=k.type==='formula',ch=d?8.07:f?6.80:7.16;
  a.hull(k.heavy,[[-.37,1.57,1.26],[.00,2.06,1.51],[1.28,2.14,1.57],[2.18,1.87,1.52],[3.26,2.40,1.87]],.59,22);
  for(let j=0;j<2;j++)for(const s of signs)trim(a,d?SHALE:f?RED:WINE,[s*.36,.43+j*.78,1.60],[s*1.72,.69+j*.70,1.37],.18);
  // Torso frame arches over the abdomen. The collar and shoulder bosses remain visible in silhouette.
  a.hull(d?SHALE:k.heavy,[[1.96,1.47,1.28],[2.62,2.62,1.75],[3.84,3.53,1.99],[ch-1.50,4.06,1.85],[ch-.56,3.84,1.68],[ch-.08,2.56,1.45],[ch,.97,1.19]],.53,24);
  for(const s of signs){
    a.tube(STEEL,[s*3.16,ch-1.72,-.02],[s*(f?4.74:5.31),ch-2.04,0],.91,.96);
    const shoulder=d?[[.71,6.87,1.95],[1.44,7.77,1.33],[3.70,7.97,.80],[4.35,7.34,.47],[3.94,5.78,1.51],[2.86,5.29,2.20],[1.02,5.46,2.71]]:f?[[.57,5.98,2.04],[1.22,6.70,1.35],[3.11,6.78,1.06],[3.83,6.07,.88],[3.92,5.04,1.61],[2.76,4.63,2.16],[.83,5.05,2.46]]:[[.80,5.29,2.70],[1.15,6.46,2.21],[2.54,7.02,1.41],[3.71,6.64,1.10],[4.23,5.63,1.13],[3.52,4.66,1.88],[2.35,4.37,2.62]];
    press(a,d?SLATE:f?BLUE:NIGHT,mirror(shoulder,s),.22,.65);
    if(d){
      press(a,0x533b4b,mirror([[1.06,3.79,2.47],[2.88,4.36,2.08],[3.39,5.72,1.73],[1.25,5.50,2.67]],s),.08,.31);
      for(let j=0;j<3;j++)trim(a,0x99545a,[s*1.43,4.10+j*.44,2.64],[s*2.91,4.54+j*.37,2.15],.16);
      press(a,SHALE,mirror([[.71,2.43,2.00],[2.58,2.99,1.77],[3.26,4.17,1.78],[1.04,3.70,2.49]],s),.14,.24);
    }else if(f){
      const vent=[[.38,2.38,2.20],[2.76,3.01,1.82],[3.47,4.74,1.73],[.52,4.78,2.56]];
      press(a,DARK,mirror(vent,s),.09,.45);
      for(let j=0;j<4;j++){
        const y=2.68+j*.51,w=2.76+j*.12,z=2.41+j*.08;
        press(a,j===3?IVORY:0xc1c9c8,mirror([[.48,y,z],[w,y+.48,1.98],[w+.11,y+.76,1.93],[.50,y+.25,z+.04]],s),.035,.16);
      }
    }else{
      press(a,BRASS,mirror([[2.40,3.41,2.61],[3.33,3.53,2.00],[3.74,4.88,1.79],[2.70,4.88,2.45]],s),.14,.28);
      for(let j=0;j<3;j++)trim(a,GOLD,[s*2.67,3.59+j*.39,2.64],[s*3.29,3.73+j*.36,2.16],.14);
    }
  }
  collar(a,k.shade,ch-.05,1.52,1.29);
  if(d){
    press(a,SLATE,[[-1.03,6.68,2.20],[-.69,3.61,2.84],[0,2.38,2.85],[.69,3.61,2.84],[1.03,6.68,2.20],[.47,7.35,1.86],[-.47,7.35,1.86]],.54,.66);
    inset(a,FLIGHT,[[-.24,5.22,3.09],[0,3.35,3.23],[.24,5.22,3.09],[.36,6.53,2.79],[-.36,6.53,2.79]]);
    back(a,k);wingPair(a);
  }else if(f){
    press(a,BLUE,[[-.85,4.87,2.58],[-.14,4.36,2.65],[.85,4.91,2.58],[.66,6.56,2.05],[0,6.89,1.92],[-.66,6.56,2.05]],.16,.39);
    press(a,RED,[[-.52,2.10,2.02],[0,1.51,1.82],[.52,2.10,2.02],[.35,2.52,2.20],[-.35,2.52,2.20]],.21,.29);
    back(a,k);
  }else{
    press(a,NIGHT,[[-2.38,5.32,2.36],[-2.10,3.42,2.54],[0,2.56,2.69],[2.05,3.42,2.54],[2.36,5.32,2.36],[.53,6.32,2.38],[-.57,6.32,2.38]],.42,.74);
    for(const s of signs){a.tube(IVORY,[-s*1.42,3.48,2.94],[s*1.53,5.62,2.87],.12,.13,10);for(const [x,y]of [[-1.41,3.48],[1.52,5.63]])a.ball(IVORY,[s*x,y,2.93],[.18,.17,.13]);}
    pirateSeal(a,0,4.48,3.15,1.24);back(a,k);
  }
}

function numberMark(a,s){
  // Outline strokes run across the actual sloping shoulder face, so the call sign turns with the arm.
  const guide=s<0?[
    [[-.89,-.74],[-.89,.84]], [[-.89,.84],[.31,.84]], [[-.89,.11],[.03,.11]]
  ]:[
    [[-.95,.77],[-.32,.79]],[[-.32,.79],[-.35,.08]],[[-.35,.08],[-.94,.08]],[[-.94,.08],[-.95,.77]],[[-.35,.08],[-.59,-.74]],
    [[.03,.52],[.42,.79]],[[.42,.79],[.39,-.74]]
  ];
  for(const [p,q]of guide){
    const point=([x,y])=>[s*1.03+x,y+.33,1.94-.08*Math.abs(x)];
    trim(a,RED,point(p),point(q),.18);
  }
}
function upper(a,k,s){
  const d=k.type==='delta',f=k.type==='formula',y=-k.arm;
  joint(a,0,1.09,2.79);
  a.hull(k.shade,[[y+.01,.81,.70],[y+.51,1.00,.94],[y+2.14,.96,1.02],[-1.02,1.12,.99],[-.42,.89,.85]],.61,20);
  press(a,k.base,mirror([[.03,y+.53,.81],[1.03,y+.83,.67],[1.12,-2.00,.70],[.47,-1.80,1.00],[-.69,-2.30,.94],[-.65,y+1.03,.84]],s),.13,.34);
  const pad=d?[[-1.55,-1.75,1.15],[.55,-2.52,1.65],[2.59,-2.11,1.17],[3.61,1.69,.54],[3.51,3.41,.10],[1.11,2.51,1.00],[-1.30,1.75,.98]]:f?[[-1.36,-1.36,1.25],[-.21,-1.78,1.70],[2.38,-1.40,1.53],[2.59,.83,1.36],[2.02,2.15,1.05],[.22,2.29,1.04],[-1.40,1.53,1.02]]:[[-1.42,-1.28,1.18],[-.03,-2.13,1.59],[2.41,-2.07,1.27],[2.91,-1.07,.99],[2.76,1.04,.90],[1.43,2.09,1.05],[-.37,1.88,1.14],[-1.42,1.32,1.04]];
  press(a,d?SLATE:f?WHITE:NIGHT,mirror(pad,s),d?.23:.37,3.20);
  if(d){
    press(a,SHALE,mirror([[.32,-1.88,1.79],[2.55,-1.77,1.32],[3.09,.26,.89],[2.45,.36,1.21],[1.78,-.67,1.62]],s),.08,.20);
    trim(a,BRASS,[s*2.46,.63,1.36],[s*3.14,2.26,.74],.19);
    press(a,GRAY,mirror([[-1.05,1.43,1.18],[.86,2.24,1.13],[3.22,3.17,.30],[2.62,2.40,.74],[.40,1.52,1.41]],s),.06,.25);
  }else if(f){
    // Opening fan blades are separated in depth and canted behind the shoulder casing.
    for(let j=0;j<3;j++){
      const z=-.37-j*.51;
      press(a,j?GOLD:0xf2c664,mirror([[1.03,.18,z],[2.47,.86,z],[3.54+j*.17,2.29+j*.18,z-.17],[3.03+j*.21,3.83-j*.34,z-.23],[1.71,1.75,z-.09]],s),.045,.155);
    }
    numberMark(a,s);
  }else{
    press(a,IVORY,mirror([[.06,-1.87,1.68],[2.32,-1.86,1.33],[2.70,-1.20,1.15],[2.46,-1.02,1.24],[.13,-1.49,1.78]],s),.04,.16);
    const pp=mirror([[.13,.37,1.89],[1.58,1.23,1.68],[1.95,1.08,1.57],[.35,.22,1.91]],s);
    inset(a,0x536171,pp);
  }
}
function forearm(a,k,s){
  const d=k.type==='delta',f=k.type==='formula',y=-k.fore;
  joint(a,0,.92,1.99);
  a.hull(STEEL,[[y+.73,.66,.65],[y+1.45,.78,.74],[-.54,.76,.80],[-.16,.72,.62]],.70,16);
  const rows=d?[[y+1.29,.95,1.03,.00],[y+1.78,1.44,1.35,-.04],[-2.36,1.28,1.33,-.15],[-.52,.92,.94,-.13]]:f?[[y+1.10,.82,.88,.03],[y+1.60,1.15,1.18,.00],[-2.29,1.26,1.23,-.04],[-.80,.90,.92,-.07]]:[[y+1.03,.94,.98,-.04],[y+1.83,1.25,1.19,-.04],[-1.67,1.28,1.37,-.04],[-.70,.91,.93,-.02]];
  a.hull(k.base,rows,d?.51:.69,20);
  if(d){
    press(a,GRAY,mirror([[-.61,-1.31,.89],[.39,-.82,.95],[1.28,-1.73,.77],[1.08,-3.99,.96],[.43,-4.52,1.17],[-.68,-3.53,1.29]],s),.13,.33);
    trim(a,SHALE,[s*.67,-1.66,1.20],[s*.45,-3.81,1.43],.12);
  }else if(f){
    for(let j=0;j<2;j++)trim(a,k.shade,[-.69,-1.60-j*.35,1.03],[.70,-1.64-j*.35,1.04],.09);
    a.cylinder(STEEL,[s*1.13,-2.89,.02],.51,.61,.39,SIDE,18);
  }else{
    press(a,NIGHT,mirror([[-.70,-1.14,1.04],[.28,-.58,.95],[1.38,-1.06,.77],[1.58,-3.69,.50],[.59,-4.64,1.10],[-.62,-3.80,1.26]],s),.23,.72);
    inset(a,WINE,mirror([[-.28,-1.57,1.37],[.57,-1.53,1.34],[.69,-3.26,1.30],[-.06,-3.68,1.48]],s));
    pin(a,GOLD,s*.18,-2.72,1.52,.19);
  }
  a.cylinder(DARK,[0,y+1.05,0],.75,.72,.66);
  // Fingers follow the weapon socket; a separately animated socket may be hidden for shield deployment.
  a.hull(STEEL,[[y-.70,.59,.68,.06],[y-.52,.88,.85,.07],[y+.52,.87,.73,.02],[y+.79,.65,.58]],.42,16);
  for(let j=0;j<3;j++)press(a,0x697580,[[j*.40-.62,y-.53,.75],[j*.40-.31,y-.53,.76],[j*.40-.33,y+.13,.84],[j*.40-.65,y+.14,.82]],.06,.20);
  a.ball(STEEL,[-s*.73,y+.08,.45],[.38,.57,.39]);
}
function thigh(a,k,s){
  const d=k.type==='delta',f=k.type==='formula',l=k.thigh;
  a.ball(STEEL,[0,-.22,0],[1.11,1.17,1.14]);
  a.hull(k.shade,[[-l+.19,1.03,.97],[-l+1.14,1.32,1.19],[-l*.51,1.51,1.48,-.12],[-1.25,1.37,1.39,-.13],[-.67,.95,1.00]],d?.58:.78,22);
  const side=d?1.58:f?1.43:1.55;
  const shape=[[-.98,-1.49,1.04],[.31,-.97,1.24],[side,-1.34,.68],[side-.04,-l*.51,.95],[.84,-l+.94,1.18],[-.68,-l+.72,1.16],[-1.12,-l*.52,1.23]];
  press(a,k.base,mirror(shape,s),d?.22:.30,.55);
  if(d)press(a,GRAY,mirror([[.81,-1.25,1.10],[1.47,-1.61,.83],[1.47,-3.93,1.03],[.85,-5.50,1.39]],s),.055,.21);
  if(f)trim(a,LINER,[s*.13,-2.04,1.56],[s*1.25,-2.15,1.19],.10);
  if(!f)inset(a,k.heavy,mirror([[.91,-l+1.07,1.14],[1.18,-l+1.45,.99],[1.28,-l+2.08,1.05],[1.00,-l+1.96,1.27]],s));
}
function shoe(a,k,y,s){
  const d=k.type==='delta',f=k.type==='formula',toe=d?4.04:f?3.22:3.72;
  const c=d?FLIGHT:f?RED:WINE;
  a.hull(c,[[y+.01,1.38,2.69,.51],[y+.15,1.51,2.86,.56],[y+.52,1.53,2.82,.56],[y+.85,1.29,2.47,.32]],.47,22);
  a.hull(k.base,[[y+.47,1.31,2.28,.02],[y+.80,1.54,2.48,-.04],[y+1.16,1.44,2.14,-.24],[y+1.71,1.05,1.42,-.41],[y+2.08,.76,.97,-.34]],.59,22);
  // Upper toe falls forward in a compound curve instead of a flat armored slipper.
  a.hull(d?SHALE:c,[[y+.08,1.02,.69,toe-.65],[y+.26,1.28,.80,toe-.73],[y+.57,1.39,1.02,toe-.92],[y+.88,1.23,.75,toe-1.09],[y+1.12,.91,.45,toe-1.26]],.55,20);
  joint(a,y+1.86,.80,2.13);
  trim(a,k.shade,[s*.14,y+1.47,1.25],[s*1.06,y+1.08,1.68],.10);
}
function shin(a,k,s){
  const d=k.type==='delta',f=k.type==='formula',y=-k.lower,ankle=y+2.29;
  joint(a,.02,.97,2.30);
  a.tube(STEEL,[0,-.28,-.18],[0,ankle+.10,-.20],.72,.89);
  const rows=[[ankle,1.21,1.14,-.08],[ankle+.55,1.59,1.52,-.18],[y*.60,1.83,d?2.16:1.83,-.41],[y*.38,1.66,1.85,-.42],[-2.04,1.31,1.30,-.17],[-.58,.92,.98,-.08]];
  a.hull(k.base,rows,d?.58:.75,24);
  const kneecap=d?[[0,1.57,1.16],[1.22,.24,1.46],[1.08,-1.33,1.68],[.14,-3.00,1.61],[-1.09,-1.52,1.66],[-1.15,.24,1.43]]:[[0,1.05,1.16],[.98,.57,1.37],[1.22,-.75,1.67],[.55,-2.30,1.69],[-.39,-2.42,1.66],[-1.14,-.77,1.67],[-.88,.58,1.37]];
  press(a,d?GRAY:f?k.light:NIGHT,kneecap,.28,.62);
  if(d)inset(a,GOLD,[[-.47,.37,1.77],[0,.82,1.62],[.47,.37,1.77],[.28,.10,1.91],[-.28,.10,1.91]]);
  if(!d&&!f){
    press(a,k.shade,[[-.40,-2.60,1.60],[.52,-2.61,1.57],[.47,ankle+.94,1.32],[0,ankle+.04,1.27],[-.41,ankle+1.00,1.35]],.14,.23);
  }else{
    press(a,d?SLATE:k.light,mirror([[-.82,-2.51,1.30],[.53,-2.35,1.48],[1.10,-3.81,1.30],[1.14,ankle+.50,1.00],[.39,ankle-.22,1.39],[-.66,ankle+.24,1.43]],s),.18,.30);
  }
  for(let j=0;j<(f?3:2);j++)a.box(f?BRASS:STEEL,[s*1.59,y*.44-j*.39,-.38],[.18,.16,.90],[.0,.0,s*.12]);
  if(d){
    rearJet(a,0,y*.61,-2.22,1.22);
    press(a,SHALE,mirror([[1.19,-3.21,.89],[1.48,-3.65,.63],[2.13,-7.13,.03],[2.13,-9.36,-.15],[1.76,-10.12,.48],[1.27,-8.29,.93]],s),.10,.58);
    press(a,GRAY,mirror([[1.35,-3.84,.82],[1.57,-5.13,.64],[1.87,-7.32,.45],[1.78,-7.64,.58],[1.43,-6.15,.87]],s),.055,.17);
    for(let j=0;j<3;j++)trim(a,DARK,[s*1.41,-7.06-j*.42,1.04],[s*1.86,-7.42-j*.41,.63],.14);
    press(a,FLIGHT,mirror([[.42,ankle+.25,1.50],[1.57,ankle+.95,.95],[1.68,ankle+.16,.87],[.68,ankle-.44,1.45]],s),.09,.22);
  }else if(f){
    press(a,k.shade,mirror([[1.21,-2.86,.97],[1.74,-3.26,.50],[1.74,-4.50,.38],[1.48,-5.70,.60],[1.17,-5.30,1.00]],s),.13,.35);
    for(let j=0;j<3;j++)trim(a,BRASS,[s*1.34,-3.32-j*.43,1.08],[s*1.67,-3.57-j*.43,.80],.14);
  }else{
    press(a,k.shade,mirror([[1.00,-2.91,1.13],[1.54,-3.14,.67],[1.85,-4.32,.49],[1.74,-6.56,.58],[1.32,-7.26,.97],[1.11,-6.20,1.18]],s),.10,.24);
    for(let j=0;j<2;j++)trim(a,BRASS,[s*1.32,-4.08-j*.51,1.06],[s*1.73,-4.48-j*.50,.72],.14);
    trim(a,0x5e6772,[s*.10,-3.30,1.83],[s*.09,ankle+.85,1.60],.09);
  }
  if(f)for(let j=0;j<2;j++)rearJet(a,s*.49,y*.51-j*.96,-1.95,.53);
  shoe(a,k,y,s);
}

// Rear-facing draw plane. A half-turn about Y preserves the winding and allows identical surface
// finishing on the rear castings seen under the normal follow camera.
function rearPlate(a,c,points,rise=.12,depth=.25){
  const face={skin:(color,rows,n,draw,...options)=>a.skin(color,rows,n,(row,u)=>{
    const [x,y,z]=draw(row,u);return [-x,y,-z];
  },...options)};
  press(face,c,points,rise,depth);
}
function backFinish(a,k,part,s){
  const d=k.type==='delta',f=k.type==='formula',y=-k.lower;
  if(part==='torso'&&d){
    for(const side of signs){
      rearPlate(a,SHALE,mirror([[2.36,3.80,4.04],[3.37,3.17,4.29],[8.64,14.95,7.88],[7.42,14.50,7.67],[3.47,8.59,5.63]],side),.14,.27);
      rearPlate(a,SLATE,mirror([[4.24,7.23,5.68],[5.38,7.91,6.10],[8.47,14.54,7.94],[7.39,14.17,7.69],[5.29,10.30,6.65]],side),.06,.20);
      rearPlate(a,0x435469,mirror([[3.21,4.86,4.85],[3.95,5.32,5.09],[4.85,7.67,5.92],[4.16,7.33,5.73]],side),.07,.12);
      rearPlate(a,BRASS,mirror([[4.12,7.81,5.96],[5.01,8.30,6.21],[5.10,8.55,6.35],[4.29,8.10,6.06]],side),.04,.12);
    }
  }else if(part==='vsbr'){
    for(const side of signs){
      const x=2.50*side;
      rearPlate(a,LINER,[[x-.46,1.02,2.61],[x+.55,1.37,2.60],[x+.49,3.21,2.37],[x-.34,4.45,2.11]],.13,.15);
      rearPlate(a,LINK,[[x-.35,4.73,1.58],[x+.29,5.07,1.53],[x+.30,7.79,1.40],[x-.23,8.29,1.36]],.08,.14);
      a.tube(STEEL,[x+side*.77,.39,-2.27],[x+side*.68,3.29,-2.20],.14,.11);
    }
  }else if(part==='thrusters'){
    for(const sx of signs)for(const sy of signs){
      const dx=sx*(sy>0?.64:.72),dy=sy*(sy>0?.77:.69),L=sy>0?15:13.5;
      const line=rows=>rows.map(([r,w,z])=>[dx*r-dy*w,dy*r+dx*w,z]);
      rearPlate(a,LINER,line([[4.43,-.67,.54],[5.22,-.88,.55],[L-3.41,-.84,.55],[L-3.83,.71,.58],[6.42,.69,.58]]),.13,.22);
      rearPlate(a,IVORY,line([[6.42,-.47,.68],[L-3.90,-.51,.66],[L-4.31,.55,.67],[7.02,.45,.70]]),.06,.12);
      rearPlate(a,GOLD,line([[L-4.19,-.72,.64],[L-3.74,-.74,.64],[L-3.60,.67,.67],[L-4.20,.64,.65]]),.05,.16);
    }
  }else if(part.startsWith('uArm')){
    const edge=d?2.92:f?2.44:2.56;
    rearPlate(a,k.shade,mirror([[.01,-1.46,1.88],[edge-.26,-1.38,1.99],[edge,.88,2.11],[edge-.43,1.46,2.10],[.25,1.03,2.08]],-s),.13,.22);
    rearPlate(a,d?SLATE:f?k.light:NIGHT,mirror([[.20,-1.06,2.08],[edge-.52,-.96,2.14],[edge-.20,.63,2.22],[.46,.67,2.22]],-s),.12,.14);
    if(!d)for(let j=0;j<2;j++)rearPlate(a,f?LINER:STEEL,mirror([[.52,-.60+j*.41,2.27],[1.80,-.51+j*.41,2.30],[1.75,-.39+j*.41,2.30],[.54,-.46+j*.41,2.28]],-s),.025,.06);
  }else if(part.startsWith('thigh')){
    rearPlate(a,k.base,mirror([[-.92,-1.78,1.19],[.33,-1.25,1.45],[1.10,-2.03,1.24],[1.02,-k.thigh*.64,1.41],[.50,-k.thigh+.91,1.21],[-.70,-k.thigh+1.15,1.18]],-s),.14,.24);
    for(const dx of [-.50,.47])a.tube(STEEL,[dx,-k.thigh+.72,-.83],[dx,-k.thigh-.17,-.74],.13,.12,10);
  }else if(part.startsWith('shin')){
    const ri=d?2.53:f?2.16:2.24;
    rearPlate(a,k.shade,mirror([[-1.09,-2.38,1.25],[.12,-1.72,1.39],[1.12,-2.49,1.39],[1.29,y*.47,ri-.33],[.86,y*.65,ri-.18],[-.67,y*.68,ri-.20],[-1.20,y*.48,ri-.34]],-s),.16,.27);
    rearPlate(a,k.base,mirror([[-.79,-2.46,1.45],[.07,-2.07,1.55],[.86,-2.54,1.51],[1.03,y*.43,ri-.10],[.08,y*.47,ri+.08],[-.86,y*.43,ri-.10]],-s),.13,.19);
    if(!d)for(let j=0;j<2;j++)rearPlate(a,STEEL,mirror([[-.62,y*.63-j*.33,ri-.05],[.64,y*.63-j*.33,ri-.05],[.57,y*.63-j*.33-.15,ri-.08],[-.55,y*.63-j*.33-.15,ri-.08]],-s),.03,.11);
    for(const dx of [-.60,.60])a.tube(LINK,[dx,y+1.76,-1.07],[dx,y+2.70,-1.34],.12,.11,10);
  }
}
function beamShield(a){
  // Shallow lens scalloped into interleaved luminous bands. Center emitter is carried along with this effect node.
  for(const s of signs)a.skin(0x8ac1f6,[[.001,.49],[.28,.50],[.67,.46],[.95,.30],[1,.19]],40,([r,x],u)=>{
    const q=TAU*u,w=1+.024*Math.cos(q*6);
    return [.26+s*(x-.17),Math.sin(q)*r*w*4.21,Math.cos(q)*r*w*3.91];
  },true,s>0,true);
  a.skin(0xafecff,[[.92,.39],[1.00,.25]],40,([r,x],u)=>[x,Math.sin(u*TAU)*r*4.23,Math.cos(u*TAU)*r*3.94],true,true,true);
  for(const [r,c]of [[1.35,0x89bbef],[2.58,0x9ad5f9],[3.77,0xbcdffa]]){
    a.skin(c,[[r,.865],[r+.055,.865]],48,([rad,x],u)=>[x-.08*(rad/4),Math.sin(u*TAU)*rad,Math.cos(u*TAU)*rad*.94],true,true,true);
  }
  a.cylinder(LINER,[.71,0,0],.95,.73,.32,SIDE,20);a.cylinder(BLUE,[.90,0,0],.56,.63,.12,SIDE,18);
}
function waveShield(a){
  const rows=[[-14.6,.015],[-12,.80],[-5.44,2.19],[-.10,2.91],[2.95,2.66],[4.55,1.55],[5.46,.61]];
  function panel(c,rows,offset,w=1){
    for(const s of signs)a.skin(c,rows,7,([y,z],u)=>[offset+(.73*(1-u**1.40)),y,s*z*w*u],false,s>0);
  }
  panel(SLATE,rows,.44);panel(FLIGHT,rows.map(([y,z])=>[y*.94-.24,z*.85]),.56);
  for(const s of signs){
    a.skin(SHALE,rows,1,([y,z],u)=>[.46-u*.59,y,s*z],false,s<0);
    a.skin(SHALE,rows,5,([y,z],u)=>[-.14-.24*(1-u),y,s*z*u],false,s<0);
  }
  a.tube(SHALE,[1.32,3.15,0],[1.31,-5.86,0],.18,.105,8);
  a.tube(GOLD,[1.33,-.89,0],[1.33,-2.24,0],.15,.045,6);
  a.tube(STEEL,[.72,-5.20,1.21],[2.44,-7.49,2.58],.52,.61);
  a.tube(DARK,[2.50,-7.49,2.45],[2.50,-7.49,4.10],.62,.53);
  a.cylinder(STEEL,[2.50,-7.49,3.90],.61,.59,.49,FACE,16);a.cylinder(DARK,[2.50,-7.49,4.18],.39,.40,.05,FACE,16);
}
function vsbr(a){
  a.tube(STEEL,[-2.93,-.19,-1.22],[2.93,-.19,-1.22],.49,.49);
  for(const s of signs){
    const x=s*2.50;
    a.cylinder(DARK,[x,.08,-1.17],.84,.83,.88,SIDE,20);
    a.hull(LINER,[[-1.61,.54,.62,-1.48,x],[-.94,.80,1.18,-1.41,x],[.20,.98,1.31,-1.22,x],[3.53,.77,1.05,-1.06,x],[5.25,.55,.84,-.91,x]],.43,20);
    press(a,IVORY,[[x-.60,.40,-.04],[x-.60,3.96,-.08],[x-.46,7.58,-.08],[x+.33,8.71,-.16],[x+.54,2.66,.08],[x+.72,1.25,.03]],.15,.73);
    a.hull(IVORY,[[3.84,.54,.64,-.80,x],[4.28,.68,.74,-.76,x],[8.89,.53,.62,-.68,x],[9.56,.40,.57,-.58,x]],.48,14);
    a.tube(STEEL,[x+s*.72,.83,-1.34],[x+s*.56,6.18,-.99],.16,.17,12);
    a.cylinder(DARK,[x,9.99,-.96],.43,.51,.98,undefined,16);
    a.cylinder(0x84dca0,[x,10.50,-1.00],.26,.25,.055,undefined,16,true);
    a.box(BLUE,[x,3.56,-.01],[.41,1.75,.33]);
    for(let j=0;j<2;j++)a.box(GOLD,[x,.75+j*.38,.22],[.63,.12,.09]);
  }
}
function booms(a){
  a.cylinder(DARK,[0,0,-.19],1.74,1.88,1.43,FACE,24);a.ring(LINK,[0,0,-.91],1.43,.16);
  for(const sx of signs)for(const up of signs){
    const dx=sx*(up>0?.64:.72),dy=up*(up>0?.77:.69),L=up>0?15:13.5;
    // Local extrusion follows a diagonal mast. The vernier bell has its own skirt, throat and central nozzle.
    const v=(d,w,z)=>[dx*d-dy*w,dy*d+dx*w,z];
    const shell=(c,span,depth=.34)=>press(a,c,span.map(([d,w,z])=>v(d,w,z)),.095,depth);
    a.tube(STEEL,v(1.4,0,-.12),v(5.27,0,-.12),.57,.63,14);
    shell(NIGHT,[[1.23,-.47,.50],[2.05,-1.06,.54],[5.01,-.84,.64],[5.45,.42,.55],[3.76,1.01,.51],[1.18,.51,.55]],.87);
    shell(IVORY,[[4.03,-.58,.49],[5.08,-.91,.74],[L-3.11,-1.03,.69],[L-1.41,-.68,.56],[L-1.60,.74,.55],[L-3.96,1.01,.61],[4.62,.64,.57]],.99);
    shell(LINER,[[5.05,.40,.69],[L-4.07,.76,.71],[L-3.52,.45,.81],[5.48,.16,.78]],.16);
    shell(GOLD,[[L-4.10,-.87,.80],[L-3.66,-.96,.77],[L-3.66,.80,.78],[L-4.07,.90,.78]],.07);
    a.tube(STEEL,v(L-2.83,0,-.02),v(L-.45,0,-.02),.70,1.18,20);
    a.tube(DARK,v(L-.79,0,-.02),v(L+.06,0,-.02),1.15,1.24,20);
    a.tube(0x85513a,v(L+.03,0,-.02),v(L+.10,0,-.02),.87,.86,18);
    a.tube(DARK,v(L+.084,0,-.02),v(L+.115,0,-.02),.57,.56,16);
  }
}
function cloak(a){
  // Three overlapping fabric panels. Each fold has a separate grain direction and an asymmetric torn hem.
  for(const [panel,left,right,len,z0]of [[0,-1.02,1.05,11.14,-1.24],[1,-1.20,-.02,8.88,-1.06],[2,.01,1.29,9.97,-1.19]]){
    const hem=[0,.65,.18,1.45,.20,1.77,.45,1.15,.08,1.37,.24,.92,.08];
    for(const s of signs)a.skin(panel===0?0x45474b:panel===1?0x53565a:0x4b4e53,[0,.11,.26,.44,.65,.82,1],36,(t,u)=>{
      const f=left+(right-left)*u,h=u*(hem.length-1),idx=Math.floor(h),split=hem[idx]+(hem[Math.min(idx+1,hem.length-1)]-hem[idx])*(h-idx);
      const x=f*(3.92+t*2.89)+Math.sin(t*3.1+panel*.54)*t*.50;
      const skirt=Math.sin(f*11.2+panel*.40+t*.65)*(.21+.48*t);
      return [x,2.14-len*t+split*t**5+Math.abs(f)*.49,z0+t*(-2.09)+f*f*(1.19+.23*t)+skirt+s*.025];
    },false,s>0);
  }
}

export function buildSpecialists(T,def,id){
  const k=specs[id];if(!k)return null;
  const prev=cache.get(def);if(prev)return prev;
  const result={},scale=def.scale*(def.R||1);
  for(const part of Object.keys(def.parts)){
    const a=casting(T,scale),s=part.endsWith('R')?-1:1;
    if(part==='hips')pelvis(a,k);
    else if(part==='torso')torso(a,k);
    else if(part==='head')gundamFace(a,k);
    else if(part.startsWith('uArm'))upper(a,k,s);
    else if(part.startsWith('fArm'))forearm(a,k,s);
    else if(part.startsWith('thigh'))thigh(a,k,s);
    else if(part.startsWith('shin'))shin(a,k,s);
    else if(part==='handL'){if(k.type==='formula')beamShield(a);if(k.type==='delta')waveShield(a);}
    else if(part==='vsbr')vsbr(a);
    else if(part==='thrusters')booms(a);
    else if(part==='mantle')cloak(a);
    backFinish(a,k,part,s);result[part]=a.end();
  }
  cache.set(def,result);return result;
}

export function specialistsGear(T,id,part){
  if(!specs[id])return null;
  const a=casting(T,.10),k=specs[id],f=k.type==='formula',d=k.type==='delta';
  if(part==='hilt'||part==='zanberHilt'||part==='saberHilt'){
    const top=part==='zanberHilt'?3.64:2.87;
    a.cylinder(STEEL,[0,0,.45],.43,.53,3.08,FACE,16);
    for(let j=0;j<4;j++)a.cylinder(DARK,[0,0,-.80+j*.48],.53,.53,.13,FACE,16);
    a.cylinder(k.shade,[0,0,top-.64],.71,.55,1.27,FACE,18);a.cylinder(DARK,[0,0,top+.03],.47,.47,.08,FACE,16);
    if(part==='zanberHilt'){
      const c=GOLD;a.tube(c,[-.29,.11,2.20],[-1.49,.15,2.70],.20,.13);a.tube(c,[-1.49,.15,2.70],[-1.82,.23,-.23],.14,.16);a.tube(c,[-1.82,.23,-.23],[-.32,.02,-1.01],.16,.23);
    }
  }else if(part==='rifle'||part==='buster'||part==='launcher'){
    const heavy=part==='launcher',buster=part==='buster',end=heavy?12.93:d?14.94:buster?6.94:13.94,body=heavy?7.28:d?5.15:buster?3.82:4.27,w=heavy?1.60:d?.90:.77;
    const barrel=(c,y,z,ra,rb,len)=>a.cylinder(c,[0,y,z],ra,rb,len,FACE,heavy?24:18);
    barrel(heavy?NIGHT:STEEL,.47,(body-1.82)*.47,w*1.05,w,body+3.78);
    a.box(DARK,[0,-1.05,.44],[w*1.25,2.60,1.24],[.17,0,0]);
    a.box(heavy?STEEL:DARK,[0,.16,body*.43],[w*1.95,1.14,body+2.07]);
    barrel(heavy?STEEL:LINK,heavy?1:.5,(body+end)*.50,w*.43,w*.65,end-body);
    barrel(heavy?BLUE:DARK,heavy?1:.50,end-.69,w*.80,w*.74,1.45);barrel(DARK,heavy?1:.50,end+.055,w*.48,w*.54,.10);
    if(heavy){barrel(0x92e6b4,1,end+.11,w*.39,w*.41,.09);barrel(NIGHT,.45,-5.72,1.87,1.55,8.74);barrel(STEEL,.43,-10.17,1.98,1.93,1.34);}
    a.tube(STEEL,[0,1.13,-.60],[0,1.60,1.43],.30,.27);
    a.cylinder(DARK,[0,1.58,1.42],.47,.45,3.37,FACE,16);a.cylinder(0x91d9b7,[0,1.58,3.12],.31,.31,.08,FACE,16,true);
    for(let j=0;j<3;j++)a.box(heavy?BRASS:LINK,[0,1.18,body*.43+j*.57],[w*1.38,.14,.17]);
    if(buster){a.cylinder(BRASS,[0,-.03,1.02],1.07,1.07,w*2.32,SIDE,12);a.cylinder(STEEL,[0,-.03,1.02],.57,.57,w*2.39,SIDE,12);}
  }else if(part==='whipHead'){
    a.ball(STEEL,[0,0,0],[1.20,1.19,1.61]);a.ring(BRASS,[0,0,.55],1.12,.12);
    for(let j=0;j<3;j++){const q=TAU*j/3,rad=(r,z)=>[Math.sin(q)*r,Math.cos(q)*r,z];a.tube(NIGHT,rad(.75,.70),rad(1.12,2.02),.36,.24,9);a.tube(LINK,rad(1.12,2.02),rad(.93,3.33),.25,.05,9);}
  }else if(part==='whipLink'){
    a.ring(STEEL,[0,0,.47],.38,.16,[Math.PI/2,0,0]);a.tube(DARK,[0,0,.43],[0,0,1.61],.28,.23,10);
  }else if(part==='shieldPanel'){
    for(const s of signs)a.skin(NIGHT,[[-5.94,.54],[-3.94,2.25],[.93,3.12],[4.92,2.18]],14,([y,w],u)=>[.30*s+.25*(1-(u*2-1)**2),y,w*(u*2-1)-.23],false,s>0);
    for(const s of signs)a.tube(0x85bced,[.33,-5.58,s*.65],[.31,-3.22,s*2.26],.12,.12);
  }else{return null;}
  return a.end();
}
