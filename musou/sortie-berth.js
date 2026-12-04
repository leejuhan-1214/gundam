// The E.F.S.F. 07 low-loader in the original 0079 field yard (world.js).
// Its native scale is now set by the feet at the sortie origin, looking +Z.
// All solid surfaces and the toe ramp follow the same piston travel as heightAt.
const height = .34, parkedHeight = .015, width = 4.48, length = 6.95;
const rear = -5.12, nose = .86, rampEnd = rear + length;
const pool = new WeakMap();

function deckHeight(progress) {
  const u = Math.max(0, Math.min(1, (progress-.32)/.54));
  return height + (parkedHeight-height)*u*u*(3-2*u);
}

// Transfer the old carrier's sand-grey service lids, screw slots, paired inset
// traverse rails, striped edge paint and E.F.S.F. marking into one shared map.
function servicePlates(T) {
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas')
    : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(768,1152) : null;
  if (!canvas) return null;
  const w=canvas.width=768, h=canvas.height=1152, c=canvas.getContext('2d');
  if (!c) return null;
  let seed=7731;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const lines=(points, fill)=>{
    c.fillStyle=fill;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) c.lineTo(...points[i]);
    c.closePath();c.fill();
  };
  c.fillStyle='#77786b';c.fillRect(0,0,w,h);
  for(let row=0;row<8;row++){
    const y=14+row*141;
    for(let col=0;col<4;col++){
      const x=35+col*175, pw=170, ph=136, clip=6;
      const corners=[[x+clip,y],[x+pw-clip,y],[x+pw,y+clip],[x+pw,y+ph-clip],[x+pw-clip,y+ph],[x+clip,y+ph],[x,y+ph-clip],[x,y+clip]];
      lines(corners,'#434c49');c.save();c.translate(1,1);c.scale(1,1);
      const shade=121+Math.floor(random()*11);
      lines(corners.map(([a,b])=>[x+(a-x)*.978,y+(b-y)*.970]),'rgb('+[shade+10,shade+8,shade-4].join(',')+')');c.restore();
      c.fillStyle='#aaa994';c.fillRect(x+7,y+2,pw-19,1.15);
      for(const xx of [x+11,x+pw-13])for(const yy of [y+10,y+ph-12]){
        c.fillStyle='#545850';c.beginPath();c.arc(xx,yy,2.7,0,Math.PI*2);c.fill();
        c.fillStyle='#b8b7a1';c.fillRect(xx-1.45,yy-1.3,2.7,1);
      }
      if((col===0||col===3) && row%3===1) {
        for(let i=0;i<8;i++){
          c.fillStyle='#59645c';c.fillRect(x+24,y+24+i*12,pw-48,5);
          c.fillStyle='#949885';c.fillRect(x+24,y+29+i*12,pw-48,2);
        }
      } else if(row%2===col%2) {
        c.fillStyle='#505b53';c.fillRect(x+pw/2-14,y+ph-19,28,6);
        c.fillStyle='#b6b5a0';c.fillRect(x+pw/2-12,y+ph-15,24,2);
      }
    }
  }
  for(const x of [11,737]){
    c.fillStyle='#665e47';c.fillRect(x,5,20,h-10);
    c.save();c.beginPath();c.rect(x,5,20,h-10);c.clip();
    for(let y=-10;y<h+20;y+=38)lines([[x,y+17],[x+21,y-4],[x+21,y+10],[x,y+31]],'#c3a665');
    c.restore();
  }
  for(const x of [147,613]){
    c.fillStyle='#555c52';c.fillRect(x,17,8,h-34);
    c.fillStyle='#b3b2a1';c.fillRect(x+2,17,2,h-34);
  }
  c.save();c.translate(689,1000);c.rotate(-Math.PI/2);c.fillStyle='#d3cbb1';
  c.font='bold 24px monospace';c.fillText('E.F.S.F.  /  07',0,0);c.restore();
  c.save();c.translate(83,264);c.rotate(Math.PI/2);c.fillStyle='#d0c7a4';c.font='bold 22px monospace';c.fillText('07',0,0);c.restore();
  for(let i=0;i<6500;i++){
    c.fillStyle=i%3?'rgba(39,47,43,.12)':'rgba(231,225,200,.20)';
    c.fillRect(random()*w,random()*h,random()*5+.6,random()*1.4+.5);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

function forge(T) {
  const solidMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.78});
  const texture=servicePlates(T);
  const deckMat=new T.MeshStandardMaterial({map:texture,color:texture?0xffffff:0x938d78,roughness:.78,metalness:.25});
  const cube=new T.BoxGeometry(1,1,1), roller=new T.CylinderGeometry(.5,.5,1,14,1);
  // An octagon extruded vertically: on this carrier the corners are cut off,
  // not rounded like organic forms. Make this normalized master only once.
  const shape=new T.Shape();
  [[-.43,-.5],[.43,-.5],[.5,-.45],[.5,.45],[.43,.5],[-.43,.5],[-.5,.45],[-.5,-.45]]
    .forEach(([x,y],i)=>i ? shape.lineTo(x,y) : shape.moveTo(x,y));shape.closePath();
  const casting=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});casting.rotateX(-Math.PI/2);casting.translate(0,-.5,0);
  const pos=new T.Vector3(),axis=new T.Vector3(0,1,0),quat=new T.Quaternion(),euler=new T.Euler();
  const sz=new T.Vector3(),mat=new T.Matrix4(),nm=new T.Matrix3(),col=new T.Color(),v=new T.Vector3(),n=new T.Vector3();
  const buffers=[];
  function batch(name) {
    const positions=[],normals=[],colors=[],indices=[];
    function part(src,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      pos.set(x,y,z);sz.set(w,h,d);euler.set(rx,ry,rz);quat.setFromEuler(euler);
      commit(src,color);
    }
    function commit(src,color){
      mat.compose(pos,quat,sz);nm.getNormalMatrix(mat);col.setHex(color);
      const p=src.attributes.position,no=src.attributes.normal,off=positions.length/3;
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(mat);n.fromBufferAttribute(no,i).applyNormalMatrix(nm);
        positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colors.push(col.r,col.g,col.b);
      }
      if(src.index)for(const i of src.index.array) indices.push(off+i);
      else for(let i=0;i<p.count;i++) indices.push(off+i);
    }
    function bar(color,from,to,thick,deep){
      pos.fromArray(from);v.fromArray(to).sub(pos);const len=v.length();
      pos.addScaledVector(v,.5);quat.setFromUnitVectors(axis,v.multiplyScalar(1/len));
      sz.set(thick,len,deep);commit(cube,color);
    }
    return {
      block:(color,...args)=>part(cube,color,...args),
      slab:(color,...args)=>part(casting,color,...args),
      wheel:(color,x,y,z,diameter,thick)=>part(roller,color,x,y,z,diameter,thick,diameter,0,0,Math.PI/2),
      bar,
      finish(){
        const g=new T.BufferGeometry();
        for(const [key,arr] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3));
        g.setIndex(indices);g.computeBoundingSphere();g.name=name;buffers.push(g);return g;
      }
    };
  }
  const rail=0x596463, rubber=0x414542, machined=0xa5aaa0, sand=0xbe9769;
  const orange=0xb97349, stripe=0xd7bc80, dark=0x504e46, stone=0x9c977f;
  const m=(rear+nose)/2, d=nose-rear;
  const pit=batch('07 / wheel well');
  pit.slab(0x686c60,0,.005,m,width,.011,d+.05);
  for(const s of [-1,1]){
    pit.block(0x777b6b,s*2.205,.009,m,.061,.014,d-.16);
    for(const z of [-4.65,-2.95,-1.24,.40])pit.block(0xb4ad8d,s*2.205,.019,z,.062,.006,.20);
  }
  const base=batch('07 / recessed transporter');
  base.slab(0x6a5e4c,0,.122,m,3.82,.238,d-.11);
  base.slab(sand,0,.239,m,4.13,.139,d-.025);
  base.slab(0xb6a185,0,.299,m,4.12,.067,d-.035);
  for(const s of [-1,1]) {
    const x=s*2.045;
    base.block(orange,x,.235,m,.13,.135,d-.24);
    base.block(dark,s*1.954,.315,m,.074,.041,d-.18);
    // Eight mounted road wheels on each side, as on the full-scale transporter.
    for(let i=0;i<8;i++){
      const z=rear+.44+i*.717;
      base.wheel(rubber,s*2.037,.132,z,.262,.166);
      base.wheel(0x796e5a,s*2.121,.132,z,.179,.023);
      base.wheel(machined,s*2.139,.132,z,.089,.016);
      base.block(stripe,s*2.116,.259,z,.011,.031,.222);
    }
    for(const z of [rear+.25,nose-.25]){
      base.block(rail,s*1.896,.088,z,.24,.145,.29);
      base.slab(stone,s*1.896,.031,z,.29,.056,.36);
    }
    for(const z of [rear+.68,rear+2.08,rear+3.47,rear+4.87]){
      base.block(rail,s*2.105,.213,z,.061,.132,.50);
      base.block(stone,s*2.14,.224,z,.015,.037,.274);
    }
  }
  const grips=batch('07 / retractable cradle guide jaws');
  for(const s of [-1,1]){
    grips.block(rail,s*1.985,.356,m,.115,.061,d-.34);
    grips.block(machined,s*1.985,.389,m,.052,.013,d-.46);
    for(const z of [rear+.60,rear+2.03,rear+3.63,rear+5.17]){
      grips.slab(0x795d42,s*2.008,.363,z,.36,.092,.55);
      grips.slab(orange,s*2.045,.429,z,.236,.109,.421);
      grips.block(dark,s*2.038,.503,z,.110,.063,.34);
      grips.block(machined,s*2.035,.542,z,.056,.024,.265);
      grips.bar(0xc39260,[s*2.165,.398,z],[s*1.984,.548,z],.070,.27);
      grips.wheel(0x817d6f,s*2.16,.417,z,.088,.03);
    }
  }
  // Painted upper surface, inset between the guide faces.
  const deck=new T.PlaneGeometry(3.895,d-.11);deck.rotateX(-Math.PI/2);deck.translate(0,height,m);deck.name='07 / service lids';buffers.push(deck);
  const ramp=batch('07 / loading apron');
  const run=rampEnd-nose;
  // Local ramp coordinates start at the nose. A single rigidly scaled wedge
  // keeps both endpoints flush while the loader sinks into its service pit.
  const incline=Math.atan2(height,run),span=Math.hypot(height,run);
  ramp.block(0xb3a084,0,height/2-.012,run/2,4.065,.025,span,incline);
  for(const s of [-1,1]){
    ramp.block(stripe,s*1.923,height/2+.001,run/2,.068,.013,span,incline);
    ramp.block(rail,s*1.867,height/2+.001,run/2,.019,.014,span,incline);
  }
  for(let k=1;k<7;k++){
    const zz=k*run/7,yy=height*(1-zz/run);
    ramp.block(0x887e6d,0,yy+.002,zz,3.55,.012,.026,incline);
  }
  // Closed cheeks keep its side profile substantial at ground level.
  for(const s of [-1,1]) {
    const x=s*1.995;
    ramp.bar(0x8c7961,[x,.012,0],[x,height-.01,0],.048,.044);
    ramp.bar(0x8c7961,[x,.012,run],[x,.012,0],.048,.034);
    ramp.bar(0xaf926c,[x,height-.01,0],[x,.012,run],.048,.034);
  }
  const result={refs:0,pit:pit.finish(),base:base.finish(),grips:grips.finish(),deck,ramp:ramp.finish(),solidMat,deckMat};
  cube.dispose();roller.dispose();casting.dispose();
  result.dispose=()=>{buffers.forEach(g=>g.dispose());texture?.dispose();solidMat.dispose();deckMat.dispose();};
  return result;
}

// One instance per physical sortie slot. Its owning scene can keep the recessed
// deck parked after the intro, then call update(0) on it for the next deployment.
export function createSortieBerth(T) {
  let shared=pool.get(T);
  if(!shared){shared=forge(T);pool.set(T,shared);}
  shared.refs++;
  const group=new T.Group();group.name='E.F.S.F. 07 / erecting transporter';
  function install(geometry,material){
    const mesh=new T.Mesh(geometry,material);mesh.name=geometry.name;
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }
  const pit=install(shared.pit,shared.solidMat);
  const base=install(shared.base,shared.solidMat);
  const top=install(shared.deck,shared.deckMat);
  const guides=install(shared.grips,shared.solidMat);
  const ramp=install(shared.ramp,shared.solidMat);ramp.position.z=nose;
  pit.castShadow=false;top.castShadow=false;
  let disposed=false,last=-1;
  function update(progress){
    const p=Math.max(0,Math.min(1,progress)),h=deckHeight(p);
    if(last!==p){
      base.position.y=top.position.y=h-height;
      const release=Math.max(0,Math.min(1,(p-.14)/.52));
      guides.position.y=h-height-.222*release*release*(3-2*release);
      ramp.scale.y=h/height;
      last=p;
    }
    return h;
  }
  function dispose(){
    if(disposed)return;
    disposed=true;group.removeFromParent();group.clear();
    if(--shared.refs===0){shared.dispose();pool.delete(T);}
  }
  update(0);
  return {group,deckHeight:height,width,length,update,heightAt:deckHeight,dispose};
}
