// YMS-15. The TV mechanical drawing supplies the silhouette; HGUC 197 shows the rear armor and shield magazines.
// https://gundam-official.com/mecha/tl1l13jnoi8duqaah9gnh8cv
// https://manual.bandai-hobby.net/menus/detail/465
const lavender=0xa8a9d4,light=0xbcbde1,shadow=0x8585b1,navy=0x44476f,navyEdge=0x343756;
const frame=0x353944,steel=0x686e7c,recess=0x222433,black=0x131620;
const ochre=0xd2b15f,red=0x913641,brightRed=0xaa4950,tau=2*Math.PI,side=[0,0,Math.PI/2];
const unitY=[0,1,0];
const mix=(a,b,t)=>a+(b-a)*t;

function cowl(T,head,eye,{surface}){
  const lower=[[-.42,.36,.49,-.095],[-.32,.48,.64,-.06],[-.02,.69,.82,-.04],
    [.48,.87,1.00,0],[.85,1.02,1.11,.035],[1.12,1.11,1.16,.035],[1.185,1.12,1.18,.04]];
  const crown=[[1.355,1.14,1.20,.04],[1.47,1.13,1.20,.035],[1.58,1.03,1.13,.03],
    [1.90,.75,.87,.01],[2.16,.47,.55,0],[2.34,.20,.24,0],[2.37,.10,.12,0]];
  function face([y,w,d,z=0],angle){
    const x=Math.sin(angle),c=Math.cos(angle),front=Math.max(0,c);
    const ridge=1-.20*Math.abs(x)*front;
    const brow=Math.min(1,Math.max(0,1-Math.abs(y-1.25)/1.25));
    return [w*x,y-(1-front)*.36*brow-.10*Math.abs(x)*brow,z+d*c*ridge];
  }
  // The four shells stop short of a separate black inner pressing. Its horizontal slit
  // descends around the temples, while the vertical slit tapers almost to the chin.
  const inner=[...lower.slice(0,-1),...crown].map(([y,w,d,z])=>[y,w*.96,d*.95,z]);
  surface(T,head,black,inner,48,(row,t)=>face(row,(t-.5)*tau));
  for(const sign of [-1,1]){
    for(const [rows,top] of [[lower,false],[crown,true]]){
      const skin=(row,t,inset=0)=>{
        const y=row[0],edge=top?.014+.075*Math.max(0,(2.34-y)/.95):.011+.070*Math.max(0,(y+.42)/1.56);
        const a=sign*(mix(edge,Math.PI-.009,t));
        return face([y,row[1]-inset,row[2]-inset,row[3]],a);
      };
      surface(T,head,lavender,rows,26,(row,t)=>skin(row,t),sign<0);
      const rim=top?rows[0]:rows.at(-1);
      surface(T,head,shadow,[0,.055],26,(n,t)=>skin(rim,t,n),sign>0);
      surface(T,head,shadow,rows,1,(row,t)=>skin(row,0,t*.055),sign>0);
    }
    // Shallow engraved suture on the side of the crown, following the metal.
    head.curve(shadow,crown.slice(0,4).map(row=>face(row,sign*1.94)),.018);
  }
  head.hull(shadow,[0,2.32,0],[[-.045,.25,.26],[.026,.28,.29],[.084,.215,.223],[.115,.15,.16]],2);
  head.hull(lavender,[0,2.42,0],[[0,.156,.157],[.10,.155,.16],[.20,.12,.13],[.71,.050,.06],[1.05,.009,.012]],2);
  const forward=[Math.PI/2,0,0];
  eye.disk(recess,[0,.016,1.148],.159,.074,forward);
  eye.disk(0x8c6481,[0,.016,1.19],.130,.038,forward);
  eye.ell(0xe67cab,[0,.016,1.222],[.114,.103,.049],undefined,true);
  eye.ell(0xffc8d8,[-.032,.050,1.258],[.029,.026,.011],undefined,true);
}

function fauld(T,hip,{surface}){
  hip.hull(frame,[0,-.54,0],[[-1.53,.52,.61],[-1.13,.87,.82],[-.40,1.18,.85],[.49,1.20,.87]],2.8);
  // Two front leaves with a pronounced inverted-V opening, a side leaf on either hip,
  // and one continuous pointed rear apron below the backpack.
  const rows=[[0,1.54,1.09],[.08,1.65,1.18],[.47,2.05,1.44],[.88,2.31,1.60],[.98,2.42,1.64],[1,2.38,1.60]];
  function leaf(a0,a1,depth,color){
    const skin=([u,w,d],q,inset=0)=>{
      const a=mix(a0,a1,q),c=Math.cos(a),x=Math.sin(a),front=Math.max(0,c);
      const cut=front**13*1.34+.19*Math.abs(x)**6-.54*Math.max(0,-c)**8;
      return [(w-inset)*x,.29-u*depth+u*u*cut,(d-inset)*c-.11*u];
    };
    surface(T,hip,color,rows,15,(r,t)=>skin(r,t),true);
    surface(T,hip,navyEdge,[0,.19],15,(inset,t)=>skin(rows.at(-1),t,inset));
    for(const end of [0,1])surface(T,hip,navyEdge,rows,1,(r,t)=>skin(r,end,t*.10),end===1);
  }
  leaf(-.89,-.012,2.36,navy);leaf(.012,.89,2.36,navy);
  leaf(.913,1.96,2.35,navy);leaf(-1.96,-.913,2.35,navy);leaf(1.98,tau-1.98,2.68,navyEdge);
  hip.hull(shadow,[0,.30,0],[[-.19,1.48,1.06],[-.14,1.59,1.09],[.15,1.60,1.08],[.23,1.49,1.01]],2.60);
}

export function gyanTorso(T,{hip,chest,head,eye},tools){
  const {surface,port,panel}=tools;
  fauld(T,hip,tools);cowl(T,head,eye,tools);
  chest.hull(frame,[0,1.29,-1.10],[[-1.00,.96,.46],[-.68,1.23,.60],
    [.81,1.34,.62],[1.18,1.13,.51],[1.26,.85,.42]],3.07);
  for(const sign of [-1,1]){
    const x=sign*.69;
    chest.hull(shadow,[x,1.38,-1.44],[[-.78,.46,.44],[-.54,.56,.55],[.63,.53,.52],[1.05,.43,.41]],3.13);
    chest.hull(lavender,[x,2.13,-1.45],[[-.22,.51,.51],[-.12,.58,.55],[.39,.51,.49],[.59,.39,.37]],3.12);
    for(const y of [1.12,1.37,1.62])chest.box(frame,[x,y,-2.00],[.65,.10,.052]);
    chest.hull(steel,[x,.42,-1.48],[[-.42,.44,.44],[-.35,.49,.49],[.23,.33,.33],[.37,.23,.23]],2);
    chest.disk(recess,[x,-.005,-1.48],.391,.047);chest.disk(0x7c7160,[x,-.035,-1.48],.15,.034);
  }
  chest.hull(lavender,[0,0,0],[[-.91,1.33,.94],[-.71,1.55,1.12],[-.48,1.56,1.12],
    [-.39,1.51,1.07],[.15,1.50,1.07],[.55,1.79,1.22],[.83,1.92,1.29],[1.0,1.73,1.11]],2.70);
  chest.hull(navyEdge,[0,0,-.08],[[.74,1.67,1.12],[.98,1.83,1.26],[1.78,2.12,1.31],
    [2.52,2.21,1.20],[2.80,1.93,1.10],[2.94,1.20,.82]],3.15);
  chest.hull(lavender,[0,0,1.18],[[.52,.65,.20],[.78,.64,.26],[1.15,.47,.27],
    [1.74,.30,.19],[2.42,.17,.11],[2.62,.12,.06]],3.6);
  for(const sign of [-1,1]){
    // Each cuirass half wraps over the shoulder, with a trapezoidal, three-louver chin.
    const profile=[[.75,.35,1.66,1.41,1.01],[.88,.33,1.76,1.48,1.03],[1.36,.28,1.98,1.62,1.00],
      [1.50,.28,2.04,1.69,.97],[2.02,.23,2.18,1.58,.82],[2.56,.17,2.17,1.30,.61],
      [2.86,.14,1.93,1.04,.53],[2.95,.18,1.68,.78,.51]];
    const patch=([y,inX,outX,prox,dist],t)=>[sign*mix(inX,outX,t),y+.19*t,prox+(dist-prox)*t*t];
    surface(T,chest,navy,profile,16,patch,sign<0);
    surface(T,chest,navyEdge,profile,1,(row,t)=>{const q=patch(row,0);q[2]-=.16*t;return q;},sign<0);
    surface(T,chest,recess,[[.79,.39,1.61,1.45,1.065],[1.38,.30,1.95,1.656,1.067]],16,patch,sign<0);
    for(let i=0;i<3;i++){
      const y=.875+.165*i,inner=.39-i*.027,outer=1.65+i*.082,z=1.50+i*.055;
      surface(T,chest,navy,[[y,inner,outer,z,1.094],[y+.075,inner-.018,outer+.023,z+.026,1.11]],16,patch,sign<0);
    }
    const flank=[[1.28,.53,.77],[1.76,.66,.32],[1.82,.11,.28],[1.52,-.47,.72]];
    panel(T,chest,flank.map(([x,y,z])=>[sign*x,y,z]),lavender,shadow,.060,.05);
  }
  // The shallow V-shaped collar joins the two breastplate halves above the head access hatch.
  surface(T,chest,navy,[[2.04,1.46,1.47],[2.34,1.80,1.44],[2.59,1.91,1.30],[2.75,1.75,1.10]],16,
    ([y,w,z],u)=>{const x=2*u-1;return [w*x,y+.16*Math.abs(x),z-.43*x*x];});
  panel(T,chest,[[-.27,.87,1.54],[.27,.87,1.54],[.18,1.43,1.54],[-.17,1.43,1.54]],navyEdge,navyEdge,.038);
  panel(T,chest,[[-.212,.905,1.585],[.212,.905,1.585],[.143,1.36,1.585],[-.133,1.36,1.585]],shadow,lavender,.028);
  chest.hull(frame,[0,2.91,0],[[-.12,1.00,.75],[.02,1.06,.76],[.19,.84,.65]],2.4);
  port(T,chest,[0,-.36,1.066],[0,0,1],.55,shadow,light);
  chest.hull(lavender,[0,-.37,1.21],[[-.50,.09,.06],[-.44,.30,.13],[-.23,.49,.16],[.16,.51,.16],
    [.35,.37,.12],[.49,.14,.07]],2.38);
}

function sabaton(T,foot,shin,sign,{surface,port}){
  const greave=[[-4.03,1.44,1.63,-.32],[-3.97,1.49,1.70,-.32],[-3.80,1.47,1.63,-.29],
    [-3.45,1.25,1.37,-.23],[-3.00,1.00,1.09,-.17],[-2.57,.79,.88,-.09],[-2.07,.69,.77,-.02],
    [-1.53,.70,.78,.015],[-1.02,.80,.83,.02],[-.62,.90,.84,.01],[-.22,.86,.76,0],[.09,.69,.59,0]];
  const shape=([y,w,d,z],t,offset=0)=>{
    const a=(t-.5)*tau,c=Math.cos(a),x=Math.sin(a),f=Math.max(0,(-y-2.40)/1.63);
    return [(w-offset)*x+sign*.13*f,y+f*f*(.83*Math.max(c,0)**1.7-.32*Math.max(-c,0)),z+(d-offset)*c];
  };
  surface(T,shin,lavender,greave,48,(r,t)=>shape(r,t));
  surface(T,shin,shadow,[.12,0],48,(v,t)=>shape(greave[0],t,v));
  for(const a of [-.90,.90]){
    const t=a/tau+.5;
    shin.curve(shadow,greave.slice(2,7).map(r=>shape(r,t,-.004)),.018);
  }
  shin.hull(lavender,[0,0,.56],[[-1.67,.08,.12],[-1.50,.29,.25],[-.95,.62,.40],[-.40,.77,.50],
    [.06,.76,.54],[.49,.61,.47],[.75,.41,.30],[.82,.14,.13]],2.55);
  shin.hull(navy,[0,.035,1.00],[[-.43,.15,.10],[-.36,.38,.17],[-.15,.48,.23],
    [.13,.44,.30],[.37,.32,.23],[.56,.12,.08]],2.30);
  shin.disk(frame,[0,.06,0],.52,1.35,side);
  for(const x of [-1,1])port(T,shin,[x*.68,.03,.01],[x,0,0],.41,shadow,lavender);
  // The sabot is a closed, load-bearing shell. Dark risers separate its three
  // overlapping instep plates, while their common sole stays flat on the ground.
  const sections=[[-1.19,.66,-.19],[-.99,.80,.05],[-.53,.87,.21],[.01,.89,.30],
    [.49,.92,.17],[.57,.94,.13],[.60,.94,.045],[.66,.95,.050],[1.07,1.00,-.06],
    [1.14,1.015,-.09],[1.17,1.015,-.18],[1.24,1.019,-.17],[1.61,1.022,-.28],
    [1.67,1.023,-.29],[1.71,1.023,-.378],[1.77,1.023,-.37],[2.07,.98,-.457],
    [2.20,.91,-.54],[2.26,.83,-.65]];
  const contour=[[-.82,0],[-1,.13],[-1,.75],[-.85,.91],[-.53,.975],[0,1],
    [.53,.975],[.85,.91],[1,.75],[1,.13],[.82,0],[0,0]];
  const n=contour.length,points=[];
  for(const [z,w,h] of sections)for(const [x,a] of contour){
    points.push(x*w,mix(-.88,h,a),z-.11*Math.abs(x)**3*Math.max(0,z/2.26));
  }
  const ids=Array.from({length:3},()=>[]);
  for(let i=0;i<sections.length-1;i++)for(let k=0;k<n;k++){
    const next=(k+1)%n,a=i*n+k,b=i*n+next;
    const riser=i===5||i===9||i===13,finish=k<2||k>=8?0:riser?1:2;
    ids[finish].push(a,a+n,b,b,a+n,b+n);
  }
  for(let k=1;k<n-1;k++){
    const end=(sections.length-1)*n;
    ids[0].push(0,k,k+1,end,end+k+1,end+k);
  }
  for(const [idx,color] of [[ids[0],navyEdge],[ids[1],0x22253d],[ids[2],navy]])radialMesh(T,foot,color,points,idx);

}
function knightHand(p,sign){
  p.disk(frame,[0,.11,0],.37,.28);
  p.hull(steel,[0,-.22,-.02],[[-.39,.38,.34],[-.28,.50,.40],[.16,.47,.35],[.26,.34,.26]],3.65);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.215,drop=Math.abs(i-1.6)*.034;
    p.box(0x858794,[x,-.27+drop,.35],[.183,.24,.20],[-.25,0,0]);
    p.box(steel,[x,-.47+drop,.34],[.18,.23,.189],[.31,0,0]);
    p.box(frame,[x,-.59+drop,.19],[.166,.16,.19],[.53,0,0]);
  }
  p.ell(steel,[-sign*.39,-.29,.24],[.16,.30,.18],[.43,0,sign*.37]);
}

export function gyanLimbs(T,{thigh,shin,foot,arm,fore,hand},p,sign,tools){
  const {surface,port,panel}=tools;
  thigh.ell(frame,[-sign*.16,-.22,0],[.48,.48,.47]);
  thigh.hull(lavender,[0,-.08,0],[[-2.96,.52,.55,.13],[-2.78,.63,.70,.13],[-2.27,.69,.81,.05],
    [-1.52,.74,.79,-.015,-sign*.055],[-.96,.67,.68,-.05,-sign*.12],[-.50,.57,.60,-.035,-sign*.16],[-.31,.47,.51,0,-sign*.16]],2.61,[.025,0,sign*.044]);
  thigh.curve(shadow,[[sign*.53,-2.71,.58],[sign*.67,-2.27,.48],[sign*.79,-1.68,.39]],.018);
  sabaton(T,foot,shin,sign,tools);

  arm.ell(frame,[sign*.08,.035,0],[.80,.77,.81]);
  const cap=[[-.78,.98,1.02],[-.74,1.06,1.10],[-.45,1.28,1.26],[-.04,1.39,1.35],
    [.36,1.35,1.31],[.72,1.18,1.15],[1.00,.91,.89],[1.21,.56,.56],[1.31,.19,.19],[1.32,.02,.02]];
  const dome=([y,w,d],t,inset=0)=>{
    const a=t*tau,x=Math.sin(a),low=Math.max(0,(.32-y)/1.1);
    return [sign*.39+(w-inset)*x,y+low*(.13-sign*.23*x), (d-inset)*Math.cos(a)];
  };
  surface(T,arm,lavender,cap,40,(r,t)=>dome(r,t));
  surface(T,arm,shadow,[.115,0],40,(n,t)=>dome(cap[0],t,n));
  const seam=sign>0?.70:.30;
  arm.curve(shadow,cap.slice(1,9).map(r=>dome(r,seam,-.004)),.022);
  arm.hull(lavender,[sign*.08,-1.24,0],[[-.72,.45,.53],[-.60,.58,.64],[-.46,.65,.69],
    [.18,.71,.73],[.46,.65,.63],[.57,.58,.52]],2.96,[0,0,-sign*.085]);
  arm.hull(shadow,[sign*.065,-1.88,-.015],[[-.11,.42,.48],[-.06,.52,.54],[.04,.54,.55]],2.85);
  // Two strap links pivot around an exposed transverse axle. Their fronts remain
  // visible between the bevels of the upper arm and vambrace even at full extension.
  fore.disk(frame,[0,.05,-.05],.49,1.22,side);
  for(const d of [-1,1]){
    fore.hull(steel,[d*.24,.08,.18],[[-.38,.10,.17],[-.25,.15,.25],[.24,.13,.22],[.37,.09,.16]],3.0);
    fore.disk(0x747886,[d*.393,.11,.32],.14,.072,side);
  }
  for(const [y,z] of [[-.14,.47],[.046,.50],[.238,.48]])fore.bar(0x757882,[-.21,y,z],[.21,y,z],.088);
  port(T,fore,[sign*.66,.035,0],[sign,0,0],.40,shadow,light);
  fore.hull(lavender,[0,-.10,0],[[-1.86,.43,.53,.03],[-1.72,.52,.60,.05],[-1.33,.59,.64,.04],
    [-.73,.78,.79,-.03],[-.30,.86,.80,-.08],[-.09,.75,.61,-.11],[.045,.57,.51,-.12]],2.83,[-.05,0,sign*.08]);
  const guard=[[-.01,-.11,.42],[.49,-.17,.62],[.69,-.39,.65],[.42,-1.00,.64],[.04,-1.41,.65],[-.36,-.72,.72],[-.36,-.03,.66]];
  panel(T,fore,guard.map(([x,y,z])=>[x*sign,y,z]),light,shadow,.052,.05);
  fore.disk(shadow,[0,-1.83,.06],.48,.14);knightHand(hand,sign);
}

function radialMesh(T,part,color,positions,indices,normals){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);
  if(normals)geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else geo.computeVertexNormals();
  geo.userData.armorFinish=true;
  part.base.push({geo,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
}
function faceOfShield(T,shield,surface){
  const z=r=>1.82-.073*r*r;
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  const radialSegments=24,inner=1.69,outer=2.81,bore=.308,carrier=2.22;
  const rings=[0,.43,1.00,1.40,inner];
  surface(T,shield,ochre,rings,96,(r,t)=>[...polar(r,t*tau),z(r)]);
  // Twelve individual holes are triangulated into the domed face. Each opening
  // has a recessed metal bore and a parked needle, seen at different angles in play.
  let firstMuzzle;
  for(let k=0;k<12;k++){
    const a=tau*(k+.5)/12,step=tau/12,[x,y]=polar(carrier,a);
    const outline=[],hole=[];
    for(let i=0;i<=8;i++)outline.push(polar(outer,a+step*(i/8-.5)));
    for(let i=8;i>=0;i--)outline.push(polar(inner,a+step*(i/8-.5)));
    for(let i=0;i<radialSegments;i++){
      const ang=tau*i/radialSegments;hole.push([x+bore*Math.cos(ang),y+bore*Math.sin(ang)]);
    }
    const vec2=contour=>contour.map(([x,y])=>new T.Vector2(x,y));
    const tris=T.ShapeUtils.triangulateShape(vec2(outline),[vec2(hole)]).flat();
    const positions=[],normals=[];for(const [x,y] of [...outline,...hole]){
      positions.push(x,y,z(Math.hypot(x,y)));
      const n=new T.Vector3(.146*x,.146*y,1).normalize();normals.push(n.x,n.y,n.z);
    }
    radialMesh(T,shield,ochre,positions,tris,normals);
    const surfacePoint=(r,depth,t)=>{
      const angle=t*tau,xx=x+r*Math.cos(angle),yy=y+r*Math.sin(angle);
      return [xx-.11*depth*Math.cos(a),yy-.11*depth*Math.sin(a),z(Math.hypot(xx,yy))-depth];
    };
    const well=([r,depth],t)=>surfacePoint(r,depth,t);
    surface(T,shield,0x89754b,[[bore,0],[bore-.018,.048],[bore-.025,.088]],radialSegments,well,true);
    surface(T,shield,recess,[[bore-.025,.086],[bore-.048,.30],[.184,.34]],radialSegments,well,true);
    surface(T,shield,0x4e4e48,[[.184,.34],[.12,.31],[.028,.255],[0,.246]],radialSegments,well,true);
    if(k===0)firstMuzzle=[x,y,z(carrier)+.050];
  }
  return firstMuzzle;
}
function missileShield(T,shield,surface){
  const start=shield.base.length,front=[Math.PI/2,0,0];
  const rim=(color,rows)=>surface(T,shield,color,rows,96,([z,r],u)=>[r*Math.cos(tau*u),r*Math.sin(tau*u),z]);
  rim(navyEdge,[[.00,2.56],[.09,2.75],[.15,2.83]]);
  rim(red,[[.12,2.75],[.18,2.95],[.275,2.94],[.32,2.74]]);
  rim(red,[[.53,2.74],[.58,2.97],[.67,2.97],[.72,2.76]]);
  rim(brightRed,[[.94,2.76],[1.00,2.95],[1.11,2.92],[1.16,2.82]]);
  rim(0xb29659,[[1.12,2.84],[1.16,2.86],[1.23,2.80]]);
  // The ribs are separated, exposing two rows of mine cassettes inside the red drum.
  rim(0x552a34,[[.18,2.53],[.26,2.60],[.58,2.60],[.68,2.60],[.98,2.60]]);
  for(let i=0;i<28;i++){
    const a=tau*i/28,span=.041;
    const point=([z,r],t)=>[r*Math.cos(a+span*(2*t-1)),r*Math.sin(a+span*(2*t-1)),z];
    const rows=[[.17,2.85],[.22,2.94],[.56,2.98],[.72,2.97],[1.01,2.93],[1.07,2.86]];
    surface(T,shield,brightRed,rows,3,point);
    for(const end of [0,1])surface(T,shield,red,rows,1,(r,t)=>point([r[0],r[1]-.25*t],end),end===0);
    if(i%2===0){
      const along=a+tau/56,x=Math.cos(along),y=Math.sin(along);
      for(const h of [.39,.84])shield.bar(0x706269,[2.57*x,2.57*y,h],[2.77*x,2.77*y,h],.081);
    }
  }
  const first=faceOfShield(T,shield,surface);
  shield.disk(0x82747a,[0,0,.08],2.67,.15,front);
  shield.disk(0x49454e,[0,0,-.022],1.54,.11,front);
  for(let i=0;i<8;i++){
    const a=tau*i/8,x=Math.cos(a),y=Math.sin(a);
    shield.bar(0x645c64,[.99*x,.99*y,-.049],[2.51*x,2.51*y,-.049],.070);
    shield.disk(frame,[2.34*x,2.34*y,-.11],.19,.059,front);
  }
  shield.bar(frame,[-.56, .77,-.18],[-.56,-.67,-.18],.145);
  shield.bar(steel,[-.56,.82,-.41],[-.56,-.69,-.41],.125);
  // Cant the whole shield towards the outside of the left forearm, including its firing socket.
  const orient=new T.Quaternion().setFromEuler(new T.Euler(-.035,.39,-.115,'YXZ'));
  const center=new T.Vector3(1.10,-.41,.49),point=new T.Vector3();
  for(const part of shield.base.slice(start)){
    part.at=point.fromArray(part.at).applyQuaternion(orient).add(center).toArray();
    const q=part.q||new T.Quaternion().setFromEuler(new T.Euler(...part.rot));
    part.q=q.premultiply(orient);
  }
  return point.fromArray(first).applyQuaternion(orient).add(center).toArray();
}
export function gyanLoadout(T,{gun,shield},{surface}){
  const origin=new T.Vector3(.01,-.17,-.08),dir=new T.Vector3(-.37,.76,.58).normalize();
  const quat=new T.Quaternion().setFromUnitVectors(new T.Vector3(...unitY),dir);
  const pt=t=>origin.clone().addScaledVector(dir,t).toArray();
  const along=(color,rows,glow=false)=>{
    gun.hull(color,origin.toArray(),rows,2);const part=gun.base.at(-1);part.q=quat;
    if(glow){gun.base.pop();gun.light.push(part);}
  };
  gun.bar(0x726147,pt(-.83),pt(.79),.135);
  for(let i=0;i<7;i++)gun.bar(i%2?0x9b855c:0x8d7855,pt(-.65+i*.181),pt(-.54+i*.181),.153);
  along(0xb49459,[[-.88,.09,.09],[-.81,.18,.18],[-.70,.18,.18],[-.67,.12,.12]]);
  // Bell and lip of the fencing guard are separate stepped surfaces.
  along(0xc9a75f,[[.54,.18,.18],[.61,.26,.26],[.78,.48,.48],[.95,.66,.66],[1.03,.70,.70],
    [1.10,.68,.68],[1.09,.57,.57],[.94,.35,.35],[.86,.22,.22]]);
  along(0x877448,[[.96,.17,.17],[1.10,.22,.22],[1.21,.22,.22]]);
  along(0xd7b66b,[[1.18,.19,.19],[1.23,.24,.24],[1.40,.20,.20],[1.43,.17,.17]]);
  along(0xffd74d,[[1.34,.117,.117],[1.48,.175,.175],[1.76,.188,.188],[3.21,.17,.17],
    [6.20,.128,.128],[7.62,.087,.087],[8.65,.008,.008]],true);
  gun.blade(0xffef9c,[[0,1.43,.158,.047,.010],[0,1.75,.182,.060,.014],[0,3.21,.164,.057,.014],
    [0,6.20,.124,.038,.012],[0,7.62,.084,.025,.009],[0,8.64,.008,.004,.003]],true);
  gun.light.at(-1).at=origin.toArray();gun.light.at(-1).q=quat;
  return {muzzle:missileShield(T,shield,surface),contact:pt(8.65)};
}
