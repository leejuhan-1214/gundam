// Locally sculpted UC aircraft, in metres with their noses along local +Z.
// FF-X7 color blocking follows Bandai's RX-78 assembly guide (1066, p.4).
// The TV Medea has six forward jets, five vertical fans, and a detachable belly pallet.
export function createAirframes(T){
  const red=0xb83939, redLight=0xcd4a46, blue=0x2d6195, lightBlue=0x3f79ab, white=0xe1e4dd;
  const dark=0x29333a, alloy=0x778387, black=0x171e22, cyan=0x497c8a;
  const yellow=0xe4b652, sun=0xf0ca69, ochre=0xb68c42, olive=0x718d72;
  const bodyMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.56,side:T.DoubleSide});
  const metalMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.59,roughness:.43,side:T.DoubleSide});
  const glassMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.54,roughness:.18,emissive:0x0d202a,emissiveIntensity:.42,side:T.DoubleSide});
  const hotMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
  const materials=[bodyMat,metalMat,glassMat,hotMat];
  const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,22,12),ring=new T.TorusGeometry(1,.08,6,32);
  const square=[[-.70,-1],[.70,-1],[1,-.70],[1,.58],[.69,1],[-.69,1],[-1,.58],[-1,-.70]];
  const octagon=[[-.66,-1],[.66,-1],[1,-.62],[1,.64],[.66,1],[-.66,1],[-1,.64],[-1,-.62]];
  const airfoil=[[-.70,-1],[.70,-1],[1,-.24],[.89,.47],[.53,1],[-.53,1],[-.89,.47],[-1,-.24]];
  const cylinder=new T.CylinderGeometry(1,1,1,24),rodGeo=new T.CylinderGeometry(1,1,1,8);
  const vec=(...a)=>new T.Vector3(...a),up=vec(0,1,0),quat=new T.Quaternion(),matrix=new T.Matrix4();
  const cp=new T.Color(),p=vec(),n=vec(),normalMatrix=new T.Matrix3();
  let bins,labels;
  function begin(){bins=materials.map(()=>({p:[],n:[],c:[]}));labels=[];}
  function part(g,color,at=[0,0,0],scale=[1,1,1],rotation=[0,0,0],mat=0){
    const out=bins[mat],a=g.attributes.position,b=g.attributes.normal,id=g.index;
    const q=rotation.isQuaternion?rotation:quat.setFromEuler(new T.Euler(...rotation));
    matrix.compose(vec(...at),q,vec(...scale));normalMatrix.getNormalMatrix(matrix);cp.setHex(color);
    for(let i=0;i<(id?id.count:a.count);i++){
      const j=id?id.getX(i):i;p.fromBufferAttribute(a,j).applyMatrix4(matrix);n.fromBufferAttribute(b,j).applyMatrix3(normalMatrix).normalize();
      out.p.push(p.x,p.y,p.z);out.n.push(n.x,n.y,n.z);out.c.push(cp.r,cp.g,cp.b);
    }
  }
  function box(at,scale,c,rotation=[0,0,0],mat=0){part(cube,c,at,scale,rotation,mat);}
  function ell(at,scale,c,mat=0){part(ball,c,at,scale,[0,0,0],mat);}
  function rod(a,b,r,c,mat=1){const start=vec(...a),end=vec(...b),d=end.clone().sub(start);const q=new T.Quaternion().setFromUnitVectors(up,d.clone().normalize());part(rodGeo,c,start.lerp(end,.5).toArray(),[r,d.length(),r],q,mat);}
  function surface(pts,c,mat=0){const v=[];for(let j=1;j<pts.length-1;j++)v.push(...pts[0],...pts[j],...pts[j+1]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();part(g,c,undefined,undefined,undefined,mat);}
  // A sequence of fuselage stations [z, y, x-radius, y-radius] gives the actual
  // plan and side profile. Facets are split at the chines to retain their edges.
  function hull(x,stations,profile,c,bottom=c,mat=0){
    const rows=stations.map(([z,y,rx,ry])=>profile.map(([px,py])=>[x+px*rx,y+py*ry,z]));
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<profile.length;i++){
      const k=(i+1)%profile.length;
      surface([rows[j][i],rows[j][k],rows[j+1][k],rows[j+1][i]],(profile[i][1]+profile[k][1])<-.76?bottom:c,mat);
    }
    surface([...rows[0]].reverse(),c,mat);surface(rows[rows.length-1],c,mat);
  }
  function plate(points,y,h,c,edge){
    const a=points.map(([x,z])=>[x,y,z]),b=points.map(([x,z])=>[x,y+h,z]);
    surface(b,c);surface([...a].reverse(),edge);for(let i=0;i<a.length;i++){const j=(i+1)%a.length;surface([a[i],a[j],b[j],b[i]],edge);}
  }
  function transportWing(side){
    const stations=[[1.05,11.4,-7.64,1.17],[7.55,9.22,-6.43,1.13],[16.42,4.70,-5.38,.90],[27.75,-.76,-5.87,.60],[33.85,-4.30,-5.63,.22]];
    const shape=[[0,.48],[.035,.20],[.13,0],[.64,0],[.86,.08],[1,.48],[.77,.90],[.20,1],[.04,.75]];
    const rows=stations.map(([x,f,r,t])=>shape.map(([u,h])=>[x*side,9.45-t*h,f+(r-f)*u]));
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<shape.length;j++){
      const k=(j+1)%shape.length;surface([rows[i][j],rows[i+1][j],rows[i+1][k],rows[i][k]],j>=5?ochre:yellow);
    }
    surface(rows.at(-1),ochre);
  }
  function fin(x,points,h,c,edge){const a=points.map(([y,z])=>[x-h/2,y,z]),b=points.map(([y,z])=>[x+h/2,y,z]);surface(a,c);surface([...b].reverse(),c);
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;surface([a[i],a[j],b[j],b[i]],edge);}}
  function turbine(x,y,z,r,forward=1,glow=false){
    const depth=.17*r,s=forward;
    part(cylinder,alloy,[x,y,z-s*depth/2],[r,depth,r],[Math.PI/2,0,0],1);
    part(ring,0x637276,[x,y,z+s*.017*r],[r,r,r],undefined,1);
    part(cylinder,black,[x,y,z+s*.05*r],[r*.86,.075*r,r*.86],[Math.PI/2,0,0],1);
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10,b=a+.095,pt=(v,t,k)=>[x+r*v*Math.cos(t),y+r*v*Math.sin(t),z+s*r*k];
      surface([pt(.27,a+.31,.18),pt(.78,a,.10),pt(.78,b,.11),pt(.31,a+.44,.18)],glow?0x776758:i%2?0x617174:0x7b8986,1);
    }
    ell([x,y,z+s*.13*r],[r*.25,r*.25,r*.19],glow?0x6186a0:0x9ea7a1,glow?3:1);
  }
  // A small shared stencil atlas keeps trim and markings readable in the hangar.
  const words=['FF-X7','WB 102','C-88','E.F.F.','RESCUE','07'];let stencil;
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=512;c.height=384;const ct=c.getContext('2d');
    if(ct){ct.textAlign='center';ct.textBaseline='middle';ct.font='bold 51px monospace';words.forEach((w,i)=>{ct.fillStyle=i===0||i===1||i===5?'#ecede7':'#36453e';ct.fillText(w,256,i*64+32);});
      const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;stencil=new T.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:.7,metalness:.12,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});}
  }
  function decal(word,at,width,height,right,top){if(!stencil)return;const center=vec(...at),rx=vec(...right).multiplyScalar(width/2),ty=vec(...top).multiplyScalar(height/2),pts=[];
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])pts.push(center.clone().addScaledVector(rx,a).addScaledVector(ty,b).toArray());labels.push([pts,words.indexOf(word)]);}
  function finish(name){const g=new T.Group();g.name=name;
    bins.forEach((b,i)=>{if(!b.p.length)return;const geo=new T.BufferGeometry();for(const [key,val] of [['position',b.p],['normal',b.n],['color',b.c]])geo.setAttribute(key,new T.Float32BufferAttribute(val,3));geo.computeBoundingSphere();const m=new T.Mesh(geo,materials[i]);m.castShadow=i!==3;m.receiveShadow=i!==3;m.name=['Airframe and fairings','Mechanical fittings','Glazing','Lit optics'][i];g.add(m);});
    if(labels.length){const pos=[],uv=[];for(const [pts,id] of labels)for(const j of [0,1,2,0,2,3]){pos.push(...pts[j]);uv.push(j===0||j===3?0:1,1-(id+(j<2?1:0))/words.length);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();const m=new T.Mesh(geo,stencil);m.name='Painted stencils';g.add(m);}
    return g;
  }
  function fighter(){
    begin();
    hull(0,[[-3.94,-.05,.69,.56],[-2.3,.03,.84,.64],[-.45,.09,.83,.62],[1.05,.04,.79,.54],[2.6,-.15,.59,.33],[4.06,-.37,.27,.13],[4.3,-.38,.045,.045]],airfoil,lightBlue,white);
    hull(0,[[-1.23,.43,.63,.47],[-.2,.54,.65,.48],[.52,.54,.54,.41],[1.0,.43,.49,.32],[1.81,.16,.44,.25]],square,blue,blue);
    // The glazed single-seat cell nests between the blue spine and a white sill.
    hull(0,[[.43,.60,.50,.28],[.85,.72,.49,.31],[1.38,.61,.45,.31],[2.12,.36,.38,.19],[2.37,.26,.29,.09]],airfoil,0x528398,white,2);
    for(const s of [-1,1]){
      surface([[s*.48,.73,.68],[s*.43,.79,1.25],[s*.32,.47,2.12],[s*.36,.39,2.03],[s*.49,.55,.89]],0x78aab3,2);
      surface([[s*.77,.04,1.03],[s*.58,.0,2.51],[s*.32,-.23,3.72],[s*.31,-.36,3.73],[s*.55,-.30,2.47],[s*.76,-.26,1.05]],white);
      // Two paired gun apertures sit in each cheek of the folding nose section.
      for(const x of [.431,.506]){
        part(cylinder,blue,[s*x,-.14,3.07],[.069,.68,.069],[Math.PI/2,0,0]);
        part(cylinder,dark,[s*x,-.14,3.40],[.054,.06,.054],[Math.PI/2,0,0],1);
        part(cylinder,black,[s*x,-.14,3.434],[.036,.008,.036],[Math.PI/2,0,0],1);
      }
      rod([s*.51,.52,.44],[s*.43,.41,1.51],.045,white);rod([s*.43,.41,1.51],[s*.32,.32,2.28],.041,white);
      rod([s*.48,.76,.72],[s*.43,.84,1.19],.030,white);rod([s*.43,.84,1.19],[s*.32,.47,2.1],.027,white);
      rod([s*.48,.62,1.43],[s*.40,.82,1.35],.026,alloy);
      hull(s*1.18,[[-4.07,-.04,.70,.67],[-3.76,-.03,.76,.74],[-1.65,-.04,.78,.73],[-.91,-.03,.68,.72],[-.55,-.12,.52,.52]],square,red,red);
      // Individual white folding covers sit over each engine block; their cutbacks
      // expose narrow recesses in the dark carrier instead of lines painted on a box.
      hull(s*1.2,[[-3.56,.04,.70,.67],[-1.28,.04,.75,.70]],square,dark,alloy,1);
      for(let panel=0;panel<3;panel++){
        const z=-3.56+panel*.735;
        hull(s*1.2,[[z,.045,.75,.72],[z+.10,.07,.79,.77],[z+.57,.07,.79,.77],[z+.686,.045,.76,.72]],square,white,0xb3c4c5);
        box([s*1.989,.21,z+.34],[.018,.16,.36],0xc8d2cf);
      }
      hull(s*1.2,[[-1.36,.03,.78,.71],[-1.14,.11,.81,.79],[-.86,.19,.75,.72],[-.54,.10,.55,.56]],square,redLight,red);
      const X=s*1.18;box([X,-.05,-.53],[.89,.73,.065],black,[-.20,0,0]);
      for(let i=-2;i<=2;i++)box([X+i*.145,-.05,-.47],[.035,.61,.039],alloy,[-.20,0,-s*.10],1);
      turbine(X,-.04,-4.135,.49,-1,true);
      plate([[s*1.65,-1.35],[s*3.42,-2.58],[s*3.53,-3.59],[s*2.99,-3.78],[s*1.61,-3.20]],-.39,.19,redLight,red);
      plate([[s*1.9,-2.95],[s*3.37,-3.45],[s*3.31,-3.60],[s*1.91,-3.14]],-.182,.009,0x93353a,red);
      fin(s*3.41,[[-.32,-3.59],[-.27,-2.72],[.43,-2.95],[.54,-3.48]],.12,red,redLight);
      ell([s*3.47,-.13,-2.92],[.052,.044,.11],s<0?0xff6561:0x8bcfaf,3);
      decal('FF-X7',[s*1.936,.28,-1.11],.88,.24,[0,0,-s],[0,1,0]);
    }
    fin(0,[[.53,-3.91],[.59,-2.16],[2.03,-3.31],[2.22,-4.1],[1.92,-4.14]],.17,redLight,red);
    fin(0,[[.72,-4.01],[.72,-3.51],[1.91,-3.94],[1.99,-4.08]],.185,0xb34043,red);
    decal('WB 102',[0,.845,-1.70],1.12,.3,[1,0,0],[0,0,1]);
    const craft=finish('FF-X7 Core Fighter');
    craft.userData.vulcanSocket=[.4685,-.14,3.44];
    return craft;
  }
  function liftFan(x,z,y,r){
    part(cylinder,black,[x,y,z],[r,.13,r],undefined,1);
    part(ring,ochre,[x,y+.08,z],[r,r,r],[Math.PI/2,0,0]);
    const pt=(k,a,h)=>[x+r*k*Math.cos(a),y+h,z+r*k*Math.sin(a)];
    for(let i=0;i<28;i++){
      const a=i*Math.PI/14;
      surface([pt(.19,a+.35,.15),pt(.91,a,.13),pt(.92,a+.10,.15),pt(.22,a+.57,.17)],i%2?0x6e7971:0x889086,1);
    }
    ell([x,y+.18,z],[r*.22,.14,r*.22],0x737b73,1);
  }
  function medea(){
    begin();
    // Broad, thin high wing and twin tailbooms enclose the space above the separate pallet.
    hull(0,[[-9.0,8.5,3,.77],[-6.9,8.9,8.15,1.0],[1.5,9.2,10.2,1.05],[6.2,9.0,6.5,1.03],[12.8,8.6,2.75,1.43],[16.0,8.65,2.67,1.75],[20.9,8.26,1.47,1.18],[22.50,8.22,.18,.17]],airfoil,yellow,ochre);
    // Bulbous tandem flight deck. Each pane sits on an explicit curved shell.
    ell([0,9.04,17.35],[2.31,1.67,4.58],yellow);
    const glassPoint=(az,lat)=>[2.43*Math.sin(az)*Math.cos(lat),9.10+1.80*Math.sin(lat),17.47+4.67*Math.cos(az)*Math.cos(lat)];
    for(let i=0;i<8;i++){
      const a=-1.22+i*.305+.025,b=a+.258;
      for(let j=0;j<4;j++){const lo=.03+.72*j/4,hi=.03+.72*(j+1)/4;
        surface([glassPoint(a,lo),glassPoint(b,lo),glassPoint(b,hi),glassPoint(a,hi)],i%2?0x558b97:0x71a8b1,2);
      }
      rod(glassPoint(a,.025),glassPoint(a,.725),.042,ochre);rod(glassPoint(a,.715),glassPoint(b,.715),.050,sun);
    }
    for(const s of [-1,1]){
      transportWing(s);
      plate([[s*11.7,-2.66],[s*26.3,-3.82],[s*28.35,-4.86],[s*11.1,-5.02]],9.438,.028,sun,yellow);
      // The trailing flaps hang below the convex lifting surface. Their separate
      // faces and pivot fairings read at distance, particularly from below.
      for(const [inner,outer,edge] of [[12.2,18.6,-5.34],[19.0,25.6,-5.65]]){
        const flap=[[s*inner,9.14,edge+.38],[s*outer,9.12,edge+.34],
          [s*(outer-.44),8.66,edge-1.54],[s*(inner+.10),8.62,edge-1.70]];
        surface(flap,yellow);
        surface([flap[3],flap[2],[flap[2][0],8.43,flap[2][2]],[flap[3][0],8.41,flap[3][2]]],ochre);
        hull(s*(inner+.81),[[edge-1.69,8.52,.10,.08],[edge-.36,8.67,.22,.22],[edge+.95,8.78,.11,.10]],octagon,ochre);
      }
      for(const xp of [12.5,17.5,22.6,27.3])rod([s*xp,9.46,-4.8],[s*(xp+.64),9.46,-3.42],.034,ochre);
      rod([s*10.9,9.455,-2.65],[s*25.7,9.455,-3.79],.042,ochre);
      // Twin tail and the large ventral endplates are an identifying feature of the TV transport.
      hull(s*8.4,[[-21.85,9.04,.62,.54],[-17.5,9.16,.77,.75],[-6.3,8.99,1.01,.84],[3.7,8.87,1.16,.85]],octagon,yellow,ochre);
      fin(s*8.43,[[8.95,-21.98],[3.68,-22.50],[3.45,-21.13],[8.62,-15.1],[10.1,-15.1],[15.16,-20.86],[15.90,-21.81],[15.53,-22.28]],.47,yellow,ochre);
      fin(s*8.43,[[9.30,-21.83],[9.30,-20.98],[14.85,-21.05],[15.40,-21.70]],.50,sun,ochre);
      for(let j=0;j<3;j++)box([s*8.69,5.05+j*1.14,-21.68],[.04,.065,1.02],ochre);
      ell([s*29.4,8.04,-3.1],[1.49,1.43,3.95],yellow);turbine(s*29.4,8.03,-.24,1.15,1);turbine(s*29.4,8.01,-6.55,.83,-1);
      ell([s*33.67,9.07,-4.97],[.18,.20,.57],s<0?0xfc7568:0x8bdfaa,3);
      decal('E.F.F.',[s*19,9.49,-1.93],9.4,1.65,[s,0,0],[0,0,s]);
      // Wing root braces, rising from the two long ground-effect tandem-fan pods.
      rod([s*10.35,2.35,2.7],[s*8.65,8.49,2.10],.53,ochre,0);
      rod([s*10.35,2.35,-7.4],[s*8.68,8.49,-5.30],.46,ochre,0);
      hull(s*10.36,[[-11.22,1.64,.30,.39],[-10.25,1.62,1.48,.77],[-8.6,1.60,1.97,.94],[2.66,1.60,1.99,.94],[4.93,1.62,1.61,.74],[6.12,1.62,.28,.34]],octagon,yellow,ochre);
      liftFan(s*10.36,2.94,2.59,1.42);liftFan(s*10.36,-8.14,2.59,1.42);
      for(const zz of [-5.0,-2.42,.16]){
        part(cylinder,black,[s*11.80,1.01,zz],[1.01,.67,1.01],[0,0,Math.PI/2],1);
        part(cylinder,alloy,[s*12.16,1.01,zz],[.44,.065,.44],[0,0,Math.PI/2],1);
      }
    }
    // Four dorsal turbojets and a fifth/sixth at the wingtips. The fan face is recessed from the lip.
    for(const x of [-7.50,-2.52,2.52,7.50]){
      hull(x,[[-8.42,11.30,1.26,1.27],[-7.68,11.44,1.65,1.62],[-5.62,11.66,1.99,1.87],[.54,11.77,2.16,2.07],[2.45,11.75,2.13,2.09]],Array.from({length:30},(_,i)=>[Math.cos(i*Math.PI/15),Math.sin(i*Math.PI/15)]),yellow,ochre);
      turbine(x,11.76,2.49,1.84,1);turbine(x,11.30,-8.48,1.10,-1);
      for(const z of [-5.77,-2.0])part(ring,ochre,[x,11.65,z],[2.0,1.91,.50],undefined,0);
    }
    // The cargo box hangs between the three landing pods, suspended by four short pylons.
    hull(0,[[-11.55,4.43,4.11,2.81],[-10.84,4.41,4.75,3.13],[6.75,4.41,4.75,3.13],[8.45,4.62,3.89,2.78]],square,olive,0x516b59);
    for(const z of [-10.1,-5.1,.65,6.30])for(const s of [-1,1]){
      box([s*4.75,4.43,z],[.19,4.90,.27],0x526c59);box([s*3.1,7.66,z],[.49,.54,.68],ochre);
    }
    for(const x of [-2.7,-1.38,0,1.38,2.7])box([x,4.42,-11.64],[.075,3.99,.06],0x526858);
    decal('C-88',[4.85,4.47,.56],6.65,1.2,[0,0,-1],[0,1,0]);
    hull(0,[[11.88,1.63,.81,.55],[13.2,1.62,1.89,.94],[17.65,1.62,2.0,.96],[20.02,1.63,.65,.59]],octagon,yellow,ochre);
    hull(0,[[12.9,6.1,.76,2.79],[14.7,5.94,.92,3.56],[15.9,6.17,.88,3.58]],square,yellow,ochre);
    liftFan(0,17.83,2.62,1.37);
    for(const s of [-1,1])for(const z of [13.28,15.31])part(cylinder,black,[s*1.55,.94,z],[.94,.5,.94],[0,0,Math.PI/2],1);
    return finish('C-88 Medea');
  }
  function shuttle(){
    begin();const chalk=0xd8dbcf,gray=0x677571,rescue=0xd16c35;
    hull(0,[[-7.25,2.46,1.84,1.35],[-6.25,2.57,2.24,1.58],[-2.8,2.73,2.33,1.77],[1.66,2.72,2.19,1.63],[4.34,2.51,1.68,1.19],[6.68,2.02,.87,.69],[7.52,1.79,.19,.19]],airfoil,chalk,0x4b575a);
    hull(0,[[2.0,3.76,1.60,.41],[3.02,3.69,1.47,.52],[4.06,3.28,1.27,.56],[5.43,2.63,.80,.28]],airfoil,0x527c88,gray,2);
    rod([0,3.97,4.0],[0,2.92,5.32],.062,chalk);
    for(const s of [-1,1]){
      rod([s*1.42,3.39,2.27],[s*1.31,3.19,3.76],.082,chalk);rod([s*1.31,3.19,3.76],[s*.74,2.55,5.32],.06,chalk);
      rod([s*.86,3.71,3.84],[s*.60,2.76,5.27],.047,gray);
      plate([[s*1.52,3.43],[s*2.62,1.80],[s*5.43,-3.00],[s*6.43,-4.75],[s*6.45,-6.50],[s*2.12,-6.36]],1.79,.38,chalk,gray);
      plate([[s*3.98,-1.24],[s*4.43,-1.89],[s*5.02,-6.40],[s*4.42,-6.4]],2.181,.018,rescue,rescue);
      plate([[s*5.13,-5.57],[s*6.10,-5.33],[s*6.13,-6.24],[s*5.27,-6.28]],2.184,.018,0x95a09c,gray);
      fin(s*1.46,[[3.4,-6.86],[3.64,-4.06],[5.64,-6.21],[5.8,-7.04],[4.02,-6.98]],.18,chalk,gray);
      fin(s*1.46,[[5.03,-6.76],[5.23,-6.29],[5.6,-6.47],[5.69,-6.93]],.193,rescue,rescue);
      turbine(s*1.07,2.40,-7.34,.79,-1,true);
      for(const z of [.64,-.62,-1.88,-3.14]){
        box([s*2.277,2.97,z],[.058,.59,.70],gray,[0,0,s*.047]);box([s*2.314,2.98,z],[.055,.42,.52],cyan,[0,0,s*.047],2);
      }
      // Service airlock on the widest section. The pressure collar, hatch and
      // four locking dogs remain visible in profile below the cabin windows.
      const hatch=[s*2.32,2.59,-2.53];
      part(cylinder,gray,hatch,[.63,.16,.63],[0,0,Math.PI/2],1);
      part(cylinder,chalk,[s*2.42,hatch[1],hatch[2]],[.52,.08,.52],[0,0,Math.PI/2]);
      part(ring,rescue,[s*2.465,hatch[1],hatch[2]],[.48,.48,.48],[0,Math.PI/2,0]);
      for(const a of [-.785,.785,2.356,3.927]){
        box([s*2.48,hatch[1]+.51*Math.cos(a),hatch[2]+.51*Math.sin(a)],[.10,.19,.10],alloy,[a,0,0],1);
      }
      box([s*2.15,2.43,.5],[.08,.13,6.16],rescue);
      for(const z of [-4.96,2.03]){
        rod([s*1.12,1.59,z],[s*1.66,.56,z+.20],.125,alloy);box([s*1.67,.15,z+.19],[.79,.30,1.24],gray);
      }
      decal('RESCUE',[s*3.35,2.215,-3.80],3.25,.63,[s,0,0],[0,0,s]);
    }
    part(cylinder,gray,[0,4.43,-1.25],[.93,.14,.93],undefined,1);part(ring,chalk,[0,4.55,-1.25],[.85,.85,.85],[Math.PI/2,0,0]);
    box([0,4.53,-1.25],[.77,.07,.15],alloy);rod([0,1.5,4.48],[0,.47,4.63],.125,alloy);box([0,.14,4.62],[.83,.28,1.00],gray);
    return finish('Federation rescue shuttle');
  }
  const planes={};
  return {get fighter(){return planes.fighter??=fighter();},get medea(){return planes.medea??=medea();},get shuttle(){return planes.shuttle??=shuttle();}};
}
