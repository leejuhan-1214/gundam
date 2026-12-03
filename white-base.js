// SCV-70 “Whitebase” by Colus.Lo, CC BY 4.0. Adaptation details in assets/white-base-CREDIT.txt.
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';

function bridgeAndCatapult(T) {
  const positions=[],colors=[],tone=new T.Color();
  // Stations are in the source sculpt's frame, before its conversion to metres.
  function panel(a,b,c,d,color){
    tone.setHex(color);
    for(const [x,y,z] of [a,b,c,a,c,d]){
      positions.push(x*202.5/97.282,(y+14.60746)*93/48.0785,(z-11.7437)*262/119.1828);
      colors.push(tone.r,tone.g,tone.b);
    }
  }
  const sill=0xaebfbc,frame=0x314953;
  const stations=[[13.6,5.22,24.7,22.9],[22.1,5.22,24.7,22.9],[24.1,4.63,24.66,22.96],
    [27.9,4.01,24.48,23.04],[32.12,2.42,24.13,23.04]];
  for(const side of [-1,1]){
    for(let i=1;i<stations.length;i++){
      const [z0,x0,top0,low0]=stations[i-1],[z1,x1,top1,low1]=stations[i];
      const panes=i===1?4:2;
      const vertex=(t,h,offset=0)=>[side*(x0+(x1-x0)*t+offset),
        low0+(low1-low0)*t+h*(top0-low0+(top1-low1-top0+low0)*t),z0+(z1-z0)*t];
      panel(vertex(0,0),vertex(1,0),vertex(1,1),vertex(0,1),frame);
      for(let p=0;p<panes;p++){
        const left=(p+.045)/panes,right=(p+.935)/panes;
        panel(vertex(left,.12,.025),vertex(right,.12,.025),vertex(right,.88,.025),vertex(left,.88,.025),p%2?0x438797:0x508f9d);
      }
      panel(vertex(0,-.06,.025),vertex(1,-.06,.025),vertex(1,.04,.06),vertex(0,.04,.06),sill);
    }
  }
  for(let p=0;p<6;p++){
    const left=-2.42+p*.808,right=left+.76;
    panel([left,23.08,32.13],[right,23.08,32.13],[right,24.09,32.13],[left,24.09,32.13],p%2?0x5596a2:0x437b88);
  }
  // A lowered launch tongue continues the open starboard hangar's floor.
  const cx=14.95, aft=67.2, nose=73.4, top=-13.64;
  for(const side of [-1,1]){
    const x=cx+side*2.85, tip=cx+side*2.22;
    panel([cx,top,aft],[x,top,aft],[tip,top,nose],[cx,top,nose],0x667982);
    panel([x,top,aft],[tip,top,nose],[tip,top-.35,nose],[x,top-.59,aft],frame);
    panel([cx,top,nose],[tip,top,nose],[tip,top-.35,nose],[cx,top-.35,nose],sill);
    const rail=cx+side*1.46;
    panel([rail-.10,top+.035,aft],[rail+.10,top+.035,aft],[rail+.10,top+.035,nose-.42],[rail-.10,top+.035,nose-.42],0xd3aa5a);
    for(let i=0;i<4;i++){
      const z=aft+.8+i*1.27,lamp=cx+side*(2.55-i*.123);
      panel([lamp-.075,top+.055,z],[lamp+.075,top+.055,z],[lamp+.075,top+.055,z+.38],[lamp-.075,top+.055,z+.38],0xb8e8d7);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const deck=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.48,side:T.DoubleSide}));
  deck.name='Bridge windows and starboard launch deck';deck.receiveShadow=true;return deck;
}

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
    ship.add(asset.scene,bridgeAndCatapult(T));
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
