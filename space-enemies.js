import { buildMaFrames } from './ma-frames.js';
import { finishZeong } from './zeong-castings.js';
import { pressedArmorPaint } from './zeon-coating.js';
// Original Mobile Suit Gundam mobile armor meshes. Local +Z is forward and +Y is up.
// Silhouette and color reference: https://gundam-official.com/series/mobile-suit-gundam/mecha
const assetCache = new WeakMap();
const zeongModels=new WeakMap();
export function registerZeongModel(T,model){
  model.name='MSN-02 Zeong · Kunihiro Ando';
  model.traverse(node=>{
    if(!node.isMesh)return;
    node.castShadow=node.receiveShadow=true;
    if(node.material.name==='Zeong enamel')node.material=pressedArmorPaint(T);
  });
  finishZeong(T,model);
  zeongModels.set(T,model);
}
const tau = 2 * Math.PI;

function buildKit(T) {
  const vec = (a) => new T.Vector3(...a);
  const group = (name, parent, at = [0, 0, 0]) => {
    const g = new T.Group(); g.name = name; g.position.fromArray(at); parent?.add(g); return g;
  };
  function repivot(node, xyz) {
    const offset=vec(xyz);node.position.add(offset);
    for(const child of node.children)child.position.sub(offset);
  }
  const box = new T.BoxGeometry(1, 1, 1);
  const sphere = new T.SphereGeometry(1, 28, 16);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 28);
  const fromY = new T.Vector3(0, 1, 0);
  const surfaces = [
    new T.MeshStandardMaterial({vertexColors:true, metalness:.52, roughness:.43, side:T.DoubleSide}),
    new T.MeshStandardMaterial({vertexColors:true, metalness:.82, roughness:.24, side:T.DoubleSide}),
    new T.MeshBasicMaterial({vertexColors:true, toneMapped:false, side:T.DoubleSide}),
  ];
  surfaces.push(pressedArmorPaint(T));
  const graphite = 0x313640, rubber = 0x171e28, metal = 0x767b83, light = 0xafd4ed;
  const green = 0x228f81, gShade = 0x176d69, mint = 0x46aa97;
  const navy = 0x334568, darkBlue = 0x293851, blue = 0x526b92, pale = 0x8898b5;
  const red = 0xa44548, pink = 0xc37983, ochre = 0xc79741;

  function add(g, geo, color, at=[0,0,0], size=[1,1,1], rotation=[0,0,0], mode=0) {
    const shade=new T.Color(color);
    if(mode===0 && geo.userData.armorUV && Math.max(shade.r,shade.g,shade.b)>.103)mode=3;
    const obj = new T.Mesh(geo,surfaces[mode]);
    obj.position.fromArray(at); obj.scale.fromArray(size); obj.rotation.set(...rotation);
    obj.userData.paint = color; obj.userData.mode = mode; g.add(obj); return obj;
  }
  const block = (g, c, p, s, r) => add(g,box,c,p,s,r);
  const orb = (g,c,p,s,r,mode) => add(g,sphere,c,p,s,r,mode);
  function tube(g,c,a,b,r,mode=0,rEnd=r) {
    const d=vec(b).sub(vec(a)), len=d.length();
    const geo=rEnd===r ? cylinder : new T.CylinderGeometry(rEnd/r,1,1,28);
    const n=add(g,geo,c,vec(a).addScaledVector(d,.5).toArray(),[r,len,r],[0,0,0],mode);
    n.quaternion.setFromUnitVectors(fromY,d.normalize()); return n;
  }
  // Smooth armor from cross-sections. Sectors leave true seams between the skirt plates.
  function shell(rows, power=2, start=0, end=tau, n=48) {
    const arr=[], uv=[], idx=[], cp=x=>Math.sign(x)*Math.pow(Math.abs(x),2/power);
    const span=Math.max(...rows.map(r=>Math.max(r[1],r[2]))), ymin=rows[0][0], ymax=rows.at(-1)[0];
    for(const [y,rx,rz,z=0,x=0] of rows)for(let i=0;i<=n;i++) {
      const a=start+(end-start)*i/n;
      arr.push(x+rx*cp(Math.sin(a)),y,z+rz*cp(Math.cos(a)));
      uv.push(a/tau*4.0+.079, (y-ymin)/Math.max(.1,ymax-ymin)*.88+.06);
    }
    const w=n+1;
    for(let r=0;r<rows.length-1;r++)for(let s=0;s<n;s++){
      const i=r*w+s;idx.push(i,i+1,i+w,i+1,i+w+1,i+w);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.userData.armorUV=span>1.05 && ymax-ymin>.38;geo.setIndex(idx);geo.computeVertexNormals();return geo;
  }
  // A wedge is a closed, beveled plate with a central ridge. End points run along the longest axis.
  function plate(g, color, path, thickness, lift=[0,1,0]) {
    const cent=path.reduce((acc,p)=>acc.add(vec(p)),new T.Vector3()).multiplyScalar(1/path.length);
    const t=vec(lift).multiplyScalar(thickness),points=[],idx=[],n=path.length;
    for (const rim of [0,1])for(const p of path) {
      const q=vec(p);if(rim)q.lerp(cent,.045).addScaledVector(t,.26);points.push(...q.toArray());
    }
    points.push(...cent.clone().add(t).toArray(),...cent.clone().addScaledVector(t,-.36).toArray());
    for(let i=0;i<n;i++) {const j=(i+1)%n;idx.push(i,i+n,j+n,i,j+n,j,i+n,2*n,j+n,i,j,2*n+1);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(idx);geo.computeVertexNormals();
    add(g,geo,color);
  }
  // Each moving part becomes at most three draws. Prototypes and packed buffers are shared.
  function batch(g) {
    // Static trim inherits its joint transform once. It does not cost another draw per engine or fin.
    for(const part of [...g.children])if(part.isGroup && /^(Engine|Bit stabilizer|Port tailplane|Starboard tailplane|Pauldron|Broadside|Radial armor|Separation hull|Trim|Housing)/.test(part.name)){
      part.updateMatrix();
      for(const sub of [...part.children]){sub.updateMatrix();sub.applyMatrix4(part.matrix);g.add(sub);}
      g.remove(part);
    }
    for(const part of g.children.filter(c=>c.isGroup))batch(part);
    const bins=surfaces.map(()=>[]);for(const o of [...g.children])if(o.isMesh){bins[o.userData.mode].push(o);g.remove(o);}
    bins.forEach((bin,mode)=>{
      if(!bin.length)return;const pp=[],nn=[],cc=[],ii=[],uu=[];
      const q=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3(),col=new T.Color();
      for(const o of bin){
        o.updateMatrix();const ge=o.geometry;nm.getNormalMatrix(o.matrix);col.setHex(o.userData.paint);
        const p=ge.attributes.position, normal=ge.attributes.normal,k=pp.length/3;
        for(let i=0;i<p.count;i++){
          q.fromBufferAttribute(p,i).applyMatrix4(o.matrix);n.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize();
          if(mode===3)uu.push(ge.attributes.uv.getX(i),ge.attributes.uv.getY(i));
          pp.push(q.x,q.y,q.z);nn.push(n.x,n.y,n.z);cc.push(col.r,col.g,col.b);
        }
        const a=ge.index?.array;if(a)for(const j of a)ii.push(k+j);else for(let j=0;j<p.count;j++)ii.push(k+j);
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));geo.setAttribute('color',new T.Float32BufferAttribute(cc,3));
      if(mode===3)geo.setAttribute('uv',new T.Float32BufferAttribute(uu,2));
      geo.setIndex(ii);geo.computeBoundingSphere();const mesh=new T.Mesh(geo,surfaces[mode]);
      mesh.name=g.name+(mode===2?' illuminated optics':' armor');mesh.castShadow=mode!==2;mesh.receiveShadow=mode!==2;g.add(mesh);
    });
  }
  // Faceted rectangular armor loft, for noncircular machined struts and fins.
  function girder(g,c,a,b,w,h,endW=w,endH=h) {
    const d=vec(b).sub(vec(a)),len=d.length();
    const node=add(g,shell([[0,w*.73,h*.73],[len*.10,w,h],[len*.85,endW,endH],
      [len,endW*.73,endH*.73]],4,0,tau,12),c,a);node.quaternion.setFromUnitVectors(fromY,d.normalize());
  }
  function trace(g,c,points,r=.045) {
    const curve=new T.CatmullRomCurve3(points.map(vec),false,'centripetal');
    add(g,new T.TubeGeometry(curve,Math.max(6,points.length*3),r,6,false),c);
  }
  function bullseye(g,p,dir,r,glow) {
    const start=vec(p),v=vec(dir).normalize(),at=t=>start.clone().addScaledVector(v,t*r).toArray();
    tube(g,graphite,at(-.38),at(.02),r);tube(g,metal,at(.015),at(.09),r*.82,1);
    tube(g,rubber,at(.091),at(.11),r*.67);tube(g,glow,at(.112),at(.14),r*.44,2);
  }
  // Axisymmetric bell, recessed concentric combustion chamber and recessed emission disk.
  function exhaust(g, pos, direction, radius, length) {
    const h=group('Engine',g,pos);h.quaternion.setFromUnitVectors(fromY,vec(direction).normalize());
    add(h,shell([[-length*.90,radius*.48,radius*.48],[-length*.55,radius*.58,radius*.58],[-length*.14,radius,radius],[0,radius*.96,radius*.96],[0,radius*.78,radius*.78],[-length*.49,radius*.43,radius*.43]],2,0,tau,28),graphite);
    add(h,shell([[-length*.1,radius*1.005,radius*1.005],[-length*.035,radius,radius]],2,0,tau,28),metal);
    tube(h,0x6f99b8,[0,-length*.48,0],[0,-length*.45,0],radius*.43,2);
    tube(h,0xc9eeff,[0,-length*.45,0],[0,-length*.43,0],radius*.18,2);
    return h;
  }
  function digit(g, value, origin, scale=.18) {
    const strokes=[[-.01,1.0,.46,.09],[.22,.72,.08,.49],[.22,.23,.08,.47],[0,0,.45,.08],[-.22,.23,.08,.46],[-.22,.72,.08,.47],[0,.50,.43,.08]];
    for(const [n,v] of [...value].entries()){
      const seg=({'0':[0,1,2,3,4,5],'2':[0,1,6,4,3],'8':[0,1,2,3,4,5,6]})[v];
      for(const k of seg){const [x,y,w,h]=strokes[k];block(g,0xdce4db,[origin[0]+(n*.66+x)*scale,origin[1]+y*scale,origin[2]],[scale*w,scale*h,.012]);}
    }
  }

  function elmeth() {
    const root=group('MAN-08 Elmeth'), hip=group('Hip',root),chest=group('Chest',hip),head=group('Head',chest,[0,0,0]);
    // Swept upper carapace, including two genuine openings directly above the cannon mounts.
    const sections=[[-10.0,2.9,5.4,2.0],[-9.5,6.1,5.3,3.3],[-8.0,8.3,5.05,5.0],[-5.8,9.5,4.8,6.55],[-3.4,9.9,4.6,7.45],[-1.1,9.8,4.5,7.50],[1.5,9.25,4.35,7.0],[4.1,8.18,4.15,6.05],[6.5,6.85,3.95,5.0],[8.7,5.28,3.65,3.88],[10.8,3.67,3.02,2.84],[12.4,1.99,2.24,1.60],[14.6,.08,1.4,.08]];
    function sample(z,a,delta=0) {
      let k=1;while(k<sections.length-1&&sections[k][0]<z)k++;
      const a0=sections[k-1],a1=sections[k],t=(z-a0[0])/(a1[0]-a0[0]);
      const w=T.MathUtils.lerp(a0[1],a1[1],t),base=T.MathUtils.lerp(a0[2],a1[2],t),h=T.MathUtils.lerp(a0[3],a1[3],t);
      return [Math.sin(a)*(w+delta),base+Math.cos(a)*(h+delta),z];
    }
    function crown(l,r,c,offset,slots){
      const v=[],uv=[],idx=[],nx=36,nz=76;
      for(let iz=0;iz<=nz;iz++)for(let ia=0;ia<=nx;ia++){
        let z=-10+24.6*iz/nz,an=l+(r-l)*ia/nx;v.push(...sample(z,an,offset));uv.push((an+1.56)*.96+.1,(z+10)/12.8);
      }
      for(let iz=0;iz<nz;iz++)for(let ia=0;ia<nx;ia++){
        const z=-10+24.6*(iz+.5)/nz,a=l+(r-l)*(ia+.5)/nx;
        if(slots && ((Math.abs(a)-.614)/.069)**2+((z-3.2)/4.3)**2<1)continue;
        const i=iz*(nx+1)+ia,s=nx+1;idx.push(i,i+s,i+1,i+1,i+s,i+s+1);
      }
      const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(v,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.userData.armorUV=slots;ge.setIndex(idx);ge.computeVertexNormals();add(chest,ge,c);
    }
    crown(-1.56,1.56,graphite,-.12,false);
    const bands=[[-1.56,-.845,gShade],[-.838,-.270,green],[-.265,.265,0x309c89],[.270,.838,green],[.845,1.56,gShade]];
    for(const [a,b,c] of bands)crown(a,b,c,.02,true);
    // Crosswise access doors follow the pressure hull. The scalloped door just abaft
    // each gun opens onto a bank of flush dark bit-launch shutters.
    for(const sign of [-1,1]){
      for(const z of [-6.5,-.45,5.68]){
        const arc=[];for(let k=0;k<=9;k++)arc.push(sample(z+(k===6?.21:k>6?.36:0),sign*(.28+k*.108),.038));
        trace(chest,0x405d4b,arc,.031);
      }
      for(let k=0;k<4;k++){
        const z=-6.6+k*.78, outer=1.23;
        plate(chest,0x324e40,[sample(z,sign*outer,.07),sample(z+.36,sign*outer,.07),
          sample(z+.52,sign*.93,.07),sample(z+.09,sign*.90,.07)],.035);
        trace(chest,0x829379,[sample(z+.03,sign*.92,.10),sample(z+.20,sign*1.08,.10),sample(z+.14,sign*1.22,.10)],.045);
      }
      for(let k=0;k<3;k++){
        const cut=[];for(let n=0;n<5;n++)cut.push(sample(1.2+k*.58+n*.09,sign*(.99+n*.065),.065));
        trace(chest,0xb5b782,cut,.043);
      }
      plate(chest,0x627f60,[sample(-7.85,sign*.32,.11),sample(-8.83,sign*.43,.13),sample(-8.12,sign*.74,.10),sample(-7.21,sign*.57,.10)],.11);
    }
    // Make the narrow crest and the three-point pink trimming conform to the curved nose itself.
    function marking(z0,z1,widthAt,c,shift=0) {
      const pts=[],ix=[];const N=36;for(let i=0;i<=N;i++){
        const t=i/N,z=z0+(z1-z0)*t,w=widthAt(t);pts.push(...sample(z,shift-w,.055),...sample(z,shift+w,.055));
        if(i){const n=i*2;ix.push(n-2,n,n-1,n-1,n,n+1);}
      }
      const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pts,3));ge.setIndex(ix);ge.computeVertexNormals();add(head,ge,c);
    }
    marking(-7.0,.55,t=>.012+.061*Math.sin(Math.PI*t),pink);
    marking(6.1,10.48,t=>.012+.082*t,pink);
    for(const s of [-1,1])marking(7.45,10.52,t=>.012+.042*t,pink,s*.098);
    marking(10.27,10.75,t=>.035+.19*Math.sin(Math.PI*t),0xe6bb4e);
    marking(10.48,10.68,t=>.018+.092*Math.sin(Math.PI*t),0xffdf89);
    for(const s of [-1,1]){
      // The wing root is a broad chine. Two distinct trailing tips hook up away
      // from the hull, while the foil below stays nearly horizontal.
      const wing=group(s>0?'Port tailplane':'Starboard tailplane',hip);
      plate(wing,green,[[s*5.26,4.16,6.25],[s*8.88,4.48,1.25],[s*12.46,5.22,-3.32],
        [s*15.0,5.72,-4.90],[s*12.91,4.40,-5.06],[s*9.19,3.87,-6.36],[s*6.45,3.74,-5.62]],.39);
      plate(wing,0x369e8e,[[s*7.56,4.82,-.82],[s*10.14,6.20,-3.31],[s*12.27,8.50,-6.17],
        [s*14.45,9.23,-7.92],[s*12.48,7.19,-6.41],[s*10.67,4.81,-3.83],[s*8.30,4.20,-1.37]],.30,[s*.76,.52,0]);
      // Forward induction openings occupy the lower face rather than the top deck.
      const inlet=group('Housing forward intake',hip,[s*3.40,3.26,6.62]);
      inlet.rotation.x=.20;orb(inlet,0x245958,[0,0,0],[2.08,1.47,.42]);
      orb(inlet,0x4d5863,[0,0,.31],[1.80,1.22,.23]);
      for(let i=-3;i<=3;i++){
        const span=1.65*Math.sqrt(1-(i/4.1)**2),y=i*.28;
        girder(inlet,0x83858e,[-span,y-.065,.52],[span,y+.065,.52],.041,.057);
      }
      plate(wing,green,[[s*3.3,4.2,-5],[s*10.8,4.45,-9.1],[s*13.5,5.2,-10.4],[s*8.2,4.7,-3.4],[s*5.9,4.4,-1.0]],.36);
      plate(wing,mint,[[s*7.1,5.2,-7.7],[s*8.2,8.1,-9.6],[s*9.7,9.2,-10.5],[s*9.,6.5,-7.9],[s*8.0,4.9,-4.9]],.32,[s*.6,.3,0]);
      orb(hip,gShade,[s*4.0,3.05,-1.2],[3.55,2.25,7.9]);
      orb(hip,graphite,[s*3.85,3.0,5.28],[2.19,1.4,1.54]);
      for(let k=0;k<5;k++)block(hip,0x56645c,[s*3.85,2.09+k*.43,6.41+(k===2?.27:.10)],[3.06-Math.abs(k-2)*.31,.12,.24],[-.18,0,0]);
      const gun=group(s<0?'Starboard cannon':'Port cannon',chest,[s*5.02,9.88,1.77]);
      orb(gun,graphite,[0,0,0],[.52,.51,.84]);
      for(const w of [-1,1]){
        tube(gun,0x465a4d,[w*.32,-.01,.27],[w*.32,.48,.96],.25);
        tube(gun,metal,[w*.38,.32,.76],[w*.54,.32,.76],.18,1);
      }
      tube(gun,0x69566c,[0,.13,.25],[0,2.11,4.18],.30,0,.205);
      tube(gun,graphite,[0,1.54,3.10],[0,2.68,5.33],.22,1,.16);
      tube(gun,0x826b7b,[0,2.39,4.78],[0,2.66,5.33],.235,0,.213);
      tube(gun,rubber,[0,2.67,5.32],[0,2.69,5.36],.139);
      if(s<0)group('Muzzle',gun,[0,2.69,5.36]);
      exhaust(hip,[s*4.75,3.66,-8.91],[0,-.12,-1],1.55,1.72);
      for(let i=0;i<4;i++)block(hip,ochre,[s*(6.7+i*.24),5.02,-6.31],[.105,.06,.55],[0,0,0]);
      // Small ventral landing pods place the hull's lower extent at deck level.
      orb(hip,gShade,[s*4.14,1.08,1.95],[.72,1.08,2.0]);
    }
    plate(chest,green,[[-.18,9.66,-6.27],[-.13,12.36,-8.11],[0,19.95,-14.13],[.06,13.88,-11.30],[.2,7.65,-9.88]],.23,[1,0,0]);
    plate(chest,mint,[[-.21,10.2,-7.08],[-.12,11.99,-8.39],[-.06,18.71,-13.35],[-.10,15.91,-11.63]],.046,[-1,0,0]);
    group('MeleeSocket',head,[0,2.05,13.65]);
    for(let i=0;i<4;i++){
      const bit=group('Bit'+i,hip);const s=i%2?1:-1;
      bit.position.set(s*(4.1+i*.23),6.55,-7.43+i*.16);
      orb(bit,gShade,[0,0,-.04],[.50,.46,.98]);
      tube(bit,green,[0,0,-.85],[0,0,-1.38],.42,0,.22);
      tube(bit,graphite,[0,0,.56],[0,0,1.42],.28,1,.14);
      tube(bit,0xffc45a,[0,0,1.42],[0,0,1.44],.10,2);
      for(let f=0;f<3;f++){
        const fin=group('Bit stabilizer',bit);fin.rotation.z=f*tau/3;
        plate(fin,mint,[[0,.23,-.96],[0,.68,-.97],[0,.81,-1.10],[0,.43,-.09]],.05,[1,0,0]);
      }
    }
    batch(root);repivot(head,[0,5.86,9.9]);repivot(chest,[0,7.62,0]);repivot(hip,[0,4.6,0]);return root;
  }
  function zeong() {
    const root=group('MSN-02 Zeong'), hip=group('Hip',root), torso=group('Chest',hip,[0,7.22,0]);
    const lower=[[1.04,4.67,3.18],[1.24,4.71,3.22],[2.10,4.50,3.03],[3.10,4.14,2.80],[4.2,3.53,2.52],[5.08,2.89,2.20],[5.97,2.11,1.72],[6.52,1.77,1.43]];
    add(hip,shell(lower),graphite);
    for(let i=0;i<6;i++){
      const start=i*tau/6+.009,end=(i+1)*tau/6-.009;
      const contour=lower.map(([y,x,z])=>[y,x+.13,z+.14]);
      add(hip,shell(contour,2,start,end,20),i===0||i===5?0x8997b0:0x7b8aa3);
      add(hip,shell([[1.04,4.80,3.32],[1.14,4.845,3.355]],2,start,end,20),0x56667d);
      add(hip,shell([[4.64,3.37,2.53],[4.67,3.34,2.51]],2,start+.08,end-.08,18),0x636f83);
      const a=(i+.5)*tau/6;
      exhaust(hip,[3.2*Math.sin(a),.13,2.10*Math.cos(a)],[Math.sin(a)*.16,-1,Math.cos(a)*.16],.85,1.62);
    }
    for(let i=0;i<12;i++){
      const a=(i+.5)*tau/12,sn=Math.sin(a),cs=Math.cos(a);
      const on=(y,rx,rz,d=0)=>[(rx+d)*sn,y,(rz+d)*cs];
      trace(hip,0x536178,[on(1.21,4.88,3.39),on(1.52,4.78,3.34),on(2.17,4.62,3.16)],.036);
      if(i%2===0){
        for(const sign of [-1,1]){
          const ang=a+sign*.087,rib=[[1.34,4.85,3.36],[1.65,4.79,3.30],[2.26,4.57,3.11],[2.48,4.49,3.05]]
            .map(([y,x,z])=>[Math.sin(ang)*x,y,Math.cos(ang)*z]);
          trace(hip,0x5d7189,rib,.037);
        }
      }
    }
    exhaust(hip,[0,.03,0],[0,-1,0],1.47,2.2);
    add(hip,shell([[5.45,1.66,1.47],[6.15,1.88,1.46],[6.88,1.55,1.21],[7.47,1.45,1.11]],2.65),graphite);
    for(const s of [-1,1]){
      plate(hip,darkBlue,[[0,4.11,2.57],[s*.24,4.53,2.54],[s*2.72,5.79,1.66],[s*2.29,6.82,1.42],[s*1.72,7.06,1.45],[0,6.05,1.74]],.20,[0,0,1]);
      const a=[s*1.70,6.11,1.79];tube(hip,0x795466,[a[0],a[1],a[2]-.28],a,.33,1);tube(hip,graphite,a,[a[0],a[1],a[2]+.04],.22);
      block(hip,0xbbbfcc,[s*2.58,1.54,2.86],[.33,.065,.04],[0,s*.42,0]);
    }
    add(torso,shell([[-.60,1.34,1.17],[-.15,1.65,1.33],[.92,1.68,1.16],[1.65,1.46,1.09]],2.8),blue);
    add(torso,shell([[.63,1.65,1.14],[1.0,2.35,1.40],[2.03,2.42,1.37],[3.55,2.47,1.16],[4.09,1.88,1.05],[4.24,1.14,.90]],3.0),navy);
    for(const s of [-1,1]){
      orb(torso,navy,[s*.99,3.42,.12],[1.44,.87,1.26]);
      add(torso,shell([[-.55,.61,.29],[-.43,.70,.36],[.36,.69,.34],[.6,.62,.25]],4.4),blue,[s*1.51,1.25,1.28]);
      block(torso,0x35415a,[s*1.50,1.23,1.634],[1.15,.08,.024]);
      for(let k=0;k<3;k++)block(torso,0xbecbd6,[s*(1.08+.13*k),1.70,1.62],[.05,.19,.018]);
    }
    for(const sign of [-1,1]){
      // The two broad breastplates hood a dark recessed boiler-like chest intake.
      plate(torso,0x435d88,[[sign*.31,4.11,.93],[sign*1.54,4.07,.99],[sign*2.19,3.64,.91],
        [sign*2.19,2.79,1.04],[sign*1.73,2.43,1.29],[sign*.59,2.65,1.39]],.22,[0,.14,1]);
      plate(torso,0x212d43,[[sign*.68,2.68,1.41],[sign*1.67,2.57,1.39],[sign*1.56,2.26,1.46],[sign*.76,2.32,1.49]],.03,[0,0,1]);
      for(let k=0;k<4;k++)block(torso,0x8e99a4,[sign*(.78+k*.22),2.50-k*.024,1.48],[.07,.22,.05],[0,0,sign*-.18]);
      girder(torso,pale,[sign*.85,1.98,1.32],[sign*1.97,2.04,1.19],.032,.046);
      for(let k=0;k<2;k++)stick(torso,graphite,[sign*(.46+k*.21),4.02,.89],[sign*(.46+k*.21),4.29,.78],.065,.07);
    }
    plate(torso,blue,[[-1.06,4.07,1.03],[-.72,4.44,.90],[.72,4.44,.90],[1.06,4.07,1.03],[.80,3.32,1.53],[-.80,3.32,1.53]],.15,[0,0,1]);
    digit(torso,'02',[-.31,3.48,1.58],.29);
    // Aft service hatches cover the shoulder drives and the skirt's upper bearing.
    for(const sign of [-1,1]){
      plate(torso,0x354a6c,[[sign*.21,3.72,-1.07],[sign*1.47,3.80,-1.01],[sign*2.12,3.29,-.95],
        [sign*1.94,1.57,-1.15],[sign*.59,1.18,-1.40],[sign*.20,1.53,-1.43]],.16,[0,0,-1]);
      for(let i=0;i<4;i++)girder(torso,0x27364f,[sign*.62,2.66-i*.19,-1.49],[sign*1.36,2.64-i*.19,-1.42],.054,.061);
      for(let i=0;i<2;i++)tube(torso,metal,[sign*(1.59+i*.16),3.15,-1.13],[sign*(1.59+i*.16),3.15,-1.19],.068,1);
    }
    const neck=group('Neck',torso,[0,4.34,-.03]);
    tube(neck,rubber,[0,-.24,0],[0,.19,0],.66);
    const head=group('Head',neck);
    orb(head,darkBlue,[0,.84,-.14],[1.16,1.38,1.05]);
    add(head,shell([[-.06,.49,.60],[.31,.77,.85],[.75,.97,.91],[1.05,.95,.90]],2.65),blue);
    add(head,shell([[.90,1.01,.96],[1.06,1.06,1.004],[1.40,1.02,.985],[1.48,.98,.97]],2.1),0x0d1723);
    add(head,shell([[1.43,1.079,1.02],[1.52,1.08,1.03],[1.80,.91,.88],[2.08,.58,.61],[2.22,.25,.31],[2.24,.055,.075]],2.1),blue);
    plate(head,pale,[[-.16,1.34,1.06],[-.20,1.65,1.01],[-.17,2.13,.54],[-.09,2.26,.08],[.09,2.26,.08],[.17,2.13,.54],[.20,1.65,1.01],[.16,1.34,1.06]],.06,[0,.4,.6]);
    const eye=group('Eye',head,[0,1.25,0]);
    orb(eye,0xc94373,[0,0,.986],[.16,.12,.066],undefined,2);orb(eye,0xffb5cd,[0,0,1.04],[.082,.066,.035],undefined,2);
    for(const s of [-1,1]){
      plate(head,pale,[[s*.10,.06,.76],[s*.33,-.20,.88],[s*.62,.03,.87],[s*.86,.75,.77],[s*.80,1.0,.73],[s*.32,.87,1.02]],.14,[0,0,1]);
      tube(head,red,[s*1.00,.37,-.02],[s*1.00,1.47,-.02],.23);
      tube(head,ochre,[s*1.00,.22,-.02],[s*1.00,.45,-.02],.22);
      tube(head,red,[s*.86,1.20,-.08],[s*2.94,2.63,-.61],.13,0,.018);
      tube(head,red,[s*1.39,1.54,-.17],[s*1.54,3.44,-.51],.081,0,.009);
    }
    // A recessed meridian runs over the helmet into the horizontal mono-eye
    // rail, leaving the forehead silhouette split into two cheek shells.
    const crest=[[-.095,1.47,1.045],[-.113,1.74,.97],[-.12,2.03,.73],[-.11,2.20,.36],
      [-.10,2.26,-.07],[-.08,2.14,-.53],[.08,2.14,-.53],[.10,2.26,-.07],
      [.11,2.20,.36],[.12,2.03,.73],[.113,1.74,.97],[.095,1.47,1.045]];
    plate(head,0x20202e,crest,.025,[0,.76,.53]);
    plate(head,pale,[[-.28,.84,.99],[-.32,.19,1.00],[-.16,-.08,1.07],[.16,-.08,1.07],
      [.32,.19,1.00],[.28,.84,.99],[0,1.04,1.09]],.19,[0,0,1]);
    for(let j=0;j<3;j++)girder(head,0x343745,[-.14,.22+j*.108,1.176],[.14,.22+j*.108,1.176],.027,.023);
    // Helmet camera traverses from side to side below a raised brow and central mask.
    for(const sign of [-1,1]){
      trace(head,pale,[[sign*.16,1.49,1.01],[sign*.59,1.53,.88],[sign*.97,1.45,.47]],.045);
      trace(head,graphite,[[sign*.48,.84,.98],[sign*.56,.59,.98],[sign*.51,.29,.97],[sign*.31,.18,.94]],.057);
      bullseye(head,[sign*.99,.80,.07],[sign,0,0],.22,0xb17b50);
    }
    tube(head,graphite,[0,.48,.67],[0,.48,1.02],.20,1);
    for(const [side,s] of [['L',1],['R',-1]]){
      const shoulder=group('Shoulder'+side,torso,[s*2.24,3.27,.01]);
      orb(shoulder,graphite,[s*.18,-.05,0],[.74,.67,.75]);
      const mantle=group('Pauldron',shoulder), rr=s*Math.PI/2;
      const pauldron=shell([[-1.36,.04,.04,.08],[-1.2,.25,.27,.06],[-.69,.74,.78],[-.18,.96,1.15],[.36,1.08,1.20],[.85,.97,.99],[1.12,.69,.72]],2.25,0,tau,42);
      add(mantle,pauldron,navy,[s*.56,.32,0],[1,1,1],[0,0,rr+s*.65]);
      plate(mantle,blue,[[s*.04,-.06,1.01],[s*.33,-1.2,.83],[s*1.36,.85,.72],[s*1.90,1.76,.06],[s*.73,.81,.95]],.18,[0,0,1]);
      // The shoulder shell folds to a pointed outer peak. The layered bellows
      // below it belong to the independent, wire-guided arm.
      plate(mantle,0x44466a,[[s*.12,-.09,1.0],[s*.53,-1.03,.63],[s*1.33,.23,.73],
        [s*2.36,1.64,.15],[s*1.27,.89,-.90],[s*.33,.80,-.91]],.30,[s*.40,.62,.27]);
      plate(mantle,0x67698a,[[s*.42,-.47,1.03],[s*.68,-.66,.84],[s*1.43,.40,.73],
        [s*2.24,1.53,.17],[s*1.65,.89,.63]],.075,[s*.6,.24,.54]);
      const arm=group('Arm'+side,shoulder,[s*.34,-.17,0]);
      for(let j=0;j<5;j++){
        const f=j/4,xx=s*(.20+f*.21),yy=-.56-f*1.22;
        add(arm,shell([[-.15,.52,.53],[-.10,.63,.64],[.045,.64,.65],[.11,.53,.55]],2.55,0,tau,22),
          j%2?0x558079:0x638b81,[xx,yy,.035]);
      }
      tube(arm,frameColor(),[0,.12,0],[s*.43,-2.17,.05],.55);

      const lower=group('Forearm'+side,arm,[s*.44,-2.14,.06]);
      orb(lower,graphite,[0,0,0],[.64,.55,.61]);
      add(lower,shell([[-2.20,.66,.67],[-1.95,.79,.79],[-.99,.85,.88],[-.37,.74,.74],[-.20,.56,.55]],3.3),pale);
      add(lower,shell([[-1.04,.85,.89],[-.84,.90,.94],[-.55,.86,.84],[-.47,.80,.82]],3.15),ochre);
      for(const w of [-1,1])block(lower,0xe6b74e,[w*.74,-.93,.27],[.31,.68,.87],[0,0,w*.10]);
      for(const w of [-1,1]){
        trace(lower,0x647288,[[w*.50,-1.9,.61],[w*.61,-1.65,.66],[w*.68,-1.24,.62]],.037);
        tube(arm,0x9a8877,[s*.26+w*.22,-.59,.54],[s*.38+w*.22,-1.90,.52],.080,1);
        block(lower,0xce813d,[w*.46,-.96,.83],[.24,.15,.055]);
      }
      const hand=group('Hand'+side,lower,[0,-2.13,.04]);
      orb(hand,blue,[0,-.32,.02],[.66,.60,.44]);
      for(let k=0;k<5;k++){
        const thumb=k===4, xx=thumb?-.56*s:(k-1.5)*.277*s;
        const y=thumb?-.44:-.77, len=thumb?.65:1.05-Math.abs(k-1)*.11;
        const a=[xx,y,.14],b=[xx+(thumb?-.36*s:0),y-len*.50,.28],c=[b[0],b[1]-len*.36,.62];
        tube(hand,blue,a,b,thumb?.205:.158,0,.149);orb(hand,graphite,b,[.17,.16,.17]);tube(hand,pale,b,c,.153,0,.12);
        const tip=[c[0],c[1]-.05,c[2]+.15];tube(hand,rubber,c,tip,.10);
        const bore=[tip[0],tip[1]-.014,tip[2]+.018];tube(hand,0xb88664,tip,bore,.052);
        if(!thumb&&k===1)group(s<0?'Muzzle':'MeleeSocket',hand,tip);
      }
    }
    batch(root);root.scale.setScalar(17.3/14.97);return root;
  }
  function frameColor(){return 0x47505a;}
  function stick(g,c,a,b,r,rEnd){return tube(g,c,a,b,r,0,rEnd);}
  function adzam(){
    const root=group('MAX-03 Adzam'),hip=group('Hip',root),chest=group('Chest',hip,[0,6.8,0]);
    const head=group('Head',chest), violet=0x6952a1, blue=0x58448a, seam=0x392d5c;
    const jade=0x82a89a, jadeShadow=0x52776d;
    // The pear-shaped pressure hull curves continuously from the belly to the finial.
    const belly=[[-3.09,.12],[-2.94,1.68],[-2.56,3.29],[-1.91,4.51],[-1.14,5.42],
      [-.44,5.87],[.00,5.95],[.39,5.91]];
    const roof=[[.37,5.91],[.88,5.72],[1.47,5.29],[2.07,4.56],[2.77,3.52],
      [3.42,2.43],[3.99,1.58],[4.48,1.02],[4.97,.58],[5.30,.39],[5.36,.05]];
    const lathe=rows=>rows.map(([y,r])=>[y,r,r]);
    add(chest,shell(lathe(belly)),blue);
    add(head,shell(lathe(roof)),violet);
    add(head,shell(lathe([[5.21,.36],[5.29,.66],[5.40,.66],[5.45,.22],[5.73,.06],[5.79,.01]])),seam);
    // Four sloping pilasters divide the inspection belt. The two pink front bridge windows
    // sit between them, low on the broadest part of the hull.
    const bridge=[[-.01,5.954],[.16,5.956],[.31,5.93],[.45,5.89]];
    const face=group('Eye',head);
    for(const side of [-1,1]){
      const a=side<0?-.65:.105,b=side<0?-.105:.65;
      add(face,shell(lathe(bridge),2,a,b,16),seam);
      const pane=lathe([[.095,5.969],[.255,5.954],[.304,5.942]]);
      add(face,shell(pane,2,a+.045,b-.045,16),0xef93ac,undefined,undefined,undefined,2);
    }
    for(let i=0;i<4;i++){
      const mount=group('Housing turret pair',chest);mount.rotation.y=i*Math.PI/2;
      // The dorsal and ventral mounts sit on opposing slopes of the saucer.
      for(const direction of [-1,1]){
        const top=direction>0;
        const turret=group('Housing cannon',mount,[0,top?2.04:-1.83,top?4.42:4.16]);
        turret.rotation.x=top?-.50:.51;
        add(turret,shell([[-.43,.83,.58],[-.33,.98,.70],[.10,1.01,.70],[.48,.77,.49],[.54,.53,.39]],3.05),jade);
        for(const x of [-.38,.38]){
          tube(turret,jadeShadow,[x,.11,.30],[x,.11,.85],.23);
          tube(turret,jade,[x,.11,.73],[x,.11,2.40],.115,0,.086);
          tube(turret,graphite,[x,.11,2.40],[x,.11,2.412],.056);
          if(i===0 && top && x<0)group('Muzzle',turret,[x,.11,2.43]);
        }
      }
      const shutter=group('Housing circumferential hatch',chest);shutter.rotation.y=(i+.5)*Math.PI/2;
      add(shutter,shell([[-1.05,5.53,5.53],[-.77,5.75,5.75]],2,-.245,.245,12),seam);
      add(shutter,shell([[-.98,5.59,5.59],[-.805,5.74,5.74]],2,-.212,.212,12),0x86769d);
      const ridge=group('Radial armor',head);ridge.rotation.y=(i+.5)*Math.PI/2;
      trace(ridge,blue,[[0,-1.15,5.44],[0,-.47,5.90],[0,.40,5.96],[0,1.1,5.62],[0,1.76,4.99]],.115);
    }
    tube(chest,seam,[0,-2.91,0],[0,-3.18,0],1.03);
    tube(chest,0x736585,[0,-3.16,0],[0,-3.35,0],.81,1,.52);
    for(let i=0;i<4;i++){
      const leg=group('LandingStrut'+i,hip);leg.rotation.y=(i+.5)*Math.PI/2;
      // Each outrigger is a flat span with two circular lift fans visible through the upper deck.
      const span=group('Housing lift fan beam',leg,[0,6.73,0]);
      const hingeColor=0x797496;
      for(const z of [5.53,9.74]){
        for(const x of [-.80,.80]){
          tube(span,seam,[x,-.03,z],[x,-.08,z],.22);
          tube(span,hingeColor,[x,.16,z],[x,.24,z],.16);
        }
      }
      plate(span,blue,[[-.77,-.15,4.80],[-.95,-.08,6.23],[-.87,-.08,9.96],
        [-.53,-.04,10.60],[.53,-.04,10.60],[.87,-.08,9.96],[.95,-.08,6.23],[.77,-.15,4.80]],.24);
      for(const x of [-.83,.83]){
        girder(span,violet,[x,-.25,5.30],[x*.91,-.24,10.40],.10,.13);
        for(let k=0;k<4;k++)girder(span,0x7d64a5,[x,-.25,5.96+k*.91],[x,.08,6.65+k*.91],.077,.07);
      }
      for(const z of [6.80,8.48]){
        add(span,shell([[.08,.79,.79],[.17,.76,.76],[.22,.69,.69],[.20,.61,.61]],2,0,tau,24),
          0x93ac94,[0,0,z]);
        tube(span,seam,[0,.15,z],[0,.21,z],.66);
        tube(span,jadeShadow,[0,.212,z],[0,.228,z],.54);
        for(let j=0;j<6;j++){
          const blade=group('Housing fan blade',span,[0,.24,z]);blade.rotation.y=j*tau/6;
          plate(blade,jade,[[.06,0,.08],[-.09,0,.41],[.13,0,.48],[.22,.02,.26]],.024);
        }
        tube(span,jade,[0,.22,z],[0,.29,z],.14);
      }
      const pod=group('Housing outrigger',leg,[0,0,10.39]);
      add(pod,shell([[4.20,.61,.61],[4.35,.87,.87],[4.54,.98,.98],[6.82,.98,.98],
        [7.02,1.03,1.03],[7.19,.98,.98],[7.22,.76,.76],[7.45,.73,.73],[7.53,.60,.60]]),jade);
      tube(pod,jadeShadow,[0,7.11,0],[0,7.16,0],1.01);
      add(pod,shell([[4.49,.974,.974],[4.62,.996,.996]],2,0,tau,28),jadeShadow);
      for(const flank of [-1,1]){
        const tangent=group('Housing lift motor',pod);tangent.rotation.y=flank*1.2;
        plate(tangent,0x6a887c,[[-.22,6.62,.96],[-.26,6.86,.94],[.18,6.81,.96],
          [.25,6.54,.95],[.20,5.02,.97],[-.22,5.03,.97]],.05,[0,0,1]);
        for(let k=0;k<3;k++)block(tangent,jadeShadow,[0,6.47-k*.23,1.023],[.30,.088,.031]);
      }
      tube(pod,jadeShadow,[0,5.50,.83],[0,5.50,1.04],.49);
      tube(pod,0xbc8195,[0,5.50,1.035],[0,5.50,1.09],.34);
      for(const y of [-.16,0,.16])block(pod,seam,[0,5.5+y,1.10],[.49-Math.abs(y)*.55,.06,.035]);
      tube(pod,blue,[0,4.38,0],[0,3.30,.27],.46,0,.41);
      tube(pod,violet,[0,3.28,.27],[0,.67,1.13],.36,0,.32);
      tube(pod,seam,[0,.91,1.05],[0,.59,1.16],.40);
      for(const x of [-.33,.33]){
        girder(pod,blue,[x,5.71,-.56],[x,3.16,-1.65],.15,.18);
        girder(pod,violet,[x,3.16,-1.65],[x,.82,.93],.15,.16);
        tube(pod,0x8e78ae,[x*1.03,3.14,-1.65],[x*1.34,3.14,-1.65],.23);
        tube(pod,seam,[x*1.38,3.14,-1.65],[x*1.46,3.14,-1.65],.13);
        tube(pod,jadeShadow,[x*1.34,3.96,-.10],[x*1.32,2.49,.39],.118);
        tube(pod,0xaac6ae,[x*1.32,2.49,.39],[x*1.03,1.12,.85],.073,1);
      }
      add(pod,shell([[.02,1.27,1.27],[.11,1.34,1.34],[.22,1.16,1.16],[.42,.79,.79],[.57,.30,.30]]),
        jade,[0,0,1.18]);
    }
    group('MeleeSocket',chest,[0,-.05,5.95]);
    packCarapace(root);const bounds=new T.Box3().setFromObject(root,true);
    hip.position.y-=bounds.min.y;root.scale.setScalar(25/(bounds.max.y-bounds.min.y));return root;
  }

  // Bake nested static housings before the standard per-joint batching pass.
  function packCarapace(root){
    const trim=[];
    root.traverse(part=>{if(part.isGroup && /^(Housing|Engine|Radial armor)/.test(part.name))trim.push(part);});
    for(const part of trim.reverse()){
      const parent=part.parent;part.updateMatrix();
      for(const child of [...part.children]){
        child.updateMatrix();child.applyMatrix4(part.matrix);parent.add(child);
      }
      parent.remove(part);
    }
    batch(root);
  }

  // A longitudinal surface with author-defined transverse sections. Keeping the creases
  // on separate ribbons lets light break across Bigro's facets and Grabro's rolled chines.
  function carapaceStrip(parent,color,sections,reverse=false){
    const positions=[],indices=[],uv=[],width=sections[0].length;
    for(let row=0;row<sections.length;row++){
      for(let col=0;col<width;col++){
        positions.push(...sections[row][col]);
        uv.push(col/(width-1)*1.4,row/(sections.length-1)*2.4);
        if(row+1<sections.length && col+1<width){
          const a=row*width+col,b=a+width;
          indices.push(...(reverse?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));
        }
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.userData.armorUV=true;
    geo.setIndex(indices);geo.computeVertexNormals();add(parent,geo,color);
  }

  function clawCraft(aquatic){
    const root=group(aquatic?'MAM-07 Grabro':'MA-05 Bigro'),hip=group('Hip',root),chest=group('Chest',hip);
    const head=group('Head',chest),eye=group('Eye',head);
    const mint=0x86aaa0, mintDark=0x52746b, olive=0x687154, oliveDark=0x444d39;
    const rust=0x9b4439,brown=0x87594b,burgundy=0x642c2a;
    const longShell=(parent,rows,color,at=[0,0,0],shape=2)=>
      add(parent,shell(rows,shape),color,at,[1,1,1],[Math.PI/2,0,0]);
    if(aquatic){
      // A broad delta fairing sweeps over the two retractable manipulators. Its upper
      // surface narrows to a low pointed ram; the stern ends at a straight trailing edge.
      const stations=[[-4.90,4.95,1.76,.31],[-4.19,5.55,2.14,.50],[-2.70,5.10,2.58,.57],
        [-.40,4.58,2.71,.64],[1.48,3.72,2.35,.63],[3.32,2.67,1.63,.46],
        [4.75,1.58,.99,.21],[5.57,.67,.56,.02],[5.93,.03,.20,.17]];
      for(const s of [-1,1]){
        const strips=stations.map(([z,w,c,e])=>[[0,c,z],[s*w*.37,c*.92+e*.08,z],
          [s*w*.71,c*.61+e*.39,z],[s*w,e,z]]);
        carapaceStrip(chest,s<0?0x983f34:rust,strips,s<0);
        carapaceStrip(chest,burgundy,stations.map(([z,w,c,e])=>[[s*w,e,z],
          [s*w*.94,e-.31,z],[s*w*.48,-.54,z],[0,-.75,z]]),s<0);
        plate(chest,burgundy,[[0,1.76,-4.90],[s*4.95,.31,-4.90],[s*2.33,-.54,-4.90],[0,-.75,-4.90]],.14,[0,0,-1]);
      }
      // The two domed cheek fairings share a central carapace. A slanted slit separates
      // each brow from its lower lip and terminates at the dark forward ram.
      const brows=[[-2.79,1.15,2.59,2.56],[-1.74,2.41,3.64,2.62],[-.39,2.87,4.13,2.56],
        [1.03,2.83,4.24,2.39],[2.69,2.37,3.64,1.85],[4.01,1.60,2.78,1.17],
        [4.99,.92,1.87,.72],[5.53,.43,1.15,.46],[5.81,.08,.76,.40]];
      for(const s of [-1,1]){
        const swath=brows.map(([z,w,top,edge])=>{
          const a=[];for(let k=0;k<=12;k++){const t=k/12;
            a.push([s*(.035+w*t),edge+(top-edge)*Math.pow(Math.cos(t*Math.PI/2),.65)+.39*Math.sin(t*Math.PI),z-.29*Math.sin(t*Math.PI)]);
          }return a;
        });
        carapaceStrip(head,s<0?0xac4b3e:0xa34438,swath,s<0);
        const slit=brows.map(([z,w,top,edge])=>[[s*(w+.054),edge+.025,z],
          [s*(w+.085),edge-.15,z+.035],[s*(w+.025),edge-.34,z+.08]]);
        const lower=brows.map(([z,w,top,edge])=>[[s*(w+.052),edge-.32,z+.08],
          [s*(w*.85+.08),edge-.62,z+.22],[s*(w*.54+.06),edge-.70,z+.28]]);
        carapaceStrip(head,0x873b34,lower,s<0);
        carapaceStrip(head,0x362526,slit,s<0);
        trace(head,burgundy,brows.slice(1,-1).map(([z,w,top])=>[s*.07,top+.015,z]),.055);
        // The eye sits in the dark visor at the outside edge of the teardrop-shaped cowl.
        if(s>0){
          const lens=orb(eye,0xff9dab,[2.34,1.72,2.86],[.17,.12,.31],undefined,2);
          lens.rotation.y=-.45;
        }
        trace(head,0x72322f,[[s*.20,3.13,3.35],[s*.47,3.69,2.42],[s*.81,4.04,1.54],
          [s*1.12,4.15,.64]],.036);
      }
      plate(head,burgundy,[[0,3.38,-1.46],[0,4.27,-2.13],[0,5.25,-3.49],[0,4.02,-2.91],[0,3.08,-1.90]],.13,[1,0,0]);
      for(const s of [-1,1]){
        const ram=[[4.99,.97,.87,.14],[5.49,.88,.86,-.03],[5.97,.50,.47,-.28],[6.59,.035,-.29,-.36]];
        carapaceStrip(head,s<0?0x635c5c:0x57585e,ram.map(([z,w,y,low])=>[[0,y,z],[s*w*.56,y-.15,z],[s*w,low,z]]),s<0);
        carapaceStrip(head,0x342f34,ram.map(([z,w,y,low])=>[[s*w,low,z],[0,low-.12,z]]),s<0);
        // Twin tailplane roots are joined to the rudder, with a dark exposed hinge.
        trace(chest,0x784338,[[s*4.50,.61,-4.07],[s*3.63,1.07,-3.65],[s*2.94,1.45,-3.42]],.058);
      }
      longShell(chest,[[-3.01,.49,.49],[-2.66,.90,.83],[-1.94,.98,.92],[1.85,1.10,.96],[2.81,.93,.79]],
        brown,[0,.08,-5.60],2.3);
      for(const s of [-1,1]){
        plate(chest,brown,[[s*.53,.28,-5.84],[s*1.74,.33,-6.53],[s*4.84,.24,-7.89],
          [s*5.59,.57,-8.04],[s*5.69,.89,-8.02],[s*5.72,.22,-8.47],
          [s*5.22,.07,-8.53],[s*.63,-.05,-7.68]],.16);
        plate(chest,brown,[[s*.37,.56,-5.94],[s*.57,1.37,-6.44],[s*.88,3.25,-7.22],
          [s*1.07,3.43,-7.84],[s*.99,2.96,-7.62],[s*.89,.63,-7.67]],.16,[s,0,0]);
        const torpedo=group('Housing torpedo drum',chest,[s*.86,-.22,2.84]);torpedo.rotation.x=.09;
        longShell(torpedo,[[-2.11,.67,.64],[-1.89,.83,.79],[.54,.86,.82],[.69,.79,.73]],brown);
        for(const [x,y] of [[-.29,.22],[.28,.22],[0,-.27]])tube(torpedo,0x322c2d,[x,y,.67],[x,y,.71],.192);
        const beltRows=[[-5.30,2.54,-.20],[-4.57,3.72,-.02],[-3.56,4.29,.04],
          [-1.70,4.46,.01],[.62,4.06,-.03],[2.51,3.36,-.03],[4.03,2.44,-.18],[4.83,1.74,-.28],[5.15,1.12,-.29]];
        const beltPoint=(r,angle)=>[s*(r[1]+.50*Math.cos(angle)),r[2]+.52*Math.sin(angle),r[0]];
        carapaceStrip(chest,0x98624e,beltRows.map(r=>
          [1.33,.75,0,-.78,-1.46].map(a=>beltPoint(r,a))),s<0);
        for(const index of [0,beltRows.length-1]){
          const end=beltRows[index],cap=[1.33,.75,0,-.78,-1.46].map(a=>beltPoint(end,a));
          cap.push([s*(end[1]-.40),end[2]-.27,end[0]],[s*(end[1]-.4),end[2]+.42,end[0]]);
          plate(chest,brown,cap,.12,[0,0,index===0?-1:1]);
        }
        for(const k of [1,3,5,6]){
          const r=beltRows[k],band=[...r];band[0]+=.10;
          carapaceStrip(chest,burgundy,[r,band].map(row=>
            [1.35,.75,0,-.78,-1.46].map(a=>{
              const v=beltPoint(row,a);v[0]+=s*.025;return v;
            })),s<0);
        }
        carapaceStrip(chest,burgundy,beltRows.map(r=>[beltPoint(r,1.34),[s*(r[1]-.54),r[2]+.56,r[0]]]),s<0);
        longShell(chest,[[-2.34,.73,.64],[-2.14,.95,.83],[1.87,.99,.81],[2.32,.79,.69]],brown,[s*2.19,-.10,-2.07]);
        exhaust(chest,[s*2.19,-.12,-4.49],[0,0,-1],.66,.71);
      }
      group('Muzzle',chest,[.86,-.18,3.61]);
    }else{
      // The flying wedge has a high central spine and two descending side channels.
      // Fore and aft meet at one angular keel. The launch rails sit in the sloped channels.
      const hull=[[-5.52,4.32,.02,1.47],[-4.92,4.84,.02,2.18],[-2.82,4.66,-.04,2.72],
        [-.80,4.09,-.22,3.30],[1.04,3.61,-.33,3.03],[2.72,2.72,-.55,2.24],
        [4.09,1.82,-.77,1.28],[5.17,.94,-.97,.48],[5.92,.04,-1.21,-1.15]];
      for(const s of [-1,1]){
        const profile=(q,rise)=>hull.map(([z,w,b,h])=>[s*w*q,b+(h-b)*rise,z]);
        const bottom=profile(0,-.18),chine=profile(1,.15),cowl=profile(.79,.42),rim=profile(.38,.82),crest=profile(0,1);
        const band=(a,b,color)=>carapaceStrip(head,color,a.map((p,i)=>[p,b[i]]),s<0);
        band(crest,rim,s<0?0x75805c:0x6e7858);band(rim,cowl,olive);band(cowl,chine,oliveDark);band(chine,bottom,0x555e46);
        plate(head,oliveDark,[bottom[0],chine[0],cowl[0],rim[0],crest[0]],.14,[0,0,-1]);
        // Hollow diagonal port banks have purple circular liners along the inclined green face.
        const rail=group('Housing diagonal launcher',head);
        const portpos=t=>{
          const z=4.44-4.64*t;
          const hi=hull.findIndex(section=>section[0]>=z),a=hull[hi-1],b=hull[hi];
          const f=(z-a[0])/(b[0]-a[0]),w=T.MathUtils.lerp(a[1],b[1],f);
          const keel=T.MathUtils.lerp(a[2],b[2],f),h=T.MathUtils.lerp(a[3],b[3],f);
          return [s*w*.64,keel+(h-keel)*.59+.015,z];
        };
        const points=[0,.30,.60,1].map(portpos);
        const lip=points.map(([x,y,z])=>[x+s*.47,y+.16,z+.12]);
        const valley=points.map(([x,y,z],k)=>[x+s*(.38+.055*k),y-.29-k*.40,z+.13]);
        const brace=points.map(([x,y,z],k)=>[x-s*(.26+.17*k),y-.42-k*.31,z-.14]);
        carapaceStrip(head,olive,lip.map((p,k)=>[p,valley[k]]),s<0);
        carapaceStrip(head,oliveDark,valley.map((p,k)=>[p,brace[k]]),s<0);
        carapaceStrip(head,0x818a69,points.map(([x,y,z])=>[[x-s*.39,y+.11,z+.17],[x-s*.52,y+.18,z+.05]]),s<0);
        carapaceStrip(head,olive,points.map(([x,y,z],k)=>[[x-s*.52,y+.18,z+.05],brace[k]]),s<0);
        carapaceStrip(rail,oliveDark,points.map(([x,y,z])=>[[x-s*.34,y+.08,z+.15],[x+s*.43,y+.18,z+.10]]),s<0);
        for(let k=0;k<4;k++){
          const [x,y,z]=portpos(.14+.225*k),out=[s*.55,.44,.76];
          const a=vec([x,y+.16,z+.16]),b=a.clone().addScaledVector(vec(out),.13);
          tube(rail,0x514355,a.toArray(),b.toArray(),.22);
          tube(rail,0x2f2a33,b.toArray(),b.clone().addScaledVector(vec(out),.015).toArray(),.135);
        }
        // Tall sawtooth missile rails at the shoulder terminate over the two drive bells.
        const vane=group('Housing outer fin',chest);
        const front=[s*3.48,.24,-.06],peak=[s*5.15,3.91,-5.35],rear=[s*4.24,.02,-5.61];
        const walls=[[front,[s*3.72,.31,-.10]],[[s*3.94,2.35,-1.46],[s*4.24,2.42,-1.53]],
          [[s*4.75,2.99,-4.95],[s*5.03,3.04,-5.31]],[peak,[s*5.24,3.78,-5.45]]];
        carapaceStrip(vane,oliveDark,walls,s<0);
        plate(vane,olive,[front,[s*4.24,2.42,-1.53],[s*5.03,3.04,-5.31],peak,rear],.24,[s,.12,0]);
        plate(vane,0x818965,[[s*3.36,.42,-.17],[s*3.96,2.45,-1.49],
          [s*4.72,3.04,-4.97],[s*4.86,3.47,-5.50],[s*4.35,.59,-5.34]],.13,[-s,.14,0]);
        for(let k=0;k<5;k++){
          const a=k/5,x=4.19+.83*a,y=2.58+.96*a,z=-2.16-2.89*a;
          plate(vane,oliveDark,[[s*x,y,z],[s*(x+.13),y+.46,z-.41],[s*(x+.04),y+.05,z-.60]],.075,[s,0,0]);
        }
        for(let k=0;k<4;k++){
          const u=k/3,x=s*(5.03-.67*u),y=3.08-2.52*u,z=-5.32-.09*u;
          tube(vane,0x49394e,[x-.06*s,y,z],[x+.18*s,y,z],.20);
          tube(vane,0x252b28,[x+.18*s,y,z],[x+.20*s,y,z],.10);
        }
        longShell(chest,[[-1.23,1.21,1.06],[-.88,1.39,1.21],[.91,1.42,1.30],[2.64,.94,.92]],oliveDark,[s*2.32,.14,-4.34]);
        exhaust(chest,[s*2.32,.15,-5.66],[0,0,-1],1.13,1.00);
      }
      // A raised tapered canopy follows the spine. Its lower edge stands clear of
      // the surrounding cheek glacis so the recessed eye slit also reads side-on.
      const cockpit=[[-3.48,.58,2.89,2.78],[-2.73,1.11,3.42,2.87],[-1.51,1.64,4.03,2.91],
        [-.30,1.81,4.22,2.87],[.99,1.64,3.93,2.65],[2.19,1.15,3.26,2.23],
        [3.13,.65,2.47,1.78],[3.91,.07,1.62,1.32]];
      for(const s of [-1,1]){
        const cowling=cockpit.map(([z,w,top,edge])=>[[0,top,z],[s*w*.66,top*.79+edge*.21,z],
          [s*w*.93,top*.39+edge*.61,z],[s*w,edge,z]]);
        carapaceStrip(head,s<0?0x778362:0x75815d,cowling,s<0);
        carapaceStrip(head,0x252e29,cockpit.map(([z,w,top,edge])=>[[s*w,edge+.008,z],
          [s*(w+.035),edge-.17,z+.06],[s*w*.97,edge-.34,z+.13]]),s<0);
        trace(head,0x4f5944,[[s*.77,3.43,-2.51],[s*1.15,3.87,-1.20],[s*1.29,3.96,-.49]],.058);
        if(s>0)orb(eye,0xf68ba5,[1.04,2.08,2.47],[.16,.09,.24],undefined,2);
        const jaw=[[3.50,1.72,.99,.23],[4.43,1.27,.55,-.11],[5.21,.72,.05,-.49],[6.42,.04,-1.17,-1.23]];
        carapaceStrip(head,s<0?0x8d9472:0x7b8563,jaw.map(([z,w,top,edge])=>[[0,top,z],
          [s*w*.57,top-.07,z],[s*w,edge,z]]),s<0);
        carapaceStrip(head,0x364035,jaw.map(([z,w,top,edge])=>[[s*w,edge,z],[s*w*.95,edge-.19,z+.08],[0,edge-.37,z+.13]]),s<0);
      }
      // Bigro's beam gun is recessed behind a folding two-leaf beak, low on the bow.
      for(const s of [-1,1])plate(head,oliveDark,[[0,-.82,5.15],[s*1.07,-.42,4.90],[s*.82,-1.34,5.59],
        [0,-1.74,6.18]],.12,[s*.35,-.30,1]);
      tube(head,graphite,[0,-1.18,5.47],[0,-1.27,6.42],.21);
      tube(head,0x6b705c,[0,-1.27,6.40],[0,-1.27,6.48],.24);
      tube(head,rubber,[0,-1.27,6.481],[0,-1.27,6.49],.151);
      group('Muzzle',head,[0,-1.27,6.51]);
    }
    for(const [name,s] of [['R',-1],['L',1]]){
      const arm=group('ClawArm'+name,chest,[s*(aquatic?2.49:2.31),aquatic?-.56:-1.16,aquatic?1.49:-.32]);
      const elbow=aquatic?[s*.94,-.30,2.86]:[s*3.64,-.40,-.62];
      const fore=group('ClawFore'+name,arm,elbow),wrist=aquatic?[s*.28,-.23,3.38]:[s*.27,-.25,4.16];
      const limb=aquatic?brown:mint,edge=aquatic?burgundy:mintDark;
      function sleeve(node,to,profile,color,exponent=2){
        const axis=vec(to),length=axis.length();
        const mesh=add(node,shell(profile.map(([t,rx,rz])=>[t*length,rx,rz]),exponent,0,tau,24),color);
        mesh.quaternion.setFromUnitVectors(fromY,axis.normalize());
      }
      const jointRadius=aquatic?.73:.66;
      orb(arm,edge,[0,0,0],[jointRadius,jointRadius,jointRadius]);
      sleeve(arm,elbow,[[.00,.50,.52],[.11,.69,.70],[.58,.70,.69],[.66,.55,.52],[.73,.43,.43],[1,.40,.40]],limb,2.4);
      if(!aquatic){
        const upperAxis=vec(elbow);
        for(const fraction of [.18,.56,.66,.91]){
          const start=upperAxis.clone().multiplyScalar(fraction),stop=upperAxis.clone().multiplyScalar(fraction+.026);
          tube(arm,edge,start.toArray(),stop.toArray(),fraction<.6?.71:.451);
        }
        for(const j of [-1,1]){
          const mid=upperAxis.clone().multiplyScalar(.33).add(vec([0,.28,j*.60]));
          girder(arm,0x466960,mid.toArray(),mid.clone().add(vec([s*.67,0,-.05])).toArray(),.075,.075);
        }
      }
      orb(fore,edge,[0,0,0],[.72,.72,.72]);
      if(aquatic){
        // The swimming pose returns these long arm cylinders to channels under the shell.
        sleeve(fore,wrist,[[.00,.62,.68],[.07,.90,.93],[.19,1.01,1.02],[.68,.91,.97],[.90,.76,.78],[1,.57,.62]],limb);
        sleeve(fore,wrist,[[.17,1.021,1.032],[.20,1.015,1.034]],edge);
        arm.rotation.y=s*2.05;fore.rotation.y=s*1.09;
      }else{
        // Three exposed actuator barrels surround a narrow telescoping wrist.
        sleeve(fore,wrist,[[0,.42,.40],[.12,.69,.66],[.22,.71,.66],[.59,.61,.61],[.67,.49,.46],[.90,.40,.40],[1,.40,.36]],mint);
        orb(fore,0x9abbab,[0,.28,0],[.74,.64,.71]);
        tube(fore,edge,[0,.79,0],[0,.90,0],.32);
        tube(fore,0xb2c6b1,[0,.90,0],[0,.93,0],.21);
        for(const [x,y] of [[-.55,.32],[.55,.32],[0,-.53]]){
          tube(fore,edge,[x,y,.34],[x+.13*s,y-.10,2.52],.33);
          tube(fore,0x93b4a7,[x,y,.54],[x+.12*s,y-.08,2.23],.284);
          tube(fore,0xb2c2b3,[x+.13*s,y-.10,2.38],[x+.21*s,y-.16,3.32],.132,1);
        }
      }
      const hand=group('ClawHand'+name,fore,wrist);
      longShell(hand,[[-.31,.33,.39],[-.13,.54,.54],[.56,.59,.57],[.83,.37,.40]],limb,[0,0,0],2.9);
      // Two articulated fingers and the opposing third finger have an angular inward hook.
      for(let k=0;k<3;k++){
        const angle=aquatic?k*tau/3:Math.PI/2+k*tau/3;
        const ex=Math.sin(angle),ey=Math.cos(angle);
        const finger=group(k<2?'Pincer'+name+(k===0?'A':'B'):'Third claw '+name,hand,[ex*.27,ey*.27,.57]);
        const frame=group('Housing talon blade',finger);frame.rotation.z=-angle;
        const outline=[[0,-.26,-.09],[0,.30,-.02],[0,.57,.40],[0,1.24,1.78],
          [0,1.21,2.04],[0,.29,2.70],[0,.73,1.90],[0,.29,1.09],[0,-.13,.42]];
        const pivot=group('Housing finger hinge',frame,[0,.01,.11]);
        tube(pivot,edge,[-.24,0,0],[.24,0,0],.25);
        tube(pivot,limb,[-.25,0,0],[-.23,0,0],.17);
        tube(pivot,limb,[.23,0,0],[.25,0,0],.17);
        const rings=outline.map(([x,y,z])=>[[-.095,y,z],[.095,y,z]]);
        carapaceStrip(frame,limb,[...rings,rings[0]]);
        for(const direction of [-1,1]){
          plate(frame,limb,outline.map(([x,y,z])=>[direction*.097,y,z]),.055,[direction,0,0]);
        }
        trace(frame,aquatic?0xa4755d:0xa6c6b9,[[.108,.03,.24],[.124,.39,.76],[.124,.84,1.54],[.114,.93,1.76]],.047);
        if(s<0 && k===0)group('MeleeSocket',frame,[0,.29,2.70]);
      }
    }
    packCarapace(root);const bounds=new T.Box3().setFromObject(root,true);
    hip.position.y-=bounds.min.y;root.scale.setScalar((aquatic?26:24)/(bounds.max.y-bounds.min.y));return root;
  }

  const models=new Map(), cableMaterial=new T.MeshStandardMaterial({color:0x353846,metalness:.65,roughness:.43});
  function deployWire(parent, stem, receiver, anchor) {
    const count=12, radius=.052;
    const wire=new T.InstancedMesh(cylinder,cableMaterial,count);
    wire.name='Psycommu control cable';wire.frustumCulled=false;wire.visible=false;wire.count=0;parent.add(wire);
    const from=new T.Vector3(),to=new T.Vector3(),point=new T.Vector3(),last=new T.Vector3(),axis=new T.Vector3(),dummy=new T.Object3D();
    return (extension)=>{
      wire.visible=extension>.08;wire.count=wire.visible?count:0;if(!wire.visible)return;
      from.fromArray(anchor);stem.localToWorld(from);parent.worldToLocal(from);
      receiver.getWorldPosition(to);parent.worldToLocal(to);last.copy(from);
      for(let i=0;i<count;i++){
        const t=(i+1)/count;point.lerpVectors(from,to,t);point.y-=Math.sin(Math.PI*t)*extension*.53;point.x+=Math.sin(Math.PI*t)*extension*.16;
        axis.subVectors(point,last);const len=axis.length();dummy.position.copy(last).addScaledVector(axis,.5);
        dummy.scale.set(radius,Math.max(.001,len),radius);dummy.quaternion.setFromUnitVectors(fromY,axis.normalize());dummy.updateMatrix();
        wire.setMatrixAt(i,dummy.matrix);last.copy(point);
      }
      wire.instanceMatrix.needsUpdate=true;
    };
  }
  const {bigZam,brauBro,zakrello}=buildMaFrames(T,{group,add,orb,tube,shell,plate,batch,girder,trace,bullseye,exhaust});
  const factories={elmeth,zeong,zakrello,'big-zam':bigZam,'brau-bro':brauBro,adzam,grabro:()=>clawCraft(true),bigro:()=>clawCraft(false)};
  function create(kind,spec) {
    if(!factories[kind])throw new Error('Unsupported mobile armor: '+kind);
    if(kind==='zeong'&&zeongModels.has(T))models.set(kind,zeongModels.get(T));
    if(!models.has(kind))models.set(kind,factories[kind]());
    // Keep the combat object's transforms independent from the physical scale of the mesh.
    const root=group(kind),model=models.get(kind).clone(true);root.add(model);
    const named=n=>model.getObjectByName(n),hip=named('Hip'),chest=named('Chest'),head=named('Head'),eye=named('Eye');
    const restY=hip.position.y, muzzle=named('Muzzle'),meleeSocket=named('MeleeSocket');
    const bits=kind==='elmeth'?Array.from({length:4},(_,i)=>named('Bit'+i)):null;
    const pods=kind==='brau-bro'?Array.from({length:4},(_,i)=>named('GunPod'+i)):null;
    const readyBits=bits?.map(o=>o.position.clone());
    const podRest=pods?.map(p=>p.position.clone());
    const podWires=pods?.map((p,i)=>deployWire(model,p.parent,p,podRest[i].toArray()));
    const forearms=kind==='zeong'?['L','R'].map(s=>named('Forearm'+s)):null;
    const resting=forearms?.map(s=>s.position.clone());
    const wires=forearms?.map((lower,i)=>deployWire(model,lower.parent,lower,resting[i].toArray()));
    const legs=kind==='big-zam'?['L','R'].map(s=>[named('Thigh'+s),named('Shin'+s),named('Foot'+s)]):null;
    const claws=(kind==='grabro'||kind==='bigro')?['L','R'].map(s=>[named('ClawArm'+s),named('ClawFore'+s),named('Pincer'+s+'A'),named('Pincer'+s+'B')]):null;
    const blades=kind==='zakrello'?['L','R'].map(s=>[named('ScytheArm'+s),named('ScytheFore'+s),named('Scythe'+s)]):null;
    const guns=kind==='elmeth'?[named('Starboard cannon'),named('Port cannon')]:null;
    let elapsed=0, phase=Number.isFinite(spec.phase)?spec.phase:0,extension=0,rate=0,aim=0;
    const clamp=T.MathUtils.clamp;
    function update(dt,state={}) {
      dt=clamp(Number(dt)||0,0,.12);elapsed+=dt;
      const smoothing=1-Math.exp(-dt*6.5),speed=Math.abs(Number(state.speed)||0);
      const targeting=state.aim&&typeof state.aim==='object'?1:clamp(Number(state.aim)||0,0,1);
      rate+=(Math.min(1,speed/9)-rate)*smoothing;aim+=(targeting-aim)*smoothing;
      const hit=clamp(Number(state.hit)||0,0,1),bank=clamp(Number(state.strafe)||0,-1,1);
      const pitch=typeof state.aim==='object'&&state.aim?clamp(Number(state.aim.pitch)||0,-.64,.64):0;
      const yaw=typeof state.aim==='object'&&state.aim?clamp(Number(state.aim.yaw)||0,-.65,.65):0;
      const hover=state.airborne||state.boost||state.flying?1:0;
      phase+=dt*(kind==='big-zam'?1.92:1.1)*(1+rate*.75);
      const s=Math.sin(phase);
      hip.position.y=restY+.1*hover*(1+Math.sin(elapsed*2));
      chest.rotation.z=-bank*.075*rate;chest.rotation.x=-hit*.095+rate*.024;
      if(eye)eye.rotation.y=yaw*.60+.19*Math.sin(elapsed*1.17)*(1-aim*.72);
      if(kind==='elmeth'){
        hip.rotation.x=-pitch*.32;guns.forEach(m=>{m.rotation.x=.40*aim-pitch*.49+hit*.14;});
        const deploy=aim*(.79+.21*Math.sin(elapsed*.95));
        bits.forEach((b,i)=>{
          const side=i%2?1:-1, rear=i>1?1:-1, t=elapsed*.82+i*1.4;
          b.position.copy(readyBits[i]);b.position.x+=side*deploy*(7.1+Math.sin(t)*1.87);
          b.position.y+=deploy*(2.4+Math.cos(t)*1.45);b.position.z+=deploy*(rear*3.4+Math.sin(t*.74)*1.80);
          b.rotation.set(-pitch*deploy-deploy*.13*Math.cos(t),yaw*deploy+Math.sin(t)*.18,deploy*.21*Math.sin(t));
        });
      } else if(kind==='zeong'){
        head.rotation.y=yaw*.47;head.rotation.x=-pitch*.26;
        const requested=aim*Math.pow(Math.max(0,Math.sin(elapsed*.98-.75)),2);
        extension+=(requested-extension)*smoothing;
        forearms.forEach((arm,i)=>{
          const k=i?-1:1,pose=aim*(i?.88:.54);
          arm.parent.rotation.x=-pose*.82+s*.09*rate*k;arm.rotation.x=-.08-pose*.71-pitch*aim;
          arm.position.copy(resting[i]);arm.position.y-=extension*(i?2.5:1.2);arm.position.z+=extension*(i?3.2:1.1);
          arm.position.x+=k*.7*extension;wires[i](extension);
        });
      } else if(kind==='big-zam'){
        legs.forEach(([thigh,shin,foot],i)=>{
          const swing=s*(i?1:-1)*rate;thigh.rotation.x=-swing*.33;shin.rotation.x=Math.max(0,swing)*.36;
          foot.rotation.x=-(thigh.rotation.x+shin.rotation.x)*.8;thigh.rotation.z=-bank*.025;
        });
        chest.rotation.y=yaw*.23;hip.position.y+=Math.abs(Math.cos(phase))*.07*rate;
      } else if(claws) {
        chest.rotation.y=yaw*.22;head.rotation.x=-pitch*.25;
        claws.forEach(([arm,fore,upper,lower],i)=>{
          const side=i?-1:1,closing=(.3+.7*aim)*(.55+.45*Math.sin(elapsed*2.4+i*.42));
          arm.rotation.y=side*(.12*rate-.15*aim);arm.rotation.x=-.16*aim-pitch*.3;
          fore.rotation.z=side*.12*Math.sin(elapsed*1.9+i);fore.rotation.x=.2*hit;
          if(kind==='grabro'){
            arm.rotation.y+=side*(1-aim)*2.05;
            fore.rotation.y=side*(1-aim)*1.09;
            upper.rotation.x=closing*.34;lower.rotation.x=-closing*.34;
          }
          else{upper.rotation.y=-closing*.38;lower.rotation.y=closing*.38;}
        });
      } else if(blades) {
        head.rotation.y=yaw*.13;head.rotation.x=-pitch*.20;
        blades.forEach(([arm,fore,blade],i)=>{
          const sign=i?-1:1,wave=Math.sin(elapsed*2.3+i*.68);
          arm.rotation.z=sign*(.09+rate*.10+aim*(.21+.21*wave));
          arm.rotation.y=sign*(.04-aim*(.20+.12*wave));fore.rotation.x=-pitch*.40+aim*.23;
          blade.rotation.z=sign*(hit*.25+.12*aim*wave);
        });
      } else if(kind==='adzam') {
        chest.rotation.y=yaw*.24+.055*Math.sin(elapsed*.62);head.rotation.y=yaw*.34;
      } else {
        head.rotation.y=yaw*.15;
        pods.forEach((p,i)=>{
          const deploy=aim*Math.max(0,Math.sin(elapsed*.83-i*.74));
          p.position.copy(podRest[i]);
          p.position.x+=podRest[i].x*.29*deploy;p.position.y+=podRest[i].y*.23*deploy;
          p.position.z+=deploy*(2+.53*Math.sin(elapsed+i));p.rotation.y=yaw*.64+aim*Math.sin(elapsed*.65+i)*.08;
          p.rotation.x=-pitch*.76;podWires[i](deploy);
        });
      }
    }
    return {group:root,muzzle,meleeSocket,update,height:model.userData.height};
  }
  return {create};
}

export function createSpaceEnemy(THREE, kind, spec={}) {
  if(!assetCache.has(THREE))assetCache.set(THREE,buildKit(THREE));
  const id=String(kind).toLowerCase().replaceAll('_','-');
  const normalized=({'bigzam':'big-zam','braw-bro':'brau-bro','braubro':'brau-bro','elmeth':'elmeth','zeong':'zeong'})[id]||id;
  return assetCache.get(THREE).create(normalized,spec||{});
}
