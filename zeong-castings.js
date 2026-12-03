import {geometryTools} from './campaign-suits.js';

// Surface locations use the original rig in metres. The projected access panels move with the same casting.
export function finishZeong(T,model){
  const lib=geometryTools(T),ray=new T.Raycaster(),dir=new T.Vector3(0,0,-1),up=new T.Vector3(0,0,1);
  model.getObjectByName('Muzzle').rotation.x=Math.PI/2;
  model.getObjectByName('MeleeSocket').rotation.x=Math.PI/2;
  model.updateMatrixWorld(true);
  const eye=model.getObjectByName('Eye'),lens=eye.children[0];
  lens.position.x+=.68;lens.position.z+=.065;
  lens.material=new T.MeshBasicMaterial({color:0x9e4067,toneMapped:false,side:T.DoubleSide});
  // The Blender eye is an open metallic sleeve. Fit a convex emissive window inside its rim.
  const window=new T.Mesh(new T.SphereGeometry(1,22,12),new T.MeshBasicMaterial({color:0xff368e,toneMapped:false}));
  window.name='Mono-eye camera glass';window.scale.set(.166,.161,.046);window.position.set(.430,0,1.618);window.rotation.y=.24;eye.add(window);
  function decorate(name,draw){
    const parent=model.getObjectByName(name),casting=parent.children.find(o=>o.isMesh);
    if(!casting)return;
    const result=lib.components(),inv=parent.matrixWorld.clone().invert(),normalMatrix=new T.Matrix3().getNormalMatrix(casting.matrixWorld);
    function point(x,y,raise=.021){
      ray.set(new T.Vector3(x,y,24),dir);const hit=ray.intersectObject(casting,false)[0];if(!hit)return null;
      const normal=hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();
      return hit.point.addScaledVector(normal,raise).applyMatrix4(inv);
    }
    function line(color,path,r=.034,raise=.024){
      let last;
      for(let i=0;i+1<path.length;i++){
        const [x,y]=path[i],[xx,yy]=path[i+1],n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/.24));
        for(let j=i?1:0;j<=n;j++){
          const at=point(x+(xx-x)*j/n,y+(yy-y)*j/n,raise);
          if(last&&at&&last.distanceTo(at)<.78)result.bar(color,last.toArray(),at.toArray(),r);
          last=at;
        }
      }
    }
    function badge(color,poly,raise=.035){
      // The panel is triangulated against the compound surface to follow the print's changing curvature.
      const center=poly.reduce((a,[x,y])=>[a[0]+x/poly.length,a[1]+y/poly.length],[0,0]),vertices=[],tri=[];
      const c=point(...center,raise);if(!c)return;
      vertices.push(...c.toArray());
      for(let i=0;i<poly.length;i++){
        const [x,y]=poly[i],[xx,yy]=poly[(i+1)%poly.length],n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/.26));
        for(let k=0;k<n;k++){
          const v=point(x+(xx-x)*k/n,y+(yy-y)*k/n,raise);if(!v)return;
          vertices.push(...v.toArray());
        }
      }
      const count=vertices.length/3-1;for(let i=0;i<count;i++)tri.push(0,i+1,(i+1)%count+1);
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(tri);g.computeVertexNormals();
      if(g.attributes.normal.getZ(0)<0){for(let i=0;i<tri.length;i+=3)[tri[i+1],tri[i+2]]=[tri[i+2],tri[i+1]];g.setIndex(tri);g.computeVertexNormals();}
      result.base.push({geo:g,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});
    }
    draw(result,line,badge);
    if(!result.base.length)return;
    const detail=new T.Mesh(lib.merged(result.base),lib.coat);detail.name=name+' fitted service panels';detail.castShadow=detail.receiveShadow=true;parent.add(detail);
  }
  for(const s of [-1,1]){
    decorate('Shoulder'+(s>0?'L':'R'),(p,line,badge)=>{
      const path=ps=>ps.map(([x,y])=>[x*s,y]);
      line(0x515478,path([[3.95,11.68],[4.18,12.1],[5.25,12.72],[6.20,13.67]]),.032);
      line(0x9190ac,path([[4.12,11.88],[4.39,12.14],[5.30,12.68]]),.022,.050);
      badge(0x666996,path([[4.08,12.75],[4.39,13.02],[5.46,13.54],[6.14,14.21],[5.74,13.54],[4.50,12.77]]),.043);
    });
  }
  decorate('Chest',(p,line,badge)=>{
    for(const s of [-1,1]){
      const path=ps=>ps.map(([x,y])=>[x*s,y]);
      badge(0x585a83,path([[.94,10.68],[1.19,11.95],[2.40,12.04],[2.63,11.73],[2.61,10.78],[2.42,10.58]]),.086);
      line(0x383e59,path([[1.02,10.65],[2.45,10.58],[2.62,10.73]]),.040,.104);
      badge(0x32374b,path([[1.22,10.44],[2.46,10.42],[2.39,10.11],[1.30,10.16]]),.074);
      for(let i=0;i<4;i++)line(0x808898,path([[1.34+i*.259,10.19],[1.34+i*.259,10.40]]),.034,.095);
      line(0x8185a5,path([[1.15,11.71],[1.33,11.88],[2.03,11.89]]),.022,.104);
    }
  });
  decorate('Hip',(p,line,badge)=>{
    for(const s of [-1,1]){
      const path=ps=>ps.map(([x,y])=>[x*s,y]);
      line(0x72788d,path([[.35,4.53],[.54,3.69],[1.38,3.04],[2.37,1.30]]),.036);
      line(0x747c90,path([[3.53,4.16],[3.85,3.73],[4.50,3.44],[5.08,2.41]]),.033);
      line(0xb6b7c3,path([[3.59,4.12],[3.90,3.75],[4.24,3.64]]),.019,.045);
      badge(0x62697c,path([[2.18,4.81],[2.73,4.76],[2.68,4.57],[2.17,4.60]]));
      for(let i=0;i<3;i++)line(0x666c7d,path([[3.52+i*.14,2.45],[3.48+i*.14,2.29]]),.027,.04);
    }
    // RG 34 underside, two six-chamber main bells and the smaller red auxiliary verniers behind them.
    const down=new T.Quaternion().setFromUnitVectors(up,new T.Vector3(0,-1,0));
    function ring(x,y,z,r,t,shade){
      const geo=new T.TorusGeometry(r,t,8,24);
      p.base.push({geo,color:shade,at:[x,y,z],sz:[1,1,1],q:down});
    }
    for(const sx of [-3.24,3.28]){
      ring(sx,1.63,.13,1.68,.085,0x777983);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,x=sx+Math.cos(a)*1.18,z=.13+Math.sin(a)*1.18;
        p.disk(0x512e33,[x,1.68,z],.49,.22);ring(x,1.55,z,.42,.092,0xb34f45);p.disk(0x454449,[x,1.55,z],.26,.055);
      }
    }
    for(const [x,y,z] of [[-3.65,1.77,-4.97],[3.62,1.77,-4.97],[-1.85,.92,-6.92],[1.87,.92,-6.92],[.02,.37,-8.47]]){
      ring(x,y,z,.75,.145,0xb04a43);ring(x,y+.04,z,.46,.055,0x4c4248);
    }
  });
}
