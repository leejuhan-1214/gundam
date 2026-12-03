// Original hard-surface meshes for the MAN-08 and MSN-02. Z is forward, Y is up.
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
  const sphere = new T.SphereGeometry(1, 32, 20);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 28);
  const fromY = new T.Vector3(0, 1, 0);
  const surfaces = [
    new T.MeshStandardMaterial({vertexColors:true, metalness:.52, roughness:.43, side:T.DoubleSide}),
    new T.MeshStandardMaterial({vertexColors:true, metalness:.82, roughness:.24, side:T.DoubleSide}),
    new T.MeshBasicMaterial({vertexColors:true, toneMapped:false, side:T.DoubleSide}),
  ];
  const graphite = 0x313640, rubber = 0x171e28, metal = 0x767b83, light = 0xafd4ed;
  const green = 0x698866, gShade = 0x4b6951, mint = 0x87a07a;
  const navy = 0x334568, darkBlue = 0x293851, blue = 0x526b92, pale = 0x8898b5;
  const red = 0xa44548, pink = 0xc37983, ochre = 0xc79741;

  function add(g, geo, color, at=[0,0,0], size=[1,1,1], rotation=[0,0,0], mode=0) {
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
    const arr=[], idx=[], cp=x=>Math.sign(x)*Math.pow(Math.abs(x),2/power);
    for(const [y,rx,rz,z=0,x=0] of rows)for(let i=0;i<=n;i++) {
      const a=start+(end-start)*i/n;
      arr.push(x+rx*cp(Math.sin(a)),y,z+rz*cp(Math.cos(a)));
    }
    const w=n+1;
    for(let r=0;r<rows.length-1;r++)for(let s=0;s<n;s++){
      const i=r*w+s;idx.push(i,i+1,i+w,i+1,i+w+1,i+w);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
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
    for(const part of g.children.filter(c=>c.isGroup))batch(part);
    const bins=[[],[],[]];for(const o of [...g.children])if(o.isMesh){bins[o.userData.mode].push(o);g.remove(o);}
    bins.forEach((bin,mode)=>{
      if(!bin.length)return;const pp=[],nn=[],cc=[],ii=[];
      const q=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3(),col=new T.Color();
      for(const o of bin){
        o.updateMatrix();const ge=o.geometry;nm.getNormalMatrix(o.matrix);col.setHex(o.userData.paint);
        const p=ge.attributes.position, normal=ge.attributes.normal,k=pp.length/3;
        for(let i=0;i<p.count;i++){
          q.fromBufferAttribute(p,i).applyMatrix4(o.matrix);n.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize();
          pp.push(q.x,q.y,q.z);nn.push(n.x,n.y,n.z);cc.push(col.r,col.g,col.b);
        }
        const a=ge.index?.array;if(a)for(const j of a)ii.push(k+j);else for(let j=0;j<p.count;j++)ii.push(k+j);
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));geo.setAttribute('color',new T.Float32BufferAttribute(cc,3));
      geo.setIndex(ii);geo.computeBoundingSphere();const mesh=new T.Mesh(geo,surfaces[mode]);
      mesh.name=g.name+(mode===2?' illuminated optics':' armor');mesh.castShadow=mode!==2;mesh.receiveShadow=mode!==2;g.add(mesh);
    });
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
      const v=[],idx=[],nx=36,nz=76;
      for(let iz=0;iz<=nz;iz++)for(let ia=0;ia<=nx;ia++){
        let z=-10+24.6*iz/nz,an=l+(r-l)*ia/nx;v.push(...sample(z,an,offset));
      }
      for(let iz=0;iz<nz;iz++)for(let ia=0;ia<nx;ia++){
        const z=-10+24.6*(iz+.5)/nz,a=l+(r-l)*(ia+.5)/nx;
        if(slots && ((Math.abs(a)-.614)/.069)**2+((z-3.2)/4.3)**2<1)continue;
        const i=iz*(nx+1)+ia,s=nx+1;idx.push(i,i+s,i+1,i+1,i+s,i+s+1);
      }
      const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(v,3));ge.setIndex(idx);ge.computeVertexNormals();add(chest,ge,c);
    }
    crown(-1.56,1.56,graphite,-.12,false);
    const bands=[[-1.56,-.845,gShade],[-.838,-.270,green],[-.265,.265,0x718f6d],[.270,.838,green],[.845,1.56,gShade]];
    for(const [a,b,c] of bands)crown(a,b,c,.02,true);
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
      const wing=group(s>0?'Port tailplane':'Starboard tailplane',hip);
      plate(wing,green,[[s*3.3,4.2,-5],[s*10.8,4.45,-9.1],[s*13.5,5.2,-10.4],[s*8.2,4.7,-3.4],[s*5.9,4.4,-1.0]],.36);
      plate(wing,mint,[[s*7.1,5.2,-7.7],[s*8.2,8.1,-9.6],[s*9.7,9.2,-10.5],[s*9.,6.5,-7.9],[s*8.0,4.9,-4.9]],.32,[s*.6,.3,0]);
      orb(hip,gShade,[s*4.0,3.05,-1.2],[3.55,2.25,7.9]);
      orb(hip,graphite,[s*3.85,3.0,5.28],[2.19,1.4,1.54]);
      for(let k=0;k<5;k++)block(hip,0x56645c,[s*3.85,2.09+k*.43,6.41+(k===2?.27:.10)],[3.06-Math.abs(k-2)*.31,.12,.24],[-.18,0,0]);
      const gun=group(s<0?'Starboard cannon':'Port cannon',chest,[s*5.02,9.88,1.77]);
      orb(gun,graphite,[0,0,0],[.52,.51,.84]);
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
    plate(torso,blue,[[-1.06,4.07,1.03],[-.72,4.44,.90],[.72,4.44,.90],[1.06,4.07,1.03],[.80,3.32,1.53],[-.80,3.32,1.53]],.15,[0,0,1]);
    digit(torso,'02',[-.31,3.48,1.58],.29);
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
    tube(head,graphite,[0,.48,.67],[0,.48,1.02],.20,1);
    for(const [side,s] of [['L',1],['R',-1]]){
      const shoulder=group('Shoulder'+side,torso,[s*2.24,3.27,.01]);
      orb(shoulder,graphite,[s*.18,-.05,0],[.74,.67,.75]);
      const mantle=group('Pauldron',shoulder), rr=s*Math.PI/2;
      const pauldron=shell([[-1.36,.04,.04,.08],[-1.2,.25,.27,.06],[-.69,.74,.78],[-.18,.96,1.15],[.36,1.08,1.20],[.85,.97,.99],[1.12,.69,.72]],2.25,0,tau,42);
      add(mantle,pauldron,navy,[s*.56,.32,0],[1,1,1],[0,0,rr+s*.65]);
      plate(mantle,blue,[[s*.04,-.06,1.01],[s*.33,-1.2,.83],[s*1.36,.85,.72],[s*1.90,1.76,.06],[s*.73,.81,.95]],.18,[0,0,1]);
      const arm=group('Arm'+side,shoulder,[s*.34,-.17,0]);
      tube(arm,frameColor(),[0,.12,0],[s*.43,-2.17,.05],.55);
      for(let k=0;k<3;k++)tube(arm,metal,[s*.33,-.72-k*.34,.02],[s*.36,-.86-k*.34,.03],.61);
      const lower=group('Forearm'+side,arm,[s*.44,-2.14,.06]);
      orb(lower,graphite,[0,0,0],[.64,.55,.61]);
      add(lower,shell([[-2.20,.66,.67],[-1.95,.79,.79],[-.99,.85,.88],[-.37,.74,.74],[-.20,.56,.55]],3.3),pale);
      add(lower,shell([[-1.04,.85,.89],[-.84,.90,.94],[-.55,.86,.84],[-.47,.80,.82]],3.15),ochre);
      for(const w of [-1,1])block(lower,0xe6b74e,[w*.74,-.93,.27],[.31,.68,.87],[0,0,w*.10]);
      const hand=group('Hand'+side,lower,[0,-2.13,.04]);
      orb(hand,blue,[0,-.32,.02],[.66,.60,.44]);
      for(let k=0;k<5;k++){
        const thumb=k===4, xx=thumb?-.56*s:(k-1.5)*.277*s;
        const y=thumb?-.44:-.77, len=thumb?.65:1.05-Math.abs(k-1)*.11;
        const a=[xx,y,.14],b=[xx+(thumb?-.36*s:0),y-len*.50,.28],c=[b[0],b[1]-len*.36,.62];
        tube(hand,blue,a,b,thumb?.205:.158,0,.149);orb(hand,graphite,b,[.17,.16,.17]);tube(hand,pale,b,c,.153,0,.12);
        const tip=[c[0],c[1]-.05,c[2]+.15];tube(hand,rubber,c,tip,.10);
        if(!thumb&&k===1)group(s<0?'Muzzle':'MeleeSocket',hand,tip);
      }
    }
    batch(root);root.scale.setScalar(17.3/14.97);return root;
  }
  function frameColor(){return 0x47505a;}
  function bigZam() {
    const root=group('MA-08 Big Zam'),hip=group('Hip',root,[0,8.15,0]),chest=group('Chest',hip,[0,1.25,0]);
    const jade=0x3d7760,deep=0x285748,edge=0x6c9477, violet=0x635670;
    const dome=[[.36,3.62,2.50],[.57,4.62,3.03],[1.02,5.32,3.47],[1.48,5.54,3.65],[2.24,5.61,3.70],[3.0,4.96,3.50],[3.69,4.05,3.05],[4.21,2.65,2.29],[4.40,1.45,1.34]];
    add(chest,shell(dome),deep);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      add(chest,shell(dome.map(([y,x,z])=>[y+.025,x+.04,z+.04]),2,a+.009,a+tau/8-.009,12),i%3===0?0x4a8165:jade);
    }
    // Broadside galleries are exposed between the lifted armored lips.
    for(const s of [-1,1]){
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
      stick(chest,jade,[s*1.36,4.15,-1.38],[s*2.52,7.12,-2.60],.34,.028);
      exhaust(chest,[s*2.85,.93,-2.57],[s*.15,-.55,-.84],1.01,1.51);
    }
    const head=group('Head',chest,[0,4.04,0]);
    add(head,shell([[-.21,2.37,2.37],[-.09,2.53,2.48],[.40,2.39,2.31],[.89,2.04,2.00],[1.32,1.38,1.28],[1.49,.67,.67],[1.51,.16,.16]]),jade);
    add(head,shell([[.41,2.43,2.36],[.72,2.23,2.19]],2,-.62,.62,30),rubber);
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
    group('Muzzle',chest,[0,1.83,4.24]);
    for(const [side,s] of [['R',-1],['L',1]]){
      const thigh=group('Thigh'+side,hip,[s*2.81,-.12,-.09]);
      orb(thigh,deep,[0,0,0],[1.78,1.40,1.71]);
      add(thigh,shell([[-1.06,.94,.91],[-.87,1.27,1.19],[-.29,1.70,1.51],[.34,1.54,1.53],[.51,1.22,1.21]],2.35),jade,[0,.22,-.04]);
      plate(thigh,0x426851,[[s*1.11,-.73,1.04],[s*.84,.23,1.30],[s*-.09,.41,1.30],[s*-.25,-.65,1.16]],.11,[0,0,1]);
      stick(thigh,graphite,[s*.04,-.34,.02],[s*.39,-3.05,1.13],.84,.73);
      orb(thigh,violet,[s*.31,-1.71,.79],[1.09,1.65,1.12],[.24,0,s*.03]);
      plate(thigh,0x776e84,[[s*.05,-.53,1.37],[s*.84,-1.35,1.75],[s*.63,-2.80,1.57],[s*.03,-3.03,1.32],[s*-.35,-1.72,1.69]],.18,[0,0,1]);
      const shin=group('Shin'+side,thigh,[s*.41,-3.06,.97]);
      tube(shin,graphite,[s*-.88,0,0],[s*.88,0,0],.78);
      tube(shin,metal,[s*.82,0,0],[s*.97,0,0],.46,1);
      skinLeg(shin,jade,s);
      const foot=group('Foot'+side,shin,[s*.50,-3.50,-.66]);
      orb(foot,deep,[0,-.32,-.16],[1.18,.85,1.09]);
      for(const a of [-.92,0,.92,Math.PI]){
        const d=[Math.sin(a),0,Math.cos(a)],start=[d[0]*.55,-.45,d[2]*.66],joint=[d[0]*1.27,-.76,d[2]*1.65],tip=[d[0]*2.0,-1.44,d[2]*2.66];
        stick(foot,jade,start,joint,.48,.37);orb(foot,graphite,joint,[.4,.36,.39]);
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
    batch(root);root.scale.setScalar(59.6/16.52);return root;
  }
  function stick(g,c,a,b,r,rEnd){return tube(g,c,a,b,r,0,rEnd);}
  function brauBro(){
    const root=group('MAN-03 Braw Bro'),hip=group('Hip',root,[0,9.30,0]),chest=group('Chest',hip),head=group('Head',chest);
    const violet=0x705f92, purple=0x52466f, lavender=0xa7abc5, cool=0x8d94af,orange=0xb86445;
    // Two separable shells flank a narrow purple command section; the fiery sides are louvered recesses.
    for(const s of [-1,1]){
      const lobe=group('Separation hull '+s,chest,[s*2.33,0,0]);
      orb(lobe,purple,[0,.08,-1.86],[2.49,1.74,5.10]);
      orb(lobe,orange,[s*.25,-.11,.35],[2.52,1.47,4.45]);
      add(lobe,shell([[.08,2.68,4.60],[.26,2.72,4.72],[.81,2.52,4.62],[1.47,2.12,4.14],[1.97,1.59,3.1],[2.28,.88,2.06],[2.37,.18,.69]],2.03),lavender,[s*.08,0,.31]);
      add(lobe,shell([[-1.94,.29,.69],[-1.86,1.09,2.01],[-1.53,1.83,3.17],[-.74,2.35,4.09],[-.55,2.45,4.25]],2.06),cool,[s*.07,0,.29]);
      for(let k=0;k<11;k++){
        const a=.04+k*.145,x=s*2.66*Math.sin(a),z=4.67*Math.cos(a)+.32;
        const tip=[x+s*.02,.45,z], base=[x-s*.10*Math.sin(a),.45,z-.11*Math.cos(a)];
        tube(lobe,rubber,base,tip,.132);
      }
      for(let k=0;k<8;k++){
        const z=-2.8+k*.72,fac=Math.sqrt(Math.max(.1,1-(z/4.35)**2));
        block(lobe,0x914e43,[s*(2.6*fac+.19),-.15,z+.38],[.10,1.45*fac,.09],[.32,0,0]);
      }
      for(let k=0;k<3;k++)block(lobe,0xf1c275,[s*(.42+k*.37),1.55,3.27-k*.13],[.22,.04,.48],[-.43,0,0]);
      exhaust(lobe,[0,-.43,-6.42],[0,0,-1],1.25,1.70);
    }
    orb(chest,purple,[0,.04,-.70],[1.18,1.72,5.52]);
    plate(chest,violet,[[0,1.23,3.53],[.67,.56,4.36],[.12,.0,7.01],[-.67,.56,4.36]],.15);
    orb(head,0xd9aa51,[0,.76,4.76],[.23,.14,.60],undefined,2);
    const aims=[[-.12,1,0],[.05,-1,.02],[-.79,-.53,.38],[.79,-.53,.38]];
    for(let i=0;i<aims.length;i++){
      const [ax,ay,az]=aims[i], vStart=i<2?[0,ay*1.10,-.53]:[Math.sign(ax)*2.5,-.45,2.19];
      const arm=group('Pylon'+i,chest,vStart),len=i<2?6.06:6.18,th=i<2?.81:.70;
      const dir=vec([ax,ay,az]).normalize(),tip=dir.clone().multiplyScalar(len).toArray();
      stick(arm,i<2?violet:cool,[0,0,0],tip,th,th*.37);
      for (const f of [.34,.74]){const a=dir.clone().multiplyScalar(len*f).toArray(),b=dir.clone().multiplyScalar(len*f+.13).toArray();tube(arm,purple,a,b,th*(1-.58*f));}
      const tipHead=group('GunPod'+i,arm,tip);
      add(tipHead,shell([[-.50,.58,.72],[-.38,.82,1.02],[.37,.83,1.11],[.53,.67,.85]],3.6),i<2?violet:cool);
      for(const q of (i<2?[-.36,.36]:[0])){
        tube(tipHead,graphite,[q,0,.78],[q,0,1.12],.30);
        tube(tipHead,lavender,[q,0,1.10],[q,0,1.95],.28,0,.048);
        if((i===0&&q<0)||(i===3&&q===0))group(i===0?'Muzzle':'MeleeSocket',tipHead,[q,0,1.98]);
      }
    }
    batch(root);repivot(head,[0,.76,4.76]);root.scale.setScalar(40.2/15.42);
    // Place the lowest remote gun at y=0 without changing the limb's authored pivot.
    hip.position.y=7.70;return root;
  }
  function adzam(){
    const root=group('MAX-03 Adzam'),hip=group('Hip',root,[0,5.45,0]),chest=group('Chest',hip,[0,2.91,0]);
    const plum=0x685577,orchid=0x9983a4,deep=0x43394f,rose=0xb06f84;
    add(chest,shell([[-3.2,.90,.90],[-2.92,3.63,3.63],[-2.46,5.05,5.05],[-1.27,6.42,6.42],[-.53,6.93,6.93],[.10,7.21,7.21],[.47,7.02,7.02],[.80,6.24,6.24]],2),plum);
    add(chest,shell([[-.18,7.13,7.13],[-.03,7.28,7.28],[.13,7.25,7.25],[.28,7.13,7.13]],2),deep);
    add(chest,shell([[.41,6.78,6.78],[.78,6.51,6.51],[1.04,5.95,5.95],[1.54,5.42,5.42],[1.82,4.83,4.83]],2),orchid);
    const head=group('Head',chest,[0,1.38,0]);
    orb(head,rose,[0,.63,0],[4.47,1.92,4.47]);
    add(head,shell([[.58,4.39,4.39],[.86,4.50,4.50],[1.05,4.38,4.38]],2),deep);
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
    tube(head,deep,[0,2.64,0],[0,2.70,0],.55);
    add(head,shell([[2.04,2.26,2.26],[2.31,2.03,2.03],[2.59,1.42,1.42],[2.68,.53,.53]]),plum);
    exhaust(hip,[0,-1.13,0],[0,-1,0],1.82,1.53);
    for(let i=0;i<4;i++){
      const yaw=tau*(i+.5)/4,leg=group('LandingStrut'+i,hip);leg.rotation.y=yaw;
      orb(leg,plum,[0,2.86,5.27],[.67,.67,1.07]);
      stick(leg,orchid,[0,2.85,5.33],[0,1.02,7.66],.37,.29);
      tube(leg,graphite,[-.59,1.01,7.72],[.59,1.01,7.72],.41);
      stick(leg,plum,[0,1.0,7.72],[0,-4.67,8.99],.27,.18);
      stick(leg,metal,[.11,-.10,7.83],[.12,-4.42,8.75],.088,.09);
      orb(leg,deep,[0,-4.93,9.13],[.70,.49,.95]);
      add(leg,shell([[-.25,.72,.90],[-.18,.84,1.01],[.09,.73,.82]],2.5),plum,[0,-5.17,9.23]);
    }
    group('MeleeSocket',chest,[0,0,6.94]);batch(root);root.scale.setScalar(25/12.42);return root;
  }
  // The aquatic machine carries broad crushing pincers; the space machine carries narrow hooked fighting claws.
  function clawCraft(aquatic){
    const root=group(aquatic?'MAM-07 Grabro':'MA-05 Bigro'),hip=group('Hip',root,[0,4.0,0]),chest=group('Chest',hip);
    const hull=aquatic?0x913e33:0x607d57,shade=aquatic?0x713735:0x3a5547,hi=aquatic?0xb85943:0x869b72;
    const tool=aquatic?0xd09b69:0x8e9a83;
    const zshell=(g,rows,c,loc=[0,0,0],round=2)=>add(g,shell(rows,round),c,loc,[1,1,1],[Math.PI*.5,0,0]);
    if(aquatic){
      zshell(chest,[[-7.7,.21,.17],[-6.6,2.55,1.32],[-4.44,4.16,1.93],[-2.05,4.61,2.31],[.53,3.84,2.29],[3.19,2.53,1.50],[5.03,1.10,.63],[5.9,.12,.095]],hull,[0,.72,0],2.4);
      for(const s of [-1,1]){
        plate(chest,hull,[[s*.60,1.86,3.19],[s*3.87,.43,3.21],[s*6.85,.72,-4.36],[s*6.38,1.11,-6.71],[s*2.44,1.95,-4.86]],.60);
        plate(chest,hi,[[s*3.08,1.31,.44],[s*4.54,1.23,-1.42],[s*6.30,1.28,-5.63],[s*4.04,1.96,-4.33]],.13);
        zshell(chest,[[-4.55,.80,.66],[-3.93,1.04,.93],[.36,.96,.81],[1.23,.58,.48]],shade,[s*2.39,-.93,-1.23]);
        exhaust(chest,[s*2.41,-.86,-5.89],[0,0,-1],.83,1.31);
        for(let k=0;k<5;k++)block(chest,shade,[s*(3.8+.14*k),1.72,-1.69-k*.40],[.77,.035,.12],[0,s*.27,0]);
      }
    }else{
      zshell(chest,[[-6.21,2.97,1.51],[-5.82,4.0,2.02],[-3.40,4.81,2.17],[-.81,4.55,2.02],[1.56,3.62,1.93],[4.10,1.84,1.51],[5.56,.53,.63],[5.93,.13,.16]],hull,[0,1.0,0],2.9);
      for(const s of [-1,1]){
        zshell(chest,[[-3.39,1.51,1.44],[-3.13,1.68,1.55],[-.12,1.49,1.56],[1.85,.93,1.13],[2.65,.28,.59]],shade,[s*2.45,.68,-3.45]);
        exhaust(chest,[s*2.44,.65,-6.79],[0,0,-1],1.51,1.98);
        plate(chest,hull,[[s*2.12,2.36,-.48],[s*4.11,2.32,-.83],[s*5.43,4.05,-5.92],[s*5.07,1.31,-7.18],[s*3.26,1.29,-6.60]],.28,[s*.78,.30,0]);
        for(let k=0;k<4;k++)stick(chest,hi,[s*(4.06+.29*k),2.48+.38*k,-1.96-k*1.01],[s*(4.15+.29*k),3.13+.38*k,-2.48-k*1.01],.09,.025);
        plate(chest,hi,[[s*.17,.39,5.49],[s*2.50,.82,3.02],[s*3.34,-.26,1.60],[s*1.35,-.43,4.77]],.22,[0,.65,.40]);
        for(let k=0;k<3;k++)stick(chest,graphite,[s*(2.23+k*.32),.71,2.79-k*.30],[s*(2.32+k*.32),.72,3.04-k*.29],.12,.12);
      }
    }
    const head=group('Head',chest,[0,aquatic?2.14:2.75,aquatic?3.17:2.98]);
    const domeRows=aquatic?[[-.34,2.12,1.4],[.03,2.04,1.47],[.61,1.65,1.27],[1.12,1.01,.90],[1.41,.19,.30]]:[[-.39,1.92,1.48],[.13,1.75,1.40],[.70,1.34,1.25],[1.18,.85,.88],[1.51,.14,.27]];
    add(head,shell(domeRows,2.8),hull);
    const crown=domeRows.at(-1);orb(head,hull,[0,crown[0],0],[crown[1],.063,crown[2]]);
    for(const s of [-1,1]){
      plate(head,hi,[[s*.21,1.31,.41],[s*1.28,.74,.94],[s*1.46,.62,1.11],[s*.45,1.28,.67]],.045,[0,.67,.45]);
      plate(chest,shade,[[s*1.01,2.65,-4.85],[s*1.43,2.55,-4.39],[s*2.31,2.54,-1.89],[s*2.15,2.67,-1.58]],.12);
    }
    add(head,shell([[-.26,2.12,1.50],[.06,2.05,1.54],[.22,1.98,1.48]],2.8,-1.1,1.1,30),rubber);
    const eye=group('Eye',head,[0,-.04,0]);orb(eye,aquatic?0xffcb5a:0xfa5286,[0,0,1.53],[.27,.14,.085],undefined,2);
    for(const [side,s] of [['R',-1],['L',1]]){
      const arm=group('ClawArm'+side,chest,[s*(aquatic?2.48:2.86),-.70,aquatic?2.02:.30]);
      orb(arm,shade,[0,0,0],[.86,.80,.94]);
      const elbow=[s*(aquatic?.99:2.00),aquatic?-.53:-1.13,aquatic?3.15:2.30];
      stick(arm,hull,[0,0,0],elbow,aquatic?.68:.59,aquatic?.82:.45);
      const fore=group('ClawFore'+side,arm,elbow);
      orb(fore,graphite,[0,0,0],[.73,.72,.65]);
      const wrist=[s*(aquatic?.36:.99),aquatic?-.62:-.72,aquatic?3.82:3.04];
      stick(fore,hull,[0,0,.08],wrist,aquatic?1.00:.64,aquatic?.68:.50);
      for(let k=0;k<3;k++)tube(fore,shade,[wrist[0]*(k*.16+.16),wrist[1]*(k*.16+.16),wrist[2]*(k*.16+.16)],[wrist[0]*(k*.16+.18),wrist[1]*(k*.16+.18),wrist[2]*(k*.16+.18)],aquatic?.94-k*.05:.65-k*.025);
      const hand=group('ClawHand'+side,fore,wrist);
      orb(hand,shade,[0,0,.24],[.70,.66,.73]);
      for(const sign of [-1,1]){
        const axis=aquatic?[0,sign,0]:[sign,0,0];
        const jaw=group('Pincer'+side+(sign>0?'A':'B'),hand,[axis[0]*.27,axis[1]*.27,.35]);
        const a=[0,0,0],b=[axis[0]*.76,axis[1]*.76,.95],c=[axis[0]*.90,axis[1]*.90,1.85],d=[axis[0]*.47,axis[1]*.47,2.55];
        stick(jaw,tool,a,b,.37,.30);stick(jaw,tool,b,c,.30,.21);stick(jaw,tool,c,d,.21,.022);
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
  const factories={elmeth,zeong,'big-zam':bigZam,'brau-bro':brauBro,adzam,grabro:()=>clawCraft(true),bigro:()=>clawCraft(false)};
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
    const forearms=kind==='zeong'?['L','R'].map(s=>named('Forearm'+s)):null;
    const resting=forearms?.map(s=>s.position.clone());
    const wires=forearms?.map((lower,i)=>deployWire(model,lower.parent,lower,resting[i].toArray()));
    const legs=kind==='big-zam'?['L','R'].map(s=>[named('Thigh'+s),named('Shin'+s),named('Foot'+s)]):null;
    const claws=(kind==='grabro'||kind==='bigro')?['L','R'].map(s=>[named('ClawArm'+s),named('ClawFore'+s),named('Pincer'+s+'A'),named('Pincer'+s+'B')]):null;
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
          if(kind==='grabro'){upper.rotation.x=closing*.34;lower.rotation.x=-closing*.34;}
          else{upper.rotation.y=-closing*.38;lower.rotation.y=closing*.38;}
        });
      } else if(kind==='adzam') {
        chest.rotation.y=yaw*.24+.055*Math.sin(elapsed*.62);head.rotation.y=yaw*.34;
      } else {
        head.rotation.y=yaw*.15;
        pods.forEach((p,i)=>{p.rotation.y=yaw*.64+aim*Math.sin(elapsed*.65+i)*.08;
          p.rotation.x=-pitch*.76;});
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
