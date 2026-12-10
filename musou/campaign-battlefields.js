// The Musou controller walks on a flat datum. Keep the playable floor at y=0;
// relief begins beyond its bounds. Footprints use the same dimensions as the scenery.
import * as T from 'three';
import {mulberry32} from 'dwg-original/src/core/util.js';
import {installSortieYard} from './sortie-yard.js';

const deployed = new WeakMap();
const fields = {
  blockade: {
    name:'궤도 조선소', seed:108, ground:[0x2e3a4d,0x566279],
    fog:[0x121b2a,170,520], sun:[0xffe9cc,2.4,-52,76,-35], ambient:[0xadcfff,0x667680,1.75],
  },
  desert: {
    name: '사막 전선', seed: 35, ground: [0xae794b, 0xebcc95], sky: ['#6288a4','#e4ceaa'],
    fog: [0xe2c8a0, 82, 455], sun: [0xffebc2, 2.55, -68, 59, -44], ambient: [0xffeed7, 0x89755a, 1.56]
  },
  odessa: {
    name: '오데사 광산', seed: 79, ground: [0x645a47, 0xb4ab81], sky: ['#697d90','#cec9ae'],
    fog: [0xc5c2ad, 88, 390], sun: [0xffdfb7, 2.08, -55, 65, 32], ambient: [0xe4e8df, 0x77806a, 1.55]
  },
  jaburo: {
    name: '자브로 지하 도크', seed: 29, ground: [0x485655, 0x91948a], sky: ['#1e3334','#6a8883'],
    fog: [0x56736f, 48, 260], sun: [0xd9f1db, 1.68, 44, 80, 19], ambient: [0xc1e4df, 0x627174, 1.65]
  }
};

function skyTexture(top, horizon, random) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const ctx = cv.getContext('2d'), grad = ctx.createLinearGradient(0, 0, 0, 190);
  grad.addColorStop(0, top); grad.addColorStop(.72, horizon); grad.addColorStop(1, horizon);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i++) {
    const x = random() * 512, y = 75 + random() * 45;
    const w = 8 + random() * 55, h = 1 + random() * 3;
    // Wrap cloud wisps around the texture seam.
    for (const off of [-512, 0, 512]) {
      ctx.save(); ctx.translate(x + off, y); ctx.scale(w, h);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      glow.addColorStop(0, 'rgba(255,244,222,.31)'); glow.addColorStop(1, 'rgba(255,244,222,0)');
      ctx.fillStyle = glow; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    }
  }
  const texture = new T.CanvasTexture(cv);
  texture.colorSpace = T.SRGBColorSpace; texture.mapping = T.EquirectangularReflectionMapping;
  return texture;
}

function orbitalSky(random) {
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#080f1d';ctx.fillRect(0,0,1024,512);
  for(let i=0;i<850;i++){
    const x=random()*1024,y=random()*512,size=random()>.96?2:1;
    ctx.fillStyle='rgba(191,223,255,'+(.20+random()*.62)+')';
    ctx.fillRect(x,y,size,size);
  }
  // The planet stays outside the navigable deck, above the northwestern truss.
  const x=657,y=171,r=79;
  const globe=ctx.createRadialGradient(x-35,y-42,6,x+19,y+18,100);
  globe.addColorStop(0,'#9cc5dd');globe.addColorStop(.49,'#436887');
  globe.addColorStop(.81,'#24405a');globe.addColorStop(1,'#101b2c');
  ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
  ctx.fillStyle=globe;ctx.fillRect(x-r,y-r,r*2,r*2);
  ctx.rotate(-.19);
  for(let n=0;n<24;n++){
    const band=ctx.createLinearGradient(520,0,780,0);
    band.addColorStop(0,'#e6eff900');band.addColorStop(.38,'#afdaef56');band.addColorStop(1,'#b2d9ef00');
    ctx.fillStyle=band;
    ctx.beginPath();ctx.ellipse(672,229+n*5.3,108+random()*31,2+random()*14,random()*.09,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle='#739ab17c';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.mapping=T.EquirectangularReflectionMapping;
  return map;
}

function fieldFloor(id, spec, bounds, random) {
  const tile = document.createElement('canvas'); tile.width = tile.height = 128;
  const context = tile.getContext('2d'), grit = context.createImageData(128, 128);
  for (let v = 0; v < 128; v++) for (let u = 0; u < 128; u++) {
    const x = u * Math.PI / 64, z = v * Math.PI / 64;
    const ripples = id === 'desert' ? Math.sin(x * 4 + z * 7 + Math.sin(x * 2)) * 12 : 0;
    const seam = (id === 'jaburo' || id === 'blockade') && (v < 2 || (u + (v >> 6) * 64) % 128 < 2) ? -36 : 0;
    const value = 220 + (random() - .5) * 28 + ripples + seam;
    const i = (v * 128 + u) * 4;
    grit.data[i] = grit.data[i+1] = grit.data[i+2] = value; grit.data[i+3] = 255;
  }
  context.putImageData(grit, 0, 0);
  const tileMap = new T.CanvasTexture(tile);
  tileMap.colorSpace = T.SRGBColorSpace; tileMap.wrapS = tileMap.wrapT = T.RepeatWrapping;
  const size = 800, geometry = new T.PlaneGeometry(size, size, 130, 130).rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position, colors = [];
  const base = new T.Color(spec.ground[0]), high = new T.Color(spec.ground[1]), color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const ridge = .5 + .22*Math.sin(.033*z + .012*x) + .14*Math.cos(.061*x - .052*z) + random()*.08;
    const outside = T.MathUtils.smoothstep(Math.max(Math.abs(x),Math.abs(z)), bounds+8, bounds+86);
    pos.setY(i, -.007 + (id==='blockade' ? 0 : outside * ridge * (id==='desert' ? 26 : 14)));
    color.copy(base).lerp(high, ridge); colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors,3)); geometry.computeVertexNormals();
  tileMap.repeat.set(size/8, size/8); tileMap.anisotropy = 4;
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({map:tileMap,vertexColors:true,roughness:.97}));
  mesh.receiveShadow = true; return mesh;
}

// Batch the permanent scenery by shape and material. Shared meshes have a
// fixed seed so the same chapter has identical cover on host and guest.
function buildBattlefield(game, id) {
  const spec = fields[id], random = mulberry32(spec.seed), group = new T.Group();
  const range = (lo,hi) => lo + (hi-lo)*random();
  const bounds = game.world.bounds, colliders = [], smoke = [];
  group.name = '작전 전장 · '+spec.name;
  const floor = fieldFloor(id,spec,bounds,random); group.add(floor);
  if(id!=='jaburo'&&id!=='blockade') {
    // Supply treads cross the fighting ground. The continuous path and worn
    // edges avoid a repeating road rectangle or raised edges under the feet.
    const cv=document.createElement('canvas');cv.width=64;cv.height=96;
    const ctx=cv.getContext('2d');
    const wash=ctx.createLinearGradient(0,0,64,0);
    wash.addColorStop(0,'rgba(87,63,40,0)');wash.addColorStop(.25,'rgba(87,63,40,.14)');
    wash.addColorStop(.78,'rgba(87,63,40,.18)');wash.addColorStop(1,'rgba(87,63,40,0)');
    ctx.fillStyle=wash;ctx.fillRect(0,0,64,96);
    for(let k=0;k<13;k++) {
      ctx.fillStyle='rgba(83,66,46,'+range(.12,.28)+')';
      ctx.fillRect(range(6,16),k*7.4,range(31,44),range(1.6,3.2));
    }
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    const pos=[],uv=[],indices=[];
    for(const offset of [-12,-10.3,5.5,7.2]) {
      const start=pos.length/3;
      for(let k=0;k<=88;k++) {
        const z=-174+k*3.9,x=offset+z*.09+4.3*Math.sin(z*.043);
        pos.push(x-.63,.011,z,x+.63,.011,z);uv.push(0,k*.58,1,k*.58);
        if(k) {const i=start+2*k;indices.push(i-2,i,i-1,i-1,i,i+1);}
      }
    }
    const tracks=new T.BufferGeometry();tracks.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    tracks.setAttribute('uv',new T.Float32BufferAttribute(uv,2));tracks.setIndex(indices);
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,opacity:id==='desert'?.72:.85});
    group.add(new T.Mesh(tracks,material));
  }

  const boxGeo = new T.BoxGeometry(1,1,1), drumGeo = new T.CylinderGeometry(.5,.5,1,14);
  const ledgeGeo = new T.CylinderGeometry(.37,.5,1,9);
  const boulderGeo = new T.IcosahedronGeometry(.5,0);
  const steel = new T.MeshStandardMaterial({roughness:.82,metalness:.13,flatShading:true});
  const light = new T.MeshBasicMaterial({toneMapped:false});
  const batches = new Map(), frame = new T.Object3D(), up = new T.Vector3(0,1,0), delta = new T.Vector3();
  function record(shape,material,tint) {
    const key = shape.uuid + material.uuid;
    if (!batches.has(key)) batches.set(key,{shape,material,matrices:[],colors:[]});
    const batch = batches.get(key);
    frame.updateMatrix(); batch.matrices.push(frame.matrix.clone()); batch.colors.push(new T.Color(tint));
  }
  function part(shape,tint,x,y,z,w,h,d,angle=0,material=steel) {
    frame.position.set(x,y,z); frame.rotation.set(0,angle,0); frame.scale.set(w,h,d);
    record(shape,material,tint);
  }
  function box(tint,x,y,z,w,h,d,material=steel) {
    part(boxGeo,tint,x,y,z,w,h,d,0,material);
  }
  function beam(tint,x,y,z,x1,y1,z1,w,d=w) {
    delta.set(x1-x,y1-y,z1-z);
    frame.position.set((x+x1)/2,(y+y1)/2,(z+z1)/2);
    frame.scale.set(w,delta.length(),d); frame.quaternion.setFromUnitVectors(up,delta.normalize());
    record(boxGeo,steel,tint);
  }
  function wall(x,z,w,d,h) {
    colliders.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h});
  }
  function building(tint,x,z,w,d,h) {
    box(tint,x,h/2,z,w,h,d); wall(x,z,w,d,h);
  }

  // Monuments on the horizon sit completely outside the playable square.
  for (let i=0;i<(id==='blockade'?0:42);i++) {
    const angle=i*Math.PI/21+range(-.035,.035), dx=Math.sin(angle), dz=Math.cos(angle);
    const radius=(bounds+range(88,134))/Math.max(Math.abs(dx),Math.abs(dz));
    const x=dx*radius,z=dz*radius,w=range(60,147),h=range(20,61);
    if (id === 'desert') {
      for (const [level,factor,tint] of [[0,1,0xbe8e67],[.31,.84,0xa36c4e],[.46,.81,0xd6af83],[.72,.65,0xbd8c63]]) {
        part(ledgeGeo,tint,x,level*h,z,w*factor,h*.52,w*factor*.8,angle);
      }
    } else {
      part(boulderGeo,id==='odessa'?0x777d6d:0x48574d,x,h*.19,z,w,h*1.8,w*.9,angle);
    }
  }

  const rockPositions=[], rockColors=[];
  function sandstone(x,z,w,d,h) {
    // Trace one eroded outline through alternating hard and soft beds. Crop
    // the collision footprints to the same polygon in short horizontal spans.
    const rim=[[-.32,-.5],[.15,-.49],[.38,-.40],[.50,-.17],[.48,.12],
      [.34,.42],[.06,.50],[-.28,.44],[-.47,.25],[-.5,-.16]];
    const rough=rim.map(()=>range(.94,1.04));
    const seams=rim.map(()=>range(-.028,.028));
    const beds=[[0,1],[.16,.94],[.26,.89],[.31,.91],[.41,.84],[.45,.87],
      [.62,.80],[.69,.72],[.73,.76],[.90,.70],[.94,.68],[1,.61]];
    const pigments=[0xa87b59,0xb98862,0xc49a73,0xb18260,0x997157,0xbe936d,
      0xac7d5d,0xcfaa82,0xb48a67,0xc6a480,0xd5b58b];
    const rings=beds.map(([level,size])=>rim.map(([dx,dz],i)=>[
      x+w*(dx*size*rough[i]+.047*level),
      h*(level+(level ? seams[i] : 0)), z+d*(dz*size*rough[i]-.025*level)]));
    const tint=new T.Color();
    function triangle(a,b,c,color,shade) {
      tint.setHex(color).multiplyScalar(shade);
      rockPositions.push(...a,...b,...c);
      for(let i=0;i<3;i++) rockColors.push(tint.r,tint.g,tint.b);
    }
    for (let k=0;k<beds.length-1;k++) for(let i=0;i<rim.length;i++) {
      const j=(i+1)%rim.length, a=rings[k][i],b=rings[k+1][i],c=rings[k][j],e=rings[k+1][j];
      const shade=.91+rough[i]*.09+Math.sin(7*i)*.05;
      triangle(a,b,c,pigments[k],shade); triangle(c,b,e,pigments[k],shade);
    }
    const top=rings.at(-1);
    for(let i=1;i<top.length-1;i++)triangle(top[0],top[i+1],top[i],0xd6b68f,1);
    for(const [ringIndex,topIndex] of [[0,4],[4,7],[7,11]]) {
      const points=rings[ringIndex], coords=points.map(p=>p[2]);
      const z0=Math.min(...coords),z1=Math.max(...coords), n=Math.max(4,Math.ceil((z1-z0)/2.5));
      const depth=(z1-z0)/n;
      for(let row=0;row<n;row++){
        const cz=z0+depth*(row+.5), hits=[];
        for(let i=0;i<points.length;i++){
          const a=points[i],b=points[(i+1)%points.length];
          if((a[2]<=cz)!==(b[2]<=cz))hits.push(a[0]+(b[0]-a[0])*(cz-a[2])/(b[2]-a[2]));
        }
        if(hits.length===2)wall((hits[0]+hits[1])*.5,cz,Math.abs(hits[0]-hits[1]),depth,h*beds[topIndex][0]);
      }
    }
  }
  function minehead(x,z,flip) {
    const iron=0x555c59, rust=0x967458;
    building(0x989b83,x,z,13,12,6.5); box(0x515856,x,6.69,z,14,.4,13);
    box(0x394443,x,2.5,z+6.06,7,5,.12);
    for(let k=-2;k<=2;k++) box(0xb9c2ae,x+k*2.4,5.37,z+6.1,1.67,.65,.12);
    for (const side of [-1,1]) {
      const xx=x+side*4;
      beam(iron,xx,6.8,z-4,xx,22,z-2,.73);
      beam(rust,xx,6.8,z+4,xx,22,z-2,.73);
    }
    for(let k=0;k<3;k++) {
      const y=7+k*4.5;
      beam(iron,x-4,y,z-3,x+4,y+4.5,z-3,.38);
      beam(iron,x+4,y,z-3,x-4,y+4.5,z-3,.38);
    }
    box(0xb5a086,x,22,z-2,10,1.35,4);
    for(const offset of [-2,2]) {
      frame.position.set(x+offset,24,z-2); frame.rotation.set(0,0,Math.PI/2);
      frame.scale.set(4,.85,4); record(drumGeo,steel,0x676559);
    }
    const stack=x+flip*11;
    building(0x776658,stack,z,4,4,4);
    part(drumGeo,0xa3937e,stack,11,z,2.25,16,2.25);
    for(let k=0;k<3;k++)part(drumGeo,0x8b5f4b,stack,16.1+k*1.1,z,2.3,.52,2.3);
    wall(stack,z,2.18,2.18,19); smoke.push(new T.Vector3(stack,19,z));
  }

  if (id === 'desert') {
    for (const [x,z,w,d,h] of [[-59,37,14,16,10],[64,55,24,19,15],[-94,-70,36,22,22],
      [44,-91,16,19,13],[-43,126,43,22,18],[117,-24,30,24,16],[116,129,56,27,24]]) {
      sandstone(x,z,w,d,h);
      sandstone(x+w*.44,z+d*.4,w*.45,d*.44,h*.41);
    }
    sandstone(-53,15,12,13,8);
    sandstone(-22,-5,11,14,7);
    const geology = new T.BufferGeometry();
    geology.setAttribute('position',new T.Float32BufferAttribute(rockPositions,3));
    geology.setAttribute('color',new T.Float32BufferAttribute(rockColors,3)); geology.computeVertexNormals();
    const outcrops=new T.Mesh(geology,new T.MeshStandardMaterial({vertexColors:true,roughness:.98,flatShading:true}));
    outcrops.castShadow=outcrops.receiveShadow=true; group.add(outcrops);
    // Supply depot and beacon on the far side of the sandy approach.
    const x=-83,z=77;
    for(let k=0;k<3;k++) {
      building(0xbfa17a,x+k*7,z,5.8,9,3.2);
      box(0x927d61,x+k*7,3.5,z,6.4,.65,9.4);
      box(0x4a4d42,x+k*7,1.2,z-4.53,2.8,2.4,.08);
    }
    building(0x806e54,-54,78,1.35,1.35,13);
    for(const side of [-1,1]) beam(0x5e5f50,-54,11.5,78,-54+side*2.1,13.5,78,.18);
    box(0xf7cc7b,-54,13.2,78,.45,.36,.45,light);
    // A supply tractor and its stranded fuel trailer mark the southern road.
    building(0x70654b,6,18,3.2,5.2,.88);
    box(0xbc9c72,6,1.88,19.25,3.2,2,2.5);
    box(0x414843,6,2.23,20.54,2.72,.76,.12);
    building(0x83765a,6,25,3.2,6.5,1.2);
    frame.position.set(6,1.8,25); frame.rotation.set(Math.PI/2,0,0);
    frame.scale.set(2.9,6.3,2.9); record(drumGeo,steel,0xb0a081);
    wall(6,25,2.9,6.3,3.25);
    for (const z of [16.3,19.6,23.3,26.9]) for (const side of [-1,1]) {
      frame.position.set(6+side*1.5,.66,z);frame.rotation.set(0,0,Math.PI/2);
      frame.scale.set(1.32,.56,1.32);record(drumGeo,steel,0x44453c);
    }
  } else if (id === 'odessa') {
    for(const [x,z,dir] of [[57,38,1],[-64,72,-1],[-86,-43,-1],[115,-104,1]]) minehead(x,z,dir);
    // A cut-and-cover loading tunnel and the elevated ore conveyor.
    building(0x858577,41,-69,20,10,6.6);
    box(0x464f4b,41,2.9,-63.9,15.7,5.8,.24);
    for (const x of [32.8,49.2]) box(0xa5a995,x,3.3,-63.6,.9,6.6,.7);
    for(let i=0;i<=8;i++) {
      const x=61+i*4,z=33-i*4.5;
      if(i%3===0)building(0x747c72,x,z,.75,1.3,7+i*.6);
      if(i===8)continue;
      beam(0x675e53,x,7+i*.6,z,x+4,7.6+i*.6,z-4.5,2.6,1.7);
      beam(0xa89e85,x,8.2+i*.6,z,x+4,8.8+i*.6,z-4.5,.5,3.2);
    }
    // The elevated belt empties into this screening plant.
    building(0x686d64,94,-8,8,8,5);
    frame.position.set(94,7.25,-8);frame.rotation.set(Math.PI,0,0);
    frame.scale.set(11,4.5,10);record(ledgeGeo,steel,0x9a8572);
    box(0x5c625d,94,9.8,-8,10,.65,8);
    for(const side of [-1,1]) box(0xb6a779,94+side*4.65,10.46,-8,.28,.95,7.8);
    beam(0x74634e,93,11.7,-3,94,10,-7,2.4,1.4);
    for (const x of [-44,-41.7]) box(0x5e5a4c,x,.026,0,.12,.07,330);
    for (let z=-165;z<165;z+=2.8) box(0x746349,-42.85,.025,z,3.65,.064,.42);
    // Ore wagons, lined steel hoppers and exposed running gear.
    for (const z of [25,34,43,76,85]) {
      const x=-42.85;
      building(0x525858,x,z,3,6.6,1.02);
      box(0x876f58,x,1.89,z,3.7,1.8,6.9); wall(x,z,3.7,6.9,2.79);
      part(boulderGeo,0x54524c,x,2.76,z,3.4,1.4,6.2,z*.031);
      for (const side of [-1,1]) {
        for(let j=-2;j<=2;j++) box(0x655e50,x+side*1.88,1.96,z+j*1.35,.10,1.65,.13);
      }
    }
  } else if (id === 'jaburo') {
    // Low water in a side canal. The submerged apron is level with the other
    // walkable surfaces. Dock buildings and portal columns carry the collision.
    box(0x427976,55,.014,0,12,.036,290);
    // A flooded slip opens off the main watercourse. Char's amphibious
    // unit enters the fight in this shallow water at (0,19).
    box(0x467c79,15,.017,19,68,.04,13);
    for(const z of [12.35,25.65]) {
      box(0x879690,15,.014,z,68,.032,.42);
      for(let x=-17;x<48;x+=4) box(0xd4b777,x,.038,z,.86,.014,.32);
    }
    for(let k=0;k<85;k++) box(0x719690,range(-18.5,48.7),.043,range(12.7,25.33),range(.45,2.9),.009,.08);
    for(let z=-141;z<141;z+=3.7) {
      box(0x679791,55+range(-4,4),.036,z,range(.8,3.8),.012,.095);
    }
    for(const side of [-1,1]) {
      for (const z of [-108,-58,0,56,108]) {
        const x=side*74;
        building(0x637875,x,z,21,24,11.5);
        const face=x-side*10.6;
        box(0x293e40,face,5.2,z,.55,10.4,19);
        for(let n=0;n<12;n++) box(0x546865,face-side*.3,.48+n*.81,z,.28,.69,17.7);
        box(0xb5ded1,face-side*.41,10.43,z,.32,.31,15,light);
        for(const n of [-1,1]) {
          box(0x92a6a0,face-side*.50,5.3,z+9.25*n,.7,10.6,.77);
          box(0xffbc73,face-side*.88,6.1,z+9.25*n,.15,3.7,.38,light);
        }
      }
    }
    // Cargo crane on the north apron, with its hook over the side canal.
    building(0x556c6c,47,68,4.2,5.5,2.3);
    box(0xb09b70,47,8.1,68,1.4,11.6,1.4);wall(47,68,1.4,1.4,14);
    box(0xc8af76,51.4,14.3,68,21,1.1,1.8);
    box(0x5c6868,42,14.4,68,3.7,2.55,2.1);
    beam(0x938363,47,10.4,68,55.5,14.1,68,.55);
    box(0x5f6970,58,11.35,68,.13,5,.13);
    box(0xdaa451,58,8.68,68,.9,.53,.75);
    for (const z of [-97,-50,0,50,97]) {
      for (const side of [-1,1]) {
        building(0x607773,side*48,z,2.6,3.8,18);
        beam(0x76918a,side*48,17.2,z,side*35,29.2,z,2.1,3.75);
        box(0xf6c48d,side*46.55,10.4,z,.35,4.3,1.3,light);
      }
      box(0x657e79,0,29.5,z,71,1.85,3.7);
      for(const x of [-24,-8,8,24]) box(0xc7ebe1,x,28.53,z,6.8,.15,1,light);
    }
    // A continuous rock face joins the vault to the floor outside the combat
    // limits. The gaps between distant props never open onto a false sky.
    const caveWall = new T.CylinderGeometry(302,320,104,72,4,true);
    const rim = caveWall.attributes.position, shades=[], stoneTint=new T.Color();
    for(let i=0;i<rim.count;i++){
      const x=rim.getX(i),z=rim.getZ(i),y=rim.getY(i),az=Math.atan2(x,z);
      const k=1+.035*Math.sin(11*az+y*.015)+.025*Math.cos(19*az-y*.022);
      rim.setXYZ(i,x*k,y+46,z*k);
      stoneTint.setHSL(.38,.12,.25+.035*Math.cos(6*az+y*.08)); shades.push(stoneTint.r,stoneTint.g,stoneTint.b);
    }
    caveWall.setAttribute('color',new T.Float32BufferAttribute(shades,3));caveWall.computeVertexNormals();
    group.add(new T.Mesh(caveWall,new T.MeshLambertMaterial({side:T.BackSide,vertexColors:true,flatShading:true})));
    const roof = new T.PlaneGeometry(615,615,50,50).rotateX(Math.PI/2);
    const pos = roof.attributes.position, color = new T.Color(), colors = [];
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),z=pos.getZ(i),wave=Math.sin(.043*x-.018*z)*Math.cos(.065*z);
      pos.setY(i,58+wave*9+range(-3,3)); color.setHSL(.36+random()*.032,.10,.27+wave*.035+range(0,.04));
      colors.push(color.r,color.g,color.b);
    }
    roof.setAttribute('color',new T.Float32BufferAttribute(colors,3)); roof.computeVertexNormals();
    group.add(new T.Mesh(roof,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})));
  }
  if(id==='blockade'){
    import('./reinforcements/models.js').then(async ({supportModel})=>{
      const ships=await Promise.all(['musai','archangel'].map(supportModel));
      for(const [i,ship] of ships.entries()){
        ship.position.set(i?107:-109,19+i*7,32-i*64);
        ship.rotation.y=i?.7:-.6;group.add(ship);
      }
    }).catch(e=>console.warn('함선 모델 로드 실패',e));
    const rail=0x52728a, plate=0x303c50, amber=0xffba59, cyan=0x64d8f5;
    for(const sign of [-1,1]){
      for(const x of [5.5,7.4,31,32.2,69]){
        box(rail,sign*x,.015,29,.13,.032,230);
        for(let z=-80;z<128;z+=8)box(x===7.4?amber:cyan,sign*x,.05,z,.17,.041,2.4,light);
      }
      // Modular gantry fields leave a clear central lane for boss charges.
      for(let z=-48;z<=118;z+=32){
        building(plate,sign*80,z,5,5,14);
        box(cyan,sign*80,12.3,z-2.52,2.2,.41,.09,light);
        beam(rail,sign*80,14.3,z,sign*58,23,z,1.75,1.3);
        beam(rail,sign*80,10.5,z,sign*80,14.2,z+32,1.18,1.4);
        box(plate,sign*73,1.7,z,5,3.4,11);
      }
      for(const [x,z,w,d,h] of [[35,-3,6,11,3],[38,17,10,7,4],[28,34,8,5,4],[29,58,6,6,4],
        [35,89,8,9,5],[19,110,7,6,4],[10,-9,6,4,2.7]]) {
        building(sign>0?0x4b4555:0x364657,sign*x,z,w,d,h);
        for(let n=-d/2+1;n<d/2;n+=1.25)box(rail,sign*x,h*.62,z+n,w+.08,h*.56,.16);
        box(amber,sign*x,h+.08,z,w*.72,.14,.26,light);
      }
      for(const z of [-91,-61,-31,-1,29,59,89,119,149,179]){
        building(plate,sign*99,z,8,24,8);
        box(rail,sign*99,9,z,10,2,25);
        box(cyan,sign*94.4,7,z,.15,.24,16,light);
      }
      const jointZ=128;
      building(plate,sign*47,jointZ,10,10,28);
      beam(rail,sign*47,27,jointZ,0,44,jointZ,3.2,4.4);
      beam(rail,sign*47,21,jointZ,0,37,jointZ,1.8,2.6);
      box(cyan,sign*46,22,jointZ-5.1,3.6,.34,.15,light);
      for(const z of [-52,10,60,97])box(rail,sign*69,.07,z,17,.10,.55);
    }
    const mark=0x8db1be;
    for(const [x,z,w,d] of [[0,12,19,18],[-45,49,16,14],[0,61,20,22],[0,95,25,21]]){
      for(const side of [-1,1]){
        box(mark,x+side*w/2,.041,z,.54,.047,d);
        box(mark,x,.041,z+side*d/2,w,.047,.54);
      }
    }
    // Communications array against the horizon, away from the capture zone.
    building(plate,-68,50,6,7,11);
    beam(rail,-68,11,50,-68,23,50,1.2);
    for(const y of [16,19,22]){
      box(rail,-68,y,50,12,.28,1);
      box(amber,-73.4,y+.24,50,.74,.30,1,light);
    }
    const entryLights=new T.Group();entryLights.name='발진 갑판 유도등';
    for(const sign of [-1,1]){
      const lamp=new T.PointLight(cyan,95,42,2);
      lamp.position.set(sign*21,8,94);entryLights.add(lamp);
    }
    group.add(entryLights);
  }
  for(const batch of batches.values()) {
    const mesh = new T.InstancedMesh(batch.shape,batch.material,batch.matrices.length);
    batch.matrices.forEach((matrix,i) => { mesh.setMatrixAt(i,matrix); mesh.setColorAt(i,batch.colors[i]); });
    mesh.castShadow = mesh.receiveShadow = batch.material!==light;
    mesh.computeBoundingSphere(); group.add(mesh);
  }
  const background = id==='blockade' ? orbitalSky(random) : id==='jaburo' ? new T.Color(spec.sky[0]) : skyTexture(...spec.sky,random);
  const fog = new T.Fog(...spec.fog);
  function dispose() {
    group.removeFromParent();
    group.traverse(node=>{ if(node.isInstancedMesh) node.dispose(); });
    for(const geometry of new Set(group.children.filter(o=>o.geometry).map(o=>o.geometry))) geometry.dispose();
    for(const material of new Set(group.children.filter(o=>o.material).map(o=>o.material))) {
      material.map?.dispose(); material.dispose();
    }
    background.dispose?.();
  }
  return {group,colliders,smoke,background,fog,dispose};
}

function capture(game) {
  const {scene,world}=game;
  // World registers the shell, textured ground and town prop group directly in
  // the scene; FX, rigs, lighting and landing zones are independent scene roots.
  const yard=installSortieYard(game);
  const statics=[world.ground, world.trees[0]?.parent, yard,
    scene.children.find(o=>o.material?.isShaderMaterial && o.renderOrder===-10)];
  const berths=scene.children.filter(o=>o.name==='E.F.S.F. 07 / erecting transporter');
  const visible=new Map([...statics,...berths].filter(Boolean).map(node=>[node,node.visible]));
  const hemi=scene.children.find(o=>o.isHemisphereLight);
  const sun=world.sun;
  const before={
    colliders:world.colliders,cgrid:world.cgrid,trees:world.trees,fields:world.fields,smokeSources:world.smokeSources,
    background:scene.background,fog:scene.fog,fxSmoke:game.fx.smokeSources,
    sun: [sun.color.clone(),sun.intensity,world.sunOffset.clone()],
    hemi:[hemi.color.clone(),hemi.groundColor.clone(),hemi.intensity],
  };
  return {visible,before,hemi};
}

export function setBattlefield(game,id) {
  const current=deployed.get(game);
  if ((current?.id ?? null)===(id ?? null)) return;
  const {scene,world}=game;
  if (!id) {
    if (!current) return;
    const {visible,before,hemi}=current;
    current.terrain.dispose();
    for (const [node,wasVisible] of visible) if (node.parent) node.visible=wasVisible;
    for(const key of ['colliders','cgrid','trees','fields','smokeSources']) world[key]=before[key];
    scene.background=before.background; scene.fog=before.fog;
    world.sun.color.copy(before.sun[0]); world.sun.intensity=before.sun[1]; world.sunOffset.copy(before.sun[2]);
    hemi.color.copy(before.hemi[0]); hemi.groundColor.copy(before.hemi[1]); hemi.intensity=before.hemi[2];
    game.fx.smokeSources=before.fxSmoke; game.fx.smokeAcc=0;
    world.follow(game.local?.pos ?? game.hero.pos); game.war._nav=null;
    deployed.delete(game);
    return;
  }

  const spec=fields[id];
  if (!spec) throw new Error('알 수 없는 전장 '+id);
  const terrain=buildBattlefield(game,id);
  const state=current ?? capture(game);
  current?.terrain.dispose();
  for(const node of state.visible.keys()) node.visible=false;
  world.colliders=[]; world.cgrid=new Map(); world.trees=[]; world.fields=[];
  for(const collider of terrain.colliders) world.addCollider(collider);
  world.smokeSources=game.fx.smokeSources=terrain.smoke; game.fx.smokeAcc=0;
  game.war._nav=null;
  world.sun.color.set(spec.sun[0]); world.sun.intensity=spec.sun[1]; world.sunOffset.set(...spec.sun.slice(2));
  state.hemi.color.set(spec.ambient[0]); state.hemi.groundColor.set(spec.ambient[1]); state.hemi.intensity=spec.ambient[2];
  world.follow(game.local?.pos ?? game.hero.pos);
  scene.add(terrain.group); scene.background=terrain.background; scene.fog=terrain.fog;
  state.terrain=terrain; state.id=id; deployed.set(game,state);
}
