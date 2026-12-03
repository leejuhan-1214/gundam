import {createWorld} from './world.js';

// Theater identifiers are also used by the 0079 campaign and the strategic chart.
const sectors={
  side7:['사이드 7','제7 발진장','콜로니 시가지','우주항'],
  side6:['사이드 6','중립 항만','리보 시가지','민간 우주선 터미널'],
  luna2:['루나 2','접근 항로','도크 유도등','연방군 소행성 기지'],
  space:['심우주','함대 집결점','호송 항로','잔해 지대'],
  reentry:['대기권 돌입','돌입 항로','지구 궤도','낙하 잔해'],
  earth:['지구 전선','보급 평야','구릉 산촌','철도 교량'],
  desert:['사막 전선','사구 진입로','사암 절벽','오아시스'],
  ocean:['대서양','함상 발진점','암초 군도','해안 항구'],
  odessa:['오데사','전선 집결지','채광 시설','수송 철도'],
  jaburo:['자브로','지하 격납고','지하 하천','동굴 독'],
  texas:['텍사스 콜로니','서부 황야','폐허 거주지','파손된 외벽'],
  solomon:['솔로몬','공격 함대','외곽 접안구','솔로몬 요새'],
  abaoa:['아 바오아 쿠','최종 집결점','N 필드','우주 요새']
};
const aliases={side3:'side7',colony:'side7',land:'earth',sea:'ocean',forest:'earth',luna:'luna2',abaoaqu:'abaoa',deep:'space'};
const spaceIds=new Set(['luna2','space','reentry','solomon','abaoa']);
const atmosphere={
  earth:[0x92bccf,0xbccac8,.00103],desert:[0xb4c9c5,0xd7c49f,.00132],ocean:[0x789fb9,0xb8cdd1,.00112],
  odessa:[0xadb9be,0xb6b3a1,.00122],jaburo:[0x131d22,0x536665,.00255],texas:[0x8a9692,0xb7a68b,.00148]
};
function canonical(id){const key=String(id||'side7').toLowerCase().replace(/[^a-z0-9]/g,'');return sectors[key]?key:aliases[key]||'side7'}
function seeded(id){
  let state=1;for(const c of id)state=Math.imul(state,31)+c.charCodeAt(0)
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function disposeArea(world,background){
  const geos=new Set(),mats=new Set(),textures=new Set();
  world.group.traverse(obj=>{
    if(obj.isInstancedMesh)obj.dispose();
    if(obj.geometry)geos.add(obj.geometry);
    for(const m of (Array.isArray(obj.material)?obj.material:obj.material?[obj.material]:[])){
      mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
    }
  });
  if(background?.isTexture)textures.add(background);
  world.group.removeFromParent();
  for(const item of [...geos,...mats,...textures])item.dispose();
}
function buildField(T,stage,id){
  const root=new T.Group(),rng=seeded(id),range=(a,b)=>a+(b-a)*rng(),choose=a=>a[Math.floor(rng()*a.length)];
  root.name=sectors[id][0];stage.add(root);
  const isSpace=spaceIds.has(id),ocean=id==='ocean',cave=id==='jaburo',desert=id==='desert'||id==='texas',bounds=610;
  const a=atmosphere[id]||[0x030814,0x0a172a,.00023];
  stage.background=new T.Color(a[0]);stage.fog=new T.FogExp2(a[1],a[2]);
  const material=(shade,metalness=.11,roughness=.8)=>new T.MeshStandardMaterial({color:shade,metalness,roughness});
  const solid=material(0xffffff),metal=material(0xffffff,.49,.59),stone=material(0xffffff,.04,.96);
  const lamp=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,14),cone=new T.ConeGeometry(.5,1,15);
  const sphere=new T.SphereGeometry(.5,16,10),rocks=[];
  for(let v=0;v<4;v++){
    const geo=new T.IcosahedronGeometry(.5,1),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.14*Math.sin(x*9+y*7.2+v)*Math.cos(z*8+x*2.2);
      p.setXYZ(i,x*k,y*k,z*k)
    }
    geo.computeVertexNormals();rocks.push(geo);
  }
  const parts=new Map(),temp=new T.Object3D(),line=new T.Vector3(),up=new T.Vector3(0,1,0);
  const collision=[],mapFootprints=[];
  function put(geo,mat,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,d);store(geo,mat,tint)
  }
  function store(geo,mat,tint){
    const key=geo.uuid+mat.uuid;
    if(!parts.has(key))parts.set(key,{geo,mat,items:[]});
    temp.updateMatrix();parts.get(key).items.push([temp.matrix.clone(),tint]);
  }
  function box(mat,tint,x,y,z,w,h,d,ry=0){put(cube,mat,tint,x,y,z,w,h,d,0,ry)}
  function beam(mat,tint,a,b,w,d=w,geo=cube){
    line.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=line.length();
    temp.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    temp.scale.set(w,len,d);temp.quaternion.setFromUnitVectors(up,line.normalize());store(geo,mat,tint)
  }
  function mesh(g,m,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o
  }
  function barrier(x,z,w,d,bottom,top,kind='building',land=true){
    collision.push({x,z,w,d,bottom,top,land});mapFootprints.push({x,z,w,d,kind})
  }
  function blocks(x,z,r=2,y=0,clearance=6){
    if(Math.abs(x)+r>bounds||Math.abs(z)+r>bounds)return true;
    for(const b of collision)if(y<b.top-.015&&y+clearance>b.bottom){
      const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);
      if(dx*dx+dz*dz<=r*r)return true
    }
    return !isSpace&&y+clearance<ground(x,z)-.25
  }
  function rolling(x,z){
    return Math.sin(x*.009+z*.004)*.48+Math.sin(z*.017-x*.007)*.25+Math.cos(x*.024+z*.019)*.15+Math.sin(x*.063-z*.04)*.07
  }
  function ground(x,z){
    if(isSpace)return 0;
    if(ocean){
      const island=Math.max(0,1-Math.hypot((x-291)/115,(z-253)/79));
      return -18+island*49+rolling(x,z)*3
    }
    const free=clamp((Math.min(Math.abs(x),Math.abs(z))-13)/77,0,1);
    const distance=clamp((Math.hypot(x,z)-38)/104,0,1);
    if(cave)return (1.7+rolling(x,z)*4)*free*distance;
    return distance*free*(desert?9+rolling(x,z)*21:8+rolling(x,z)*14)
  }
  function heightAt(x,z){
    if(ocean&&Math.abs(x)<13&&z>=-43&&z<=29)return 3.0;
    return ground(x,z)
  }
  function landingAt(x,z,ceiling=Infinity){
    let y=heightAt(x,z);
    for(const b of collision)if(b.land&&b.top<=ceiling+.01&&Math.abs(x-b.x)<=b.w/2&&Math.abs(z-b.z)<=b.d/2)y=Math.max(y,b.top);
    return y
  }
  function starSphere(){
    const pts=[],colors=[];
    for(let i=0;i<3100;i++){
      const y=range(-1,1),az=range(0,6.283185),r=range(1690,2150),v=Math.sqrt(1-y*y),intensity=range(.42,1);
      pts.push(Math.cos(az)*v*r,y*r,Math.sin(az)*v*r);colors.push(intensity*range(.75,1),intensity*range(.78,1),intensity);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const points=new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:1.2,sizeAttenuation:false,fog:false,toneMapped:false}));root.add(points)
  }
  function planet(){
    // Original cloud and surface rendering using public-domain Natural Earth land outlines.
    const tex=new T.TextureLoader().load(new URL('./assets/earth-orbit.webp',import.meta.url).href);
    tex.colorSpace=T.SRGBColorSpace;
    const planetMat=new T.ShaderMaterial({uniforms:{surface:{value:tex}},vertexShader:`
      varying vec2 vUv;varying vec3 n;void main(){vUv=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D surface;varying vec2 vUv;varying vec3 n;void main(){float day=smoothstep(-.28,.56,dot(normalize(n),normalize(vec3(-.65,.62,-.38))));vec3 ground=texture2D(surface,vUv).rgb;gl_FragColor=vec4(ground*(.035+1.1*day),1.);
      #include <colorspace_fragment>
      }`,fog:false,toneMapped:false});
    // Expose the shared map to the resource disposer in addition to the shader uniform.
    planetMat.userData.planetSurface=tex;planetMat.map=tex;
    const near=id==='reentry',diam=near?1590:id==='luna2'?440:260;
    const globe=mesh(new T.SphereGeometry(diam/2,96,52),planetMat,near?255:460,near?-522:256,near?989:1350);
    globe.rotation.set(0,id==='solomon'?2.1:.7,.21);
    const glow=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying float limb;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);limb=pow(max(0.,1.-abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz)))),6.);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`varying float limb;void main(){gl_FragColor=vec4(.12,.43,.97,limb*.7);}`});
    const air=mesh(new T.SphereGeometry(diam*.509,88,48),glow,globe.position.x,globe.position.y,globe.position.z);air.renderOrder=1
  }
  function terrain(){
    const n=120,size=1490,p=[],uv=[],co=[],indices=[],snow=id==='odessa';
    const low=new T.Color(cave?0x414a42:desert?0xab794d:ocean?0x39786f:snow?0x737658:0x637f54);
    const hi=new T.Color(cave?0x73826c:desert?0xe4c28a:ocean?0xa6aa79:snow?0xbbab7e:0xa3b783);
    const col=new T.Color();
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const x=(i/n-.5)*size,z=(j/n-.5)*size,h=ground(x,z);
      col.copy(low).lerp(hi,clamp(.5+.54*rolling(x+305,z-81)+range(-.05,.05),0,1));
      p.push(x,h-.065,z);uv.push(x/18,z/18);co.push(col.r,col.g,col.b)
    }
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*(n+1)+i;indices.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(co,3));g.setIndex(indices);g.computeVertexNormals();
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const cvs=document.createElement('canvas');cvs.width=256;cvs.height=256;
    const ctx=cvs.getContext('2d'),pixels=ctx.createImageData(256,256);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=(y*256+x)*4,xx=x*Math.PI/128,yy=y*Math.PI/128;
      const ridges=desert?Math.cos(xx*4+yy*7+Math.sin(yy*2))*(.5+.5*Math.sin(xx+yy))*10:0;
      const grit=204+Math.sin(xx*3+Math.cos(yy*4))*6+Math.sin(yy+xx*2)*9+ridges+range(-10,11);
      pixels.data.set([grit,grit,grit,255],i);
    }
    ctx.putImageData(pixels,0,0);
    for(let n=0;n<380;n++){
      const x=range(0,256),y=range(0,256);
      ctx.fillStyle=choose(['rgba(87,82,74,.28)','rgba(238,232,197,.43)']);
      ctx.fillRect(x,y,range(.65,2.4),range(.6,1.65))
    }
    const tex=new T.CanvasTexture(cvs);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
    const m=new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.96});mesh(g,m).receiveShadow=true
  }
  function sky(){
    const c=document.createElement('canvas');c.width=1024;c.height=400;
    const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,400),top=desert?'#728d9f':ocean?'#406f99':id==='odessa'?'#77919f':'#5e88ae';
    g.addColorStop(0,top);g.addColorStop(.37,desert?'#c3c7b9':'#bfd3d6');g.addColorStop(.54,desert?'#e1caa3':'#dce1d2');g.addColorStop(1,'#989e88');
    ctx.fillStyle=g;ctx.fillRect(0,0,1024,400);
    for(let i=0;i<125;i++){
      const x=range(-20,1050),y=range(65,190),w=range(10,81),h=range(1.2,6);
      ctx.save();ctx.translate(x,y);ctx.scale(w/h,1);
      const glow=ctx.createRadialGradient(0,0,0,0,0,h);glow.addColorStop(0,'rgba(250,241,218,.18)');glow.addColorStop(1,'rgba(250,241,218,0)');
      ctx.fillStyle=glow;ctx.fillRect(-h,-h,h*2,h*2);ctx.restore()
    }
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;stage.background=tex
  }
  function pines(x,z,n=1){
    const g=ground(x,z);put(cyl,solid,0x726651,x,g+n*2.8,z,.67*n,5.6*n,.67*n);
    put(cone,stone,0x486958,x,g+n*4.8,z,5.5*n,7*n,5.5*n);
    put(cone,stone,0x65836a,x,g+n*7.1,z,4*n,5.2*n,4*n)
  }
  function shed(x,z,w,d,h,tint){
    const y=ground(x,z);box(solid,tint,x,y+h/2,z,w,h,d);box(metal,0xb4b4a3,x,y+h+.2,z,w+1,.7,d+1);
    box(metal,0x435554,x,y+h*.32,z+d/2+.13,w*.68,h*.64,.37);
    box(lamp,0xffce81,x,y+h*.68,z+d/2+.38,w*.38,.17,.18);
    for(const side of [-1,1])box(metal,0x828d82,x+side*w*.44,y+h*.5,z+d/2+.26,.24,h,.29);
    barrier(x,z,w,d,y,y+h+.55,'warehouse')
  }
  function vessel(x,y,z,k,heading=0){
    // Slender Salamis-type escort silhouette, with a deliberately small bridge for scale.
    const ca=Math.cos(heading),sa=Math.sin(heading);
    if(Math.abs(x)<bounds&&Math.abs(z)<bounds){
      barrier(x,z,(Math.abs(ca)*12+Math.abs(sa)*38)*k,(Math.abs(sa)*12+Math.abs(ca)*38)*k,y-3.2*k,y+4.4*k,'ship',false)
    }
    function unit(g,m,t,dx,dy,dz,w,h,d,rx=0){
      put(g,m,t,x+(ca*dx+sa*dz)*k,y+dy*k,z+(-sa*dx+ca*dz)*k,w*k,h*k,d*k,rx,heading)
    }
    unit(sphere,metal,0x8b9d9f,0,0,0,13,9,44);unit(cube,metal,0x61797c,0,.3,-8,12,5.5,24);
    unit(cube,solid,0xb5c0b4,0,5,-4,5.4,7,7);unit(cube,metal,0x577376,0,8,-5,9,2.7,5);
    unit(cube,lamp,0x98dacf,0,8.4,-2.44,6.7,.6,.3);
    for(const side of [-1,1]){
      unit(sphere,metal,0x778d92,side*5.7,-.8,-8,5,5.9,25);unit(cube,lamp,0x74b7fb,side*5.7,-.6,-20.4,2.4,2.1,.32);
      unit(cube,metal,0xc3c7b9,side*5,4,-5,7,.6,4);
    }
  }
  function dockLights(x,y,z,w,h){
    box(metal,0x242f34,x,y,z,w,h,5);
    for(const side of [-1,1]){
      box(metal,0xabb6b1,x+side*w*.5,y,z+2.5,2,h+4,3);
      for(let n=0;n<5;n++)box(lamp,0xf4b85b,x+side*w*.48,y+(n-2)*h/5,z+4.3,.65,1.1,.49);
    }
    box(metal,0xa0a6a5,x,y+h*.5,z+2.5,w+2,1.7,3);
    for(let n=-2;n<=2;n++)box(lamp,0x74c7c3,x+n*w*.18,y-h*.49,z+3,w*.065,.45,.5)
  }
  function orbital(){
    starSphere();planet();
    const col=id==='luna2'?0xb4ab99:id==='solomon'?0x748a83:0x79797f;
    for(let i=0;i<(id==='reentry'?28:90);i++){
      const x=range(-1050,1050),z=range(-800,1250),y=range(-220,240),s=range(2.2,id==='reentry'?10:28);
      if(Math.hypot(x,z)<155||Math.min(Math.abs(x),Math.abs(z))<23)continue;
      put(rocks[i%4],stone,col,x,y,z,s*1.2,s*.83,s,range(-1,1),range(-2,2),range(-1,1));
      if(Math.abs(x)<600&&Math.abs(z)<600)barrier(x,z,s,s,y-s*.36,y+s*.36,'rock',false)
    }
    if(id==='luna2'||id==='solomon'||id==='abaoa'){
      const za=440,xa=id==='luna2'?135:id==='solomon'?-127:80;
      const width=id==='abaoa'?320:id==='solomon'?344:255;
      const height=id==='abaoa'?193:164;
      put(rocks[1],stone,col,xa,32,za,width,height,161,.05,id==='solomon'?-.3:.12,.10);
      put(rocks[3],stone,col,xa-width*.20,7,za+20,width*.55,height*.59,161);
      if(id==='abaoa'){
        put(cone,stone,0x9a978d,xa,-110,za,width*.57,253,133,Math.PI,0,-.093);
        put(rocks[0],stone,0x87887f,xa+14,109,za+1,132,95,103);
        for(const off of [-75,58])put(cyl,metal,0x6e7b79,xa+off,106,za,7,107,7)
      }
      const nearFace=za-73;box(metal,0x788788,xa,25,nearFace,114,12,37);
      for(const offset of [-38,3,38]){
        const x=xa+offset;
        box(metal,0x879493,x,42,nearFace-7,22,19,26);
        dockLights(x,38,nearFace-20,15,10);
        box(lamp,0xffc174,x,45,nearFace-20.6,10,.56,.66);
      }
      for(const side of [-1,1])for(let n=0;n<7;n++){
        const dz=nearFace-25-n*12;
        box(metal,0x677b7b,xa+side*46,20,dz,1.8,3.5,4);box(lamp,side===1?0x79d8b0:0xe68965,xa+side*46,22.2,dz,1.1,.7,1.7)
      }
      barrier(xa,za,Math.min(170,width*.65),117,-37,92,'fortress',false)
    }
    if(id==='reentry'){
      vessel(-127,105,306,2.75,-.32);
      for(let n=0;n<22;n++){
        const x=range(-470,420),z=range(130,710),y=range(2,190);
        beam(lamp,0xf5a166,[x,y,z],[x-7,y+4,z-21],.62);
        put(rocks[n%4],metal,0xa29281,x,y,z,3,2.7,4.4)
      }
    }else{
      for(const [x,y,z,k,h] of [[-103,35,165,1.6,-.42],[183,80,330,2.3,.37],[-302,-31,463,3,-.23],[245,-83,-360,1.65,2.4]])vessel(x,y,z,k,h)
    }
  }
  function coastal(){
    const water=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{wave:{value:0}},vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader:`varying vec3 wp;uniform float wave;void main(){float a=sin(wp.x*.135+wave+sin(wp.z*.12))*sin(wp.z*.19+wave*.83)+.46*sin(wp.z*.41+wp.x*.14-wave);float t=.5+.5*a;vec3 c=mix(vec3(.022,.17,.23),vec3(.15,.46,.53),t*.54);float glint=pow(max(0.,t),11.)*.14;gl_FragColor=vec4(c+glint,.77);
      #include <colorspace_fragment>
      }`});
    const sea=mesh(new T.PlaneGeometry(1800,1800),water);sea.rotation.x=-Math.PI/2;
    sea.onBeforeRender=()=>{water.uniforms.wave.value=performance.now()*.00068};
    put(sphere,metal,0x596d75,0,-2,-7,27,10,79);box(solid,0x798787,0,2.33,-7,26,1.34,72);
    for(const sx of [-1,1]){
      box(lamp,0xe5c584,sx*11.6,3.04,-7,.24,.03,65);
      for(let z=-42;z<26;z+=6)box(metal,0x8fa4a5,sx*12.6,3.62,z,.13,1.26,.13);
      box(metal,0x8da6a7,sx*12.6,4.1,-8,.13,.13,67);
    }
    box(solid,0x8d9c9a,-8.8,6.6,-28,6,7.2,11);
    box(metal,0x596f73,-8.8,10.6,-28,7.2,1.5,11.7);box(lamp,0xa1c7c8,-8.8,10.6,-21.9,5.8,.41,.27);
    beam(metal,0xa1afaa,[-8.8,10,-29],[-8.8,20,-29],.42,.42,cyl);
    for(const [x,z] of [[260,247],[290,267],[310,220]])shed(x,z,14,18,8,0xb4b1a1);
    for(let n=0;n<40;n++){const x=range(213,342),z=range(215,291);if(ground(x,z)>1)pines(x,z,range(.8,1.7))}
    for(const [x,z] of [[-105,228],[174,397],[-298,451]])vessel(x,1.8,z,1.5,.35)
  }
  function bridge(x,z,span=54){
    const deck=ground(x,z)+8;
    box(metal,0x727e79,x,deck,z,span,1.2,7.6);
    for(const side of [-1,1]){
      const zz=z+side*3.9;
      box(metal,0x8d9a92,x,deck+6,zz,span,.42,.42);
      for(let n=-span/2;n<span/2;n+=6){
        beam(metal,0x85938a,[x+n,deck,zz],[x+n+5.8,deck+6,zz],.34);
        beam(metal,0xa6afa0,[x+n,deck,zz],[x+n,deck+6,zz],.28)
      }
    }
    for(const side of [-1,1])box(stone,0x8b9283,x+side*span*.39,deck*.5-2,z,3.5,deck+4,8.7)
  }
  function mesa(x,z,s,h){
    const y=ground(x,z),palette=id==='texas'?[0x986c54,0xa97d5b,0xc2956c]:[0xa77651,0xbc8858,0xcba16e];
    for(let n=0;n<4;n++)put(rocks[n],stone,palette[n%3],x+Math.sin(n+.6)*s*.055,y+h*(.24+n*.17),z,s*(1-n*.091),h*(.51-n*.042),s*(.84-n*.069),0,x*.002);
    if(Math.abs(x)<590&&Math.abs(z)<590)barrier(x,z,s*.49,s*.43,y,y+h*.92,'rock',false)
  }
  function desertField(){
    for(const [x,z,s,h] of [[-125,121,77,41],[184,229,100,54],[-328,238,160,84],[406,325,153,67],[-244,-270,124,56],[-535,-211,177,111],[531,-343,219,119],[125,570,150,65]])mesa(x,z,s,h);
    for(let n=0;n<115;n++){
      const x=range(-570,570),z=range(-580,580);
      if(Math.hypot(x,z)<36||Math.min(Math.abs(x),Math.abs(z))<24)continue;
      const y=ground(x,z),size=range(1.6,6.2);
      if(id==='texas'&&n%3===0){
        put(cyl,stone,0x758166,x,y+size*.8,z,size*.25,size*1.6,size*.25);
        for(const side of [-1,1]){box(stone,0x77876b,x+side*size*.19,y+size*.64,z,size*.45,size*.21,size*.21);put(cyl,stone,0x758166,x+side*size*.39,y+size*.89,z,size*.2,size*.61,size*.2)}
      }else put(rocks[n%4],stone,choose([0xae895f,0xae7755,0xc0a077]),x,y+size*.21,z,size*1.3,size*.64,size,0,range(-3,3))
    }
    const x=id==='texas'?98:-103,z=138;
    for(let i=0;i<5;i++)shed(x+i*17,z+(i%2)*24,12,17,range(5,9),id==='texas'?0x9b7f66:0xc6af88);
    if(id==='texas'){
      for(const zz of [-489,-90,340,790])for(const side of [-1,1]){
        let prev=null;
        for(let k=0;k<22;k++){
          const angle=.12+k*.12;const pt=[side*(585+485*Math.sin(angle)),50+495*(1-Math.cos(angle)),zz];
          if(prev)beam(metal,0x94a3a0,prev,pt,10,9);prev=pt
        }
      }
      for(let n=0;n<13;n++)box(metal,0x89a2a2,-560+n*65,36+n*10,-486,60,1.2,14,.24)
    }else{
      for(let n=0;n<16;n++)pines(-164+range(-22,22),188+range(-20,20),range(.64,.99))
    }
  }
  function landField(){
    for(let n=0;n<200;n++){
      const x=range(-665,665),z=range(-665,665);
      if(Math.min(Math.abs(x),Math.abs(z))<21||Math.hypot(x,z)<49)continue;
      const local=.5+.5*Math.sin(x*.017)*Math.cos(z*.013);
      if(local<.49)continue;
      for(let j=0;j<3;j++)pines(x+range(-5,5),z+range(-5,5),range(.88,1.65))
    }
    for(let n=0;n<16;n++){
      const x=(n%4)*22-177,z=Math.floor(n/4)*24+117;
      shed(x,z,range(11,15),range(12,18),range(6,9),choose([0xc1b69d,0xaab3a5,0xb0a78f]))
    }
    bridge(130,175,62);
    // Low ridges, foliage groups and markers give the expedition a near/middle/far scale.
    for(let n=0;n<23;n++){
      const theta=n/23*Math.PI*2,r=range(695,865),x=Math.sin(theta)*r,z=Math.cos(theta)*r,ht=range(43,120);
      put(rocks[n%4],stone,choose([0x71836d,0x879581,0x808d77]),x,ht*.04,z,range(150,280),ht,range(122,210),0,range(-1,1));
    }
    for(const side of [-1,1])for(let n=0;n<18;n++){
      const x=side*range(34,106),z=range(44,260),y=ground(x,z),size=range(3.7,8.8);
      put(cyl,solid,0x736851,x,y+size*.37,z,size*.09,size*.74,size*.09);
      for(let k=0;k<3;k++)put(rocks[k],stone,choose([0x668063,0x738760,0x8c965e]),x+Math.sin(k*2.2)*size*.17,y+size*(.69+k*.071),z+Math.cos(k*2.1)*size*.17,size*.73,size*range(.53,.72),size*.68,0,range(0,6))
    }
    if(id==='odessa'){
      for(const [x,z] of [[96,135],[177,248],[-195,-205]]){
        const y=ground(x,z);shed(x,z,27,16,12,0x9b9d86);
        for(const s of [-1,1]){
          put(cyl,metal,0x9d9d83,x+s*19,y+12,z,8,24,8);
          beam(metal,0x98998d,[x+s*19,y+25,z],[x+s*10,y+33,z],.72,.72,cyl)
        }
        put(cyl,metal,0xb2aa8e,x+9,y+27,z-11,4,54,4);
        for(let j=0;j<3;j++)put(cyl,solid,0x9c7561,x+9,y+50-j*5,z-11,4.08,2.2,4.08)
      }
    }else{
      for(const [x,z] of [[185,117],[231,183],[-222,-188]]){const y=ground(x,z);put(cyl,solid,0xa2afa6,x,y+12,z,7,24,7);put(cone,solid,0x7c8e86,x,y+25,z,8.5,2.2,8.5)}
    }
  }
  function cavern(){
    // Vaulted limestone ceiling. Two openings admit shafts of daylight into the underground dock.
    const n=35,size=1470,p=[],cs=[],idx=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const x=(i/n-.5)*size,z=(j/n-.5)*size,ht=126+rolling(x,z)*25+Math.sin(x*.009+z*.012)*19;
      p.push(x,ht,z);const q=new T.Color(choose([0x697466,0x5c675e,0x78816f,0x53625d]));cs.push(q.r,q.g,q.b)
    }
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=((i+.5)/n-.5)*size,z=((j+.5)/n-.5)*size;
      if(Math.hypot(x-142,z-209)<77||Math.hypot(x+194,z+134)<55)continue;
      const q=j*(n+1)+i;idx.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(cs,3));geo.setIndex(idx);geo.computeVertexNormals();
    mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));
    for(const [x,z] of [[-125,107],[167,210],[-275,-152],[401,-201],[-311,366],[403,353]]){
      const y=ground(x,z);
      for(let n=0;n<5;n++)put(rocks[n%4],stone,choose([0x687363,0x637264,0x879078]),x+Math.sin(n)*4,12+n*22,z,57-n*3,55,45+Math.cos(n)*5);
      barrier(x,z,32,29,y,120,'rock',false)
    }
    for(const sx of [-1,1])for(let n=0;n<4;n++){
      const x=sx*(65+n*3),z=75+n*49;const y=ground(x,z);
      shed(x,z,33,29,17,0x707f76);dockLights(x,y+9,z+15,23,13);
      for(const side of [-1,1])box(lamp,0xffc171,x+side*13,y+11,z+17,.6,4.8,.5)
    }
    // Vault ribs frame the launch corridor, with work lamps on both faces and light reflected in a side channel.
    for(const z of [50,94,145,211,289]){
      for(const side of [-1,1]){
        const x=side*27;
        box(metal,0x617778,x,12.5,z,2.1,25,3.2);
        beam(metal,0x77918a,[x,23,z],[side*19,32,z],1.2,2.1);
        box(lamp,0xffc875,x-side*1.11,13,z,.32,6.1,1.14);
        box(lamp,0xbde9dc,side*18.6,31.8,z+.94,3.6,.41,.28);
        barrier(x,z,2.5,3.2,0,26,'crane',false);
      }
      box(metal,0x72867e,0,32,z,39,1.8,2.65);
      for(const sx of [-1,1])box(lamp,0xffd89b,sx*11,31.04,z,9,.14,1.4);
    }
    const water=material(0x477e75,.3,.28);
    box(water,0x99c4b2,-45,1.31,122,11,.19,210);
    for(const x of [-51,-39])box(stone,0x829689,x,1.39,122,1.3,1.5,213);
    for(const side of [-1,1])for(const z of [74,124,176]){
      const x=side*66,y=ground(x,z);
      dockLights(x,y+8,z-15.1,22,11);
      box(lamp,0x99dabd,x,y+13.7,z-16.7,16,.43,.45)
    }
    for(const [x,z] of [[140,210],[-195,-131]]){
      const opening=mesh(new T.CircleGeometry(54,36),new T.MeshBasicMaterial({color:0xbfdbd6,side:T.DoubleSide,fog:false}),x,177,z);
      opening.rotation.x=Math.PI/2;
      const sunlight=new T.MeshBasicMaterial({color:0xd4e5bf,transparent:true,opacity:.055,side:T.DoubleSide,depthWrite:false});
      const shaft=mesh(new T.CylinderGeometry(21,40,128,26,1,true),sunlight,x,65,z);shaft.rotation.z=.18;
    }
    bridge(-155,233,64)
  }
  if(isSpace)orbital();
  else{
    terrain();if(!cave)sky();
    if(cave)cavern();else if(ocean)coastal();else if(desert)desertField();else landField()
  }
  for(const {geo,mat,items} of parts.values()){
    const batch=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([matrix,tint],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,new T.Color(tint))});
    batch.castShadow=!isSpace&&mat!==lamp;batch.receiveShadow=mat!==lamp;root.add(batch)
  }
  const z=sectors[id];
  const zones=[{name:z[1],x:0,z:0},{name:z[2],x:-166,z:176},{name:z[3],x:142,z:352}];
  return {group:root,blocks,heightAt,landingAt,zones,bounds,mapFootprints}
}
export function createTheater(THREE,scene,initialTheater='side7'){
  let current=null,background=null,id=null;
  const lights=scene.children.filter(o=>o.isLight).map(o=>[o,o.intensity]);
  const api={
    setTheater(requested){
      const next=canonical(requested);
      if(next===id)return api;
      const stage=new THREE.Scene(),city=next==='side7'||next==='side6';
      const replacement=city?createWorld(THREE,stage,next==='side6'?6:7):buildField(THREE,stage,next);
      if(city){
        stage.fog=new THREE.FogExp2(0xb5ccda,.00104);
        replacement.zones=replacement.zones.map((zone,i)=>i===0?{...zone,name:sectors[next][1]}:zone);
        if(next==='side6'){
          // Neutral-port beacon and inhabited docking rings distinguish Riah from Side 7's military yard.
          const tower=new THREE.MeshStandardMaterial({color:0x9eaea8,metalness:.36,roughness:.57});
          const glass=new THREE.MeshStandardMaterial({color:0x537d8a,metalness:.46,roughness:.32});
          const beacons=[[94,120,92],[-112,152,72]];
          const existingBlocks=replacement.blocks;
          replacement.blocks=(x,z,r=2,y=0,c=6)=>existingBlocks(x,z,r,y,c)||beacons.some(([bx,bz,h])=>{
            const radius=Math.hypot(x-bx,z-bz);
            if(y<h&&radius<r+4)return true;
            return [.64,.84].some(f=>y<h*f+2.25&&y+c>h*f-2.25&&Math.abs(radius-11)<r+2.25)
          });
          for(const [x,z,h] of beacons){
            replacement.mapFootprints.push({x,z,w:8,d:8,kind:'building'});
            const mast=new THREE.Mesh(new THREE.CylinderGeometry(2.5,5,h,18),tower);mast.position.set(x,h/2,z);replacement.group.add(mast);
            for(const elevation of [h*.64,h*.84]){const pod=new THREE.Mesh(new THREE.TorusGeometry(11,2.25,8,36),glass);pod.position.set(x,elevation,z);pod.rotation.x=Math.PI/2;replacement.group.add(pod)}
          }
        }
      }
      if(current)disposeArea(current,background);
      current=replacement;background=stage.background;id=next;
      scene.add(current.group);scene.background=background;scene.fog=stage.fog;
      for(const [o,base] of lights){
        const factor=next==='jaburo'?(o.isHemisphereLight?.48:.60):spaceIds.has(next)?(o.isHemisphereLight?.47:1):1;
        o.intensity=base*factor;
      }
      return api
    },
    get id(){return id},get theaterId(){return id},get isSpace(){return spaceIds.has(id)},get isOcean(){return id==='ocean'},
    get name(){return sectors[id][0]},get group(){return current.group},get zones(){return current.zones},get bounds(){return current.bounds},
    get mapFootprints(){return current.mapFootprints},
    navigationSurfaceAt:(x,z)=>id==='ocean'?Math.max(0,current.heightAt(x,z)):current.heightAt(x,z),
    heightAt:(...a)=>current.heightAt(...a),landingAt:(...a)=>current.landingAt(...a),blocks:(...a)=>current.blocks(...a)
  };
  return api.setTheater(initialTheater)
}
