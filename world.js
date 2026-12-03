/** One continuous, metre-scale settlement inside the Side 3 cylinder. */
export function createWorld(THREE, scene, colonyNumber=3) {
  const bounds = 610
  const zones = [
    {name:'제7 발진장',x:0,z:0}, {name:'상업 지구',x:245,z:0},
    {name:'궤도 항만',x:0,z:-470}, {name:'발전 단지',x:-245,z:0},
    {name:'거주 구역',x:245,z:245}, {name:'화물 터미널',x:-245,z:245},
    {name:'북부 정비창',x:245,z:-245}, {name:'남부 녹지',x:0,z:470}
  ]
  const root=new THREE.Group()
  root.name='Side '+colonyNumber+' colony'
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
  const lamp=new THREE.MeshBasicMaterial({color:0xffe9bc,toneMapped:false})
  const blueGlass=color(0x648d9f,0.32,0.38)
  blueGlass.emissive.setHex(0x192c38)
  const cube=new THREE.BoxGeometry(1,1,1)
  const cylinder=new THREE.CylinderGeometry(0.5,0.5,1,16)
  const sphere=new THREE.SphereGeometry(0.5,14,8)
  const plane=new THREE.PlaneGeometry(1,1)
  const batches=new Map(), colorCache=new Map(), marker=new THREE.Object3D()
  const axis=new THREE.Vector3(0,1,0),vec=new THREE.Vector3()
  const neutral=0xffffff
  function instance(geo,mat,tint) {
    const casts=mat!==paint&&mat!==lamp&&mat!==terrain&&geo!==plane&&marker.position.y>.36&&marker.scale.y>.19
    const key=geo.uuid+mat.uuid+(casts?'s':'')
    if(!batches.has(key)) batches.set(key,{geo,mat,casts,matrices:[],colors:[]})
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
  // Seeded, seamless value noise supplies weathering at aggregate and metre scales.
  function noiseField(n) {
    const values=new Float32Array(n*n)
    for(let i=0;i<values.length;i++)values[i]=random()
    // Cache horizontal interpolation coordinates, and interpolate the two lattice rows once per scanline.
    // The arithmetic order and number of seeded samples match the original point sampler exactly.
    return (width,xScale,yScale=xScale)=>{
      const left=new Uint16Array(width),right=new Uint16Array(width),blend=new Float64Array(width)
      const scan=new Float64Array(width),nodes=new Float64Array(n)
      for(let x=0;x<width;x++){
        const col=(x/xScale%n+n)%n,i=Math.floor(col),u=col-i
        left[x]=i;right[x]=(i+1)%n;blend[x]=u*u*(3-2*u)
      }
      return y=>{
        const row=(y/yScale%n+n)%n,j=Math.floor(row),v=row-j,w=v*v*(3-2*v)
        const low=j*n,high=((j+1)%n)*n
        for(let i=0;i<n;i++)nodes[i]=values[low+i]*(1-w)+values[high+i]*w
        for(let x=0;x<width;x++)scan[x]=nodes[left[x]]*(1-blend[x])+nodes[right[x]]*blend[x]
        return scan
      }
    }
  }
  function groundTile(asphalt) {
    const size=512,c=canvas(size),pixels=c.createImageData(size,size),field=noiseField(32)
    const broadRow=field(size,64),mottleRow=field(size,16),base=asphalt?88:182
    for(let y=0;y<size;y++){
      const broad=broadRow(y),mottle=mottleRow(y)
      for(let x=0;x<size;x++){
        const i=(y*size+x)*4
        const v=base+(broad[x]-.5)*(asphalt?20:28)+(mottle[x]-.5)*13+(random()-.5)*(asphalt?26:16)
        pixels.data[i]=v;pixels.data[i+1]=v+(asphalt?5:1);pixels.data[i+2]=v+(asphalt?7:-1);pixels.data[i+3]=255
      }
    }
    c.putImageData(pixels,0,0)
    if(!asphalt) {
      c.strokeStyle='rgba(83,84,78,.68)';c.lineWidth=2;c.strokeRect(.5,.5,511,511)
      c.strokeStyle='rgba(247,245,230,.53)';c.lineWidth=1;c.strokeRect(2.2,2.2,508,508)
      for(const y of [7,504])for(const x of [7,504]){
        c.fillStyle='rgba(90,91,86,.52)';c.beginPath();c.arc(x,y,1.4,0,Math.PI*2);c.fill()
      }
      for(let i=0;i<8;i++){
        const x=range(0,512),y=range(0,512),r=range(10,76)
        const g=c.createRadialGradient(x,y,0,x,y,r)
        g.addColorStop(0,'rgba(67,71,64,.07)');g.addColorStop(1,'rgba(67,71,64,0)')
        c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
      }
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
  box(slab,0xa3a696,0,.016,-13,186,.085,173)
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
  // Bolt-on service panels, traverse rails and removable machinery covers on the actual carrier deck.
  const deckCanvas=canvas(900,1500),plateNoise=noiseField(48)
  const deckPixels=deckCanvas.createImageData(900,1500)
  const broadPlateRow=plateNoise(900,85),finePlateRow=plateNoise(900,12)
  for(let y=0;y<1500;y++){
    const broad=broadPlateRow(y),fine=finePlateRow(y)
    for(let x=0;x<900;x++){
      const i=(y*900+x)*4,faded=broad[x]*16+fine[x]*9+(random()-.5)*9
      deckPixels.data[i]=113+faded;deckPixels.data[i+1]=112+faded;deckPixels.data[i+2]=99+faded;deckPixels.data[i+3]=255
    }
  }
  deckCanvas.putImageData(deckPixels,0,0)
  function deckPlate(x,y,w,h,grille=false) {
    deckCanvas.fillStyle='rgba(21,29,29,.72)';deckCanvas.fillRect(x,y,w,h)
    const fill=deckCanvas.createLinearGradient(x,y,x+w,y+h)
    fill.addColorStop(0,'#a1a095');fill.addColorStop(.46,'#898b82');fill.addColorStop(1,'#797d75')
    deckCanvas.fillStyle=fill;deckCanvas.fillRect(x+3,y+3,w-6,h-6)
    deckCanvas.strokeStyle='rgba(215,215,193,.55)';deckCanvas.lineWidth=2
    deckCanvas.strokeRect(x+5,y+5,w-10,h-10)
    if(grille){
      for(let j=y+15;j<y+h-13;j+=8){
        deckCanvas.fillStyle='#555f5c';deckCanvas.fillRect(x+16,j,w-32,4)
        deckCanvas.fillStyle='#a5a99b';deckCanvas.fillRect(x+16,j+4,w-32,1.8)
      }
    }
    for(const dx of [11,w-11])for(const dy of [11,h-11]){
      deckCanvas.fillStyle='#66695d';deckCanvas.beginPath();deckCanvas.arc(x+dx,y+dy,3.5,0,Math.PI*2);deckCanvas.fill()
      deckCanvas.fillStyle='#b2b3a0';deckCanvas.fillRect(x+dx-1.6,y+dy-2.1,2.6,1.2)
    }
  }
  for(let r=0;r<8;r++){
    for(const x of [47,684])deckPlate(x,36+r*181,169,165,r%3===1)
    for(const x of [240,460])deckPlate(x,36+r*181,198,165)
  }
  for(const x of [15,859]){
    deckCanvas.save();deckCanvas.beginPath();deckCanvas.rect(x,18,26,1462);deckCanvas.clip()
    deckCanvas.fillStyle='#6c6551';deckCanvas.fillRect(x,18,26,1462)
    deckCanvas.fillStyle='#c9a85b'
    for(let y=-24;y<1500;y+=47){
      deckCanvas.beginPath();deckCanvas.moveTo(x,y+19);deckCanvas.lineTo(x+27,y-8);deckCanvas.lineTo(x+27,y+12);deckCanvas.lineTo(x,y+39);deckCanvas.fill()
    }
    deckCanvas.restore()
  }
  for(let i=0;i<4200;i++){
    const x=range(1,898),y=range(1,1498)
    deckCanvas.fillStyle=i%3?'rgba(39,47,47,.16)':'rgba(224,225,209,.22)'
    deckCanvas.fillRect(x,y,range(.4,5),range(.5,2))
  }
  deckCanvas.save();deckCanvas.translate(789,1350);deckCanvas.rotate(-Math.PI/2)
  deckCanvas.fillStyle='#cfc9af';deckCanvas.font='bold 27px monospace';deckCanvas.fillText('E.F.S.F.  07',0,0);deckCanvas.restore()
  const deckMat=new THREE.MeshStandardMaterial({map:map(deckCanvas),roughness:.8,metalness:.26})
  const deckSurface=mesh(new THREE.PlaneGeometry(17.54,29.8),deckMat,0,2.024,-9,-Math.PI/2)
  deckSurface.receiveShadow=true
  for(const side of [-1,1]){
    for(const z of [-20,-13.5,-7,0,4.1]){
      box(steel,0x586460,side*8.95,1.32,z, .22,.68,2.7)
      box(paint,0xb8aa7f,side*9.075,1.45,z,.045,.23,1.65)
      box(steel,0xd4c8a7,side*9.08,1.02,z,.07,.12,.42)
    }
    box(steel,charcoal,side*5.16,2.045,-8.4,.29,.06,28.2)
    box(steel,0xb9b9a8,side*5.16,2.085,-8.4,.083,.035,28.1)
    for(const z of [-20,-11.4,-2.8,4.5]){
      box(steel,0x5e6865,side*6.82,2.07,z,.78,.10,.49)
      box(body,0xb5a476,side*6.82,2.13,z,.32,.09,.29)
    }
  }
  // Recessed outer service trench and tie-down markings around the laydown area.
  const apron=canvas(1024,1024)
  const asphaltTone=apron.createRadialGradient(520,470,110,520,470,630)
  asphaltTone.addColorStop(0,'rgba(45,47,44,.14)');asphaltTone.addColorStop(1,'rgba(45,47,44,0)')
  apron.fillStyle=asphaltTone;apron.fillRect(0,0,1024,1024)
  for(const lane of [167,212,801,843]){
    for(let n=0;n<25;n++){
      const x=lane+range(-10,10),y=range(0,380)
      const g=apron.createLinearGradient(x,y,x,900)
      g.addColorStop(0,'rgba(44,45,42,0)');g.addColorStop(.33,'rgba(44,45,42,.037)');g.addColorStop(.72,'rgba(44,45,42,.054)');g.addColorStop(1,'rgba(44,45,42,0)')
      apron.strokeStyle=g;apron.lineWidth=range(2,5);apron.beginPath();apron.moveTo(x,y);apron.bezierCurveTo(x-15,420,x+8,650,x+5,980);apron.stroke()
    }
  }
  const apronMat=new THREE.MeshBasicMaterial({map:map(apron),transparent:true,depthWrite:false})
  mesh(new THREE.PlaneGeometry(66,66),apronMat,0,.094,-8,-Math.PI/2)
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
    // North-light roof monitors and loading-door canopies give working sheds a toothed skyline.
    const count=Math.max(2,Math.floor(d/9))
    for(let row=0;row<count;row++){
      const rz=z+(row-(count-1)/2)*(d*.77/count)
      shape(cube,steel,0x9faeac,x,h+1.1,rz,w*.76,.42,3.85,-.33)
      shape(cube,blueGlass,neutral,x,h+1.56,rz+1.77,w*.75,1.60,.22)
    }
    box(steel,0x718184,x,h*.625,z+d*.5+1.55,w*.89,.34,3.15)
    for(const side of [-1,1]){
      beam(steel,0x919994,[x+side*w*.40,h*.49,z+d*.5],[x+side*w*.40,h*.61,z+d*.5+2.9],.2)
      box(steel,0x838b84,x+side*w*.47,h*.5,z+d*.5+.22,.22,h,.22)
    }
    solid(x,z,w,d,h+.2);footprint(x,z,w,d,'warehouse');roof(x,z,w,d,h+.2)
    contact(x,z,w*1.3,d*1.36)
  }
  warehouse(-56,-92,38,16,14,0xaf7659)
  sign('MAINTENANCE|YARD 07 / SERVICE DEPOT',-57,10.8,-83.7,18,4.5)
  warehouse(66,-92,40,16,11.8,0x92956a)
  // Flight-line control room. A dark continuous observation window sits above the service apron.
  const cx=-33,cz=-53
  box(slab,0xbcb9a8,cx,.35,cz,17,.7,14)
  for(const x of [cx-6.7,cx+6.7])for(const z of [cz-4.6,cz+4.6]){
    box(steel,0x5d6969,x,5.7,z,.82,11.4,.82)
    box(body,0xbeb89f,x,.48,z,1.78,.96,1.78)
  }
  box(cladding,0x8e9993,cx-2.4,3.7,cz,9.0,7.4,8)
  for(const side of [-1,1])beam(steel,0xa69a75,[cx+side*6.5,1.7,cz+4.35],[cx-side*6.2,9.1,cz+4.35],.32)
  box(steel,0x686f68,cx,9.38,cz,18,.75,14.6)
  box(body,0xc18a56,cx,10.53,cz,16.3,1.67,12.1)
  box(blueGlass,neutral,cx,12.42,cz,15.8,2.2,11.7)
  for(const side of [-1,1]){
    for(let n=-3;n<=3;n++)box(steel,0x56696d,cx+n*2.17,12.45,cz+side*5.92,.14,2.24,.13)
    for(let n=-2;n<=2;n++)box(steel,0x56696d,cx+side*7.96,12.45,cz+n*2.20,.14,2.24,.13)
  }
  box(body,0xd1ccae,cx,13.87,cz,17,.75,12.9)
  box(steel,0x7f8a81,cx-3.1,14.68,cz-1.5,5.8,.9,4.2)
  beam(steel,0x97a09a,[cx+4.1,14,cz-2],[cx+4.1,20.4,cz-2],.19,.19,cylinder)
  sign('07  FLIGHT LINE|LAUNCH CONTROL / SIDE '+colonyNumber,cx,10.51,cz+6.1,12.6,1.96)
  for(const sz of [-1,1]){
    const z=cz+sz*6.92
    box(steel,ochre,cx,10.66,z,17.6,.085,.085)
    box(steel,0x92968c,cx,10.18,z,17.6,.06,.06)
    for(let n=-4;n<5;n++)box(steel,0x818b86,cx+n*2,10.12,z,.07,1.1,.07)
  }
  solid(cx,cz,16.5,12.2,14.2);footprint(cx,cz,16.5,12.2,'warehouse');roof(cx,cz,16.7,12.5,14.24)
  // Ground support carts with cab glass, wheels, bumpers and a flexible power conduit.
  function tug(x,z,scale=1) {
    const s=scale
    box(steel,0x4c595a,x,.59*s,z,2.32*s,.67*s,4.55*s)
    box(body,0xc79951,x,1.04*s,z,2.38*s,.68*s,4.1*s)
    box(blueGlass,neutral,x,1.85*s,z-.7*s,1.84*s,1.4*s,1.33*s)
    box(body,0xd8cfac,x,2.59*s,z-.7*s,1.97*s,.17*s,1.46*s)
    box(steel,0x657071,x,1.45*s,z+1.02*s,2.16*s,.20*s,1.64*s)
    for(const side of [-1,1]){
      box(lamp,neutral,x+side*.76*s,1.15*s,z+2.08*s,.38*s,.21*s,.05*s)
      for(const wz of [-1.33,1.36]){
        shape(cylinder,rubber,neutral,x+side*1.10*s,.5*s,z+wz*s,.96*s,.37*s,.96*s,0,0,Math.PI/2)
        shape(cylinder,steel,0xa4a59a,x+side*1.30*s,.5*s,z+wz*s,.41*s,.06*s,.41*s,0,0,Math.PI/2)
      }
    }
    solid(x,z,2.4*s,4.5*s,2.7*s);contact(x,z,3.6*s,6*s,.097)
  }
  tug(-19.9,-18.4);tug(22,-31);tug(-41,23,1.15)
  box(cladding,0x9ca69b,-19.8,1.1,-24.6,2.8,1.57,3.4)
  box(body,0xc18a4f,-19.8,1.91,-24.6,2.9,.25,3.47)
  const hosePath=new THREE.CatmullRomCurve3([[-19.5,1,-23],[-20,.23,-21],[-21,.18,-17],[-20,.16,-14],[-16,.14,-15],[-13,.14,-18],[-11,.2,-19],[-9,1.2,-19]].map(p=>new THREE.Vector3(...p)))
  const hose=mesh(new THREE.TubeGeometry(hosePath,40,.098,6,false),rubber,0,0,0)
  hose.castShadow=true
  const cone=new THREE.ConeGeometry(.38,1.07,8)
  for(const [x,z] of [[-19,-31],[-24,-31],[21,-22],[24,-22],[-34,18],[-34,24]]){
    shape(cone,body,0xc66e41,x,.67,z,1,1,1)
    box(rubber,neutral,x,.1,z,.84,.18,.84)
    pod(paint,0xd9d9c4,x,.59,z,.45,.17)
  }
  // Gantry across the departure avenue, visible from the pilot's normal travel direction.
  for(const side of [-1,1]){
    const x=side*23.5
    box(slab,0xa9ab9b,x,1.25,64,4.8,2.5,5.7)
    for(const off of [-1.8,1.8])box(steel,0x718785,x,12.8,64+off,1.22,25.6,.8)
    for(let y=3;y<24;y+=4.5)beam(steel,0x9b9f8d,[x,y,62.5],[x,y+4.5,65.5],.44)
    box(steel,ochre,x,5.37,64,1.55,1.38,4.46)
    beam(steel,0x8c9e99,[x,19.5,64],[side*16.5,25.7,64],.81)
    solid(x,64,3.6,5.5,26.4);footprint(x,64,3.6,5.5,'crane')
  }
  for(const z of [62.2,65.8]){
    box(steel,0x9da598,0,25.4,z,49.1,.67,.63)
    box(steel,0x738986,0,28,z,49.1,.68,.68)
    for(let x=-23;x<23;x+=4.25)beam(steel,0x97a392,[x,25.7,z],[x+4.1,27.7,z],.28)
  }
  box(body,0x48626a,0,26.7,62.1,22,2.37,.38)
  sign('SIDE '+colonyNumber+'   /   TRANSIT',0,26.7,61.84,20,2.12,false,Math.PI)
  solid(0,64,47,4.3,28.4,25.0)
  // Eight-sided office plates have clipped corners, shallow reveals and a sheltered podium.
  function clippedPlate() {
    const p=[[-.39,-.5],[.39,-.5],[.5,-.39],[.5,.39],[.39,.5],[-.39,.5],[-.5,.39],[-.5,-.39]]
    const positions=[],normals=[],uv=[]
    function vertex(x,y,z,n,u,v){positions.push(x,y,z);normals.push(...n);uv.push(u,v)}
    for(let i=0;i<8;i++){
      const a=p[i],b=p[(i+1)%8],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=[dz/len,0,-dx/len]
      const c=[[a[0],-.5,a[1],0,0],[b[0],-.5,b[1],len,0],[b[0],.5,b[1],len,1],[a[0],.5,a[1],0,1]]
      for(const q of [0,2,1,0,3,2]){const [x,y,z,u,v]=c[q];vertex(x,y,z,n,u,v)}
      vertex(0,.5,0,[0,1,0],.5,.5);vertex(b[0],.5,b[1],[0,1,0],b[0]+.5,b[1]+.5);vertex(a[0],.5,a[1],[0,1,0],a[0]+.5,a[1]+.5)
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    return g
  }
  const cityPlate=clippedPlate()
  function cityBuilding(x,z,w,d,h,mode=0) {
    const tint=choice([0xe0dbcc,0xc5d0cc,0xcfc9b8,0xaebcbb,0xded7c3,0xc3c4b7])
    const shell=mode===1?offices:residential
    const baseH=Math.min(6.2,h*.22)
    box(slab,pavement,x,.28,z,w+4,.57,d+4)
    box(body,0xa3aaa3,x,baseH*.5,z,w+.84,baseH,d+.84)
    const plate=mode===1?cityPlate:cube
    shape(plate,shell,tint,x,h*.5+baseH*.5,z,w,h-baseH,d)
    shape(plate,body,0xd9dacf,x,h+.25,z,w+.62,.5,d+.62)
    const streetFace=z+d*.5
    const awningCol=mode===1?0x607a7d:0xa98970
    box(blueGlass,neutral,x,baseH*.44,streetFace+.51,w*.81,baseH*.65,.17)
    box(steel,awningCol,x,baseH*.79,streetFace+1.32,w*.89,.4,3.0)
    for(const side of [-1,1]){
      box(steel,0xb9bdac,x+side*w*.38,baseH*.39,streetFace+2.13,.29,baseH*.75,.29)
      if(mode===1){
        for(const off of [-.26,.26])box(steel,0xa6b6b3,x+side*w*.505,baseH+(h-baseH)*.5,z+off*d,.48,h-baseH,.35)
      }else{
        const storeys=Math.floor((h-baseH-3)/7.3)
        for(let j=1;j<=storeys;j++){
          const by=baseH+j*7.3
          box(steel,0xbbc2b9,x+side*w*.27,by,streetFace+.61,w*.31,.34,1.76)
          box(blueGlass,neutral,x+side*w*.27,by+.65,streetFace+1.45,w*.30,1.03,.10)
        }
      }
    }
    let highest=h+.5
    roof(x,z,w,d,highest)
    for (const split of [0.42,.75]){
      if(h<42&&split>.6)continue
      shape(plate,steel,mode===1?0x84989a:0xb4bab4,x,h*split,z,w+.28,.60,d+.28)
    }
    const rw=w*range(.38,.6),rd=d*range(.43,.63)
    const ph=mode===1&&h>45?range(5,16):range(1.6,4.5)
    if(mode===1){
      shape(cityPlate,offices,tint,x,h+ph/2+.42,z,rw,ph,rd)
      shape(cityPlate,steel,0x8c9692,x,h+ph+.49,z,rw+.46,.22,rd+.46)
      for(const sx of [-1,1]){
        shape(cityPlate,steel,0xb1b8ac,x+sx*w*.32,h+ph*.19,z,w*.13,ph*.39,d*.63)
      }
    }else{
      box(cladding,tint,x,h+ph/2+.42,z,rw,ph,rd)
      box(steel,0x8c9692,x,h+ph+.49,z,rw+.46,.22,rd+.46)
    }
    roof(x,z,rw,rd,h+ph+.61)
    solid(x,z,rw,rd,h+ph+.61,highest)
    if(h>64)beam(steel,0xacb5ac,[x,h+ph+.4,z],[x,h+ph+7.5,z],.21,.21,cylinder)
    const dz=z+d/2
    box(blueGlass,neutral,x,baseH*.42,dz+.5,Math.min(8,w*.55),baseH*.79,.15)
    box(steel,0x939d99,x,baseH*.88,dz+1,Math.min(9.5,w*.62),.36,3)
    solid(x,z,w,d,highest)
    footprint(x,z,w,d,'building');contact(x,z,w*1.45,d*1.45)
  }
  // Crossed crown cards carry individual leaf silhouettes. Irregular branch tips remain
  // visible between the foliage, and each tree uses only a handful of triangles per card.
  const branchWood=new THREE.CylinderGeometry(.26,.5,1,7)
  function crownTexture(variant){
    const c=canvas(256)
    const clumps=[]
    const count=variant?18:15
    for(let n=0;n<count;n++){
      const a=n*2.39996, r=Math.sqrt((n+.7)/count)
      const x=128+Math.cos(a)*r*79
      const y=129+Math.sin(a)*r*(variant?80:68)-11*(1-r)
      clumps.push({x,y,rx:range(24,42),ry:range(19,33)})
    }
    // Darker leaves at the back give way to paler leaf sprays on exposed branch tips.
    clumps.sort((a,b)=>b.y-a.y)
    for(const clump of clumps){
      const {x,y,rx,ry}=clump
      for(let n=0;n<230;n++){
        const a=random()*Math.PI*2,r=Math.sqrt(random())
        const dx=Math.cos(a)*rx*r,dy=Math.sin(a)*ry*r
        const lit=(-dx/rx-dy/ry)*.16+(1-y/256)*.41+random()*.31
        const R=Math.round(71+lit*76),G=Math.round(94+lit*76),B=Math.round(66+lit*54)
        c.fillStyle='rgb('+R+','+G+','+B+')';c.beginPath()
        c.ellipse(x+dx,y+dy,range(1.0,3.2),range(.85,2.6),random()*2.3,0,Math.PI*2);c.fill()
      }
    }
    const mat=new THREE.MeshStandardMaterial({map:map(c),alphaTest:.4,roughness:.94,metalness:0,side:THREE.DoubleSide,emissive:0x263023,emissiveIntensity:.28})
    mat.shadowSide=THREE.DoubleSide
    return mat
  }
  const districtSeed=seed
  const canopyCards=[crownTexture(0),crownTexture(1)]
  seed=districtSeed
  const leafTints=[0xdce3cf,0xf0e6c4,0xd9e3cd,0xdfebd6,0xe7e6c7]
  function tree(x,z,scale=1) {
    const sx=scale*range(.90,1.13),sy=scale*range(.94,1.16),phase=range(0,Math.PI*2)
    const nextDistrictSeed=seed
    const leafTint=choice(leafTints), wood=choice([0x6e6659,0x817a66,0x777265])
    const topX=x+Math.cos(phase)*.25*sx,topZ=z+Math.sin(phase)*.24*sx
    beam(body,wood,[x,0,z],[topX,4.8*sy,topZ],.49*sx,.49*sx,branchWood)
    for(let k=0;k<5;k++){
      const a=phase+k*2.39996, reach=(1.12+(k%3)*.38)*sx
      const bx=topX+Math.cos(a)*reach,bz=topZ+Math.sin(a)*reach,by=(4.65+(k%3)*.66)*sy
      beam(body,wood,[topX,(2.5+k*.27)*sy,topZ],[bx,by,bz],(.21-k*.015)*sx,(.21-k*.015)*sx,branchWood)
      const mat=canopyCards[k%2],w=(4.4+.48*(k%2))*sx,h=(4.0+.42*(k%3))*sy
      shape(plane,mat,leafTint,bx,by+1.0*sy,bz,w,h,1,.12*Math.sin(a),a)
      shape(plane,mat,leafTint,bx,by+1.26*sy,bz,w*.97,h*.96,1,-.13*Math.cos(a),a+Math.PI*.5)
    }
    // Shallow sloping leaf fans retain visible volume when seen from above in flight.
    for(let k=0;k<3;k++){
      const a=phase+k*Math.PI*2/3
      shape(plane,canopyCards[k%2],leafTint,topX+Math.cos(a)*.71*sx,6.27*sy,topZ+Math.sin(a)*.71*sx,4.5*sx,3.2*sx,1,-.96,a)
    }
    contact(x+.53*sx,z+.4*sx,8.0*sx,7.4*sx)
    seed=nextDistrictSeed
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
  // The civilian avenue meets the industrial apron at a planted median and a shuttle stop.
  for(const side of [-1,1]){
    for(const z of [90,113,139,168,202,276,302]){
      const x=side*17.9
      box(body,0x92978b,x,.16,z,3.0,.35,6.1)
      box(terrain,0x5e7462,x,.365,z,2.66,.12,5.72)
      tree(x,z,1.13+random()*.28)
    }
  }
  const canopy=0x5f7778
  function shelter(x,z,dir=1){
    box(slab,0xb9b6a8,x,.18,z,4.6,.38,13)
    for(const dz of [-4.9,4.9])box(steel,canopy,x+dir*1.1,1.86,z+dz,.19,3.52,.19)
    box(blueGlass,neutral,x+dir*1.09,1.75,z,.13,2.7,9.6)
    shape(cube,steel,canopy,x,3.72,z,4.5,.26,12.7,0,0,dir*.06)
    box(steel,0xc4a571,x+dir*.3,.79,z,.83,.16,6.4)
    for(const dz of [-2.5,2.5])box(steel,canopy,x+dir*.3,.44,z+dz,.33,.66,.18)
    contact(x,z,6.5,15)
  }
  shelter(18.4,151)
  shelter(-18.4,315,-1)
  function shuttle(x,z,col,scale=1){
    const s=scale
    box(rubber,neutral,x,.72*s,z,2.5*s,.67*s,8.6*s)
    box(body,col,x,1.42*s,z,2.65*s,1.3*s,8.7*s)
    box(blueGlass,neutral,x,2.45*s,z,2.57*s,1.34*s,8.47*s)
    box(body,0xd1d1b6,x,3.18*s,z,2.66*s,.18*s,8.66*s)
    for(const side of [-1,1]){
      for(let k=-3;k<=3;k+=1.5)box(steel,col,x+side*1.31*s,2.44*s,z+k*s,.10*s,1.36*s,.11*s)
      for(const k of [-2.87,2.87]){
        shape(cylinder,rubber,neutral,x+side*1.28*s,.57*s,z+k*s,1.03*s,.27*s,1.03*s,0,0,Math.PI/2)
        shape(cylinder,steel,0xb4b3a5,x+side*1.43*s,.57*s,z+k*s,.55*s,.05*s,.55*s,0,0,Math.PI/2)
      }
      box(lamp,neutral,x+side*.86*s,1.42*s,z+4.39*s,.51*s,.19*s,.09*s)
    }
    solid(x,z,2.7*s,8.75*s,3.3*s);contact(x,z,4*s,11*s)
  }
  shuttle(14.85,151,0x65918b);shuttle(-15.2,313,0xba9262)
  // Administrative towers step down to paired mid-rise residential wings around the gardens.
  for(const [x,z,w,h] of [[-64,101,26,32],[-104,154,22,47],[68,113,26,39]]){
    if(blocks(x,z,7,1))continue
    cityBuilding(x,z,w,22,h,0)
    const side=x>0?1:-1
    box(slab,0xc5c3b1,x-side*(w*.5+4),.24,z,8,.46,31)
    for(const dz of [-9,8])tree(x-side*(w*.5+3),z+dz,1.12)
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
  sign('ENERGY WORKS|SIDE '+colonyNumber+' • DISTRICT W2',-194,12.8,98.78,21,5.2)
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
  // Curved agricultural terraces, settlements and mirror banks belong to the inner wall.
  // Their palette already includes atmospheric perspective at a kilometre's distance.
  const radius=920, halfLength=1800
  const surfaceCanvas=canvas(1024)
  surfaceCanvas.fillStyle='#a0bba2';surfaceCanvas.fillRect(0,0,1024,1024)
  for(let row=0;row<10;row++)for(let col=0;col<9;col++){
    const x=col*114+5,z=row*103+4,w=103,h=94
    const fields=['#a1b598','#a6bbaa','#bec8a5','#a6bba4','#9eb0a0','#b4bd97']
    surfaceCanvas.fillStyle=choice(fields);surfaceCanvas.fillRect(x,z,w,h)
    if((row+2*col)%5<3){
      for(let u=4;u<w;u+=6){
        surfaceCanvas.fillStyle='rgba(75,107,91,.17)';surfaceCanvas.fillRect(x+u,z+1,1,h-2)
      }
    }else{
      surfaceCanvas.fillStyle='#9ca9a4';surfaceCanvas.fillRect(x,z,w,h)
      for(let dz=4;dz<h-4;dz+=15)for(let dx=3;dx<w-6;dx+=18){
        const bw=range(6,15),bd=range(5,10)
        surfaceCanvas.fillStyle='#839a96';surfaceCanvas.fillRect(x+dx+2,z+dz+3,bw,bd)
        surfaceCanvas.fillStyle=choice(['#b8c2b5','#d4d6c4','#c1c9bb','#afbab2'])
        surfaceCanvas.fillRect(x+dx,z+dz,bw,bd)
      }
    }
    surfaceCanvas.fillStyle='#cdd1b7';surfaceCanvas.fillRect(x-3,z-3,110,2)
    surfaceCanvas.fillStyle='#adbdaf';surfaceCanvas.fillRect(x+w+2,z,3,99)
  }
  // A connected canal and small tree belts break the regular field pattern.
  surfaceCanvas.beginPath();surfaceCanvas.moveTo(-20,360)
  surfaceCanvas.bezierCurveTo(240,228,195,500,453,480)
  surfaceCanvas.bezierCurveTo(721,474,680,266,1046,360)
  surfaceCanvas.lineWidth=27;surfaceCanvas.strokeStyle='#8eaaa6';surfaceCanvas.stroke()
  surfaceCanvas.lineWidth=14;surfaceCanvas.strokeStyle='#9cbbc1';surfaceCanvas.stroke()
  for(let n=0;n<2800;n++){
    const x=random()*1024,y=random()*1024
    surfaceCanvas.fillStyle=choice(['rgba(104,134,106,.32)','rgba(128,151,113,.36)'])
    surfaceCanvas.fillRect(x,y,range(1,3),range(2,4))
  }
  const sceneryMat=new THREE.MeshBasicMaterial({map:map(surfaceCanvas,true),side:THREE.DoubleSide,fog:false,toneMapped:false})
  const frameworkMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false,toneMapped:false})
  const framework=[],colors=[],land=[],uvs=[]
  function point(a,z,r=radius){
    const t=Math.min(a,Math.PI*2-a),sign=a<Math.PI?1:-1
    const shoulder=t<1.10&&r>radius*.8?sign*660*Math.pow(1-t/1.10,1.35):0
    return [Math.sin(a)*r+shoulder,radius-Math.cos(a)*r,z]
  }
  function panel(points,tint){
    const col=new THREE.Color(tint)
    for(const i of [0,1,3,1,2,3]){framework.push(...points[i]);colors.push(col.r,col.g,col.b)}
  }
  function rib(a,b,z0,z1,r,tint){panel([point(a,z0,r),point(b,z0,r),point(b,z1,r),point(a,z1,r)],tint)}
  function makeLivingTerrace(a,b) {
    const subdivisions=Math.ceil((b-a)/.042)
    for(let n=0;n<subdivisions;n++){
      const t=a+(b-a)*n/subdivisions,u=a+(b-a)*(n+1)/subdivisions
      const points=[point(t,-halfLength),point(u,-halfLength),point(u,halfLength),point(t,halfLength)]
      const coords=[[t*radius/400,0],[u*radius/400,0],[u*radius/400,9],[t*radius/400,9]]
      for(const i of [0,1,3,1,2,3]){land.push(...points[i]);uvs.push(...coords[i])}
    }
    // A continuous rail and shaded retaining wall make the outer curve read at ground level.
    for(const t of [a,b]){
      rib(t-.004,t+.004,-halfLength,halfLength,radius-1,0xcad2bb)
      panel([point(t,-halfLength),point(t,-halfLength,radius-7),point(t,halfLength,radius-7),point(t,halfLength)],0x899e99)
    }
  }
  for(const [a,b] of [[.008,1.04],[1.08,1.31],[2.65,3.43],[4.91,5.13],[5.21,Math.PI*2-.008]])makeLivingTerrace(a,b)
  // In the transparent strips the long pale reflector vanes are separated by open sky.
  for(const angle of [1.44,2.46,3.72,4.71]){
    for(const d of [-.035,.035]){
      rib(angle+d-.009,angle+d+.009,-halfLength,halfLength,radius+4,0xd9ded2)
      rib(angle+d+.009,angle+d+.014,-halfLength,halfLength,radius+4,0xa7bdc0)
    }
  }
  for(const z of [-1700,-1210,-710,-180,390,960,1530]){
    for(let i=0;i<100;i++){
      const a=.04+i*(Math.PI*2-.08)/100,b=.04+(i+1)*(Math.PI*2-.08)/100
      rib(a,b,z-5,z+5,radius-16,0x9fadb0)
      rib(a,b,z-6,z-4,radius-18,0xd1d5c5)
      panel([point(a,z+5,radius-16),point(b,z+5,radius-16),point(b,z+9,radius),point(a,z+9,radius)],0x8b9e9e)
    }
  }
  // In axial views, spokes and the far hub establish that the colony is enclosed.
  for(const z of [-1760,1760]){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=a+.006
      panel([point(a,z,115),point(a,z,radius-5),point(b,z,radius-5),point(b,z,115)],0xb8c7c7)
    }
    for(let i=0;i<76;i++){
      const a=i*Math.PI*2/76,b=(i+1)*Math.PI*2/76
      panel([point(a,z,86),point(a,z,119),point(b,z,119),point(b,z,86)],0xb2c1c0)
    }
  }
  const livingGeo=new THREE.BufferGeometry()
  livingGeo.setAttribute('position',new THREE.Float32BufferAttribute(land,3))
  livingGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2))
  mesh(livingGeo,sceneryMat,0,0,0)
  const frameGeo=new THREE.BufferGeometry()
  frameGeo.setAttribute('position',new THREE.Float32BufferAttribute(framework,3))
  frameGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  mesh(frameGeo,frameworkMat,0,0,0)
  // Daylight from the axial mirrors fades to suspended moisture at the horizon.
  const skyCanvas=canvas(1024,384)
  const skyData=skyCanvas.createImageData(1024,384),airNoise=noiseField(32)
  const cloudBroad=airNoise(1024,32,20),cloudMedium=airNoise(1024,16,10),cloudFine=airNoise(1024,8,5)
  const sunColumn=new Float64Array(1024)
  for(let x=0;x<1024;x++)sunColumn[x]=Math.pow(Math.max(0,Math.cos(x/1024*Math.PI*2-.9)),8)
  for(let y=0;y<384;y++){
    const a=Math.max(0,Math.cos(Math.PI*y/383)),grad=Math.pow(a,.54),attenuation=Math.exp(-a*3)
    const broad=cloudBroad(y),medium=cloudMedium(y),fine=cloudFine(y)
    for(let x=0;x<1024;x++){
      const n=broad[x]*.54+medium[x]*.29+fine[x]*.17
      const cloud=Math.min(1,Math.max(0,(n-.47)*3.8))*Math.min(1,a*6)*(.55+.45*(1-a))
      const glow=sunColumn[x]*attenuation,opacity=cloud*.49,k=4*(y*1024+x)
      skyData.data[k]=(195-100*grad+19*glow)*(1-opacity)+233*cloud*.49
      skyData.data[k+1]=(216-57*grad+9*glow)*(1-opacity)+236*cloud*.49
      skyData.data[k+2]=(226-13*grad)*(1-opacity)+227*cloud*.49
      skyData.data[k+3]=255
    }
  }
  skyCanvas.putImageData(skyData,0,0)
  const skyMap=map(skyCanvas)
  skyMap.mapping=THREE.EquirectangularReflectionMapping
  scene.background=skyMap
  // Distant districts continue around the habitable strip, providing a skyline in every direction.
  for(let n=0;n<135;n++){
    const angle=n*2.39996, r=range(745,880), x=Math.cos(angle)*r,z=Math.sin(angle)*r
    if(Math.abs(x)<622&&Math.abs(z)<622)continue
    const h=range(20,83),w=range(16,40),d=range(20,40)
    box(cladding,choice([0xc2ccbc,0xb1bdb4,0xbac3ba,0xc3c6b4]),x,h/2,z,w,h,d)
    if(n%4===0)box(steel,0xb1b6a8,x,h+2.3,z,w*.6,4.6,d*.72)
  }
  // Limit each repeated material/geometry pair to one draw, irrespective of the number of districts.
  for(const {geo,mat,casts,matrices,colors} of batches.values()) {
    const instances=new THREE.InstancedMesh(geo,mat,matrices.length)
    for(let i=0;i<matrices.length;i++){
      instances.setMatrixAt(i,matrices[i])
      instances.setColorAt(i,colors[i])
    }
    instances.instanceMatrix.needsUpdate=true;instances.instanceColor.needsUpdate=true
    instances.castShadow=casts
    instances.receiveShadow=mat!==contactMaterial
    if(mat===contactMaterial)instances.renderOrder=1
    root.add(instances)
  }
  return {heightAt,landingAt,blocks,zones,bounds,mapFootprints,group:root}
}
