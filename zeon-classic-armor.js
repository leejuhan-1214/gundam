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
// Open rows keep the recessed visor, skirt underside and rolled armor cuffs visible.
function curvedPressing(T,p,color,rows,steps,point,reverse=false){
  const vertices=[],indices=[];
  for(let j=0;j<rows.length;j++)for(let k=0;k<=steps;k++){
    vertices.push(...point(rows[j],k/steps));
    if(j===0||k===0)continue;
    const d=j*(steps+1)+k,a=d-steps-2,b=a+1,c=d-1;
    if(reverse)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
  geo.computeVertexNormals();geo.userData.armorFinish=true;
  p.base.push({geo,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
}
function gyanTorso(T,rig,p){
  const {hip,chest,head,eye}=rig;
  const ink=0x29374d;
  hip.hull(ink,[0,-.56,-.04],[[-1.19,.59,.65],[-.60,1.05,.82],[.22,1.34,.84],[.67,1.26,.87]],2.55);
  chest.hull(p.plate,[0,.01,0],[[-.85,1.24,.94],[-.65,1.48,1.02],[-.55,1.54,1.06],
    [-.45,1.49,1.02],[.07,1.49,1.03],[.20,1.64,1.10],[.40,1.71,1.11],[.56,1.46,1.00]],2.8);
  // The skirt is an open, four-piece fauld with a cutout over each leg.
  const skirt=[[-1.91,2.37,1.60],[-1.84,2.40,1.64],[-1.57,2.36,1.62],
    [-.92,2.10,1.45],[-.34,1.78,1.21],[.15,1.54,1.05],[.31,1.46,1.01]];
  for(let i=0;i<4;i++){
    const start=i*Math.PI/2+.028,end=(i+1)*Math.PI/2-.028;
    const point=([y,rx,rz],t)=>{
      const a=start+(end-start)*t,c=Math.cos(a),lift=Math.max(0,c)**27*.83;
      const f=Math.max(0,-y/1.90);
      return [rx*Math.sin(a),y+f*f*(lift-.23*Math.max(0,-c)),rz*c-.11*f];
    };
    curvedPressing(T,hip,p.torso,skirt,18,point);
    curvedPressing(T,hip,ink,[[-1.74,2.15,1.42],skirt[0]],18,point);
  }
  hip.hull(p.plate,[0,.37,0],[[-.19,1.45,.98],[-.09,1.59,1.04],[.08,1.57,1.05],[.20,1.39,.99]],2.7);
  chest.hull(p.torso,[0,.01,-.03],[[.36,1.62,1.06],[.63,1.70,1.14],[1.36,1.97,1.30],
    [2.06,2.17,1.37],[2.61,2.26,1.23],[2.83,1.96,1.04],[2.93,1.28,.82]],3.65);
  // Breast sections crown forward beside a pale, tapered center keel.
  for(const s of [-1,1]){
    const rows=[[.79,.22,1.46,1.36,.96],[1.02,.28,1.70,1.47,1.05],[1.54,.20,1.99,1.59,.99],
      [2.15,.10,2.12,1.56,.90],[2.62,.045,2.08,1.43,.71],[2.84,.06,1.80,1.24,.66]];
    curvedPressing(T,chest,p.torso,rows,12,([y,inner,outer,near,far],t)=>
      [s*(inner+(outer-inner)*t),y+.15*t,near+(far-near)*t*t],s<0);
    const radiator=[[.82,.33,1.59,1.48,1.10],[1.41,.22,1.84,1.65,1.10]];
    const shutter=([y,left,right,near,far],t)=>[s*(left+(right-left)*t),y+.13*t,near+(far-near)*t*t];
    curvedPressing(T,chest,0x2a354d,radiator,12,shutter,s<0);
    for(let k=0;k<3;k++){
      const y=.91+.177*k,w=1.62+.062*k;
      curvedPressing(T,chest,p.torso,[[y,.32,w,1.55+k*.039,1.13],[y+.067,.30,w+.03,1.575+k*.039,1.15]],12,shutter,s<0);
    }
  }
  chest.hull(p.plate,[0,0,1.25],[[.45,.56,.18],[.70,.62,.27],[.93,.55,.33],
    [1.23,.37,.31],[1.71,.18,.26],[2.14,.035,.12]],2.27);
  chest.hull(p.plate,[0,.09,1.03],[[-.75,.28,.17],[-.62,.48,.22],[-.26,.60,.23],
    [.03,.46,.24],[.26,.25,.23],[.39,.10,.16]],2.7);
  chest.hull(ink,[0,2.89,0],[[-.15,.97,.72],[.02,1.09,.80],[.20,.88,.66]],2.4);
  // Four curved helmet petals meet around a genuine cruciform aperture.
  head.hull(0x1a2432,[0,0,0],[[-.36,.35,.47],[.04,.68,.74],[.58,.87,.96],
    [1.07,.99,1.08],[1.37,1.02,1.11],[1.70,.91,.97],[2.10,.41,.48],[2.19,.13,.17]],2.05);
  const lower=[[-.42,.28,.38],[-.27,.42,.59],[.08,.71,.82],[.51,.93,1.02],[.92,1.04,1.14],[1.08,1.06,1.17]];
  const upper=[[1.35,1.07,1.18],[1.50,1.06,1.17],[1.69,.94,1.04],[1.91,.73,.81],[2.12,.43,.51],[2.25,.17,.22]];
  for(const s of [-1,1]){
    for(const [rows,cap] of [[lower,false],[upper,true]]){
      const point=([y,rx,rz],t)=>{
        const gap=cap?.012+.105*Math.max(0,(2.20-y)/.85):.018+.1*Math.max(0,(y+.40)/1.48);
        const a=gap+(Math.PI-gap)*t,c=Math.cos(a),front=Math.max(0,c);
        return [s*rx*Math.sin(a),y+front*.082-(1-front)*.11,rz*c+(cap?0:.08)*front];
      };
      curvedPressing(T,head,p.plate,rows,32,point,s<0);
    }
  }
  head.hull(p.plate,[0,0,0],[[2.20,.19,.20],[2.27,.23,.24],[2.40,.24,.23],[2.48,.17,.18],
    [2.54,.19,.18],[2.61,.14,.15],[3.23,.045,.055],[3.45,.006,.012]],2);
  scanner(eye,1.185,.174);
}
function gelgoogTorso(T,rig,p){
  const {hip,chest,head,eye}=rig;
  const recess=p.command?0x461f2b:0x344236;
  hip.hull(dark,[0,-.70,-.09],[[-1.11,.75,.64],[-.80,1.14,.86],[.35,1.52,1.04]],2.5);
  // A rolled bell rises in an arch over each thigh. The center and rear armor extend below the openings.
  const skirt=[[-2.03,2.53,1.78],[-1.93,2.57,1.83],[-1.68,2.55,1.83],[-1.36,2.47,1.77],
    [-.86,2.25,1.62],[-.41,1.98,1.43],[-.05,1.73,1.20],[.31,1.54,1.08]];
  for(let i=0;i<4;i++){
    const a0=i*Math.PI/2+.012,a1=(i+1)*Math.PI/2-.012;
    const surface=([y,w,d],u)=>{
      const a=a0+(a1-a0)*u,c=Math.cos(a),f=Math.max(0,-y/2.03);
      return [w*Math.sin(a),y+f*f*(.85*Math.max(0,c)*Math.sin(2*a)**2-.26*Math.max(0,-c)),d*c-.15*f];
    };
    curvedPressing(T,hip,p.torso,skirt,23,surface);
    curvedPressing(T,hip,recess,[[-1.70,2.18,1.47],[-1.98,2.44,1.68],skirt[0]],23,surface);
  }
  hip.hull(p.torso,[0,-.18,1.10],[[-1.72,.10,.18,.31],[-1.37,.32,.32,.31],[-.84,.53,.45,.21],
    [-.16,.57,.42,.08],[.29,.48,.26],[.43,.32,.21]],2.45);
  chest.hull(p.torso,[0,0,0],[[-1.43,1.44,1.03],[-1.29,1.64,1.16],[-1.13,1.73,1.21],
    [-.90,1.71,1.20],[-.79,1.53,1.08],[.08,1.46,1.08],[.85,1.61,1.18]],3.3);
  for(const y of [-1.15,-.99])chest.hull(p.trim,[0,y,0],[[-.03,1.72,1.217],[.035,1.72,1.217]],3.24);
  port(T,chest,[0,-.32,1.105],[0,0,1],.46,p.trim,p.command?0xd8c6c5:0x9ba788);
  chest.hull(p.torso,[0,0,-.04],[[.39,1.57,1.11],[.69,1.80,1.24],[1.29,2.00,1.46],[1.94,2.27,1.43],
    [2.46,2.38,1.31],[2.82,2.09,1.12],[2.95,1.45,.85]],3.63);
  const collar=[[.59,1.70,1.25],[.73,1.80,1.32],[1.26,2.03,1.48],[1.52,2.14,1.52],
    [2.01,2.26,1.48],[2.51,2.30,1.35],[2.78,2.17,1.20],[2.90,1.90,1.03]];
  const breast=([y,w,d],a)=>{
    const sn=Math.sin(a),cs=Math.cos(a),f=n=>Math.sign(n)*Math.pow(Math.abs(n),.62);
    return [w*f(sn),y+.34*Math.abs(sn)**1.9,d*f(cs)+.045];
  };
  curvedPressing(T,chest,p.torso,collar,56,(row,t)=>breast(row,(t-.5)*tau));
  // Three ribs sweep continuously around the front and both cheeks of the projecting breast.
  for(const s of [-1,1]){
    const aperture=([y,w,d],t)=>{
      const a=s*(.016+t*1.31),v=breast([y,w,d],a);v[1]-=.40*Math.sin(Math.abs(a));return v;
    };
    curvedPressing(T,chest,recess,[[.74,1.91,1.41],[1.54,2.22,1.58]],20,aperture,s<0);
    for(let i=0;i<3;i++){
      const y=.81+i*.215,w=1.93+i*.09,d=1.435+i*.06;
      curvedPressing(T,chest,p.torso,[[y,w,d],[y+.065,w+.047,d+.062],[y+.14,w+.055,d+.082]],20,aperture,s<0);
    }
  }
  chest.hull(recess,[0,2.91,0],[[-.07,1.06,.85],[.10,1.08,.84],[.25,.90,.71]],2.24);
  head.hull(black,[0,0,0],[[.14,.68,.72],[.35,.93,.89],[.83,1.05,1.05],[1.13,1.07,1.11],
    [1.49,.94,.94],[1.69,.57,.61]],2.08);
  // The helmet brim overhangs a sunken visor. Its swept cheeks frame a separate, sloping snout.
  const dome=[[1.16,1.17,1.15],[1.24,1.22,1.21],[1.43,1.18,1.16],[1.61,1.06,1.05],
    [1.79,.87,.88],[1.93,.61,.63],[2.015,.35,.41],[2.04,.055,.08]];
  curvedPressing(T,head,p.plate,dome,56,([y,w,d],t)=>{
    const a=(t-.5)*tau,c=Math.cos(a),near=Math.max(0,c),f=Math.min(1,(2.1-y)/.70);
    return [w*Math.sin(a),y+f*(.065*near-.16*Math.abs(Math.sin(a))),d*c+.15*f*near];
  });
  head.hull(p.armor,[0,0,-.10],[[-.32,.48,.55],[-.16,.66,.71],[.27,.88,.91],[.68,1.03,1.00],[.88,1.06,1.04],[.93,.94,1.02]],2.35);
  for(const s of [-1,1]){
    head.hull(p.armor,[s*.69,.53,0],[[-.66,.14,.22,-.04,s*.15],[-.46,.26,.31,-.01,s*.17],
      [.12,.30,.32,.01,s*.13],[.64,.26,.29,.09],[1.03,.21,.21,.19,-s*.11],[1.31,.12,.10,.26,-s*.23]],2.38,front);
    head.hull(p.plate,[s*.96,.66,-.33],[[-.27,.19,.40],[.12,.23,.45],[.44,.21,.42],[.66,.13,.31],[.74,.04,.12]],2.40,[-.18,0,-s*.06]);
  }
  head.blade(p.armor,[[0,1.11,-.92,.38,.35],[0,1.64,-.84,.38,.40],
    [0,1.98,-.89,.32,.31],[0,2.33,-1.06,.23,.18],[0,2.55,-1.13,.15,.06]]);
  for(const s of [-1,1])for(let k=0;k<2;k++)head.bar(p.armor,[s*(.347-.060*k),1.62+.31*k,-1.13],
    [s*(.33-.059*k),1.76+.30*k,-.75],.058);
  // Broad at its root, the muzzle tapers as it slopes down from the visor.
  head.hull(p.plate,[0,0,0],[[-.045,.24,.18,1.39],[.035,.33,.24,1.36],[.15,.38,.27,1.35],
    [.33,.405,.32,1.24],[.53,.43,.31,1.13],[.72,.48,.30,1.00],[.88,.51,.26,.90],[.96,.44,.21,.88]],2.75);
  for(const s of [-1,1]){
    head.ell(dark,[s*.145,.129,1.615],[.062,.061,.017],[-.15,s*.14,0]);
    head.curve(p.armor,[[s*.34,.16,1.49],[s*.39,.37,1.44],[s*.42,.64,1.29],[s*.45,.81,1.14]],.024);
  }
  if(p.command)head.blade(p.plate,[[0,1.75,.48,.13,.19],[0,2.17,.41,.17,.18],[0,2.59,.18,.113,.10],[0,3.15,-.005,.014,.025]]);
  scanner(eye,1.115,.135);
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
  thigh.ell(dark,[0,-.19,0],[.65,.67,.69]);
  thigh.hull(p.plate,[0,-.13,0],[[-2.99,.50,.59,.11],[-2.76,.62,.70,.09],[-2.29,.68,.78],
    [-1.54,.83,.88],[-.95,.91,.86],[-.54,.92,.80],[-.30,.70,.62]],2.81,[.025,0,s*.037]);
  shin.disk(jointMetal,[0,0,0],.55,1.42,side);
  for(const dx of [-1,1])port(T,shin,[dx*.68,.03,.00],[dx,0,0],.40,p.plate,p.armor);
  const greave=[[-3.95,1.47,1.62,-.28],[-3.88,1.51,1.68,-.30],[-3.64,1.43,1.53,-.25],
    [-3.32,1.24,1.28,-.17],[-2.80,.94,.97,-.10],[-2.29,.75,.84,-.045],[-1.82,.70,.79,-.02],
    [-1.29,.76,.81],[ -.84,.87,.85],[-.38,.88,.85],[.02,.73,.65]];
  const leg=([y,w,d,z=0],t)=>{
    const a=(t-.5)*tau,c=Math.cos(a),f=Math.min(1,Math.max(0,(-y-2.9)/1.05));
    return [w*Math.sin(a)+s*.14*f,y+f*f*(.63*Math.max(0,c)**2-.38*Math.max(0,-c)),z+d*c];
  };
  curvedPressing(T,shin,p.plate,greave,48,leg);
  curvedPressing(T,shin,0x475a72,[[-3.63,1.28,1.41,-.26],greave[0]],48,leg);
  shin.hull(p.plate,[0,0,.55],[[-1.54,.08,.17],[-1.36,.39,.31],[-.90,.65,.43],
    [-.30,.78,.51],[.18,.75,.50],[.58,.61,.39],[.82,.32,.22],[.89,.08,.12]],2.68);
  shin.ell(p.torso,[0,.20,1.04],[.47,.52,.24]);
  shin.disk(dark,[0,-3.73,0],.57,.21);
  foot.hull(indigo,[0,0,.04],[[-.88,1.00,1.58,.52],[-.77,1.11,1.72,.56],[-.49,1.12,1.73,.58],
    [-.26,1.02,1.44,.44],[.05,.82,1.08,.30],[.38,.58,.59,.02]],3.25);
  foot.hull(p.torso,[0,-.12,.67],[[-.60,.97,1.18,.23],[-.43,1.00,1.18,.21],[-.22,.93,.93,.13],[.09,.69,.68,.04]],3.23,[-.13,0,0]);
  foot.curve(0x364f71,[[-.89,-.41,1.81],[-.73,-.30,1.92],[0,-.23,2.00],[.73,-.30,1.92],[.89,-.41,1.81]],.035);
  arm.ell(jointMetal,[s*.13,.02,-.02],[.77,.77,.77]);
  const cap=[[-.74,.90,.94],[-.64,1.10,1.12],[-.43,1.29,1.26],[-.08,1.38,1.34],[.30,1.34,1.33],
    [.69,1.20,1.18],[.98,.92,.91],[1.19,.57,.57],[1.29,.08,.08]];
  const pauldron=([y,w,d],u)=>{
    const a=u*tau,outer=s*Math.sin(a),low=Math.min(1,Math.max(0,(-y+.3)));
    return [s*.42+w*Math.sin(a),y+low*(.19-.29*outer),d*Math.cos(a)];
  };
  curvedPressing(T,arm,p.plate,cap,40,pauldron);
  curvedPressing(T,arm,p.armor,[[-.65,.82,.84],cap[0]],40,pauldron);
  arm.hull(p.plate,[s*.08,-1.38,0],[[-.75,.49,.55],[-.60,.61,.67],[.24,.70,.69],[.55,.62,.60]],3.34,[0,0,-s*.09]);
  fore.disk(dark,[0,.015,0],.52,1.19,side);
  fore.disk(p.torso,[s*.642,.015,0],.40,.18,side);
  fore.hull(p.plate,[0,-.17,0],[[-1.83,.48,.57,.03],[-1.61,.61,.66,.05],[-.83,.78,.79,-.02],
    [-.36,.88,.79,-.05],[-.08,.89,.73,-.07],[.22,.65,.56]],2.82,[-.045,0,s*.075]);
  fore.hull(p.plate,[s*.06,-.01,.52],[[-1.14,.05,.13],[-.86,.30,.23],[-.34,.62,.26],[.08,.58,.28],[.24,.37,.17]],3.0);
  fist(hand,s);
}
function gelgoogLimbs(T,r,p,s){
  const {thigh,shin,foot,arm,fore,hand}=r;
  thigh.ell(dark,[0,-.15,0],[.76,.69,.76]);
  thigh.hull(p.armor,[0,0,0],[[-3.22,.59,.67,.09],[-2.91,.73,.80,.12],[-2.30,.84,.89,.08],
    [-1.40,.96,1.01,-.03],[-.83,.98,.91,-.06],[-.44,.79,.76,-.05]],2.54,[.025,0,s*.039]);
  shin.disk(dark,[0,.02,0],.57,1.48,side);
  for(const dx of [-1,1])shin.disk(p.armor,[dx*.72,.01,0],.46,.14,side);
  // A continuous, rearward-flaring spat leaves a vaulted opening over the boot.
  const greave=[[-4.03,1.49,1.75,-.28],[-3.95,1.53,1.78,-.28],[-3.62,1.50,1.73,-.31],
    [-3.16,1.42,1.62,-.32],[-2.64,1.31,1.48,-.31],[-1.98,1.18,1.30,-.27],
    [-1.40,1.00,1.06,-.18],[-.91,.82,.85,-.04],[-.49,.78,.76],[.01,.71,.68]];
  const profile=([y,w,d,z=0],u)=>{
    const a=u*tau,c=Math.cos(a),sn=Math.sin(a),f=Math.max(0,(-y-1.33)/2.70);
    return [w*sn+s*.18*f,y+f*f*(1.27*Math.max(0,c)**2.9-.17*Math.max(0,-c)),z+d*c];
  };
  curvedPressing(T,shin,p.armor,greave,48,profile);
  curvedPressing(T,shin,dark,[[-3.74,1.27,1.52,-.26],[-3.98,1.40,1.66,-.28],greave[0]],48,profile);
  const kneecap=[[-3.48,.34,1.18,.98],[-3.25,.50,1.24,.97],[-2.46,.47,1.32,.99],
    [-1.52,.48,1.29,.97],[-.81,.65,1.21,.81],[-.15,.75,1.10,.63],[.44,.66,.94,.48],[.96,.35,.74,.50],[1.14,.09,.64,.51]];
  const kneeface=([y,w,c,e],u)=>{const x=u*2-1;return [w*x,y,c+(e-c)*x*x];};
  curvedPressing(T,shin,p.plate,kneecap,18,kneeface);
  const insert=[[-.94,.07,1.25,1.24],[-.64,.22,1.24,1.21],[-.06,.41,1.18,1.04],[.36,.38,1.03,.93],[.72,.15,.88,.83],[.78,.045,.85,.83]];
  curvedPressing(T,shin,dark,insert,14,kneeface);
  shin.hull(p.trim,[0,-3.82,-.33],[[-.17,.85,.94],[-.07,.87,.97],[.12,.74,.88]],2.43);
  foot.hull(dark,[0,0,.03],[[-.98,1.09,1.58,.53],[-.90,1.18,1.70,.58],
    [-.66,1.21,1.76,.60],[-.46,1.16,1.65,.54],[-.27,1.00,1.39,.45]],3.51);
  foot.hull(p.armor,[0,-.04,.06],[[-.57,1.15,1.64,.52],[-.44,1.17,1.62,.51],[-.23,1.06,1.50,.48],
    [.01,.92,1.20,.37],[.24,.76,.83,.15],[.49,.56,.62,.01]],2.99);
  foot.hull(p.plate,[0,.01,.64],[[-.27,.36,.73,.24],[-.16,.42,.73,.19],[.05,.35,.64],[.32,.25,.45,-.04]],3.20,[-.14,0,0]);
  arm.ell(jointMetal,[s*.13,-.02,-.03],[.85,.82,.85]);
  // The swept shoulder is an open rounded bell. A single upturned point grows from the outboard rim.
  const rows=[[-.73,1.06,1.10],[-.64,1.16,1.19],[-.30,1.33,1.31],[.17,1.43,1.40],
    [.56,1.32,1.29],[.88,1.11,1.11],[1.09,.82,.85],[1.21,.43,.47],[1.24,.05,.08]];
  const outer=([y,w,d],u)=>{
    const a=u*tau,x=Math.sin(a),z=Math.cos(a),edge=Math.max(0,s*x-.1*z);
    const f=Math.max(0,Math.min(1,(1.24-y)/1.97)),spike=edge**3.45*f**1.95;
    return [s*.38+w*x+s*.89*spike,y+spike*2.18+f*(.27*edge-.18*z),d*z-.16*spike];
  };
  curvedPressing(T,arm,p.plate,rows,64,outer);
  const rim=([scale,depth],u)=>{
    const q=outer(rows[0],u),edge=Math.max(0,s*Math.sin(u*tau));
    return [s*.38+(q[0]-s*.38)*scale,q[1]-depth*(1+3.5*edge**5),q[2]*scale];
  };
  curvedPressing(T,arm,p.armor,[[.94,.085],[1,0]],64,rim);
  curvedPressing(T,arm,jointMetal,[[.73,.28],[.94,.085]],64,rim);
  arm.hull(p.armor,[s*.11,-1.31,0],[[-.94,.58,.59],[-.74,.71,.73],[.02,.85,.84],[.43,.81,.78],[.60,.63,.62]],2.95,[0,0,-s*.09]);
  fore.disk(dark,[0,0,0],.49,1.26,side);
  for(let i=-1;i<2;i++)fore.disk(alloy,[i*.25,0,.03],.495,.09,side);
  fore.hull(p.armor,[0,0,0],[[-2.09,.53,.64,.07],[-1.92,.61,.70,.06],[-1.51,.72,.78],
    [-.80,.86,.84,-.03],[-.30,.91,.82,-.07],[.02,.75,.73,-.08],[.22,.59,.57,-.07]],3.19,[0,0,s*.065]);
  fore.hull(p.plate,[s*.54,0,-.18],[[-1.65,.20,.49],[-1.45,.34,.60],[-.65,.43,.64],
    [.12,.39,.57],[.48,.28,.43,-.08],[.74,.10,.21,-.13]],3.25,[.05,0,-s*.08]);
  port(T,fore,[s*.87,-1.52,-.23],[s,0,0],.206,p.trim,dark);
  fist(hand,s);
}

function gyanLoadout(T,r){
  const {gun,shield}=r;
  const h0=new T.Vector3(0,-.50,-.31),axis=new T.Vector3(-.21,.79,.65).normalize();
  const pt=t=>h0.clone().addScaledVector(axis,t).toArray();
  const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
  gun.bar(0x958261,pt(-.41),pt(1.22),.16);
  for(let i=0;i<7;i++)gun.bar(i%2?0xa18a62:0x746a53,pt(-.31+i*.18),pt(-.20+i*.18),.18);
  gun.hull(0xb99964,h0.toArray(),[[.79,.21,.21],[.89,.38,.38],[1.08,.55,.55],[1.22,.63,.63],
    [1.29,.64,.64],[1.32,.53,.53],[1.20,.21,.21]],2);gun.base.at(-1).q=turn;
  gun.bar(0xd1ac64,pt(1.18),pt(1.49),.225);
  gun.blade(0xf4c340,[[0,1.45,0,.16,.13],[0,1.68,0,.25,.19],[0,2.04,0,.30,.20],
    [0,4.02,0,.31,.20],[0,6.04,0,.20,.14],[0,7.37,0,.014,.014]],true);
  gun.light.at(-1).at=h0.toArray();gun.light.at(-1).q=turn;
  gun.blade(0xffec93,[[0,1.47,.13,.055,.019],[0,2.04,.193,.070,.02],
    [0,4.02,.192,.076,.018],[0,6.04,.13,.047,.012],[0,7.35,.013,.005,.005]],true);
  gun.light.at(-1).at=h0.toArray();gun.light.at(-1).q=turn;
  const cx=.92,cy=-.51,radius=2.94;
  const ring=(color,z0,z1,w0,w1)=>shield.hull(color,[cx,cy,0],[[z0,w0,w0],[z1,w1,w1]],2,front);
  ring(0x794047,.39,.55,2.68,2.83);ring(0x522c35,.55,1.46,2.79,2.81);
  // Two open rows of stowage cells run around the deep red drum.
  for(const [z0,z1] of [[.55,.88],[.97,1.32]]){
    for(let i=0;i<32;i++){
      const a0=tau*(i+.15)/32,a1=tau*(i+.82)/32;
      curvedPressing(T,shield,0xa84951,[[z0,2.72],[z0+.07,radius],[z1,radius],[z1+.025,2.74]],3,([z,w],t)=>{
        const a=a0+(a1-a0)*t;return [cx+w*Math.sin(a),cy+w*Math.cos(a),z];
      });
    }
  }
  ring(0xae5056,.49,.55,2.88,2.95);ring(0x9e454b,.88,.97,2.94,2.94);ring(0xb25556,1.33,1.44,2.93,2.90);
  ring(0x9f8052,1.44,1.59,2.88,2.79);
  shield.ell(0xd1b082,[cx,cy,1.54],[2.78,2.78,.70]);
  const n=12,reach=2.21;let muzzle;
  for(let i=0;i<n;i++){
    const a=tau*(i+.50)/n,x=Math.cos(a),y=Math.sin(a);
    const z=1.54+.70*Math.sqrt(1-(reach/2.78)**2);
    const dir=new T.Vector3(.34*x,.34*y,1).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir);
    const at=[cx+reach*x,cy+reach*y,z+.011];
    shield.disk(0xb0936d,at,.338,.058);shield.base.at(-1).q=q;
    const mouth=new T.Vector3(...at).addScaledVector(dir,.032);
    shield.disk(0x342f2c,mouth.toArray(),.312,.029);shield.base.at(-1).q=q;
    const back=mouth.clone().addScaledVector(dir,.021);
    shield.ell(0x52463c,back.toArray(),[.162,.152,.063]);
    if(i===0)muzzle=back.addScaledVector(dir,.086).toArray();
  }
  return {muzzle,contact:pt(7.37)};
}
function gelgoogLoadout(T,r){
  const {gun,shield,stowed,naginata}=r;
  const gunColor=0x514f64,fitting=0x777183;
  // The breech sits between an open skeletal stock and a square forward barrel collar.
  gun.hull(gunColor,[0,.27,.48],[[-.34,.22,1.37,.05],[-.23,.34,1.52],
    [.15,.36,1.50],[.31,.29,1.39],[.38,.18,1.29]],4.35);
  gun.box(gunColor,[0,.20,-1.76],[.27,.25,2.01]);gun.box(fitting,[0,.13,-2.16],[.30,.14,1.04]);
  gun.plate(gunColor,[0,.2,-2.62],[[-.12,-.40],[.12,-.68],[.14,-.14],[.10,.43],[-.10,.69],[-.14,.29]],.22,.045,[0,Math.PI/2,0]);
  gun.bar(dark,[0,-.17,.15],[0,-.81,-.06],.18);
  gun.curve(gunColor,[[0,-.69,-.02],[0,-.84,.60],[0,-.66,1.18],[0,-.12,1.37]],.092);
  gun.box(gunColor,[0,.17,1.96],[.52,.56,.65]);gun.bar(fitting,[0,.23,1.77],[0,.23,3.04],.261);
  for(let i=0;i<5;i++)gun.disk(gunColor,[0,.23,1.88+i*.233],.288,.105,front);
  gun.box(gunColor,[0,.24,2.92],[.57,.62,.30]);
  gun.bar(fitting,[0,.23,3.05],[0,.23,4.43],.161);gun.bar(gunColor,[0,.23,4.41],[0,.23,5.74],.218);
  gun.hull(fitting,[0,.23,5.55],[[-.24,.211,.211],[.04,.26,.26],[.21,.265,.265],[.265,.236,.236]],2,front);
  gun.disk(black,[0,.23,5.83],.177,.030,front);
  gun.bar(gunColor,[0,.50,.29],[0,.91,.57],.16);
  gun.hull(gunColor,[0,.98,.60],[[-.71,.20,.22],[-.57,.26,.26],[.23,.26,.26],
    [.49,.35,.35],[.69,.46,.46],[.75,.47,.47]],2,front);
  gun.disk(0x543a53,[0,.98,1.355],.416,.07,front);
  gun.ell(0xd98bb3,[0,.98,1.399],[.345,.345,.047],undefined,true);
  // The shield is a pointed oval with a convex navy face and a narrow gold return around its edge.
  const cx=.96,cy=-.28,rows=[[-4.19,.025,.022],[-3.77,.42,.13],[-3.15,.89,.26],[-2.43,1.27,.42],
    [-1.58,1.54,.56],[-.66,1.67,.64],[.25,1.69,.65],[1.11,1.60,.61],[2.03,1.40,.50],
    [2.86,1.09,.34],[3.57,.65,.19],[4.21,.024,.02]];
  function skin(color,width,length,depth,bias){
    const patch=([y,w,d],t)=>{
      const a=(t-.5)*tau,x=w*width*Math.sin(a),u=y*length;
      return [cx+x+.12*u,cy+u,bias+d*depth*Math.cos(a)+.043*u];
    };
    curvedPressing(T,shield,color,rows,40,patch);
  }
  skin(0x373844,1.005,.99,.52,.72);skin(0xdfad53,1.016,1,.77,.87);skin(0x303b55,.925,.947,.94,1.03);
  for(const s of [-1,1]){
    shield.curve(0x43516a,[[cx+s*.57-.35,cy-3.17,1.02],[cx+s*.88-.28,cy-2.41,1.26],
      [cx+s*1.10-.19,cy-1.66,1.39]],.043);
  }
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
