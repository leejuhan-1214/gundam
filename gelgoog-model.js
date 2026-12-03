// MS-14A/S armor in meters, facing +Z. Source silhouettes and construction references:
// https://gundam-official.com/mecha/i754utp3hym9u0u3avoyguru
// https://tamashiiweb.com/item/12316/  https://tamashiiweb.com/item/12495/
// https://www.dalong.net/reviews/hg/h76/h76_p_e.htm
const TAU=Math.PI*2,front=[Math.PI/2,0,0],side=[0,0,Math.PI/2];
const graphite=0x29303a,mechanism=0x45515c,steel=0x76818a,inside=0x242b34,sole=0x303843;
const handed=(n,p)=>Math.sign(n)*Math.abs(n)**p;

// A row is one cross-section of a casting. Separate inside and rim surfaces preserve the break in the normal at a rolled edge.
function surface(T,part,color,rows,steps,point,closed=false,reverse=false){
  const positions=[],indices=[],columns=steps+(closed?0:1);
  for(let j=0;j<rows.length;j++)for(let i=0;i<columns;i++)positions.push(...point(rows[j],i/steps));
  for(let j=1;j<rows.length;j++)for(let i=0;i<steps;i++){
    const a=(j-1)*columns+i,b=(j-1)*columns+(i+1)%columns,c=a+columns,d=b+columns;
    if(reverse)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();geo.userData.armorFinish=true;
  part.base.push({geo,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
}
function wrap(T,part,color,rows,shape,n=32){surface(T,part,color,rows,n,(row,u)=>shape(row,Math.sin(TAU*u),Math.cos(TAU*u)),true);}
function hoop(T,part,col,a,b,point,n=16){surface(T,part,col,a,n,(row,u)=>point(row,b[0]+u*(b[1]-b[0])));}
function panel(T,part,color,rows,n=12){
  surface(T,part,color,rows,n,([y,w,m,e,x=0],u)=>{const s=2*u-1;return [x+w*s,y,m+(e-m)*s*s];});
}
function socketFace(T,p,color,base,r,normal){
  const axis=new T.Vector3(...normal).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
  function band(c,rad,depth,z){const a=new T.Vector3(...base).addScaledVector(axis,z);p.disk(c,a.toArray(),rad,depth);p.base.at(-1).q=q;}
  band(color,r,.073,0);band(inside,r*.77,.043,.049);band(0x313942,r*.53,.019,.078);
}
function helmet(T,r,m,commander){
  const {head:h,eye:e}=r;
  h.hull(mechanism,[0,.03,.00],[[-.35,.58,.49],[-.18,.64,.62],[.24,.60,.59]],2);
  // One brow runs across the mono-eye and continues down the back of the helmet; the rear armor encloses the neck.
  const brow=([t,rx,rz,y],s,c)=>{
    const rear=Math.max(0,-c),flank=Math.abs(s),base=1.00+.11*Math.max(c,0)-.12*Math.max(c,0)**8-.69*rear-.08*flank;
    return [rx*s,y+(1-t)*base,-.06+rz*c+.26*(1-t)*Math.max(c,0)**7];
  };
  const shell=[[0,1.18,1.10,0],[.055,1.20,1.12,.075],[.20,1.17,1.11,.37],[.41,1.04,1.01,.79],[.64,.80,.84,1.22],[.82,.56,.62,1.58],[.94,.31,.37,1.82],[1,.017,.024,1.99]];
  wrap(T,h,m.plate,shell,brow,46);
  wrap(T,h,m.armor,[[0,1.07,1.01,-.045],shell[0]],brow,46);
  // Recessed black optical track. The cheek cowls hide its lower corners and leave a narrow oblique slit in front.
  const track=([y,rx,rz],s,c)=>[rx*s,y+.17*Math.max(0,c)-.40*Math.max(0,-c),-.035+rz*c];
  wrap(T,h,0x161c26,[[.47,.98,.96],[.51,1.092,1.07],[.89,1.16,1.10],[1.06,1.10,1.04]],track,40);
  // The broad rear crest is centered on the sagittal ridge. It reads as a single swept fin in profile.
  h.blade(m.plate,[[0,1.50,-.41,.27,.38],[0,1.73,-.54,.28,.49],[0,2.01,-.65,.23,.42],[0,2.29,-.82,.15,.28],[0,2.54,-1.00,.043,.09],[0,2.58,-1.03,.025,.030]]);
  for(const side of [-1,1]){
    // From the nose seam toward the occiput. This is the cast cheek, ear shroud and jaw in one shell.
    const rows=[[-.30,.35,.38,.25,.29],[.00,.48,.64,.49,.45],[.19,.60,.80,.78,.55],[.40,.68,.94,.97,.72],
      [.55,.70,1.025,1.02,.78],[.70,.68,1.03,1.00,.77],[.83,.58,.97,.87,.68]];
    surface(T,h,m.armor,rows,18,([y,x0,x1,zf,zb],u)=>{
      const a=Math.PI*u;return [side*(x0+(x1-x0)*Math.sin(a)),y-.04*Math.cos(a),.07+(u<.5?zf:zb)*Math.cos(a)];
    });
    socketFace(T,h,m.armor,[side*1.00,.60,-.23],.15,[side*.92,.04,-.22]);
  }
  // Tapered quadrilateral pressure mask, swept down and forward. A thick cheek surround blends its flanks into the helmet.
  const jaw=[[.42,.68,.17,.43],[.70,.67,.45,.46],[.89,.65,.61,.42],[1.13,.59,.58,.37],[1.41,.49,.49,.29],[1.76,.405,.35,.218],[1.885,.36,.255,.17]];
  surface(T,h,m.plate,jaw,24,([z,w,y,hh],u)=>{const a=TAU*u;return [w*handed(Math.sin(a),.57),y+hh*handed(Math.cos(a),.58),z];},true,true);
  panel(T,h,m.armor,[[.10,.31,1.870,1.858],[.15,.37,1.902,1.885],[.34,.36,1.90,1.889],[.405,.29,1.883,1.87]],8);
  for(const s of [-1,1])socketFace(T,h,m.armor,[s*.200,.214,1.891],.112,[s*.04,-.13,1]);
  // Embossed strips at the visor ends and forehead emphasize the break between the brow and dark eye track.
  for(const s of [-1,1])h.curve(m.armor,[[s*.64,1.46,.76],[s*.75,1.28,.78],[s*.79,1.04,.79]],.041);
  // Commander horn grows from the front crown ahead of the rear crest.
  if(commander)h.blade(m.plate,[[0,1.46,.80,.14,.14],[0,1.62,.78,.20,.145],[0,1.84,.72,.16,.12],[0,2.29,.53,.088,.072],[0,2.60,.46,.012,.012]]);
  e.disk(mechanism,[0,0,1.146],.211,.117,front);e.ell(0xff66a7,[0,0,1.228],[.184,.137,.083],undefined,true);e.ell(0xffdabf,[-.033,.024,1.297],[.054,.047,.022],undefined,true);
}
function torso(T,r,m){
  const {hip:h,chest:c}=r;
  h.hull(graphite,[0,-.37,0],[[-1.54,.61,.71],[-1.01,.96,.86],[-.12,1.30,.98],[.77,1.57,1.10]],2.47);
  // The skirt is a bowed continuous casting with two distinct thigh arches and a low, full rear bell.
  const skirt=[[0,2.62,2.00,-1.80],[.057,2.63,2.025,-1.70],[.19,2.53,1.93,-1.32],[.40,2.36,1.75,-.79],[.59,2.15,1.50,-.31],[.80,1.89,1.25,.16],[.96,1.69,1.12,.39],[1,1.58,1.07,.43]];
  const profile=([t,w,d,y],s,c)=>{
    const arch=Math.exp(-(((Math.abs(Math.atan2(s,c))-.80)/.48)**2)),front=Math.max(0,c),rear=Math.max(0,-c);
    return [w*(1+.23*(1-t)**1.2)*handed(s,.93),y+(1-t)**2*(.98*arch-.40*Math.abs(s)-.36*rear-.07*front**10),d*(1+.09*(1-t))*c-.13-.10*rear];
  };
  wrap(T,h,m.torso,skirt,profile,56);
  wrap(T,h,m.trim,[[0,2.46,1.86,-1.77],skirt[0]],profile,56);
  wrap(T,h,graphite,[[0,2.23,1.68,-1.60],[0,2.46,1.86,-1.77]],profile,56);
  h.hull(m.trim,[0,.52,-.02],[[-.18,1.58,1.06],[-.09,1.60,1.07],[.10,1.49,1.05],[.24,1.42,1.00]],2.9);
  // Central front fauld, widest above its groin and folded down to a narrow lower point.
  panel(T,h,m.torso,[[-1.96,.10,2.01,1.97],[-1.76,.32,2.09,2.00],[-1.26,.53,2.04,1.91],[-.68,.66,1.80,1.68],[-.10,.69,1.46,1.32],[.27,.60,1.27,1.14]],14);
  for(const s of [-1,1])h.curve(m.trim,[[s*.59,.20,1.19],[s*.69,-.28,1.52],[s*.55,-1.20,1.93],[s*.22,-1.83,2.01]],.028);
  c.hull(m.trim,[0,-.79,-.02],[[-1.29,1.54,1.05],[-1.01,1.44,1.04],[-.73,1.36,1.01],[-.27,1.27,.94],[.28,1.35,.97]],2.40);
  c.hull(m.torso,[0,0,0],[[-.88,1.47,1.10],[-.74,1.49,1.13],[-.43,1.44,1.135],[-.12,1.43,1.17],[.26,1.48,1.22],[.65,1.62,1.285],[.99,1.80,1.30]],3.06);
  for(let i=0;i<3;i++)c.hull(m.trim,[0,-.82+i*.110,-.01],[[-.020,1.46,1.13],[.014,1.50,1.16],[.043,1.45,1.13]],2.75);
  c.disk(m.trim,[0,.00,1.161],.465,.12,front);c.disk(m.torso,[0,.00,1.217],.411,.068,front);c.disk(m.badge,[0,.00,1.27],.356,.040,front);
  const chestPoint=([w,d,y,t],s,z)=>{
    const f=Math.max(0,z),rear=Math.max(0,-z),edge=Math.abs(s);
    return [w*handed(s,.78),y+.25*edge+.17*f*(1-t)-.16*rear+(t*.37-.25*(1-t))*f**3, d*handed(z,.78)-.035+.18*f**8*(1-t)];
  };
  const rows=[[1.74,1.28,.56,0],[2.07,1.46,.84,.04],[2.19,1.54,1.36,.22],[2.32,1.54,1.93,.47],[2.35,1.43,2.36,.68],[2.28,1.30,2.61,.83],[1.93,1.11,2.78,.95],[1.18,.83,2.69,1]];
  wrap(T,c,m.torso,rows,chestPoint,48);
  // Four recessed heat exchanger banks bend around the bottom of the chest. Each bank has a rolled frame and real spaces between blades.
  for(const [a,b] of [[-.84,-.07],[.07,.84],[-1.68,-.91],[.91,1.68]]){
    const curve=([v,bias],angle)=>{
      const s=Math.sin(angle),z=Math.cos(angle),edge=Math.abs(s),w=2.085+.12*v,d=1.51+.065*v;
      return [(w+bias)*handed(s,.78),.76+.61*v+.28*Math.max(0,z)-.13*edge,(d+bias)*handed(z,.78)+.14*Math.max(0,z)**5-.02];
    };
    hoop(T,c,m.trim,[[0,.022],[1,.023]],[a,b],curve,10);hoop(T,c,inside,[[.07,.036],[.95,.037]],[a+.02,b-.02],curve,10);
    for(const v of [.20,.45,.70])hoop(T,c,m.torso,[[v,.047],[v+.06,.080],[v+.10,.071]],[a+.037,b-.037],curve,10);
  }
  c.hull(graphite,[0,2.67,0],[[-.12,1.02,.76],[.08,1.09,.83],[.26,.87,.68]],2.40);
  // Compact propulsion pack and nozzle mouths at the back of the cuirass.
  c.hull(m.trim,[0,1.50,-1.30],[[-1.07,.88,.45],[-.80,1.23,.59],[.63,1.20,.68],[.96,.85,.49]],3.45);
  c.plate(m.armor,[0,1.17,-2.07],[[-.50,-.60],[.50,-.60],[.73,-.34],[.73,.41],[.32,.68],[-.32,.68],[-.73,.41],[-.73,-.34]],.18,.045);
  for(const s of [-1,1]){
    c.hull(m.shadow,[s*.92,1.72,-1.91],[[-.45,.30,.27],[-.35,.38,.38],[.32,.38,.36],[.45,.32,.30]],3.8);
    c.disk(graphite,[s*.88,1.78,-2.265],.300,.105,front);c.ring(steel,[s*.88,1.78,-2.327],.245,.033);
    for(let i=0;i<4;i++)c.box(mechanism,[s*.79,1.00-i*.18,-2.012],[.34,.071,.13],[-.38,0,s*.035]);
    c.hull(mechanism,[s*.78,.65,-1.56],[[-.70,.45,.52],[-.56,.51,.56],[-.03,.38,.47],[.19,.28,.35]],2.08);
    c.disk(inside,[s*.78,-.07,-1.56],.388,.06);c.disk(steel,[s*.78,-.109,-1.56],.195,.035);
  }
}
function legs(T,limb,m,s){
  const {thigh:t,shin:k,foot:f}=limb;
  t.ell(mechanism,[0,-.06,0],[.70,.69,.72]);
  const thighRows=[[-3.36,.63,.64,.095],[-3.23,.75,.79,.09],[-2.89,.83,.84,.05],[-2.14,.96,.95,-.01],[-1.33,1.07,1.01,-.08],[-.83,1.02,.98,-.05],[-.51,.83,.83],[ -.33,.65,.67]];
  t.hull(m.armor,[0,0,0],thighRows,2.53,[.035,0,-s*.044]);
  k.disk(graphite,[0,.01,0],.537,1.60,side);for(const sign of [-1,1]){
    k.disk(mechanism,[sign*.81,.03,0],.442,.11,side);k.disk(m.armor,[sign*.867,.025,0],.351,.085,side);
  }
  const greave=[[0,-4.11,1.57,1.91,-.30],[.03,-4.09,1.61,1.95,-.30],[.10,-3.86,1.58,1.93,-.31],[.24,-3.40,1.47,1.83,-.32],
    [.42,-2.74,1.32,1.62,-.32],[.62,-1.99,1.15,1.38,-.27],[.82,-1.17,.92,1.07,-.16],[.95,-.66,.80,.81,-.07],[1,-.42,.66,.63,.01]];
  const cape=([t,y,w,d,zc],sa,c)=>{
    const toe=Math.max(0,c),back=Math.max(-c,0),flair=(1-t)**2;
    return [w*handed(sa,.86)+s*.24*flair,y+flair*(1.59*toe**3.47-.20*back+.08*sa*s),zc+d*handed(c,.91)-.19*flair*back];
  };
  wrap(T,k,m.armor,greave,cape,46);
  wrap(T,k,m.plate,[[0,-4.045,1.49,1.83,-.29],greave[0]],cape,46);
  wrap(T,k,mechanism,[[0,-3.78,1.28,1.62,-.29],[0,-4.045,1.49,1.83,-.29]],cape,46);
  // The raised kneecap has a faceted inset and a beveled socket rather than a dark painted ellipse.
  const rim=[[0,1.06,.76],[.595,.65,.965],[.75,.16,1.105],[.59,-.49,1.23],[.275,-1.08,1.33],[0,-1.23,1.35],[-.29,-1.06,1.33],[-.60,-.45,1.23],[-.74,.15,1.105],[-.58,.64,.97]];
  const inner=rim.map(([x,y,z])=>[x*.66,(y+.045)*.735-.095,z+.145]);
  const pocket=inner.map(([x,y,z])=>[x*.86,y*.86-.045,z-.119]);
  const rows=rings=>{const pos=[],ix=[];for(const ring of rings)for(const p of ring)pos.push(...p);
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<rim.length;i++){const a=j*rim.length+i,b=j*rim.length+(i+1)%rim.length;ix.push(a,b,a+rim.length,b,b+rim.length,a+rim.length);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();geo.userData.armorFinish=true;return geo;};
  const layer=(geo,color)=>k.base.push({geo,color,at:[0,0,0],rot:[0,0,0],sz:[1,1,1]});
  layer(rows([rim.map(([x,y,z])=>[x*.93,y*.96,z-.11]),rim,inner]),m.plate);layer(rows([inner,pocket]),m.armor);
  layer(rows([pocket,pocket.map(([x,y,z])=>[x*.03,y*.04,1.12])]),graphite);
  panel(T,k,m.plate,[[-3.41,.27,1.30,1.16],[-3.23,.49,1.33,1.11],[-2.26,.44,1.39,1.18],[-1.38,.31,1.34,1.22],[-1.10,.20,1.33,1.27]],12);
  f.hull(sole,[0,-.05,0],[[-.85,1.12,1.79,.56],[-.76,1.25,1.91,.56],[-.50,1.28,1.90,.58],[-.31,1.19,1.70,.56]],3.50);
  f.hull(m.boot,[0,0,.02],[[-.50,1.22,1.86,.59],[-.41,1.23,1.84,.63],[-.23,1.13,1.72,.60],[.03,.92,1.41,.39],[.28,.75,1.00,.18],[.52,.57,.64,.04]],3.15);
  panel(T,f,m.armor,[[-.29,.71,2.38,2.25],[-.19,.71,2.25,2.07],[-.06,.64,2.05,1.94],[.09,.52,1.76,1.68],[.23,.39,1.41,1.36]],12);
  for(const x of [-.65,0,.65])f.box(graphite,[x,-.75,2.41],[.23,.125,.046],[-.16,0,0]);
}
function shoulder(T,part,m,s){
  // Cross sections cut laterally through a single flaring pressing: deep at the deltoid, widening to a folded, aft-swept outer lip.
  const sections=[[-1.04,.33,-.27,.15,.03],[-.87,.72,-.54,.62,.02],[-.55,1.09,-.69,1.00,.01],[-.10,1.34,-.71,1.26,-.01],
    [.42,1.49,-.63,1.46,-.06],[.87,1.49,-.48,1.59,-.12],[1.18,1.37,-.20,1.65,-.19],[1.43,1.18,.19,1.76,-.26],
    [1.60,.96,.56,1.88,-.34],[1.73,.72,.94,1.99,-.43],[1.84,.46,1.30,2.11,-.50],[1.91,.22,1.70,2.19,-.58],[1.94,.038,2.13,2.24,-.63]];
  function point(row,u,inner=false){
    const [x,w,lower,top,z0]=row,a=(u-.5)*Math.PI,c=Math.cos(a),z=Math.sin(a),lip=.22*Math.max(0,z)-.15*Math.max(0,-z);
    const thickness=inner?.13:0;
    return [s*(x-(inner?.035:0)),lower+(top-lower)*c**.86+lip*(1-c)-thickness-.33*Math.max(0,(x-.72)/1.22)**1.4,z0+(w-thickness*.65)*z];
  }
  surface(T,part,m.plate,sections,24,(row,u)=>point(row,u),false,s<0);
  surface(T,part,m.shadow,sections,20,(row,u)=>point(row,u,true),false,s>0);
  for(const u of [0,1])surface(T,part,m.armor,sections,1,(row,v)=>point(row,u,v>0));
  const back=sections.at(-1);surface(T,part,m.plate,[[0],[1]],6,([v],u)=>point(back,u,v>0));
  // A short engraved joining line follows the load-bearing front edge of the bell.
  const line=sections.slice(3,8).map(row=>point(row,.86));part.curve(m.seam,line,.017);
}
function arms(T,r,m,s){
  const {arm:a,fore,hand:h}=r;
  a.ell(m.armor,[s*.11,-.16,-.025],[1.16,1.11,1.14]);shoulder(T,a,m,s);
  a.hull(m.armor,[s*.17,-1.29,0],[[-1.06,.55,.61],[-.93,.65,.69],[-.45,.78,.79],[-.03,.83,.83],[.31,.82,.79],[.57,.63,.64]],2.81,[0,.03,-s*.06]);
  fore.disk(inside,[0,.0,0],.48,1.19,side);for(const dx of [-.46,0,.46])fore.disk(mechanism,[dx,0,0],.51,.10,side);
  // The forward shell narrows to an inset wrist; a separate swept fin breaks up the outboard face.
  fore.hull(m.armor,[0,-.03,.03],[[-2.05,.51,.60,.06],[-1.94,.60,.68,.08],[-1.51,.70,.78,.07],[-.96,.84,.87],[-.47,.88,.85],[-.10,.78,.75],[.11,.59,.63]],2.89,[.04,0,s*.04]);
  const guard=[[-1.78,.17,.63,.39,.52*s],[-1.58,.32,.76,.46,.54*s],[-1.14,.43,.83,.46,.58*s],[-.58,.45,.80,.38,.61*s],[-.10,.35,.66,.31,.62*s],[.28,.19,.52,.29,.61*s],[.51,.04,.44,.38,.57*s]];
  panel(T,fore,m.plate,guard);socketFace(T,fore,m.armor,[s*.85,-1.28,-.22],.164,[s,.02,-.18]);
  h.disk(mechanism,[0,.065,0],.352,.34);h.hull(m.hand,[0,-.23,.02],[[-.43,.39,.39],[-.29,.49,.45],[.12,.47,.39],[.27,.34,.29]],2.88);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.20;h.hull(m.hand,[x,-.33,.39],[[-.37,.084,.14,-.09],[-.24,.110,.179,-.012],[.09,.105,.144],[.15,.080,.089]],2.75,[-.16,0,0]);
    h.hull(m.armor,[x,-.39,.32],[[-.11,.08,.09],[-.05,.092,.13],[.11,.09,.12]],2.72);
  }
  h.ell(m.hand,[-s*.40,-.34,.34],[.17,.31,.17],[.43,.04,s*.22]);
}
function shield(T,sh,m){
  // The tall oval shield is hollow at the reverse, with a single raised ridge on its deep navy face. The rim and both faces share the same silhouette.
  const rows=[[-4.18,.045,.04],[-3.91,.36,.17],[-3.33,.78,.28],[-2.53,1.13,.42],[-1.42,1.43,.56],[-.10,1.58,.64],[.89,1.55,.62],[1.88,1.31,.51],[2.78,.99,.35],[3.49,.57,.20],[3.92,.23,.095],[4.09,.025,.04]];
  const face=(r,u,scale,offset)=>{const [y,w,d]=r,q=u*2-1;return [q*w*scale,y*scale,d*(1-Math.abs(q)**1.35)+offset+.045*y];};
  surface(T,sh,0xc9a65c,rows,24,(r,u)=>face(r,u,1,.035));surface(T,sh,0x283546,rows,24,(r,u)=>face(r,u,.938,.107));
  surface(T,sh,0x8f613e,rows,20,(r,u)=>face(r,u,.97,-.20),false,true);
  for(const side of [0,1])surface(T,sh,0xb99b59,rows,1,(r,u)=>face(r,side,1,u>0?.037:-.16));
  panel(T,sh,0x344256,[[-3.05,.036,.148,.125],[-1.73,.078,.524,.486],[.02,.10,.755,.695],[1.56,.077,.678,.630],[2.94,.029,.475,.444]],9);
  for(const s of [-1,1]){
    // Two pressed internal longerons follow the shell edge, with clips for a forearm or backpack mount.
    sh.curve(0xc48b4e,[[s*.20,-3.67,-.21],[s*.91,-2.48,-.10],[s*1.26,-.45,-.008],[s*1.17,1.53,.12],[s*.66,2.87,.16],[s*.18,3.68,.04]],.055);
    for(const [y,w] of [[-2.1,.93],[-1.6,1.06],[1.42,1.04],[1.94,.92]])sh.bar(0x705941,[s*.42,y+.10,-.02],[s*w,y,-.09],.040);
  }
  sh.box(mechanism,[0,-.12,-.35],[.75,1.66,.29]);sh.bar(steel,[-.25,-.64,-.70],[-.25,.53,-.70],.093);
  for(const side of [-1,1])for(const y of [-1.12,.92])sh.box(0x715942,[side*.58,y,-.24],[.43,.11,.17],[0,side*.16,side*.18]);
}
function weapons(T,r){
  const {gun:g,clip,naginata:n}=r,body=0x525665,edge=0x77818d;
  g.hull(body,[0,.24,.39],[[-.42,.28,1.53],[-.25,.39,1.56],[.19,.39,1.43],[.35,.28,1.28]],4.4);
  g.box(body,[0,.23,-1.81],[.25,.26,1.46]);g.box(body,[0,-.11,-2.20],[.26,.17,.80],[-.38,0,0]);g.box(0x404655,[0,.04,-2.57],[.30,.73,.22],[-.11,0,0]);
  g.bar(graphite,[0,-.08,.05],[0,-.81,-.17],.155);g.curve(body,[[0,-.72,-.10],[0,-.80,.64],[0,-.49,1.13],[0,-.04,1.22]],.085);
  g.box(body,[0,.23,1.79],[.56,.55,.78]);g.bar(edge,[0,.25,1.73],[0,.25,3.31],.239);
  for(const z of [1.93,2.16,2.39,2.62])g.disk(body,[0,.25,z],.27,.11,front);
  g.box(body,[0,.25,3.09],[.52,.57,.32]);g.bar(body,[0,.26,3.20],[0,.26,5.72],.188);
  g.bar(edge,[0,.26,5.42],[0,.26,6.30],.222);g.bar(body,[0,.26,6.20],[0,.26,6.52],.247);g.disk(inside,[0,.26,6.54],.170,.053,front);
  g.box(mechanism,[0,.71,.56],[.37,.37,.63]);g.bar(body,[0,.97,-.07],[0,.97,1.50],.362);
  g.hull(body,[0,.97,1.32],[[-.12,.35,.35],[.07,.42,.42],[.23,.46,.46],[.32,.43,.43]],2,front);
  g.disk(0x8c687b,[0,.97,1.665],.348,.060,front);g.ell(0xd890b2,[0,.97,1.69],[.285,.285,.047]);
  clip.bar(0xba965c,[-1.48,-.75,-1.99],[1.39,.56,-1.97],.160);
  for(const x of [-.91,0,.93])clip.disk(mechanism,[x,-.08+x*.47,-1.98],.214,.178,[0,0,-1.08]);
  n.bar(steel,[0,-1.49,0],[0,1.49,0],.128);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)n.disk(mechanism,[0,s*(.28+i*.222),0],.162,.105);
    n.disk(steel,[0,s*1.48,0],.217,.28);
    n.blade(0xffcf4f,[[0,1.60*s,0,.126,.118],[.095*s,2.02*s,.02,.211,.14],[.34*s,3.10*s,.04,.33,.15],[.82*s,4.30*s,.065,.292,.133],[1.40*s,5.20*s,.089,.166,.075],[1.89*s,5.75*s,.105,.012,.012]],true);
    n.blade(0xfff1a9,[[0,1.63*s,.104,.046,.026],[.11*s,2.06*s,.143,.074,.026],[.37*s,3.14*s,.174,.087,.022],[.83*s,4.27*s,.171,.057,.020],[1.42*s,5.22*s,.135,.026,.011],[1.87*s,5.73*s,.11,.005,.005]],true);
  }
}
export function buildGelgoog(T,lib,kind,p){
  const commander=kind==='char-gelgoog',group=new T.Group(),j={},sets=new Map();group.name=p.name;
  const m={...p,shadow:commander?0x713e4b:0x414553,boot:commander?0xbd6472:0x414e63,hand:commander?0xc46b75:0x515864,
    seam:commander?0xca7984:0x555b69,badge:commander?0xb6999c:0x8e998a};
  function joint(name,parent,at){const n=new T.Group();n.name=name;n.position.fromArray(at);(j[parent]||group).add(n);j[name]=n;return n;}
  function cast(name,parent,at){const n=joint(name,parent,at),c=lib.components();sets.set(n,c);return c;}
  const hip=cast('Hip','',[0,8.95,0]),chest=cast('Chest','Hip',[0,1.45,.01]);
  const head=cast('Head','Chest',[0,2.78,.015]),eye=cast('MonoEyeScanner','Head',[0,.933,0]);
  torso(T,{hip,chest},m);helmet(T,{head,eye},m,commander);j.Head.scale.set(1.10,1.025,1.07);let sh;
  for(const [prefix,s] of [['R',-1],['L',1]]){
    const thigh=cast(prefix+'Thigh','Hip',[s*1.23,-.23,-.01]),shin=cast(prefix+'Shin',prefix+'Thigh',[s*.205,-3.42,.14]),foot=cast(prefix+'Foot',prefix+'Shin',[s*.25,-4.01,-.08]);
    const arm=cast(prefix+'Arm','Chest',[s*2.44,2.22,0]),fore=cast(prefix+'Forearm',prefix+'Arm',[s*.18,-2.39,.08]),hand=cast(prefix+'Hand',prefix+'Forearm',[s*.035,-2.16,.10]);
    legs(T,{thigh,shin,foot},m,s);arms(T,{arm,fore,hand},m,s);
    j[prefix+'Arm'].rotation.z=s*.119;j[prefix+'Foot'].rotation.y=s*.086;
    if(s>0){sh=cast('MountedShield','LForearm',[.93,-.72,.34]);j.MountedShield.rotation.set(.035,.86,-.15,'YXZ');}
  }
  const gun=cast('Gun','RHand',[0,-.29,.14]),clip=cast('NaginataClip','Hip',[0,0,.0]),naginata=cast('Naginata','RHand',[0,-.29,.19]);
  shield(T,sh,m);weapons(T,{gun,clip,naginata});j.Naginata.rotation.x=Math.PI*.49;j.Naginata.visible=false;
  joint('Muzzle','Gun',[0,.26,6.586]);joint('MeleeSocket','Naginata',[1.89,5.75,.105]);
  for(const [n,c] of sets)for(const [pieces,material,suffix] of [[c.base,lib.coat,'Armor'],[c.light,lib.glass,'Optics']]){
    if(!pieces.length)continue;const mesh=new T.Mesh(lib.merged(pieces),material);mesh.name=n.name+suffix;mesh.castShadow=mesh.receiveShadow=suffix==='Armor';n.add(mesh);
  }
  group.updateMatrixWorld(true);const vertex=new T.Vector3();let min=Infinity,max=-Infinity;
  group.traverseVisible(node=>{if(!node.isMesh)return;const positions=node.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){vertex.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);min=Math.min(min,vertex.y);max=Math.max(max,vertex.y);}
  });
  const scale=19.2/(max-min);group.scale.setScalar(scale);group.position.y=-min*scale;group.userData.nozzlePositions=[[-.78,-.11,-1.56],[.78,-.11,-1.56]];
  return group;
}
