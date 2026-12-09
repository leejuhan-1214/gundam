import * as T from 'three';
import {casting} from './roster-armor.js';

const {
  BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, MathUtils, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, SplineCurve, Vector2,
}=T;

export const tomahawkColor=0xddf845;
export const tomahawkEmitters=['left','right','spear'];

const metal=new MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.43});
const flux=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,toneMapped:false});
const graphite=0x282732, edging=0x877879, red=0x9c3f28, brass=0xc38c47;
const forward=[Math.PI/2,0,0];

function armor(tool){
  const cast=casting(T,1);
  const collar=(color,z,a,b,length)=>cast.cylinder(color,[0,0,z],b,a,length,forward,12);
  collar(0x5b5357,-.030,.050,.052,.758);
  collar(graphite,-.066,.055,.055,.316);
  for(const z of [-.18,-.13,-.08,-.03,.02,.07])collar(0x49464d,z,.058,.058,.016);
  collar(red,-.334,.070,.067,.124);
  collar(brass,-.276,.069,.067,.021);
  collar(edging,-.407,.059,.077,.035);
  collar(brass,.157,.056,.071,.036);
  collar(red,.258,.078,.088,.190);
  collar(0x3c2c28,.369,.085,.085,.038);

  function panel(color,outline,depth,bevel,y=0){
    const shape=new Shape(outline.map(([x,z])=>new Vector2(x,z)));
    const shell=new ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel*.7,
      bevelSegments:2,steps:1,curveSegments:1}).rotateX(Math.PI/2);
    cast.add(shell,color,[0,y+depth*.5,0]);
  }

  panel(red,[[-.128,.388],[.128,.388],[.169,.505],[.142,.677],[.076,.746],
    [-.076,.746],[-.142,.677],[-.169,.505]],.134,.013);
  collar(edging,.712,.077,.068,.104);
  collar(brass,.763,.070,.066,.030);
  collar(graphite,.779,.047,.047,.009);

  for(const mirror of [-1,1]){
    const outline=(points)=>points.map(([x,z])=>[x*mirror,z]);
    panel(graphite,outline([[.219,.449],[.282,.482],[.294,.636],[.274,.809],[.221,.985],
      [.163,1.111],[.086,1.212],[.057,1.159],[.078,.988],[.115,.839],[.158,.680],[.171,.532]]),.110,.011);
    for(const face of [-1,1]){
      panel(0x50454d,outline([[.226,.49],[.255,.60],[.235,.795],[.196,.958],[.130,1.098],
        [.102,1.135],[.120,.997],[.164,.832],[.203,.650]]),.017,.006,face*.063);
      panel(edging,outline([[.242,.554],[.260,.622],[.240,.804],[.203,.957],
        [.166,1.034],[.181,.962],[.211,.810],[.230,.631]]),.011,.004,face*.075);
      for(const [x,z] of [[.111,.531],[.210,.711],[.174,.933]]){
        cast.cylinder(brass,[mirror*x,face*.077,z],.013,.015,.012,[0,0,0],8);
      }
    }
    // An inset emitter runs along the outside of each fork.
    cast.tube(0x96683d,[mirror*.274,0,.565],[mirror*.257,0,.844],.019,.023,10);
    cast.tube(0x96683d,[mirror*.257,0,.841],[mirror*.160,0,1.082],.021,.013,10);
  }
  const housing=new Mesh(cast.end().solid,metal);
  housing.name='Sazabi tomahawk emitters and grip';
  housing.castShadow=true;
  tool.add(housing);
}

function plasmaGeometry(inner,outer,thickness,edgeDetail=1){
  const positions=[],colors=[],indices=[];
  const columns=42, rows=10, stride=rows+1, faceSize=(columns+1)*stride;
  const hot=new Color(0xffffe5), yellow=new Color(0xffeb53), lime=new Color(0xa7ec25);
  const shade=new Color();
  for(const face of [-1,1]){
    const offset=face<0?0:faceSize;
    for(let j=0;j<=columns;j++){
      const t=j/columns, from=inner.getPoint(t), rim=outer.getPoint(t);
      const taper=Math.sin(Math.PI*t)**.58;
      const irregular=.035*Math.sin(j*1.11)+.020*Math.sin(j*2.47)+.014*Math.sin(j*3.83);
      const ragged=(rim.x-from.x)*irregular*edgeDetail;
      for(let i=0;i<=rows;i++){
        const v=i/rows;
        const x=from.x+(rim.x-from.x)*v+ragged*v**4;
        const z=from.y+(rim.y-from.y)*v;
        const y=face*thickness*taper*Math.sin(Math.PI*v)**.7;
        const bright=Math.max(0,1-Math.abs(v-.31)*1.8);
        shade.copy(yellow).lerp(hot,bright*.88).lerp(lime,MathUtils.smoothstep(v,.70,1));
        positions.push(x,y,z);colors.push(shade.r,shade.g,shade.b);
        if(i<rows && j<columns){
          const n=offset+j*stride+i,r=n+stride;
          if(face<0)indices.push(n,n+1,r,r,n+1,r+1);
          else indices.push(n,r,n+1,r,r+1,n+1);
        }
      }
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  return geometry;
}

function emitter(tool,name,geometry,origin,root,tip,mirror=1){
  const group=new Group();
  group.name=name;
  group.position.z=origin;
  group.add(new Mesh(geometry,flux));
  for(const [key,point] of [['base',root],['tip',tip]]){
    const contact=new Object3D();
    contact.name=key;
    contact.position.set(point[0],0,point[1]);
    group.add(contact);
  }
  group.scale.x=mirror;
  group.visible=false;
  tool.add(group);
}

const spline=points=>new SplineCurve(points.map(p=>new Vector2(...p)));
export function buildSazabiTomahawk(tool){
  armor(tool);
  const sideBase=[.279,0],sideTip=[.067,1.44];
  const finInner=spline([sideBase,[.265,.237],[.201,.520],[.128,.817],[.089,1.090],sideTip]);
  const finOuter=spline([sideBase,[.502,.238],[.545,.505],[.437,.811],[.233,1.096],sideTip]);
  const fin=plasmaGeometry(finInner,finOuter,.067);
  emitter(tool,'left',fin,.523,sideBase,sideTip,-1);
  emitter(tool,'right',fin,.523,sideBase,sideTip);

  const point=[0,2.47], foot=[0,0];
  const mid=spline([foot,[0,.45],[0,1.20],[0,1.88],point]);
  const outer=spline([foot,[.140,.44],[.110,1.17],[.049,1.86],point]);
  const shaft=plasmaGeometry(mid,outer,.063,.38);
  emitter(tool,'spear',shaft,.774,foot,point);
  // A second reflected surface joins the first at a narrow, hot centerline.
  const spear=tool.getObjectByName('spear');
  const mate=new Mesh(shaft,flux);
  mate.scale.x=-1;
  spear.add(mate);
}

export function setTomahawkShape(tool,mode,power){
  for(const name of tomahawkEmitters){
    const emitter=tool.getObjectByName(name);
    const side=name!=='spear';
    const lit=side?(mode===name || mode==='double' || mode==='spear'):mode==='spear';
    const compact=side && mode==='spear';
    emitter.visible=lit && power>.02;
    emitter.scale.x=(name==='left'?-1:1)*(compact?.88:1)*(.78+.22*power);
    emitter.scale.z=(compact?.73:1)*power;
    emitter.scale.y=.64+.36*power;
  }
}
