// SCV-70 “Whitebase” by Colus.Lo, CC BY 4.0. Adaptation details in assets/white-base-CREDIT.txt.
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';

export function createWhiteBase(T) {
  const ship=new T.Group();
  ship.name='SCV-70 White Base';
  let ready;
  function load(){
    if(ready)return ready;
    ready=new GLTFLoader().loadAsync(new URL('./assets/white-base.glb',import.meta.url).href).then(asset=>{
    asset.scene.traverse(part=>{
      if(!part.isMesh)return;
      part.castShadow=true;
      part.receiveShadow=true;
      if(part.material.map)part.material.map.anisotropy=4;
    });
    ship.add(asset.scene);
    return ship;
    }).catch(error=>{ready=null;throw error;});
    return ready;
  }

  // Hull-local reference points. The closest boarding point is in front of the open starboard bay.
  // The broad aft wings sit well above the keel and can safely overhang a low rooftop.
  const stations=[
    [-31,120,0],[31,120,0],[-31,82,0],[31,82,0],[-31,50,0],[31,50,0],
    [0,50,8],[-46,27,13],[46,27,13],[-22,0,4],[0,0,0],[22,0,4],
    [-93,-22,64],[93,-22,64],[-64,-35,51],[64,-35,51],
    [-47,-63,0],[47,-63,0],[0,-65,2],[-47,-91,0],[47,-91,0],
    [-47,-118,5],[47,-118,5]
  ];
  function place(world,p,ground){
    const approach=Math.atan2(-p.x,-p.z||.001);
    const bearings=[.42,-.42,0,.79,-.79,1.18,-1.18,Math.PI/2,-Math.PI/2,2.2,-2.2,Math.PI];
    let best;
    for(const turn of bearings){
      const yaw=approach+turn,cos=Math.cos(yaw),sin=Math.sin(yaw);
      const localX=-31,localZ=-150;
      const cx=p.x+localX*cos+localZ*sin,cz=p.z-localX*sin+localZ*cos;
      let altitude=ground;
      if(!world.isSpace){
        for(const [sx,sz,clearance] of stations){
          const xx=cx+sx*cos+sz*sin,zz=cz-sx*sin+sz*cos;
          const floor=world.landingAt?.(xx,zz,Infinity)??world.heightAt(xx,zz);
          altitude=Math.max(altitude,floor-clearance);
        }
      }
      const dy=world.isSpace?5:Math.max(2.6,altitude-ground+2.2);
      const score=dy+Math.abs(turn-.38)*7;
      if(!best||score<best.score)best={yaw,dx:cx-p.x,dz:cz-p.z,dy,score};
    }
    ship.position.set(best.dx,best.dy,best.dz);
    ship.rotation.y=best.yaw;
  }
  return {ship,place,get ready(){return load();}};
}
