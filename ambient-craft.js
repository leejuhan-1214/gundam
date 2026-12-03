// Garma's atmospheric assault carrier. Local +Z points toward its three launch mouths.
// One merged, vertex-colored body keeps a distant pass inexpensive even on mobile.
function assaultCarrier(T) {
  const root=new T.Group(),positions=[],normals=[],colors=[],windows=[],lights=[];
  const top=0x526448,side=0x3f5146,edge=0x6b7858,belly=0x384844,dark=0x253339,liner=0x19272b;
  const ribs=0x7a8170,ramp=0x59635a,mark=0xc7b984,accent=0x9d7959;
  const color=new T.Color(),matrix=new T.Matrix4(),rotation=new T.Quaternion();
  const euler=new T.Euler(),normalMatrix=new T.Matrix3(),v=new T.Vector3(),nv=new T.Vector3();
  const cube=new T.BoxGeometry(1,1,1),turbine=new T.CylinderGeometry(.5,.5,1,24),globe=new T.SphereGeometry(.5,16,10);
  function addGeo(geo,tint,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    matrix.compose(new T.Vector3(x,y,z),rotation.setFromEuler(euler.set(rx,ry,rz)),new T.Vector3(w,h,d));
    normalMatrix.getNormalMatrix(matrix);color.set(tint);
    const p=geo.attributes.position,n=geo.attributes.normal,idx=geo.index;
    for(let j=0;j<(idx?idx.count:p.count);j++){
      const i=idx?idx.getX(j):j;
      v.fromBufferAttribute(p,i).applyMatrix4(matrix);nv.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();
      positions.push(v.x,v.y,v.z);normals.push(nv.x,nv.y,nv.z);colors.push(color.r,color.g,color.b)
    }
  }
  function face(a,b,c,tint){
    const n=new T.Vector3().crossVectors(new T.Vector3().subVectors(b,a),new T.Vector3().subVectors(c,a)).normalize();
    color.set(tint);
    for(const p of [a,b,c]){positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(color.r,color.g,color.b)}
  }
  function quad(a,b,c,d,tint){face(a,b,c,tint);face(a,c,d,tint)}
  function box(col,x,y,z,w,h,d,rx=0,ry=0,rz=0){addGeo(cube,col,x,y,z,w,h,d,rx,ry,rz)}
  function ring(x,y,z,w,h){
    // Chamfered upper shoulders and a flatter keel give the aircraft its armored cross section.
    return [[-.65,.5],[.65,.5],[.96,.3],[1,-.14],[.69,-.49],[-.69,-.49],[-1,-.14],[-.96,.3]].map(([a,b])=>new T.Vector3(x+a*w*.5,y+b*h,z))
  }
  function hull(sections,x=0,tint=top){
    let prev=null;
    for(const [z,y,w,h] of sections){
      const next=ring(x,y,z,w,h);
      if(prev){
        for(let k=0;k<8;k++)quad(prev[k],prev[(k+1)%8],next[(k+1)%8],next[k],k===0?tint:k===3||k===4||k===5?belly:k===1||k===7?edge:side)
      }else for(let k=1;k<next.length-1;k++)face(next[0],next[k],next[k+1],belly);
      prev=next
    }
    for(let k=1;k<prev.length-1;k++)face(prev[0],prev[k+1],prev[k],side)
  }
  function wing(stations){
    // Each station has a swept leading edge, trailing edge and cambered section.
    let prev;
    for(const [x,lead,trail,y,h] of stations){
      const chord=lead-trail;
      const row=[[lead,y],[lead-chord*.20,y+h*.62],[lead-chord*.57,y+h*.67],[trail,y+.03],[lead-chord*.48,y-h*.35],[lead-chord*.12,y-h*.34]].map(([z,yy])=>new T.Vector3(x,yy,z));
      if(prev)for(let i=0;i<6;i++)quad(prev[i],row[i],row[(i+1)%6],prev[(i+1)%6],i<3?i===1?top:edge:belly);
      prev=row
    }
  }
  function vane(x,y,z,w,h,d,sweep){
    const a=new T.Vector3(x-w*.5,y,z+d*.5),b=new T.Vector3(x-w*.5,y,z-d*.5),c=new T.Vector3(x-w*.5,y+h,z-d*.5-sweep),e=new T.Vector3(x-w*.5,y+h,z+d*.11-sweep);
    const right=p=>p.clone().add(new T.Vector3(w,0,0));
    quad(a,b,c,e,side);quad(right(e),right(c),right(b),right(a),top);quad(a,e,right(e),right(a),edge);quad(c,b,right(b),right(c),belly);quad(e,c,right(c),right(e),edge)
  }
  function strip(list,x,y,z,w,h,d,color){list.push({x,y,z,w,h,d,color})}
  function mouth(x,y,z,w,h){
    // Thick brow, recessed aperture, recessed deck and segmented door tracks.
    box(liner,x,y,z,w,h,.35);
    box(edge,x,y+h*.53,z+.35,w+1.0,1.12,1.29);
    box(belly,x,y-h*.51,z+.66,w+1.18,.97,1.63);
    for(const s of [-1,1]){
      box(side,x+s*w*.514,y,z+.34,.85,h,.88,0,0,s*.05);
      box(dark,x+s*w*.43,y,z+.55,.25,h*.81,.58);
      for(let i=0;i<3;i++)strip(lights,x+s*w*.43,y-h*.27+i*h*.24,z+.9,.19,.22,.10,0xedbd6e)
    }
    box(ramp,x,y-h*.31,z+.46,w*.75,.34,1.25);
    for(let i=-2;i<=2;i++)box(0x58635a,x+i*w*.134,y+h*.175,z+.24,.12,h*.35,.11)
  }
  hull([[-34,-.8,3,2.2],[-27,0,11,7],[-17,1.2,19.8,11.8],[1,1.8,24.1,13.9],[15,1.1,23.7,13.2],[26,.2,18.7,9.8],[30.8,.1,16,7.2]]);
  mouth(0,.27,30.98,13.5,5.75);
  hull([[-10,8,5.2,2.7],[-3,9,10,4.8],[6,9.8,11.2,6.4],[14,8.7,6.9,4.6],[17,7.7,4.6,1.9]],0,0x637354);
  // Wrapped bridge glazing under the raised command brow.
  for(const s of [-1,1]){
    box(dark,s*2.43,10.8,13.45,3.9,1.39,.56,-.12,s*.21);
    strip(windows,s*2.34,10.91,13.8,3.10,.71,.16,0x8cb8b4)
  }
  for(const s of [-1,1]){
    wing([[s*6,15,-27,2,8.9],[s*17,13,-21,2.7,6.7],[s*29,6,-22,3.1,4.8],[s*41,-1,-24,3.6,3.9],[s*53,-10,-25.5,4.25,2.3],[s*63,-17.9,-24.9,5.1,.84]]);
    hull([[-31,-.9,3.3,3],[-25,.1,7.8,7.3],[-12,1.5,11,9.7],[4,2,12.6,10],[14,1.6,12.4,9.1],[21.6,1.1,10,6.8]],s*22,0x59694d);
    mouth(s*22,1.0,21.8,8.7,5.15);
    // Dorsal walkway and paired maintenance lines follow the actual crown of the launch pods.
    for(const dx of [-2.7,2.7])box(mark,s*22+dx,7.04,4.5,.19,.075,10.5,-.013);
    for(const zz of [-13,-9.7,-6.4])box(dark,s*22,6.65+(zz+13)*.035,zz,4.4,.21,.39,-.06);
    // Recessed fuel hatches and split flaps remain visible in the watchtower fly-by.
    for(const dx of [34,41,47]){
      const wingY=6.25;
      box(ribs,s*dx,wingY,-13.6,4.9,.18,2.45,0,s*.06);
      box(top,s*dx,wingY+.12,-13.6,4.54,.1,2.09,0,s*.06);
    }
    for(const dx of [45.6,47.0])box(mark,s*dx,6.45,-15.9,.43,.12,7.7,-.02,s*.20);
    // Paired engine fairings under each wing end in dark rings and turbine blades.
    for(const dx of [31.3,36.6]){
      hull([[-26,0,3.2,3.2],[-22,.45,4.9,4.8],[-8,1.2,5.4,5.2],[-2,1.2,4.8,4.7]],s*dx,0x4c5f4e);
      addGeo(turbine,dark,s*dx,1.2,-1.86,3.8,.25,3.8,Math.PI/2);
      for(let i=0;i<6;i++)box(ribs,s*dx,1.2,-1.68,.17,3.28,.1,0,0,i*Math.PI/6);
      addGeo(globe,accent,s*dx,1.2,-1.56,.82,.82,.5)
    }
    vane(s*20,4.1,-19.8,1.17,9.7,8.8,4.0);
    wing([[s*3, -21,-34,3.5,3.2],[s*14,-25,-35,4.2,1.85],[s*30,-30,-35.4,5.3,.8]]);
    // Recessed maintenance markings on the two straight flight-deck shoulders.
    for(const dx of [19.8,24]){
      box(mark,s*dx,6.76,-.6,.24,.09,9.7);
      box(ribs,s*dx,6.52,-8.7,.19,.10,2.3)
    }
    for(let i=0;i<4;i++)box(dark,s*8.3,7.35,-10.3-i*1.05,2.45,.20,.38,-.03);
    strip(lights,s*61.0,5.24,-22.7,.66,.26,.60,s>0?0x80b09d:0xd18c72)
  }
  // Armor-plate join lines and flight control glazing on the command fairing.
  for(const ss of [-1,1]){
    for(const zz of [-3.7,-1,1.7]){
      box(dark,ss*4.73,10.18,zz,.24,1.19,1.95);
      strip(windows,ss*4.88,10.24,zz,.13,.63,1.41,0x7ea4a4);
    }
    for(const zz of [7.2,8.6,10.0])box(0x344a40,ss*7.75,8.09,zz,2.1,.13,.28,-.02,ss*.15);
  }
  vane(0,3.9,-24.5,1.7,10.5,9.8,5.7);
  box(dark,0,8.56,2.9,5.8,.28,6.1);box(top,0,8.78,2.9,5.3,.18,5.5);
  cube.dispose();turbine.dispose();globe.dispose();
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const armor=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.18,side:T.DoubleSide}));armor.castShadow=true;armor.receiveShadow=true;root.add(armor);
  const fixtures=[...windows,...lights],g=new T.BoxGeometry(1,1,1),m=new T.MeshBasicMaterial({toneMapped:false});
  const batch=new T.InstancedMesh(g,m,fixtures.length),o=new T.Object3D();fixtures.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.scale.set(p.w,p.h,p.d);o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,new T.Color(p.color))});root.add(batch);
  root.name='가우 공격항모';return root
}
export function createStoryShips(THREE,scene,world){
  let carrier=null,chapterId=0,stageIndex=-1,t=0,fall=null,smoke=null;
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
  function clear(){if(carrier){carrier.visible=false;carrier.removeFromParent()}if(smoke){smoke.visible=false;smoke.removeFromParent()}chapterId=0;stageIndex=-1;t=0;fall=null}
  function update(dt=0){
    if(!carrier?.visible)return;
    t+=Math.max(0,Math.min(.25,dt));
    const isWreck=wreck(chapterId,stageIndex);
    if(isWreck){
      const x=chapterId===11?174:73,z=chapterId===11?39:-175,y=world.heightAt(x,z);
      let f=1;
      if(fall)f=Math.min(1,(t-fall.time)/3.3);
      const u=f*f*(3-2*f),yaw=chapterId===11?-1.05:.67;
      if(fall&&f<1){
        carrier.position.set(fall.p.x+(x-fall.p.x)*u,fall.p.y+(y+3-fall.p.y)*f*f,fall.p.z+(z-fall.p.z)*u);
        carrier.rotation.set(-.093*u-.2*Math.sin(f*Math.PI),fall.yaw+Math.atan2(Math.sin(yaw-fall.yaw),Math.cos(yaw-fall.yaw))*u,-.27*u);
      }else{carrier.position.set(x,y+3,z);carrier.rotation.set(-.093,yaw,-.27)}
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
    const x=chapterId===10?Math.sin(phase)*151:Math.sin(phase+.30)*180+16;
    const z=chapterId===10?-121+Math.cos(phase)*88:138+Math.cos(phase)*70;
    const y=chapterId===9?91:chapterId===11?62:chapterId===10?62:58;
    const dx=Math.cos(phase+(chapterId===10?0:.30))*(chapterId===10?151:180),dz=-Math.sin(phase)*(chapterId===10?88:70);
    carrier.position.set(x,y+Math.sin(phase*.9)*3.1,z);carrier.rotation.set(.012,Math.atan2(dx,dz),.048*Math.cos(phase))
  }
  function set(chapter,stage,index=0){
    const id=typeof chapter==='number'?chapter:chapter?.id;
    if(![6,9,10,11].includes(id)||!stage){clear();return}
    if(!carrier)carrier=assaultCarrier(THREE);
    if(id===chapterId&&!wreck(chapterId,stageIndex)&&wreck(id,index))fall={time:t,p:carrier.position.clone(),yaw:carrier.rotation.y};
    else if(id!==chapterId||!wreck(id,index))fall=null;
    if(id!==chapterId)t=0;
    if(smoke&&!wreck(id,index)){smoke.visible=false;smoke.removeFromParent()}
    chapterId=id;stageIndex=index;carrier.visible=true;
    if(carrier.parent!==scene)scene.add(carrier);update(0)
  }
  return {set,update,clear}
}
