// All craft face local +Z, matching the mobile suit and the tactical map.
export function createSupportCraft(T) {
  const paint=new Map(), box=new T.BoxGeometry(1,1,1), cone=new T.ConeGeometry(1,1,16), sphere=new T.SphereGeometry(1,20,14);
  const white=0xe1e2d9,blue=0x244983,red=0xa53c31,gray=0x465360,yellow=0xe2a82e;
  function part(root,geo,color,x,y,z,w,h,d) {
    if(!paint.has(color))paint.set(color,new T.MeshStandardMaterial({color,metalness:.28,roughness:.54}));
    const m=new T.Mesh(geo,paint.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);
    m.castShadow=true;m.receiveShadow=true;root.add(m);return m;
  }
  function wing(root,color,coords,thick){
    const shape=new T.Shape();coords.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.08,bevelThickness:.08});geo.rotateX(-Math.PI/2);
    return part(root,geo,color,0,0,0,1,1,1);
  }
  function fighter(){
    const g=new T.Group();g.name='FF-X7 Core Fighter';
    part(g,sphere,blue,0,.1,.3,.88,.69,3.8);
    const nose=part(g,cone,white,0,.13,3.55,.63,2.9,.64);nose.rotation.x=Math.PI/2;
    part(g,sphere,0x76aec4,0,.61,1.78,.51,.44,1.15);
    for(const s of [-1,1]){
      wing(g,blue,[[s*.55,1.35],[s*3.85,-1.9],[s*3.82,-2.53],[s*.56,-2.15]],.22);
      wing(g,red,[[s*3.85,-1.9],[s*4.23,-2.19],[s*4.16,-2.64],[s*3.82,-2.53]],.21);
      part(g,sphere,red,s*.56,-.02,-1.54,.59,.51,1.72);
      const jet=part(g,cone,0x80d6ff,s*.57,-.02,-3.33,.28,1.2,.28);jet.rotation.x=-Math.PI/2;
    }
    const fin=wing(g,red,[[0,-.3],[1.48,-2.67],[0,-2.28]],.15);fin.rotation.z=Math.PI/2;
    return g;
  }
  function whiteBase(){
    const g=new T.Group();g.name='SCV-70 White Base';
    part(g,sphere,white,0,1,-2,4.2,3.3,13);
    part(g,box,red,0,-.4,-4,7.5,2.2,13);part(g,box,blue,0,2.5,-2,6,2,6.8);
    part(g,box,white,0,4.7,-2.4,2.3,5.3,3);part(g,box,white,0,7.2,-1,3.8,1.5,4.4);
    part(g,box,0x335765,0,7.3,1.16,3.2,.6,.21);
    for(const s of [-1,1]){
      part(g,box,white,s*5.7,.1,5,4.4,3.4,19);
      part(g,box,red,s*5.7,-1.42,5.4,4.4,.7,18.6);part(g,box,gray,s*5.7,.05,14.54,3.7,2.68,.13);
      for(const j of [-1,1])part(g,box,0x687682,s*5.7+j*1.3,.05,14.65,.10,2.3,.1);
      part(g,box,yellow,s*4.55,2.1,.7,.6,.82,3.4);
      wing(g,white,[[s*2.4,-.4],[s*13.7,-7],[s*15.2,-10.2],[s*3.1,-7.6]],.65);
      part(g,sphere,red,s*10.7,.18,-8.8,1.55,1.4,4.1);
    }
    g.scale.setScalar(2.15);return g;
  }
  function transport(medea){
    const g=new T.Group(),c=medea?0x465e45:0xc6c4b7;
    part(g,sphere,c,0,1,0,2,1.5,5);part(g,sphere,0x52818f,0,1.7,2.9,1.25,.65,1.4);
    for(const s of [-1,1]){
      wing(g,c,[[s*.8,1.4],[s*6.8,-.6],[s*6.2,-2],[s*.9,-1.5]],.3);
      part(g,sphere,gray,s*2.65,.4,-.9,.62,.62,1.72);
    }
    if(medea){part(g,box,c,0,-.1,-1.8,3.6,1.6,6.1);g.scale.setScalar(2.3);}
    return g;
  }
  const models={'white-base':whiteBase(),shuttle:transport(false),medea:transport(true)};
  const survivors=new T.Group();
  for(let i=0;i<4;i++){
    const x=i%2*1.4,z=(i>>1)*1.7;
    part(survivors,sphere,0xc39c78,x,1.55,z,.21,.25,.21);part(survivors,box,i%2?gray:0xd9d5b9,x,.9,z,.49,.88,.34);
    for(const s of [-1,1])part(survivors,box,blue,x+s*.13,.26,z,.16,.55,.22);
  }
  models.survivors=survivors;
  const marker=new T.Group();marker.name='Mission objective';
  const ring=new T.Mesh(new T.RingGeometry(5.6,5.9,56),new T.MeshBasicMaterial({color:0xf2c77c,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;marker.add(ring);
  for(const m of Object.values(models)){marker.add(m);m.visible=false;}
  function setObjective(stage,world){
    marker.visible=Boolean(stage?.point);
    for(const m of Object.values(models))m.visible=false;
    if(!marker.visible)return;
    const p=stage.point;marker.position.set(p.x,(world.navigationSurfaceAt?.(p.x,p.z)??world.heightAt(p.x,p.z))+.24,p.z);
    const chosen=models[stage.landmark];if(!chosen)return;
    chosen.visible=true;chosen.position.set(0,world.isSpace?7:0,0);
    if(chosen===models['white-base'])chosen.position.y=world.isSpace?15:10;
  }
  return {fighter:fighter(),marker,setObjective};
}
