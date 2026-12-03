import {fitGunplaHand} from './assets/rx77-hands.js';
// RX-77-2 rigid links. Dimensions are in world metres, with the kit's toe and sensor facing +Z.
const H=Math.PI/2, TAU=2*Math.PI;
const paint={shell:0xb92b2a, edge:0xc43831, inset:0x7b2527, joint:0x303440, steel:0x555c64,
  gun:0x505763, blue:0x404855, recess:0x20232b, dark:0x353a44, rim:0x656970,
  helmet:0xf0eee3, cheek:0xe6e8df, shadow:0xb9c0b9, visor:0x2a9084, lens:0x63c0ac,
  caution:0xf5b82e, amber:0xcb8928, letter:0xe6e3d9};
function joint(T,parent,name,x=0,y=0,z=0){const a=new T.Group();a.name=name;a.position.set(x,y,z);parent.add(a);return a;}

// A continuous shell can have an uneven hem, raked toe or a different sidewall
// thickness at every station. Each ring runs around +Z, +X, -Z, -X in order.
function surface(T,w,node,c,rings,smooth=true,rot=[0,0,0]){
  const p=[],index=[];const n=rings[0].length;
  for(const row of rings)for(const point of row)p.push(...point);
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n;index.push(a,b,a+n,b,b+n,a+n);
  }
  for(const j of [0,rings.length-1]){
    const center=[0,0,0];for(const v of rings[j])for(let k=0;k<3;k++)center[k]+=v[k]/n;
    const o=p.length/3;p.push(...center);
    for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;if(j===0)index.push(o,b,a);else index.push(o,a,b);}
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);
  if(!smooth)g=g.toNonIndexed();g.computeVertexNormals();w.add(node,g,c,[0,0,0],[1,1,1],rot);
}
function circRows(T,w,g,c,rows,fn,segments=48){
  const rings=rows.map((r,j)=>Array.from({length:segments},(_,k)=>fn(r,k*TAU/segments,j)));
  surface(T,w,g,c,rings);
}
function rakedPlate(T,w,g,c,rows,x=0){
  const rings=rows.map(([y,half,front,back,cut=.16,rake=0])=>{
    const bevel=Math.min(cut,(front-back)*.25);
    return [[-half+cut,front],[half-cut,front],[half,front-bevel],[half,back+bevel],[half-cut,back],[-half+cut,back],[-half,back+bevel],[-half,front-bevel]].map(([xx,z])=>[x+xx,y+rake*(front-z)/(front-back),z]);
  });surface(T,w,g,c,rings,false);
}
function marking(T,w,node,x,y,z,size){
  // Solid signwriter's stencil in the same condensed proportions as the 108 waterslides.
  const stamp=joint(T,node,'108 tactical stencil',x,y,z);
  function oval(path,l,b,r,t,rx,ry){
    path.moveTo(l+rx,b);path.lineTo(r-rx,b);path.quadraticCurveTo(r,b,r,b+ry);
    path.lineTo(r,t-ry);path.quadraticCurveTo(r,t,r-rx,t);path.lineTo(l+rx,t);
    path.quadraticCurveTo(l,t,l,t-ry);path.lineTo(l,b+ry);path.quadraticCurveTo(l,b,l+rx,b);path.closePath();
    return path;
  }
  for(let i=0;i<3;i++){
    const sh=new T.Shape();
    if(i===0){
      const v=[[.005,.72],[.19,.86],[.27,1],[.47,1],[.47,0],[.253,0],[.253,.73],[.075,.60]];
      for(const [j,[px,py]]of v.entries())if(j)sh.lineTo(px,py);else sh.moveTo(px,py);sh.closePath();
    }else{
      oval(sh,0,0,.63,1,.17,.15);
      if(i===1)sh.holes.push(oval(new T.Path(),.179,.15,.454,.85,.075,.08));
      else for(const [y0,y1]of [[.148,.436],[.566,.852]])sh.holes.push(oval(new T.Path(),.167,y0,.471,y1,.069,.055));
    }
    const geom=new T.ShapeGeometry(sh,8),pos=geom.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setX(j,pos.getX(j)+.105*pos.getY(j));
    w.add(stamp,geom,paint.letter,[(i*.773-.995)*size,0,.009],[size,size,1]);
  }
  return stamp;
}
function head(T,w,u){
  const g=u.head,P=paint,{loft,bar,plate,tube,ell,box}=w;
  loft(g,P.joint,0,-.14,-.02,[[-.36,.48,.50],[-.24,.53,.54],[.16,.55,.55]],2.35);
  // Top shell overhangs the visor, separating the optic from both cheek pieces.
  loft(g,P.helmet,0,.81,-.08,[[-.12,1.012,.93],[.02,1.05,.98],[.34,1.025,.97],[.64,.942,.89],[.91,.80,.77],[1.11,.58,.55],[1.23,.31,.29],[1.26,.08,.085]],2.15);
  loft(g,P.cheek,0,.38,-.24,[[-.52,.63,.62],[-.40,.90,.75],[.05,1.02,.80],[.47,1.035,.82],[.62,.97,.80]],2.63);
  // The lens rail traces the same curved cutout as the physical kit, incl. its recessed temples.
  const profile=[[-.95,.57],[-.79,.85],[-.53,1.015],[0,1.075],[.53,1.015],[.79,.85],[.95,.57]];
  function lens(scale,y0,y1,offset,c,lit){
    const bottom=profile.map(([x,z])=>[x*scale,y0+.16*(x*x),z+offset]);
    const top=profile.map(([x,z])=>[x*scale,y1-.035*x*x,z+.011+offset]);
    w.skin(g,c,[bottom,top],lit);
  }
  lens(1,.17,.865,.0,P.recess,false);lens(.974,.226,.798,.032,P.visor,true);
  // Deep green edges and silver-blue center are painted into a gently convex glazed surface.
  const verts=[],normColors=[],tri=[],cols=31,levels=[0,.09,.28,.57,.82,.96,1];
  for(const [j,t] of levels.entries())for(let i=0;i<cols;i++){
    const f=i/(cols-1)*2-1,ang=f*1.11,x=.99*Math.sin(ang),z=.49+.628*Math.cos(ang);
    const x2=x*x,y=.229+.156*x2+t*(.552-.158*x2);
    verts.push(x,y,z+.012+.037*Math.sin(t*Math.PI));
    const v=(.34+.48*Math.sin(t*Math.PI*.93))*(.89+.11*Math.cos(ang));
    normColors.push(v*.77,v,v*.97);
    if(i<cols-1&&j<levels.length-1){const k=j*cols+i;tri.push(k,k+1,k+cols,k+1,k+cols+1,k+cols);}
  }
  const pane=new T.BufferGeometry();pane.setAttribute('position',new T.Float32BufferAttribute(verts,3));pane.setAttribute('color',new T.Float32BufferAttribute(normColors,3));pane.setIndex(tri);pane.computeVertexNormals();
  w.add(g,pane,0x458d82,[0,0,0],[1,1,1],[0,0,0],true);
  const qrows=[[-.963,.59],[-.91,.72],[-.78,.90],[-.55,1.036],[-.28,1.102],[0,1.125],[.28,1.102],[.55,1.036],[.78,.90],[.91,.72],[.963,.59]];
  const samples=(yy,zoff=0,scale=1,raised=0)=>qrows.map(([x,z])=>[x*scale,yy+raised*x*x,z+zoff]);
  // The ivory facemask is one continuous molded jaw from temple to temple.
  // Its upper border is the visor's sill. Only the very narrow parting grooves go dark.
  const jaw=[samples(-.218,-.037,.89,.055), samples(-.164,.013,.972,.055), samples(.014,.019,1,.09),samples(.201,.011,1,.134),samples(.239,-.001,1,.153)];
  w.skin(g,P.cheek,jaw);w.skin(g,P.shadow,[jaw[4],samples(.254,-.028,1,.155)]);
  const lip=profile.map(([x,z])=>[x,.778+.025*x*x,z+.105]);
  const top=profile.map(([x,z])=>[x,.913-.055*x*x,z+.103]);w.skin(g,P.shell,[lip,top]);
  const back=top.map(([x,y,z])=>[x*.98,y+.024,z-.19]);w.skin(g,P.edge,[top,back]);
  plate(g,P.shell,0,.85,1.059,[[-.254,-.094],[.254,-.094],[.202,.083],[.145,.487],[-.13,.487],[-.182,.172]],.068,.034,[-.23,0,0]);
  for(const side of [-1,1]){
    const edge=side*.31;
    bar(g,P.dark,[edge,-.147,1.126],[edge,.204,1.113],.014,.017,10);
    bar(g,P.shadow,[side*.59,-.128,1.056],[side*.58,.264,1.029],.011,.012,10);
  }
  for(const s of [-1,1]){
    loft(g,P.cheek,s*.78,.22,.42,[[-.36,.19,.19],[-.28,.23,.36],[.09,.25,.38],[.47,.22,.23],[.58,.13,.19]],3.17,[0,s*.14,s*.025]);
    const slits=joint(T,g,'Three cheek exhaust slots',s*.859,.082,.792);slits.rotation.y=s*.72;
    for(let j=0;j<3;j++)plate(slits,P.dark,0,-.075+j*.084,.008,[[-.118,-.014],[.115,-.014],[.124,.018],[-.118,.018]],.008,.004);
    const eye=joint(T,g,'Recessed optical port',s*.595,1.253,.701);
    eye.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(s*.48,.34,.82).normalize());
    w.turning(eye,P.shadow,0,0,[[-.08,.143],[-.04,.143],[.013,.115],[.019,.077]]);
    w.turning(eye,P.recess,0,0,[[.019,.077],[.007,.070],[.006,0]]);
    ell(eye,P.steel,0,.014,.006,.041,.041,.015);
    tube(g,P.shadow,s*1.005,.75,-.145,.46,.115,0,H);
    tube(g,P.helmet,s*1.071,.75,-.145,.412,.074,0,H);
    bar(g,P.helmet,[s*.71,1.30,-.43],[s*.86,2.76,-.78],.080,.032,20);
    // Helmet casting seam terminates on the orbital rim and passes over the dome.
    bar(g,P.shadow,[s*.64,1.79,.42],[s*.57,1.942,.02],.017);
    bar(g,P.shadow,[s*.57,1.942,.02],[s*.54,1.93,-.33],.017);
  }
  for(const side of [-1,1]){
    const rear=joint(T,g,'Antenna insulator',side*.48,.80,-.79);
    rakedPlate(T,w,rear,P.cheek,[[-.39,.23,-.01,-.23,.06],[-.32,.28,.02,-.30,.065],[.32,.25,-.03,-.32,.05],[.39,.19,-.05,-.24,.04]]);
    for(const y of [-.01,.095])box(rear,P.shadow,0,y,-.309,.23,.045,.024);
  }
  plate(g,P.dark,0,.92,-.991,[[-.23,-.11],[.23,-.11],[.23,.115],[-.23,.115]],.025,.024,[0,Math.PI,0]);
  plate(g,P.lens,0,.92,-1.046,[[-.16,-.058],[.16,-.058],[.16,.058],[-.16,.058]],.009,.005,[0,Math.PI,0],true);
  w.skin(g,P.helmet,[[[-.27,-.193,1.112],[0,-.22,1.135],[.27,-.193,1.112]],[[-.28,.005,1.127],[0,.005,1.154],[.28,.005,1.127]],[[-.272,.200,1.111],[0,.207,1.128],[.272,.200,1.111]]]);

}
function torso(T,w,u){
  const P=paint,g=u.chest,b=u.waist,{loft,plate,box,bar,tube,turning}=w;
  loft(b,P.joint,0,.03,-.04,[[-.84,1.54,1.02],[-.39,2.0,1.23],[.61,1.70,1.07],[.83,1.25,.87]],3.35);
  for(const s of [-1,1]){
    const skirt=joint(T,b,'Flared skirt',s*1.22,-.07,.53);skirt.rotation.set(-.11,s*.18,-s*.15);
    rakedPlate(T,w,skirt,P.shell,[[-.92,.70,.97,-.56,.10],[-.86,.80,1.10,-.60,.11],[-.72,.82,1.102,-.60,.11],[.68,.65,.86,-.53,.09],[.74,.58,.80,-.49,.09]]);
    plate(skirt,P.inset,s*.52,-.23,1.051,[[-.029,-.17],[.029,-.17],[.029,.17],[-.029,.17]],.011,.008,[-.13,0,0]);
    loft(b,P.inset,s*1.06,-.10,.53,[[-.85,.78,.73],[-.58,.94,.93],[.56,.70,.77]],3.65);
    for(const z of [-.67,-1.0])w.box(b,P.inset,s*1.236,.13,z,.20,.38,.50);
    loft(b,P.shell,s*.98,-.13,-.80,[[-.93,.91,.67,-.14,s*.07],[-.85,1.02,.77,-.13],[.45,.85,.65],[.71,.71,.49]],4.6);
  }
  const buckle=joint(T,b,'Core block release',0,.01,.98);buckle.rotation.x=-.15;
  rakedPlate(T,w,buckle,P.shell,[[-1.06,.45,.81,-.34,.08],[-.96,.57,.91,-.37,.07],[.49,.67,.85,-.38,.08],[.75,.53,.63,-.27,.06]]);
  tube(buckle,P.amber,0,.41,.895,.343,.10,H);tube(buckle,P.caution,0,.41,.964,.287,.063,H);
  for(const s of [-1,1]){
    for(const y of [-.37,-.12])box(b,P.inset,s*.785,y,1.415,.31,.04,.035,-.14,s*.18);
    loft(g,P.shell,s*1.06,.55,.01,[[-.70,.49,.89],[-.56,.67,1.02],[.58,.65,1.03],[.78,.47,.81]],4.4,[-.09,0,s*.075]);
  }
  loft(g,P.inset,0,.76,-.06,[[-.90,1.25,.98],[-.72,1.54,1.11],[.94,1.83,1.17],[1.10,1.75,.99]],3.33);
  // Paired broad pectoral castings lean forward over the yellow radiator banks.
  for(const s of [-1,1]){
    const bank=joint(T,g,'Pectoral casting',s*1.22,2.39,-.01);bank.rotation.y=s*.105;
    const rows=[[-.99,.74,2.00,1.22],[-.90,.74,2.11,1.33],[-.36,.68,2.26,1.49],[-.27,.11,2.38,1.65],[-.14,.039,2.43,1.70],[.32,.030,2.45,1.61],[.86,.026,2.42,1.41],[1.20,.022,2.31,1.23],[1.33,.033,2.22,1.15],[1.39,.05,2.15,1.10]];
    const cast=rows.map(([y,left,right,z])=>{
      const ix=v=>s*(v-1.22),ox=(v,dy,z0)=>[ix(v),y+dy,z0];
      const line=[ox(left+.025,0,z+.025),ox(left+.16,.02,z+.058),ox((left+right)*.52,.033,z+.082),ox(right-.25,.03,z+.026),ox(right-.095,.024,z-.03),ox(right-.025,.017,z-.105),ox(right,0,z-.19),ox(right-.01,0,-.72),ox(right-.17,.008,-.94),ox(left+.20,.015,-1.03),ox(left+.02,0,-.86),ox(left,0,z-.110)];
      return s>0?line:line.reverse();
    });
    surface(T,w,bank,P.shell,cast);bank.rotation.y=0;
    loft(bank,P.shell,0,-.86,-.20,[[-.72,.53,.74],[-.51,.74,1.00],[.05,.94,1.28],[.54,1.01,1.23]],3.75);
    const vent=joint(T,bank,'Inset two-louvre radiator',0,-.455,1.565);vent.rotation.x=.145;
    const aperture=[[-.87,-.37],[.75,-.37],[.89,.27],[.83,.40],[-.78,.40],[-.88,.28]];
    plate(vent,P.inset,0,0,-.09,aperture,.158,.057);
    plate(vent,P.recess,0,0,.080,aperture.map(([x,y])=>[x*.92,y*.82]),.055,.023);
    for(const y of [-.130,.095])plate(vent,P.caution,-.01,y,.144,[[-.748,-.079],[.654,-.079],[.73,.065],[-.72,.082]],.101,.025,[-.175,0,0]);
    // Break at the angled collar, visible all the way across the top of the chest.
    bar(bank,P.inset,[s*-.95,1.20,1.285],[s*-.34,1.34,1.18],.017);
    if(s>0){const n=marking(T,w,bank,.16,.108,1.770,.408);n.rotation.x=-.24;}
    const cradle=joint(T,g,'Cannon cradle',s*1.66,3.27,-.80);
    for(const side of [-1,1])plate(cradle,P.shell,side*.62,.23,0,[[-.73,-.29],[.68,-.29],[.67,.71],[.36,1.03],[-.53,.86],[-.76,.43]],.14,.064,[0,side*H,0]);
    // The kit has two prominent grey, independent cylindrical backpack drums.
    const d=joint(T,g,'Ammunition and thruster pod',s*1.03,2.02,-1.84);
    loft(d,P.blue,0,0,0,[[-1.68,.63,.61],[-1.54,.80,.75],[-1.40,.83,.78],[.89,.86,.80],[1.32,.81,.71],[1.62,.59,.54],[1.71,.33,.35]],2.30);
    tube(d,P.joint,0,-1.41,0,.83,.048);tube(d,P.gun,0,-1.56,0,.71,.20,0,0,.59);
    tube(d,P.dark,0,-1.665,0,.51,.08);
    const exhaust=joint(T,d,'Outer circular pod intake',s*.240,.87,-.659);
    exhaust.rotation.set(0,Math.PI-s*.29,0);
    w.turning(exhaust,P.gun,0,0,[[-.117,.44],[-.012,.482],[.21,.489],[.248,.449],[.246,.395]]);
    w.turning(exhaust,P.recess,0,0,[[.245,.395],[.175,.378],[.171,0]]);
    for(let k=0;k<4;k++){
      const y=(k-1.5)*.155;box(exhaust,P.blue,0,y,.203,2*Math.sqrt(.361**2-y*y),.059,.065,-.175);
    }

  }
  rakedPlate(T,w,g,P.blue,[[.73,.74,-1.73,-2.49,.13],[.81,.86,-1.68,-2.56,.12],[2.78,.82,-1.43,-2.48,.14],[2.87,.69,-1.47,-2.39,.12]]);
  const hatch=joint(T,g,'Projecting cockpit hatch',0,1.42,.43);
  rakedPlate(T,w,hatch,P.inset,[[-1.48,.58,1.00,.0,.11],[-1.38,.67,1.14,-.1,.15],[.50,.79,1.21,-.21,.12],[.86,.70,1.18,-.20,.09],[.94,.57,1.02,-.10,.11]]);
  rakedPlate(T,w,hatch,P.edge,[[-1.36,.48,1.09,.27,.12],[-1.25,.59,1.21,.22,.10],[.58,.69,1.34,.20,.10],[.78,.61,1.24,.22,.12]]);
  loft(g,P.inset,0,3.71,-.045,[[-.32,.73,.83],[-.20,1.13,1.10],[.22,1.08,.87],[.32,.88,.70]],3.18);
  loft(g,P.shell,0,3.53,.51,[[-.28,.53,.57],[-.18,.72,.69],[.25,1.0,.68,-.10],[.36,.96,.54,-.15]],3.34);
  loft(g,P.joint,0,3.98,-.07,[[-.18,.57,.51],[-.04,.74,.62],[.26,.65,.57]],2.54);
}
function cannons(T,w,u,i,side){
  const g=u.chest,P=paint,{tube,turning,box,bar}=w;
  const pivot=joint(T,g,'Cannon elevation '+i,side*1.63,3.63,-.73);u.mount.push(pivot);pivot.rotation.x=-.84;
  tube(g,P.joint,side*1.63,3.63,-.73,.55,1.52,0,H);
  tube(g,P.steel,side*2.365,3.63,-.73,.374,.05,0,H);
  const a=joint(T,pivot,'Recoil slide '+i);u.slide.push(a);
  // The forward taper is uninterrupted and uncuffed. The breech has a hard shoulder
  // at the change in diameter and a second concentric collar where it enters the yoke.
  const z=5.07,dy=.115;
  turning(a,P.blue,0,dy,[[-1.08,0],[-1.08,.42],[-.96,.56],[-.78,.61],[.58,.61],[.64,.635],[.79,.635],[.83,.605],[2.55,.605],[2.69,.555],[3.20,.535],[3.26,.495]]);
  turning(a,P.recess,0,dy,[[3.13,.505],[3.23,.552],[3.40,.539],[3.48,.493]]);
  turning(a,P.gun,0,dy,[[3.36,.47],[3.43,.533],[3.59,.552],[z-.11,.422],[z-.033,.423],[z+.010,.401],[z+.024,.291]]);
  turning(a,P.dark,0,dy,[[z+.024,.291],[z-.11,.287],[z-.38,.278],[z-.60,.245]]);
  turning(a,P.recess,0,dy,[[z-.60,.245],[z-.631,.240],[z-.635,0]]);
  for(let j=0;j<8;j++){
    const ang=j*TAU/8,dx=Math.cos(ang)*.592,ry=Math.sin(ang)*.592;
    bar(a,P.gun,[dx,dy+ry,1.64],[dx*.965,dy+ry*.965,2.31],.049,.049,8);
  }
  box(a,P.joint,0,-.34,-.11,.68,.49,1.80);
  u.muzzles.push(joint(T,a,'Bore '+i,0,dy,z+.04));
}
function beamRifle(T,w,fore){
  const P=paint,{turning,plate,box,tube,bar}=w;
  const g=joint(T,fore,'RX-77 BOWA XBR-L',0,-2.78,.40);g.rotation.set(1.30,0,-.025);
  const a=joint(T,g,'Main receiver');
  // Asymmetric side receiver, low trigger guard, elbow-clear stock and the RX-77's
  // distinct offset optical drum are all separate from its long tapered beam tube.
  turning(a,P.dark,0,.36,[[-1.59,0],[-1.59,.32],[-1.43,.37],[-.88,.37],[-.83,.316],[.38,.316],[.43,.371],[1.03,.371],[1.14,.303],[2.04,.303],[2.13,.247],[2.95,.247],[3.07,.205],[4.60,.117],[4.77,.137],[5.06,.133],[5.13,.152],[5.48,.139],[5.57,.102],[6.29,.075],[6.31,.052],[6.22,.045],[6.2,0]]);
  w.turning(a,P.blue,-.28,.32,[[-.91,0],[-.91,.285],[-.83,.320],[.14,.320],[.24,.285],[.95,.285],[1.02,.257],[1.51,.257],[1.55,.222],[1.55,0]]);
  for(const vz of [-.61,.31,1.17])tube(a,P.dark,-.27,.32,vz,.327,.087,H);
  box(a,P.blue,0,-.08,-1.12,.47,.46,1.04,-.08);box(a,P.blue,0,.10,-1.74,.48,.78,.21,-.09);
  const frame=[[-1.11,.07],[-.95,-.13],[-.88,-.78],[.34,-.79],[.53,-.40],[.66,-.39],[.43,-.98],[-1.04,-.98],[-1.17,-.24]];
  plate(a,P.blue,.026,0,0,frame,.12,.027,[0,H,0]);
  box(a,P.joint,0,-.29,-.31,.29,.77,.35,-.16);box(a,P.blue,-.30,.08,.41,.21,.69,1.24);
  for(let k=0;k<4;k++)box(a,P.recess,-.421,.05,.05+.18*k,.021,.43,.068,-.11);
  box(a,P.blue,-.155,.79,.28,.395,.91,.53,-.10);
  turning(a,P.gun,-.18,1.28,[[-.31,0],[-.31,.29],[-.19,.34],[.08,.35],[.24,.415],[.86,.415],[.95,.378],[.96,.298]]);
  turning(a,P.amber,-.18,1.28,[[.96,.300],[.977,.282],[.977,0]]);
  for(let k=0;k<6;k++){
    const q=k*TAU/6;bar(a,P.blue,[.237*Math.cos(q),.36+.237*Math.sin(q),2.41],[.218*Math.cos(q),.36+.218*Math.sin(q),2.90],.031);
  }
}
function arms(T,w,u,i,s){
  const P=paint,{loft,tube,box,ell,plate}=w;
  const a=joint(T,u.chest,'Shoulder '+i,s*3.00,2.86,-.01);u.shoulder.push(a);a.rotation.z=s*.065;
  // Separate two banded hemispheres on a slanted axis leave a physical groove in
  // the circular shoulder armor. The smaller back shell tucks under its forward fairing.
  const pauldron=joint(T,a,'Split spherical pauldron',0,-.04,-.01);
  pauldron.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(s*.60,.66,.46).normalize());
  ell(pauldron,P.joint,0,0,0,1.042,1.058,1.045);
  function dome(low,high,color,nudge=0){
    const rows=[];const count=15;
    for(let j=0;j<=count;j++){
      const p=low+(high-low)*j/count;
      const radius=1.065*Math.sin(p),y=1.067*Math.cos(p);rows.unshift([y,Math.max(.012,radius),Math.max(.012,radius)]);
    }
    loft(pauldron,color,0,nudge,0,rows,2);
  }
  dome(.026,1.36,P.gun,.012);dome(1.40,2.45,P.blue,0);dome(2.487,Math.PI-.01,P.blue,-.009);
  for(const z of [-.43,.43]){tube(a,P.joint,s*.963,-.31,z,.044,.059,0,H,undefined,12);}
  loft(a,P.shell,0,-1.32,.002,[[-.72,.53,.56],[-.65,.60,.61],[.34,.64,.65],[.59,.56,.60]],2.08);
  const f=joint(T,a,'Elbow '+i,0,-2.20,.005);u.elbow.push(f);
  tube(f,P.joint,0,.04,0,.42,.76,0,H);
  loft(f,P.joint,0,-.12,0,[[-.40,.40,.38],[-.32,.442,.43],[.18,.425,.38],[.34,.33,.33]],3.21);
  for(const y of [-.26,-.10,.06])box(f,P.steel,0,y,.395,.58,.035,.057);
  // The biceps and broad forearm cowls are separated by a visible dark elbow.
  const form=[[-1.97,.60,.63,0],[-1.90,.71,.73,0],[-1.71,.73,.76,.02],[-.72,.67,.69,.03],[-.39,.62,.65,0]];
  circRows(T,w,f,P.shell,form,([y,rx,rz,z],q,i)=>{
    const x=Math.sin(q),zz=Math.cos(q),lip=(Math.max(0,-zz)*.54+Math.max(0,s*x)*.20);
    return [x*rx,y+(i===4?lip:0),zz*rz+z];
  });
  loft(f,P.inset,0,-1.86,.016,[[-.13,.59,.62],[-.09,.71,.74],[.06,.718,.75]],2.06);
  loft(f,P.steel,0,-2.071,.027,[[-.17,.42,.47],[.12,.46,.51]],2.21);
  fitGunplaHand(T,w,f,s);
  if(i===0)beamRifle(T,w,f);
}
function legs(T,w,u,i,s){
  const P=paint,{loft,tube,ell,box,bar,plate}=w;
  const a=joint(T,u.waist,'Hip '+i,s*1.13,-.60,-.018);a.rotation.z=s*.078;u.thigh.push(a);
  const knee=joint(T,a,'Knee '+i,0,-3.63,-.015);u.shin.push(knee);
  const ankle=joint(T,knee,'Ankle '+i,0,-3.41,-.05);u.foot.push(ankle);
  tube(a,P.joint,0,-.13,0,.64,1.32,0,H);
  // A single outer thigh casting has a diagonal bottom cut for its knee cylinder.
  circRows(T,w,a,P.shell,[[-3.17,.70,.72],[-3.09,.80,.82],[-2.70,.87,.89],[-1.38,.92,.90],[-.40,.80,.82],[-.31,.65,.70]],([y,w,d],q,j)=>{
    const x=Math.sin(q),z=Math.cos(q);return [w*Math.sign(x)*Math.abs(x)**.83,y+(j<2?.30*Math.max(0,-z):0),d*Math.sign(z)*Math.abs(z)**.81];
  });
  bar(a,P.inset,[s*.47,-.52,.738],[s*.49,-2.80,.754],.019,.017,8);
  tube(knee,P.joint,0,.17,0,.724,1.36,0,H);tube(knee,P.dark,s*.676,.17,0,.503,.079,0,H);
  const kneeBack=joint(T,knee,'Exposed lower knee mechanism',0,.28,-.07);
  loft(kneeBack,P.joint,0,0,0,[[-.84,.51,.56],[-.65,.66,.64],[.61,.68,.61],[.83,.59,.56]],3.45);
  for(let l=0;l<6;l++)box(kneeBack,P.dark,0,-.61+l*.213,-.702,.86,.155,.10,.04);
  // Bell-shaped greave, hollow around both sides of the ankle. The top edge
  // dips behind the exposed knee joint, just as it does on the kit's rear view.
  const rows=[[-3.22,.87,1.02],[-3.13,.98,1.12],[-2.76,1.01,1.15],[-1.60,.978,1.04],[-.60,.929,.908],[-.19,.795,.824]];
  circRows(T,w,knee,P.shell,rows,([y,w,d],q,j)=>{
    const x=Math.sin(q),z=Math.cos(q),relief=Math.max(0,(Math.abs(x)-.38)/.62);
    const arch=(j<2?.53*Math.pow(relief,2.3):0),rear=(j===5?-.62*Math.pow(Math.max(0,-z),4):0);
    return [Math.sign(x)*Math.abs(x)**.85*w,y+arch+rear,Math.sign(z)*Math.abs(z)**.80*d+(j<3?.11:0)];
  });
  // Teardrop kneecap with a broad belly and extremely narrow upper and lower tips.
  loft(knee,P.shell,0,.29,.806,[[-.77,.09,.11,.15],[-.68,.29,.23,.15],[-.41,.55,.35,.17],[-.12,.64,.39,.18],[.19,.61,.36,.17],[.47,.52,.31,.13],[.76,.37,.22,.09],[1.05,.17,.13,.035],[1.17,.045,.048]],2.03,[-.073,0,0]);
  bar(knee,P.inset,[0,-.49,.979],[0,-1.57,1.197],.017);bar(knee,P.inset,[0,-1.57,1.197],[0,-3.07,1.231],.016);
  const cheek=joint(T,knee,'Lateral calf cap',s*.83,-1.05,-.16);cheek.rotation.z=-s*.07;
  plate(cheek,P.inset,0,0,0,[[-.43,-.49],[.33,-.49],[.44,.72],[.26,.87],[-.31,.81]],.11,.045,[0,s*H,0]);
  plate(cheek,P.edge,s*.101,0,0,[[-.39,-.45],[.30,-.45],[.40,.68],[.23,.81],[-.27,.76]],.136,.040,[0,s*H,0]);
  if(i===1){const m=marking(T,w,knee,0,-2.88,1.254,.49);m.rotation.x=-.025;}
  const foot=ankle;foot.rotation.y=s*.077;
  tube(foot,P.joint,0,.11,-.06,.83,1.56,0,H);
  for(const sd of [-1,1]){
    tube(foot,P.dark,sd*.787,.11,-.06,.745,.12,0,H);tube(foot,P.blue,sd*.870,.11,-.06,.617,.073,0,H);
    tube(foot,P.joint,sd*.91,.11,-.06,.42,.027,0,H,undefined,16);
  }
  loft(foot,P.joint,0,-.11,.04,[[-.58,.71,.73],[-.39,.80,.79],[.31,.65,.59]],3.06);
  for(let k=0;k<5;k++)box(foot,P.dark,0,-.424+k*.165,.76-.068*k,1.08,.128,.125,-.19);
  // The toe has a sloping trapezoidal cap and a conspicuously low, tapered heel.
  rakedPlate(T,w,foot,P.dark,[[-1.01,.94,2.01,-1.28,.22],[-.96,1.05,2.10,-1.31,.28],[-.74,1.065,2.10,-1.31,.25],[-.69,1.025,2.05,-1.26,.24]]);
  const toe=joint(T,foot,'Faceted toe block');
  rakedPlate(T,w,toe,P.blue,[[-.70,1.022,2.05,-1.26,.24],[-.63,1.029,2.035,-1.24,.25,.045],[-.51,.998,1.92,-1.17,.24,.16],[-.31,.927,1.62,-1.13,.22,.22],[-.18,.78,1.17,-1.03,.16,.15]]);
  for(const x of [-.60,.60])bar(foot,P.recess,[x,-.994,2.037],[x,-.93,2.085],.025,.019);
}
export function buildGuncannon(T,root,w){
  const body=joint(T,root,'Suspension');const waist=joint(T,body,'Core block',0,8.68,0);
  const chest=joint(T,waist,'Upper hull',0,1.12,.035);const h=joint(T,chest,'Head',0,4.23,.093);
  const u={root,body,waist,chest,head:h,tank:false,shoulder:[],elbow:[],thigh:[],shin:[],foot:[],mount:[],slide:[],muzzles:[],treads:null};
  torso(T,w,u);head(T,w,u);
  for(const [i,s] of [-1,1].entries()){cannons(T,w,u,i,s);arms(T,w,u,i,s);legs(T,w,u,i,s);}
  w.finish(new Set([body,waist,chest,h,...u.mount,...u.slide,...u.shoulder,...u.elbow,...u.thigh,...u.shin,...u.foot]));
  // Match the published 17.5 m head-height dimension. Keeping animated links at unit
  // scale lets targeting and elevation use their actual translations in metres.
  const metres=17.50/(8.68+1.12+4.23+2.07);
  root.traverse(link=>{if(link!==root)link.position.multiplyScalar(metres);if(link.isMesh)link.scale.multiplyScalar(metres);});
  return u;
}
