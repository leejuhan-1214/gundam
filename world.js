/** One continuous, metre-scale settlement inside the Side 3 cylinder. */
export function createWorld(THREE, scene) {
  const bounds = 610
  const zones = [
    {name:'제7 발진장',x:0,z:0}, {name:'상업 지구',x:245,z:0},
    {name:'궤도 항만',x:0,z:-470}, {name:'발전 단지',x:-245,z:0},
    {name:'거주 구역',x:245,z:245}, {name:'화물 터미널',x:-245,z:245},
    {name:'북부 정비창',x:245,z:-245}, {name:'남부 녹지',x:0,z:470}
  ]
  const root=new THREE.Group()
  root.name='Side 3 colony'
  scene.add(root)
  let seed=447791
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const range=(lo,hi)=>lo+(hi-lo)*random()
  const choice=items=>items[Math.floor(random()*items.length)]
  const color=(hex,roughness=0.73,metalness=0.13)=>new THREE.MeshStandardMaterial({color:hex,roughness,metalness})
  const body=color(0xffffff), steel=color(0xffffff,0.55,0.41), terrain=color(0xffffff,0.98,0)
  const rubber=color(0x334044,0.9,0.025)
  const paint=color(0xffffff,0.85,0.02)
  const foliage=color(0xffffff,0.93,0.01)
  const lamp=new THREE.MeshBasicMaterial({color:0xffe9bc,toneMapped:false})
  const blueGlass=color(0x648d9f,0.32,0.38)
  blueGlass.emissive.setHex(0x192c38)
  const cube=new THREE.BoxGeometry(1,1,1)
  const cylinder=new THREE.CylinderGeometry(0.5,0.5,1,16)
  const sphere=new THREE.SphereGeometry(0.5,14,8)
  const leaves=new THREE.IcosahedronGeometry(0.5,1)
  const plane=new THREE.PlaneGeometry(1,1)
  const batches=new Map(), colorCache=new Map(), marker=new THREE.Object3D()
  const axis=new THREE.Vector3(0,1,0),vec=new THREE.Vector3()
  const neutral=0xffffff
  function instance(geo,mat,tint) {
    const key=geo.uuid+mat.uuid
    if(!batches.has(key)) batches.set(key,{geo,mat,matrices:[],colors:[]})
    const batch=batches.get(key)
    marker.updateMatrix()
    batch.matrices.push(marker.matrix.clone())
    if(!colorCache.has(tint)) colorCache.set(tint,new THREE.Color(tint))
    batch.colors.push(colorCache.get(tint))
  }
  function shape(geo,mat,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    marker.position.set(x,y,z)
    marker.scale.set(w,h,d)
    marker.rotation.set(rx,ry,rz)
    instance(geo,mat,tint)
  }
  function box(mat,tint,x,y,z,w,h,d,ry=0) {
    shape(cube,mat,tint,x,y,z,w,h,d,0,ry)
  }
  function pod(mat,tint,x,y,z,diameter,h,depth=diameter) {
    shape(cylinder,mat,tint,x,y,z,diameter,h,depth)
  }
  function beam(mat,tint,a,b,w,d=w,geo=cube) {
    vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const len=vec.length()
    if(!len)return
    marker.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
    marker.scale.set(w,len,d)
    marker.quaternion.setFromUnitVectors(axis,vec.normalize())
    instance(geo,mat,tint)
  }
  function canvas(width,height=width) {
    const c=document.createElement('canvas')
    c.width=width;c.height=height
    return c.getContext('2d')
  }
  function map(ctx,repeat=false) {
    const tex=new THREE.CanvasTexture(ctx.canvas)
    tex.colorSpace=THREE.SRGBColorSpace
    tex.anisotropy=4
    if(repeat)tex.wrapS=tex.wrapT=THREE.RepeatWrapping
    return tex
  }
  function mesh(geometry,material,x,y,z,rx=0,ry=0) {
    const obj=new THREE.Mesh(geometry,material)
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,0)
    root.add(obj)
    return obj
  }
  // A single repeating material keeps the physical size of windows and slab seams fixed.
  function metreTexture(texture,size) {
    const mat=color(0xffffff)
    mat.map=texture
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_INSTANCING
  vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vec2 faceDims=abs(normal.y)>0.5?dims.xz:(abs(normal.x)>0.5?dims.zy:dims.xy);
  vMapUv=uv*faceDims/vec2(${Number(size[0]).toFixed(3)},${Number(size[1]).toFixed(3)});
#endif`)
    }
    mat.customProgramCacheKey=()=> 'metre-texture-'+size.join('-')
    return mat
  }
  function groundTile(asphalt) {
    const c=canvas(256), pixels=c.createImageData(256,256)
    for(let k=0;k<pixels.data.length;k+=4){
      const v=(asphalt?98:211)+(random()-.5)*(asphalt?15:11)
      pixels.data[k]=v;pixels.data[k+1]=v+(asphalt?5:0);pixels.data[k+2]=v+(asphalt?6:-5);pixels.data[k+3]=255
    }
    c.putImageData(pixels,0,0)
    if(!asphalt){
      c.strokeStyle='rgba(65,70,69,0.35)';c.lineWidth=2
      c.strokeRect(0,0,256,256)
      c.strokeStyle='rgba(84,83,78,0.16)';c.lineWidth=1
      c.beginPath();c.moveTo(126,0);c.lineTo(126,101);c.lineTo(59,169);c.lineTo(0,169);c.stroke()
    }
    return map(c,true)
  }
  const slab=metreTexture(groundTile(false),[14,14])
  const road=metreTexture(groundTile(true),[7,7])
  function facade(kind) {
    const c=canvas(240,160)
    c.fillStyle=kind===0?'#a9b1b1':kind===1?'#647f8a':'#c8ccca';c.fillRect(0,0,240,160)
    if(kind===2){
      for(let x=0;x<240;x+=15){
        c.fillStyle='#a8b1af';c.fillRect(x,0,2,160)
        c.fillStyle='#e4e4dd';c.fillRect(x+2,0,1,160)
      }
      c.fillStyle='#9ba6a4';c.fillRect(0,153,240,4)
    }else{
      for(let y=0;y<160;y+=80){
        for(let x=0;x<240;x+=40){
          const inset=kind===0?5:2
          const grad=c.createLinearGradient(0,y+6,0,y+75)
          grad.addColorStop(0,choice(['#77929e','#68838e','#8297a2']))
          grad.addColorStop(0.7,choice(['#66818b','#90a1a5','#748691']))
          grad.addColorStop(1,'#526a75')
          c.fillStyle=grad;c.fillRect(x+inset,y+(kind===0?15:4),40-inset*2,kind===0?44:72)
          c.fillStyle='rgba(236,233,211,0.34)';c.fillRect(x+inset,y+(kind===0?15:4),38-inset*2,2)
          if(kind===0){c.fillStyle='#8a9699';c.fillRect(x+4,y+64,32,3)}
        }
        c.fillStyle=kind===0?'#d6d6c9':'#a1aaab';c.fillRect(0,y+77,240,3)
      }
    }
    for(let i=0;i<1400;i++){
      c.fillStyle='rgba(38,52,55,0.06)'
      c.fillRect(random()*240,random()*160,random()*2+1,random()*6+1)
    }
    return metreTexture(map(c,true),kind===2?[8,6]:[14,8])
  }
  const residential=facade(0), offices=facade(1), cladding=facade(2)
  const joints=0x687370, pavement=0xb9b7a9, charcoal=0x39484b
  const ochre=0xd9a735, ivory=0xe7e5d2, truss=0xd5a44a
  const collisionGrid=new Map(),cellWidth=48
  function solid(x,z,w,d,height,minY=0,round=false) {
    const item={x,z,hw:w*.5,hd:d*.5,height,minY,round}
    for(let i=Math.floor((x-w/2)/cellWidth);i<=Math.floor((x+w/2)/cellWidth);i++){
      for(let j=Math.floor((z-d/2)/cellWidth);j<=Math.floor((z+d/2)/cellWidth);j++){
        const key=i+','+j
        if(!collisionGrid.has(key))collisionGrid.set(key,[])
        collisionGrid.get(key).push(item)
      }
    }
  }
  function blocks(x,z,radius=2,y=0,clearance=6) {
    if(Math.abs(x)+radius>bounds||Math.abs(z)+radius>bounds)return true
    for(let i=Math.floor((x-radius)/cellWidth);i<=Math.floor((x+radius)/cellWidth);i++){
      for(let j=Math.floor((z-radius)/cellWidth);j<=Math.floor((z+radius)/cellWidth);j++){
        for(const it of collisionGrid.get(i+','+j)||[]){
          if(y>=it.height||y+clearance<it.minY)continue
          if(it.round){
            if((x-it.x)**2+(z-it.z)**2<(radius+it.hw)**2)return true
          }else{
            const dx=Math.max(Math.abs(x-it.x)-it.hw,0),dz=Math.max(Math.abs(z-it.z)-it.hd,0)
            if(dx*dx+dz*dz<=radius*radius)return true
          }
        }
      }
    }
    return false
  }
  function heightAt(x,z) {
    if(Math.abs(x)>9||z< -24||z>11)return 0
    return z<=6?2:2*(11-z)/5
  }
  // Soft contact at foundations, without a shadow pass across the entire kilometre.
  const shadeCanvas=canvas(96)
  const shadeGradient=shadeCanvas.createRadialGradient(48,48,9,48,48,48)
  shadeGradient.addColorStop(0,'rgba(28,35,35,0.3)');shadeGradient.addColorStop(.65,'rgba(28,35,35,0.19)');shadeGradient.addColorStop(1,'rgba(28,35,35,0)')
  shadeCanvas.fillStyle=shadeGradient;shadeCanvas.fillRect(0,0,96,96)
  const contactMaterial=new THREE.MeshBasicMaterial({map:map(shadeCanvas),transparent:true,depthWrite:false})
  function contact(x,z,w,d,y=.046) {shape(plane,contactMaterial,neutral,x,y,z,w,d,1,-Math.PI/2)}
  // Low continuous ground; overlays are all separated in elevation.
  box(terrain,0x939d87,0,-.35,0,1780,.55,1780)
  const routes=[-470,-245,0,245,470]
  function roadRect(x,z,w,d){box(road,0xcbd0cb,x,w>d?-.010:-.005,z,w,.072,d)}
  for(const n of routes) {
    roadRect(n,0,24,1244);roadRect(0,n,1244,24)
    for(const side of [-1,1]){
      box(paint,0xd1cdab,n+side*10.35,.037,0,.15,.020,1228)
      box(paint,0xd1cdab,0,.037,n+side*10.35,1228,.020,.15)
    }
    for(let p=-597;p<610;p+=14){
      if(routes.some(k=>Math.abs(p-k)<17))continue
      box(paint,0xd5caa7,n,.039,p,.19,.023,5.1)
      box(paint,0xd5caa7,p,.039,n,5.1,.023,.19)
    }
  }
  // Strip pedestrian crossings at the signalised urban intersections.
  for(const x of [0,245,470])for(const z of [-245,0,245]){
    if(x===0&&z===0)continue
    for(const side of [-1,1])for(let t=-8;t<=8;t+=3.1) {
      box(paint,0xd6d4be,x+t,.041,z+side*13,1.2,.03,3)
      box(paint,0xd6d4be,x+side*13,.042,z+t,3,.03,1.2)
    }
  }
  function sign(words,x,y,z,w,h,ground=false,ry=0,background='#34464e') {
    const lines=words.split('|'), c=canvas(512,128)
    c.fillStyle=background;c.fillRect(0,0,512,128)
    c.fillStyle='#d4ac58';c.fillRect(0,0,11,128)
    c.fillStyle='#eee9cf';c.textAlign='left';c.textBaseline='middle'
    if(lines.length===1){c.font='bold 71px Arial, sans-serif';c.fillText(lines[0],25,69,467)}
    else{c.font='bold 56px Arial, sans-serif';c.fillText(lines[0],24,52,467);c.font='bold 21px monospace';c.fillStyle='#c0d0cc';c.fillText(lines[1],26,100,463)}
    const mat=new THREE.MeshStandardMaterial({map:map(c),roughness:.87,metalness:.08,side:THREE.DoubleSide})
    mesh(new THREE.PlaneGeometry(w,h),mat,x,y,z,ground?-Math.PI/2:0,ry)
  }
  function yardLine(x,z,w,d,shade=0xe3ba50,y=.076){box(paint,shade,x,y,z,w,.017,d)}
  // The open launch compound is raised only a few centimetres above its approach roads.
  box(slab,0xb6b6a7,0,.016,-13,186,.085,173)
  for(const lane of [-47,47]) {
    yardLine(lane,-13,.24,160)
    yardLine(lane+Math.sign(lane)*.54,-13,.09,160,ivory)
    for(let n=-87;n<64;n+=7.5)yardLine(lane-Math.sign(lane)*.6,n,1.1,.16)
  }
  for(const x of [-15.5,15.5]) {
    yardLine(x,-9,.23,44)
    for(const z of [-31,13])yardLine(x-Math.sign(x)*2,z,4,.22)
  }
  // Segmented perimeter corners, cable trays and the launch berth's painted clearance envelope.
  for(const side of [-1,1]) {
    for(let z=-69;z<49;z+=3.1) {
      shape(cube,paint,ochre,side*31,.079,z,.57,.024,1.5,0,side*.61)
    }
    yardLine(side*30.28,-10,.07,122)
    box(steel,joints,side*27.1,.069,-13,.5,.014,128)
    for(let z=-74;z<51;z+=1.35) box(steel,0x929894,side*27.1,.08,z,.46,.018,.13)
  }
  sign('07 / LAUNCH',-23,.092,18,10,2.5,true,0,'#827e66')
  // Erecting transporter: warm sand and orange chassis, recessed deck and eight paired bogies.
  contact(0,-9,24,41,.09)
  box(steel,0x715f50,0,.91,-9,17.1,1.26,29.1)
  box(body,0xc4925b,0,1.43,-9,18,.68,30)
  box(slab,0xae9571,0,1.845,-9,17.5,.31,29.8)
  for(const side of [-1,1]){
    box(steel,0xc0713f,side*8.67,1.55,-9,.52,.56,29.6)
    box(steel,0x6d6c60,side*7.82,1.96,-9,.38,.12,29.4)
    for(let z=-22;z<6;z+=4.35){
      shape(cylinder,rubber,neutral,side*8.35,.63,z,1.2,.87,1.2,0,0,Math.PI/2)
      shape(cylinder,steel,0x9c9080,side*8.81,.63,z,.64,.12,.64,0,0,Math.PI/2)
      box(paint,0xd8c88a,side*8.96,1.62,z,.04,.17,1.46)
    }
    for(const z of [-22.4,4.2]) {
      box(steel,charcoal,side*8.34,.48,z,1.13,.83,1.48)
      box(steel,0xb7a588,side*8.34,.13,z,1.44,.24,1.68)
    }
  }
  for(let z=-23;z<6;z+=2)box(steel,0xa89574,0,2.009,z,14.65,.017,.036)
  // A wedge reaches the road without a step. Its exact slope is shared by heightAt().
  const rampGeo=new THREE.BufferGeometry()
  rampGeo.setAttribute('position',new THREE.Float32BufferAttribute([-9,2,6,9,2,6,9,0,11,-9,0,11,-9,0,6,9,0,6],3))
  rampGeo.setIndex([0,2,1,0,3,2,0,4,3,1,2,5,0,1,5,0,5,4])
  rampGeo.computeVertexNormals()
  mesh(rampGeo,color(0xb6a080),0,0,0)
  for(const x of [-8.1,8.1]) beam(steel,0xd5a665,[x,2.035,6],[x,.046,11],.17,.17)
  const mapFootprints=[], roofGrid=new Map()
  function footprint(x,z,w,d,kind){mapFootprints.push({x,z,w,d,kind})}
  function roof(x,z,w,d,y) {
    const area={x,z,w,d,y}
    for(let i=Math.floor((x-w/2)/cellWidth);i<=Math.floor((x+w/2)/cellWidth);i++)for(let j=Math.floor((z-d/2)/cellWidth);j<=Math.floor((z+d/2)/cellWidth);j++){
      const key=i+','+j
      if(!roofGrid.has(key))roofGrid.set(key,[])
      roofGrid.get(key).push(area)
    }
  }
  function landingAt(x,z,ceiling=Infinity) {
    const deck=heightAt(x,z)
    let elevation=deck<=ceiling+.001?deck:0
    for(const area of roofGrid.get(Math.floor(x/cellWidth)+','+Math.floor(z/cellWidth))||[]) {
      if(Math.abs(x-area.x)<=area.w/2&&Math.abs(z-area.z)<=area.d/2&&area.y<=ceiling+.001)elevation=Math.max(elevation,area.y)
    }
    return elevation
  }
  function crate(x,z,w,d,h,y=0,tint=0xb87958) {
    box(cladding,tint,x,y+h/2,z,w,h,d)
    box(steel,0x7b7770,x,y+h-.10,z,w+.15,.27,d+.15)
    for(const s of [-1,1]){
      box(steel,tint,x+s*(w/2-.15),y+h/2,z+d/2+.04,.18,h,.12)
      box(steel,0xa6a091,x+s*.52,y+h*.5,z+d/2+.09,.075,h*.78,.13)
    }
    solid(x,z,w,d,y+h,y);footprint(x,z,w,d,'cargo');roof(x,z,w,d,y+h)
    if(y===0)contact(x,z,w*1.35,d*1.3)
  }
  function crane(x,z,h,reach,direction=1) {
    const s=direction,mast=3.9,span=reach+11
    box(slab,0xbcb9a8,x,.48,z,8.5,.96,8.5)
    for(const a of [-1,1])for(const b of [-1,1])box(steel,truss,x+a*mast/2,h/2,z+b*mast/2,.45,h,.45)
    for(let y=1;y<h-3;y+=5.1) {
      for(const side of [-1,1]){
        beam(steel,truss,[x-mast/2,y,z+side*mast/2],[x+mast/2,y+5.1,z+side*mast/2],.22)
        beam(steel,truss,[x+side*mast/2,y,z-mast/2],[x+side*mast/2,y+5.1,z+mast/2],.22)
      }
    }
    box(steel,0x4a5b5a,x,h+.2,z,6.2,1.4,5.6)
    const center=x+s*(reach-11)/2
    for(const side of [-1,1]){
      box(steel,truss,center,h+1,z+side*1.1,span,.47,.40)
      box(steel,truss,center,h+3.62,z+side*1.1,span,.35,.35)
      for(let a=-11;a<reach-2;a+=4.6)beam(steel,truss,[x+a*s,h+1,z+side*1.1],[x+(a+4.5)*s,h+3.62,z+side*1.1],.24)
    }
    beam(steel,truss,[x-3*s,h+2.8,z],[x-1*s,h+10.4,z],.47)
    beam(steel,truss,[x+4*s,h+3,z],[x-1*s,h+10.4,z],.47)
    for(const a of [-10,reach*.64])beam(steel,0x605f53,[x-1*s,h+10,z],[x+a*s,h+3.8,z],.105)
    box(body,0xa7a392,x-s*8.22,h+2.2,z,5.1,3.3,4.6)
    box(body,0xd8b063,x+s*2.64,h+1.72,z+2.12,2.9,3.05,2.1)
    box(blueGlass,neutral,x+s*2.67,h+1.93,z+3.21,2.54,1.66,.08)
    const hoist=x+s*reach*.72,hook=h*.61
    box(steel,charcoal,hoist,h+.77,z,1.42,.82,2.85)
    for(const off of [-.44,.44])beam(steel,charcoal,[hoist,h+.35,z+off],[hoist,hook,z+off],.08,.08,cylinder)
    box(steel,ochre,hoist,hook,z,1.1,1.45,1.27)
    solid(x,z,7,7,h)
    footprint(x,z,7,7,'crane')
    contact(x,z,15,15)
  }
  crane(-42,-37,43,40,1)
  crane(56,-62,36,30,-1)
  crate(-68,-40,8,14,5,0,0x9aaca2)
  crate(-72,-66,9,17,5.4,0,0xb38263)
  crate(-72,-66,9,17,5.4,5.5,0xb69a79)
  crate(70,-33,7.2,15,5.2,0,0x91a6a8)
  crate(69,31,8,16,4.9,0,0xc39669)
  function warehouse(x,z,w,d,h,accent=0x9b8269) {
    box(slab,pavement,x,.29,z,w+2,.58,d+2)
    box(cladding,0xabb4b0,x,h/2,z,w,h,d)
    box(body,0x8f9997,x,h-.18,z,w+.8,.75,d+.8)
    box(body,accent,x,h*.74,z,w+.23,h*.115,d+.23)
    const bays=Math.min(4,Math.max(1,Math.floor(w/12)))
    for(let i=0;i<bays;i++){
      const bx=x+(i-(bays-1)/2)*(w/bays)
      const doorWidth=Math.min(8.5,w*.73/bays)
      box(steel,charcoal,bx,h*.30,z+d/2+.11,doorWidth+.58,h*.62,.3)
      box(cladding,0x88948d,bx,h*.29,z+d/2+.31,doorWidth,h*.57,.17)
      box(lamp,neutral,bx,h*.63,z+d/2+.31,doorWidth*.53,.14,.2)
    }
    box(steel,0x82908e,x+w*.22,h+.7,z-d*.16,w*.25,1.4,d*.33)
    solid(x,z,w,d,h+.2);footprint(x,z,w,d,'warehouse');roof(x,z,w,d,h+.2)
    contact(x,z,w*1.3,d*1.36)
  }
  warehouse(-56,-92,38,16,14,0xaf7659)
  sign('MAINTENANCE|YARD 07 / SERVICE DEPOT',-57,10.8,-83.7,18,4.5)
  warehouse(66,-92,40,16,11.8,0x92956a)
  function cityBuilding(x,z,w,d,h,mode=0) {
    const tint=choice([0xe0dbcc,0xc5d0cc,0xcfc9b8,0xaebcbb,0xded7c3,0xc3c4b7])
    const shell=mode===1?offices:residential
    const baseH=Math.min(6.2,h*.22)
    box(slab,pavement,x,.28,z,w+4,.57,d+4)
    box(body,0xa3aaa3,x,baseH*.5,z,w+.84,baseH,d+.84)
    box(shell,tint,x,h*.5+baseH*.5,z,w,h-baseH,d)
    box(body,0xd9dacf,x,h+.25,z,w+.62,.5,d+.62)
    let highest=h+.5
    roof(x,z,w,d,highest)
    for (const split of [0.42,.75]){
      if(h<42&&split>.6)continue
      box(steel,mode===1?0x84989a:0xb4bab4,x,h*split,z,w+.28,.60,d+.28)
    }
    const rw=w*range(.38,.6),rd=d*range(.43,.63)
    const ph=mode===1&&h>45?range(5,16):range(1.6,4.5)
    box(mode===1?offices:cladding,tint,x,h+ph/2+.42,z,rw,ph,rd)
    box(steel,0x8c9692,x,h+ph+.49,z,rw+.46,.22,rd+.46)
    roof(x,z,rw,rd,h+ph+.61)
    solid(x,z,rw,rd,h+ph+.61,highest)
    if(h>64)beam(steel,0xacb5ac,[x,h+ph+.4,z],[x,h+ph+7.5,z],.21,.21,cylinder)
    const dz=z+d/2
    box(blueGlass,neutral,x,baseH*.42,dz+.5,Math.min(8,w*.55),baseH*.79,.15)
    box(steel,0x939d99,x,baseH*.88,dz+1,Math.min(9.5,w*.62),.36,3)
    solid(x,z,w,d,highest)
    footprint(x,z,w,d,'building');contact(x,z,w*1.45,d*1.45)
  }
  const treeHues=[0x718974,0x7e987b,0x93a380,0x768a6c]
  function tree(x,z,scale=1) {
    pod(body,0x6a6758,x,2.5*scale,z,.63*scale,5*scale)
    shape(leaves,foliage,choice(treeHues),x,5.7*scale,z,5.9*scale,5.8*scale,5.5*scale,0,range(-3,3))
    shape(leaves,foliage,choice(treeHues),x+.85*scale,7.1*scale,z-.25*scale,3.75*scale,3.9*scale,3.8*scale)
    contact(x+.67*scale,z+.6*scale,7.4*scale,6.55*scale)
  }
  function streetLamp(x,z,dir=1) {
    beam(steel,0x758386,[x,.1,z],[x,8.65,z],.19,.19,cylinder)
    beam(steel,0x758386,[x,8.5,z],[x+dir*2.7,9.42,z],.18)
    box(steel,0x87918d,x+dir*2.85,9.40,z,1.76,.35,.68)
    box(lamp,neutral,x+dir*2.85,9.18,z,1.29,.08,.47)
  }
  for(const x of [-245,0,245,470])for(let z=-547;z<565;z+=71){
    if(routes.some(n=>Math.abs(z-n)<18))continue
    const dir=Math.round(z)%2===0?1:-1
    streetLamp(x-dir*14.4,z,dir)
  }
  for(const x of [-38,38])for(const z of [-72,39]){
    const h=17.5
    beam(steel,0x7b898b,[x,0,z],[x,h,z],.49,.49,cylinder)
    box(steel,charcoal,x,h,z,3.7,.62,.79)
    for(const side of [-1,1])box(lamp,neutral,x+side*.9,h-.28,z+.35,.88,.36,.25)
    solid(x,z,1.0,1.0,h)
  }
  const ringEdges=[-610,...routes,610]
  const cargoTints=[0x9aaac0,0xaa7959,0xbca679,0x89a298,0xabaca1,0xb7896c]
  function awayFromArteries(n,width){
    return routes.every(c=>Math.abs(c-n)>width/2+15)
  }
  // Blocks share a road grid but each district has its own footprint and building profile.
  for(let ix=0;ix<ringEdges.length-1;ix++)for(let iz=0;iz<ringEdges.length-1;iz++){
    const x0=ringEdges[ix],x1=ringEdges[ix+1],z0=ringEdges[iz],z1=ringEdges[iz+1]
    const mx=(x0+x1)/2,mz=(z0+z1)/2
    const spanX=x1-x0,spanZ=z1-z0
    const town=mx>0&&mx<470&&mz>-355&&mz<360
    const industry=mz< -355||(mx< -115&&mz<405)
    if(town||industry){
      const districtTint=town?choice([0xbec1b2,0xb5bbad,0xb6bdb2]):choice([0xa9afa1,0xb2aea0,0xb4b3a2])
      box(slab,districtTint,mx,-.066,mz,spanX-24,.075,spanZ-24)
      if(town){
        // Paved pedestrian walks and their concrete curbs parallel each avenue.
        for(const side of [-1,1]){
          box(body,0xb7b9aa,mx+side*(spanX*.5-14),.045,mz,3.4,.16,spanZ-34)
          box(body,0xb7b9aa,mx,.045,mz+side*(spanZ*.5-14),spanX-34,.16,3.4)
        }
      }
    }
    roadRect(mx,mz,8,spanZ-22);roadRect(mx,mz,spanX-22,8)
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=mx+sx*spanX*.237+range(-3,3),z=mz+sz*spanZ*.239+range(-3,3)
      if(Math.abs(x)<105&&Math.abs(z)<114)continue
      const w=Math.min(range(20,40),spanX*.25),d=Math.min(range(22,42),spanZ*.25)
      if(!awayFromArteries(x,w+4)||!awayFromArteries(z,d+4))continue
      if(z< -354){
        if(Math.abs(x)<122&&z< -385)continue
        if(random()<.76)warehouse(x,z,w*1.19,d,range(11,24),0xb59870)
        else{crate(x,z,w*.6,d*.71,6,0,choice(cargoTints));crate(x,z,w*.6,d*.71,6,6.2,choice(cargoTints))}
      }else if(x< -125&&z<165&&z> -352){
        if(x< -440||z< -165)warehouse(x,z,w*1.12,d,range(11,23),0x849794)
      }else if(x< -70&&z>115&&z<390){
        if(random()<.48)warehouse(x,z,w*1.24,d,range(12,18),0xac8464)
        else for(const off of [-1,1]){
          const cx=x+off*8.1
          crate(cx,z,9.4,17,5.3,0,choice(cargoTints))
          if(random()>.3)crate(cx,z,9.4,17,5.3,5.35,choice(cargoTints))
        }
      }else if((x>68&&x<445&&z<125&&z> -255)||(x>42&&x<290&&z>100&&z<335)){
        const civic=x>77&&x<400&&z<38&&z> -220
        const height=civic?range(49,110):range(24,59)
        cityBuilding(x,z,w,d,height,civic?1:0)
        if(random()>.3)tree(x-w*.4,z+d*.67,range(.75,1.28))
      }else if(z>335&&Math.abs(x)<435){
        if(random()>.65)cityBuilding(x,z,w,d,range(13,31))
        else for(let n=0;n<5;n++)tree(x+range(-12,12),z+range(-11,11),range(.83,1.49))
      }else if(random()<.49){
        cityBuilding(x,z,w,d,range(15,56),random()>.74?1:0)
      }else{
        warehouse(x,z,w,d,range(11,21),choice([0xa18873,0x97a099,0xc49f73]))
      }
    }
  }
  // West utility sector: concrete hyperboloid cooling towers with separate elevated basins.
  const coolingProfile=[[0,.1],[.53,.1],[.57,.17],[.51,.28],[.43,.51],[.4,.68],[.45,.92],[.48,1.0]]
  const coolingGeo=new THREE.LatheGeometry(coolingProfile.map(p=>new THREE.Vector2(p[0],p[1])),28)
  for(const [x,z,diam,h] of [[-315,-73,36,57],[-363,-73,38,61],[-315,78,31,47]]) {
    pod(body,0xb2b0a0,x,1.2,z,diam*1.19,2.4)
    for(let n=0;n<12;n++){
      const a=n*Math.PI/6,b=a+.16
      beam(body,0xb5b2a3,[x+Math.sin(a)*diam*.46,2,z+Math.cos(a)*diam*.46],[x+Math.sin(b)*diam*.49,h*.17,z+Math.cos(b)*diam*.49],.78)
    }
    shape(coolingGeo,body,0xcbcab5,x,0,z,diam,h,diam)
    pod(steel,0x6c7774,x,h-.51,z,diam*.935,.75)
    const geo=new THREE.TorusGeometry(.477,.011,5,40)
    shape(geo,body,0xb7b9ac,x,h,z,diam,diam,diam,-Math.PI/2)
    solid(x,z,diam*1.06,diam*1.06,h,0,true);footprint(x,z,diam,diam,'power');contact(x,z,diam*1.55,diam*1.48)
  }
  for(const [x,z,h] of [[-183,-84,62],[-201,-84,74],[-182,49,51]]) {
    pod(body,0xb8afa0,x,h/2,z,5.5,h)
    for(let k=0;k<3;k++)pod(body,0xb77f61,x,h-4-k*8.5,z,5.58,3.3)
    pod(steel,charcoal,x,h+.05,z,5.04,.17)
    solid(x,z,5.5,5.5,h,0,true);footprint(x,z,5.5,5.5,'power')
  }
  warehouse(-194,80,48,37,17,0x8b9e93)
  sign('ENERGY WORKS|SIDE 3 • DISTRICT W2',-194,12.8,98.78,21,5.2)
  for(const [x,z] of [[-358,69],[-387,72],[-381,101],[-295,-144]]){
    pod(body,0xc6c5b0,x,6.5,z,21,13)
    shape(sphere,steel,0xbec2b5,x,13.1,z,20.9,3.6,20.9)
    for(const y of [1,6.7,12.2])pod(steel,0x8b9995,x,y,z,21.22,.21)
    solid(x,z,21,21,14.8,0,true);footprint(x,z,21,21,'power')
    contact(x,z,30,29)
  }
  // Orbital harbour's two gantries leave the north/south corridor open at ground level.
  for(const [z,h] of [[-407,63],[-523,75]]){
    for(const side of [-1,1]){
      const x=side*48
      box(slab,pavement,x,1.16,z,17,2.32,22)
      box(cladding,0xafb6ab,x,h*.5,z,9.3,h,12.5)
      box(steel,0x75898b,x+side*3.05,h*.55,z,4.8,h*1.04,14.2)
      box(body,0xbd8d62,x,h*.68,z,10.6,7.2,13.1)
      beam(steel,0x83938e,[x,h*.59,z],[side*31,h-1,z],2.7)
      solid(x,z,11,14,h);footprint(x,z,11,14,'harbour')
    }
    box(body,0xbcc2b7,0,h,z,104,4.6,9.8)
    box(steel,0x9c8b6e,0,h-2.6,z,98,1.1,8.2)
    for(let a=-43;a<45;a+=10.6){
      beam(steel,0x8b9896,[a,h+1,z],[a+6,h+7,z],.9)
      beam(steel,0x8b9896,[a+6,h+7,z],[a+10.5,h+1,z],.9)
    }
    box(steel,0xa9b1a8,0,h+7.1,z,99,.94,1.2)
    solid(0,z,100,10,h+7,h-3)
  }
  sign('ORBITAL TERMINAL|COLONY PORT AUTHORITY',0,62.9,-401.98,39,5.5)
  for(const sx of [-1,1])for(const z of [-396,-548])crane(sx*92,z,41,25,-sx)
  // Habitation terraces and the civic tower are visible over the surrounding street blocks.
  cityBuilding(353,-111,35,36,132,1)
  box(body,0xbfc1b1,353,139,-111,18,13,17)
  roof(353,-111,18,17,145.5)
  solid(353,-111,18,17,145.5,132.5)
  beam(steel,0xb4b7ac,[353,144.7,-111],[353,167,-111],.72,.72,cylinder)
  for(const u of [-1,1]) {
    const x=u*65
    shape(sphere,blueGlass,neutral,x,0,462+u*43,37,18,50)
    for(let n=-1;n<=1;n++)box(steel,0xbed0bf,x+n*7.4,4.2,462+u*43,.47,7.1,40)
    solid(x,462+u*43,33,44,9.1)
    footprint(x,462+u*43,33,44,'garden')
  }
  // The far-side service spines curve up the colony wall. They remain well outside playable space.
  const habitatMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})
  const verts=[],hues=[]
  function bandQuad(a,b,c,d,tint) {
    const col=new THREE.Color(tint)
    for(const pt of [a,b,d,b,c,d]){verts.push(...pt);hues.push(col.r,col.g,col.b)}
  }
  const R=880,YC=880
  function arcPoint(theta,z,r=R) {return [r*Math.sin(theta),YC-r*Math.cos(theta),z]}
  for(const z of [-1460,-980,-535,505,985,1460]) {
    for(let n=0;n<74;n++) {
      const a=.66+n*(Math.PI*2-1.32)/74,b=.66+(n+1)*(Math.PI*2-1.32)/74
      const w=13
      bandQuad(arcPoint(a,z-w),arcPoint(b,z-w),arcPoint(b,z+w),arcPoint(a,z+w),0xabc0bd)
      bandQuad(arcPoint(a,z-w,R-6),arcPoint(b,z-w,R-6),arcPoint(b,z-w),arcPoint(a,z-w),0x839c9e)
      bandQuad(arcPoint(a,z+w),arcPoint(b,z+w),arcPoint(b,z+w,R+5),arcPoint(a,z+w,R+5),0xcbd5c9)
    }
  }
  // Broad living strips rise toward either horizon; the central skylight remains open.
  const strata=[.79,.995,1.19,1.45,4.84,5.09,5.29,5.49]
  for(const start of strata){
    const width=.075
    for(let n=0;n<5;n++)for(let p=-8;p<8;p++){
      const a=start+n*width/5,b=start+(n+1)*width/5
      const z0=p*155,z1=z0+155
      const tint=choice([0x9fada0,0xacbbaa,0xaab6aa,0xb9c5b8,0x96aead])
      bandQuad(arcPoint(a,z0,R+8),arcPoint(b,z0,R+8),arcPoint(b,z1,R+8),arcPoint(a,z1,R+8),tint)
    }
  }
  // High axial members are narrower than the habitat ribs.
  for(const a of [2.36,3.88]){
    for(const offset of [-.009,.009]) {
      bandQuad(arcPoint(a+offset-.0018,-1580),arcPoint(a+offset+.0018,-1580),arcPoint(a+offset+.0018,1580),arcPoint(a+offset-.0018,1580),0xc4cbbd)
    }
  }
  const habitatGeo=new THREE.BufferGeometry()
  habitatGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3))
  habitatGeo.setAttribute('color',new THREE.Float32BufferAttribute(hues,3))
  mesh(habitatGeo,habitatMat,0,0,0)
  // Distant districts continue around the habitable strip, providing a skyline in every direction.
  for(let n=0;n<135;n++){
    const angle=n*2.39996, r=range(745,880), x=Math.cos(angle)*r,z=Math.sin(angle)*r
    if(Math.abs(x)<622&&Math.abs(z)<622)continue
    const h=range(20,83),w=range(16,40),d=range(20,40)
    box(cladding,choice([0xc2ccbc,0xb1bdb4,0xbac3ba,0xc3c6b4]),x,h/2,z,w,h,d)
    if(n%4===0)box(steel,0xb1b6a8,x,h+2.3,z,w*.6,4.6,d*.72)
  }
  // Limit each repeated material/geometry pair to one draw, irrespective of the number of districts.
  for(const {geo,mat,matrices,colors} of batches.values()) {
    const instances=new THREE.InstancedMesh(geo,mat,matrices.length)
    for(let i=0;i<matrices.length;i++){
      instances.setMatrixAt(i,matrices[i])
      instances.setColorAt(i,colors[i])
    }
    instances.instanceMatrix.needsUpdate=true;instances.instanceColor.needsUpdate=true
    instances.receiveShadow=mat!==contactMaterial
    if(mat===contactMaterial)instances.renderOrder=1
    root.add(instances)
  }
  return {heightAt,landingAt,blocks,zones,bounds,mapFootprints,group:root}
}
