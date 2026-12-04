// Original RGM-79 hull and limb castings in native rig design units.
// +Z is forward. The shield is on the suit's left (+X), as is its single saber rack.
const shell = 0xd5e2d7, highlight = 0xe6ede0, shade = 0xa5b9af;
const recess = 0x263235, iron = 0x414d50, steel = 0x728280;
const red = 0xbb3537, redLight = 0xd34840, redShade = 0x8f2b32;
const yellow = 0xeab73d, yellowLip = 0xf6cc60;
const axle = [0, 0, Math.PI / 2], sides = [-1, 1];

// Cast a closed chamfered section. Adjacent broad faces have their own normals,
// so planes catch the light independently even at squad scale.
function casting(a, color, rings, bevel = .24) {
  const from = rings[0], to = rings[rings.length - 1];
  const cap = row => [row[0], .001, .001, row[3] || 0, row[4] || 0];
  const rows = [cap(from), ...rings, cap(to)];
  function point(row, index) {
    const [y,w,d,z=0,x=0] = row;
    const k = 1-bevel;
    const cross = [[-k,1],[k,1],[1,k],[1,-k],[k,-1],[-k,-1],[-1,-k],[-1,k]];
    const corner = cross[index % 8];
    return [x+w*corner[0], y, z+d*corner[1]];
  }
  for (let j=0;j<8;j++) a.skin(color, rows, 1, (row,t)=>point(row,j+t));
}
function plate(a,color,points,thickness=.12) { a.plate(color,points,thickness,.025); }
function pairedPlate(a,color,side,points,thickness) {
  plate(a,color,points.map(([x,y,z])=>[x*side,y,z]),thickness);
}

function intake(a,s,detail) {
  const depth = x => 2.76 - (x-1.26)*.25;
  const patch=(color,coordinates,offset,thick)=>pairedPlate(a,color,s,
    coordinates.map(([x,y])=>[x,y,depth(x)+offset]),thick);
  // A deep, sloping intake well is cast into each side of the central cockpit spine.
  patch(redShade,[[1.12,3.11],[3.62,3.34],[3.69,4.96],[1.22,5.02]],0,.68);
  patch(recess,[[1.23,3.25],[3.47,3.46],[3.56,4.86],[1.34,4.90]],.037,.13);
  for (let i=0;i<3;i++) {
    const y=3.32+i*.474, x=1.30+i*.03;
    patch(yellow,[[x,y],[3.40+i*.03,y+.145],[3.44+i*.03,y+.393],[x+.024,y+.273]],.133,.16);
    if (detail) patch(yellowLip,[[x+.024,y+.273],[3.44+i*.03,y+.393],
      [3.427+i*.03,y+.437],[x+.042,y+.315]],.089,.076);
  }
}
function nozzle(a,x,segments) {
  // Open, rear-leaning thruster bell. The inner throat is visible under the rucksack.
  const angle=.34, sn=Math.sin(angle), cs=Math.cos(angle);
  const point=([h,r],u)=>{
    const dx=Math.sin(2*Math.PI*u)*r, dz=Math.cos(2*Math.PI*u)*r;
    return [x+dx, 2.57-h*cs-dz*sn, -3.40-h*sn+dz*cs];
  };
  a.skin(steel,[[0,.48],[.37,.49],[1.11,.79],[1.21,.83],[1.32,.80],
    [1.32,.65],[1.22,.61],[.57,.38]],segments,point,true,true);
  a.skin(recess,[[.57,.38],[.55,.02]],segments,point,true,true);
}
function backpack(a,detail) {
  casting(a,shade,[[2.09,2.18,.70,-2.75],[2.37,2.51,.90,-2.83],
    [5.94,2.54,.94,-2.87],[6.52,2.18,.81,-2.82]],.19);
  for (const s of sides) {
    casting(a,shell,[[2.68,.87,.63,-3.04,s*1.34],[2.98,1.02,.76,-3.11,s*1.34],
      [5.79,1.04,.83,-3.14,s*1.34],[6.26,.90,.71,-3.05,s*1.34]],.22);
    nozzle(a,s*1.28,detail?18:10);
    if (detail) {
      a.box(iron,[s*1.32,4.25,-3.98],[1.42,.94,.09]);
      for(let i=0;i<3;i++) a.box(shade,[s*1.32,3.96+i*.278,-4.04],[1.33,.117,.13],[-.20,0,0]);
    }
  }
  a.box(steel,[0,4.53,-3.69],[.56,2.50,.38]);
  // Lower receiver, spring collar and pale hilt are one rack, over the left shoulder.
  const lower=[1.57,5.57,-3.18], mid=[2.03,7.20,-3.44], tip=[3.64,11.97,-4.02];
  a.tube(steel,lower,mid,.54,.49,detail?14:8);
  a.tube(highlight,mid,tip,.397,.355,detail?16:8);
  a.tube(shade,[3.44,11.36,-3.94],[3.51,11.57,-3.97],.380,.376,detail?16:8);
  a.tube(shell,tip,[3.70,12.15,-4.04],.375,.337,detail?16:8);
}

function torso(a,detail) {
  // The front read is the wide red breastplate, twin gold louvres and a dark
  // trapezoidal hatch. The narrow belly below its wings remains visibly pale.
  casting(a,shade,[[-.42,2.18,1.30,-.07],[-.15,2.52,1.47,-.07],[2.85,2.81,1.77,-.03],
    [4.45,3.23,1.77,-.04]],.25);
  casting(a,shell,[[.14,2.68,1.58],[.43,2.89,1.78],[1.45,3.03,1.85],
    [1.68,2.98,1.74]],.23);
  casting(a,shell,[[1.72,3.01,1.78],[1.95,3.12,1.87],[3.66,3.51,2.00,-.04]],.21);
  casting(a,redShade,[[3.00,3.30,1.82,-.15],[3.48,3.78,2.03,-.13],
    [6.22,4.22,2.29,-.07],[6.69,3.85,2.06,-.08]],.16);
  casting(a,red,[[4.92,3.85,2.10,-.16],[5.15,4.25,2.52,-.06],
    [6.38,4.29,2.37,-.08],[7.00,3.82,1.99,-.11],[7.20,3.50,1.74,-.13]],.16);
  // An uninterrupted cockpit plate turns into two short lips above the intakes.
  plate(a,red,[[-3.88,6.56,2.01],[-3.52,6.77,2.17],[3.52,6.77,2.17],[3.88,6.56,2.01],
    [3.62,5.08,2.35],[1.36,4.91,2.87],[1.00,3.17,2.90],[.68,.16,2.59],
    [-.68,.16,2.59],[-1.00,3.17,2.90],[-1.36,4.91,2.87],[-3.62,5.08,2.35]],.30);
  for (const s of sides) {
    intake(a,s,detail);
    pairedPlate(a,red,s,[[3.52,3.31,2.22],[3.89,3.48,1.94],[4.20,4.87,1.77],
      [4.14,5.72,1.95],[3.65,5.17,2.32]],.67);
    if(detail) pairedPlate(a,redLight,s,[[1.52,6.61,2.41],[3.26,6.52,2.18],[3.51,6.61,2.12],
      [3.29,6.67,2.15],[1.59,6.74,2.34]],.055);
  }
  plate(a,redShade,[[-.94,3.17,2.96],[.94,3.17,2.96],[.66,.24,2.68],[-.66,.24,2.68]],.18);
  plate(a,recess,[[-.78,2.97,3.005],[.78,2.97,3.005],[.535,.37,2.75],[-.535,.37,2.75]],.08);
  if (detail) a.box(steel,[0,2.74,3.017],[.48,.087,.076]);
  casting(a,shade,[[6.77,1.78,1.42,-.06],[7.05,1.91,1.48,-.08],[7.32,1.65,1.32,-.09]],.25);
  casting(a,iron,[[7.23,1.26,.98,-.08],[7.51,1.22,.98,-.08]],.36);
  backpack(a,detail);
}

function hips(a,detail) {
  casting(a,iron,[[-1.53,2.17,1.30],[-.72,3.04,1.61],[.98,3.11,1.57],[1.45,2.80,1.45]],.28);
  casting(a,shade,[[.67,3.16,1.94],[.94,3.45,2.04],[1.50,3.31,1.90],[1.74,2.90,1.62]],.17);
  // Four overlapping sections of the pale apron, with small dark reveals at each hinge.
  for(const s of sides){
    casting(a,shade,[[-2.53,.56,1.85,-.09,s*3.39],[-2.00,.58,2.13,-.04,s*3.35],
      [.73,.45,1.85,-.01,s*3.20],[1.10,.31,1.54,-.02,s*3.09]],.29);
    casting(a,shell,[[-2.39,.43,1.81,-.11,s*3.59],[-2.10,.48,2.08,-.09,s*3.53],
      [.83,.39,1.79,-.06,s*3.28],[1.02,.27,1.48,-.08,s*3.24]],.20);
    pairedPlate(a,shade,s,[[.67,.96,2.09],[3.07,1.03,1.80],[3.65,-2.44,2.09],
      [2.98,-2.86,2.35],[.79,-2.94,2.76]],.58);
    pairedPlate(a,shell,s,[[.76,.89,2.19],[3.05,.98,1.93],[3.57,-2.31,2.22],
      [2.95,-2.69,2.46],[.87,-2.76,2.84]],.26);
    if(detail) pairedPlate(a,highlight,s,[[.83,.75,2.25],[3.02,.85,1.98],
      [3.04,.67,1.99],[.86,.56,2.27]],.039);
  }
  casting(a,shell,[[-2.67,2.87,.44,-1.98],[-2.33,3.25,.56,-2.03],
    [.77,3.07,.44,-1.82],[1.12,2.73,.33,-1.76]],.20);
  plate(a,shell,[[-.92,1.09,2.19],[.92,1.09,2.19],[.89,-2.75,2.89],
    [0,-3.07,2.86],[-.89,-2.75,2.89]],.72);
  plate(a,shade,[[-.56,.71,2.38],[.56,.71,2.38],[.40,-1.93,2.85],
    [-.40,-1.93,2.85]],.066);
  if(detail) a.box(steel,[0,.47,2.47],[.58,.085,.073]);
}

function shoulderCover(a,s) {
  // Extrude the eave along the shoulder axle. The inner underside is open around
  // the biceps. The outer cut rises towards the peaked outer corner.
  const sections=[
    [-1.46,.34,.17,.15],[-1.45,.15,1.54,1.48],[-1.11,.07,1.84,1.93],
    [1.01,.34,1.88,2.10],[2.32,.52,1.81,2.04],[2.70,.25,1.55,1.76],
    [2.72,.28,.10,.09]
  ];
  const contour=[[-.70,1],[-1,.68],[-1,-.68],[-.67,-1],[.68,-1],[1,-.71],[1,.68],[.72,1]];
  for(let j=0;j<8;j++)a.skin(j===1||j===2?redShade:red,sections,1,([x,cy,h,d],t)=>{
    const [dy,dz]=contour[(j+t)%8];
    return [s*x,cy+h*dy,d*dz];
  },false,s<0);
}
function upper(a,s,detail) {
  a.cylinder(iron,[0,-.15,0],1.30,1.30,2.18,axle,detail?14:8);
  casting(a,shade,[[-5.41,.93,1.00],[-5.00,1.17,1.22],[-2.81,1.20,1.27],
    [-1.24,1.06,1.04]],.26);
  casting(a,shell,[[-4.63,1.11,1.16],[-4.45,1.22,1.27],[-2.51,1.21,1.29],
    [-1.58,1.08,1.14]],.19);
  shoulderCover(a,s);
  pairedPlate(a,redShade,s,[[-1.08,-1.51,1.58],[.84,-1.40,1.78],[2.24,-1.13,1.62],
    [2.21,-.87,1.79],[.83,-1.05,1.94],[-1.08,-1.19,1.73]],.16);
  if(detail) pairedPlate(a,redLight,s,[[-.73,1.58,1.93],[.84,1.85,2.00],[2.00,1.96,1.91],
    [1.87,1.86,1.97],[.86,1.76,2.04],[-.61,1.53,1.98]],.06);
}

function thigh(a,s,detail) {
  a.cylinder(iron,[0,-.08,.03],1.02,1.07,2.37,axle,detail?14:8);
  casting(a,shade,[[-7.69,1.28,1.32,-.02],[-7.15,1.53,1.66,-.08],
    [-2.30,1.72,1.71,-.07],[-.90,1.43,1.45],[-.55,1.13,1.18]],.29);
  casting(a,shell,[[-7.18,1.45,1.57,-.01],[-6.85,1.53,1.67,.01],
    [-2.41,1.68,1.75,.01],[-1.55,1.56,1.57,.015]],.24);
  if(detail){
    pairedPlate(a,highlight,s,[[-1.02,-6.80,1.68],[-.81,-6.82,1.70],[-.74,-2.35,1.79],
      [-.92,-2.38,1.79]],.038);
    a.tube(steel,[s*.88,-6.96,-1.42],[s*.86,-5.12,-1.59],.18,.17,8);
  }
}
function shin(a,s,detail) {
  const n=detail?16:8;
  a.cylinder(iron,[0,.02,-.03],1.06,1.06,2.90,axle,n);
  for(const t of sides){
    a.cylinder(shade,[t*1.53,.01,-.03],.873,.86,.25,axle,n);
    a.cylinder(steel,[t*1.68,.01,-.03],.537,.55,.09,axle,n);
  }
  // A flat tibial face with a cast rear calf and taper above the ankle.
  a.hull(shade,[[-8.99,.80,.99,-.14],[-8.95,1.25,1.36,-.19],[-6.56,1.42,1.87,-.48],
    [-4.19,1.82,2.14,-.73],[-2.73,1.91,2.04,-.67],[-1.49,1.71,1.59,-.39],
    [-.75,1.32,1.26,-.13],[-.71,.78,.65]],.78,detail?20:12);
  casting(a,shell,[[-9.08,1.35,1.37,.07],[-8.78,1.50,1.49,.05],[-5.06,1.47,1.47,.16],
    [-2.51,1.69,1.53,.19],[-.03,1.68,1.42,.15],[.58,1.43,1.33,.14]],.36);
  pairedPlate(a,shade,s,[[1.22,-2.11,1.41],[1.59,-1.75,.96],[1.56,.47,1.06],
    [1.23,.55,1.42]],.35);
  if(detail){
    a.box(steel,[0,-3.14,-2.72],[1.13,.34,.18],[.06,0,0]);
    a.box(shade,[0,-2.90,-2.73],[1.45,.094,.25],[.06,0,0]);
  }
  a.cylinder(iron,[0,-9.12,-.08],.99,1.03,1.12,undefined,n);
  casting(a,shade,[[-9.87,1.83,1.82,.08],[-9.57,1.99,1.99,.08],[-8.67,1.64,1.63,.06],
    [-8.42,1.41,1.41,.05]],.21);
}

function boot(a,detail) {
  const n=detail?16:8;
  // The red toe rises ahead of an ivory instep. A low dark welt and lateral pivots
  // sit flush with the native 12-unit knee-to-ground distance.
  casting(a,redShade,[[-12,1.79,3.46,.88],[-11.82,1.97,3.54,.86],[-11.52,1.97,3.53,.86]],.26);
  casting(a,red,[[-11.72,1.95,3.54,.88],[-11.48,1.95,3.53,.88],[-10.92,1.80,3.15,.70],
    [-10.62,1.73,2.49,.43]],.23);
  casting(a,shell,[[-11.33,1.86,2.34,-.22],[-11.13,1.92,2.42,-.25],
    [-10.44,1.72,2.25,-.19],[-9.81,1.40,1.55,-.25],[-9.64,1.23,1.36,-.15]],.25);
  for(const t of sides){
    a.cylinder(shade,[t*1.69,-10.19,-.34],.79,.80,.35,axle,n);
    a.cylinder(shell,[t*1.90,-10.19,-.34],.655,.67,.15,axle,n);
    if(detail) a.cylinder(highlight,[t*1.98,-10.19,-.34],.49,.50,.045,axle,12);
  }
}

export function drawGmBody(a,part,def) {
  const detail=def.R>1, side=part.endsWith('R')?-1:1;
  if(part==='hips') hips(a,detail);
  else if(part==='torso') torso(a,detail);
  else if(part==='uArmL'||part==='uArmR') upper(a,side,detail);
  else if(part==='thighL'||part==='thighR') thigh(a,side,detail);
  else if(part==='shinL'||part==='shinR') shin(a,side,detail);
  else if(part==='footL'||part==='footR') boot(a,detail);
  else return false;
  return true;
}
