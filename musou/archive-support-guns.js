// Supplemental equipment for four gallery models whose hands were unarmed.
// The right-hand grip is at the origin, and +Z points out of the barrel.
import * as T from 'three';
import {casting} from './roster-armor.js';

const steel=0x647078, gunmetal=0x3e4951, iron=0x505b64, shadow=0x232c34;
const forward=[Math.PI/2,0,0];
const finish=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.44});
const lights=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const cache=new Map();

// A bevelled, eight-sided shroud lofted along the length of the gun.
function shroud(a,colour,sections) {
  const contour=[[-.76,1],[-1,.72],[-1,-.72],[-.76,-1],[.76,-1],[1,-.72],[1,.72],[.76,1]];
  const first=sections[0],last=sections.at(-1);
  const rows=[[first[0],first[1],0,0],...sections,[last[0],last[1],0,0]];
  a.skin(colour,rows,8,([z,y,width,height],u)=>{
    const [x,dy]=contour[Math.round(8*u)%8];
    return [x*width/2,y+dy*height/2,z];
  },true);
}
function barrel(a,colour,y,z0,z1,r0,r1=r0) {
  a.cylinder(colour,[0,y,(z0+z1)/2],r1,r0,z1-z0,forward,16);
}
function handle(a,z=0) {
  a.box(shadow,[0,-.012,z],[.105,.30,.115],[-.12,0,0]);
}

function beamShotRifle(a) {
  handle(a);
  shroud(a,gunmetal,[[-.51,.16,.20,.31],[-.38,.15,.24,.34],[.04,.15,.20,.29],
    [.15,.15,.25,.32],[.62,.15,.24,.34],[.77,.18,.19,.22],[1.46,.18,.20,.24]]);
  // Loop sight, raised pump and short block magazine give the rectangular
  // shot rifle its distinctive negative space above and beneath the receiver.
  a.box(iron,[0,.35,.21],[.12,.07,.29],[-.43,0,0]);
  a.box(iron,[0,.406,.465],[.13,.074,.37]);
  a.box(iron,[0,.35,.67],[.12,.072,.18],[.65,0,0]);
  shroud(a,0x62706b,[[.62,.086,.21,.20],[.70,.075,.235,.21],[1.12,.075,.235,.21]]);
  shroud(a,0x46534e,[[.15,-.08,.16,.11],[.21,-.087,.215,.19],[.38,-.087,.215,.19]]);
  a.box(iron,[0,.31,1.25],[.16,.05,.34]);
  for(const s of [-1,1])for(const z of [1.19,1.36])a.box(shadow,[s*.102,.16,z],[.018,.04,.110]);
  barrel(a,iron,.18,1.435,1.53,.073);
  barrel(a,shadow,.18,1.53,1.534,.052);
  return [0,.18,1.535];
}

function groundCannon(a) {
  handle(a,-.005);
  shroud(a,iron,[[-.53,.15,.15,.15],[-.43,.14,.21,.27],[-.23,.17,.17,.23],
    [-.10,.17,.23,.31],[.43,.17,.24,.30],[.59,.19,.18,.21]]);
  // The box magazine enters diagonally from the top, clear of the rear stock.
  a.box(gunmetal,[0,.43,.13],[.22,.45,.24],[-.49,0,0]);
  for(const z of [.065,.16])for(const s of [-1,1])
    a.box(iron,[s*.112,.48,z],[.015,.255,.027],[-.49,0,0]);
  barrel(a,shadow,.19,.54,.87,.099,.090);
  barrel(a,iron,.19,.81,1.02,.092,.077);
  barrel(a,gunmetal,.19,1.00,2.39,.064,.058);
  for(const z of [.67,.83,1.02,2.22])barrel(a,steel,.19,z,z+.045,.078);
  barrel(a,iron,.19,2.36,2.49,.082,.076);
  barrel(a,shadow,.19,2.49,2.495,.049);
  a.box(iron,[0,.37,.64],[.035,.21,.056]);
  a.box(shadow,[0,.476,.64],[.075,.036,.09]);
  return [0,.19,2.496];
}

function gnBazooka(a) {
  handle(a);
  shroud(a,gunmetal,[[-.51,.19,.32,.21],[-.34,.19,.38,.28],[.40,.18,.42,.29],[1.74,.18,.23,.13]]);
  // Burst mode exposes the particle channel between the navy upper armor and white lower jaw.
  shroud(a,0x465276,[[-.29,.33,.31,.19],[-.14,.34,.47,.28],[.40,.35,.48,.31],
    [.64,.40,.44,.24],[1.49,.42,.39,.22],[1.62,.42,.31,.18]]);
  shroud(a,0xd5d8d5,[[-.20,.00,.42,.26],[-.03,-.015,.49,.36],[.41,-.025,.50,.31],
    [.60,-.06,.43,.22],[1.57,-.065,.38,.22]]);
  for(const [y,offset] of [[.425,-.03],[-.060,0]]){
    shroud(a,0xe5a746,[[1.46,y,.35,.21],[1.61,y,.42,.215],[1.93+offset,y,.38,.19],
      [2.04+offset,y,.27,.14]]);
    a.box(0x9a692c,[0,y+(y>0?-.095:.095),1.82],[.22,.032,.37]);
  }
  a.box(0x385155,[0,.176,1.74],[.22,.135,.033]);
  a.plate(0x8debc6,[[-.076,.146,1.768],[.076,.146,1.768],[.076,.206,1.768],[-.076,.206,1.768]],.011,.02,true);
  return [0,.176,2.04];
}

function beamSmartgun(a) {
  handle(a);
  shroud(a,gunmetal,[[-.63,.17,.12,.145],[-.47,.17,.17,.225],[-.10,.17,.15,.18],
    [.02,.16,.24,.27],[.75,.16,.25,.30],[1.21,.16,.20,.21]]);
  barrel(a,iron,.16,1.00,1.41,.146,.104);
  barrel(a,shadow,.16,1.40,2.23,.090,.080);
  for(const z of [1.42,1.50,2.09])barrel(a,gunmetal,.16,z,z+.06,.10);
  shroud(a,iron,[[2.15,.16,.215,.19],[2.33,.16,.225,.21],[2.76,.16,.15,.14]]);
  barrel(a,shadow,.16,2.73,2.78,.063);
  barrel(a,0x182329,.16,2.78,2.785,.041);
  a.box(iron,[0,.302,.61],[.110,.06,.60]);
  // A circular sensor dish on its angled boom sits above the exceptionally long barrel.
  a.tube(gunmetal,[.06,.30,.60],[.16,.50,.57],.05,.044);
  a.tube(iron,[.16,.50,.57],[.22,.57,.71],.042,.065);
  a.cylinder(shadow,[.22,.58,.745],.23,.14,.13,forward,32);
  a.ring(steel,[.22,.58,.816],.196,.023);
  a.cylinder(0x46555a,[.22,.58,.816],.159,.161,.015,forward,32);
  a.cylinder(iron,[.22,.58,.835],.043,.071,.038,forward,18);
  return [0,.16,2.786];
}

const builders=new Map([['sazabi',beamShotRifle],['gundam-ground-type',groundCannon],
  ['virtue',gnBazooka],['ex-s-gundam',beamSmartgun]]);
export function makeArchiveGun(id) {
  const draw=builders.get(id);
  if(!draw)return null;
  if(!cache.has(id)){
    const a=casting(T,1),muzzle=draw(a);
    cache.set(id,{...a.end(),muzzle});
  }
  const {solid,glow,muzzle}=cache.get(id);
  const group=new T.Group();
  group.name=id+'-gun';
  group.userData.muzzle=new T.Vector3(...muzzle);
  const body=new T.Mesh(solid,finish);
  body.castShadow=true;
  group.add(body);
  if(glow)group.add(new T.Mesh(glow,lights));
  return group;
}
