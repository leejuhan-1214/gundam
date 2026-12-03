// Original formed armor. TV-series color/model sheets: https://gundam-official.com/series/mobile-suit-gundam
const pi=Math.PI,turn=2*pi,front=[pi/2,0,0],cross=[0,0,pi/2];
export const paint={
  metal:0x73818b,dark:0x303741,black:0x19212a,rubber:0x3d444b,
  zBlue:0x343f7e,zNavy:0x29335f,zOlive:0x657c45,zLight:0x7e9257,
  gBrown:0x704446,gShadow:0x4c3039,gOchre:0xa38d57,gTrim:0xc5aa70,
  aMaroon:0x773d4b,aDark:0x54323e,aTan:0x9d8070,aTrim:0xb39982
};
const {metal,dark,black,rubber,zBlue,zNavy,zOlive,zLight,gBrown,gShadow,gOchre,gTrim,aMaroon,aDark,aTan,aTrim}=paint;
const curve=(v,n)=>Math.sign(v)*Math.pow(Math.abs(v),2/n);
const mix=(a,b,t)=>a+(b-a)*t;
function mesh(T,p,color,verts,faces){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);g.computeVertexNormals();g.userData.armorFinish=true;
  p.base.push({geo:g,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
}
// Continuous armor between latitudinal sections, with sculpted opening angles and a
// non-planar lip. Partial circumferences leave real gaps down to the inner shell.
function casting(T,p,color,rows,{start=-pi,end=pi,warp=null,power=2,steps=48}={}){
  const verts=[],faces=[],whole=Math.abs(end-start-turn)<.0001,columns=whole?steps:steps+1;
  for(let i=0;i<rows.length;i++){
    const [y,rx,rz,zc=0]=rows[i];
    for(let k=0;k<columns;k++){
      const a=mix(start,end,k/steps),sn=Math.sin(a),cs=Math.cos(a);
      const point=[rx*curve(sn,power),y,zc+rz*curve(cs,power)];
      if(warp)warp(point,a,i,rows.length);
      verts.push(...point);
    }
  }
  for(let i=0;i<rows.length-1;i++)for(let k=0;k<steps;k++){
    const a=i*columns+k,b=i*columns+(k+1)%columns;faces.push(a,b,a+columns,a+columns,b,b+columns);
  }
  mesh(T,p,color,verts,faces);
}
// A fitted front lip. Each column has a back-cut underside, a proud crease and
// an upper face, allowing a pointed prow to sweep continuously around the cheeks.
function foldedFront(T,p,color,columns){
  const v=[],ix=[];
  for(const [x,lower,crest,upper] of columns)for(const [y,z] of [lower,crest,upper])v.push(x,y,z);
  for(let n=0;n<columns.length-1;n++)for(let j=0;j<2;j++){
    const a=n*3+j;ix.push(a,a+3,a+1,a+1,a+3,a+4);
  }
  mesh(T,p,color,v,ix);
}
function aperture(p,color,pos,normal,rim,bore){
  const point=(t)=>pos.map((v,i)=>v+normal[i]*t);
  p.bar(color,point(-.105),point(.027),rim);
  p.bar(black,point(.025),point(.041),bore);
  p.bar(dark,point(.040),point(.046),bore*.60);
}
function lens(p,r,z){
  p.disk(0x302037,[0,0,z-.045],r*1.21,.09,front);
  p.disk(0xf66eae,[0,0,z+.01],r,.062,front,true);
  p.ell(0xffa1c2,[0,0,z+.04],[r*.71,r*.71,.042],[0,0,0],true);
  p.ell(0xffe5ee,[-r*.27,r*.30,z+.079],[r*.19,r*.13,.012],[0,0,0],true);
}
function rearNozzle(p,x,y,z,r){
  p.disk(dark,[x,y,z+.064],r*1.13,.26,front);
  p.disk(metal,[x,y,z-.082],r,.064,front);
  p.disk(black,[x,y,z-.122],r*.82,.043,front);p.disk(0x4c6672,[x,y,z-.149],r*.45,.028,front);
}
function zaku(T,{head,scanner,chest,hip}){
  hip.hull(rubber,[0,.52,0],[[-.30,1.19,.86],[.45,1.27,.85]],2.9);
  hip.hull(zOlive,[0,-.09,0],[[-.69,1.75,1.04],[-.51,1.80,1.08],[.41,1.56,1.01],[.57,1.40,.90]],3.0);
  for(const s of [-1,1]){
    hip.hull(zOlive,[s*.97,-.80,.74],[[-1.12,.83,.39,.32,s*.14],[-.97,.87,.44,.32,s*.11],[.50,.56,.38],[.70,.42,.30]],3.8,[.10,s*.07,0]);
    hip.hull(zOlive,[s*1.57,-.71,-.23],[[-1.07,.55,.92,0,s*.21],[-.94,.60,1.0,0,s*.18],[.43,.38,.69],[.58,.28,.58]],3.22);
    hip.hull(zOlive,[s*.79,-.67,-.74],[[-1.13,.76,.41,-.26],[-.96,.78,.43,-.23],[.57,.62,.32]],3.2);
  }
  hip.plate(zLight,[0,-.70,1.11],[[-.38,.60],[.38,.60],[.48,-.92],[.36,-1.02],[-.36,-1.02],[-.48,-.92]],.12,.055,[.14,0,0]);
  chest.hull(zOlive,[0,1.28,0],[[-1.54,1.28,.89],[-.91,1.46,1.05],[.15,1.91,1.32],[1.19,2.10,1.32],[1.77,1.93,1.08],[2.02,1.50,.88]],3.12);
  // The blue cuirass is broad at its collar and tapers to the abdominal lobe.
  // Green structural rails run uninterrupted from the collar to the belt.
  chest.hull(zBlue,[0,.51,.97],[[-.55,.81,.32],[-.36,1.04,.50],[.35,1.13,.53],[.66,1.05,.43]],3.46,[.035,0,0]);
  chest.hull(zNavy,[0,1.41,1.11],[[-.27,1.16,.44],[-.11,1.29,.57],[.31,1.36,.52],[.48,1.29,.37]],3.26);
  chest.hull(zBlue,[0,2.39,.99],[[-.53,1.39,.48],[-.39,1.51,.67],[.40,1.54,.58],[.67,1.33,.37]],3.46);
  for(const s of [-1,1]){
    chest.hull(zLight,[0,0,0],[[-.13,.25,.36,.70,s*1.29],[.68,.27,.41,.89,s*1.50],[1.67,.28,.47,1.00,s*1.70],[2.52,.34,.51,.94,s*1.75],[2.99,.34,.43,.58,s*1.58],[3.20,.25,.25,.27,s*1.49]],3.4);
    chest.hull(zNavy,[s*.52,1.79,-1.51],[[-1.05,.49,.40],[-.78,.54,.58],[.66,.49,.50],[1.18,.31,.37]],3.02);
    chest.disk(metal,[s*.54,.66,-1.55],.40,.25);chest.disk(black,[s*.54,.51,-1.55],.31,.06);
  }
  chest.disk(dark,[0,3.09,-.04],.79,.48);
  head.hull(dark,[0,0,0],[[-.56,.79,.74],[-.22,1.07,.92],[.31,1.11,1.04],[.75,.95,.92],[.99,.62,.65]],2.43);
  const dome=[[-.26,1.06,1.02],[.04,1.18,1.09],[.38,1.22,1.10],[.78,1.13,1.02],[1.12,.89,.81],[1.36,.53,.50],[1.46,.12,.14],[1.47,.013,.018]];
  casting(T,head,zOlive,dome,{power:2.28,warp:(p,a,i)=>{p[1]+=.84*Math.max(0,Math.cos(a))**1.9*Math.max(0,1-i/3);p[2]-=.08;}});
  // Front and side glass are cut apart by the helmet's actual vertical pillars.
  for(const s of [-1,1]){
    const start=s>0?.78:-1.02,end=s>0?1.02:-.78;
    casting(T,head,zOlive,[[-.09,1.14,1.07],[.05,1.18,1.12],[.53,1.17,1.10],[.68,1.14,1.06]],{start,end,power:2.28,steps:6});
    casting(T,head,zOlive,[[-.53,.98,.91],[-.29,1.15,1.06],[.01,1.20,1.09],[.13,1.15,1.06]],{start:s>0?.46:-2.10,end:s>0?2.10:-.46,steps:18,power:2.2});
    head.disk(dark,[s*1.16,-.16,0],.28,.11,cross);head.disk(zOlive,[s*1.23,-.16,0],.20,.055,cross);
  }
  head.hull(zOlive,[0,-.13,0],[[-.64,.44,.36,1.18],[-.48,.61,.49,1.08],[-.22,.61,.45,.94],[.07,.43,.32,.80],[.17,.41,.26,.78]],3.6);
  head.plate(zLight,[0,-.54,1.49],[[-.42,.18],[.41,.18],[.50,-.04],[.34,-.19],[-.34,-.19],[-.50,-.04]],.07,.045,[.17,0,0]);
  for(const y of [-.55,-.63])head.box(dark,[0,y,1.612],[.68,.034,.04],[.18,0,0]);
  head.hull(zOlive,[0,.30,-.90],[[-.18,.53,.20],[.43,.55,.23],[.67,.33,.13]],3.2);
  lens(scanner,.19,1.09);
}

function gogg(T,{hip,chest,head,scanner}){
  hip.hull(gBrown,[0,0,0],[[.06,1.87,1.27],[.50,2.15,1.54],[1.05,2.25,1.59],[1.51,2.17,1.56],[1.71,1.85,1.37]],2.36);
  hip.hull(gShadow,[0,-.27,0],[[-1.81,.88,.85,.04],[-1.05,1.59,1.19],[-.34,2.22,1.53],[.49,2.30,1.55],[.97,1.94,1.31]],2.38);
  for(const s of [-1,1]){
    hip.hull(gBrown,[s*1.0,-.47,.80],[[-1.63,.29,.36,.32,s*.19],[-1.40,.49,.47,.26,s*.17],[-.35,.71,.65,.08],[.56,.71,.59],[.86,.51,.38]],2.68);
    hip.hull(gBrown,[s*1.60,-.36,-.48],[[-1.21,.55,.61],[.17,.81,.82],[.55,.69,.77]],2.7);
  }
  hip.plate(gBrown,[0,.08,1.47],[[-.90,.34],[.90,.34],[.58,-.18],[.30,-.24],[-.18,-.95],[-.59,-.82]],.18,.065);
  chest.hull(gOchre,[0,.60,0],[[-.71,2.20,1.62],[-.42,2.53,1.77],[.47,2.62,1.83],[.78,2.37,1.63]],2.18);
  // The chest has a projecting inverted roof over the weapons belt. At the front
  // it opens in an arch, then pulls down at the flanks toward the shoulder fins.
  chest.hull(gShadow,[0,2.02,-.06],[[-1.11,2.32,1.64],[-.92,2.71,1.89],[.45,2.99,1.99],[1.22,2.38,1.55],[1.53,1.69,1.19]],2.30);
  casting(T,chest,gBrown,[[1.12,2.61,1.92],[1.26,2.74,2.01],[1.98,3.05,2.14],[2.75,3.15,2.05],[3.31,2.64,1.74],[3.56,1.90,1.38],[3.60,1.46,1.20]],{power:2.46,warp:(p,a,i)=>{
    const front=Math.max(0,Math.cos(a)),cheek=Math.abs(Math.sin(a));
    p[1]+=(i<2?.61*front**3-.22*cheek:.08*front);
    if(i>3)p[1]-=.39*front**4*(i-3)/3;
  }});
  const relief=[];
  for(const x of [-2.15,-1.75,-1.11,-.53,0,.53,1.11,1.75,2.15]){
    const u=Math.abs(x)/2.15,outer=1-u*u*.41;
    relief.push([x,[2.65+.48*u,2.08*outer],[2.86+.49*u,2.27*outer],[3.18+.25*u,1.89*outer]]);
  }
  foldedFront(T,chest,gBrown,relief);
  for(const s of [-1,1]){
    const x=s*.73,y=.62;
    chest.disk(gTrim,[x,y,1.80],.49,.22,front);chest.disk(dark,[x,y,1.945],.417,.093,front);
    chest.disk(0xb74836,[x,y,1.999],.344,.044,front);chest.disk(0xe0ad53,[x,y,2.04],.148,.057,front);
    for(let j=0;j<6;j++){
      const a=j*pi/3;chest.bar(gShadow,[x+.14*Math.sin(a),y+.14*Math.cos(a),2.032],[x+.34*Math.sin(a+.33),y+.34*Math.cos(a+.33),2.032],.041);
    }
    aperture(chest,gShadow,[s*1.65,.61,1.65],[s*.36,0,.93],.33,.25);
    chest.bar(gTrim,[s*1.66,.61,1.65],[s*1.71,.61,1.76],.19);
    rearNozzle(chest,s*1.21,2.05,-1.93,.52);
  }

  const cap=[[-.45,1.49,1.36],[-.29,1.69,1.52],[.25,1.66,1.54],[.83,1.41,1.31],[1.19,1.06,.98],[1.45,.57,.50],[1.51,.02,.02]];
  casting(T,head,black,cap,{warp:(p)=>{p[0]*=.964;p[2]*=.958;p[1]-=.047;}});
  casting(T,head,gBrown,cap,{warp:(p,a,i)=>{
    const f=Math.max(0,Math.cos(a)),slit=Math.exp(-((a/.29)**2));
    p[1]+=(.62*f**2+.58*slit)*Math.max(0,1-i/3);
  }});
  casting(T,head,gBrown,[[-.70,1.16,1.03],[-.54,1.59,1.42],[-.26,1.72,1.60],[-.12,1.69,1.62]],{warp:(p,a,i)=>{p[1]+=.37*Math.abs(Math.sin(a))+.18*Math.max(0,Math.cos(a))*(i/3);}});
  lens(scanner,.20,1.53);
}

function acguy(T,{hip,chest,head,scanner}){
  hip.hull(aDark,[0,0,0],[[-.42,1.61,1.18],[.21,1.83,1.28],[.72,1.93,1.32],[1.23,1.72,1.30],[1.62,1.41,1.11]],2.35);
  hip.hull(aDark,[0,-.08,-.08],[[-1.13,1.28,.96],[-.82,1.81,1.25],[-.12,2.11,1.40],[.67,1.94,1.20]],2.34);
  chest.hull(aMaroon,[0,1.18,-.02],[[-1.72,1.37,1.11],[-1.29,1.72,1.36],[-.35,1.94,1.44],[.92,2.29,1.62],[1.75,2.75,1.72],[2.30,2.86,1.62],[2.57,2.34,1.30]],2.34);
  // Underwater pressure hull: an uninterrupted diving yoke over a tapered central
  // plastron. The lateral dark-red fields remain visible to either side.
  casting(T,chest,aTan,[[-.79,.59,1.20],[-.55,.77,1.37],[.10,.95,1.54],[.89,1.23,1.66],[1.55,1.55,1.72],[2.24,1.96,1.74]],{start:-1.03,end:1.03,power:2.84,steps:24,warp:(p,a,i)=>{p[2]+=.20;p[1]+=.15*Math.abs(Math.sin(a));}});
  for(const [y,w,z] of [[-.10,.75,1.70],[.74,1.02,1.86],[1.48,1.31,1.91]]){
    chest.curve(aDark,[[-w,y+.08,z-.26],[-w*.53,y+.025,z-.035],[0,y,z],[w*.53,y+.025,z-.035],[w,y+.08,z-.26]],.025);
  }
  casting(T,chest,aTan,[[2.06,2.33,1.75],[2.17,2.55,1.87],[2.56,2.79,1.86],[3.31,2.78,1.56],[3.55,2.36,1.37],[3.59,2.06,1.21]],{power:2.57,warp:(p,a,i)=>{const f=Math.max(0,Math.cos(a));p[1]-=.53*f**3*(1-i/6);}});
  for(const s of [-1,1]){
    chest.hull(aDark,[s*1.15,1.48,-1.42],[[-1.35,.56,.57],[-1.04,.77,.71],[.65,.79,.72],[1.29,.52,.45]],2.37);
    rearNozzle(chest,s*1.09,.65,-1.96,.40);
  }
  const dome=[[.20,2.76,2.50],[.35,2.86,2.62],[.72,2.85,2.65],[1.29,2.67,2.48],[1.86,2.29,2.11],[2.35,1.71,1.61],[2.72,1.07,1.04],[2.90,.48,.51],[2.96,.03,.03]];
  const brim=(a,i)=>.95*Math.abs(Math.sin(a))**.86*Math.max(0,1-i/5);
  casting(T,head,black,dome,{warp:(p,a,i)=>{p[1]+=brim(a,i);}});
  for(const s of [-1,1]){
    casting(T,head,aMaroon,dome,{start:s>0?.045:-pi+.045,end:s>0?pi-.045:-.045,steps:36,warp:(p,a,i)=>{
      p[0]+=s*.075;p[2]*=1.035;p[0]*=1.039;p[1]+=.152+brim(a,i);
    }});
  }
  // Stepped lips meet in a V at the central camera, climbing toward both temples.
  for(const [offset,color,wide] of [[-.55,aDark,.96],[-.32,aMaroon,1.0],[-.07,aDark,1.018]]){
    casting(T,head,color,[[-.30,2.16*wide,2.07*wide],[-.16,2.68*wide,2.47*wide],[.07,2.80*wide,2.59*wide],[.13,2.74*wide,2.55*wide]],{warp:(p,a)=>{p[1]+=offset+.95*Math.abs(Math.sin(a))**.86;}});
  }
  const cheeks=[];
  for(const x of [-2.19,-1.75,-1.05,-.51,0,.51,1.05,1.75,2.19]){
    const u=Math.abs(x)/2.19,outer=1-u*u*.36;
    cheeks.push([x,[-.62+.75*u,2.30*outer],[-.35+.72*u,2.66*outer],[-.11+.71*u,2.53*outer]]);
  }
  foldedFront(T,head,aMaroon,cheeks);
  head.plate(aDark,[0,-.68,2.39],[[-.54,-.31],[.54,-.31],[.48,.15],[0,.44],[-.48,.15]],.14,.045,[.09,0,0]);
  for(const sign of [-1,1]){
    // Mount the four head vulcans on the tangent of their dome, with the muzzle
    // end outside the formed plate even when viewed from a shallow angle.
    for(const [i,theta] of [[3,.42],[6,.81]]){
      const [y,rx,rz]=dome[i],a=sign*theta;
      const v=[(rx*Math.sin(a)+sign*.075)*1.039,y+.152+brim(a,i),rz*Math.cos(a)*1.035];
      const n=i===3?[sign*.35,.37,.86]:[sign*.39,.82,.41];
      aperture(head,aDark,v,n,i===3?.19:.17,i===3?.145:.125);
    }
  }
  lens(scanner,.219,2.70);
}
export function coreArmor(T,parts,kind){
  if(kind==='zaku-i')zaku(T,parts);else if(kind==='gogg')gogg(T,parts);else acguy(T,parts);
}
// Slab-sided, hollow-edged shoulder carapace with a rising outer crown. Sections run
// sideways, giving the Gogg a pointed shell tip instead of a ball joint silhouette.
export function goggShoulder(T,arm,sign){
  const vert=[],idx=[],segments=28;
  const sections=[[-1.23,.08,.74,.73],[-.97,.17,1.10,1.18],[-.45,.32,1.28,1.47],[.16,.50,1.25,1.55],[.74,.76,1.07,1.42],[1.16,1.02,.91,1.21],[1.43,1.25,.76,1.04],[1.64,1.36,.61,.86],[1.70,1.31,.30,.40],[1.71,1.29,.012,.018]];
  for(const [x,y,ry,rz] of sections)for(let k=0;k<segments;k++){
    const a=turn*k/segments,sy=Math.cos(a),sz=Math.sin(a),lower=sy<0;
    vert.push(sign*x,y+ry*curve(sy,2.58)+(lower?.29*Math.abs(sz):0),rz*curve(sz,2.26)+.07);
  }
  for(let j=0;j<sections.length-1;j++)for(let k=0;k<segments;k++){
    const a=j*segments+k,b=j*segments+(k+1)%segments;
    if(sign>0)idx.push(a,b,a+segments,a+segments,b,b+segments);else idx.push(a,a+segments,b,a+segments,b+segments,b);
  }
  mesh(T,arm,gBrown,vert,idx);
  const lip=sections.slice(1,-1).map(([x,y,ry,rz])=>[sign*x,y-.28*ry,rz*.96+.10]);
  arm.curve(gShadow,lip,.061);
}
