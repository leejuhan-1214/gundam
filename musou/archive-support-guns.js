// Missing and alternate equipment for the playable gallery models.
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
  a.box(0x385155,[0,.176,1.74],[.22,.135,.033]);
  a.plate(0x8debc6,[[-.076,.146,1.768],[.076,.146,1.768],[.076,.206,1.768],[-.076,.206,1.768]],.011,.02,true);
  return [0,.176,2.04];
}

// The GN Bazooka physically opens its jaws and extends the muzzle in Burst mode.
function gnJaw(a,upper) {
  const y=upper?.425:-.060, offset=upper?-.03:0;
  if(upper)shroud(a,0x465276,[[-.29,.33,.31,.19],[-.14,.34,.47,.28],[.40,.35,.48,.31],
    [.64,.40,.44,.24],[1.49,.42,.39,.22],[1.62,.42,.31,.18]]);
  else shroud(a,0xd5d8d5,[[-.20,0,.42,.26],[-.03,-.015,.49,.36],[.41,-.025,.50,.31],
    [.60,-.06,.43,.22],[1.57,-.065,.38,.22]]);
  shroud(a,0xe5a746,[[1.46,y,.35,.21],[1.61,y,.42,.215],[1.93+offset,y,.38,.19],[2.04+offset,y,.27,.14]]);
  a.box(0x9a692c,[0,y+(upper?-.095:.095),1.82],[.22,.032,.37]);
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

function hyperBazooka(a,id) {
  const mk=id==='gundam-mk-ii',hi=id==='hi-nu',white=0xd4d8d7;
  const body=mk?0x5b6572:white, rim=mk?0x88909b:0xbcc3c5;
  const y=.215,tip=hi?2.13:1.85;
  handle(a,.02);
  barrel(a,gunmetal,y,-1.08,.47,.139,.132);
  barrel(a,body,y,.40,tip-.24,.15,mk?.113:.129);
  barrel(a,rim,y,tip-.24,tip-.09,.131,.178);
  barrel(a,body,y,tip-.09,tip,.178,.174);
  barrel(a,shadow,y,tip,tip+.003,.128);
  a.ring(steel,[0,y,tip+.003],.144,.011);
  shroud(a,body,[[-1.05,y,.32,.29],[-.94,y,.37,.35],[-.55,y,.38,.36],[-.42,y,.31,.30]]);
  if(mk){
    // The Mk-II has a rectangular replaceable magazine and an offset optic.
    shroud(a,gunmetal,[[-.95,-.013,.27,.33],[-.86,-.042,.34,.41],[-.57,-.04,.34,.42],[-.48,.02,.24,.30]]);
    for(const z of [-.86,-.74,-.62])a.box(0x858d90,[.175,-.055,z],[.016,.28,.024]);
  }else{
    // Visible round cells at the breech of the Hi-Nu launcher.
    for(const x of [-.088,.088])for(const dy of [-.067,.067])
      a.cylinder(shadow,[x,y+dy,-1.064],.062,.062,.065,forward,12);
    if(hi)for(const side of [-1,1])a.box(0x6886a6,[side*.18,.235,-.64],[.018,.11,.23]);
  }
  a.box(iron,[-.135,.33,.15],[.1,.12,.36]);
  a.cylinder(0x73c6a7,[-.135,.34,.339],.041,.043,.01,forward,14,true);
  for(const z of [.41,.57,tip-.29])barrel(a,rim,y,z,z+.035,hi?.15:.139);
  return [0,y,tip+.01];
}

function zetaRifle(a) {
  handle(a);const coat=0x636e79;
  shroud(a,gunmetal,[[-.73,.13,.13,.16],[-.62,.14,.20,.23],[-.20,.15,.20,.24],
    [-.06,.17,.25,.28],[.37,.19,.24,.29],[.76,.19,.19,.22],[1.07,.19,.16,.16]]);
  a.box(iron,[0,.258,-.38],[.115,.075,.44]);
  shroud(a,coat,[[.30,.26,.18,.16],[.48,.29,.19,.16],[.85,.245,.16,.12]]);
  a.box(0x7ecf97,[0,.277,.866],[.09,.05,.025]);
  shroud(a,0x46525d,[[.91,.17,.18,.16],[1.07,.17,.17,.161],[1.70,.17,.14,.15],
    [1.91,.17,.147,.132],[1.99,.17,.130,.10]]);
  for(const z of [1.02,1.57])a.box(iron,[0,.17,z],[.172,.165,.038]);
  barrel(a,shadow,.17,1.982,2.002,.046);
  return [0,.17,2.003];
}

function groundRifle(a) {
  handle(a);const ivory=0xc8c9bd;
  shroud(a,ivory,[[-.47,.125,.17,.20],[-.39,.14,.24,.25],[.22,.14,.24,.25],[.40,.17,.19,.15]]);
  shroud(a,gunmetal,[[.22,.15,.21,.17],[.45,.15,.20,.175],[.72,.15,.15,.14]]);
  barrel(a,gunmetal,.15,.69,1.14,.072,.061);
  barrel(a,steel,.15,1.12,1.23,.076,.067);
  barrel(a,shadow,.15,1.23,1.234,.045);
  a.box(iron,[0,.37,.10],[.12,.045,.30]);
  for(const z of [-.05,.25])a.box(iron,[0,.265,z],[.105,.19,.044]);
  a.box(0x506351,[0,.335,.257],[.072,.045,.013]);
  return [0,.15,1.235];
}

function groundMachinegun(a) {
  handle(a);
  shroud(a,iron,[[-.47,.15,.16,.17],[-.38,.15,.23,.25],[.34,.15,.23,.255],[.66,.15,.16,.16]]);
  barrel(a,gunmetal,.16,.54,1.08,.082,.071);barrel(a,shadow,.16,1.08,1.085,.049);
  a.cylinder(gunmetal,[0,.205,.13],.245,.245,.164,undefined,20);
  a.cylinder(iron,[0,.296,.13],.164,.191,.035,undefined,20);
  a.box(shadow,[0,.02,.52],[.14,.10,.30]);
  a.box(iron,[0,.315,.67],[.034,.168,.052]);
  return [0,.16,1.087];
}

function beamLauncherF91(a){
  handle(a);const slab=0xb4bac2;
  shroud(a,slab,[[-.66,.17,.24,.24],[-.49,.17,.31,.35],[-.13,.17,.30,.36],[.24,.17,.28,.30],[.58,.17,.21,.22]]);
  barrel(a,iron,.175,.51,1.63,.118,.089);
  barrel(a,slab,.175,1.48,1.79,.139,.126);barrel(a,shadow,.175,1.79,1.794,.083);
  a.box(gunmetal,[0,.353,-.17],[.16,.115,.32]);
  a.box(0x6ebaa2,[0,.366,.002],[.082,.058,.016]);
  return [0,.175,1.795];
}

function hyperMegaLauncher(a){
  handle(a);const blue=0x546d96;
  shroud(a,gunmetal,[[-.82,.14,.19,.22],[-.62,.17,.27,.30],[.30,.18,.29,.31],[2.70,.19,.16,.145]]);
  shroud(a,blue,[[-.43,.15,.27,.29],[-.20,.17,.40,.43],[.69,.18,.38,.46],[.98,.17,.26,.34],
    [1.83,.17,.25,.28],[2.54,.17,.23,.23],[2.70,.17,.17,.16]]);
  for(const side of [-1,1]){
    a.box(steel,[side*.19,.17,.47],[.024,.14,.53]);
    a.box(0xbeae70,[side*.204,.18,.53],[.012,.038,.21]);
  }
  barrel(a,shadow,.17,2.68,2.705,.060);
  return [0,.17,2.706];
}

function rifleGrenade(a){
  // This separate launcher tucks beneath the original Sinanju rifle.
  barrel(a,iron,0,-.51,.17,.104,.103);
  barrel(a,gunmetal,0,.16,.51,.087,.076);
  barrel(a,steel,0,.47,.55,.093,.089);barrel(a,shadow,0,.55,.554,.061);
  for(const z of [-.28,.12])a.box(shadow,[0,.10,z],[.09,.14,.102]);
  return [0,0,.555];
}

function wristGatling(a) {
  barrel(a,gunmetal,0,-.24,.02,.126,.132);
  barrel(a,iron,0,-.05,.015,.145,.136);
  for(let i=0;i<3;i++){
    const t=i*Math.PI*2/3,x=Math.sin(t)*.066,y=Math.cos(t)*.066;
    a.cylinder(steel,[x,y,.16],.052,.057,.345,forward,12);
    a.cylinder(gunmetal,[x,y,.30],.057,.058,.093,forward,12);
    a.cylinder(shadow,[x,y,.350],.035,.038,.013,forward,12);
  }
  return [0,0,.358];
}
const builders=new Map([
  ['sazabi',beamShotRifle],['gundam-ground-type',groundCannon],['virtue',gnBazooka],['ex-s-gundam',beamSmartgun],
  ['zeta-gundam',zetaRifle],['gundam-ez8',groundRifle],['ground-mg',groundMachinegun],
  ['gundam-mk-ii-launcher',a=>hyperBazooka(a,'gundam-mk-ii')],
  ['hi-nu-launcher',a=>hyperBazooka(a,'hi-nu')],['gundam-f91-launcher',beamLauncherF91],['zeta-hypermega',hyperMegaLauncher],
  ['sinanju-grenade',rifleGrenade],['alex-gatling',wristGatling],
]);
function castPart(key,draw){
  if(!cache.has(key)){
    const a=casting(T,1),muzzle=draw(a);
    cache.set(key,{...a.end(),muzzle});
  }
  const {solid,glow,muzzle}=cache.get(key);
  const group=new T.Group();
  group.name=key;
  if(muzzle)group.userData.muzzle=new T.Vector3(...muzzle);
  if(solid){
    const body=new T.Mesh(solid,finish);
    body.castShadow=true;
    group.add(body);
  }
  if(glow)group.add(new T.Mesh(glow,lights));
  return group;
}
export function makeArchiveGun(key) {
  const draw=builders.get(key);
  if(!draw)return null;
  const group=castPart(key,draw);
  if(key==='virtue'){
    const upper=castPart('virtue-upper',a=>gnJaw(a,true)),lower=castPart('virtue-lower',a=>gnJaw(a,false));
    group.add(upper,lower);
    group.userData.jaws=[upper,lower];
  }
  return group;
}
