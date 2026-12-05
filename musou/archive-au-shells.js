// Articulated combat interpretations of the archive exhibits. All dimensions
// are in the native RX rig's design units; the front of a suit is +Z.
const steel = 0x596573, edge = 0xa9b3ba, graphite = 0x242a34, slit = 0x111924;
const white = 0xe5e8e8, blue = 0x24458c, gold = 0xe0ae47, red = 0xb94143;
const configurations = {
  'deathscythe-hell':  [0x343641,0x252932,0x59606a,0x47424c,0xc2c5cc,0x8efe96],
  'astray-red-frame': [white,0x352f34,0xc63740,0xc63740,white,0x83f79a],
  aerial:             [white,0x294b93,0x3d4352,0xc64947,white,0x74efac],
  'wing-zero-ew':     [white,blue,0x404b5b,red,white,0x79ffb9],
  'aile-strike':      [white,0x253e74,0x535b69,0xb93848,white,0xfcdf58],
  'heavyarms-kai-ew': [0xb8c6ca,0x30566a,0x44525b,0x284f63,0x304857,0x64ec9a],
  vidar:              [0x546eaa,0x475d9e,0x353443,0x424056,0x5069a1,0xf179b2],
  'infinite-justice': [0xad354c,0x873247,0x8b949f,0x712438,0xeddddd,0x80f9a4],
};
export const AU_FRAME_IDS = new Set(Object.keys(configurations));
export const lacquer = {steel,edge,graphite,slit,white,blue,gold,red};
export function paintFor(id) {
  const [armor,chest,frame,trim,shoulder,eyes]=configurations[id];
  return {armor,chest,frame,trim,shoulder,eyes};
}

// A faceted casting with planar faces and independently shaded chamfers.
export function shell(a,color,rings,cut=.27){
  const lo=rings[0],hi=rings[rings.length-1], cap=r=>[r[0],.003,.003,r[3],r[4]];
  const profile=[cap(lo),...rings,cap(hi)];
  const k=1-cut,corners=[[-k,1],[k,1],[1,k],[1,-k],[k,-1],[-k,-1],[-1,-k],[-1,k]];
  for(let i=0;i<8;i++) a.skin(color,profile,1,([y,w,d,z=0,x=0],u)=>{
    const [dx,dz]=corners[(i+u)%8];return [x+w*dx,y,z+d*dz];
  });
}
export function panel(a,color,pts,depth=.18,lit=false){a.plate(color,pts,depth,.08,lit);}
export function mirrored(a,color,s,pts,depth=.18,lit=false) {
  const out=pts.map(([x,y,z])=>[x*s,y,z]);
  panel(a,color,s<0?out.reverse():out,depth,lit);
}
// A tapered ridge gives wings, blades and armor flanges two distinct faces.
export function foil(a,color,tone,s,root,elbow,tip,heel,depth=.22,lit=false){
  const ridge=[(elbow[0]+heel[0])*.5,(elbow[1]+heel[1])*.5,(elbow[2]+heel[2])*.5+.26];
  mirrored(a,color,s,[root,elbow,tip,ridge],depth,lit);
  mirrored(a,tone,s,[root,ridge,tip,heel],depth,lit);
}
const axle=[0,0,Math.PI/2],facing=[Math.PI/2,0,0];
function shellPanelSensor(a,s,points,glow){
  mirrored(a,0x191e30,s,points,.09);
  const [x,y,z]=points[0];mirrored(a,glow,s,[[x+.08,y-.01,z+.04],[x+.20,y+.06,z+.04],[x+.64,y-.11,z+.08],[x+.41,y-.11,z+.08]],.015,true);
}
function head(a,id,p){
  const split=id==='astray-red-frame', dark=id==='deathscythe-hell', narrow=id==='vidar', airy=id==='aerial';
  a.cylinder(p.frame,[0,-.04,.03],.65,.84,1.15);
  const mask=split?white:(dark?0xc9ced2:p.armor),helmet=narrow?p.chest:dark?0x555966:split?white:p.armor;
  shell(a,helmet,[[.42,.95,1.12,-.21],[1.23,1.48,1.29,-.20],[2.65,1.60,1.29,-.18],[3.28,1.19,1.04,-.12],[3.50,.61,.70,-.06]],.47);
  panel(a,slit,[[-1.22,2.32,1.17],[-.88,1.57,1.42],[0,1.34,1.53],[.88,1.57,1.42],[1.22,2.32,1.17],[0,2.78,1.59]],.26);
  for(const s of [-1,1]){
    mirrored(a,p.eyes,s,[[.17,2.15,1.60],[1.12,2.32,1.35],[.89,1.95,1.44],[.24,1.80,1.61]],.07,true);
    mirrored(a,mask,s,[[.05,1.86,1.67],[.47,1.67,1.68],[.84,1.59,1.42],[.61,.83,1.52],[.21,.61,1.73]],.37);
    mirrored(a,helmet,s,[[.07,2.49,1.60],[1.27,2.66,1.25],[1.44,2.28,1.07],[.29,2.22,1.67]],.25);
    mirrored(a,helmet,s,[[1.12,2.41,.87],[1.55,2.71,.51],[1.70,1.26,.68],[1.40,.31,1.01],[1.04,.77,1.32]],.93);
    a.cylinder(steel,[s*1.42,1.68,-.31],.70,.71,.42,axle,12);
    if(split||narrow) mirrored(a,p.frame,s,[[.79,.92,1.43],[1.33,1.92,1.18],[1.41,2.50,.87],[1.54,1.23,.81],[1.02,.37,1.11]],.14);
    const antenna=narrow?[2.45,4.85,-1.34]:airy?[3.46,4.35,.35]:dark?[2.7,4.84,.12]:[3.16,4.28,.56];
    const vfin=split?red:airy||narrow?helmet:gold;
    foil(a,vfin,vfin,s,[.09,2.62,1.70],[.67,3.38,1.56],antenna,[.52,2.47,1.63],.12);
    if(airy||split||id==='infinite-justice')foil(a,helmet,edge,s,[.28,2.87,1.05],[.77,3.43,.78],[2.48,4.92,-.62],[.77,2.8,1.2],.13);
    a.cylinder(graphite,[s*.99,2.77,.99],.16,.17,.61,facing,10);
  }
  panel(a,narrow?graphite:red,[[-.38,1.08,1.70],[.38,1.08,1.70],[.27,.33,1.44],[0,.22,1.46],[-.27,.33,1.44]],.32);
  shell(a,id==='aerial'?0x242932:p.trim,[[2.46,.26,.29,1.38],[2.76,.44,.37,1.40],[3.47,.39,.49,1.12],[3.67,.28,.37,.72]]);
  a.box(p.eyes,[0,3.29,1.58],[.44,.28,.06],[-.26,0,0]);
}
function trunk(a,id,p){
  const slim=id==='vidar',heavy=id==='heavyarms-kai-ew',wing=id==='wing-zero-ew',airy=id==='aerial',redFrame=id==='astray-red-frame';
  shell(a,p.frame,[[-.58,1.55,1.35],[.18,2.15,1.52],[2.71,2.30,1.63],[3.5,2.0,1.60]]);
  for(const s of [-1,1]){
    a.tube(edge,[s*1.18,-.10,1.23],[s*1.46,2.60,1.33],.17,.20,12);
    if(slim||redFrame){a.tube(p.frame,[s*1.06,-.06,1.57],[s*1.47,1.67,1.61],.29,.26,12);}
  }
  shell(a,p.chest,[[2.1,2.23,1.53],[3.44,3.52,2.02],[5.48,4.0,2.14],[6.72,3.49,1.70],[7.02,2.36,1.25]]);
  shell(a,steel,[[6.69,1.48,1.12],[6.90,1.53,1.16],[7.15,1.10,1.00]]);
  if(!slim&&!redFrame) shell(a,id==='aerial'?graphite:p.trim,[[.0,1.88,1.61],[.67,2.18,1.76],[1.85,2.12,1.79],[2.48,1.9,1.45]],.32);
  for(const s of [-1,1]){
    mirrored(a,redFrame?white:p.chest,s,[[.59,6.33,1.80],[2.55,6.88,1.38],[4.35,6.08,.81],[3.95,4.29,1.78],[2.44,3.60,2.16],[.76,4.17,2.34]],.52);
    if(!airy&&!heavy){
      mirrored(a,graphite,s,[[1.12,5.82,2.16],[3.38,6.26,1.60],[3.15,4.90,2.03],[1.14,4.48,2.34]],.12);
      const grille=wing||id==='aile-strike'||id==='deathscythe-hell'?gold:steel;
      for(let i=0;i<3;i++){const y=4.72+i*.35;mirrored(a,grille,s,[[1.25,y,2.44-i*.065],[3.14,y+.42,2.03-i*.065],[3.19,y+.56,1.99-i*.065],[1.25,y+.16,2.42-i*.065]],.08);}
    }
    if(airy){
      shellPanelSensor(a,s,[[.58,5.66,2.26],[1.36,6.57,1.89],[3.14,6.62,1.54],[2.21,5.42,2.12]],0xef6864);
      mirrored(a,white,s,[[2.69,6.81,1.39],[4.34,5.98,.94],[3.70,4.81,1.83],[2.21,4.36,2.31]],.26);
    }
    if(heavy)for(const x of [1.40,2.72]){a.cylinder(slit,[s*x,5.02,2.11],.64,.65,.54,facing,14);for(let n=0;n<5;n++){
      const q=n*2*Math.PI/5;a.cylinder(edge,[s*x+.33*Math.cos(q),5.02+.33*Math.sin(q),2.41],.14,.14,.21,facing,9);
    }}
  }
  if(wing){a.cylinder(steel,[0,5.13,2.31],.91,.97,.32,facing,18);a.ball(0x72e9bc,[0,5.13,2.52],[.69,.69,.20],true);}
  else if(!heavy)panel(a,redFrame?graphite:p.chest,[[-1.06,5.9,2.08],[1.06,5.9,2.08],[.81,3.54,2.42],[0,2.72,2.12],[-.81,3.54,2.42]],.40);
  shell(a,graphite,[[2.35,1.80,1.00,-2.02],[3.30,2.28,1.38,-2.20],[6.58,1.99,1.17,-2.07],[6.91,1.24,1.00,-2.01]]);
  for(const s of [-1,1]){
    a.cylinder(steel,[s*1.03,2.60,-2.97],.49,.76,1.10,[.23,0,0],16);
    a.cylinder(slit,[s*1.03,2.05,-3.10],.60,.60,.10,[.23,0,0],16);
  }
}
function hip(a,id,p){
  shell(a,p.frame,[[-1.82,2.19,1.48],[-.61,3.08,1.63],[1.44,2.87,1.52],[1.84,2.22,1.34]]);
  for(const s of [-1,1]){
    mirrored(a,p.armor,s,[[.62,.96,1.63],[2.65,.99,1.46],[3.17,-.15,1.62],[2.82,-2.82,2.04],[.88,-2.40,2.26]],.61);
    mirrored(a,id==='astray-red-frame'?red:p.frame,s,[[.91,-1.66,2.10],[2.66,-2.02,1.89],[2.58,-2.29,1.95],[.94,-1.97,2.17]],.14);
    shell(a,p.armor,[[-2.56,.39,.74,0,s*3.08],[-1.22,.72,1.31,0,s*3.28],[.93,.71,1.27,0,s*3.08]]);
  }
  panel(a,p.trim,[[-.83,1.14,1.88],[.83,1.14,1.88],[.66,-1.48,2.04],[0,-2.12,1.95],[-.66,-1.48,2.04]],.42);
}
function upperArm(a,id,p,s){
  const slim=id==='vidar', bulky=id==='heavyarms-kai-ew';
  a.ball(p.frame,[0,.12,0],[1.49,1.39,1.38]);
  shell(a,p.frame,[[-5.52,.81,.82],[-5.02,1.01,1.0],[-1.33,1.05,1.02],[-.73,.85,.85]]);
  shell(a,p.armor,[[-4.80,.82,.95],[-4.33,1.12,1.12],[-2.38,1.16,1.20],[-1.72,.89,1.0]],.3);
  shell(a,p.shoulder,[[-1.52,1.41,1.53,0,.30*s],[-.93,1.89,1.85,0,.47*s],[.91,2.05,1.94,0,.25*s],[1.71,1.46,1.63,0,.23*s],[2.06,.77,1.18,0,.10*s]],.32);
  if(id==='deathscythe-hell'||slim||id==='infinite-justice'){
    foil(a,p.shoulder,slim?0x414e83:p.chest,s,[.46,1.38,1.30],[1.77,1.81,.62],[slim?3.7:3.25,slim?2.83:2.19,-1.15],[2.33,-1.62,.15],.88);
  }else if(!bulky){
    mirrored(a,id==='astray-red-frame'?red:p.shoulder,s,[[.04,1.34,1.72],[1.55,1.22,1.43],[2.17,.58,1.14],[1.73,-1.14,1.69],[.12,-.69,1.90]],.35);
  }
  if(id==='aerial')shellPanelSensor(a,s,[[.22,.57,1.92],[1.32,1.05,1.75],[1.78,.55,1.57],[.85,-.17,1.95]],0xf2696b);
  if(bulky){a.box(graphite,[0,.45,1.87],[2.8,2.13,.32]);for(const x of [-.79,0,.79])for(const y of [.10,.90])a.ball(0xba7862,[x,y,2.03],[.31,.31,.27]);}
}
function forearm(a,id,p,s){
  a.cylinder(p.frame,[0,.06,0],.96,1.02,2.47,axle,16);
  a.cylinder(steel,[s*1.26,.06,0],.61,.65,.13,axle,12);
  shell(a,p.frame,[[-5.3,.72,.78],[-4.15,.98,.93],[-1.08,.91,1.05],[-.48,.71,.84]]);
  shell(a,p.armor,[[-4.91,.88,.99,.10],[-4.41,1.11,1.30,.16],[-1.70,1.32,1.34,.02],[-.83,.95,1.04,-.08]]);
  mirrored(a,id==='astray-red-frame'?p.frame:p.armor,s,[[.18,-1.31,1.39],[1.16,-1.01,.98],[1.41,-3.17,.94],[1.04,-4.63,1.17],[.24,-4.16,1.49]],.20);
  if(id==='vidar')for(let i=0;i<2;i++)mirrored(a,graphite,s,[[.39,-1.71-i*.91,1.42],[1.12,-1.92-i*.91,1.21],[.99,-2.17-i*.91,1.25],[.26,-1.96-i*.91,1.49]],.12);
}
function hand(a,p,s){
  shell(a,p.frame,[[-.83,.78,.57,.04],[-.48,.98,.79,.10],[.69,.91,.79],[.97,.69,.66]],.30);
  for(let i=0;i<4;i++){const x=(i-1.5)*.40;a.box(steel,[x,.01,.69],[.32,.62,.40],[.12,0,0]);a.box(p.frame,[x,-.48,.58],[.33,.44,.46]);}
  a.tube(p.frame,[s*.79,.50,.39],[s*1.05,-.22,.75],.31,.27,8);
}
function leg(a,part,id,p,s){
  const bulky=id==='heavyarms-kai-ew',aerial=id==='aerial',slim=id==='vidar',redFrame=id==='astray-red-frame';
  if(part==='thigh'){
    a.ball(p.frame,[0,-.16,0],[1.44,1.36,1.40]);
    a.tube(p.frame,[0,-.50,0],[0,-7.46,0],1.13,1.05,12);
    const width=aerial?2.30:slim?1.48:1.72;
    shell(a,p.armor,[[-6.81,1.08,1.21,.11],[-5.35,width*.94,1.62,.02],[-2.53,width,1.75,-.22],[-1.22,width*.78,1.41,-.16]],.42);
    if(aerial)shellPanelSensor(a,s,[[.16,-2.41,1.58],[1.38,-2.23,1.27],[1.12,-4.56,1.51],[.24,-5.29,1.55]],0xfa6169);
    if(redFrame||slim)mirrored(a,p.frame,s,[[.15,-2.22,1.64],[.67,-2.31,1.55],[.70,-5.21,1.59],[.40,-6.50,1.45],[.20,-5.72,1.55]],.13);
    return;
  }
  a.cylinder(p.frame,[0,0,0],1.06,1.11,2.76,axle,14);
  a.cylinder(steel,[s*1.4,0,0],.73,.71,.14,axle,16);
  a.tube(p.frame,[0,-1.25,0],[0,-9.59,0],.96,1.01,12);
  const width=bulky?2.19:slim?1.53:1.87;
  shell(a,p.armor,[[-8.74,1.06,1.04,-.10],[-7.83,width*.77,1.45,-.28],[-5.62,width,2.12,-.49],[-2.54,width*.9,1.84,-.26],[-.73,1.14,1.24,.05]],.38);
  panel(a,redFrame?p.frame:p.armor,[[-1.19,1.06,1.01],[0,1.55,1.32],[1.19,1.06,1.01],[1.24,-1.02,1.55],[.57,-3.31,1.71],[0,-3.85,1.67],[-1.08,-1.29,1.63]],.42);
  mirrored(a,p.armor,s,[[.23,-3.98,1.61],[1.31,-2.39,1.36],[1.58,-5.03,1.23],[.75,-7.89,1.21],[.28,-8.27,1.02]],.25);
  a.tube(edge,[s*.68,-6.39,-1.48],[s*.51,-9.32,-.75],.21,.18,12);
  if(bulky){a.box(graphite,[s*1.73,-4.82,.17],[.66,3.68,2.37]);for(const j of [-1,0,1])for(const z of [-.55,.55])a.cylinder(0xb87761,[s*2.09,-4.79+j*.91,z],.29,.31,.18,axle,10);}
}
function foot(a,id,p){
  shell(a,graphite,[[-2.19,1.35,2.16,1.04],[-1.92,1.58,2.45,1.11],[-1.57,1.58,2.42,1.11]]);
  shell(a,p.trim,[[-1.72,1.53,2.40,1.13],[-1.20,1.54,2.32,1.07],[-.86,1.11,1.79,1.01]],.42);
  shell(a,p.armor,[[-1.18,1.31,1.69,.39],[-.42,1.39,1.58,.34],[.63,1.13,1.06,-.11],[1.11,.78,.86,-.12]],.31);
  if(id==='vidar')panel(a,edge,[[-.42,-1.25,2.75],[0,-.61,3.04],[.42,-1.25,2.75],[.17,-1.66,4.03],[-.17,-1.66,4.03]],.24);
}
// The outer plate edges project past the pressure shell. Their return flanges,
// panel gaps and fasteners remain visible under diffuse hangar or outdoor light.
function finishShell(a,part,id,p,s){
  const astray=id==='astray-red-frame',aerial=id==='aerial',vidar=id==='vidar',heavy=id==='heavyarms-kai-ew';
  const justice=id==='infinite-justice',wing=id==='wing-zero-ew',death=id==='deathscythe-hell';
  if(part==='head'){
    for(const side of [-1,1]){
      if(vidar||death||astray)mirrored(a,astray?red:graphite,side,[[.25,1.44,1.73],[.84,1.59,1.54],[.73,1.07,1.72],[.27,.68,1.86]],.13);
      else for(const y of [1.08,1.29])mirrored(a,graphite,side,[[.26,y,1.82],[.64,y+.08,1.70],[.61,y+.16,1.70],[.28,y+.08,1.82]],.05);
    }
    return;
  }
  if(part==='torso'){
    for(const side of [-1,1]){
      // Collar armor frames the head above the split clavicle blocks.
      mirrored(a,astray?red:justice?white:p.chest,side,[[.88,6.65,1.58],[1.60,7.48,.85],[3.12,7.26,.04],[3.54,6.84,.79],[2.01,6.83,1.51]],.83);
      if(astray){
        mirrored(a,red,side,[[1.79,6.66,1.59],[3.48,6.70,1.09],[4.25,6.05,.20],[3.85,4.60,1.39],[2.98,5.01,1.95]],.49);
        mirrored(a,graphite,side,[[.56,6.00,2.04],[2.85,6.26,1.80],[3.75,5.28,1.66],[2.88,4.04,2.33],[.57,4.00,2.58]],.51);
      }
      if(wing||death||aerial||justice){
        mirrored(a,death?0x717683:aerial?0x345ca4:p.chest,side,[[.65,4.30,2.47],[2.76,4.60,2.06],[3.85,5.08,1.71],[3.39,3.80,2.12],[1.47,2.99,2.31],[.81,3.27,2.49]],.32);
      }
      for(const j of [0,1]){
        const y=.47+j*.68;
        a.tube(astray?edge:graphite,[side*.38,y-.09,1.89],[side*1.91,y+.18,1.65],.066,.057,6);
      }
      a.cylinder(edge,[side*3.05,4.05,2.04],.12,.12,.11,facing,9);
      a.box(white,[side*2.64,6.41,1.76],[.53,.095,.077],[0,side*.16,0]);
    }
    if(justice){a.cylinder(steel,[0,5.33,2.43],.51,.59,.32,facing,10);a.cylinder(0x56ee9c,[0,5.33,2.65],.31,.33,.09,facing,10,true);}
    return;
  }
  if(part.startsWith('uArm')){
    const c=wing?0x41649a:heavy?p.chest:p.shoulder;
    mirrored(a,c,s,[[.18,1.63,1.89],[1.76,1.97,1.21],[2.60,1.05,.82],[2.57,-.17,.95],[1.46,-1.12,1.71],[.23,-.77,2.10]],.55);
    if(wing||justice||vidar||death){
      const tip=death?[3.70,3.91,-.92]:vidar?[3.84,3.19,-1.05]:justice?[4.61,3.79,-.62]:[3.44,1.53,-2.46];
      foil(a,death?0xe0e0df:justice?white:p.armor,vidar?0x465986:0x9ca9b2,s,[.43,1.83,.91],[1.98,2.38,.58],tip,[1.61,-.48,.44],.46);
    }
    mirrored(a,graphite,s,[[.43,-.33,2.03],[1.68,-.10,1.73],[1.98,.19,1.55],[1.78,-.43,1.70],[.51,-.65,2.05]],.15);
    for(const j of [0,1])a.box(j?edge:white,[s*(.61+.43*j),.84,1.99-.09*j],[.32,.105,.11]);
    a.cylinder(steel,[s*(heavy?2.15:1.99),.17,-.24],.58,.58,.22,axle,14);
    a.cylinder(graphite,[s*(heavy?2.27:2.11),.17,-.24],.33,.36,.10,axle,12);
    return;
  }
  if(part.startsWith('fArm')){
    mirrored(a,p.armor,s,[[-.70,-.90,1.23],[.48,-.69,1.37],[1.22,-1.69,1.31],[1.04,-3.99,1.39],[.44,-4.65,1.63],[-.54,-4.18,1.65]],.28);
    mirrored(a,astray?red:graphite,s,[[-.40,-3.88,1.72],[.45,-4.15,1.75],[1.01,-3.77,1.58],[.62,-4.37,1.73],[-.32,-4.14,1.75]],.12);
    return;
  }
  if(part.startsWith('thigh')){
    mirrored(a,p.armor,s,[[.31,-1.69,1.56],[1.08,-2.09,1.67],[1.48,-3.64,1.60],[1.11,-5.58,1.51],[.39,-6.54,1.43],[-.38,-6.09,1.59],[-.25,-3.32,1.83]],.32);
    mirrored(a,astray?p.frame:edge,s,[[.53,-5.51,1.71],[1.28,-4.51,1.68],[1.16,-5.05,1.65],[.47,-5.94,1.63]],.12);
    return;
  }
  if(part.startsWith('shin')){
    mirrored(a,p.armor,s,[[.12,1.09,1.56],[1.00,.83,1.49],[1.38,-.63,1.74],[.90,-1.81,1.95],[.37,-2.53,2.10],[-.54,-1.80,2.01],[-.75,-.12,1.83]],.40);
    mirrored(a,astray?p.frame:graphite,s,[[-.32,-2.64,1.99],[.35,-2.87,2.10],[.95,-2.17,2.00],[.76,-2.85,2.05],[.23,-3.40,2.08],[-.29,-3.06,1.98]],.20);
    mirrored(a,p.armor,s,[[.15,-3.61,2.00],[1.20,-2.78,1.84],[1.83,-4.72,1.42],[1.39,-6.34,1.59],[.51,-8.14,1.45],[.04,-8.39,1.37],[-.28,-5.78,1.81]],.32);
    a.box(steel,[s*1.52,-5.02,-1.29],[.34,2.83,.73],[-.22,0,0]);
    a.cylinder(graphite,[s*1.06,-7.97,-.05],.91,.94,.41,axle,14);
    a.cylinder(edge,[s*1.28,-7.97,-.05],.51,.54,.11,axle,12);
    return;
  }
  if(part.startsWith('foot')){
    shell(a,p.trim,[[-2.10,1.34,1.80,2.10],[-1.76,1.48,1.89,2.14],[-1.47,1.29,1.66,2.10],[-1.24,.82,1.31,1.96]],.45);
    panel(a,p.armor,[[-.92,.19,1.08],[.92,.19,1.08],[1.19,-.49,1.68],[1.05,-.98,2.43],[-1.05,-.98,2.43],[-1.19,-.49,1.68]],.39);
  }
}
export function drawAUShell(a,part,id,p){
  const s=part.endsWith('R')?-1:1;
  if(part==='head')head(a,id,p);
  else if(part==='torso')trunk(a,id,p);
  else if(part==='hips')hip(a,id,p);
  else if(part.startsWith('uArm'))upperArm(a,id,p,s);
  else if(part.startsWith('fArm'))forearm(a,id,p,s);
  else if(part.startsWith('hand'))hand(a,p,part==='hand'?-1:1);
  else if(part.startsWith('thigh'))leg(a,'thigh',id,p,s);
  else if(part.startsWith('shin'))leg(a,'shin',id,p,s);
  else if(part.startsWith('foot'))foot(a,id,p);
  finishShell(a,part,id,p,s);
}
