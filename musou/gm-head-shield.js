// The original RGM-79 has a continuous goggle, a plain projecting chin and a
// viewing port through its shield. The left forearm socket faces out along +X.
const mint = 0xd5e2d7, lip = 0xe6ede0, shade = 0xa5b9af;
const graphite = 0x364447, rubber = 0x253737, steel = 0x748881;
const red = 0xb93b3d, deepGlass = 0x164b41;
const side = [0,0,Math.PI/2], tau = Math.PI*2;
const smooth = n => {const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x);};

function cheek(a,s) {
  const panel = [[.91,.51,1.54],[1.43,.52,1.26],[1.71,.74,.96],
    [1.75,1.71,.66],[1.60,1.50,1.12],[1.36,1.18,1.42],[.99,1.24,1.57]];
  a.plate(mint,panel.map(([x,y,z])=>[s*x,y,z]),.45,.12);
}

export function drawGmHead(a,def) {
  const field=def.R===1,steps=field?14:40,opticSteps=field?8:26;
  a.cylinder(graphite,[0,.17,-.15],.73,.80,.91,undefined,field?8:16);
  a.hull(shade,[[.34,.69,.85,-.14],[.54,1.35,1.28,-.14],[1.67,1.76,1.46,-.15],[2.42,1.69,1.36,-.19]],.73,field?10:22);

  // Lower shell line runs up above the visor and down around the nape.
  const dome=field?[[0,1],[.18,1.015],[.59,.86],[.85,.59],[.98,.20],[1,.018]]:
    [[0,.995],[.065,1.01],[.18,1.025],[.37,.989],[.56,.909],[.72,.786],[.85,.59],[.94,.39],[.985,.19],[1,.018]];
  function domePoint([t,r],u,delta=0) {
    const q=u*tau,c=Math.cos(q),s=Math.sin(q),front=Math.max(0,c);
    const lower=.67+1.95*smooth((c-.15)/.61)+.24*front**7;
    const y=lower+(4.02-lower)*t;
    return [(1.83*r+delta)*s,y,-.17+(1.76*r+delta)*c+.12*front**5*(1-t)];
  }
  a.skin(mint,dome,steps,domePoint,true);
  // A return under the helmet edge gives a real lip from below and in profile.
  a.skin(shade,[[0,-.14],[1,0]],steps,([t,r],u)=>{
    const [x,y,z]=domePoint([0,.995],u,r);
    return [x,y-.08+.08*t,z];
  },true);

  // The goggle bows in both directions. Its cheeks dip below the centre and
  // the upper central arch steps into the white brow beside the crown camera.
  function opticPoint(t,q,spread,raise) {
    const cs=Math.cos(q),sn=Math.sin(q),v=Math.abs(q/spread);
    const lo=1.36+.25*v**3-.10*Math.exp(-(((v-.68)/.19)**2));
    const hi=2.59+.33*Math.exp(-((v/.39)**4))-.16*v**4;
    const bow=.12*Math.sin(Math.max(0,Math.min(1,t))*Math.PI);
    return [(1.75+raise+bow)*sn,lo+(hi-lo)*t,-.015+(1.80+raise+bow)*cs];
  }
  function lens(color,rows,spread,raise,lit=false) {
    a.skin(color,rows,opticSteps,(t,u)=>opticPoint(t,(u*2-1)*spread,spread,raise),false,false,lit);
  }
  lens(rubber,field?[-.065,.45,1.04]:[-.065,.30,.72,1.04],1.28,.021);
  lens(0x204f43,field?[-.006,.5,1]:[-.006,.14,.79,1.00],1.22,.060);
  lens(0x26765a,field?[.06,.46,.90]:[.06,.23,.46,.69,.90],1.19,.080);
  // A narrow internal reflection follows the glazing and tapers off towards
  // the temple. Most of the glass picks up the actual scene lighting.
  {
    a.skin(field?0x518d75:0x83bc9d,[0,1],field?4:10,(v,u)=>{
      const q=-.72+.72*u,t=.78+(v-.5)*(.046*Math.sin(u*Math.PI));
      return opticPoint(t,q,1.19,.092);
    },false,false,true);
  }
  // A rolled gasket and pale coaming follow the lower edge of the actual lens.
  lens(graphite,[-.091,-.038,.010],1.24,.090);
  lens(shade,[-.155,-.092],1.22,.073);
  // The square breathing block is framed by the two pale lower cheeks.
  a.hull(shade,[[.26,.55,.40,1.24],[.42,.76,.50,1.26],[1.32,.76,.54,1.27],[1.55,.60,.47,1.29]],.46,field?8:16);
  a.plate(mint,[[-.57,.35,1.65],[.57,.35,1.65],[.65,.56,1.83],[.62,1.22,1.88],[.46,1.32,1.91],[-.46,1.32,1.91],[-.62,1.22,1.88],[-.65,.56,1.83]],.28,.08);
  for(const s of [-1,1]){
    cheek(a,s);
    a.cylinder(graphite,[s*1.77,1.83,-.49],.64,.65,.27,side,field?10:22);
    if(!field)a.cylinder(shade,[s*1.90,1.83,-.49],.58,.61,.105,side,field?10:22);
    a.cylinder(mint,[s*1.96,1.83,-.49],.47,.52,.10,side,field?10:20);
    // Recesses sit in the helmet above the widely spaced outer ends of the visor.
    const port=[[.91,2.79,1.53],[1.28,2.72,1.24],[1.30,2.94,1.18],[1.03,3.08,1.39]];
    if(!field)a.plate(0x6c7d71,port.map(([x,y,z])=>[s*x,y+.055,z-.06]),.12,.10);
    a.plate(graphite,port.map(([x,y,z])=>[s*x,y,z]),.11,.10);
    if(!field){
      a.cylinder(steel,[s*2.015,1.81,-.49],.22,.25,.035,side,16);
      a.plate(shade,[[s*1.15,.63,1.53],[s*1.41,.68,1.32],[s*1.55,.94,1.19],[s*1.45,.91,1.30]],.05,.05);
    }
  }

  // The forehead camera is a cased periscope. The separate short aerial is at
  // the back of the helmet, clear of the saber handle on the backpack.
  a.hull(shade,[[2.92,.46,.85,.70],[3.54,.48,1.02,.51],[4.17,.41,.91,.44],[4.38,.31,.63,.41],[4.40,.015,.06,.41]],.35,field?8:16);
  a.plate(mint,[[-.48,2.98,1.63],[.48,2.98,1.63],[.45,4.16,1.39],[.30,4.36,1.11],[-.30,4.36,1.11],[-.45,4.16,1.39]],.28,.07);
  a.plate(rubber,[[-.34,3.25,1.65],[.34,3.25,1.65],[.30,4.04,1.50],[-.30,4.04,1.50]],.07,.06);
  a.plate(deepGlass,[[-.25,3.34,1.68],[.25,3.34,1.68],[.23,3.94,1.57],[-.23,3.94,1.57]],.045,.035);
  if(!field)a.plate(0x76aa91,[[-.18,3.78,1.61],[.19,3.78,1.61],[.19,3.87,1.60],[-.18,3.87,1.60]],.018,.01);
  a.tube(steel,[1.19,2.37,-1.13],[1.26,3.09,-1.28],.19,.15,field?6:12);
  a.tube(shade,[1.24,2.96,-1.25],[1.40,4.62,-1.65],.083,.042,field?6:10);
}

// Shield profiles run bottom to top. All skins bow across Z so the long lip,
// raised cross and bearing behind the shield meet the same curved surface.
const outline=[[-12.02,.56],[-11.55,1.20],[-9.27,2.34],[-7.93,2.69],[2.66,2.69],[3.36,2.46],[4.81,1.28],[4.99,.92]];
const inset=[[-11.42,.47],[-10.97,1.06],[-8.97,2.04],[-7.86,2.27],[2.54,2.27],[3.12,2.07],[4.36,1.05],[4.54,.82]];
const opening=[[1.97,.90],[2.13,1.13],[2.54,1.13],[2.68,.96]];
const portLip=[[1.79,.99],[2.02,1.33],[2.62,1.33],[2.88,1.03]];
function widthAt(profile,y) {
  for(let i=1;i<profile.length;i++) {
    const [b,bw]=profile[i];
    if(y<=b){const [a,aw]=profile[i-1];return aw+(bw-aw)*(y-a)/(b-a);}
  }
  return profile.at(-1)[1];
}
function faceX(y,z){return 1.16-.41*(z/2.69)**2-.045*((y+2.1)/8.8)**2;}
function loopOf(profile){return [...profile.map(([y,w])=>[y,-w]),...profile.slice().reverse().map(([y,w])=>[y,w])];}
function wall(a,color,profile,front,back,inside=false) {
  const loop=loopOf(profile);
  a.skin(color,[back,front],loop.length,(offset,u)=>{
    const [y,z]=loop[Math.round(u*loop.length)%loop.length];return [faceX(y,z)+offset,y,z];
  },true,inside);
}

export function drawGmShield(a,def) {
  const field=def.R===1,n=field?4:10;
  // Each front and back is explicitly meshed around the port. A ray passes
  // completely through it at any distance, including the low-detail field rig.
  function sheet(color,boundary,hole,bias,front=true){
    const heights=[...new Set([...boundary.map(x=>x[0]),...hole.map(x=>x[0])])].sort((a,b)=>a-b);
    for(let j=1;j<heights.length;j++) {
      const lo=heights[j-1],hi=heights[j],split=lo>=hole[0][0]&&hi<=hole.at(-1)[0];
      const bands=split?[-1,1]:[0];
      for(const sign of bands)a.skin(color,[lo,hi],sign?Math.max(2,n/2):n,(y,u)=>{
        const w=widthAt(boundary,y),h=split?widthAt(hole,y):0;
        const z=sign<0?-w+(w-h)*u:sign>0?h+(w-h)*u:(u*2-1)*w;
        return [faceX(y,z)+bias,y,z];
      },false,front);
    }
  }
  sheet(0x89968f,outline,opening,-.62,false);
  wall(a,shade,outline,0,-.62);
  sheet(lip,outline,opening,0);
  sheet(red,inset,portLip,.055);
  wall(a,graphite,opening,.017,-.62,true);

  // Two tones meet at the raised centre ridge of the Federation insignia.
  function stripe(profile,start,end,color) {
    a.skin(color,profile,1,([y,w],u)=>{
      const z=w*(start+(end-start)*u);
      return [faceX(y,z)+.114+.031*(1-Math.abs(z/w)),y,z];
    },false,true);
  }
  const stem=[[-8.54,.022],[-6.92,.125],[-.83,.205],[-.45,.215],[.91,.14],[1.15,.025]];
  stripe(stem,-1,0,0xd6a23b);stripe(stem,0,1,0xeebd55);
  for(const sign of [-1,1])a.skin(0xe9b84b,[0,1],3,(r,u)=>{
    const z=sign*(.16+1.51*u),y=-.54-.11*u+(r-.5)*(.38-.20*u);
    return [faceX(y,z)+.117,y,z];
  },false,sign>0);
  // Low lugs bridge the authored forearm mount and secure the rear straps.
  a.cylinder(graphite,[.16,-.38,0],.63,.68,.53,side,field?8:16);
  if(!field) {
    a.box(steel,[.27,-.95,0],[.29,2.95,1.92]);
    a.cylinder(graphite,[.10,-.38,0],.66,.70,.32,side,14);
    a.tube(graphite,[.01,-1.98,-.64],[.01,-1.98,.64],.14,.14,10);
  }
  if(!field)for(const sign of [-1,1]){
    a.box(steel,[.38,-1.02,sign*.83],[.28,2.38,.27]);
    a.box(graphite,[.23,-1.17,sign*.82],[.21,.69,.35]);
    a.tube(steel,[.22,.89,sign*1.65],[.22,-4.46,sign*1.65],.105,.105,8);
    a.tube(steel,[.22,-4.46,sign*1.65],[.30,-6.87,sign*.84],.105,.105,8);
    a.box(graphite,[.29,.19,sign*1.57],[.17,.45,.33]);
    a.cylinder(steel,[faceX(3.33,sign*1.59)+.03,3.33,sign*1.59],.10,.10,.047,side,10);
  }
}
