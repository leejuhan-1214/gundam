import { pressedArmorPaint } from './zeon-coating.js';
// Original Mobile Suit Gundam mobile armor meshes. Local +Z is forward and +Y is up.
// Silhouette and color reference: https://gundam-official.com/series/mobile-suit-gundam/mecha
const assetCache = new WeakMap();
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
  function bigZam() {
    const root=group('MA-08 Big Zam'),hip=group('Hip',root,[0,8.15,0]),chest=group('Chest',hip,[0,1.25,0]);
    const jade=0x3d7760,deep=0x285748,edge=0x6c9477, violet=0x635670;
    const dome=[[-.36,2.36,1.83],[.03,2.82,2.11],[.46,3.48,2.54],[.78,4.54,3.15],
      [.96,5.55,3.59],[1.09,5.59,3.62],[1.24,4.94,3.23],[1.36,4.32,2.80],
      [1.53,4.14,2.63],[2.19,4.15,2.67],[2.32,4.46,2.86],[2.43,4.98,3.22],
      [2.57,5.71,3.73],[2.72,5.72,3.76],[3.02,5.22,3.56],[3.66,4.19,3.10],
      [4.20,2.67,2.29],[4.4,1.45,1.34]];
    add(chest,shell(dome),0x263f37);
    for(let i=0;i<8;i++){
      const a=i*tau/8, sector=(rows,c)=>add(chest,shell(rows.map(([y,x,z])=>[y+.018,x+.035,z+.035]),
        2,a+.012,a+tau/8-.012,12),c);
      sector(dome.slice(0,8),i%2?0x37745a:0x3c7d60);sector(dome.slice(10),i%3===0?0x518b6c:jade);
    }
    // Broadside galleries are exposed between the lifted armored lips.
    for(const s of [-1,1]){
      // This black-tipped upsweep and the three circular openings belong to
      // the Big Zam's wing overhang; the battery gallery is below them.
      plate(chest,0x245c46,[[s*3.06,3.09,2.61],[s*4.48,3.68,1.56],[s*6.20,4.17,.13],
        [s*7.13,5.26,-1.61],[s*7.43,6.45,-3.08],[s*7.43,4.56,-3.06],[s*6.69,3.42,-2.33],
        [s*5.48,2.89,-.37]],.23,[0,.66,.70]);
      plate(chest,0x222630,[[s*5.43,3.77,.69],[s*6.54,4.87,-.92],[s*7.44,6.45,-3.08],
        [s*7.41,4.66,-3.04],[s*6.32,3.62,-1.38]],.12,[0,.53,.80]);
      const outer=group('Broadside upper intake',chest,[s*3.24,3.13,2.81]);outer.rotation.y=s*.56;
      plate(outer,0x27493d,[[s*-.83,-.24,0],[s*-.31,.22,.14],[s*.42,.38,.04],
        [s*.95,.19,-.13],[s*.97,-.10,-.07],[s*-.34,-.33,.19]],.065,[0,0,1]);
      for(const [x,y,z,r] of [[-.42,-.10,.20,.16],[.07,.05,.19,.21],[.55,.06,.06,.17]])
        bullseye(outer,[s*x,y,z],[0,.08,1],r,0x37423f);
      const gallery=group('Broadside'+s,chest,[s*3.28,1.96,.67]);
      const corners=[[s*-.92,-.60,1.43],[s*1.67,-.39,.99],[s*2.69,.26,-1.43],[s*2.52,.73,-1.72],[s*.20,1.27,-1.24],[s*-.89,.65,.86]];
      plate(gallery,graphite,corners,.18,[s*.28,0,.85]);
      plate(chest,jade,[[s*1.6,2.95,3.21],[s*3.57,3.53,2.62],[s*6.2,4.07,-.98],[s*6.7,3.58,-2.23],[s*5.57,2.67,-2.50],[s*3.8,2.65,1.70]],.45,[0,.96,.17]);
      plate(chest,edge,[[s*3.54,1.05,2.43],[s*6.10,1.07,-.79],[s*5.50,1.30,-1.69],[s*3.93,1.20,1.48]],.13);
      for(let n=0;n<6;n++){
        const frac=n/5,ang=.55+frac*.94,base=[s*(3.30+2.04*frac),1.85+frac*.26,2.37-2.4*frac],dir=[s*Math.sin(ang),.02,Math.cos(ang)];
        const end=vec(base).addScaledVector(vec(dir),.81).toArray(),tip=vec(end).addScaledVector(vec(dir),.16).toArray();
        tube(chest,graphite,base,end,.21);tube(chest,metal,end,tip,.17,1);
        tube(chest,rubber,tip,vec(tip).addScaledVector(vec(dir),.035).toArray(),.115);
      }
      // The raised green overhang and dark battery on either side are the Big Zam's
      // characteristic profile; the shoulder shelf runs forward over each hip.
      plate(chest,0x559072,[[s*.75,2.62,3.52],[s*2.01,2.99,3.49],[s*4.01,3.76,2.27],
        [s*6.42,4.10,-1.15],[s*7.02,4.27,-2.92],[s*6.16,3.25,-2.69],[s*3.44,2.58,2.19]],.32);
      trace(chest,0x244b40,[[s*1.61,2.61,3.44],[s*3.62,2.67,2.14],[s*5.25,2.66,-.05],[s*6.31,3.08,-1.99]],.075);
      for(let k=0;k<4;k++){
        const ang=.24+k*.25,sn=Math.sin(ang),cs=Math.cos(ang);
        const rib=[[2.42,5.50,3.74],[2.83,5.17,3.63],[3.34,4.62,3.31],[3.68,4.11,3.08]].map(([y,x,z])=>[s*sn*x,y,cs*z]);
        trace(chest,0x345e50,rib,.037);
      }
      plate(chest,0x477862,[[s*.72,.61,3.32],[s*1.54,.58,3.32],[s*2.69,-.23,2.84],[s*2.89,-1.08,2.04],[s*1.92,-.77,2.53]],.35,[0,-.18,1]);
      // Forward upper fairing and lower cheek form two jawlike levels around the main cannon.
      plate(chest,0x4c896c,[[s*.52,2.45,3.57],[s*.93,2.77,3.68],[s*2.35,2.96,3.36],
        [s*4.57,2.75,2.30],[s*4.76,2.46,1.88],[s*2.92,2.29,2.97],[s*.89,2.17,3.69]],.29,[0,.48,.72]);
      for(let k=0;k<3;k++){
        const x=s*(1.14+k*.34),z=3.44-k*.10;
        girder(chest,0x253e35,[x,2.48,z],[x+s*.05,2.62,z+.044],.10,.1,.083,.08);
      }
      plate(chest,0x4e896b,[[s*.94,.72,3.24],[s*2.52,1.04,3.02],[s*4.67,1.16,1.81],
        [s*5.95,.83,-.71],[s*5.62,.60,-1.29],[s*3.47,.45,2.17],[s*1.11,.38,3.0]],.20,[0,-.36,.83]);
      girder(chest,0x4e8d6b,[s*.68,4.68,1.42],[s*2.08,7.07,-.88],.26,.29,.055,.064);
      plate(chest,0x4d8a69,[[s*.55,4.80,1.26],[s*.80,4.37,2.12],[s*1.22,5.21,1.39],[s*2.09,7.15,-.88]],.12,[s*.61,.59,0]);
      exhaust(chest,[s*2.85,.93,-2.57],[s*.15,-.55,-.84],1.01,1.51);
    }
    const head=group('Head',chest,[0,4.04,0]);
    add(head,shell([[-.21,2.37,2.37],[-.09,2.53,2.48],[.40,2.39,2.31],[.89,2.04,2.00],[1.32,1.38,1.28],[1.49,.67,.67],[1.51,.16,.16]]),jade);
    add(head,shell([[.31,2.49,2.40],[.75,2.24,2.20]],2,-1.26,1.26,40),rubber);
    const eye=group('Eye',head,[0,.59,0]);orb(eye,0xfd3274,[0,0,2.345],[.32,.14,.085],undefined,2);
    orb(eye,0xffccd8,[0,0,2.406],[.127,.062,.043],undefined,2);
    for(const s of [-1,1]){
      plate(chest,deep,[[s*1.56,.80,3.08],[s*2.15,.64,3.13],[s*3.64,.31,2.71],[s*4.32,-.13,1.85],[s*2.66,-.26,2.04],[s*1.42,.16,2.83]],.22,[0,-.61,.76]);
      for(let i=0;i<3;i++)block(chest,0xbac2a4,[s*(3.02+.17*i),2.78,2.83-i*.11],[.095,.065,.19],[-.37,s*.25,0]);
      block(head,graphite,[s*.73,.91,1.92],[.34,.07,.14],[-.33,s*.18,0]);
    }
    for(let i=0;i<3;i++)block(head,graphite,[-.55+i*.55,1.17,1.21],[.36,.08,.32],[-.45,0,0]);
    tube(chest,deep,[0,1.83,2.64],[0,1.83,3.92],1.01,0,.83);
    tube(chest,red,[0,1.83,3.86],[0,1.83,4.15],.82,0,.76);
    tube(chest,0x422a39,[0,1.83,4.15],[0,1.83,4.19],.62);
    tube(chest,0xf25d50,[0,1.83,4.19],[0,1.83,4.21],.32,2);
    for(let i=0;i<10;i++){
      const a=tau*i/10,x=Math.sin(a)*.72,y=1.83+Math.cos(a)*.72;
      tube(chest,0x985650,[x,y,4.075],[x,y,4.153],.053);
    }
    bullseye(chest,[0,1.83,4.199],[0,0,1],.32,0xff825d);
    group('Muzzle',chest,[0,1.83,4.24]);
    for(const [side,s] of [['R',-1],['L',1]]){
      const thigh=group('Thigh'+side,hip,[s*2.81,-.12,-.09]);
      orb(thigh,deep,[0,0,0],[1.78,1.40,1.71]);
      add(thigh,shell([[-1.06,.94,.91],[-.87,1.27,1.19],[-.29,1.70,1.51],[.34,1.54,1.53],[.51,1.22,1.21]],2.35),jade,[0,.22,-.04]);
      plate(thigh,0x426851,[[s*1.11,-.73,1.04],[s*.84,.23,1.30],[s*-.09,.41,1.30],[s*-.25,-.65,1.16]],.11,[0,0,1]);
      stick(thigh,graphite,[s*.04,-.34,.02],[s*.39,-3.05,1.13],.84,.73);
      add(thigh,shell([[-1.64,.47,.52,.07],[-1.48,.73,.79,.12],[-.84,1.02,1.04,.10],
        [-.09,1.09,1.09],[.72,.95,.93],[1.27,.66,.72,-.12],[1.59,.28,.35,-.19]],3.0),
        0x665a70,[s*.31,-1.71,.79],[1,1,1],[.23,0,s*.03]);
      plate(thigh,0x776e84,[[s*.05,-.53,1.37],[s*.84,-1.35,1.75],[s*.63,-2.80,1.57],[s*.03,-3.03,1.32],[s*-.35,-1.72,1.69]],.18,[0,0,1]);
      const shin=group('Shin'+side,thigh,[s*.41,-3.06,.97]);
      tube(shin,graphite,[s*-.88,0,0],[s*.88,0,0],.78);
      tube(shin,metal,[s*.82,0,0],[s*.97,0,0],.46,1);
      skinLeg(shin,jade,s);
      plate(shin,0x716379,[[s*-.69,-.62,1.19],[s*-.84,.12,1.13],[s*-.36,1.14,1.19],[s*.09,1.65,1.15],
        [s*.67,.56,1.09],[s*.75,-.21,1.09],[s*.29,-.84,1.14]],.46,[0,0,1]);
      plate(shin,0x827187,[[s*.10,1.51,1.21],[s*.38,.76,1.50],[s*.29,.05,1.62],[s*.0,-.52,1.50],[s*-.26,.19,1.55]],.08,[0,0,1]);
      for(const w of [-1,1]){
        tube(shin,graphite,[s*.24+w*.65,-.24,-.57],[s*.34+w*.65,-1.55,-.89],.23);
        tube(shin,metal,[s*.34+w*.65,-1.50,-.89],[s*.50+w*.53,-2.72,-1.03],.14,1);
        girder(thigh,0x55505f,[s*.25+w*.83,-.72,.21],[s*.42+w*.69,-2.68,.86],.15,.25,.12,.18);
      }
      bullseye(shin,[s*.98,0,0],[s,0,0],.48,0xb2a086);
      const foot=group('Foot'+side,shin,[s*.50,-3.50,-.66]);
      orb(foot,deep,[0,-.32,-.16],[1.18,.85,1.09]);
      for(const a of [-.92,0,.92,Math.PI]){
        const d=[Math.sin(a),0,Math.cos(a)],start=[d[0]*.55,-.45,d[2]*.66],joint=[d[0]*1.27,-.76,d[2]*1.65],tip=[d[0]*2.38,-1.44,d[2]*2.87];
        stick(foot,jade,start,joint,.54,.42);orb(foot,graphite,joint,[.4,.36,.39]);
        const left=[d[2],0,-d[0]], j=vec(joint), v=vec(tip), l=vec(left);
        plate(foot,0x65576f,[j.clone().addScaledVector(l,.36).toArray(),j.clone().addScaledVector(l,-.36).toArray(),
          v.clone().addScaledVector(l,-.06).toArray(),v.clone().addScaledVector(l,.06).toArray()],.22);

        stick(foot,violet,joint,tip,.40,.017);
      }
      if(s<0)group('MeleeSocket',foot,[0,-1.35,2.62]);
    }
    function skinLeg(g,col,s){
      tube(g,deep,[0,-.42,0],[s*.45,-3.04,-.71],.67);
      orb(g,col,[s*.26,-1.67,-.55],[.99,1.56,1.02],[-.23,0,.04*s]);
      for(const k of [-1,1])stick(g,metal,[k*.59,-1.77,-.87],[k*.58+s*.43,-3.05,-1.03],.14,.12);
      add(g,shell([[-.56,.92,.91],[-.43,1.00,.99],[.03,.91,.89],[.22,.70,.77]],2.4),deep,[s*.45,-2.90,-.63]);
    }
    batch(root);const b=new T.Box3().setFromObject(root,true);hip.position.y-=b.min.y;
    root.scale.setScalar(59.6/(b.max.y-b.min.y));return root;
  }
  function stick(g,c,a,b,r,rEnd){return tube(g,c,a,b,r,0,rEnd);}
  function brauBro(){
    const root=group('MAN-03 Braw Bro'),hip=group('Hip',root,[0,9.30,0]),chest=group('Chest',hip),head=group('Head',chest);
    const violet=0x79649a, purple=0x50436e, lavender=0xa8abc1, cool=0x8891a8,orange=0xc27756;
    // Two separable shells flank a narrow purple command section; the fiery sides are louvered recesses.
    for(const s of [-1,1]){
      const lobe=group('Separation hull '+s,chest,[s*2.33,0,0]);
      orb(lobe,purple,[0,.08,-1.86],[2.49,1.74,5.10]);
      orb(lobe,0x6e4b4e,[s*.25,-.18,.35],[2.44,.86,4.48]);
      add(lobe,shell([[.33,2.68,4.60],[.49,2.72,4.72],[.99,2.52,4.62],[1.63,2.12,4.14],[1.97,1.59,3.1],[2.28,.88,2.06],[2.37,.18,.69]],2.03),lavender,[s*.08,0,.31]);
      add(lobe,shell([[-1.94,.29,.69],[-1.86,1.09,2.01],[-1.53,1.83,3.17],[-1.16,2.35,4.09],[-.91,2.45,4.25]],2.06),cool,[s*.07,0,.29]);
      for(let k=0;k<11;k++){
        const a=.04+k*.145,x=s*2.66*Math.sin(a),z=4.67*Math.cos(a)+.32;
        const tip=[x+s*.02,.45,z], base=[x-s*.10*Math.sin(a),.45,z-.11*Math.cos(a)];
        tube(lobe,rubber,base,tip,.132);
      }
      // The cooling bank wraps the bow. In front view its orange vees replace the plain
      // dividing stripe and leave a dark slot between the upper and lower ceramic shells.
      const vanePoint=(a,y,off=0)=>[s*(.19+(2.56+off)*Math.sin(a)),y,.31+(4.55+off)*Math.cos(a)];
      for(let i=0;i<8;i++){
        const a=.10+i*.18,top=.32+.35*i/7,base=-.88+.11*i/7;
        plate(lobe,orange,[vanePoint(a+.19,top,.10),vanePoint(a+.06,top,.10),vanePoint(a-.06,-.11,.16),
          vanePoint(a+.07,base,.10),vanePoint(a+.19,base,.09),vanePoint(a+.065,-.11,.24)],.05,[s*.57,0,.82]);
        trace(lobe,0xec9b69,[vanePoint(a+.18,top,.12),vanePoint(a+.06,-.11,.27),vanePoint(a+.18,base,.12)],.04);
      }
      // A folded grille zigzags between the two pale outer shells, widening
      // into a chevron in side view and tapering into the bow.
      for(let j=0;j<9;j++){
        const z=-2.75+j*.68,shape=zz=>2.61*Math.sqrt(Math.max(.06,1-((zz-.33)/4.82)**2))+.19;
        const sidePoint=(zz,y,offset=0)=>[s*(shape(zz)+offset),y,zz];
        const top=.64-.23*Math.abs(j-4)/5,low=-.98+.26*Math.abs(j-4)/5;
        plate(lobe,0xd16c44,[sidePoint(z+.38,top),sidePoint(z+.12,top+.03),sidePoint(z-.22,-.12),
          sidePoint(z+.12,low),sidePoint(z+.39,low),sidePoint(z+.02,-.12,.09)],.12,[s,0,0]);
        trace(lobe,0xf19a5b,[sidePoint(z+.34,top,.045),sidePoint(z+.02,-.12,.18),sidePoint(z+.34,low,.045)],.038);
      }
      for(let k=0;k<3;k++)block(lobe,0xf1c275,[s*(.42+k*.37),1.55,3.27-k*.13],[.22,.04,.48],[-.43,0,0]);
      for(let k=0;k<3;k++){
        const z=-2.4+k*1.6,q=Math.sqrt(1-(z/4.7)**2);
        const profile=[[.52,2.68],[.91,2.48],[1.36,2.20],[1.76,1.82],[2.0,1.5]];
        trace(lobe,0x72768d,profile.map(([y,x])=>[s*(x*q+.11),y,z+.30]),.043);
      }
      for(let j=0;j<2;j++){
        const x=s*(.70+j*.58);
        girder(lobe,0x555468,[x,-.12,-4.18],[x,-.12,-5.26],.19,.23,.15,.18);
      }
      for(const side of [-1,1]){
        trace(lobe,0x4d4565,[[side*.94,1.57,-3.89],[side*1.10,1.39,-4.69],[side*1.03,1.13,-5.52],[side*.71,.76,-6.12]],.050);
        plate(lobe,0x685780,[[side*.40,.92,-5.79],[side*.67,1.14,-5.51],[side*.74,1.38,-4.90],
          [side*.24,1.49,-4.83]],.06);
      }
      for(let n=0;n<4;n++){
        const x=(n-1.5)*.36;girder(lobe,0x514760,[x,1.20,-5.34],[x,1.42,-4.91],.05,.053);
      }
      exhaust(lobe,[0,-.43,-6.42],[0,0,-1],1.25,1.70);
    }
    orb(chest,purple,[0,.04,-.70],[1.18,1.72,5.52]);
    plate(chest,violet,[[0,1.23,3.53],[.67,.56,4.36],[.12,.0,7.01],[-.67,.56,4.36]],.15);
    orb(head,0xd9aa51,[0,.76,4.76],[.23,.14,.60],undefined,2);
    plate(chest,0x75688b,[[-.63,1.47,2.73],[-.48,2.01,1.74],[-.19,2.04,-.13],[.19,2.04,-.13],[.48,2.01,1.74],[.63,1.47,2.73]],.13);
    for(const sign of [-1,1])girder(chest,lavender,[sign*.31,1.61,2.42],[sign*.15,2.03,1.13],.047,.041);

    const aims=[[-.12,1,0],[.05,-1,.02],[-.79,-.53,.38],[.79,-.53,.38]];
    for(let i=0;i<aims.length;i++){
      const [ax,ay,az]=aims[i], vStart=i<2?[0,ay*1.10,-.53]:[Math.sign(ax)*2.5,-.45,2.19];
      const arm=group('Pylon'+i,chest,vStart),len=i<2?6.06:6.18,th=i<2?.81:.70;
      const dir=vec([ax,ay,az]).normalize(),tip=dir.clone().multiplyScalar(len).toArray();
      stick(arm,i<2?violet:cool,[0,0,0],tip,th,th*.37);
      for (const f of [.34,.74]){const a=dir.clone().multiplyScalar(len*f).toArray(),b=dir.clone().multiplyScalar(len*f+.13).toArray();tube(arm,purple,a,b,th*(1-.58*f));}
      const rot=group('Housing armored pylon',arm);rot.quaternion.setFromUnitVectors(fromY,dir);
      add(rot,shell([[0,th*1.16,th*1.2],[len*.13,th*1.42,th*.95],[len*.39,th*1.32,th*.79],
        [len*.72,th*.71,th*.53],[len*.81,th*.58,th*.49]],4.35,0,tau,24),i<2?0x81729d:cool);
      for(const d of [-1,1])trace(rot,purple,[[d*th*.85,len*.14,th*.79],[d*th*.91,len*.33,th*.72],[d*th*.50,len*.66,th*.49]],.038);
      const tipHead=group('GunPod'+i,arm,tip);
      add(tipHead,shell([[-.50,.58,.72],[-.38,.82,1.02],[.37,.83,1.11],[.53,.67,.85]],3.6),i<2?violet:cool);
      for(const side of [-1,1]){
        plate(tipHead,i<2?0x8074a0:lavender,[[side*.47,.46,.74],[side*.81,.38,.60],
          [side*.94,-.23,-.71],[side*.70,-.44,-1.05],[side*.43,-.36,-.52]],.08,[side,0,0]);
      }
      for(const q of (i<2?[-.36,.36]:[0])){
        tube(tipHead,graphite,[q,0,.78],[q,0,1.12],.30);
        tube(tipHead,0x71a6a0,[q,0,1.10],[q,0,1.33],.29,0,.25);
        tube(tipHead,0x78ada1,[q,0,1.33],[q,0,1.95],.25,0,.048);
        if((i===0&&q<0)||(i===3&&q===0))group(i===0?'Muzzle':'MeleeSocket',tipHead,[q,0,1.98]);
      }
    }
    batch(root);repivot(head,[0,.76,4.76]);const bounds=new T.Box3().setFromObject(root,true);
    hip.position.y-=bounds.min.y;root.scale.setScalar(40.2/(bounds.max.y-bounds.min.y));return root;
  }
  function adzam(){
    const root=group('MAX-03 Adzam'),hip=group('Hip',root,[0,5.45,0]),chest=group('Chest',hip,[0,2.91,0]);
    const plum=0x685393,orchid=0x8877b7,deep=0x493963,rose=0x9c6488;
    add(chest,shell([[-3.2,.90,.90],[-2.92,3.63,3.63],[-2.46,5.05,5.05],[-1.27,6.42,6.42],[-.53,6.93,6.93],[.10,7.21,7.21],[.47,7.02,7.02],[.80,6.24,6.24]],2),plum);
    add(chest,shell([[-.18,7.13,7.13],[-.03,7.28,7.28],[.13,7.25,7.25],[.28,7.13,7.13]],2),deep);
    add(chest,shell([[.41,6.78,6.78],[.78,6.51,6.51],[1.04,5.95,5.95],[1.54,5.42,5.42],[1.82,4.83,4.83]],2),orchid);
    const head=group('Head',chest,[0,1.38,0]);
    orb(head,rose,[0,.50,0],[4.42,1.48,4.42]);
    add(head,shell([[.58,4.39,4.39],[.86,4.50,4.50],[1.05,4.38,4.38]],2),deep);
    const upper=[[.58,4.46],[.96,4.22],[1.36,3.88],[1.69,3.47],[2.06,3.08],[2.42,2.67],[2.79,2.21],[3.12,1.82],[3.51,1.31],[3.84,.82],[4.13,.47]];
    for(let i=0;i<8;i++){
      const a=tau*i/8;
      add(head,shell(upper.map(([y,r])=>[y,r,r]),2,a+.018,a+tau/8-.018,12),i%2?0x78718e:0x827491);
    }
    // The pointed upper deck is a single faceted cone. Its broad canopy screens
    // and horizontal bridge patches are set above a lower belt of turret ports.
    const crown=[[.47,4.68],[1.02,4.20],[1.78,3.37],[2.57,2.36],[3.37,1.25],[3.9,.62],[4.15,.45]];
    for(let j=0;j<8;j++){
      const a=j*tau/8+.011,b=(j+1)*tau/8-.011;
      add(head,shell(crown.map(([y,r])=>[y,r,r]),2,a,b,12),j%2?0x7360a9:0x7969ad);
      const scout=group('Housing bridge viewports',head);scout.rotation.y=(j+.5)*tau/8;
      block(scout,deep,[0,.59,4.61],[1.27,.33,.15],[-.30,0,0]);
      block(scout,0xdea1ba,[0,.58,4.70],[.98,.16,.075],[-.30,0,0]);
    }
    stick(head,deep,[0,3.98,0],[0,4.49,0],.30,.19);
    add(head,shell([[4.38,.28,.28],[4.45,.76,.76],[4.55,.79,.79],[4.61,.22,.22]]),plum);
    stick(head,0x504559,[0,4.52,0],[0,4.84,0],.16,.041);
    const eye=group('Eye',head,[0,.83,0]);orb(eye,0xff678e,[0,0,4.47],[.38,.15,.10],undefined,2);
    for(let i=0;i<10;i++){
      const a=i*tau/10,c=Math.cos(a),s=Math.sin(a);
      const g=group('Radial armor',chest);g.rotation.y=a;
      plate(g,plum,[[-.25,1.71,5.08],[-.32,2.05,4.55],[-.26,3.81,1.56],[.26,3.81,1.56],[.32,2.05,4.55],[.25,1.71,5.08]],.14);
      tube(chest,graphite,[s*6.31,-.04,c*6.31],[s*7.28,.01,c*7.28],.25);
      tube(chest,0x9f939f,[s*7.14,.01,c*7.14],[s*7.85,.04,c*7.85],.17,1);
      if(!i)group('Muzzle',chest,[0,.04,7.88]);
    }
    for(let i=0;i<8;i++){
      const a=i*tau/8, sn=Math.sin(a),cs=Math.cos(a);let prev;
      for(let k=0;k<=8;k++){
        const angle=.13+k*.155,rr=4.53*Math.cos(angle);
        const at=[sn*rr,.63+1.985*Math.sin(angle),cs*rr];
        if(prev)stick(head,plum,prev,at,.085,.085);prev=at;
      }
    }
    for(let k=0;k<4;k++){
      const turret=group('Housing dual turret',chest);turret.rotation.y=(k+.5)*tau/4;
      orb(turret,0x63765f,[0,1.58,5.17],[.87,.56,.83]);
      add(turret,shell([[.0,.84,.90],[.15,.98,1.0],[.58,.87,.82],[.69,.54,.51]],3.65),
        0x8bb5a2,[0,1.40,5.17]);
      for(const side of [-1,1]){
        stick(turret,0x71677e,[side*.32,1.78,5.15],[side*.32,2.79,6.42],.18,.13);
        stick(turret,metal,[side*.32,2.77,6.4],[side*.32,2.99,6.67],.17,.15);
        stick(turret,rubber,[side*.32,2.99,6.67],[side*.32,3.005,6.69],.092,.092);
      }
    }
    tube(head,deep,[0,2.64,0],[0,2.70,0],.55);
    add(head,shell([[2.04,2.26,2.26],[2.31,2.03,2.03],[2.59,1.42,1.42],[2.68,.53,.53]]),plum);
    exhaust(hip,[0,-1.13,0],[0,-1,0],1.82,1.53);
    for(let i=0;i<4;i++){
      const yaw=tau*(i+.5)/4,leg=group('LandingStrut'+i,hip);leg.rotation.y=yaw;
      // Exposed trusses link the saucer to four upright green outriggers.
      // The open space between the parallel chords reads even at battlefield distance.
      const pivot=[0,2.77,5.12],end=[0,2.30,7.72];
      for(const side of [-1,1]){
        const x=side*.37;
        girder(leg,plum,[x,pivot[1],pivot[2]],[x,end[1],end[2]],.14,.16);
        girder(leg,plum,[x,1.69,5.48],[x,1.30,7.69],.13,.15);
        for(let bay=0;bay<3;bay++){
          const z=5.43+bay*.72;
          girder(leg,0x7358a5,[x,1.70-bay*.10,z],[x,2.62-bay*.13,z+.65],.10,.105);
        }
      }
      add(leg,shell([[-.14,.88,.79],[.12,.98,.97],[2.30,.98,.97],[2.70,.87,.84],[2.84,.69,.63]],
        2.3),0x7fa993,[0,.69,7.76]);
      add(leg,shell([[2.91,.91,.92],[3.10,.96,.96],[3.22,.76,.76]]),0x537c70,[0,0,7.76]);
      for(let n=0;n<3;n++)block(leg,0x536f66,[-.42+n*.40,2.54,8.71],[.15,.62,.059]);
      // Upright green lift canister and two stressed links on each of the four outriggers.
      add(leg,shell([[-1.12,.47,.52],[-.78,.80,.79],[.81,.81,.81],[1.09,.69,.7],[1.22,.49,.52]],2.6),
        0x596f62,[0,1.07,7.69]);
      exhaust(leg,[0,-.05,7.69],[0,-1,0],.59,.64);
      for(const t of [-1,1]){
        stick(leg,deep,[t*.64,2.93,5.12],[t*.58,1.58,7.55],.13,.12);
        stick(leg,metal,[t*.52,.92,7.63],[t*.31,-3.84,8.71],.084,.083);
      }
      orb(leg,plum,[0,2.86,5.27],[.67,.67,1.07]);
      stick(leg,orchid,[0,2.85,5.33],[0,1.02,7.66],.37,.29);
      tube(leg,graphite,[-.59,1.01,7.72],[.59,1.01,7.72],.41);
      stick(leg,plum,[0,1.0,7.72],[0,-4.67,8.99],.27,.18);
      stick(leg,metal,[.11,-.10,7.83],[.12,-4.42,8.75],.088,.09);
      orb(leg,deep,[0,-4.93,9.13],[.70,.49,.95]);
      add(leg,shell([[-.25,.79,1.12],[-.19,1.18,1.50],[-.09,1.23,1.52],[.08,.84,1.05]],2.35),
        0x8aafa0,[0,-5.20,9.24]);
      add(leg,shell([[-.17,.73,.89],[.00,.86,1.04],[.10,.64,.79]],2.5),plum,[0,-5.17,9.23]);
    }
    group('MeleeSocket',chest,[0,0,6.94]);batch(root);
    const bounds=new T.Box3().setFromObject(root,true);hip.position.y-=bounds.min.y;
    root.scale.setScalar(25/(bounds.max.y-bounds.min.y));return root;
  }
  // The aquatic machine carries broad crushing pincers; the space machine carries narrow hooked fighting claws.
  function clawCraft(aquatic){
    const root=group(aquatic?'MAM-07 Grabro':'MA-05 Bigro'),hip=group('Hip',root,[0,4.0,0]),chest=group('Chest',hip);
    const hull=aquatic?0x973b35:0x686f53,shade=aquatic?0x703232:0x404735,hi=aquatic?0xbc6251:0x8b9370;
    const tool=aquatic?0xbbb3a9:0x9fbdb1;
    const zshell=(g,rows,c,loc=[0,0,0],round=2)=>add(g,shell(rows,round),c,loc,[1,1,1],[Math.PI*.5,0,0]);
    if(aquatic){
      zshell(chest,[[-7.7,.21,.17],[-6.6,2.55,1.32],[-4.44,4.16,1.93],[-2.05,4.61,2.31],[.53,3.84,2.29],[3.19,2.53,1.50],[5.03,1.10,.63],[5.9,.12,.095]],hull,[0,.72,0],2.4);
      // Paired arched shell plates close over the forebody of the aquatic unit.
      // Each is lofted along the keel, with a real center parting and a dark lower sill.
      for(const side of [-1,1]){
        const ribs=[[-4.95,1.51,1.40,1.52],[-4.06,2.88,1.65,2.18],[-2.16,3.71,1.83,2.70],
          [.26,3.72,1.68,2.65],[2.14,3.22,1.50,2.02],[3.89,2.24,1.20,1.58],[5.27,.84,.79,.71],[5.63,.14,.65,.15]];
        const pts=[],idx=[];
        for(const [z,w,y,h] of ribs)for(let i=0;i<=10;i++){
          const t=i/10,arch=Math.sin(t*Math.PI*.91);
          pts.push(side*(.09+w*t),y+h*(.66+.44*arch)-.60*h*t*t,z-.29*arch);
        }
        for(let j=0;j<ribs.length-1;j++)for(let i=0;i<10;i++){const v=j*11+i;idx.push(v,v+11,v+1,v+1,v+11,v+12);}
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
        add(chest,geo,side>0?0xae4a3c:0xa94639);
        trace(chest,0x662d2c,ribs.map(([z,w,y,h])=>[side*(.09+w),y+h*(.06+.44*Math.sin(Math.PI*.91)),z]),.105);
        // The tall swept stabilizer rises from the aft of each carapace, returning
        // over itself like the fin on a marine animal.
        plate(chest,hull,[[side*.74,3.31,-4.40],[side*1.55,4.84,-5.68],[side*2.34,5.60,-6.63],
          [side*3.13,5.72,-7.14],[side*2.45,5.21,-7.09],[side*1.99,4.46,-6.13],[side*1.61,3.40,-4.50]],.24,[side,.1,0]);
        plate(chest,0x975445,[[side*3.01,.79,-.02],[side*5.02,.49,-2.04],[side*6.44,.29,-5.56],
          [side*7.08,.56,-8.42],[side*7.46,1.38,-9.31],[side*7.29,.19,-9.00],[side*6.99,-.17,-6.11],
          [side*5.72,-.19,-2.52],[side*3.70,.14,.25]],.29);
      }
      for(const s of [-1,1]){
        // Paired toroidal intakes and the long swept hydroplane make the aquatic ship read as a ray.
        zshell(chest,[[-4.39,.68,.74],[-3.91,.96,1.04],[-3.58,1.06,1.11],[1.33,.81,.85],[2.01,.58,.66]],hi,[s*2.91,.04,-.39]);
        bullseye(chest,[s*2.91,.04,1.63],[0,.04,1],.58,0x9d6950);
        for(let q=0;q<4;q++)stick(chest,shade,[s*(2.69+q*.16),-.28,1.7],[s*(2.69+q*.16),.33,1.74],.037,.037);
        plate(chest,shade,[[s*.11,2.98,-.68],[s*1.05,2.91,-1.18],[s*1.11,2.70,1.14],[s*.49,2.69,1.92]],.15);
        for(let q=0;q<4;q++)girder(chest,0xaf6950,[s*.36,3.00,-.73+q*.45],[s*.88,2.96,-.87+q*.44],.045,.053);
        plate(chest,0xa14937,[[s*2.81,1.68,-3.42],[s*4.99,1.18,-4.99],[s*6.32,.65,-7.97],
          [s*6.72,.48,-8.56],[s*6.41,.43,-5.22],[s*5.10,.71,-1.97]],.38);

        plate(chest,hull,[[s*.60,1.86,3.19],[s*3.87,.43,3.21],[s*6.85,.72,-4.36],[s*6.38,1.11,-6.71],[s*2.44,1.95,-4.86]],.60);
        plate(chest,hi,[[s*3.08,1.31,.44],[s*4.54,1.23,-1.42],[s*6.30,1.28,-5.63],[s*4.04,1.96,-4.33]],.13);
        zshell(chest,[[-4.55,.80,.66],[-3.93,1.04,.93],[.36,.96,.81],[1.23,.58,.48]],shade,[s*2.39,-.93,-1.23]);
        exhaust(chest,[s*2.41,-.86,-5.89],[0,0,-1],.83,1.31);
        for(let k=0;k<5;k++)block(chest,shade,[s*(3.8+.14*k),1.72,-1.69-k*.40],[.77,.035,.12],[0,s*.27,0]);
      }
    }else{
      zshell(chest,[[-6.21,2.97,1.51],[-5.82,4.0,2.02],[-3.40,4.81,2.17],[-.81,4.55,2.02],[1.56,3.62,1.93],[4.10,1.84,1.51],[5.56,.53,.63],[5.93,.13,.16]],hull,[0,1.0,0],2.9);
      for(const s of [-1,1]){
        // Bigro has a swept, serrated side cowl rather than rounded hydroplanes.
        // The inclined dark groove contains three recessed launch-port collars.
        const cheek=group('Housing stepped side intake',chest,[s*2.75,2.10,1.07]);
        cheek.rotation.y=s*.58;
        plate(cheek,0x323a35,[[s*-1.24,-.32,.44],[s*.54,.09,.13],[s*1.51,1.04,-.35],
          [s*1.36,.25,.29],[s*.75,-.34,.51],[s*-.90,-.69,.64]],.10,[0,.17,1]);
        for(const [x,y,z] of [[-.73,-.37,.66],[-.08,-.21,.60],[.56,.00,.42]]){
          tube(cheek,0x67465e,[s*x,y,z-.13],[s*x,y,z+.025],.16);
          tube(cheek,0x271f2c,[s*x,y,z+.027],[s*x,y,z+.048],.098);
        }
        for(let j=0;j<5;j++){
          const zz=-1.74-j*.61;
          plate(chest,shade,[[s*3.70,2.52,zz+.48],[s*4.01,2.86,zz+.23],
            [s*4.35,3.29,zz-.48],[s*4.27,2.70,zz-.32],[s*3.89,2.45,zz+.09]],.12,[s*.5,.70,0]);
        }
        // Interlocking glacis plates step down into an angular prow, above the underslung claws.
        plate(chest,0x66865a,[[s*.13,2.84,2.04],[s*.26,2.82,-2.48],[s*1.84,3.03,-4.63],
          [s*3.86,2.69,-4.55],[s*4.36,2.39,-2.39],[s*3.39,2.43,.97],[s*1.53,2.69,3.86]],.42);
        trace(chest,0x3e5b44,[[s*.39,3.01,1.64],[s*.43,3.04,-.46],[s*.83,3.12,-1.36],[s*1.39,3.20,-2.32]],.063);
        for(let k=0;k<5;k++)girder(chest,0x354a3e,[s*(2.48+.07*k),2.94,-3.33+k*.52],[s*(3.46+.03*k),2.82,-3.55+k*.52],.065,.075);
        plate(chest,shade,[[s*1.77,2.35,-4.21],[s*2.35,2.40,-4.36],[s*2.86,4.96,-5.85],[s*2.64,5.47,-6.91],[s*1.99,2.24,-6.18]],.20,[s*.69,.46,0]);
        trace(chest,hi,[[s*2.32,2.59,-4.59],[s*2.67,4.06,-5.36],[s*2.75,4.98,-5.94]],.11);

        zshell(chest,[[-3.39,1.51,1.44],[-3.13,1.68,1.55],[-.12,1.49,1.56],[1.85,.93,1.13],[2.65,.28,.59]],shade,[s*2.45,.68,-3.45]);
        exhaust(chest,[s*2.44,.65,-6.79],[0,0,-1],1.51,1.98);
        plate(chest,hull,[[s*2.12,2.36,-.48],[s*4.11,2.32,-.83],[s*5.43,4.05,-5.92],[s*5.07,1.31,-7.18],[s*3.26,1.29,-6.60]],.28,[s*.78,.30,0]);
        plate(chest,hull,[[s*3.66,1.07,.41],[s*4.09,2.39,-.02],[s*5.68,4.39,-2.94],[s*6.12,4.86,-4.13],
          [s*6.06,2.34,-5.37],[s*5.28,1.04,-5.69],[s*4.01,.46,-2.36]],.36,[s*.68,.46,0]);
        for(let k=0;k<4;k++)stick(chest,hi,[s*(4.06+.29*k),2.48+.38*k,-1.96-k*1.01],[s*(4.15+.29*k),3.13+.38*k,-2.48-k*1.01],.09,.025);
        plate(chest,hi,[[s*.17,.39,5.49],[s*2.50,.82,3.02],[s*3.34,-.26,1.60],[s*1.35,-.43,4.77]],.22,[0,.65,.40]);
        for(let k=0;k<3;k++)stick(chest,graphite,[s*(2.23+k*.32),.71,2.79-k*.30],[s*(2.32+k*.32),.72,3.04-k*.29],.12,.12);
      }
    }
    const head=group('Head',chest,[0,aquatic?2.14:2.75,aquatic?3.17:2.98]);
    const domeRows=aquatic?[[-.34,2.12,1.4],[.03,2.04,1.47],[.61,1.65,1.27],[1.12,1.01,.90],[1.41,.19,.30]]:[[-.39,1.92,1.48],[.13,1.75,1.40],[.70,1.34,1.25],[1.18,.85,.88],[1.51,.14,.27]];
    if(aquatic)add(head,shell(domeRows,2.8),hull);
    else{
      plate(head,hull,[[0,1.81,-1.31],[-1.37,1.19,-.62],[-2.22,.39,-.22],[-1.87,.59,.85],
        [0,.18,1.74],[1.87,.59,.85],[2.22,.39,-.22],[1.37,1.19,-.62]],.44);
      for(const sign of [-1,1]){
        plate(head,hi,[[0,.20,1.73],[sign*1.90,.61,.84],[sign*2.06,.10,1.01],[sign*.35,-1.42,2.20],
          [sign*.15,-1.37,2.28],[sign*.28,-.28,1.71]],.16,[0,0,1]);
        trace(head,shade,[[sign*.36,-.29,1.89],[sign*1.13,.06,1.49],[sign*1.81,.37,1.02]],.045);
      }
      plate(head,shade,[[0,.11,1.71],[-1.78,.49,1.10],[-.12,-.43,1.94],[.12,-.43,1.94],[1.78,.49,1.10]],.045,[0,0,1]);
    }
    const crown=domeRows.at(-1);if(aquatic)orb(head,hull,[0,crown[0],0],[crown[1],.063,crown[2]]);
    for(const s of [-1,1]){
      plate(head,hi,[[s*.21,1.31,.41],[s*1.28,.74,.94],[s*1.46,.62,1.11],[s*.45,1.28,.67]],.045,[0,.67,.45]);
      plate(chest,shade,[[s*1.01,2.65,-4.85],[s*1.43,2.55,-4.39],[s*2.31,2.54,-1.89],[s*2.15,2.67,-1.58]],.12);
    }
    if(aquatic)add(head,shell([[-.26,2.12,1.50],[.06,2.05,1.54],[.22,1.98,1.48]],2.8,-1.1,1.1,30),rubber);
    if(aquatic){
      // A dark armored ram projects from beneath the two separate shell lips.
      plate(head,0x616269,[[-.66,-.46,1.23],[-.52,-.21,1.89],[0,-.45,2.94],
        [.52,-.21,1.89],[.66,-.46,1.23],[0,-.70,1.57]],.11,[0,-.23,1]);
      for(const sign of [-1,1]){
        plate(head,0x60312f,[[sign*.17,.31,1.61],[sign*.72,.54,1.51],[sign*1.61,.61,1.14],
          [sign*1.91,.77,.72],[sign*1.73,.39,.96],[sign*.66,.24,1.59]],.07,[0,0,1]);
      }
    }else{
      for(const sign of [-1,1]){
        plate(head,0x394334,[[sign*.23,.08,1.82],[sign*.76,.34,1.67],[sign*1.44,.73,1.30],
          [sign*1.92,1.0,.77],[sign*1.53,.43,1.36],[sign*.38,-.18,1.91]],.055,[0,0,1]);
        plate(head,0x949c78,[[sign*.13,.63,1.67],[sign*.93,1.22,1.11],[sign*1.65,1.63,.27],
          [sign*1.26,.93,1.26],[sign*.27,.18,1.89]],.15,[0,.35,1]);
      }
    }
    const eye=group('Eye',head,[0,aquatic?-.04:-.10,0]);orb(eye,aquatic?0xffcb5a:0xfa5286,[0,0,aquatic?1.53:1.91],[.27,.14,.085],undefined,2);
    for(const [side,s] of [['R',-1],['L',1]]){
      const arm=group('ClawArm'+side,chest,[s*(aquatic?2.48:2.86),-.70,aquatic?2.02:.30]);
      orb(arm,shade,[0,0,0],[.86,.80,.94]);
      const elbow=[s*(aquatic?.99:2.00),aquatic?-.53:-1.13,aquatic?3.15:2.30];
      stick(arm,hull,[0,0,0],elbow,aquatic?.68:.59,aquatic?.82:.45);
      const ea=vec(elbow);girder(arm,hi,[s*.08,.13,.25],ea.clone().add(vec([0,.12,-.14])).toArray(),
        aquatic?.51:.39,aquatic?.42:.31,aquatic?.70:.36,aquatic?.49:.25);
      for(const w of [-1,1])trace(arm,shade,[[s*.12+w*.30,.07,.18],[elbow[0]*.54+w*.3,elbow[1]*.56+.2,elbow[2]*.6],[elbow[0]+w*.29,elbow[1]+.17,elbow[2]-.13]],.078);
      const fore=group('ClawFore'+side,arm,elbow);
      orb(fore,graphite,[0,0,0],[.73,.72,.65]);
      const wrist=[s*(aquatic?.36:.99),aquatic?-.62:-.72,aquatic?3.82:3.04];
      stick(fore,hull,[0,0,.08],wrist,aquatic?1.00:.64,aquatic?.68:.50);
      for(let k=0;k<3;k++)tube(fore,shade,[wrist[0]*(k*.16+.16),wrist[1]*(k*.16+.16),wrist[2]*(k*.16+.16)],[wrist[0]*(k*.16+.18),wrist[1]*(k*.16+.18),wrist[2]*(k*.16+.18)],aquatic?.94-k*.05:.65-k*.025);
      if(aquatic){
        const wd=vec(wrist),rail=group('Housing claw shell',fore);
        rail.quaternion.setFromUnitVectors(fromY,wd.clone().normalize());
        const L=wd.length();
        add(rail,shell([[.16,.72,.64],[.52,1.10,.94],[1.1,1.12,.97],[L*.69,.98,.83],[L*.89,.74,.68],[L,.58,.64]],2.75),0xa84f3a);
        for(const d of [-1,1])trace(rail,shade,[[d*.60,.73,.75],[d*.65,1.35,.73],[d*.56,L*.64,.68],[d*.42,L*.87,.62]],.057);
      }else{
        const rail=group('Housing forearm tool carriage',fore);rail.quaternion.setFromUnitVectors(fromY,vec(wrist).normalize());
        const L=vec(wrist).length();
        add(rail,shell([[.10,.63,.58],[.33,.80,.68],[L*.54,.75,.68],[L*.73,.62,.62],[L*.86,.62,.56]],
          4.45,0,tau,18),0x86a296);
        for(const side of [-1,1]){
          girder(rail,0x465f57,[side*.72,.51,.40],[side*.67,L*.55,.41],.091,.10);
          girder(rail,0xb1c9b8,[side*.49,.45,.58],[side*.46,L*.55,.60],.064,.068);
        }
        girder(fore,0x849d90,[0,.12,.18],wrist,.69,.47,.43,.31);
        for(const w of [-1,1]){
          tube(fore,graphite,[w*.36,-.24,.25],[w*.36+wrist[0]*.55,wrist[1]*.55-.24,wrist[2]*.55],.15);
          tube(fore,metal,[w*.36+wrist[0]*.55,wrist[1]*.55-.24,wrist[2]*.55],[w*.30+wrist[0],wrist[1]-.23,wrist[2]-.18],.095,1);
        }
      }
      if(aquatic){
        // In its cruising configuration the claws sweep aft into channels along the
        // underside. The shoulder and elbow unwind separately when the pilot attacks.
        arm.rotation.y=s*2.05;fore.rotation.y=s*1.09;
      }
      const hand=group('ClawHand'+side,fore,wrist);
      orb(hand,aquatic?shade:0x587567,[0,0,.24],[.70,.66,.73]);
      if(!aquatic){
        girder(hand,0x91a99f,[0,0,-.25],[0,0,.65],.72,.51,.76,.48);
        for(const sign of [-1,1]){
          tube(hand,0x465e57,[sign*.61,0,.50],[sign*.79,0,.50],.32);
          tube(hand,0xadc6b9,[sign*.74,0,.50],[sign*.83,0,.50],.20,1);
        }
      }
      for(const sign of [-1,1]){
        const axis=aquatic?[0,sign,0]:[sign,0,0];
        const jaw=group('Pincer'+side+(sign>0?'A':'B'),hand,[axis[0]*.27,axis[1]*.27,.35]);
        const a=[0,0,0],b=[axis[0]*.76,axis[1]*.76,.95],c=[axis[0]*.90,axis[1]*.90,1.85],d=[axis[0]*.47,axis[1]*.47,2.55];
        stick(jaw,tool,a,b,.37,.30);stick(jaw,tool,b,c,.30,.21);stick(jaw,tool,c,d,.21,.022);
        if(aquatic){
          const y=sign;
          plate(jaw,0xc8a580,[[0,0,0],[0,y*.83,.67],[0,y*1.16,1.42],[0,y*1.13,1.84],[0,y*.45,2.63],
            [0,y*.62,1.73],[0,y*.32,1.13],[0,y*-.20,.48]],.38,[s,0,0]);
        }else{
          const x=sign;
          plate(jaw,0xa0ac91,[[0,0,0],[x*.84,0,.71],[x*1.07,0,1.47],[x*.98,0,1.88],
            [x*.45,0,2.66],[x*.64,0,1.72],[x*.36,0,1.13],[x*-.12,0,.48]],.19);
        }
        if(s<0&&sign>0)group('MeleeSocket',jaw,d);
      }
      stick(hand,hi,[0,0,.20],[0,0,2.62],.25,.035);
    }
    const muzzleZ=aquatic?6.06:5.90;
    tube(chest,graphite,[0,.28,muzzleZ-.61],[0,.22,muzzleZ],.34);
    tube(chest,ochre,[0,.22,muzzleZ],[0,.22,muzzleZ+.06],.20);
    group('Muzzle',chest,[0,.22,muzzleZ+.09]);
    batch(root);
    const bounds=new T.Box3().setFromObject(root,true),h=bounds.max.y-bounds.min.y;
    hip.position.y-=bounds.min.y;root.scale.setScalar((aquatic?26:24)/h);return root;
  }

  function zakrello(){
    const root=group('MA-04X Zakrello'),hip=group('Hip',root),chest=group('Chest',hip,[0,3.25,0]),head=group('Head',chest);
    const gold=0xdfa735,yellow=0xf0bf4e,shadow=0xa07832,redShell=0x9e5040,orange=0xc38b49;
    // The high yellow skull contains a genuinely open mouth rather than a dark polygon painted on a nose.
    const skull=[[.12,2.09,2.09,-.43],[.48,2.48,2.72,-.48],[1.42,2.69,2.81,-.50],
      [2.16,2.62,2.60,-.53],[2.87,2.11,2.10,-.65],[3.36,1.35,1.46,-.84],[3.57,.43,.63,-.98],[3.6,.06,.08,-1.0]];
    add(head,shell(skull,2.55),gold);
    for(const sign of [-1,1]){
      // Sloping split brow with oblique emerald lenses and thick dark metal gasket.
      plate(head,yellow,[[sign*.04,1.86,2.36],[sign*.48,2.35,2.21],[sign*1.44,2.71,1.62],[sign*2.26,2.11,1.05],
        [sign*2.54,1.46,.95],[sign*2.32,.72,1.43],[sign*1.63,.52,2.03],[sign*.37,1.25,2.56]],.27,[0,.50,.82]);
      // The dark purple eyebrow is much longer than the low, blue triangular
      // optical window. Separate walls leave a narrow gold knife-edge between them.
      plate(head,0x584142,[[sign*.24,1.65,2.61],[sign*.44,2.32,2.34],[sign*1.03,2.74,1.93],
        [sign*1.68,2.80,1.52],[sign*2.05,2.60,1.41],[sign*1.69,2.13,1.91],[sign*.58,1.62,2.58]],.10,[0,.14,1]);
      plate(head,0x4e478d,[[sign*.39,1.76,2.64],[sign*.62,2.31,2.38],[sign*1.16,2.64,1.99],
        [sign*1.74,2.73,1.63],[sign*1.91,2.64,1.50],[sign*1.53,2.19,2.00],[sign*.69,1.81,2.55]],.08,[0,.22,1]);
      const socket=[[sign*.25,1.34,2.66],[sign*.80,1.39,2.59],[sign*1.88,1.47,2.10],
        [sign*2.07,1.33,1.98],[sign*1.67,.80,2.22],[sign*.64,.69,2.63],[sign*.35,.84,2.66]];
      plate(head,0x473440,socket,.11,[0,0,1]);
      plate(head,0x318899,[[sign*.42,1.25,2.79],[sign*1.77,1.37,2.27],[sign*1.47,.93,2.50],[sign*.62,.79,2.76]],.10,[0,0,1]);
      plate(head,0x9be0db,[[sign*.50,1.17,2.86],[sign*1.46,1.27,2.48],[sign*.75,1.06,2.77]],.018,[0,0,1]);
      for(let k=0;k<3;k++)stick(head,shadow,[sign*(.26+k*.26),2.56+k*.11,1.87-k*.22],[sign*(.48+k*.26),2.67+k*.09,1.67-k*.23],.044,.046);
      orb(head,redShell,[sign*1.43,2.76,-.82],[.69,.51,.76]);
      const cap=group('Housing recessed cap',head,[sign*.96,3.16,-1.45]);cap.rotation.z=-sign*.36;
      tube(cap,shadow,[0,-.12,0],[0,.10,0],.55);orb(cap,redShell,[0,.09,-.02],[.505,.21,.50]);
      trace(head,0xb2893e,[[sign*1.52,2.66,-1.78],[sign*1.66,2.23,-2.19],[sign*1.54,1.68,-2.64],[sign*1.27,1.47,-2.87]],.042);
      for(let k=0;k<4;k++)girder(head,0x805f32,[sign*(.67+k*.22),.96,-3.15+k*.075],[sign*(.80+k*.22),1.32,-3.00+k*.07],.051,.052);
      // Side arm ball and hinge link, under a circular fairing.
      bullseye(head,[sign*2.51,.99,-.59],[sign,0,0],.74,0xb47749);
      plate(head,gold,[[sign*1.48,.39,1.88],[sign*2.22,.56,1.47],[sign*2.67,-.32,1.13],[sign*2.39,-1.63,1.05],
        [sign*1.54,-1.55,1.73]],.33,[sign*.35,0,1]);
      orb(chest,redShell,[sign*1.56,-1.43,-.74],[1.27,1.13,2.05]);
      // The bulky orange drive cylinders protrude aft of the compact yellow
      // face; the smaller red rings stay attached to the brow.
      const drive=group('Engine Zakrello lateral nacelle',chest,[sign*2.56,-1.04,-1.62]);
      add(drive,shell([[-4.55,.94,.94],[-4.40,1.21,1.19],[-3.96,1.28,1.26],[-1.30,1.15,1.13],
        [-.48,.89,.87]],2.1),0xbb8335,[0,0,0],[1,1,1],[Math.PI*.5,0,0]);
      for(const z of [-3.98,-2.89])tube(drive,0x996428,[0,0,z-.07],[0,0,z+.09],1.265);
      exhaust(drive,[0,0,-4.55],[0,0,-1],.87,.83);
      const pp=group('Housing missile pontoon',chest,[sign*2.05,-1.65,-.85]);
      add(pp,shell([[-2.63,.53,.61],[-2.42,1.01,.88],[-1.94,1.15,1.02],[1.54,1.11,1.0],[2.01,1.03,.94],[2.15,.89,.79]],3.0),
        orange,[0,0,0],[1,1,1],[Math.PI*.5,0,0]);
      exhaust(pp,[0,-.09,-2.72],[0,-.06,-1],.86,1.29);
      const ring=group('Housing missile array',pp,[0,0,2.12]);
      for(const [x,y] of [[-.35,.30],[.35,.30],[-.35,-.28],[.35,-.28]])bullseye(ring,[x,y,.015],[0,0,1],.252,0x714836);
      for(let k=0;k<3;k++)tube(pp,shadow,[0,0,-1.92+k*.33],[0,0,-1.84+k*.33],1.06);
      const arm=group('ScytheArm'+(sign<0?'R':'L'),chest,[sign*2.60,.85,-.40]);
      orb(arm,redShell,[0,0,0],[.61,.56,.60]);
      girder(arm,yellow,[sign*.04,-.03,-.02],[sign*1.39,-.96,.37],.49,.47,.36,.34);
      const elbow=[sign*1.39,-.96,.37];
      tube(arm,graphite,[elbow[0]-sign*.27,elbow[1],elbow[2]],[elbow[0]+sign*.30,elbow[1],elbow[2]],.44);
      const fore=group('ScytheFore'+(sign<0?'R':'L'),arm,elbow);
      girder(fore,gold,[0,0,0],[sign*.71,.12,1.40],.4,.4,.30,.32);
      bullseye(fore,[sign*.66,.15,1.26],[sign,0,0],.30,0xb37945);
      const blade=group('Scythe'+(sign<0?'R':'L'),fore,[sign*.71,.1,1.36]);
      // The sharpened concave edge curves inside the outer crescent. Mirrored faces make a solid blade.
      const outline=[[0,0,0],[sign*.09,.18,.23],[sign*.66,.07,1.17],[sign*.89,-.21,2.37],[sign*.71,-.56,3.60],
        [sign*.04,-.95,4.65],[sign*.29,-.42,3.37],[sign*.15,-.13,2.43],[sign*-.10,.01,1.76],[sign*-.18,-.12,.48]];
      for(const p of outline){p[0]*=1.18;p[1]=p[1]*1.9-.28*p[2];}
      plate(blade,0x75b4bc,outline,.18,[0,1,0]);
      const spine=[outline[0],outline[2],outline[3],outline[4],outline[5],
        [sign*.72,-1.45,3.36],[sign*.64,-.79,2.13],[sign*.29,-.39,1.08]];
      plate(blade,0xa3cbd1,spine,.071,[0,1,0]);
      trace(blade,0xd5dedc,[outline[2],outline[3],outline[4],outline[5]],.040);
      if(sign<0)group('MeleeSocket',blade,outline[5]);
    }
    const mouthRows=[[-1.27,1.71,.61,1.49],[-.96,2.04,.86,1.48],[-.65,2.1,.92,1.53],[-.15,2.06,.85,1.52],[.24,1.84,.75,1.56],[.49,1.47,.51,1.56]];
    add(head,shell(mouthRows,3.7),0x442e39);
    plate(head,0x242d31,[[-1.87,-.47,2.33],[-1.60,-1.06,2.14],[1.60,-1.06,2.14],[1.87,-.47,2.33],
      [1.63,.29,2.31],[.55,.77,2.52],[-.55,.77,2.52],[-1.63,.29,2.31]],.09,[0,0,-1]);
    for(const sign of [-1,1]){
      stick(head,0xefe5c4,[sign*1.50,.51,2.50],[sign*1.36,-.52,2.82],.285,.114);
      stick(head,0xf5ebca,[sign*1.36,-.52,2.82],[sign*1.21,-.94,2.75],.115,.018);
      for(let j=0;j<3;j++)girder(head,0x6e4852,[sign*.81,-.71+j*.28,2.38],[sign*1.43,-.57+j*.26,2.41],.05,.065);
      stick(head,0xdfd8ba,[sign*1.72,-.90,2.27],[sign*1.61,-.42,2.56],.126,.02);
    }
    bullseye(chest,[0,-.42,2.42],[0,0,1],.47,0xbe7256);group('Muzzle',chest,[0,-.42,2.55]);
    plate(head,gold,[[-1.75,-1.10,2.21],[-1.00,-1.35,2.27],[.98,-1.35,2.27],[1.75,-1.10,2.21],[1.33,-.94,2.37],[-1.33,-.94,2.37]],.11);
    batch(root);
    const bounds=new T.Box3().setFromObject(root,true);hip.position.y-=bounds.min.y;
    root.scale.setScalar(14/(bounds.max.y-bounds.min.y));return root;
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
  const factories={elmeth,zeong,zakrello,'big-zam':bigZam,'brau-bro':brauBro,adzam,grabro:()=>clawCraft(true),bigro:()=>clawCraft(false)};
  function create(kind,spec) {
    if(!factories[kind])throw new Error('Unsupported mobile armor: '+kind);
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
    return {group:root,muzzle,meleeSocket,update};
  }
  return {create};
}

export function createSpaceEnemy(THREE, kind, spec={}) {
  if(!assetCache.has(THREE))assetCache.set(THREE,buildKit(THREE));
  const id=String(kind).toLowerCase().replaceAll('_','-');
  const normalized=({'bigzam':'big-zam','braw-bro':'brau-bro','braubro':'brau-bro','elmeth':'elmeth','zeong':'zeong'})[id]||id;
  return assetCache.get(THREE).create(normalized,spec||{});
}
