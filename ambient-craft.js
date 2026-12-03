function flightDeckTexture(T){
  const cv=document.createElement('canvas');cv.width=cv.height=512;
  const c=cv.getContext('2d');
  c.fillStyle='#f1f1ec';c.fillRect(0,0,512,512);
  let seed=1243;const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  for(let col=0;col<4;col++)for(let row=-1;row<4;row++){
    const x=col*128,y=row*146+((col%2)*62);
    const tint=232+Math.floor(random()*16);
    c.fillStyle='rgb('+tint+','+tint+','+(tint-3)+')';
    c.fillRect(x+1,y+1,127,145);
    c.strokeStyle='#b5b9b4';c.lineWidth=1;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+74,y);c.lineTo(x+83,y+6);c.lineTo(x+127,y+6);c.stroke();
    c.fillStyle='#acb3ad';for(let j=0;j<4;j++){c.fillRect(x+7+j*32,y+9,1.5,1.5);c.fillRect(x+7+j*32,y+140,1.5,1.5)}
  }
  for(let i=0;i<600;i++){c.fillStyle=i%2?'rgba(66,62,54,.038)':'rgba(255,255,241,.16)';c.fillRect(random()*512,random()*512,random()*1.6+.4,random()*4+.4)}
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2;return tex;
}
// TV series artwork shows a rounded lilac carrier with a glazed scarlet brow and four slotted nacelles.
// https://gundam-official.com/series/mobile-suit-gundam (ガウ攻撃空母)
function assaultCarrier(T){
  const root=new T.Group(),points=[],normals=[],tints=[],uv=[];
  const violet=0x8f70bd,light=0xa68acb,shadow=0x6a4d91,seam=0x584371,lining=0x2f293d;
  const red=0xa34948,redlight=0xd66b5a,glass=0x29444b,ochre=0xf6ba55;
  const c=new T.Color(),ab=new T.Vector3(),ac=new T.Vector3(),normal=new T.Vector3();
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  function face(a,b,d,color,na,nb,nd){
    normal.crossVectors(ab.subVectors(b,a),ac.subVectors(d,a)).normalize();c.setHex(color);
    for(const [p,n] of [[a,na],[b,nb],[d,nd]]){
      const v=n||normal;points.push(p.x,p.y,p.z);normals.push(v.x,v.y,v.z);tints.push(c.r,c.g,c.b);
      if(Math.abs(v.y)>=Math.abs(v.x)&&Math.abs(v.y)>=Math.abs(v.z))uv.push(p.x/45,p.z/45);
      else if(Math.abs(v.x)>Math.abs(v.z))uv.push(p.z/45,p.y/45);
      else uv.push(p.x/45,p.y/45);
    }
  }
  function quad(a,b,d,e,color){face(a,b,d,color);face(a,d,e,color)}
  // Elliptical loft stations [z, vertical centre, half beam, upper depth, lower depth].
  function pod(cx,rows,colors,count=40){
    const rings=rows.map(([z,y,rx,high,low],j)=>{
      const before=rows[Math.max(0,j-1)],after=rows[Math.min(j+1,rows.length-1)];
      return Array.from({length:count},(_,i)=>{
        const a=2*Math.PI*i/count,co=Math.cos(a),si=Math.sin(a),ry=si>0?high:low;
        const dx=(after[2]-before[2])*co,dy=after[1]-before[1]+(after[si>0?3:4]-before[si>0?3:4])*si;
        const tangent=vec(dx,dy,after[0]-before[0]),arc=vec(-rx*si,ry*co,0);
        return {p:vec(cx+rx*co,y+ry*si,z),n:new T.Vector3().crossVectors(arc,tangent).normalize()};
      });
    });
    for(let j=1;j<rings.length;j++)for(let i=0;i<count;i++){
      const k=(i+1)%count,a=rings[j-1][i],b=rings[j-1][k],d=rings[j][k],e=rings[j][i];
      const tone=colors(Math.sin(Math.PI*(2*i+1)/count),j);
      face(a.p,b.p,d.p,tone,a.n,b.n,d.n);face(a.p,d.p,e.p,tone,a.n,d.n,e.n);
    }
  }
  function wing(stations,color=violet){
    let prev;
    for(const [x,lead,trail,y,h] of stations){
      const d=lead-trail,section=[[0,0],[.065,.44],[.20,.78],[.48,.8],[.79,.42],[1,0],[.62,-.52],[.19,-.65]];
      const row=section.map(([u,v])=>vec(x,y+v*h,lead-u*d));
      if(prev)for(let i=0;i<row.length;i++){
        const j=(i+1)%row.length,tone=i<5?color:shadow;quad(prev[i],row[i],row[j],prev[j],tone);
      }
      prev=row;
    }
  }
  function fin(points,w,color,outline){
    const a=points.map(([y,z])=>vec(-w/2,y,z)),b=points.map(([y,z])=>vec(w/2,y,z));
    for(let i=1;i<a.length-1;i++){face(a[0],a[i],a[i+1],color);face(b[0],b[i+1],b[i],color)}
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(a[i],a[j],b[j],b[i],outline)}
  }
  const rows=[[-78,-2,.15,.20,.25],[-72,-1,2.8,2.2,2.2],[-62,-1.0,5.9,5.0,4.1],[-47,-.75,8.4,7.1,6.4],[-29,-.32,10.8,9.7,8.6],[-9,-.55,15,13.8,15.4],[6,-1.9,18.1,17.5,20.7],[19,-2.95,19.2,19.7,22.0],[31,-3.35,18.7,19.4,21.2],[43,-4,16.7,17.8,19.1],[53,-5.7,13.1,14.6,15.1],[61,-6.9,9.0,10.1,10.7],[66,-6.7,4.7,5.4,6.4],[68.8,-6.2,.12,.22,.16]];
  pod(0,rows,(sin,j)=>sin<-.23?shadow:sin<-.08?0x7d5da9:j>10?0x9476bc:violet,52);
  // The ventral hangar gives the carrier its deep chin in side view. The two
  // longitudinal door leaves meet along the keel and disappear into the nose.
  for(const side of [-1,1]){
    const bays=[[-17,-5,2,5],[-6,-10,4,9],[9,-14,6.8,11],[26,-17,7.8,10.1],
      [40,-17,6.6,8.3],[52,-16,4.6,5.6],[60,-13,1.4,2.7]];
    const shell=bays.map(([z,shoulder,beam,drop])=>[
      vec(side*.14,shoulder-drop,z),vec(side*beam*.68,shoulder-drop*.97,z),
      vec(side*beam,shoulder-drop*.62,z),vec(side*beam*1.24,shoulder,z)]);
    for(let j=1;j<shell.length;j++)for(let k=0;k<3;k++){
      quad(shell[j-1][k],shell[j][k],shell[j][k+1],shell[j-1][k+1],k===0?0x604879:k===1?0x775897:shadow);
    }
    wing([[side*4.8,18,-15,-23.2,2.6],[side*9.5,9,-14,-24.8,1.8],[side*13.8,-3,-15,-27.8,.42]],shadow);
  }
  function topY(row,x){return row[1]+row[3]*Math.sqrt(Math.max(.01,1-(x/row[2])**2));}
  function interpolate(z){
    let j=1;while(j<rows.length-1&&z>rows[j][0])j++;
    const a=rows[j-1],b=rows[j],t=(z-a[0])/(b[0]-a[0]);return a.map((v,k)=>v+(b[k]-v)*t);
  }
  function roof(x,z,bias=.12){return vec(x,topY(interpolate(z),x)+bias,z)}
  // The scarlet forehead follows the compound curvature of the nose, narrowing into a pointed chin seam.
  const cockpit=[[31,3.9],[36,5.6],[43,5.85],[49,5.1],[54,3.8],[58,1.35],[62.8,.17],[65,.06]];
  for(let j=1;j<cockpit.length;j++){
    const [za,wa]=cockpit[j-1],[zb,wb]=cockpit[j];
    for(let k=0;k<6;k++){
      const aa=k/3-1,bb=(k+1)/3-1;
      quad(roof(aa*wa,za,.20),roof(bb*wa,za,.20),roof(bb*wb,zb,.20),roof(aa*wb,zb,.20),j===1?red:0xc25b50);
    }
    if(j<6){
      const zn=za+.37;
      quad(roof(-wa,za,.26),roof(wa,za,.26),roof(wa,zn,.26),roof(-wa,zn,.26),seam);
    }
  }
  for(const s of [-1,1]){
    // Slim translucent observation blister on the side of the command section.
    const a=vec(s*17.60,4.65,3),b=vec(s*18.76,3.50,13),d=vec(s*19.04,.25,18),e=vec(s*18.04,1.0,1.0);
    quad(a,b,d,e,glass);
    for(const t of [.28,.54,.80]){
      const upper=a.clone().lerp(b,t),lower=e.clone().lerp(d,t);
      upper.x+=s*.12;lower.x+=s*.12;
      const lip=vec(0,0,.29);
      quad(upper,upper.clone().add(lip),lower.clone().add(lip),lower,seam);
    }
    for(const z of [50.3,52.2,54]){const x=s*2.72;quad(roof(x-.39,z,.33),roof(x+.39,z,.33),roof(x+.32,z+.8,.34),roof(x-.32,z+.8,.34),ochre);}
    wing([[s*6,20,-46,1,7],[s*19,20,-43,1.1,6.5],[s*32,16,-39,1.5,5.9],[s*49,9,-31,1.5,5],[s*62,2,-23,1.17,3.4],[s*73,-5,-16,.9,1.63],[s*79.7,-10.5,-12,.8,.26]]);
    wing([[s*2,-45,-77,-3.5,2.2],[s*10,-55,-74,-4.3,1.6],[s*21,-70,-73,-6.0,.4]],0x7f60ad);
    for(const [cx,cz,r,h] of [[s*34,0,10.6,7.2],[s*58,-6,9.8,6.1]]){
      // Upper and lower fan cowls protrude through the lifting plane, leaving the horizontal wing tongue intact.
      const centerY=1.1,len=23.5;
      const ns=[[-1,0,0.04],[-.88,.32,.48],[-.63,.72,.86],[-.22,.96,1],[.18,1,.97],[.52,.95,.87],[.78,.75,.68],[.95,.39,.33],[1,.04,.03]];
      const local=ns.map(([u,w,hh])=>[cz+u*len,centerY,r*Math.max(.015,w),h*Math.max(.015,hh),h*Math.max(.015,hh)]);
      pod(cx,local,(sin)=>sin<-.07?shadow:0x9272bb,32);
      function profile(z){
        const a=(z-cz)/len;let i=1;while(i<ns.length-1&&a>ns[i][0])i++;
        const l=ns[i-1],n=ns[i],t=(a-l[0])/(n[0]-l[0]);return [r*(l[1]+(n[1]-l[1])*t),h*(l[2]+(n[2]-l[2])*t)];
      }
      // Recessed fan slots wrap around each nacelle's front shoulders (five on each face).
      for(const sign of [-1,1])for(let slot=-2;slot<=2;slot++){
        const theta=slot*.37,w=.131,first=cz+len*(.17+Math.abs(slot)*.021),last=cz+len*.89;
        function rotor(a,z){
          const [rx,ry]=profile(z);
          return vec(cx+(rx+.09)*Math.sin(a),centerY+sign*(ry+.21)*Math.cos(a),z);
        }
        for(let n=0;n<5;n++){
          const t=n/5,v=(n+1)/5,prev=first+(last-first)*t,next=first+(last-first)*v;
          const va=theta+.12*t,vb=theta+.12*v;
          quad(rotor(va-w*(1-.48*t),prev),rotor(va+w*(1-.48*t),prev),rotor(vb+w*(1-.48*v),next),rotor(vb-w*(1-.48*v),next),n===0?0x4e405e:lining);
        }
      }
    }
  }
  fin([[1,-22],[8,-32],[19,-43],[33,-52],[38,-57],[38.8,-59.9],[35.6,-61.8],[-2,-64.5],[-3,-40]],2.6,violet,light);
  // The red segmented rudder reaches the top of the single tall tail.
  for(const side of [-1,1])for(let j=0;j<9;j++){
    const y0=2.3+j*4.05,y1=y0+3.5,z=-64.3+(y0/38)*4.15;
    quad(vec(side*1.37,y0,z),vec(side*1.37,y0,z+3.23),vec(side*1.37,y1,z+3.54),vec(side*1.37,y1,z+.38),j===8?redlight:red);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const armor=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map:flightDeckTexture(T),roughness:.62,metalness:.17,side:T.DoubleSide}));
  armor.castShadow=true;armor.receiveShadow=true;root.add(armor);root.name='가우 공격항모';return root;
}
// The target stage and the subsequent crash retain the same authored airframe.
const carriers=new WeakMap();
export function getStoryCarrier(T,world){
  if(!carriers.has(world))carriers.set(world,assaultCarrier(T));
  return carriers.get(world);
}
export function createStoryShips(THREE,scene,world){
  const group=new THREE.Group();group.name='Story aircraft';scene.add(group);
  let carrier=null,chapterId=0,stageIndex=-1,t=0,fall=null,smoke=null,wingApproach=false;
  function wreck(chapter,index){return chapter===11&&index>=1||chapter===10&&index>=2}
  function wreckSmoke(){
    const group=new THREE.Group(),canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,2,32,32,32);
    g.addColorStop(0,'rgba(52,51,45,.66)');g.addColorStop(.49,'rgba(70,69,63,.40)');g.addColorStop(1,'rgba(66,64,61,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    for(let i=0;i<6;i++){const mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false});group.add(new THREE.Sprite(mat))}
    group.name='추락 지점 연기';return group
  }
  function clear(){if(carrier){carrier.visible=false;carrier.removeFromParent()}if(smoke){smoke.visible=false;smoke.removeFromParent()}chapterId=0;stageIndex=-1;t=0;fall=null;wingApproach=false}
  function update(dt=0){
    if(!carrier?.visible)return;
    t+=Math.max(0,Math.min(.25,dt));
    if(wingApproach)return;
    const isWreck=wreck(chapterId,stageIndex);
    if(isWreck){
      const x=chapterId===11?174:73,z=chapterId===11?39:-175,y=world.heightAt(x,z);
      let f=1;
      if(fall)f=Math.min(1,(t-fall.time)/3.3);
      const u=f*f*(3-2*f),yaw=chapterId===11?-1.05:.67;
      if(fall&&f<1){
        carrier.position.set(fall.p.x+(x-fall.p.x)*u,fall.p.y+(y+12-fall.p.y)*f*f,fall.p.z+(z-fall.p.z)*u);
        carrier.rotation.set(-.093*u-.2*Math.sin(f*Math.PI),fall.yaw+Math.atan2(Math.sin(yaw-fall.yaw),Math.cos(yaw-fall.yaw))*u,-.27*u);
      }else{carrier.position.set(x,y+12,z);carrier.rotation.set(-.093,yaw,-.27)}
      if(!smoke)smoke=wreckSmoke();if(smoke.parent!==scene)scene.add(smoke);
      smoke.visible=f>.75;
      smoke.position.copy(carrier.position);
      smoke.children.forEach((sprite,i)=>{
        const u=(t*.13+i/6)%1,r=7+u*15;
        sprite.position.set(8+u*15+Math.sin(i+u*4.2)*3.0,6+u*36,-4+u*7.5);
        sprite.scale.set(r*1.15,r,1);sprite.material.opacity=Math.min(1,Math.sin(u*Math.PI)*1.26)
      });
      return
    }
    // Slow, continuous arcs keep the aircraft in the local action area across long holds.
    const phase=t*(chapterId===10?.040:.028)+(chapterId===9?.72:0);
    const x=chapterId===10?Math.sin(phase)*151:Math.sin(phase+.30)*192+(chapterId===6?110:48);
    const z=chapterId===10?-121+Math.cos(phase)*88:(chapterId===6?280:188)+Math.cos(phase)*72;
    const y=chapterId===9?145:chapterId===11?114:chapterId===10?125:136;
    const dx=Math.cos(phase+(chapterId===10?0:.30))*(chapterId===10?151:192),dz=-Math.sin(phase)*(chapterId===10?88:72);
    carrier.position.set(x,y+Math.sin(phase*.9)*3.1,z);carrier.rotation.set(.012,Math.atan2(dx,dz),.048*Math.cos(phase))
  }
  function set(chapter,stage,index=0){
    const id=typeof chapter==='number'?chapter:chapter?.id;
    if(![6,9,10,11].includes(id)||!stage){clear();return}
    if(!carrier)carrier=getStoryCarrier(THREE,world);
    wingApproach=id===11&&stage.action?.variant==='gaw';
    if(id===chapterId&&!wreck(chapterId,stageIndex)&&wreck(id,index))fall={time:t,p:carrier.position.clone(),yaw:carrier.rotation.y};
    else if(id!==chapterId||!wreck(id,index))fall=null;
    if(id!==chapterId)t=0;
    if(smoke&&!wreck(id,index)){smoke.visible=false;smoke.removeFromParent()}
    chapterId=id;stageIndex=index;carrier.visible=true;
    if(!wingApproach&&carrier.parent!==group)group.add(carrier);update(0)
  }
  return {group,set,update,clear}
}
