// Original mesh construction from the RX-78 television series mechanical drawings, in the model's +Z facing frame.
// https://gundam-official.com/series/mobile-suit-gundam
const jointMetal=0x444b57,dark=0x232a36,black=0x151a25,alloy=0x808896;
const lilac=0xb5acd7,violet=0x514f88,indigo=0x343c6e,gold=0xd5a453;
const front=[Math.PI/2,0,0],side=[0,0,Math.PI/2],tau=Math.PI*2;

// Make the front and back of an armor pressing from separate three-dimensional outlines.
// Duplicated face vertices at the folded edge give the bevels their own lighting normals.
function shell(T,p,outline,back,tint,backTint=tint){
  const middle=points=>points.reduce((acc,v)=>acc.add(new T.Vector3(...v)),new T.Vector3()).divideScalar(points.length);
  const outward=middle(outline).sub(middle(back)).normalize();
  function face(points,normal,color){
    const axis=Math.abs(normal.y)>.86?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
    const u=axis.cross(normal).normalize(),v=new T.Vector3().crossVectors(normal,u),verts=points.map(a=>new T.Vector3(...a));
    const flat=verts.map(pt=>new T.Vector2(pt.dot(u),pt.dot(v)));
    const index=T.ShapeUtils.triangulateShape(flat,[]).flat();if(!index.length)return;
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex(index);geo.computeVertexNormals();geo.userData.armorFinish=true;
    p.base.push({geo,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
  }
  face(outline,outward,tint);face(back,outward.clone().negate(),backTint);
  const center=middle(outline);
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length,edge=[outline[i],outline[j],back[j],back[i]];
    const n=middle(edge).sub(center);n.addScaledVector(outward,-n.dot(outward)).normalize();face(edge,n,backTint);
  }
}
function panel(T,p,path,tint,edge,depth=.10,bevel=.065){
  const cx=path.reduce((n,q)=>n+q[0]/path.length,0),cy=path.reduce((n,q)=>n+q[1]/path.length,0);
  const front=path.map(([x,y,z])=>[x+(cx-x)*bevel,y+(cy-y)*bevel,z+depth]);
  shell(T,p,front,path,tint,edge);
}
const mirror=(path,s)=>path.map(([x,y,z])=>[s*x,y,z]);
function port(T,p,at,n,r,ring,bore,core=null){
  const v=new T.Vector3(...n).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v);
  const layer=(color,rr,h,bias)=>{
    const pos=at.map((a,k)=>a+v.getComponent(k)*bias);
    p.disk(color,pos,rr,h);p.base[p.base.length-1].q=q;
  };
  layer(ring,r,.13,0);layer(black,r*.81,.066,.082);layer(bore,r*.57,.030,.125);
  if(core!==null)layer(core,r*.26,.029,.152);
}
function straps(p,path,tint,r=.035){for(let i=1;i<path.length;i++)p.bar(tint,path[i-1],path[i],r);}
function scanner(p,reach,r){
  p.disk(black,[0,0,reach-.035],r*1.32,.13,front);
  p.disk(jointMetal,[0,0,reach+.028],r*1.12,.070,front);
  p.ell(0xfb589c,[0,0,reach+.073],[r,r*.91,.071],undefined,true);
  p.ell(0xffd9e8,[-r*.23,r*.20,reach+.135],[r*.34,r*.34,.020],undefined,true);
}
function fist(p,s){
  p.disk(dark,[0,.09,0],.36,.33);
  p.hull(jointMetal,[0,-.20,.02],[[-.46,.44,.38],[-.33,.53,.41],[.17,.47,.39],[.30,.33,.28]],3.6);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.207;p.box(alloy,[x,-.34,.403],[.156,.209,.15],[-.13,0,0]);p.box(jointMetal,[x,-.55,.31],[.17,.242,.20],[.33,0,0]);
    p.box(dark,[x,-.65,.17],[.152,.13,.203],[.18,0,0]);
  }
  p.ell(alloy,[-s*.38,-.34,.33],[.166,.287,.16],[.42,0,s*.18]);
}
function powerSleeve(p,at,r,h,color,n){
  for(let i=0;i<n;i++){
    const f=i/(n-1),rr=r*(.93+.08*Math.sin(f*Math.PI)),hh=h/n,yy=at[1]-f*(h-hh);
    p.hull(color,[at[0],yy,at[2]],[[-hh*.53,rr*.89,rr*.90],[-hh*.40,rr,rr*1.02],[hh*.37,rr*1.015,rr*1.01],[hh*.53,rr*.88,rr*.89]],2.16);
  }
}
function seaTorso(T,rig,p){
  const {armor,plate,torso,trim}=p,{hip,chest,head,eye}=rig;
  chest.hull(torso,[0,-.70,-.03],[[-.92,1.27,.92],[-.66,1.46,1.04],[-.46,1.48,1.05],[-.34,1.38,.98],[-.22,1.53,1.10],[.43,1.57,1.13]],2.28);
  hip.hull(armor,[0,-.16,0],[[-1.68,.47,.67,.13],[-1.34,.90,.94,.10],[-.56,1.47,1.19],[.26,1.77,1.26],[.65,1.63,1.18]],2.55);
  for(const s of [-1,1])panel(T,hip,mirror([[.08,.37,1.20],[1.39,.32,.94],[1.56,-.17,.69],[.86,-1.49,.90],[.48,-1.62,.98],[.11,-1.24,1.05]],s),armor,dark,.085);
  panel(T,hip,[[-.43,.34,1.22],[.43,.34,1.22],[.53,.03,1.25],[.37,-.24,1.26],[-.37,-.24,1.26],[-.53,.03,1.25]],torso,armor,.07);
  // The pressure hull and face are continuous. Only the shallow optical dome turns within the collar.
  chest.hull(plate,[0,.64,0],[[-.99,1.55,1.18],[-.68,2.03,1.49],[-.15,2.59,1.81],[.65,3.04,2.03],[1.48,3.13,2.04],[2.16,2.89,1.95],[2.69,2.55,1.77],[2.94,2.17,1.57]],2.23);
  // Build the louvers on the true curved pressure hull. A planar insert would cut through the shell at the corners.
  const shellRows=[[.49,2.59,1.81],[1.29,3.04,2.03],[2.12,3.13,2.04],[2.80,2.89,1.95],[3.33,2.55,1.77]];
  function faceDepth(x,y){
    let a=shellRows[0],b=shellRows[1];
    for(let i=1;i<shellRows.length-1&&y>shellRows[i][0];i++){a=shellRows[i];b=shellRows[i+1];}
    const t=(y-a[0])/(b[0]-a[0]),rx=a[1]+(b[1]-a[1])*t,rz=a[2]+(b[2]-a[2])*t;
    return rz*Math.max(0,1-Math.pow(Math.abs(x/rx),2.23))**(1/2.23);
  }
  for(const s of [-1,1]){
    const insert=(color,us,ue,vs,ve,rise)=>{
      const ps=[],ix=[];
      for(let j=0;j<=2;j++)for(let i=0;i<=8;i++){
        const u=us+(ue-us)*i/8,v=vs+(ve-vs)*j/2;
        const x=(.44+.62*v)*(1-u)+(2.49-.19*v)*u,top=2.37+.16*u,lower=1.90-.86*u,y=top+(lower-top)*v;
        ps.push(s*x,y,faceDepth(x,y)+rise);
      }
      for(let j=0;j<2;j++)for(let i=0;i<8;i++){
        const a=j*9+i;if(s>0)ix.push(a,a+9,a+1,a+1,a+9,a+10);else ix.push(a,a+1,a+9,a+1,a+10,a+9);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals();chest.base.push({geo:g,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
    };
    insert(trim,0,1,0,1,.045);insert(black,.041,.957,.055,.932,.071);
    for(const v of [.23,.45,.67])insert(trim,.075,.93,v,v+.088,.11);
    const gx=s*1.77,gy=2.96,gz=faceDepth(gx,gy)+.05,n=new T.Vector3(s*.33,.44,.83).normalize(),right=new T.Vector3(1,0,0).projectOnPlane(n).normalize(),up=new T.Vector3().crossVectors(n,right);
    port(T,chest,[gx,gy,gz],n.toArray(),.434,trim,black);
    const center=new T.Vector3(gx,gy,gz).addScaledVector(n,.155);
    for(const y of [-.19,-.09,.01,.11,.21]){
      const w=Math.sqrt(.296*.296-y*y),start=center.clone().addScaledVector(up,y);chest.bar(trim,start.clone().addScaledVector(right,-w).toArray(),start.clone().addScaledVector(right,w).toArray(),.020);
    }
    chest.hull(armor,[s*1.17,1.57,-1.63],[[-1.47,.55,.55],[-1.17,.76,.76],[1.43,.82,.78],[1.92,.69,.69],[2.18,.43,.41],[2.24,.16,.18]],2.08);
    chest.disk(dark,[s*1.17,.09,-1.63],.58,.14);
    chest.hull(torso,[s*1.17,1.53,-1.63],[[.48,.82,.796],[.58,.82,.796]],2.08);
  }
  // The oyster-shaped lower breast has one continuous stamped surface, folded very gently at its centerline.
  const rows=[[-.04,.76,1.73,1.78],[.38,1.91,1.71,2.11],[.72,2.02,1.75,2.19],[1.17,1.41,1.98,2.23],[1.62,.62,2.14,2.24],[1.86,.21,2.18,2.24]];
  const pos=[],idx=[];
  for(const [y,w,edge,crown] of rows)for(let k=0;k<=12;k++){
    const x=k/6-1;pos.push(x*w,y,crown+(edge-crown)*x*x);
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<12;i++){
    const a=(j-1)*13+i;idx.push(a,a+1,a+13,a+1,a+14,a+13);
  }
  const skin=new T.BufferGeometry();skin.setAttribute('position',new T.Float32BufferAttribute(pos,3));skin.setIndex(idx);skin.computeVertexNormals();skin.userData.armorFinish=true;
  chest.base.push({geo:skin,color:plate,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
  // A pressed crease at mid-breast and two service seams follow the form below the green hexagon.
  for(const s of [-1,1]){
    straps(chest,mirror([[.09,1.40,2.27],[.59,1.28,2.22],[1.18,1.06,2.08],[1.67,.91,1.85]],s),trim,.035);
    straps(chest,mirror([[.08,.11,1.92],[.35,.28,2.01],[.36,.56,2.17]],s),torso,.026);
  }
  panel(T,chest,[[0,2.08,2.24],[.31,1.91,2.28],[.34,1.59,2.30],[0,1.37,2.29],[-.34,1.59,2.30],[-.31,1.91,2.28]],0x84b6b1,torso,.053,.03);
  head.hull(black,[0,0,0],[[-.10,2.16,1.59,.03],[.20,2.18,1.64,.03],[.36,2.10,1.61,.04]],2.19);
  head.hull(plate,[0,0,0],[[.31,2.24,1.72,.04],[.45,2.22,1.72,.04],[.76,2.03,1.56,.04],[1.05,1.69,1.34,.02],[1.32,1.14,.96],[1.48,.62,.54],[1.52,.11,.13]],2.11);
  for(const s of [-1,1]){
    for(const [x,z,y] of [[.77,1.09,1.04],[1.61,.18,.98],[.89,-.91,1.12]])port(T,head,[s*x,y+.12,z],[s*x*.40,.87,z*.66],.30,plate,black);
    head.bar(plate,[s*1.24,-.025,1.48],[s*1.08,.37,1.60],.061);
  }
  scanner(eye,1.69,.213);
}
function gyanTorso(T,rig,p){
  const {hip,chest,head,eye}=rig;
  chest.hull(indigo,[0,-.79,0],[[-.55,1.32,.93],[-.30,1.48,1.00],[-.17,1.45,.97],[-.05,1.50,.99],[.35,1.48,.98]],2.6);
  hip.hull(violet,[0,-.42,0],[[-1.33,1.26,.93],[-.61,1.42,.99],[.43,1.53,.98]],2.35);
  for(const s of [-1,1]){
    const outer=mirror([[.085,.35,1.03],[1.41,.29,.83],[2.24,-1.74,.72],[2.01,-2.13,.79],[.53,-1.96,1.42],[.17,-.98,1.24]],s);
    shell(T,hip,outer,outer.map(([x,y,z])=>[x*.91,y+.045,z-.29]),p.torso,indigo);
    shell(T,hip,mirror([[1.35,.37,.76],[1.63,.24,-.41],[2.37,-1.79,-1.00],[2.25,-2.13,.61]],s),mirror([[1.27,.37,.68],[1.44,.20,-.38],[2.15,-1.72,-.91],[2.10,-2.0,.54]],s),violet,indigo);
    hip.hull(violet,[s*.85,-.70,-.69],[[-1.10,.82,.47,-.15],[.46,.65,.35]],3);
  }
  hip.hull(p.plate,[0,.24,0],[[-.36,1.68,1.08],[-.19,1.81,1.19],[.23,1.79,1.17],[.44,1.59,1.02]],2.50);
  panel(T,hip,[[-.54,.36,1.15],[-.29,.59,1.21],[.28,.59,1.21],[.54,.36,1.15],[.37,-.22,1.25],[0,-.36,1.28],[-.37,-.22,1.25]],lilac,p.armor);
  chest.hull(p.plate,[0,.14,0],[[-.70,1.44,.94],[-.46,1.65,1.10],[.35,1.73,1.13],[.55,1.52,.97]],2.41);
  chest.hull(p.torso,[0,1.77,0],[[-1.14,1.58,1.08],[-.84,1.77,1.20],[.07,2.04,1.36],[.90,2.27,1.30],[1.22,1.68,1.0]],2.70);
  for(const s of [-1,1]){
    const cuirass=mirror([[.06,2.63,1.30],[1.83,2.99,.95],[2.13,2.71,.86],[1.82,1.33,1.13],[1.58,.96,1.26],[.50,.92,1.50],[.13,1.25,1.53]],s);
    panel(T,chest,cuirass,p.torso,indigo,.125,.045);
    for(let l=0;l<3;l++){
      const y=1.29+l*.18;
      panel(T,chest,mirror([[.80,y,1.62],[1.55,y+.07,1.39],[1.51,y+.14,1.40],[.83,y+.075,1.62]],s),indigo,violet,.018,.025);
    }
  }
  chest.hull(indigo,[0,2.88,-.02],[[-.08,1.19,.91],[.13,1.22,.94],[.24,1.08,.82]],2.1);
  head.hull(p.plate,[0,.10,0],[[-.37,.33,.34],[.02,.64,.61],[.62,.92,.92],[1.17,1.03,1.05],[1.53,.92,.95],[1.85,.67,.75],[2.12,.30,.37],[2.20,.11,.16]],2.10);
  for(const s of [-1,1]){
    const visor=mirror([[.025,1.18,1.19],[.79,1.03,.81],[.98,.82,.36],[.89,1.20,.45],[.37,1.46,1.083],[.06,1.54,1.14]],s);
    panel(T,head,visor,black,indigo,.037,.016);
    // Scissor-like helmet cheeks taper into a long, knife-edged chin.
    const mask=mirror([[.012,1.12,1.24],[.73,.99,.95],[.92,.79,.58],[.68,.22,.62],[.21,-.235,.65],[.04,-.10,.83]],s);
    panel(T,head,mask,p.plate,p.armor,.066,.035);
  }
  panel(T,head,[[-.066,1.19,1.318],[.066,1.19,1.318],[.030,.41,1.06],[.014,-.12,.86],[-.017,-.12,.86],[-.039,.41,1.06]],black,indigo,.014,.015);
  head.hull(p.armor,[0,2.22,0],[[-.16,.24,.31],[-.01,.26,.30],[.15,.18,.21],[.66,.075,.11],[1.05,.018,.031]],2.0);
  scanner(eye,1.19,.141);
}
function gelgoogTorso(T,rig,p){
  const {hip,chest,head,eye}=rig;
  chest.hull(p.trim,[0,-1.14,-.03],[[-.64,1.27,.92],[-.47,1.48,1.02],[-.29,1.45,1.01],[-.13,1.55,1.07],[.03,1.45,1.02],[.24,1.53,1.07],[.66,1.47,1.02]],2.53);
  hip.hull(p.torso,[0,-.60,-.03],[[-1.54,2.27,1.51],[-1.28,2.39,1.65],[-.37,2.20,1.53],[.46,1.74,1.08],[.63,1.50,1.00]],2.06);
  for(const s of [-1,1]){
    shell(T,hip,mirror([[.14,.31,1.20],[1.09,.24,1.01],[1.81,-.27,.92],[2.16,-1.56,.88],[1.73,-1.25,1.23],[.82,-1.00,1.62],[.35,-1.27,1.65]],s),
      mirror([[.16,.33,1.04],[1.07,.24,.84],[1.69,-.24,.74],[2.05,-1.49,.69],[1.63,-1.25,1.04],[.79,-.98,1.42],[.38,-1.21,1.47]],s),p.torso,p.trim);
    straps(hip,mirror([[.47,.14,1.28],[.55,-.38,1.53],[.67,-.91,1.64]],s),p.trim,.026);
  }
  hip.hull(p.torso,[0,-.51,1.25],[[-1.28,.20,.24,.26],[-.91,.52,.34,.19],[.30,.49,.32],[.62,.32,.20]],2.74);
  chest.hull(p.torso,[0,1.08,.03],[[-1.64,1.24,.88],[-1.34,1.60,1.11],[-.61,1.61,1.19],[.31,1.91,1.36],[1.32,2.38,1.44],[1.79,2.12,1.17]],3.33);
  // The segmented dark radiator sits UNDER the projecting breastplate on the TV design.
  for(const s of [-1,1]){
    const ledge=mirror([[.03,2.47,1.40],[1.87,2.82,.99],[2.19,2.57,.85],[1.87,1.70,1.14],[.13,1.58,1.57]],s);
    panel(T,chest,ledge,p.torso,p.trim,.085,.036);
    panel(T,chest,mirror([[.13,1.49,1.55],[1.84,1.59,1.09],[1.67,.85,1.20],[.12,.80,1.52]],s),dark,p.trim,.045,.04);
    for(let k=0;k<3;k++){
      const x=.29+.46*k,z=1.637-.092*k;
      for(let j=0;j<3;j++)chest.box(p.trim,[s*x,1.02+.15*j,z],[.35,.044,.035],[0,s*.21,-s*.08]);
    }
  }
  chest.hull(p.torso,[0,-.02,0],[[-.62,1.42,1.00],[-.38,1.67,1.16],[.56,1.61,1.13],[.71,1.43,1.03]],2.66);
  port(T,chest,[0,.14,1.17],[0,-.06,1],.46,p.trim,p.torso);
  head.hull(p.armor,[0,.12,0],[[-.31,.59,.55],[.03,.82,.79],[.51,1.08,1.10],[.85,1.03,1.04]],2.36);
  head.hull(black,[0,.85,.08],[[-.09,1.13,1.08],[.15,1.17,1.13],[.38,1.09,1.09]],2.16);
  head.hull(p.plate,[0,.01,0],[[1.17,1.20,1.14],[1.29,1.18,1.19],[1.56,.99,1.03],[1.85,.78,.78],[2.01,.41,.48],[2.08,.16,.19]],2.16);
  for(const s of [-1,1]){
    const jaw=mirror([[.29,.67,1.23],[.79,.73,1.00],[1.00,.92,.49],[1.1,.82,-.42],[.93,.30,-.65],[.59,-.07,.33],[.40,.13,.94]],s);
    panel(T,head,jaw,p.armor,p.trim,.099,.057);
    shell(T,head,mirror([[.76,1.13,-.12],[1.27,1.25,-.40],[1.54,1.87,-.91],[1.43,1.97,-.96],[.91,1.62,-.19]],s),mirror([[.72,1.12,-.45],[1.19,1.19,-.70],[1.49,1.84,-1.15],[1.42,1.95,-1.18],[.91,1.58,-.51]],s),p.plate,p.armor);
  }
  // Sloping compact muzzle, inset twin ports and the strong brow of the pig-faced marine helmet.
  head.hull(p.plate,[0,.17,1.15],[[-.16,.33,.32,.33],[-.045,.47,.47,.27],[.17,.56,.55,.23],[.37,.55,.49,.11],[.53,.40,.34,.015],[.55,.18,.28]],2.53,[-.12,0,0]);
  for(const s of [-1,1])port(T,head,[s*.241,.24,1.94],[s*.135,.08,1],.141,p.armor,black);
  if(p.command)head.blade(p.plate,[[0,1.84,.41,.13,.17],[0,2.19,.35,.18,.16],[0,2.70,.10,.093,.079],[0,3.03,-.018,.012,.013]]);
  scanner(eye,1.244,.161);
}

function backpack(palette,p){
  p.hull(jointMetal,[0,1.75,-1.21],[[-1.12,.96,.48],[-.77,1.22,.72],[.73,1.23,.68],[1.03,.93,.48]],3.05);
  for(const s of [-1,1]){
    p.hull(palette.trim,[s*.75,.76,-1.53],[[-.69,.51,.60],[-.49,.55,.60],[.16,.37,.43],[.34,.31,.35]],2);
    p.disk(black,[s*.75,.056,-1.53],.42,.15);p.disk(jointMetal,[s*.75,-.026,-1.53],.21,.06);
  }
}
function seaLimbs(T,r,p,s){
  const {thigh,shin,foot,arm,fore,hand}=r;
  thigh.ell(black,[0,-.18,0],[.67,.66,.67]);thigh.bar(dark,[0,-.36,0],[s*.16,-2.80,.07],.55);
  powerSleeve(thigh,[s*.05,-.69,0],.84,2.75,p.link,3);
  shin.disk(dark,[0,-.05,0],.61,1.49,side);
  shin.hull(p.armor,[0,0,0],[[-3.58,1.29,1.23,-.08],[-3.41,1.42,1.33,-.10],[-2.68,1.40,1.38,-.18],[-1.70,1.36,1.34,-.20],[-.87,1.19,1.13,-.09],[-.34,.91,.87],[-.21,.69,.69]],2.35);
  // Folded knee armor is tall and diamond-shaped. The canoe-shaped calf falls back toward the heel.
  panel(T,shin,[[-.81,-.14,.84],[-.55,.58,.87],[0,1.18,.69],[.48,.66,.89],[.82,-.16,.86],[.40,-1.06,1.17],[0,-1.43,1.23],[-.48,-.96,1.15]],p.armor,p.trim,.115,.062);
  panel(T,shin,[[-.73,-3.43,1.04],[-.51,-2.55,1.28],[0,-2.31,1.32],[.57,-2.57,1.26],[.82,-3.42,1.05]],p.armor,p.trim,.085);
  for(const dx of [-1,1])port(T,shin,[dx*1.25,-2.59,-.28],[dx,0,0],.23,p.trim,dark);
  foot.hull(dark,[0,0,0],[[-.85,1.20,1.67,.52],[-.73,1.28,1.75,.52],[-.49,1.29,1.75,.52]],3.43);
  foot.hull(p.armor,[0,0,0],[[-.53,1.28,1.75,.52],[-.22,1.33,1.76,.49],[.08,1.20,1.51,.42],[.34,.91,.99,.14],[.58,.66,.61,.01]],3.18);
  panel(T,foot,[[-.65,.18,1.87],[-.57,.42,1.44],[.56,.42,1.44],[.65,.18,1.87]],p.armor,p.trim,.055);
  arm.ell(p.link,[s*.08,-.09,0],[.83,.86,.84]);powerSleeve(arm,[s*.14,-.51,0],.91,2.27,p.link,3);
  fore.ell(dark,[0,-.05,0],[.83,.72,.83]);fore.hull(p.armor,[0,0,0],[[-2.36,1.08,1.06],[-2.17,1.17,1.12],[-1.79,1.13,1.10],[-.67,.97,.97],[-.09,.91,.90],[.28,.69,.68]],2.22);
  fore.hull(p.trim,[0,0,0],[[-2.39,1.082,1.065],[-2.28,1.132,1.084]],2.22);
  panel(T,fore,mirror([[.24,-2.12,1.05],[.77,-1.91,.89],[.76,-.58,.62],[.48,.09,.77],[.30,-.46,.95]],s),p.armor,p.trim,.065);
  hand.hull(p.trim,[0,-.13,0],[[-.46,.74,.72],[-.34,.89,.86],[.08,.87,.84],[.23,.71,.68]],2.08);
  // Three individually forged, hooked claws encircle the beam aperture; the tips sweep together.
  for(let k=0;k<3;k++){
    const a=k*tau/3+.33,dx=Math.sin(a),dz=Math.cos(a),cx=.72*dx,cz=.72*dz;
    hand.ell(jointMetal,[cx,-.27,cz],[.27,.27,.26]);
    hand.blade(p.claw,[[0,-.17,.70,.19,.20],[0,-.50,.86,.37,.34],[0,-1.02,1.09,.40,.32],[0,-1.59,1.12,.305,.233],[0,-2.16,.90,.18,.155],[0,-2.60,.69,.105,.095],[0,-2.94,.47,.012,.011]]);
    hand.base[hand.base.length-1].rot=[0,a,0];
  }
  hand.disk(black,[0,-.52,0],.44,.13);hand.disk(alloy,[0,-.60,0],.31,.08);hand.disk(0xb24f52,[0,-.65,0],.186,.04);hand.disk(0xf38f79,[0,-.681,0],.088,.027,undefined,true);
}
function gyanLimbs(T,r,p,s){
  const {thigh,shin,foot,arm,fore,hand}=r;
  thigh.ell(dark,[0,-.13,0],[.64,.66,.62]);thigh.bar(dark,[0,-.44,0],[.06*s,-3.14,.08],.43);
  thigh.hull(p.plate,[0,-.24,0],[[-2.90,.53,.63,.05],[-2.66,.64,.75,.08],[-1.68,.81,.84],[-.77,.91,.87],[-.26,.66,.66]],2.62);
  shin.disk(jointMetal,[0,0,0],.54,1.34,side);
  // A single swept greave opens into the long posterior spur characteristic of the Gyan.
  shin.hull(p.plate,[0,0,0],[[-3.97,1.49,1.69,-.58,s*.20],[-3.82,1.55,1.72,-.56,s*.22],[-3.38,1.22,1.38,-.31,s*.15],[-2.68,.88,1.01,-.09,s*.05],[-1.96,.79,.92,-.06],[-1.24,.78,.83],[.01,.94,.88,.04],[.19,.72,.70,.03]],2.12);
  const knee=[[0,.96,.70],[.61,.62,.85],[.72,.08,1.00],[.51,-.57,1.05],[0,-1.07,.91],[-.50,-.57,1.05],[-.72,.08,1.00],[-.62,.62,.85]];
  panel(T,shin,knee,p.plate,p.armor,.082);
  shin.ell(p.torso,[0,.18,1.06],[.50,.61,.20]);shin.ell(violet,[0,.19,1.17],[.41,.48,.119]);
  panel(T,shin,mirror([[.16,-1.16,.94],[.58,-1.64,.76],[.74,-2.36,.67],[.81,-3.30,.86],[.38,-3.64,1.10],[.16,-2.77,1.02]],s),p.plate,p.armor,.037);
  foot.hull(indigo,[0,-.05,0],[[-.79,1.13,1.83,.61],[-.64,1.20,1.89,.63],[-.38,1.17,1.92,.68],[-.15,1.00,1.59,.51],[.32,.65,.71,.12]],3.10);
  for(let j=0;j<2;j++)panel(T,foot,[[-.85,-.18+j*.12,2.30-j*.37],[-.67,-.08+j*.17,1.98-j*.38],[.67,-.08+j*.17,1.98-j*.38],[.85,-.18+j*.12,2.30-j*.37]],p.torso,indigo,.032);
  arm.ell(jointMetal,[s*.12,-.04,0],[.78,.78,.76]);
  arm.hull(p.armor,[s*.36,-.10,0],[[-.69,1.02,1.03],[-.47,1.25,1.20],[-.30,1.20,1.17]],2.0);
  arm.hull(p.plate,[s*.36,0,0],[[-.47,1.20,1.17],[-.34,1.28,1.25],[.12,1.29,1.26],[.53,1.14,1.10],[.87,.86,.83],[1.12,.42,.39],[1.16,.16,.16]],2.02);
  arm.hull(p.plate,[s*.11,-1.40,0],[[-.76,.55,.59],[-.53,.70,.73],[.34,.72,.73],[.60,.53,.55]],2.62);
  fore.disk(jointMetal,[0,0,0],.50,1.24,side);fore.hull(p.plate,[0,-.38,0],[[-1.61,.60,.69,.08],[-1.40,.73,.84,.10],[-.64,.92,.91],[.03,.82,.76],[.41,.58,.53]],2.25);
  panel(T,fore,[[0,.25,.79],[.64,-.08,.72],[.66,-.68,.82],[0,-1.67,.95],[-.60,-1.12,.78],[-.70,-.23,.64]],p.plate,p.armor,.066);
  fist(hand,s);
}
function gelgoogLimbs(T,r,p,s){
  const {thigh,shin,foot,arm,fore,hand}=r;
  thigh.ell(dark,[0,-.1,0],[.67,.67,.67]);thigh.hull(p.armor,[0,-.19,0],[[-3.16,.59,.68,.12],[-2.90,.75,.82,.08],[-1.56,.93,.93],[-.77,.92,.89],[-.16,.67,.68]],2.45);
  shin.disk(dark,[0,-.04,0],.54,1.43,side);
  shin.hull(p.armor,[0,0,0],[[-3.94,1.39,1.45,-.23],[-3.74,1.52,1.56,-.28],[-3.05,1.42,1.54,-.26],[-2.05,1.22,1.38,-.24],[-1.15,.98,1.08],[-.39,.82,.88],[.08,.71,.72]],2.35);
  // Armored spat splays backward over the heel, leaving a deep exhaust opening under the skirt.
  shell(T,shin,mirror([[.37,-.33,.87],[.81,-.52,.72],[1.00,-1.24,.30],[1.46,-3.62,-.44],[1.40,-3.91,-1.32],[.95,-3.53,-1.76],[.69,-2.97,-.93]],s),mirror([[.28,-.36,.74],[.71,-.58,.52],[.83,-1.24,.22],[1.25,-3.55,-.45],[1.23,-3.79,-1.23],[.87,-3.44,-1.56],[.60,-2.97,-.81]],s),p.armor,p.trim);
  panel(T,shin,[[0,1.08,.66],[.67,.67,.83],[.77,.05,1.02],[.43,-.93,1.10],[0,-1.41,1.18],[-.43,-.93,1.1],[-.77,.05,1.02],[-.67,.67,.83]],p.plate,p.armor,.105);
  panel(T,shin,[[.02,.68,.91],[.39,.48,1.08],[.45,.09,1.15],[.23,-.54,1.23],[.02,-.75,1.25],[-.26,-.50,1.22],[-.39,.03,1.15],[-.37,.41,1.08]],dark,p.trim,.039);
  panel(T,shin,[[-.48,-3.47,1.15],[-.33,-1.53,1.15],[0,-1.11,1.21],[.33,-1.53,1.15],[.48,-3.47,1.15],[0,-3.64,1.19]],p.plate,p.armor,.047);
  foot.hull(dark,[0,0,0],[[-.96,1.17,1.74,.47],[-.81,1.26,1.85,.50],[-.50,1.22,1.79,.51],[-.17,.98,1.27,.38],[.20,.73,.72,.11]],3.41);
  foot.hull(p.armor,[0,-.10,.16],[[-.50,1.19,1.57,.40],[-.32,1.18,1.53,.39],[.08,.91,1.06,.22],[.51,.62,.64,.02]],3.01);
  arm.ell(jointMetal,[s*.10,-.08,0],[.80,.76,.82]);
  arm.hull(p.armor,[s*.18,-.02,-.02],[[-.74,.98,1.06],[-.49,1.24,1.24],[.16,1.31,1.30],[.65,1.01,1.08],[.78,.62,.78]],2.32);
  const shoulder=mirror([[.07,.80,1.04],[.87,1.12,.83],[1.88,1.44,.36],[2.24,2.00,-.23],[2.13,.75,.04],[1.74,-.22,.32],[1.28,-.69,.66],[.28,-.60,1.10],[-.28,.01,1.11]],s);
  const back=mirror([[.04,.80,-.99],[.84,1.11,-1.09],[1.84,1.41,-.93],[2.20,2.00,-.88],[2.11,.73,-.86],[1.73,-.23,-.78],[1.27,-.69,-.66],[.28,-.60,-.98],[-.28,.01,-.95]],s);
  shell(T,arm,shoulder,back,p.plate,p.armor);
  arm.hull(p.armor,[s*.13,-1.45,0],[[-.82,.60,.60],[-.61,.67,.71],[.31,.74,.76],[.59,.55,.56]],3.12);
  fore.disk(jointMetal,[0,0,0],.47,1.24,side);
  fore.hull(p.armor,[0,-.35,0],[[-1.74,.62,.70,.05],[-1.51,.79,.82,.04],[-.63,.87,.87],[.11,.78,.73],[.32,.57,.55]],3.07);
  panel(T,fore,[[.05,.31,.74],[.76,-.05,.61],[.68,-1.01,.81],[.20,-1.60,.91],[-.37,-1.43,.91],[-.64,-.66,.79],[-.60,.03,.65]],p.plate,p.armor,.094);
  port(T,fore,[s*.77,-.13,-.12],[s,0,0],.28,p.trim,dark);fist(hand,s);
}
function gyanLoadout(T,r){
  const {gun,shield}=r;
  // Saber hilt and blade share a single inclined axis in the grip. The muzzle stays on a real shield port.
  const h0=new T.Vector3(0,-.50,-.31),axis=new T.Vector3(-.21,.79,.65).normalize();
  const pt=t=>h0.clone().addScaledVector(axis,t).toArray();
  gun.bar(jointMetal,pt(-.33),pt(1.09),.168);
  for(let i=0;i<6;i++)gun.bar(i%2?0xbba06b:0x827863,pt(-.22+i*.16),pt(-.16+i*.16),.182);
  gun.bar(0xc1a071,pt(.99),pt(1.20),.39);gun.bar(gold,pt(1.20),pt(1.37),.49);gun.bar(0xa38b62,pt(1.37),pt(1.53),.23);
  gun.bar(0xf5ca46,pt(1.51),pt(7.22),.253,true,true);gun.bar(0xffed94,pt(1.55),pt(7.12),.144,true,true);
  const cx=.92,cy=-.51,rot=front;
  shield.disk(jointMetal,[cx,cy,.69],2.75,.24,rot);shield.disk(0x71383c,[cx,cy,1.03],2.91,.63,rot);
  const body=(col,z,rows)=>{shield.hull(col,[cx,cy,z],rows,2,rot);};
  body(0xad4650,1.25,[[-.29,2.91,2.91],[-.17,2.99,2.99],[.21,2.97,2.97],[.29,2.83,2.83]]);
  body(0xb78d3d,1.60,[[-.18,2.83,2.83],[-.07,2.85,2.85],[.12,2.72,2.72],[.21,2.50,2.50]]);
  shield.ell(0xc1a15e,[cx,cy,1.71],[2.67,2.67,.59]);shield.ring(0x8f7142,[cx,cy,1.84],2.67,.052);
  for(let i=0;i<16;i++){
    const ang=tau*(i+.45)/16,dx=Math.cos(ang),dy=Math.sin(ang);
    shield.bar(0x7a3b41,[cx+2.92*dx,cy+2.92*dy,1.04],[cx+2.91*dx,cy+2.91*dy,1.49],.051);
    const x=cx+1.99*dx,y=cy+1.99*dy;
    port(T,shield,[x,y,2.118],[dx*.23,dy*.23,.95],.200,0xa78b56,0x494133);
  }
  for(let j=0;j<6;j++){
    const a=tau*(j+.25)/6;port(T,shield,[cx+1.04*Math.cos(a),cy+1.04*Math.sin(a),2.258],[.10*Math.cos(a),.10*Math.sin(a),1],.111,0xb29963,0x6a614c);
  }
  shield.ell(0xceab59,[cx,cy,2.23],[.71,.71,.28]);shield.disk(0xb59c66,[cx,cy,2.49],.27,.073,front);
  const theta=tau*.45/16;
  return {muzzle:[cx+1.99*Math.cos(theta),cy+1.99*Math.sin(theta),2.283],contact:pt(7.12)};
}
function gelgoogLoadout(T,r){
  const {gun,shield,stowed,naginata}=r;
  // Beam rifle with carry sight, cooling shroud, muzzle crown and offset foregrip.
  gun.hull(jointMetal,[0,.19,.86],[[-.42,.26,1.46],[-.22,.39,1.67],[.24,.38,1.66],[.41,.27,1.54]],3.63);
  gun.hull(dark,[0,.16,-1.14],[[-.41,.22,.79],[-.24,.34,.92],[.26,.32,.91],[.40,.20,.66]],3.53,[-.10,0,0]);
  gun.bar(0x4e5862,[0,.23,2.12],[0,.23,5.45],.223);gun.bar(alloy,[0,.23,2.15],[0,.23,3.69],.316);
  for(let i=0;i<6;i++)gun.disk(jointMetal,[0,.23,2.22+i*.216],.337,.108,front);
  gun.bar(jointMetal,[0,.23,5.17],[0,.23,5.78],.284);gun.disk(black,[0,.23,5.80],.193,.048,front);
  gun.box(jointMetal,[0,.68,1.28],[.27,.36,.59]);gun.bar(dark,[0,.87,.70],[0,.87,2.15],.205);
  gun.disk(0xd1aa67,[0,.87,2.20],.154,.062,front);gun.bar(dark,[-.14,-.23,1.63],[-.71,-.83,1.53],.15);
  const cx=.96,cy=-.28;
  const shieldSkin=(tint,w,len,at,dep)=>shield.hull(tint,[cx,cy,at],[[-len,.022,.028],[-.86*len,.42*w,.33*dep],[-.65*len,.71*w,.63*dep],[-.31*len,.94*w,.92*dep],[0,w,dep],[.31*len,.94*w,.92*dep],[.65*len,.71*w,.63*dep],[.86*len,.42*w,.33*dep],[len,.022,.028]],2.38,[.07,.09,-.15]);
  shieldSkin(0x4a4a57,1.51,4.03,.58,.40);shieldSkin(0xd6ab55,1.58,4.15,.89,.43);shieldSkin(0x293747,1.40,3.82,1.09,.41);
  shield.hull(0x3e4853,[cx+.03,cy,1.37],[[-3.18,.018,.018],[-1.77,.071,.10],[0,.13,.19],[1.77,.071,.10],[3.21,.018,.018]],2.15,[.07,.09,-.15]);
  // The telescoping grip is clipped diagonally at the back of the skirt. In close combat its two curved blades ignite.
  stowed.bar(alloy,[-1.24,-.79,-1.60],[1.28,.58,-1.60],.158);
  for(const a of [-.84,0,.84])stowed.bar(jointMetal,[a,-.13+a*.55,-1.60],[a+.13,-.06+a*.55,-1.60],.20);
  naginata.bar(alloy,[0,-1.58,0],[0,1.58,0],.127);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)naginata.disk(jointMetal,[0,s*(.29+i*.228),0],.165,.123);
    naginata.hull(alloy,[0,1.45*s,0],[[-.21,.162,.162],[-.10,.212,.212],[.10,.212,.212],[.21,.162,.162]],2);
    naginata.blade(0xffd760,[[0,1.58*s,0,.133,.121],[.14*s,2.11*s,.01,.244,.126],[.35*s,3.10*s,.023,.318,.133],[.72*s,4.14*s,.045,.285,.112],[1.32*s,5.08*s,.077,.184,.084],[1.83*s,5.62*s,.10,.014,.014]],true);
    naginata.blade(0xfff4bb,[[0,1.62*s,.111,.059,.019],[.16*s,2.13*s,.121,.10,.030],[.40*s,3.19*s,.135,.11,.03],[.73*s,4.10*s,.141,.094,.023],[1.30*s,5.05*s,.13,.039,.014],[1.80*s,5.60*s,.112,.006,.004]],true);
  }
}
const layout={
  zgok:{hip:7.75,breadth:1.49,arm:3.04,armY:2.71,upper:2.34,lower:2.40,knee:3.12,ankle:3.67,head:3.44,eye:.15,height:16.8},
  gyan:{hip:8.73,breadth:1.12,arm:2.33,armY:2.55,upper:2.37,lower:2.07,knee:3.42,ankle:3.93,head:3.12,eye:1.24,height:19.9},
  gelgoog:{hip:8.68,breadth:1.22,arm:2.38,armY:2.76,upper:2.44,lower:2.08,knee:3.46,ankle:4.06,head:3.04,eye:1.04,height:19.2}
};
export function buildClassicZeon(T,lib,kind,p){
  const family=kind.replace('char-',''),d=layout[family],sea=family==='zgok',knight=family==='gyan';
  const root=new T.Group(),joints={},paints=new Map();root.name=p.name;
  function socket(name,parent,at){
    const node=new T.Group();node.name=name;node.position.fromArray(at);(joints[parent]||root).add(node);joints[name]=node;return node;
  }
  function joint(name,parent,at){
    const node=socket(name,parent,at),paint=lib.components();paints.set(node,paint);return paint;
  }
  const hip=joint('Hip',null,[0,d.hip,0]),chest=joint('Chest','Hip',[0,sea?1.18:1.39,0]);
  const head=joint('Head','Chest',[0,d.head,0]),eye=joint('MonoEyeScanner','Head',[0,d.eye,0]);
  if(!sea)joints.Head.scale.setScalar(knight?1.095:1.14);
  const rig={hip,chest,head,eye};
  if(sea)seaTorso(T,rig,p);else if(knight)gyanTorso(T,rig,p);else gelgoogTorso(T,rig,p);
  if(!sea)backpack(p,chest);
  let shield;
  for(const [prefix,s] of [['L',1],['R',-1]]){
    const thigh=joint(prefix+'Thigh','Hip',[s*d.breadth,-.20,0]),shin=joint(prefix+'Shin',prefix+'Thigh',[s*(sea?.34:.13),-d.knee,.17]),foot=joint(prefix+'Foot',prefix+'Shin',[s*(sea?.22:.13),-d.ankle,-.09]);
    const arm=joint(prefix+'Arm','Chest',[s*d.arm,d.armY,0]),fore=joint(prefix+'Forearm',prefix+'Arm',[s*.18,-d.upper,.06]),hand=joint(prefix+'Hand',prefix+'Forearm',[0,-d.lower,.11]);
    const limb={thigh,shin,foot,arm,fore,hand};
    if(sea)seaLimbs(T,limb,p,s);else if(knight)gyanLimbs(T,limb,p,s);else gelgoogLimbs(T,limb,p,s);
    if(s===1)shield=fore;
    // The shoulders rest away from the body; the driven pose adds local rotation to this neutral stance.
    joints[prefix+'Arm'].rotation.z=s*(sea?.215:.07);
  }
  const gun=joint('Gun','RHand',[0,-.32,.19]);
  if(knight){const sockets=gyanLoadout(T,{gun,shield});socket('Muzzle','LForearm',sockets.muzzle);socket('MeleeSocket','Gun',sockets.contact);}
  else if(sea){socket('Muzzle','RHand',[0,-.72,0]);socket('MeleeSocket','RHand',[.152,-2.94,.445]);}
  else{
    const stowed=joint('NaginataClip','Hip',[0,0,0]),naginata=joint('Naginata','RHand',[0,-.33,.24]);
    gelgoogLoadout(T,{gun,shield,stowed,naginata});joints.Naginata.rotation.x=Math.PI*.49;joints.Naginata.visible=false;
    socket('Muzzle','Gun',[0,.23,5.86]);socket('MeleeSocket','Naginata',[1.83,5.62,.10]);
  }
  for(const [node,paint] of paints){
    for(const [parts,material] of [[paint.base,lib.coat],[paint.light,lib.glass]])if(parts.length){
      const mesh=new T.Mesh(lib.merged(parts),material);mesh.name=node.name+(material===lib.glass?'Optics':'Armor');mesh.castShadow=material!==lib.glass;mesh.receiveShadow=mesh.castShadow;node.add(mesh);
    }
  }
  root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root,true),factor=d.height/(box.max.y-box.min.y);
  root.scale.setScalar(factor);root.position.y=-box.min.y*factor;return root;
}
