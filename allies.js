// White Base artillery suits. Coordinates are in metres, with the face and muzzles toward +Z.
const color={
  red:0xa93637,scarlet:0xc84942,darkRed:0x782c32,blue:0x335a8b,azure:0x4f79a3,navy:0x253d59,
  ivory:0xd6dbd5,white:0xeeeae0,grey:0x6e7c83,steel:0x47545c,carbon:0x29333b,
  rubber:0x20292b,black:0x151f27,brass:0xd5ac53,honey:0xb99145,mint:0x58d6b3,glass:0x30778b
};
const halfPi=Math.PI/2, tau=Math.PI*2;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function group(T,parent,name,x=0,y=0,z=0){
  const node=new T.Group();node.name=name;node.position.set(x,y,z);parent.add(node);return node;
}

// A rigid link shares a single colored mesh for its armor, mechanical fittings and markings.
function workshop(T) {
  const boxGeometry=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(1,1,1,20);
  const ball=new T.SphereGeometry(1,24,14), rod=new T.Object3D(), vector=new T.Vector3(),normal=new T.Matrix3();
  const tint=new T.Color();
  const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.28});
  const optic=new T.MeshStandardMaterial({vertexColors:true,emissive:0x235656,emissiveIntensity:.4,roughness:.17,metalness:.45});
  const parts=new Map();
  function piece(node,geo,paint,pos,size,rot,optical=false){
    if(!parts.has(node))parts.set(node,[[],[]]);
    rod.position.fromArray(pos);rod.scale.fromArray(size);rod.rotation.set(...rot);rod.updateMatrix();
    parts.get(node)[optical?1:0].push([geo,paint,rod.matrix.clone()]);
  }
  const box=(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>piece(g,boxGeometry,c,[x,y,z],[w,h,d],[rx,ry,rz]);
  const tube=(g,c,x,y,z,r,len,rx=0,rz=0)=>piece(g,cylinder,c,[x,y,z],[r,len,r],[rx,0,rz]);
  const ell=(g,c,x,y,z,w,h,d,optics=false)=>piece(g,ball,c,[x,y,z],[w,h,d],[0,0,0],optics);
  // Cross-sections are rounded rectangles. The smaller end rings provide armor edge bevels.
  function hull(g,c,x,y,z,rows,power=2.8){
    const p=[],idx=[],n=24;
    for(const [h,w,d,offset=0] of rows){
      for(let i=0;i<n;i++){const a=tau*i/n,co=Math.cos(a),si=Math.sin(a);
        p.push(w*Math.sign(co)*Math.abs(co)**(2/power),h,offset+d*Math.sign(si)*Math.abs(si)**(2/power));}
    }
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
      const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n);}
    for(const j of [0,rows.length-1]){
      const center=p.length/3;p.push(0,rows[j][0],rows[j][3]||0);
      for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;if(j)idx.push(center,b,a);else idx.push(center,a,b);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();
    piece(g,geo,c,[x,y,z],[1,1,1],[0,0,0]);
  }
  function finish(){
    for(const [g,lists] of parts)for(let layer=0;layer<2;layer++){
      if(!lists[layer].length)continue;
      const p=[],n=[],rgb=[],idx=[];
      for(const [geo,paint,m] of lists[layer]){
        normal.getNormalMatrix(m);tint.setHex(paint);const start=p.length/3;
        for(let i=0;i<geo.attributes.position.count;i++){
          vector.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(m);p.push(vector.x,vector.y,vector.z);
          vector.fromBufferAttribute(geo.attributes.normal,i).applyMatrix3(normal).normalize();n.push(vector.x,vector.y,vector.z);
          rgb.push(tint.r,tint.g,tint.b);
        }
        for(const i of geo.index.array)idx.push(start+i);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,layer?optic:coat);mesh.castShadow=!layer;mesh.receiveShadow=true;g.add(mesh);
    }
    parts.clear();
  }
  return {box,tube,ell,hull,finish};
}

function mobileSuit(T,root,id) {
  const tank=id==='guntank',p=color,w=workshop(T),{box,tube,ell,hull}=w;
  const body=group(T,root,'Suspension'),waist=group(T,body,'Core block',0,tank?3.38:8.55);
  const chest=group(T,waist,'Upper hull',0,tank?1.22:1.04);
  const head=group(T,chest,'Head',0,tank?4.02:4.66,.04);
  // Stencilled hull identifiers on scribed service panels, drawn into the armor batch.
  function stencil(g,text,x,y,z,scale){
    const strokes={0:'abcfed',1:'bc',5:'afgcd',7:'abc',8:'abcdefg'};
    const bars={a:[0,1,1,0],b:[.52,.52,0,1],c:[.52,-.52,0,1],d:[0,-1,1,0],e:[-.52,-.52,0,1],f:[-.52,.52,0,1],g:[0,0,1,0]};
    for(let i=0;i<text.length;i++)for(const k of strokes[text[i]]){
      const [dx,dy,wid,ht]=bars[k];
      box(g,p.ivory,x+scale*(dx+(i-(text.length-1)/2)*1.47),y+scale*dy,z,(wid?1:.14)*scale,(ht?.84:.12)*scale,.024);
    }
  }
  const shoulder=[],elbow=[],thigh=[],shin=[],foot=[],mount=[],slide=[],muzzles=[];
  const armor=tank?p.blue:p.red,bright=tank?p.azure:p.scarlet;
  // Core block, collar and the open-backed radiator between the cannon trunnions.
  hull(waist,tank?p.red:p.carbon,0,0,0,[[-.70,1.35,1.05],[-.44,tank?2.05:1.62,1.35],[.57,1.77,1.24],[.81,1.27,.92]]);
  hull(chest,armor,0,.30,0,[[-.61,1.40,.96],[-.28,1.83,1.29],[.81,2.08,1.34],[1.04,1.90,1.33]]);
  hull(chest,bright,0,2.41,0,[[-1.27,1.85,1.31],[-.90,2.46,1.48],[.76,2.54,1.38],[1.23,2.20,1.13],[1.42,1.66,1.03]],3.45);
  hull(chest,p.carbon,0,3.78,-.06,[[0,1.09,.8],[.21,1.08,.83],[.38,.92,.74]]);
  hull(chest,p.navy,0,1.60,-1.28,[[-1.32,1.36,.55],[-1.05,1.57,.79],[1.17,1.52,.75],[1.43,1.29,.62]],3.7);
  box(chest,tank?p.azure:p.darkRed,0,2.26,1.42,1.23,1.64,.54,-.06);
  box(chest,tank?p.blue:armor,0,2.29,1.68,.89,1.14,.08,-.06);
  for(const s of [-1,1]){
    box(chest,p.carbon,s*1.55,2.92,1.33,1.27,.89,.29,-.07,s*.14);
    for(let j=0;j<3;j++)box(chest,p.brass,s*1.55,2.62+j*.27,1.51,1.08,.13,.20,-.22,s*.14);
    box(chest,p.steel,s*.69,1.69,-2.00,.82,.94,.21);
    for(let j=0;j<4;j++)box(chest,p.black,s*.69,1.35+j*.20,-2.13,.69,.08,.06);
    tube(chest,p.carbon,s*.78,.31,-1.65,.52,.67,.09);
    tube(chest,p.grey,s*.78,-.02,-1.69,.47,.10,.09);
    tube(chest,p.black,s*.78,-.09,-1.69,.36,.056,.09);
  }
  // External access hatches follow the slope of the upper chest rather than floating over the side panels.
  for(const s of [-1,1]){
    box(chest,tank?p.navy:p.darkRed,s*1.41,1.73,1.51,.98,.55,.053,0,s*.11);
    box(chest,armor,s*1.41,1.74,1.555,.87,.43,.055,0,s*.11);
    box(chest,p.ivory,s*1.51,1.82,1.596,.25,.041,.025,0,s*.11);
    box(chest,p.steel,s*.70,.41,1.33,.25,.12,.04);
    for(let k=0;k<3;k++)box(chest,p.carbon,s*2.39,2.64+k*.22,-.25,.18,.073,.74);
  }
  box(chest,p.carbon,0,3.56,1.17,.74,.27,.24,-.12);
  box(chest,p.honey,0,3.56,1.302,.41,.14,.06,-.12);
  for(let i=0;i<2;i++){
    box(chest,p.steel,-.30+i*.60,1.92,1.72,.085,.12,.05);
    box(chest,p.grey,-.34+i*.68,2.70,1.73,.11,.07,.05);
  }
  if(tank){
    // RX-75 head is a glazed pilot cabin with structural mullions between its panes.
    hull(head,p.ivory,0,.32,0,[[-.55,.99,.71],[-.36,1.10,.87],[-.14,1.09,.91],[.05,.97,.85]],4.5);
    hull(head,p.navy,0,.61,0,[[-.26,.96,.82],[.66,.82,.64],[.84,.62,.51]],4);
    hull(head,p.glass,0,.61,.047,[[-.20,.943,.824],[.61,.797,.64],[.71,.74,.59]],4);
    box(head,p.ivory,0,.78,.75,.12,.82,.10,-.2);
    for(const s of [-1,1]){
      box(head,p.ivory,s*.78,.76,.49,.09,.83,.10,-.17,0,-s*.14);
      box(head,p.red,s*.98,.35,-.11,.23,.47,.75);
      tube(head,p.ivory,s*.87,1.53,-.48,.047,.89,0,-s*.09);
    }
    hull(head,p.ivory,0,1.33,-.01,[[-.11,.82,.68],[.04,.78,.60],[.17,.61,.43]],3.9);
  }else{
    // RX-77 has a single green panoramic visor recessed below a pale rounded helmet.
    hull(head,p.grey,0,-.02,.02,[[-.45,.64,.56],[-.32,.79,.70],[.13,.79,.70]]);
    hull(head,p.ivory,0,.57,0,[[-.57,.69,.64],[-.38,.92,.88],[.32,1.02,.96],[.85,.95,.88],[1.17,.69,.65],[1.31,.37,.38]],2.45);
    hull(head,p.carbon,0,.51,.14,[[-.17,1.011,.91],[-.08,1.028,.95],[.30,.99,.93],[.36,.92,.87]],2.4);
    ell(head,p.glass,0,.61,.97,.84,.183,.18,true);
    ell(head,p.mint,0,.65,1.12,.52,.125,.052,true);
    for(const s of [-1,1]){
      box(head,p.ivory,s*.59,.22,.83,.33,.34,.24,-.23,s*.27,-s*.18);
      tube(head,p.grey,s*.88,1.09,.50,.112,.20,halfPi);
      tube(head,p.black,s*.88,1.09,.61,.07,.027,halfPi);
    }
    hull(head,p.white,0,.99,.04,[[-.15,1.02,.98],[-.01,1.07,1.02],[.34,.94,.88],[.66,.61,.62],[.76,.28,.37]],2.36);
    for(const s of [-1,1]){
      tube(head,p.grey,s*.96,.53,-.03,.30,.19,0,halfPi);
      tube(head,p.white,s*1.06,.53,-.03,.21,.09,0,halfPi);
      tube(head,p.white,s*.69,1.76,-.21,.068,1.30,-.10,-s*.19);
    }
    box(head,p.ivory,0,.11,.90,.69,.34,.24);
    for(const y of [.04,.145])box(head,p.carbon,0,y,1.029,.45,.038,.015);
  }
  for(const [i,s] of [-1,1].entries()){
    const pivot=group(T,chest,'Cannon elevation '+i,s*(tank?1.91:1.51),3.66,-.85);
    mount.push(pivot);pivot.rotation.x=tank?-.61:-.79;
    tube(chest,p.steel,s*(tank?1.91:1.51),3.62,-.88,.70,1.01,0,halfPi);
    const gun=group(T,pivot,'Recoiling barrel '+i);slide.push(gun);
    const L=tank?11.0:5.39;
    box(gun,p.carbon,0,-.14,-.45,.97,.82,2.24);
    tube(gun,tank?p.navy:p.steel,0,.16,.61,tank?.52:.57,2.45,halfPi);
    tube(gun,tank?p.grey:p.steel,0,.16,(L+1.25)*.5,tank?.32:.38,L-1.23,halfPi);
    for(const z of [.12,1.42,L*.55,L-.65])tube(gun,p.grey,0,.16,z,tank?.40:.48,.19,halfPi);
    tube(gun,p.carbon,0,.16,L-.22,tank?.43:.52,.72,halfPi);
    tube(gun,p.grey,0,.16,L+.14,tank?.42:.51,.13,halfPi);
    tube(gun,p.black,0,.16,L+.217,tank?.3:.37,.027,halfPi);
    muzzles.push(group(T,gun,'Bore '+i,0,.16,L+.27));
    const arm=group(T,chest,'Shoulder '+i,s*(tank?3.04:2.85),2.8,0);shoulder.push(arm);
    ell(arm,p.carbon,0,-.4,0,.79,.79,.78);
    if(tank){
      box(arm,p.navy,s*.85,-.12,.04,.18,.72,1.15);
      hull(arm,p.azure,0,-.23,0,[[-.80,.83,.75],[-.53,.97,.90],[.47,.97,.86],[.74,.75,.66]],3.65);
      tube(arm,p.grey,0,-1.20,.03,.49,1.02);
      const fore=group(T,arm,'Four-tube launcher '+i,0,-1.68,.12);elbow.push(fore);
      tube(arm,p.steel,0,-1.47,.04,.60,.19);
      hull(fore,p.grey,0,-.67,0,[[-1.00,.69,.67],[-.85,.76,.73],[.73,.70,.64],[.94,.51,.49]],3.4);
      for(const x of [-.29,.29])for(const z of [-.28,.28]){
        tube(fore,p.carbon,x,-1.72,z,.255,.37);tube(fore,p.black,x,-1.916,z,.17,.025);
      }
    }else{
      ell(arm,bright,0,-.43,0,1.28,1.12,1.17);
      tube(arm,p.darkRed,s*1.11,-.46,0,.59,.20,0,halfPi);
      tube(arm,armor,s*1.22,-.46,0,.46,.13,0,halfPi);
      for(const z of [-.23,.23])tube(arm,p.grey,s*1.296,-.46,z,.065,.025,0,halfPi);
      box(arm,p.darkRed,0,-.85,.85,.80,.07,.085);
      tube(arm,p.carbon,0,-1.22,0,.65,.18);
      hull(arm,armor,0,-1.56,0,[[-1,.53,.58],[-.74,.68,.73],[.66,.68,.72],[.85,.51,.57]]);
      const fore=group(T,arm,'Elbow '+i,0,-2.55,0);elbow.push(fore);
      tube(fore,p.grey,0,-.04,0,.53,1.06,0,halfPi);
      hull(fore,bright,0,-1.11,0,[[-1.18,.45,.51],[-.99,.68,.75],[-.47,.80,.85],[.60,.70,.78],[.90,.50,.59]],2.6);
      hull(fore,p.steel,0,-2.38,.08,[[-.50,.4,.42],[-.33,.57,.57],[.30,.56,.54],[.45,.40,.41]],3.3);
      for(let j=0;j<4;j++)box(fore,p.grey,-.32+j*.215,-2.48,.57,.15,.40,.13,-.09);
      box(fore,p.darkRed,0,-1.04,.80,.70,1.08,.09,.025);
      box(fore,armor,0,-1.04,.87,.57,.94,.075,.025);
      box(fore,p.carbon,s*.70,-.58,-.06,.08,.22,.55);
      if(i===0){
        const rifle=group(T,fore,'Beam rifle',0,-2.64,.62);
        // Held forward of the knuckles. Sight and receiver sit above the muzzle line.
        box(rifle,p.steel,0,.12,.39,.53,.64,2.40);
        box(rifle,p.carbon,0,-.20,-.21,.39,.55,.68,-.20);
        box(rifle,p.steel,0,.07,-1.07,.40,.43,1.06,-.11);
        box(rifle,p.carbon,0,.28,-1.60,.49,.67,.23,-.11);
        tube(rifle,p.carbon,0,.12,2.37,.22,2.96,halfPi);
        for(const z of [1.24,1.66,3.86])tube(rifle,p.grey,0,.12,z,.27,.17,halfPi);
        tube(rifle,p.black,0,.12,3.96,.19,.04,halfPi);
        box(rifle,p.grey,0,.59,.49,.20,.35,.47);
        tube(rifle,p.grey,0,.83,.63,.28,.69,halfPi);
        tube(rifle,p.brass,0,.83,.99,.19,.05,halfPi);
        for(let k=0;k<3;k++)box(rifle,p.grey,s*.27,.15,.31+k*.22,.05,.24,.08);
      }
    }
  }
  let treads;
  if(tank){
    // Paired continuous track pods. The exposed return run, road wheels and sprockets remain visible.
    hull(body,p.ivory,0,2.20,.1,[[-.87,2.58,3.04],[-.50,3.18,3.77],[.47,2.92,3.49],[.82,2.44,2.82]],4.0);
    box(body,p.grey,0,2.40,3.64,2.57,.63,.31,-.22);
    box(body,p.ivory,0,2.41,3.82,2.33,.49,.17,-.22);
    box(body,p.carbon,0,2.43,3.93,.80,.17,.05,-.22);
    for(const s of [-1,1]){
      box(body,p.grey,s*2.48,2.44,2.94,.64,.32,.33,-.16,s*.32);
      box(body,p.brass,s*2.48,2.47,3.12,.47,.19,.06,-.16,s*.32);
      for(const z of [.10,.75,1.40,2.05])box(body,p.grey,s*2.35,2.98,z,.60,.07,.19);
      for(let i=0;i<3;i++)box(waist,p.darkRed,s*1.30,.0+i*.15,.96,.49,.052,.05);
    }
    stencil(body,'75',.94,2.39,3.92,.12);
    hull(body,p.grey,0,1.15,.2,[[-.6,2.07,2.97],[-.37,2.66,3.45],[.47,2.55,3.48]],4);
    for(const s of [-1,1]){
      const x=s*3.32;
      box(body,p.carbon,x,1.49,0,1.77,2.64,6.70);
      for(const end of [-3.35,3.35])tube(body,p.carbon,x,1.49,end,1.33,1.77,0,halfPi);
      for(let i=-2;i<=2;i++){
        const z=i*1.43,y=1.34;
        tube(body,p.rubber,x+s*.87,y,z,1.05,.22,0,halfPi);
        tube(body,p.grey,x+s*1.0,y,z,.81,.12,0,halfPi);
        tube(body,p.steel,x+s*1.09,y,z,.64,.12,0,halfPi);
        tube(body,p.grey,x+s*1.165,y,z,.26,.09,0,halfPi);
        for(let k=0;k<6;k++){const a=k*tau/6; tube(body,p.carbon,x+s*1.155,y+.45*Math.sin(a),z+.45*Math.cos(a),.09,.06,0,halfPi);}
      }
      box(body,p.ivory,x,2.89,0,2.17,.34,6.82);
      box(body,p.grey,x,2.64,-3.53,2.02,.32,.91,-.46);
      box(body,p.ivory,x,2.57,3.53,2.10,.40,1.05,.45);
      box(body,p.honey,x,2.72,4.02,.86,.19,.16,.34);
      for(let i=0;i<4;i++)box(body,p.grey,s*1.53,2.95,-1.62-i*.36,.91,.08,.15);
    }
    const count=46,cleats=new T.InstancedMesh(new T.BoxGeometry(1.92,.15,.30),new T.MeshStandardMaterial({color:p.steel,roughness:.79,metalness:.41}),count*2);
    cleats.name='Articulated track pads';cleats.instanceMatrix.setUsage(T.DynamicDrawUsage);cleats.frustumCulled=false;body.add(cleats);
    const dummy=new T.Object3D(),length=6.70,r=1.40,perimeter=length*2+tau*r;
    treads=phase=>{
      for(let k=0;k<count;k++){
        const d=(k*perimeter/count+phase)%perimeter;
        let z,y,rx;
        if(d<length){z=-length/2+d;y=1.49+r;rx=0;}
        else if(d<length+Math.PI*r){const a=(d-length)/r;z=length/2+r*Math.sin(a);y=1.49+r*Math.cos(a);rx=a;}
        else if(d<length*2+Math.PI*r){z=length/2-(d-length-Math.PI*r);y=1.49-r;rx=Math.PI;}
        else{const a=(d-length*2-Math.PI*r)/r;z=-length/2-r*Math.sin(a);y=1.49-r*Math.cos(a);rx=Math.PI+a;}
        dummy.rotation.x=rx;
        for(let i=0;i<2;i++){dummy.position.set(i?3.32:-3.32,y,z);dummy.updateMatrix();cleats.setMatrixAt(i*count+k,dummy.matrix);}
      }
      cleats.instanceMatrix.needsUpdate=true;
    };
    treads(0);
  }else{
    for(const [i,s] of [-1,1].entries()){
      hull(waist,armor,s*.94,.08,.52,[[-1.01,.60,.62,.21],[-.77,.78,.71,.16],[.57,.68,.65],[.84,.48,.46]],3.3);
      const leg=group(T,waist,'Hip '+i,s*1.27,-.47,0);thigh.push(leg);
      ell(leg,p.steel,0,-.18,0,.64,.62,.70);
      hull(leg,armor,0,-1.85,0,[[-1.56,.62,.67],[-1.27,.84,.88],[.80,.89,.96],[1.26,.62,.67]]);
      const knee=group(T,leg,'Knee '+i,0,-3.43,0);shin.push(knee);
      tube(knee,p.steel,0,0,0,.68,1.42,0,halfPi);
      hull(knee,bright,0,-.17,.52,[[-1.00,.53,.38],[-.53,.74,.58],[.32,.75,.64],[.61,.54,.50]]);
      hull(knee,armor,0,-1.95,-.06,[[-1.59,.69,.77],[-1.36,.89,.98],[-.33,1.03,1.11],[.42,.99,1.07],[1.14,.69,.67]],2.6);
      hull(knee,p.darkRed,0,-1.92,.78,[[-1.10,.44,.21,.02],[-.88,.56,.36],[.43,.62,.39],[.81,.41,.25]]);
      hull(knee,bright,0,-1.91,.85,[[-.99,.42,.19,.03],[-.76,.51,.33],[.40,.55,.35],[.67,.38,.23]]);
      box(knee,p.darkRed,s*.78,-1.55,.42,.27,.97,.59);
      tube(knee,p.grey,s*.70,-.01,-.04,.40,.16,0,halfPi);
      tube(knee,p.carbon,s*.79,-.01,-.04,.23,.06,0,halfPi);
      box(leg,p.darkRed,0,-2.05,.91,.76,.07,.055);
      if(i===1)stencil(knee,'108',0,-2.03,1.214,.145);
      const ankle=group(T,knee,'Ankle '+i,0,-3.39,.02);foot.push(ankle);
      hull(ankle,p.carbon,0,-.91,.29,[[-.35,.93,1.56],[-.22,1.05,1.69],[.03,1.06,1.71],[.16,.97,1.62]],3.35);
      for(const x of [-.47,-.14,.18,.50])box(ankle,p.darkRed,x,-.78,1.96,.065,.20,.075,-.20);
      hull(ankle,bright,0,-.65,.31,[[-.22,1.01,1.65],[-.03,1.03,1.68],[.32,.94,1.47,-.09],[.61,.73,.87,-.33]],3.2);
    }
  }
  w.finish();
  return {root,body,chest,head,waist,shoulder,elbow,thigh,shin,foot,mount,slide,muzzles,treads,tank};
}

export function createAllies(T,scene,world,onShot) {
  const formation=group(T,scene,'White Base artillery section'),cache=new Map();
  const probe=new T.Vector3(),muzzle=new T.Vector3(),bearing=new T.Vector3(),direction=new T.Vector3();
  const PULSE=.18;
  const flashGeo=new T.SphereGeometry(1,12,8),flashMaterial=new T.MeshBasicMaterial({color:0xffe6a1,toneMapped:false});
  let members=[];
  function set(ids=[]){
    const previous=members;
    members=[];
    for(const id of new Set(ids)){
      if(id!=='guntank'&&id!=='guncannon')continue;
      let u=cache.get(id);
      if(!u){
        const root=group(T,formation,id==='guntank'?'RX-75 Guntank':'RX-77-2 Guncannon');
        u=mobileSuit(T,root,id);
        u.flashes=u.muzzles.map(socket=>{
          const f=new T.Mesh(flashGeo,flashMaterial);socket.add(f);f.position.z=1.18;f.visible=false;return f;
        });
        cache.set(id,u);
      }
      if(!previous.includes(u)){
        u.root.visible=false;u.placed=false;u.clock=0;u.cool=u.tank?2.8:1.7;u.barrel=0;u.kick=0;
        u.velocity=0;u.offsetT=0;u.treadTravel=0;u.treadAt=0;
      }
      members.push(u);
    }
    for(const u of previous)if(!members.includes(u)){
      u.root.visible=false;
      for(const f of u.flashes)f.visible=false;
    }
  }
  function floorAt(x,z){return world.heightAt(x,z)||0;}
  function desiredAltitude(u,x,z,playerY){
    const floor=floorAt(x,z);
    return world.isSpace?Math.max(floor,playerY+(u.tank?2:1)):floor;
  }
  function clearAt(u,x,y,z){
    const limit=world.bounds||610;
    return Math.max(Math.abs(x),Math.abs(z))<limit-6&&!world.blocks?.(x,z,u.tank?4.6:3.5,y+.2,u.tank?10:15);
  }
  function station(u,frame,spawn=false){
    const actor=frame.actor.position,yaw=frame.yaw||0,side=u.tank?1:-1;
    // Wingmen are offset in front of the pilot so their actions can be read from the chase camera.
    const radius=u.tank?22:17,lead=u.tank?17:24,reach=spawn?12:5;
    for(let k=0;k<reach;k++){
      const a=yaw+(k?((k+1)>>1)*.37*(k%2?1:-1):0);
      const x=actor.x+Math.cos(a)*side*radius+Math.sin(a)*lead;
      const z=actor.z-Math.sin(a)*side*radius+Math.cos(a)*lead;
      const y=desiredAltitude(u,x,z,actor.y);
      if(clearAt(u,x,y,z)){probe.set(x,y,z);return true;}
    }
    return false;
  }
  function advance(u,frame,dt){
    if(!station(u,frame,!u.placed))return 0;
    const p=u.root.position;
    if(!u.placed){p.copy(probe);u.root.rotation.set(0,frame.yaw||0,0);u.placed=true;u.root.visible=true;return 0;}
    const dx=probe.x-p.x,dz=probe.z-p.z,dist=Math.hypot(dx,dz);
    const speed=Math.min(u.tank?36:40,Math.max(0,dist-1.6)*1.6);
    const step=Math.min(dist,dt*speed);
    let moved=0;
    if(step>.001){
      const base=Math.atan2(dx,dz);
      for(const off of [0,.62,-.62,1.20,-1.20]){
        const nx=p.x+Math.sin(base+off)*step,nz=p.z+Math.cos(base+off)*step;
        const y=desiredAltitude(u,nx,nz,frame.actor.position.y);
        if(!clearAt(u,nx,y,nz)||(!world.isSpace&&Math.abs(floorAt(nx,nz)-floorAt(p.x,p.z))>2.8))continue;
        p.x=nx;p.z=nz;moved=step;u.travelYaw=base+off;break;
      }
    }
    const targetY=desiredAltitude(u,p.x,p.z,frame.actor.position.y);
    p.y=T.MathUtils.damp(p.y,targetY,world.isSpace?2.1:14,dt);
    return moved;
  }

  function animate(u,dt,traveled,target,frame){
    const p=u.root.position,activity=T.MathUtils.damp(u.velocity,clamp(traveled/(17*dt),0,1),6,dt);
    u.velocity=activity;u.clock+=dt;
    u.offsetT+=dt*(world.isSpace?1.0:3.8)+traveled*.23;
    const wave=Math.sin(u.offsetT),free=world.isSpace?0:activity;
    const travelYaw=traveled>.005?u.travelYaw:frame.yaw||0;
    const aimYaw=target?Math.atan2(target.x-p.x,target.z-p.z):travelYaw;
    const lowerYaw=u.tank&&activity>.15?travelYaw:aimYaw;
    u.root.rotation.y+=angle(u.root.rotation.y,lowerYaw)*(1-Math.exp(-dt*3.7));
    const upperYaw=target?clamp(angle(u.root.rotation.y,aimYaw),u.tank?-Math.PI:-.62,u.tank?Math.PI:.62):0;
    u.waist.rotation.y+=angle(u.waist.rotation.y,upperYaw)*(1-Math.exp(-dt*5));
    u.head.rotation.y=T.MathUtils.damp(u.head.rotation.y,target?clamp(angle(u.root.rotation.y+u.waist.rotation.y,aimYaw),-.43,.43):.08*Math.sin(u.clock*.9),5,dt);
    const muzzleBase=p.y+u.waist.position.y+u.chest.position.y+u.mount[0].position.y;
    const aimY=target?(target.aimY??(target.y??floorAt(target.x,target.z))+(target.height||17)*.54):muzzleBase;
    const range=target?Math.hypot(p.x-target.x,p.z-target.z):0;
    const pitch=target?-Math.atan2(aimY-muzzleBase,Math.max(range,3)):u.tank?-.59:-.82;
    u.kick=Math.max(0,u.kick-dt);
    for(let j=0;j<2;j++){
      const W=wave*(j?1:-1),recoil=u.barrel===j?u.kick/PULSE:0;
      u.mount[j].rotation.x=T.MathUtils.damp(u.mount[j].rotation.x,clamp(pitch,-1.2,.49),5.1,dt);
      u.slide[j].position.z=-recoil*.68;
      const spark=u.flashes[j];spark.visible=recoil>.43;
      if(spark.visible)spark.scale.set(.56*recoil,.56*recoil,2.16*recoil);
      if(u.tank){
        u.shoulder[j].rotation.x=target?-.59:-.26;u.elbow[j].rotation.x=target?-.95:-.80;
      }else{
        u.thigh[j].rotation.x=W*.45*free+(world.isSpace?-.27:.014);
        u.shin[j].rotation.x=Math.max(0,-W)*.70*free+(world.isSpace?.60:.04);
        u.foot[j].rotation.x=-(u.thigh[j].rotation.x+u.shin[j].rotation.x)*.76;
        u.shoulder[j].rotation.x=-.10-W*.35*free;u.elbow[j].rotation.x=-.27-Math.max(0,-W)*.22*free;
      }
    }
    if(u.tank){u.treadTravel+=traveled;if(traveled>.001&&u.clock>u.treadAt){u.treads(u.treadTravel);u.treadAt=u.clock+.035;}}
    else u.body.position.y=world.isSpace?.13*Math.sin(u.clock*1.12):.21*Math.abs(wave)*free;
    if(!target)return;
    u.cool-=dt;
    if(u.cool>0||range<6||range>238)return;
    const next=(u.barrel+1)%2;
    u.muzzles[next].getWorldPosition(muzzle);u.muzzles[next].getWorldDirection(bearing);
    direction.set(target.x,aimY,target.z).sub(muzzle).normalize();
    if(bearing.dot(direction)<.985)return;
    u.barrel=next;u.kick=PULSE;u.cool=u.tank?3.2:2.75;
    onShot?.(muzzle.clone(),direction.clone());
  }
  function update(delta,frame,blips=[]){
    if(!frame?.active||!frame.actor||!members.length||!(delta>0))return;
    const dt=Math.min(delta,.12);
    for(const u of members){
      const traveled=advance(u,frame,dt);
      if(!u.placed)continue;
      let target=null,best=238**2;
      for(const b of blips||[]){
        const d=(b.x-u.root.position.x)**2+(b.z-u.root.position.z)**2;
        if(d<best){best=d;target=b;}
      }
      animate(u,dt,traveled,target,frame);
    }
  }
  return {set,update};
}
