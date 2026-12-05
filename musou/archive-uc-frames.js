// Articulated game reconstructions. All measurements use the existing Gundam rig's
// design space (forward +Z, pilot left +X). The references are credited per suit.
import {casting} from './roster-armor.js';
import {drawGmArm} from './gm-arms.js';

const iron=0x414a52, link=0x252c34, black=0x171f28, steel=0x82929c;
const white=0xe1e5e3, shadow=0xb3c0c4, blue=0x244d80, red=0xb53b42, amber=0xe8ae35;
const gold=0xd6a442, goldEdge=0xf0ce75, ochre=0x9e7437;
const sea=0x285584, cobalt=0x3a76a5, deepBlue=0x183654, psycho=0xff4b62;
const sides=[-1,1], front=[Math.PI/2,0,0], axle=[0,0,Math.PI/2];
export const archiveUCIds=['hyaku-shiki','kampfer','unicorn-gundam','xi-gundam','gundam-gp01fb'];

const profiles={
  'hyaku-shiki': {armor:gold, trim:ochre, lip:goldEdge, chest:0x283e58, belly:red, sole:0xa53d42, optics:0xf96168},
  kampfer: {armor:sea, trim:deepBlue, lip:cobalt, chest:sea, belly:iron, sole:deepBlue, optics:0xff86b5},
  'unicorn-gundam': {armor:0xecedeb, trim:0xc2cbcd, lip:0xf7f8f3, chest:0xf1f1e9, belly:shadow, sole:0x343d47, optics:0x79f1c5},
  'xi-gundam': {armor:white, trim:0xb2bec4, lip:0xf5f4eb, chest:0x294f7b, belly:red, sole:0xa9393c, optics:0x9ee6a4},
  'gundam-gp01fb': {armor:white, trim:shadow, lip:0xf7f5e8, chest:0x244f82, belly:0xb83e3f, sole:0xb44346, optics:0x9be19d},
};

function panel(a,c,points,depth=.18,s=1,lit=false) {
  const outline=points.map(([x,y,z])=>[s*x,y,z]);
  if(s<0)outline.reverse();
  a.plate(c,outline,depth,.055,lit);
}

function stroke(a,c,x,y,z,X,Y,width,s=1,lit=false) {
  const length=Math.hypot(X-x,Y-y)||1, u=(Y-y)*width/(2*length),v=-(X-x)*width/(2*length);
  panel(a,c,[[x-u,y-v,z],[X-u,Y-v,z],[X+u,Y+v,z],[x+u,y+v,z]],.038,s,lit);
}

function housing(a,c,rows,profile=.52,steps=22) {
  // Add small flat end caps. Open-ended casings expose bright hollow seams during a kick.
  const cap=([y,w,d,z=0,x=0])=>[y,.001,.001,z,x];
  a.hull(c,[cap(rows[0]),...rows,cap(rows.at(-1))],profile,steps);
}

function bell(a,x,y,z,r,stretch=1) {
  a.cylinder(iron,[x,y,z],r*.63,r,stretch*r);
  a.cylinder(steel,[x,y-stretch*r*.47,z],r*1.02,r,.18*r);
  a.cylinder(black,[x,y-stretch*r*.59,z],r*.82,r*.82,.07*r);
  a.cylinder(0x849ebb,[x,y-stretch*r*.63,z],r*.44,r*.34,.06*r);
}

function port(a,x,y,z,r,inside=amber) {
  a.cylinder(black,[x,y,z],r,r*.99,.18,front,22);
  a.cylinder(inside,[x,y,z+.09],r*.76,r*.78,.14,front,20);
  a.cylinder(link,[x,y,z+.175],r*.43,r*.43,.045,front,16);
}

function federationHead(a,p,id) {
  a.cylinder(iron,[0,.28,0],.8,.77,1.04);
  housing(a,p.trim,[[.55,1.3,1.06,-.11],[1.21,1.73,1.41,-.12],[2.53,1.66,1.42,-.14],[3.55,1.14,1.17,-.21]],.7);
  housing(a,p.armor,[[1.60,1.68,1.13,-.24],[2.58,1.76,1.48,-.14],[3.18,1.58,1.29,-.18],[3.77,.90,1.04,-.10],[3.88,.46,.65]],.72);
  panel(a,black,[[-1.37,2.73,1.15],[-.79,2.06,1.47],[0,1.86,1.58],[.79,2.06,1.47],[1.37,2.73,1.15],[0,2.56,1.60]],.24);
  for(const s of sides){
    panel(a,p.trim,[[.70,2.08,1.42],[1.42,2.46,1.19],[1.58,.84,.97],[.82,.49,1.30],[.55,1.31,1.54]],.52,s);
    panel(a,p.armor,[[.91,1.72,1.49],[1.53,2.13,1.15],[1.47,.99,1.15],[.86,.71,1.51]],.14,s);
    panel(a,p.optics,[[.10,2.45,1.68],[1.14,2.57,1.33],[.89,2.30,1.46],[.17,2.24,1.67]],.065,s,true);
    a.cylinder(iron,[s*1.55,1.83,-.14],.70,.76,.42,axle,18);
    a.cylinder(p.armor,[s*1.77,1.83,-.14],.61,.68,.24,axle,16);
  }
  if(id==='hyaku-shiki'){
    panel(a,0x342c40,[[-1.31,2.57,1.37],[-1.05,1.69,1.50],[0,1.43,1.80],[1.05,1.69,1.50],[1.31,2.57,1.37],[0,2.70,1.65]],.22);
    for(const s of sides)stroke(a,0xed6a64,.21,2.12,1.80,1.04,2.25,.11,s,true);
    housing(a,gold,[[2.47,.57,.46,1.10],[2.73,.57,.52,1.16],[3.82,.53,.93,.48],[4.30,.34,.65,.07]],.34,12);
    a.box(0xc0443b,[0,3.26,1.58],[.54,.48,.16]);
    for(const s of sides) a.tube(goldEdge,[s*1.27,2.75,-.67],[s*1.58,4.56,-.65],.14,.04,10);
    return;
  }
  panel(a,p.armor,[[-.83,2.18,1.48],[0,2.46,1.75],[.83,2.18,1.48],[.56,1.01,1.62],[0,.81,1.83],[-.56,1.01,1.62]],.45);
  for(const s of sides)for(let i=0;i<2;i++)stroke(a,link,.16,1.59-i*.23,1.86,.57,1.59-i*.23,.055,s);
  panel(a,id==='unicorn-gundam'?p.armor:red,[[-.44,1.12,1.69],[0,1.30,1.92],[.44,1.12,1.69],[.24,.54,1.76],[-.20,.54,1.76]],.34);
  housing(a,p.armor,[[2.56,.48,.32,1.24],[3.45,.48,.93,.70],[4.05,.40,.93,.54]],.36,12);
  a.box(p.optics,[0,3.61,1.60],[.51,.32,.12]);
  if(id==='unicorn-gundam')return;
  for(const s of sides) panel(a,id==='xi-gundam'?amber:0xe2be59,[[.13,2.86,1.70],[.62,2.98,1.74],[3.12,5.72,1.22],[.65,3.62,1.55]],.17,s);
  panel(a,red,[[-.39,3.46,1.79],[0,3.83,1.87],[.39,3.46,1.79],[.20,2.79,1.80],[-.22,2.79,1.8]],.26);
}

function kampferHead(a) {
  housing(a,iron,[[.45,.80,.75],[1.16,.96,.90]],.85);
  housing(a,deepBlue,[[.72,1.13,1.10],[1.13,1.75,1.41],[2.03,1.80,1.48],[2.85,1.40,1.17]],.78);
  housing(a,black,[[1.38,1.62,1.46],[1.56,1.84,1.61],[2.35,1.78,1.56]],.83);
  housing(a,sea,[[2.28,1.84,1.63],[2.70,1.77,1.58],[3.25,1.38,1.34],[3.48,.79,.91],[3.55,.24,.35]],.91,32);
  a.ball(cobalt,[0,2.50,1.27],[.46,.32,.66]);
  a.tube(cobalt,[0,2.72,1.14],[0,4.80,.53],.30,.12,12);
  a.tube(0x72a3c3,[0,4.78,.53],[0,6.02,.13],.13,.025,12);
  a.ball(0x8e3964,[0,1.92,1.59],[.45,.39,.18]);a.ball(0xff78b3,[0,1.92,1.74],[.32,.28,.12],true);
  for(const s of sides){
    panel(a,sea,[[.34,1.16,1.70],[1.67,1.40,1.28],[1.44,.66,1.14],[.60,.26,1.35]],.53,s);
    for(let i=0;i<6;i++){
      const q=(i+.85)*.232;
      a.ball(0x465965,[s*(.42+1.39*Math.sin(q)),1.12+.25*Math.sin(q),1.65*Math.cos(q)],[.28,.25,.30]);
    }
  }
  a.box(deepBlue,[0,.86,1.47],[.76,.63,.56]);
}

function intakes(a,p,id){
  for(const s of sides){
    if(id==='kampfer'){port(a,2.53*s,3.83,1.91,.68,0xe6b854);continue;}
    if(id==='unicorn-gundam') {
      panel(a,iron,[[.90,5.75,2.03],[3.30,5.35,1.78],[2.73,3.38,2.29],[1.14,3.42,2.48]],.12,s);
      for(let i=0;i<3;i++)stroke(a,p.trim,1.25,4.06+i*.48,2.51,2.88,4.02+i*.40,.22,s);
      continue;
    }
    panel(a,black,[[1.13,5.69,2.15],[3.46,5.81,1.77],[3.14,3.72,2.13],[1.13,3.40,2.45]],.35,s);
    for(let i=0;i<3;i++){
      const y=3.7+.52*i;
      panel(a,id==='hyaku-shiki'?goldEdge:amber,[[1.28,y,2.48],[3.03,y+.21,2.17],[3.04,y+.47,2.13],[1.28,y+.28,2.48]],.25,s);
    }
  }
}

function torso(a,p,id){
  const round=id==='kampfer',uc=id==='unicorn-gundam',xi=id==='xi-gundam';
  housing(a,link,[[-.80,2.22,1.27],[-.30,2.56,1.53],[3.76,2.81,1.57,-.12],[4.55,2.47,1.47]],.67);
  for(let i=0;i<3;i++)housing(a,p.belly,[[i*.74-.29,2.36+.14*i,1.45+i*.07],[i*.74+.21,2.53+.13*i,1.68+i*.07],[i*.74+.36,2.43+.13*i,1.60+i*.07]],.56);
  housing(a,p.chest,[[2.0,2.72,1.46],[2.65,3.62,1.91],[4.28,4.15,2.21,-.06],[5.75,4.47,2.17,-.13],[6.42,4.20,1.88,-.20],[6.88,3.00,1.46,-.12]],round?.81:.42,round?32:20);
  for(const s of sides){
    panel(a,p.chest,[[.85,6.72,1.88],[3.61,6.53,1.52],[4.17,5.90,1.09],[3.36,5.20,2.10],[1.04,5.34,2.48]],.70,s);
    if(!round)stroke(a,p.lip,1.27,6.50,1.97,3.20,6.33,.073,s);
    if(uc)panel(a,p.armor,[[.93,5.73,2.45],[3.88,5.68,1.95],[4.21,5.34,1.81],[3.36,4.89,2.19],[1.01,5.18,2.56]],.38,s);
  }
  intakes(a,p,id);
  panel(a,round?cobalt:uc?p.armor:xi?white:blue,[[-1.19,6.67,2.02],[1.19,6.67,2.02],[1.11,5.22,2.62],[.83,3.20,2.51],[0,2.58,2.57],[-.83,3.20,2.51],[-1.11,5.22,2.62]],.62);
  if(xi)panel(a,red,[[-.68,4.72,2.70],[.68,4.72,2.70],[.40,3.32,2.67],[0,2.91,2.66],[-.40,3.32,2.67]],.18);
  a.cylinder(steel,[0,6.92,0],.96,1.29,.47);
  housing(a,iron,[[2.02,1.94,.88,-2.29],[2.61,2.50,1.24,-2.55],[5.91,2.69,1.19,-2.61],[6.50,2.23,.91,-2.60]],.39);

}

function hyakuPack(a,s){
  a.tube(iron,[s*1.62,5.03,-3.12],[s*2.39,7.06,-4.37],.37,.44);
  panel(a,ochre,[[1.82,3.35,-4.27],[3.20,3.94,-4.41],[4.57,13.84,-4.67],[3.84,14.38,-4.66],[2.55,13.81,-4.70]],.96,s);
  panel(a,gold,[[1.91,4.01,-4.18],[2.98,4.34,-4.30],[4.27,13.57,-4.52],[3.68,14.08,-4.50],[2.70,13.54,-4.56]],.47,s);
  a.box(link,[s*2.48,5.23,-3.62],[.30,2.74,.54],[-.18,0,-s*.11]);
  bell(a,s*1.18,2.41,-3.34,.77);
}

function kampferPack(a,s){
  a.ball(cobalt,[s*1.27,4.88,-3.03],[1.33,1.80,.98]);
  bell(a,s*1.23,3.05,-3.30,.85);
  // The paired giant bazookas are slung vertically on the back, muzzles above the shoulders.
  const x=s*2.33;
  a.tube(iron,[x,1.37,-4.16],[s*3.35,11.50,-4.55],.57,.61);
  a.tube(black,[s*3.35,11.50,-4.55],[s*3.48,12.87,-4.61],.72,.70);
  a.cylinder(link,[s*3.48,12.89,-4.61],.51,.51,.07);
  a.box(steel,[s*2.55,4.23,-4.65],[1.45,2.06,1.18],[0,0,-s*.10]);
  a.box(link,[s*2.68,4.78,-4.64],[1.50,.34,1.22],[0,0,-s*.10]);
}

function zephyrPack(a,s){
  a.tube(link,[s*1.14,4.62,-2.97],[s*2.64,5.72,-4.01],.43,.50);
  a.ball(blue,[s*2.39,5.53,-3.80],[1.33,1.42,1.13]);
  housing(a,shadow,[[2.29,1.08,1.19,-4.19,s*2.77],[3.67,1.40,1.52,-4.22,s*2.87],[7.50,1.67,1.71,-4.42,s*3.37],[9.91,1.28,1.52,-4.68,s*3.64],[10.50,.60,.90,-4.79,s*3.67]],.77,26);
  housing(a,white,[[4.82,1.51,1.50,-4.36,s*3.03],[6.48,1.68,1.65,-4.42,s*3.20],[7.67,1.67,1.70,-4.47,s*3.35],[9.79,1.31,1.57,-4.67,s*3.62],[10.48,.61,.91,-4.81,s*3.66]],.73,26);
  bell(a,s*2.78,2.57,-4.30,1.22,1.25);
  a.tube(steel,[s*2.65,6.84,-5.89],[s*3.23,9.38,-6.00],.10,.10,10);
}

function unicornPack(a,s){
  housing(a,0x343f4f,[[2.80,.83,1.12,-3.32,s*1.52],[3.13,1.09,1.28,-3.30,s*1.52],[6.92,1.13,1.20,-3.28,s*1.59],[7.47,.84,1.02,-3.24,s*1.62]],.28,12);
  bell(a,s*1.48,2.78,-3.35,.88);
  a.tube(steel,[s*1.57,6.43,-3.56],[s*2.50,7.96,-3.70],.42,.39);
  a.tube(white,[s*2.50,7.96,-3.70],[s*3.45,9.68,-3.89],.35,.29);
}

function xiPack(a,s){
  panel(a,shadow,[[1.26,7.03,-2.91],[4.62,9.82,-3.79],[7.88,11.82,-4.55],[6.32,5.19,-4.84],[3.45,-.79,-5.00],[2.51,3.67,-4.35]],.66,s);
  panel(a,white,[[1.65,6.95,-2.77],[4.79,9.62,-3.65],[7.53,11.28,-4.45],[5.94,5.51,-4.66],[3.58,.05,-4.80]],.37,s);
  panel(a,0x385c83,[[2.87,4.69,-4.03],[5.88,8.12,-4.22],[5.30,4.94,-4.45],[3.30,.73,-4.66]],.23,s);
  bell(a,s*1.29,2.19,-3.66,.98);
}

function hips(a,p,id){
  const round=id==='kampfer',xi=id==='xi-gundam';
  housing(a,link,[[-1.60,2.21,1.31],[-.50,3.22,1.62],[1.42,2.99,1.51]],.55);
  housing(a,p.trim,[[.62,2.99,1.65],[.85,3.45,1.89],[1.38,3.32,1.73]],.45);
  for(const s of sides){
    if(round){
      a.ball(sea,[s*2.50,-.49,-.11],[1.33,1.48,1.59]);
      port(a,s*2.55,-.45,1.35,.55);
      a.tube(link,[s*3.43,.72,-.47],[s*3.91,-2.28,-.78],.23,.24);
      a.tube(0x869482,[s*3.90,-2.23,-.78],[s*4.06,-3.17,-.86],.45,.16);
    } else {
      const bottom=xi?-5.55:id==='hyaku-shiki'?-2.35:-3.28;
      panel(a,p.trim,[[.48,1.28,1.90],[2.84,1.05,1.72],[3.45,bottom+.46,2.21],[1.57,bottom,2.59],[.72,bottom+.24,2.52]],.66,s);
      panel(a,p.armor,[[.68,1.02,2.01],[2.63,.89,1.86],[3.11,bottom+.73,2.40],[1.52,bottom+.29,2.69]],.27,s);
      housing(a,p.armor,[[bottom+.15,.37,.95,-.42,s*3.14],[bottom+.59,.55,1.49,-.26,s*3.39],[.58,.59,1.49,-.25,s*3.30],[1.19,.36,1.12,-.34,s*3.19]],.37);
      stroke(a,id==='unicorn-gundam'?iron:p.lip,.97,.53,2.17,2.62,.40,.075,s);
    }
  }
  panel(a,round?deepBlue:p.chest,[[-.79,1.30,2.03],[.79,1.30,2.03],[.64,-1.63,2.45],[0,-2.05,2.57],[-.64,-1.63,2.45]],.40);
  if(id==='gundam-gp01fb')a.box(amber,[0,.06,2.43],[.89,.77,.13]);
}

function lettering(a,s) {
  // Raised black 百 on the front face of each Hyaku Shiki shoulder, written in seven strokes.
  const ink=0x303036,z=1.99;
  for(const [x,y,X,Y] of [[.02,.97,1.49,.97],[.76,.93,.57,.63],[.20,.57,1.33,.57],[.20,.57,.20,-.49],[1.33,.57,1.33,-.49],[.20,.07,1.33,.07],[.20,-.49,1.33,-.49]]) stroke(a,ink,x,y,z,X,Y,.105,s);
}

function arm(a,p,id,part,s){
  const upper=part.startsWith('u'),round=id==='kampfer',xi=id==='xi-gundam',hyaku=id==='hyaku-shiki',uc=id==='unicorn-gundam';
  a.cylinder(iron,[0,-.20,0],upper?1.15:.96,upper?1.15:.96,upper?2.07:1.86,axle,18);
  if(upper){
    housing(a,link,[[-5.26,.89,.93],[-4.57,1.09,1.14],[-1.88,1.14,1.23],[-1.05,1.02,1.14]],.66);
    if(!round)housing(a,p.armor,[[-4.89,.91,.97],[-4.36,1.13,1.20],[-2.17,1.22,1.22],[-1.57,1.03,1.09]],.51);
    if(round){
      a.ball(p.trim,[s*.40,.15,0],[2.13,1.85,2.03]);
      a.ball(p.armor,[s*.51,.51,-.02],[2.11,1.82,2.0]);
      if(s>0){
        for(const [x,y,z,X,Y,Z,r] of [[.31,1.75,.37,.47,3.16,.69,.54],[1.24,1.43,.85,2.17,2.73,1.48,.58],[1.63,.89,-.16,3.13,1.68,-.63,.53]]) a.tube(cobalt,[x,y,z],[X,Y,Z],r,.032,16);
      } else port(a,s*.67,.70,1.89,.75,amber);
      a.tube(iron,[0,-1.89,0],[s*.31,-5.02,-.13],.69,.52);
      for(let i=0;i<4;i++)a.cylinder(steel,[0,-2.11-i*.58,0],.82,.79,.15,undefined,16);
    }else if(xi){
      // Minovsky flight armor crowns the upper arm; two overlapping triangular shells.
      panel(a,p.trim,[[-1.90,1.18,1.41],[.76,2.53,1.92],[5.37,5.42,.06],[4.47,1.27,1.52],[2.59,-2.02,1.15],[.46,-2.63,1.59]],3.05,s);
      panel(a,p.armor,[[-1.37,1.18,1.73],[.88,2.19,2.12],[5.12,5.16,.31],[4.11,1.42,1.83],[2.42,-1.63,1.60],[.55,-2.13,1.94]],.61,s);
      panel(a,steel,[[2.36,2.52,1.82],[4.55,4.52,.85],[4.12,3.17,1.15],[3.00,2.19,1.83]],.11,s);
      stroke(a,link,.33,.61,2.12,2.09,1.44,.095,s);
    } else {
      housing(a,p.trim,[[-1.38,1.55,1.67,0,s*.26],[-1.01,2.05,1.91,0,s*.48],[1.18,2.07,1.80,0,s*.50],[1.59,1.67,1.43,0,s*.55]],.32,14);
      panel(a,p.armor,[[-1.26,.96,1.83],[-.62,1.65,1.59],[1.93,1.89,1.44],[2.43,1.51,1.49],[2.30,-.31,1.81],[1.49,-1.24,1.84],[-1.26,-1.04,1.82]],.41,s);
      if(hyaku)lettering(a,s);
      else if(uc){
        stroke(a,p.trim,-.42,.93,1.88,1.66,1.18,.11,s);
        stroke(a,iron,-.39,-.57,1.91,1.54,-.54,.16,s);
      }else{
        port(a,s*.82,.16,1.94,.72,steel);
        a.tube(link,[s*.53,.65,-1.81],[s*.60,1.09,-2.62],.57,.66);
      }
    }
  } else {
    housing(a,p.trim,[[-5.62,.68,.73],[-4.81,1.04,1.14],[-1.56,1.38,1.47],[-.72,1.03,1.14]],round?.80:.45);
    housing(a,p.armor,[[-4.85,.93,1.06],[-4.38,1.13,1.27],[-2.01,1.37,1.45],[-1.13,1.22,1.37]],round?.83:.40);
    panel(a,p.lip,[[.05,-1.34,1.35],[.68,-1.60,1.19],[.58,-3.84,1.25],[.18,-4.20,1.29]],.08,s);
    if(uc){
      panel(a,iron,[[-.51,-1.57,1.47],[.25,-1.36,1.51],[.38,-3.29,1.33],[-.05,-4.01,1.29]],.08,s);
      a.tube(white,[s*.72,-1.37,-.65],[s*.76,-4.61,-.79],.29,.27);
    }
    a.cylinder(iron,[0,-5.42,.05],.74,.73,.71);
  }
}

function leg(a,p,id,part,s){
  const round=id==='kampfer',hyaku=id==='hyaku-shiki',xi=id==='xi-gundam',uc=id==='unicorn-gundam',fb=id==='gundam-gp01fb';
  if(part.startsWith('thigh')){
    a.ball(link,[0,-.39,0],[1.24,1.13,1.11]);
    housing(a,iron,[[-7.58,1.08,1.01],[-6.54,1.39,1.31],[-2.60,1.33,1.37],[-1.05,1.04,1.09]],.71);
    housing(a,p.trim,[[-6.81,1.17,1.28,-.01],[-5.54,1.56,1.56],[-2.70,round?1.91:1.66,1.67],[-1.46,1.29,1.39]],round?.86:.49);
    housing(a,p.armor,[[-6.34,1.28,1.35,.06],[-5.80,1.47,1.52,.06],[-2.47,round?1.91:1.67,1.69],[-1.81,1.49,1.53]],round?.88:.46);
    if(hyaku)for(const side of sides)a.tube(steel,[side*.85,-6.48,-.88],[side*.61,-7.79,-.47],.20,.18);
    if(uc)stroke(a,link,-.61,-5.19,1.62,.68,-5.63,.13,s);
    return;
  }
  if(part.startsWith('shin')){
    a.cylinder(link,[0,.07,0],1.18,1.18,2.55,axle,20);
    a.cylinder(steel,[s*1.30,.05,0],.86,.86,.17,axle,18);
    a.tube(iron,[0,-.26,0],[0,-9.82,0],.78,.91);
    if(hyaku){
      for(const x of [-.57,.57]){
        a.tube(steel,[x,-1.33,-.38],[x,-8.53,-.32],.22,.22);
        a.tube(iron,[x,-3.66,-.37],[x,-7.67,-.33],.34,.30);
      }
      panel(a,gold,[[-1.09,1.28,1.18],[.36,1.45,1.25],[1.03,.31,1.42],[.90,-2.53,1.36],[.19,-4.86,1.30],[-.78,-3.04,1.34]],.77,s);
      housing(a,ochre,[[-9.63,1.36,1.18],[-8.37,1.29,1.15],[-7.41,1.19,.89]],.48);
      panel(a,gold,[[.52,-4.39,1.12],[1.40,-3.39,.31],[1.73,-8.69,.46],[.86,-9.32,1.40],[.34,-7.51,1.10]],.99,s);
    }else{
      housing(a,p.trim,[[-9.76,1.37,1.52,.05],[-9.20,1.67,1.75],[-6.56,round?1.88:1.59,1.62,-.10],[-2.99,1.28,1.28,-.04],[-1.04,1.16,1.18]],round?.81:.44);
      housing(a,p.armor,[[-8.96,1.45,1.52,-.05],[-8.30,round?1.85:1.69,1.67,-.15],[-5.01,round?1.68:1.48,1.56,-.13],[-2.22,1.18,1.16]],round?.87:.43);
      panel(a,p.armor,[[-1.07,1.41,1.10],[.75,1.55,1.12],[1.19,.04,1.47],[.62,-2.94,1.50],[.12,-4.0,1.53],[-.89,-1.69,1.54]],.82,s);
      if(round){
        port(a,s*.28,-7.27,1.47,.71);
        a.ball(cobalt,[s*1.31,-6.57,-.15],[1.14,1.92,1.33]);
        bell(a,s*1.25,-8.50,-.11,.70);
      }
      if(fb){
        housing(a,white,[[-9.90,1.65,1.48],[-9.41,2.18,1.97],[-7.64,2.19,1.68],[-6.43,1.68,1.47]],.50);
        port(a,s*.39,-8.63,1.84,.57,steel);
        bell(a,s*1.50,-9.04,-.83,.62);
      }
      if(xi)panel(a,white,[[.62,-3.04,.92],[1.44,-2.05,.31],[2.29,-9.21,.52],[1.62,-9.29,1.62],[1.03,-7.51,1.43]],.85,s);
      if(uc){
        for(const side of sides)panel(a,link,[[.53,-3.54,1.44],[.84,-4.50,1.36],[1.16,-8.17,1.49],[.94,-8.40,1.66]],.06,side);
      }
    }
    return;
  }
  housing(a,p.sole,[[-1.78,1.45,2.33,.64],[-1.58,round?1.80:1.58,2.62,.69],[-.77,round?1.73:1.52,2.39,.57],[-.56,1.24,1.79,.36]],round?.76:.43);
  housing(a,p.armor,[[-.94,1.41,1.88,.13],[-.54,1.52,2.03,.16],[.58,1.22,1.43,-.25],[1.19,.79,1.02,-.36]],round?.80:.40);
  if(!round)panel(a,p.sole,[[-1.34,-1.52,3.10],[1.34,-1.52,3.10],[1.02,-.88,2.94],[0,-.54,2.68],[-1.02,-.88,2.94]],.46);
}

function surfaceDetail(a,p,id,part,s) {
  const kampfer=id==='kampfer',hyaku=id==='hyaku-shiki',uc=id==='unicorn-gundam',xi=id==='xi-gundam',fb=id==='gundam-gp01fb';
  if(part==='torso'){
    // The rear service cover sits between the two articulated propulsion mounts.
    a.box(link,[0,4.83,-3.89],[2.24,2.12,.26]);
    for(let i=0;i<5;i++)a.box(steel,[0,4.02+i*.37,-4.06],[1.91,.145,.17],[-.23,0,0]);
    for(const side of sides){
      a.box(iron,[side*2.93,4.11,-1.63],[.55,2.22,1.12],[0,0,-side*.14]);
      a.tube(steel,[side*2.64,2.49,-1.64],[side*3.05,3.67,-1.81],.13,.13,9);
      if(kampfer){
        // Rounded clavicles, a recessed cowl and exposed feeds below the cockpit.
        housing(a,sea,[[3.87,.81,.44,1.81,side*1.45],[4.89,1.45,.76,1.86,side*1.73],[5.73,1.60,.73,1.65,side*1.82],[6.24,1.28,.47,1.46,side*1.80]],.81);
        for(let i=0;i<6;i++){
          const k=i/5;
          a.ball(0x647782,[side*(2.04+.65*Math.sin(k*Math.PI)),1.22+k*1.58,1.12+.59*k],[.32,.22,.32]);
        }
        stroke(a,deepBlue,.82,5.18,2.59,2.74,5.60,.083,side);
      }else if(xi){
        panel(a,white,[[.57,6.67,2.34],[2.13,7.25,1.66],[3.94,8.52,.40],[3.62,6.16,1.85],[1.17,5.64,2.47]],.48,side);
        panel(a,shadow,[[1.03,3.41,2.57],[2.14,3.72,2.34],[2.04,2.28,2.34],[1.51,1.93,2.41]],.43,side);
      }else{
        panel(a,uc?p.armor:iron,[[1.63,3.25,2.18],[3.16,3.53,1.93],[3.59,3.06,1.66],[2.50,2.58,2.04],[1.74,2.77,2.22]],.30,side);
        for(let i=0;i<2;i++)a.box(steel,[side*(3.15+i*.33),5.96,1.84],[.15,.11,.07]);
      }
    }
    if(kampfer){
      housing(a,p.armor,[[2.24,.80,.41,1.83],[2.79,1.51,.74,1.98],[3.92,1.61,.79,1.99],[4.58,1.21,.66,2.00]],.76);
      panel(a,deepBlue,[[-1.04,3.03,2.66],[-.78,3.43,2.77],[.78,3.43,2.77],[1.04,3.03,2.66],[.69,2.65,2.62],[-.69,2.65,2.62]],.11);
      for(let i=0;i<3;i++)a.box(steel,[0,2.82+i*.18,2.81],[1.29,.075,.076]);
    }
    if(uc)for(const side of sides){
      panel(a,p.armor,[[.24,.28,1.79],[2.35,.13,1.49],[2.24,2.37,1.73],[.42,2.40,2.00]],.28,side);
      stroke(a,p.trim,.47,1.01,1.94,1.86,.83,.085,side);
    }
    return;
  }
  if(part==='head'){
    if(kampfer){for(const side of sides)port(a,side*.62,2.86,1.40,.164,steel);return;}
    for(const side of sides){
      a.cylinder(iron,[side*1.52,2.39,.42],.33,.36,.36,axle,14);
      for(let i=0;i<3;i++)stroke(a,iron,.88,.93+.17*i,1.50,1.16,1.10+.17*i,.061,side);
      if(!hyaku)panel(a,p.armor,[[.73,2.69,1.64],[1.60,2.68,1.15],[1.43,2.51,1.37],[.88,2.47,1.59]],.14,side);
    }
    return;
  }
  if(part==='hips'){
    for(const side of sides){
      if(kampfer){
        a.tube(steel,[side*1.39,.08,1.70],[side*2.04,-.47,1.49],.19,.17,12);
      }else{
        panel(a,p.lip,[[1.03,.72,2.01],[2.64,.63,1.91],[2.45,.45,1.95],[.96,.53,2.06]],.059,side);
        for(let i=0;i<2;i++)stroke(a,p.trim,1.71,-1.07-i*.31,2.41,2.62,-.88-i*.31,.080,side);
      }
    }
    return;
  }
  if(part.startsWith('uArm')){
    // Shoulder axle end cap, an oil line and its banded cylinder under the shoulder.
    a.cylinder(black,[s*1.12,-1.57,-.17],.51,.57,.24,axle,16);
    a.cylinder(steel,[s*1.25,-1.57,-.17],.34,.38,.13,axle,14);
    a.tube(iron,[s*.70,-1.73,-.81],[s*.66,-4.77,-.72],.22,.18,10);
    a.tube(steel,[s*.66,-3.89,-.74],[s*.63,-5.03,-.61],.15,.13,10);
    if(kampfer){
      for(let i=0;i<3;i++)a.ball(0x668799,[s*(.02+i*.40),1.25-i*.21,1.85],[.11,.11,.12]);
    }
    if(xi){
      panel(a,iron,[[.73,-1.08,1.90],[2.24,-.50,1.70],[1.86,-1.11,1.71],[1.30,-1.57,1.76]],.13,s);
      for(let i=0;i<3;i++)stroke(a,steel,1.13+i*.18,-1.12,1.91,1.43+i*.18,-.79,.06,s);
    }
    return;
  }
  if(part.startsWith('fArm')){
    // The cuff covers the wrist, but leaves the elbow spindle and rear piston visible.
    a.cylinder(steel,[s*.99,-.23,0],.62,.62,.17,axle,18);
    a.cylinder(black,[s*1.10,-.23,0],.37,.37,.06,axle,12);
    a.tube(steel,[s*.55,-.49,-.54],[s*.66,-2.51,-1.02],.13,.17,10);
    panel(a,p.trim,[[-.76,-4.32,1.06],[.75,-4.32,1.06],[.61,-4.79,1.08],[-.55,-4.79,1.08]],.17,s);
    for(let i=0;i<2;i++)stroke(a,iron,-.59,-2.26-.30*i,1.41,-.15,-2.38-.30*i,.081,s);
    return;
  }
  if(part.startsWith('thigh')){
    if(!kampfer){
      panel(a,p.lip,[[-.98,-2.46,1.37],[-.59,-2.16,1.69],[-.17,-2.28,1.72],[-.51,-5.96,1.53],[-.83,-6.12,1.36]],.12,s);
      stroke(a,p.trim,.16,-3.01,1.70,.70,-3.31,.072,s);
      stroke(a,p.trim,.70,-3.31,1.70,.82,-4.86,.071,s);
    }
    a.tube(steel,[s*.62,-5.64,-1.35],[s*.81,-7.33,-.86],.17,.14,10);
    a.tube(link,[s*.58,-5.26,-1.39],[s*.68,-6.25,-1.20],.26,.23,12);
    return;
  }
  if(part.startsWith('shin')){
    a.cylinder(iron,[s*1.40,.06,0],.57,.62,.094,axle,18);
    a.cylinder(link,[s*1.46,.06,0],.28,.33,.064,axle,15);
    if(kampfer){a.cylinder(steel,[s*1.92,-7.12,-.12],.48,.60,.19,axle,18);return;}
    panel(a,p.armor,[[-.69,1.12,1.22],[.47,1.25,1.21],[.87,.22,1.57],[.49,-1.17,1.61],[-.38,-1.62,1.62],[-.67,-.12,1.61]],.18,s);
    for(let i=0;i<2;i++)stroke(a,iron,-.40,.49-i*.28,1.71,.51,.59-i*.28,.077,s);
    if(!hyaku){
      a.tube(steel,[s*.78,-4.38,-1.27],[s*1.08,-8.00,-1.49],.18,.16,10);
      a.box(iron,[s*.73,-6.82,-1.62],[.72,1.66,.21]);
      for(let i=0;i<3;i++)a.box(steel,[s*.73,-7.39+i*.45,-1.77],[.66,.13,.17],[-.16,0,0]);
    }
    if(xi)panel(a,white,[[.45,-5.68,1.70],[1.58,-4.17,1.08],[2.03,-8.43,1.32],[1.63,-9.16,1.74],[.70,-8.20,1.82]],.43,s);
    if(fb)stroke(a,p.trim,-.79,-7.79,1.78,.05,-7.58,.09,s);
  }
}

function shield(a,p,id) {
  const uc=id==='unicorn-gundam',xi=id==='xi-gundam';
  if(!uc&&!xi&&id!=='gundam-gp01fb')return;
  const outline=xi?[[-2.08,3.18],[.40,4.40],[2.11,3.34],[1.69,-3.01],[.38,-9.82],[-1.31,-6.10]]:
    uc?[[-1.87,4.15],[0,4.77],[1.92,4.06],[1.61,-5.48],[0,-8.69],[-1.64,-5.52]]:
    [[-2.14,3.33],[-1.26,4.04],[1.26,4.04],[2.14,3.33],[1.85,-4.89],[0,-7.28],[-1.82,-4.91]];
  const surface=(edge,z,scale=1)=>edge.map(([x,y])=>[x*scale,y*scale,z-.08*Math.abs(x)]);
  panel(a,iron,surface(outline,.33),.65);
  panel(a,p.trim,surface(outline,.58,.98),.24);
  panel(a,p.armor,surface(outline,.75,.93),.23);
  if(uc){
    for(const s of sides){
      panel(a,link,[[.14,3.28,.80],[1.43,3.66,.70],[1.20,2.53,.74],[.30,1.04,.88]],.07,s);
      panel(a,p.trim,[[.31,1.21,.87],[1.31,-.19,.75],[1.37,-4.43,.75],[.24,-5.92,.89]],.07,s);
    }
    panel(a,0xd8dfdf,[[-.25,3.89,.87],[.25,3.89,.87],[.29,-5.93,.90],[0,-7.43,.86],[-.29,-5.93,.90]],.14);
  }else if(xi){
    panel(a,blue,[[-1.42,2.98,.72],[.29,3.67,.83],[1.51,2.89,.76],[1.01,-.48,.80],[-.84,-1.67,.77]],.10);
    stroke(a,red,-.64,-2.28,.81,.21,-6.58,.23);
  }else{
    panel(a,shadow,[[-1.65,2.55,.72],[1.65,2.55,.72],[1.27,-2.39,.74],[0,-3.12,.87],[-1.27,-2.39,.74]],.12);
    panel(a,p.armor,[[-1.44,2.29,.84],[1.44,2.29,.84],[1.10,-2.23,.87],[0,-2.81,.97],[-1.10,-2.23,.87]],.09);
    a.box(0xc29e39,[0,1.04,.98],[.34,1.27,.09]);
    a.box(0xc29e39,[0,1.17,.99],[1.05,.25,.09]);
  }
}

function horn(a,s,inner=false) {
  // Each half has a pearl outer plate and a gold inner face. They share a hinge.
  if(!inner){panel(a,0xe5e1cb,[[.02,0,.01],[.36,.39,.12],[.32,1.48,.07],[.04,3.82,-.39]],.29,s);return;}
  panel(a,0xeeba45,[[.02,.22,.06],[.22,.48,.13],[.23,1.37,.11],[.03,3.53,-.30]],.044,s);
}

function psychoFrame(a,part,s){
  if(part==='torso'){
    for(const k of sides){
      stroke(a,psycho,.91,5.00,2.56,2.69,4.74,.28,k,true);
      stroke(a,psycho,1.03,4.88,2.55,.70,3.36,.22,k,true);
      stroke(a,psycho,1.34,2.17,1.95,2.15,2.40,.20,k,true);
    }
  }else if(part.startsWith('shin')){
    for(const k of sides)panel(a,psycho,[[.47,-3.58,1.60],[.77,-4.54,1.47],[1.10,-8.02,1.62],[.93,-8.15,1.72]],.035,k,true);
  }else if(part.startsWith('fArm')){
    stroke(a,psycho,-.32,-1.67,1.50,.09,-3.48,.19,s,true);
  }
}

const packs={'hyaku-shiki':hyakuPack,kampfer:kampferPack,'unicorn-gundam':unicornPack,'xi-gundam':xiPack,'gundam-gp01fb':zephyrPack};
const equipmentCache=new Map();
function transformed(shape,method,...values) {
  for(const geometry of [shape.solid,shape.glow])if(geometry)geometry[method](...values);
  return shape;
}

function mirror(shape){
  for(const geometry of [shape.solid,shape.glow]){
    if(!geometry)continue;
    geometry.scale(-1,1,1);
    const index=geometry.index.array;
    for(let i=0;i<index.length;i+=3){const a=index[i];index[i]=index[i+2];index[i+2]=a;}
  }
  return shape;
}

// Equipment uses the same hand axis as the native beam rifle: muzzle along +Z.
export function archiveUCEquipment(T,id,part){
  if(!profiles[id]||part!=='rifle')return null;
  if(equipmentCache.has(id))return equipmentCache.get(id);
  const a=casting(T,.10),p=profiles[id],shotgun=id==='kampfer',magnum=id==='unicorn-gundam',xi=id==='xi-gundam';
  const casing=xi?0xc7d2d5:magnum?0x526479:shotgun?0x596365:0x536370;
  a.box(link,[0,.28,1.01],[1.31,1.67,7.75]);
  a.box(casing,[0,.64,1.88],[1.45,1.44,5.57]);a.box(iron,[0,.11,-2.63],[1.11,1.40,2.51]);
  a.box(black,[0,-1.36,.35],[.78,2.25,1.01],[-.20,0,0]);
  if(shotgun){
    a.cylinder(iron,[0,.72,7.40],.44,.44,9.63,front,18);
    a.cylinder(black,[0,.05,6.43],.30,.30,7.79,front,16);
    for(let i=0;i<6;i++)a.cylinder(0x574e43,[0,.07,4.74+i*.44],.62,.62,.33,front,16);
    a.box(0x4a4941,[0,.07,-4.77],[.94,1.70,3.20],[.16,0,0]);
    a.cylinder(black,[0,.72,12.19],.35,.35,.06,front,12);
  } else {
    a.cylinder(casing,[0,.67,8.14],magnum?.70:.45,magnum?.80:.52,8.44,front,16);
    a.cylinder(link,[0,.67,12.72],magnum?.78:.50,magnum?.67:.53,1.22,front,18);
    a.cylinder(black,[0,.67,13.34],magnum?.57:.35,magnum?.57:.35,.043,front,16);
    a.box(iron,[0,1.67,2.13],[.59,.52,4.68]);
    a.cylinder(iron,[-.74,2.24,2.12],.48,.51,2.49,front,16);
    a.cylinder(p.optics,[-.74,2.24,3.39],.36,.36,.05,front,16,true);
    if(magnum)for(let i=0;i<5;i++)a.box(0x889495,[0,-1.08,2.14+.64*i],[1.00,1.37,.49]);
    else a.box(0x6c7780,[0,-1.33,3.24],[.83,1.89,1.40],[-.13,0,0]);
  }
  const geometry=a.end();equipmentCache.set(id,geometry);return geometry;
}

function saber(a,id) {
  const tonfa=id==='unicorn-gundam';
  a.cylinder(iron,[0,.00,.03],.41,.44,2.9,front,16);
  a.cylinder(0xb4bdc2,[0,.00,1.72],.55,.53,.76,front,18);
  for(let j=0;j<3;j++)a.cylinder(link,[0,.00,-.89+j*.54],.46,.46,.12,front,12);
  a.cylinder(tonfa?0xff4862:0xfc69a8,[0,0,10.47],.36,.49,16.8,front,14,true);
  a.cylinder(0xffbfd3,[0,0,18.95],.018,.36,1.32,front,14,true);
}

function megaLauncher(a) {
  const dark=0x3e4e50, rail=0x798a83;
  a.box(link,[0,1.23,-.43],[2.34,2.52,10.4]);
  a.box(dark,[0,1.48,.62],[2.62,2.37,8.94]);
  for(const s of sides){
    a.box(rail,[s*1.33,1.28,3.51],[.28,1.62,11.83]);
    a.box(dark,[s*1.35,.19,-1.79],[.45,.54,6.28]);
    a.tube(steel,[s*1.24,.10,-.92],[s*2.46,-2.54,-4.87],.26,.26);
  }
  a.box(iron,[0,1.72,9.27],[2.08,1.96,13.74]);
  a.cylinder(rail,[0,1.81,19.44],.84,.94,10.7,front,20);
  for(let i=0;i<3;i++)a.cylinder(dark,[0,1.81,16.02+i*3.18],.99,.99,.60,front,18);
  a.cylinder(link,[0,1.81,24.87],1.08,1.05,1.48,front,22);
  a.cylinder(0xf0c87b,[0,1.81,25.64],.61,.61,.061,front,20,true);
  a.box(black,[0,3.17,2.53],[.96,1.34,2.59]);
  a.box(0x91d4a4,[0,3.35,3.86],[.63,.55,.05]);
}

function mineReel(a) {
  // Short section leaves the launcher. The combat effect continues the chain to its target.
  a.box(steel,[0,-.12,.47],[.62,1.30,2.17]);
  a.tube(link,[0,0,1.20],[0,.14,7.81],.14,.14);
  for(let i=0;i<4;i++){
    const z=1.73+i*1.77;
    a.cylinder(iron,[0,.11,z],.66,.72,.56,undefined,16);
    a.cylinder(0x76774e,[0,.43,z],.49,.64,.23,undefined,16);
    a.ball(0xd29c65,[0,.57,z],[.16,.08,.16]);
  }
}

export function buildArchiveUC(T,def,id) {
  const p=profiles[id];
  if(!p)return null;
  const r=def.R||1,scale=def.scale*r,parts={};
  const add=(name,parent,pivot,draw)=>{
    def.parts[name]={parent,pivot:pivot.map(x=>x*r),model:null};
    const a=casting(T,scale);draw(a);parts[name]=a.end();
  };
  for(const name of Object.keys(def.parts)){
    const a=casting(T,scale),s=name.endsWith('R')?-1:1;
    if(name==='torso')torso(a,p,id);
    else if(name==='hips')hips(a,p,id);
    else if(name==='head'){if(id==='kampfer')kampferHead(a);else federationHead(a,p,id);}
    else if(/^[uf]Arm[LR]$/.test(name))arm(a,p,id,name,s);
    else if(/^(shin|thigh)[LR]$/.test(name))leg(a,p,id,name,s);
    else if(name==='hand')drawGmArm(a,'hand',def);
    else if(name==='handL')shield(a,p,id);
    surfaceDetail(a,p,id,name,s);
    parts[name]=a.end();
    if(name==='handL')transformed(parts[name],'rotateY',Math.PI/2);
  }
  for(const s of sides){
    const suffix=s<0?'R':'L';
    add('foot'+suffix,'shin'+suffix,[0,-10.20,0],a=>leg(a,p,id,'foot',s));
    const name='archivePod'+suffix,mount=[s*1.70,4.28,-3.01];
    add(name,'torso',mount,a=>packs[id](a,s));
    transformed(parts[name],'translate',...mount.map(v=>-v*scale));
  }
  add('archivePalmL','fArmL',[0,-5.90,0],a=>drawGmArm(a,'hand',def));
  mirror(parts.archivePalmL);
  if(id==='unicorn-gundam'){
    for(const s of sides){
      const suffix=s<0?'R':'L';
      add('archiveHorn'+suffix,'head',[s*.032,3.13,1.47],a=>horn(a,s));
      add('archiveHornInner'+suffix,'archiveHorn'+suffix,[0,0,0],a=>horn(a,s,true));
    }
    add('archiveTonfaL','fArmL',[.83,-4.79,.42],a=>saber(a,id));
    add('psychoShield','handL',[0,0,0],a=>{
      for(const s of sides){
        stroke(a,psycho,.25,1.50,.95,1.44,3.54,.28,s,true);
        stroke(a,psycho,.24,.93,.95,1.27,-.78,.24,s,true);
      }
    });
    transformed(parts.psychoShield,'rotateY',Math.PI/2);
    for(const parent of ['torso','fArmL','fArmR','shinL','shinR'])add('psycho'+parent,parent,[0,0,0],a=>psychoFrame(a,parent,parent.endsWith('R')?-1:1));
  }
  def.parts.archiveRifle={parent:'hand',pivot:[0,0,0],model:null};
  parts.archiveRifle=archiveUCEquipment(T,id,'rifle');
  add('archiveSaber',id==='unicorn-gundam'?'fArmR':'hand',id==='unicorn-gundam'?[-.83,-4.79,.42]:[0,0,0],a=>saber(a,id));
  if(id==='hyaku-shiki')add('archiveMega','hand',[0,0,0],megaLauncher);
  if(id==='kampfer')add('archiveMine','hand',[0,0,0],mineReel);
  if(id==='gundam-gp01fb')for(const s of sides){
    const suffix=s<0?'R':'L';
    add('archiveBurn'+suffix,'archivePod'+suffix,[s*1.08,-2.48,-1.29],a=>{
      a.cylinder(0x689ef8,[0,-1.11,0],.70,.08,2.22,undefined,14,true);
      a.cylinder(0xc3eaff,[0,-.53,.02],.56,.16,1.06,undefined,14,true);
    });
  }
  // Record it here as well so the pose hook works for players, preview rigs and opponents.
  def.archiveUCId=id;
  return parts;
}

export function updateArchiveUCEquipment(rig,state={}) {
  const id=rig?.def?.archiveUCId,nodes=rig?.nodes;
  if(!id||!nodes?.archivePodL)return;
  const firing=state.mode==='ranged',special=state.mode==='special';
  const t=Math.min(1,Math.max(0,state.progress||0)),action=Math.sin(Math.PI*t);
  const weapon=state.weapon || (state.mode==='melee'?'saber':'rifle');
  const blade=weapon==='saber'||weapon==='dual'||special&&id==='gundam-gp01fb';
  const mega=special&&id==='hyaku-shiki', mine=special&&id==='kampfer';
  nodes.archiveSaber.visible=blade&&!mega&&!mine;
  if(nodes.archiveTonfaL)nodes.archiveTonfaL.visible=nodes.archiveSaber.visible;
  nodes.archiveRifle.visible=!blade&&!mega&&!mine&&!['kick','shield'].includes(weapon);
  if(nodes.archiveMega)nodes.archiveMega.visible=mega;
  if(nodes.archiveMine)nodes.archiveMine.visible=mine;
  if(!rig._ucFinish){
    if(id==='hyaku-shiki'&&rig.solidMat?.isMeshStandardMaterial){
      rig.solidMat.metalness=.53;rig.solidMat.roughness=.36;
    }
    rig._ucFinish=true;
  }
  for(const s of sides){
    const n=nodes[s<0?'archivePodR':'archivePodL'];
    if(id==='kampfer'){
      n.rotation.x=firing && weapon==='launcher'?action*.27:0;
    }else if(id==='gundam-gp01fb'){
      n.rotation.x=(state.moving?-.17:0)-(special?.58:firing?.13:0)*action;
      n.rotation.z=s*(special?.22:0)*action;
      const burn=nodes[s<0?'archiveBurnR':'archiveBurnL'];
      burn.visible=!!state.moving||special;
      burn.scale.y=special?.72+action*1.49:.55;
    }else if(id==='xi-gundam'||id==='hyaku-shiki'){
      n.rotation.z=-s*((state.moving?.11:0)+(special?.46:firing?.09:0)*action);
    }
    if(id==='unicorn-gundam'){
      const hornNode=nodes[s<0?'archiveHornR':'archiveHornL'];
      hornNode.rotation.z=-s*(special?.08+.90*Math.min(1,action*2):.038);
      nodes[s<0?'archiveHornInnerR':'archiveHornInnerL'].visible=special;
    }
  }
  if(id==='unicorn-gundam'){
    for(const part of ['torso','fArmL','fArmR','shinL','shinR'])nodes['psycho'+part].visible=special;
    nodes.psychoShield.visible=special;
  }
}

// Reach points are in the displayed equipment's local frame, including a folded
// tonfa or a braced launcher. Trails and muzzle flashes follow the active pose.
export function archiveUCPoint(rig,kind,side,out){
  const id=rig?.def?.archiveUCId,n=rig?.nodes;
  if(!id||!n?.archiveRifle)return null;
  const scale=rig.def.scale*(rig.def.R||1);
  let node;
  if(kind==='muzzle'){
    if(n.archiveMega?.visible){node=n.archiveMega;out.set(0,1.81,25.68);}
    else if(n.archiveMine?.visible){node=n.archiveMine;out.set(0,.13,7.76);}
    else {node=n.archiveRifle;out.set(0,id==='kampfer'?.72:.67,id==='kampfer'?12.21:13.36);}
  }else if(kind==='edgeBase'||kind==='edgeTip'){
    const blade=side==='L'?n.archiveTonfaL:n.archiveSaber;
    if(blade?.visible){node=blade;out.set(0,0,kind==='edgeTip'?19.61:2.09);}
    else {node=side==='L'?n.archivePalmL:n.hand;out.set(0,-.25,kind==='edgeTip'?1.15:0);}
  }else return null;
  return node.localToWorld(out.multiplyScalar(scale));
}
