// Timed accents reuse the engine's pooled effects and co-op event stream.
import {Vector3} from 'three';
import {specialShape} from './archive-special-fx.js';

const center=new Vector3(),turn=new Vector3();
export function comboCue(hero,kind){
  const {fx}=hero.game, p=hero.pos;
  const color=hero.suit.ringColor??hero.suit.hitColor??0xe0f4ff;
  const heading=hero.heading;
  center.set(p.x+Math.sin(heading)*1.55,p.y+1.48,p.z+Math.cos(heading)*1.55);
  switch(kind){
    case 'slam':
      if(p.y<.35){
        fx.shock(center,3.8,color,.36);
        fx.dust(center.setY(.12),12,1.05);
      }else{
        fx.ring(center,.65,3.65,color,.29,center.y-.6,[.84,.16]);
      }
      break;
    case 'guard':
      fx.sparks(center,9,color,9);
      fx.star(center,color,1.45);
      break;
    case 'rise':
      turn.set(heading,-.36,.76);
      specialShape(hero,'arc',center,turn,color,.24,2.05);
      break;
    case 'spin':
      fx.ring(p,1.4,4.1,color,.27,p.y+1.53,[.14,-.11]);
      break;
    case 'pierce':
      fx.ring(center,.38,1.85,color,.22,center.y,[Math.PI/2,0]);
      break;
    case 'rush':
      fx.dust(center.set(p.x,Math.max(.08,p.y-.25),p.z),8,1.1);
      fx.ring(center,.68,2.9,color,.23,p.y+.9,[.74,-.28]);
      break;
    case 'echo':
      specialShape(hero,'echo',p,p,color,.26);
      break;
  }
}
