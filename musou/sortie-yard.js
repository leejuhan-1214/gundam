// The first simulator's Maintenance Bay 07, fitted around the Side 7 spawn.
// The shutter, galleries and half roof sit behind the three pilot positions.
// The open apron faces +Z, toward the plaza and clear of the play camera.
import * as T from 'three';

const installed = new WeakMap();
const rear = -32.6, side = 12.9, height = 6.25;
const apronDepth=24.5;

export function insideSortieYard(x,z) {
  return Math.abs(x)<=side && z>=rear && z<=rear+apronDepth;
}

function canvasTexture(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function apronMarkings() {
  return canvasTexture(768,768,(g,w,h)=>{
    // Local drawing units are metres. The ramp and two wingman positions
    // share this painted floor; fine lines remain flush with the map surface.
    g.fillStyle='#8f918a';g.fillRect(0,0,w,h);
    let seed=79;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<19000;i++) {
      g.fillStyle=i%3?'rgba(39,45,46,.064)':'rgba(232,226,201,.10)';
      g.fillRect(random()*w,random()*h,.6+random()*1.7,.6+random()*1.9);
    }
    g.scale(w/27,h/24.5);g.translate(13.5,0);
    function line(x,z,x1,z1,color,width) {
      g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,z);g.lineTo(x1,z1);g.stroke();
    }
    for(let x=-13.2;x<13.4;x+=2.85) line(x,0,x,24.5,'#686d68',.024);
    for(let z=.3;z<24.5;z+=3.3) line(-13.5,z,13.5,z,'#686d68',.027);
    for(const s of [-1,1]) {
      for (const x of [8.95,9.14]) line(s*x,.22,s*x,24.48,'#e1bc55',x===8.95?.095:.034);
      line(s*10.8,.25,s*10.8,24.48,'#555d59',.15);
      for(let z=.35;z<24.3;z+=.27) line(s*10.88,z,s*10.72,z,'#93958a',.05);
      for(const z of [5.4,12.4,19.4]) {
        line(s*8.95,z,s*8.3,z,'#e1bc55',.075);
        for(let i=0;i<4;i++)line(s*9.4,z+.44*i,s*9.94,z-.30+.44*i,'#d8b35c',.11);
      }
    }
    for(const [x,z] of [[0,16.6],[-5,12.6],[5,12.6]]) {
      for(const s of [-1,1]) for(const dz of [-1,1]) {
        const cx=x+s*1.65,cz=z+dz*2.65;
        line(cx,cz,cx-s*.56,cz,'#ece5cc',.06);
        line(cx,cz,cx,cz-dz*.65,'#ece5cc',.06);
      }
    }
  });
}

function bayPlaque() {
  return canvasTexture(512,320,(g,w,h)=>{
    const tone=g.createLinearGradient(0,0,w,h);
    tone.addColorStop(0,'#344b54');tone.addColorStop(1,'#25353c');g.fillStyle=tone;g.fillRect(0,0,w,h);
    g.textBaseline='alphabetic';g.fillStyle='#d2d8d1';g.font='600 27px sans-serif';g.fillText('MAINTENANCE BAY',25,44);
    g.fillStyle='#f1d38b';g.font='bold 206px Arial, sans-serif';g.fillText('07',18,230);
    g.fillStyle='#9daeb0';g.fillRect(26,253,w-52,2);g.font='19px monospace';g.fillText('SERVICE ACCESS',25,285);
    g.fillStyle='#859297';for(const x of [10,w-10])for(const y of [10,h-10]){g.beginPath();g.arc(x,y,2.6,0,Math.PI*2);g.fill();}
  });
}

export function installSortieYard(game) {
  const {scene,world}=game;
  if(installed.has(scene))return installed.get(scene);
  const yard=new T.Group();yard.name='HANGAR-07 / Side 7 maintenance yard';
  const walls=[], opaque=[], lights=[];
  const transform=new T.Object3D(), a=new T.Vector3(), b=new T.Vector3(), axis=new T.Vector3(0,1,0);
  const panel=0x67777a, steel=0x465258, trim=0x929d99, dark=0x343f45,
    concrete=0xa2a296, gold=0xc49a47, glass=0x7695a1;
  function put(batch,color) {transform.updateMatrix();batch.push([transform.matrix.clone(),new T.Color(color)]);}
  function box(x,y,z,w,h,d,color,batch=opaque) {
    transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.quaternion.identity();put(batch,color);
  }
  function bar(x,y,z,x1,y1,z1,w,d,color) {
    a.set(x,y,z);b.set(x1,y1,z1);transform.position.lerpVectors(a,b,.5);
    transform.scale.set(w,a.distanceTo(b),d);transform.quaternion.setFromUnitVectors(axis,b.sub(a).normalize());put(opaque,color);
  }
  function wall(x,z,w,d,h) {walls.push({x0:x-w/2,z0:z-d/2,x1:x+w/2,z1:z+d/2,h});}
  function facade(x,z,w,d,h,color) {box(x,h/2,z,w,h,d,color);wall(x,z,w,d,h);}

  // Rear shutter. A recessed bay, rolled slats and machined vertical tracks
  // give its door a separate silhouette from the flanking service wings.
  facade(0,rear,side*2+.48,.62,height,panel);
  box(0,.38,rear+.34,side*2,.74,.16,concrete);
  box(0,2.30,rear+.40,5.83,4.60,.19,dark);
  for(let n=0;n<25;n++) {
    const y=.09+.176*n;
    box(0,y,rear+.54,5.34,.15,.105,n%5===0?0x7f8b87:0x73817e);
    box(0,y+.063,rear+.60,5.32,.021,.028,trim);
  }
  for(const s of [-1,1]) {
    box(s*2.81,2.27,rear+.56,.21,4.54,.36,steel);
    box(s*2.70,2.27,rear+.75,.056,4.52,.08,trim);
    box(s*3.03,.88,rear+.50,.14,.42,.14,dark);
    box(s*3.03,.97,rear+.58,.062,.13,.028,0xffbd55,lights);
    for(let n=0;n<40;n++)box(s*(3.2+n*.24),3.27,rear+.38,.032,5.80,.068,0x80908d);
    // Ribbon windows, with a light lower reflection and metal mullions.
    box(s*7.80,4.86,rear+.47,8.98,.90,.14,dark);
    for(let n=0;n<12;n++) {
      const x=s*(3.72+.748*n);
      box(x,4.86,rear+.57,.68,.72,.065,n%4===1?0x829eaa:glass);
      box(x,4.60,rear+.609,.67,.12,.025,0x9eaead);
    }
    for(const x of [s*5.9,s*10.7]) {
      box(x,.80,rear+.49,.95,1.60,.11,dark); box(x,.76,rear+.56,.78,1.48,.07,steel);
      box(x,1.09,rear+.61,.42,.36,.03,glass);box(x+s*.26,.68,rear+.62,.08,.15,.035,trim);
    }
  }
  box(0,4.66,rear+.53,6.16,.23,.48,steel);
  box(0,4.51,rear+.78,3.94,.034,.07,0xffe5b7,lights);

  // Side galleries stop well behind the three exits. The rear half provides
  // the signature clerestory and roof; the front and centre stay open to the sky.
  for(const s of [-1,1]) {
    const x=s*side;
    facade(x,-27.29,.46,10.65,height,panel);
    box(x-s*.25,.38,-27.29,.18,.74,10.65,concrete);
    for(let z=rear+.45;z<-21.92;z+=.27)box(x-s*.275,3.24,z,.085,5.8,.036,0x85928e);
    for(const y of [1.52,3.71]) {
      box(x-s*.64,y,-27.24,1.06,.16,10.43,steel);
      box(x-s*1.14,y,-27.24,.13,.14,10.47,trim);
      box(x-s*1.15,y+.37,-27.24,.055,.058,10.48,gold);
      box(x-s*1.15,y+.19,-27.24,.035,.035,10.46,trim);
      for(let z=rear+.49;z<-22.03;z+=.89)box(x-s*1.15,y+.19,z,.05,.38,.05,steel);
      for(let z=rear+1.10;z<-22.15;z+=2.65)bar(x-s*.22,y-.60,z,x-s*1.12,y-.09,z,.095,.10,steel);
    }
    box(x-s*.33,4.94,-27.3,.10,.80,9.90,dark);
    for(let i=0;i<12;i++) {
      const z=rear+1.0+i*.81;
      box(x-s*.407,4.94,z,.055,.64,.73,glass);
      box(x-s*.443,4.70,z,.024,.12,.72,0x9eaead);
    }
    // An exposed continuation of the galleries reads in the reverse shot too.
    // No solid wall crosses a wingman's way out of the dock.
    for(const z of [-20.9,-18.6,-16.3]) {
      box(x-s*.48,1.77,z,.13,3.54,.15,steel);
      bar(x-s*.48,.40,z,x-s*1.14,1.40,z,.083,.08,trim);
      bar(x-s*.48,2.50,z,x-s*1.14,3.59,z,.083,.08,trim);
      wall(x-s*.48,z,.16,.17,3.71);
    }
    for(const y of [1.52,3.71]) {
      box(x-s*.75,y,-19.18,.95,.14,5.94,steel);
      box(x-s*1.14,y+.37,-19.18,.055,.058,5.94,gold);
      box(x-s*1.15,y+.18,-19.18,.035,.035,5.94,trim);
      for(let z=-21.65;z<-16.2;z+=.89)box(x-s*1.15,y+.19,z,.05,.38,.05,steel);
      box(x-s*.78,y+.37,-16.22,.80,.055,.055,gold);
    }
    // Visible column bases are the same footprint queried by the native
    // player, ordinary troops, projectiles and camera collision grid.
    for(const z of [-31.65,-26.3,-21.1]) {
      const cx=s*(side-.40);
      box(cx,.18,z,.78,.36,.84,concrete);
      box(cx,3.25,z,.35,6.15,.45,steel);
      box(cx-s*.19,3.25,z,.095,6.15,.53,trim);
      wall(cx,z,.78,.84,6.35);
      bar(cx,5.08,z,cx-s*1.38,6.18,z,.17,.22,steel);
    }
    // A shallow, glazed flight-line control cabin under the left gallery.
    // Its blue-black fascia and ochre base recall the former outdoor gantry.
    if(s<0) {
      const cx=-9.46,cz=-29.7;
      facade(cx,cz,3.1,1.85,2.62,0x87918b);
      box(cx,1.62,cz+.94,3.13,.52,.12,dark);
      for(let i=-2;i<=2;i++)box(cx+i*.59,1.62,cz+1.017,.52,.39,.05,0x648795);
      box(cx,1.35,cz+1.02,3.18,.07,.09,gold);
      box(cx,2.61,cz,3.32,.19,2.06,0xa6afa4);
    }
  }

  // Two open-web portal frames and a short canopy on the shutter side.
  // Overhead steel is deliberately clear of the game's two-dimensional AABBs.
  box(0,6.45,-29.50,26.4,.15,6.5,0x737f7e);
  for(const z of [-31.65,-26.3,-21.1]) {
    box(0,6.29,z,25.65,.15,.26,steel);
    box(0,5.81,z,24.83,.09,.19,trim);
    for(let i=0;i<16;i++) {
      const l=-12.42+i*1.55;
      bar(l,5.82,z,l+.77,6.25,z,.084,.090,steel);
      bar(l+.77,6.25,z,l+1.55,5.82,z,.084,.090,steel);
    }
    for(const x of [-7.8,0,7.8]) {
      box(x,5.73,z,.98,.090,.21,dark);
      box(x,5.669,z,.84,.025,.15,0xffebc8,lights);
    }
  }
  for(const x of [-11.5,-8.2,-4.2,0,4.2,8.2,11.5])box(x,6.30,-27.0,.105,.16,11.9,steel);

  const cube=new T.BoxGeometry(1,1,1);
  function addBatch(entries,material,name,shadow) {
    const mesh=new T.InstancedMesh(cube,material,entries.length);
    entries.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    mesh.name=name;mesh.receiveShadow=mesh.castShadow=shadow;
    mesh.computeBoundingSphere();yard.add(mesh);
  }
  addBatch(opaque,new T.MeshStandardMaterial({roughness:.78,metalness:.26}), 'Portal frames, shutter and galleries', true);
  addBatch(lights,new T.MeshBasicMaterial({toneMapped:false}), 'Bay lighting',false);

  const badge=new T.Mesh(new T.PlaneGeometry(3.08,1.93),new T.MeshStandardMaterial({map:bayPlaque(),roughness:.8}));
  badge.name='Maintenance Bay 07';badge.position.set(-5.95,2.99,rear+.64);yard.add(badge);
  const floor=new T.Mesh(new T.PlaneGeometry(27,apronDepth),new T.MeshStandardMaterial({map:apronMarkings(),roughness:.94}));
  floor.name='Painted departure apron';floor.rotation.x=-Math.PI/2;
  floor.position.set(0,.012,rear+apronDepth/2);floor.receiveShadow=true;yard.add(floor);

  // A few of the original plaza trees are in this exact parcel. Replant them
  // beyond the back wall instead of letting their crowns cut through the roof.
  for(const tree of world.trees) {
    const {x,z}=tree.position;
    if(Math.abs(x)<side+2.6 && z>rear-3 && z<-20)tree.position.z=rear-5-Math.abs(x)*.15;
  }
  for(const collider of walls)world.addCollider(collider);
  if(game.war)game.war._nav=null;
  import('./reinforcements/models.js').then(({supportModel})=>supportModel('haro')).then(haro=>{
    haro.position.set(-6.4,.02,-15.8);yard.add(haro);
  }).catch(e=>console.warn('하로 모델 로드 실패',e));
  scene.add(yard);installed.set(scene,yard);
  return yard;
}
