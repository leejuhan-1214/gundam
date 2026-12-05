// Short-lived effects use native event replay. The host sends shape, endpoints
// and lifetime once; guests animate the same geometry without running combat.
import * as T from 'three';

const forward = new T.Vector3(0,1,0);
const segment = new T.Vector3();
const effects = new WeakMap();
const shapes = {
  beam: new T.CylinderGeometry(1,1,1,7),
  streak: new T.CylinderGeometry(0,1,1,5),
  fin: new T.BoxGeometry(.48,.16,1.35),
  mine: new T.CylinderGeometry(.46,.46,.27,8),
  pack: new T.OctahedronGeometry(.92,0),
  arc: new T.TorusGeometry(1,.027,4,36,Math.PI*1.45),
};
function discard(state, i) {
  const item=state[i];
  item.root.removeFromParent();
  item.material.dispose();
  state.splice(i,1);
}

export function installArchiveSpecialFX(game) {
  if (effects.has(game)) return;
  const live=[];
  effects.set(game,live);
  game.fx.archiveShape = (kind,a,b,color,life,size,slot=0) => {
    if (!(kind in shapes) && kind!=='echo') return;
    if (live.length>=70) discard(live,0);
    const origin=new T.Vector3().fromArray(a), end=new T.Vector3().fromArray(b);
    const solid=['fin','mine','pack'].includes(kind);
    const mat=new T.MeshBasicMaterial({color,transparent:true,opacity:solid ? .95 : .72,depthWrite:false,
      blending:solid?T.NormalBlending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false});
    let root;
    if (kind==='echo') {
      const actor=game.net?.role==='guest'?game.puppets?.[slot]?.unit:game.players.find(p=>game.slotOf(p)===slot);
      if (!actor?.rig?.root) {mat.dispose();return;}
      root=new T.Group();
      const model=actor.rig.root;
      model.updateWorldMatrix(true,true);
      // Instance only the original mesh geometry. No cloned materials,
      // skeletons, controllers or textures outlive this short afterimage.
      model.traverseVisible(node=>{
        if (!node.isMesh || !node.geometry || node.isInstancedMesh) return;
        const mesh=new T.Mesh(node.geometry,mat);
        mesh.matrixAutoUpdate=false;
        mesh.matrix.copy(node.matrixWorld);
        mesh.matrix.elements[12]+=origin.x-actor.pos.x;
        mesh.matrix.elements[13]+=origin.y-actor.pos.y;
        mesh.matrix.elements[14]+=origin.z-actor.pos.z;
        root.add(mesh);
      });
      mat.opacity=.23;
    } else {
      root=new T.Mesh(shapes[kind],mat);
      root.position.copy(origin);
      if (kind==='beam'||kind==='streak') {
        segment.subVectors(end,origin);
        const length=Math.max(.01,segment.length());
        root.position.lerp(end,.5);
        root.quaternion.setFromUnitVectors(forward,segment.multiplyScalar(1/length));
        root.scale.set(size,length,size);
      } else if (kind==='arc') {
        root.scale.setScalar(size);
        root.rotation.order='YXZ';
        root.rotation.set(Math.PI*.48+b[1], b[0], b[2]);
      } else {
        root.scale.setScalar(size);
        root.lookAt(end);
        if(kind==='mine')root.rotation.z=.4;
      }
    }
    root.name='archive-sp-'+kind;
    game.scene.add(root);
    live.push({root,material:mat,kind,origin,end,age:0,life,alpha:mat.opacity,solid});
  };
  const nativeUpdate=game.fx.update.bind(game.fx);
  game.fx.update=(dt)=>{
    nativeUpdate(dt);
    for (let i=live.length-1;i>=0;i--) {
      const fx=live[i], t=(fx.age+=dt)/fx.life;
      if (t>=1 || !['play','guest','paused'].includes(game.mode)) {discard(live,i);continue;}
      if (fx.solid) {
        const u=Math.min(1,t*2.6);
        fx.root.position.lerpVectors(fx.origin,fx.end,u*(2-u));
        fx.root.rotateZ(dt*(fx.kind==='mine'?2.4:1.2));
      }
      fx.material.opacity=fx.alpha*(fx.solid?Math.min(1,(1-t)*6):(1-t));
    }
  };
  const clear=game.projectiles.clear.bind(game.projectiles);
  game.projectiles.clear=()=>{clear();while(live.length)discard(live,live.length-1);};
}

export function specialShape(hero,kind,a,b,color,life,size=1) {
  const game=hero.game;
  installArchiveSpecialFX(game);
  const args=[kind,a.toArray(),b.toArray(),color,life,size,game.slotOf(hero)];
  game.fx.archiveShape(...args);
  game.netEvent('f','archiveShape',...args);
}
