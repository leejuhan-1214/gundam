// Original formed armor. TV-series color/model sheets: https://gundam-official.com/series/mobile-suit-gundam
const pi=Math.PI,turn=2*pi,front=[pi/2,0,0],cross=[0,0,pi/2];
export const paint={
  metal:0x73818b,dark:0x303741,black:0x19212a,rubber:0x3d444b,
  zBlue:0x354a83,zNavy:0x293a67,zOlive:0x657f4e,zLight:0x82955f,
  gBrown:0x664045,gShadow:0x482e36,gOchre:0xa09859,gTrim:0xab9c60,
  aMaroon:0x643b43,aDark:0x462e39,aTan:0x8e8179,aTrim:0xa69a91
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
function lens(p,r,z,x=0){
  p.disk(0x302037,[x,0,z-.045],r*1.21,.09,front);
  p.disk(0xf66eae,[x,0,z+.01],r,.062,front,true);
  p.ell(0xffa1c2,[x,0,z+.04],[r*.71,r*.71,.042],[0,0,0],true);
  p.ell(0xffe5ee,[x-r*.27,r*.30,z+.079],[r*.19,r*.13,.012],[0,0,0],true);
}
function rearNozzle(p,x,y,z,r){
  p.disk(dark,[x,y,z+.064],r*1.13,.26,front);
  p.disk(metal,[x,y,z-.082],r,.064,front);
  p.disk(black,[x,y,z-.122],r*.82,.043,front);p.disk(0x4c6672,[x,y,z-.149],r*.45,.028,front);
}
function thrustBell(p,x,y,z,r){
  const axis=[.075,0,0];
  p.hull(metal,[x,y,z],[[-.49,r,r],[-.41,r*1.03,r*1.03],[-.10,r*.85,r*.85],[.24,r*.62,r*.62],[.36,r*.55,r*.55]],2.0,axis);
  p.disk(black,[x,y-.50,z-.038],r*.86,.034,axis);
  p.disk(0x717b86,[x,y-.520,z-.04],r*.51,.016,axis);
  p.disk(dark,[x,y-.532,z-.043],r*.36,.015,axis);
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
  chest.hull(zNavy,[0,1.51,1.04],[[-1.63,.74,.29],[-1.32,.93,.38],[-.88,1.05,.38],[-.21,1.11,.38],[.48,1.36,.47],[1.03,1.52,.43],[1.48,1.28,.25]],3.59);
  const cockpit=[[-.87,-.72],[-1.09,-.46],[-1.18,.30],[-.84,.63],[.84,.63],[1.18,.30],[1.09,-.46],[.87,-.72]];
  chest.plate(zBlue,[0,.78,1.39],cockpit,.085,.095,[-.095,0,0]);
  foldedFront(T,chest,zBlue,[-1.52,-1.34,-.78,0,.78,1.34,1.52].map(x=>{
    const t=Math.abs(x)/1.52,depth=1-t*t*.15;
    return [x,[1.75+.04*t,1.46*depth],[1.92+.04*t,1.78*depth],[2.97+.02*t,1.37*depth]];
  }));
  chest.plate(zNavy,[0,1.58,1.46],[[-1.06,.15],[1.06,.15],[.83,-.13],[-.83,-.13]],.075,.028);
  chest.curve(zNavy,[[-.79,2.98,1.39],[-.42,2.98,1.42],[0,2.98,1.43],[.42,2.98,1.42],[.79,2.98,1.39]],.021);
  for(const s of [-1,1]){
    chest.hull(zLight,[0,0,0],[[-.13,.25,.36,.70,s*1.29],[.68,.27,.41,.89,s*1.50],[1.67,.28,.47,1.00,s*1.70],[2.52,.34,.51,.94,s*1.75],[2.99,.34,.43,.58,s*1.58],[3.20,.25,.25,.27,s*1.49]],3.4);
  }
  // HGUC 064 has one blue rectangular rucksack, two nested bells on its lower
  // recessed shelf and a ribbed induction pipe at either side of the housing.
  chest.hull(zBlue,[0,1.96,-1.36],[[-1.27,1.26,.62],[-1.08,1.43,.75],[.82,1.44,.73],[1.14,1.22,.54]],4.5);
  chest.plate(zNavy,[0,1.66,-2.13],[[-1.18,-.54],[1.18,-.54],[1.22,.52],[-1.21,.52]],.10,.047,[0,Math.PI,0]);
  for(const s of [-1,1]){
    chest.hull(zBlue,[s*.69,1.07,-1.97],[[-.53,.57,.46],[-.41,.61,.53],[.32,.58,.49],[.52,.46,.35]],3.8);
    rearNozzle(chest,s*.67,1.09,-2.48,.42);
    chest.box(dark,[s*.61,2.85,-2.095],[.78,.13,.04]);
    for(let i=0;i<3;i++)chest.box(metal,[s*.61,2.81+i*.051,-2.13],[.66,.020,.028]);
    chest.curve(dark,[[s*1.41,1.05,-1.34],[s*1.73,1.40,-1.38],[s*1.70,2.05,-1.38],[s*1.37,2.31,-1.50]],.23);
    for(let i=0;i<4;i++)chest.disk(metal,[s*1.72,1.43+i*.16,-1.38],.246,.115);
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
  // The MS-05 has two front windows either side of a sloping, structural nose
  // rib. The scanner parks beside the rib and rotates behind it when tracking.
  casting(T,head,zOlive,[[.02,1.04,1.26],[.13,.94,1.24],[.43,.92,1.14],[.64,.98,1.08],[.76,1.06,1.025]],{start:-.125,end:.125,steps:8});
  for(const s of [-1,1]){
    const cheek=[[.22,[-.45,1.60],[-.21,1.46],[.05,1.22]],[.51,[-.40,1.55],[-.17,1.42],[.05,1.09]],[.73,[-.42,1.18],[-.10,1.22],[.04,1.02]],[.99,[-.37,.60],[-.13,.87],[.01,.72]]];
    foldedFront(T,head,zOlive,(s<0?cheek.slice().reverse():cheek).map(([x,...edges])=>[x*s,...edges]));
  }
  head.hull(zOlive,[0,-.08,.15],[[-.64,.44,.36,1.18],[-.48,.61,.49,1.08],[-.22,.61,.45,.94],[.07,.43,.32,.80],[.17,.41,.26,.78]],3.6);
  head.plate(zOlive,[0,-.49,1.66],[[-.42,.18],[.41,.18],[.50,-.04],[.34,-.19],[-.34,-.19],[-.50,-.04]],.07,.045,[.17,0,0]);
  for(const y of [-.50,-.58])head.box(dark,[0,y,1.779],[.68,.034,.04],[.18,0,0]);
  head.hull(zOlive,[0,.30,-.90],[[-.18,.53,.20],[.43,.55,.23],[.67,.33,.13]],3.2);
  lens(scanner,.195,1.055,-.37);
}

function gogg(T,{hip,chest,head,scanner}){
  // Continuous saddle casting. Its upper rim is wider than the gun belt, and the
  // front/rear keels descend between the ochre hip ball joints.
  hip.hull(gShadow,[0,.52,0],[[-1.91,.71,1.11],[-1.29,1.28,1.44],[-.69,1.83,1.69],[.10,2.55,1.82],[.65,2.74,1.80],[1.10,2.45,1.62],[1.26,2.11,1.42]],2.46);
  const saddle=[[.23,2.48,1.80],[.38,2.70,1.91],[.82,2.79,1.95],[1.11,2.74,1.91],[1.24,2.55,1.75]];
  casting(T,hip,gBrown,saddle,{power:2.49,warp:(p,a,j)=>{const keel=Math.min(1,Math.abs(Math.cos(a))/.935)**5;p[1]-=(1-j/4)*2.49*keel;p[2]+=.16*Math.cos(a)*keel;}});
  for(const sign of [-1,1]){
    hip.curve(gShadow,[[sign*.91,.94,1.91],[sign*.81,.35,1.99],[sign*.64,-.60,2.04],[sign*.51,-1.44,2.05],[sign*.43,-2.01,1.96]],.030);
  }
  chest.hull(gOchre,[0,.60,0],[[-.71,2.20,1.62],[-.42,2.53,1.77],[.47,2.62,1.83],[.78,2.37,1.63]],2.18);
  // The chest has a projecting inverted roof over the weapons belt. At the front
  // it opens in an arch, then pulls down at the flanks toward the shoulder fins.
  chest.hull(gShadow,[0,2.02,-.06],[[-1.11,2.32,1.64],[-.92,2.71,1.89],[.45,2.99,1.99],[1.22,2.38,1.55],[1.53,1.69,1.19]],2.30);
  casting(T,chest,gBrown,[[1.12,2.61,1.92],[1.26,2.74,2.01],[1.98,3.05,2.14],[2.75,3.15,2.05],[3.31,2.64,1.74],[3.56,1.90,1.38],[3.60,1.46,1.20]],{power:2.46,warp:(p,a,i)=>{
    const front=Math.max(0,Math.cos(a)),cheek=Math.abs(Math.sin(a));
    p[1]+=(i<2?.61*front**3-.22*cheek:.08*front);
    if(i>3)p[1]-=.39*front**4*(i-3)/3;
  }});
  chest.hull(0x70798d,[0,1.98,-1.79],[[-1.28,1.51,.55],[-1.13,1.72,.75],[.96,1.72,.72],[1.39,1.52,.59],[1.66,1.30,.45]],3.72);
  for(const sign of [-1,1]){
    chest.hull(0x8993a4,[sign*1.05,3.28,-2.00],[[-.40,.61,.49],[.05,.53,.46],[.54,.035,.045]],2.1);
    chest.plate(0x626d81,[sign*.97,2.29,-2.52],[[-.49,.62],[.49,.62],[.49,-.63],[-.49,-.63]],.06,.046,[0,Math.PI,0]);
    thrustBell(chest,sign*.91,.67,-2.20,.54);
  }
  for(const s of [-1,1]){
    const x=s*.73,y=.62;
    chest.disk(gTrim,[x,y,1.80],.49,.22,front);chest.disk(dark,[x,y,1.945],.417,.093,front);
    chest.disk(0xb74836,[x,y,1.999],.344,.044,front);chest.disk(0xe0ad53,[x,y,2.04],.148,.057,front);
    for(let j=0;j<6;j++){
      const a=j*pi/3;chest.bar(gShadow,[x+.14*Math.sin(a),y+.14*Math.cos(a),2.032],[x+.34*Math.sin(a+.33),y+.34*Math.cos(a+.33),2.032],.041);
    }
    aperture(chest,gShadow,[s*1.65,.61,1.65],[s*.36,0,.93],.33,.25);
    chest.bar(0x666342,[s*1.66,.61,1.65],[s*1.71,.61,1.76],.147);

  }

  const cap=[[-.36,1.51,1.36],[-.12,1.70,1.51],[.29,1.65,1.55],[.79,1.46,1.36],[1.17,1.10,1.04],[1.44,.61,.54],[1.52,.08,.08],[1.52,.015,.018]];
  casting(T,head,black,cap,{warp:(p)=>{p[0]*=.979;p[2]*=.975;p[1]-=.045;}});
  for(const sign of [-1,1]){
    casting(T,head,gBrown,cap,{start:sign>0?0:-pi,end:sign>0?pi:0,steps:32,warp:(p,a,i)=>{
      const f=Math.max(0,Math.cos(a)),forwardGap=.12*f**2.3*Math.min(1,i*.55+.6);
      p[0]+=sign*forwardGap;
      const transverseWindow=.68*Math.max(0,1-(Math.abs(a)/1.30)**4),uprightWindow=.63*Math.exp(-((a/.32)**8));
      p[1]+=(transverseWindow+uprightWindow)*Math.max(0,1-i/3);
    }});
  }
  casting(T,head,black,[[-.22,1.61,1.52],[.09,1.67,1.57],[.47,1.63,1.55]],{start:-1.18,end:1.18,steps:29});
  casting(T,head,gBrown,[[-.61,1.15,1.08],[-.40,1.58,1.47],[-.13,1.74,1.63],[-.04,1.70,1.63]],{warp:(p,a,i)=>{p[1]+=.19*Math.abs(Math.sin(a))+.060*Math.max(0,Math.cos(a))*(i/3);}});

  lens(scanner,.25,1.621);
}

function acguy(T,{hip,chest,head,scanner}){
  hip.hull(aDark,[0,0,0],[[-.42,1.61,1.18],[.21,1.83,1.28],[.72,1.93,1.32],[1.23,1.72,1.30],[1.62,1.41,1.11]],2.35);
  hip.hull(aDark,[0,-.08,-.08],[[-1.13,1.28,.96],[-.82,1.81,1.25],[-.12,2.11,1.40],[.67,1.94,1.20]],2.34);
  chest.hull(aMaroon,[0,1.18,-.02],[[-1.72,1.37,1.11],[-1.29,1.72,1.36],[-.35,1.94,1.44],[.92,2.29,1.62],[1.75,2.75,1.72],[2.30,2.86,1.62],[2.57,2.34,1.30]],2.34);
  // On HGUC 078 the diving breastplate runs down to the pelvic joint. Separate
  // stepped plates slide inside raised siderails. Only the top tier is split.
  const rows=[[-2.32,.48,1.35],[-1.86,.68,1.59],[-1.24,.89,1.77],[-.52,1.15,1.94],[.27,1.39,2.02],[1.08,1.63,2.08],[1.82,1.84,2.08],[2.43,2.08,2.00]];
  const face=(a,b,t,f,lift=0)=>{
    const w=mix(a[1],b[1],t),y=mix(a[0],b[0],t),z=mix(a[2],b[2],t);
    return [f*w,y+.11*f*f,z-.31*f*f+lift];
  };
  function band(a,b,slices,lower,upper,finish){
    const v=[],ix=[];
    const spans=finish?[[lower,.010],[lower+.052,.078],[upper-.045,.105],[upper,.055]]:[[lower,0],[upper,0]];
    for(const [t,rise] of spans)for(const f of slices)v.push(...face(a,b,t,f,rise));
    for(let j=0;j<spans.length-1;j++)for(let i=0;i<slices.length-1;i++){
      const n=j*slices.length+i;ix.push(n,n+1,n+slices.length,n+slices.length,n+1,n+slices.length+1);
    }
    mesh(T,chest,finish?aTan:aDark,v,ix);
  }
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j],edge=[-1,-.7,-.35,0,.35,.7,1];
    band(a,b,edge,0,1,false);
    if(j===6){
      for(const [l,r] of [[-.987,-.345],[-.318,.318],[.345,.987]])band(a,b,[l,(l+r)/2,r],.053,.975,true);
    }else band(a,b,edge.map(f=>f*.987),.053,.975,true);
    for(const s of [-1,1]){
      const vertices=[];
      for(const row of [a,b])for(const [inset,depth] of [[-.06,.10],[.035,.09],[.18,-.09],[.31,-.39]]){
        vertices.push(s*(row[1]+inset),row[0]+.12,row[2]-.30+depth);
      }
      mesh(T,chest,aTan,vertices,[0,1,4,4,1,5,1,2,5,5,2,6,2,3,6,6,3,7]);
    }
  }
  casting(T,chest,aTan,[[2.00,2.24,1.94],[2.14,2.54,2.02],[2.61,2.82,1.91],[3.27,2.78,1.69],[3.55,2.43,1.44],[3.59,2.06,1.21]],{power:2.57,warp:(p,a,i)=>{const f=Math.max(0,Math.cos(a));p[1]-=.48*f**3*(1-i/6);}});
  for(const s of [-1,1]){
    hip.hull(aTan,[s*1.52,-.26,-.06],[[-.49,.62,.90],[-.40,.77,1.07],[-.10,.82,1.12],[.22,.72,.99],[.34,.45,.74]],2.42,[.03,0,-s*.36]);
    hip.hull(aDark,[s*1.60,-.63,0],[[-.24,.54,.78],[-.14,.77,.99],[.04,.77,1.00],[.11,.69,.92]],2.54,[.03,0,-s*.36]);
  }
  chest.hull(0x798092,[0,1.60,-1.76],[[-1.18,1.22,.42],[-1.04,1.52,.65],[.97,1.52,.65],[1.22,1.32,.55]],4.6);
  for(const sign of [-1,1]){
    chest.plate(0x9298a7,[sign*.72,1.98,-2.40],[[-.54,.57],[.54,.57],[.54,-.48],[.32,-.61],[-.54,-.61]],.065,.055,[0,Math.PI,0]);
    chest.box(dark,[sign*.72,2.11,-2.53],[.66,.11,.038]);
    thrustBell(chest,sign*.66,.46,-2.19,.42);
  }
  // Neck bearing is exposed below the broad diving helmet when viewed from behind.
  for(let i=0;i<3;i++)chest.disk(i===1?metal:dark,[0,3.49+i*.13,-.10],1.22-i*.046,.115);
  const dome=[[.20,2.76,2.50],[.35,2.86,2.62],[.72,2.85,2.65],[1.29,2.67,2.48],[1.86,2.29,2.11],[2.35,1.71,1.61],[2.72,1.07,1.04],[2.90,.48,.51],[2.96,.03,.03]];
  const brim=(a,i)=>.53*Math.abs(Math.sin(a))**.86*Math.max(0,1-i/5);
  casting(T,head,black,dome,{warp:(p,a,i)=>{p[1]+=brim(a,i);}});
  for(const s of [-1,1]){
    casting(T,head,aMaroon,dome,{start:s>0?.045:-pi+.045,end:s>0?pi-.045:-.045,steps:36,warp:(p,a,i)=>{
      p[0]+=s*.075;p[2]*=1.035;p[0]*=1.039;p[1]+=.152+brim(a,i);
    }});
  }
  // Stepped lips meet in a V at the central camera, climbing toward both temples.
  for(const [offset,color,wide] of [[-.43,aMaroon,.99],[-.035,black,1.0]]){
    casting(T,head,color,[[-.30,2.16*wide,2.07*wide],[-.16,2.68*wide,2.47*wide],[.07,2.80*wide,2.59*wide],[.13,2.74*wide,2.55*wide]],{warp:(p,a)=>{p[1]+=offset+.54*Math.abs(Math.sin(a))**.86;}});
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
  lens(scanner,.26,2.70);
}
export function coreArmor(T,parts,kind){
  if(kind==='zaku-i')zaku(T,parts);else if(kind==='gogg')gogg(T,parts);else acguy(T,parts);
}
// The boat-shaped soles have a high outer/inner wall and a low notch in front.
// The blue-gray gasket remains visible around the shin as the ankle flexes.
export function acguyBoot(T,foot){
  foot.hull(0x42434b,[0,0,0],[[-.32,1.37,1.84,.39],[-.29,1.49,1.97,.37],[-.18,1.50,1.98,.36]],3.65);
  const contour=[[-.282,1.47,1.96,.37],[-.16,1.48,1.98,.36],[.26,1.49,1.85,.27],[.83,1.44,1.59,.12],[1.32,1.35,1.40,-.01],[1.39,1.29,1.35,-.01]];
  const notch=(a,i)=>Math.min(1,i/3)*(.34*Math.abs(Math.sin(a))**1.35-.43*Math.max(0,Math.cos(a))**2);
  casting(T,foot,aTan,contour,{power:3.45,warp:(v,a,i)=>{v[1]+=notch(a,i);}});
  casting(T,foot,0x36444d,[[1.27,1.29,1.35,-.01],[1.39,1.31,1.37,-.01],[1.49,1.23,1.29,-.01],[1.51,1.15,1.21,-.01]],{power:3.36,warp:(v,a)=>{v[1]+=notch(a,4);}});
  for(const s of [-1,1])foot.ell(0x585559,[s*.96,.025,2.23],[.055,.13,.028],[0,s*.28,0]);
}
// Slab-sided, hollow-edged shoulder carapace with a rising outer crown. Sections run
// sideways, giving the Gogg a pointed shell tip instead of a ball joint silhouette.
export function goggShoulder(T,arm,sign){
  const vert=[],idx=[],segments=28;
  const sections=[[-1.18,-.20,.70,.70],[-.93,-.02,1.00,1.15],[-.49,.24,1.27,1.53],[.10,.47,1.40,1.69],[.75,.63,1.33,1.64],[1.31,.74,1.09,1.43],[1.82,.80,.78,1.10],[2.23,.80,.46,.73],[2.56,.70,.18,.32],[2.72,.65,.013,.025]];
  for(const [x,y,ry,rz] of sections)for(let k=0;k<segments;k++){
    const a=turn*k/segments,sy=Math.cos(a),sz=Math.sin(a),lower=sy<0;
    vert.push(sign*x,y+ry*(lower?-.46*Math.abs(sy):curve(sy,2.14)),rz*curve(sz,2.26)+.07);
  }
  for(let j=0;j<sections.length-1;j++)for(let k=0;k<segments;k++){
    const a=j*segments+k,b=j*segments+(k+1)%segments;
    if(sign>0)idx.push(a,b,a+segments,a+segments,b,b+segments);else idx.push(a,a+segments,b,a+segments,b+segments,b);
  }
  mesh(T,arm,gBrown,vert,idx);
  const lip=sections.slice(1,-1).map(([x,y,ry,rz])=>[sign*x,y-.07*ry,rz*.992+.083]);
  arm.curve(gShadow,lip,.021);
  arm.box(dark,[sign*1.02,.54,1.62],[.23,.14,.035],[0,sign*.2,-sign*.15]);
}
