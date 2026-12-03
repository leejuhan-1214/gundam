// Federation equipment is modelled about the live wrist axis (+Z). Units are game metres.
import {casting} from './design-kit.js';

const black=0x172534,gun=0x344353,steel=0x76868d,silver=0xbac3bf,white=0xe6e5d6;
const cyan=0x64e5c6,bronze=0xc89b57,pink=0xff82be,axes=[Math.PI/2,0,0],cache=new WeakMap();
function bore(a,c,z0,z1,r0,r1,y=0,x=0,n=12,glow=false){
  a.cylinder(c,[x,y,(z0+z1)/2],r1,r0,z1-z0,axes,n,glow);
}
function spine(a,c,rows,lit=false){
  const sample=([z,w,h,y=0,x=0],u)=>{
    const t=u*Math.PI*2,curve=k=>Math.sign(k)*Math.abs(k)**.60;
    return [x+w*curve(Math.cos(t)),y+h*curve(Math.sin(t)),z];
  };
  const end=row=>[row[0],.001,.001,row[3],row[4]];
  a.skin(c,[end(rows[0]),...rows,end(rows.at(-1))],12,sample,true,false,lit);
}
function rifle(a){
  spine(a,gun,[[-.44,.069,.10,.03],[-.37,.119,.151,.035],[-.02,.13,.161,.042],[.43,.119,.153,.055],[.65,.081,.081,.055]]);
  spine(a,steel,[[-.28,.086,.035,.185],[.06,.106,.049,.207],[.49,.081,.040,.203],[.64,.048,.024,.141]]);
  a.tube(black,[.0,-.045,.056],[0,-.30,-.022],.069,.075,8);
  a.tube(black,[0,-.24,.02],[0,-.15,.21],.021,.020,6);
  a.tube(black,[0,-.15,.21],[0,-.052,.21],.02,.02,6);
  a.tube(gun,[0,-.078,.49],[0,-.224,.40],.065,.048,8);
  bore(a,black,.60,1.30,.066,.053,.05);bore(a,steel,.66,.80,.084,.073,.05);
  bore(a,gun,1.23,1.43,.083,.090,.05);bore(a,black,1.425,1.45,.072,.069,.05);
  bore(a,cyan,1.447,1.451,.025,.025,.05,0,10,true);
  // Off-axis rangefinder sits in an articulated fork, leaving a clean forward line.
  a.tube(steel,[-.045,.17,.24],[-.159,.288,.23],.032,.034,8);
  bore(a,black,.12,.38,.078,.079,.286,-.159);
  bore(a,bronze,.36,.415,.092,.091,.286,-.159);
  bore(a,cyan,.409,.419,.068,.066,.286,-.159,14,true);
  for(const x of [-.13,.13])for(const z of [.06,.15,.24])a.box(black,[x,.069,z],[.02,.065,.043],[.16,0,0]);
}
function hilt(a){
  bore(a,steel,-.225,-.165,.048,.068);bore(a,white,-.167,.188,.069,.061);
  for(const z of [-.08,-.04,0])bore(a,gun,z,z+.012,.072,.072);
  bore(a,bronze,.137,.168,.068,.079);bore(a,white,.170,.264,.078,.103);
  bore(a,gun,.259,.299,.101,.092);bore(a,pink,.293,.300,.065,.065,0,0,12,true);
}
function launcher(a){
  bore(a,black,-1.36,1.13,.141,.133,.05,0,16);
  spine(a,gun,[[-1.33,.181,.186,.05],[-1.22,.198,.197,.05],[-1.01,.182,.180,.05],[-.62,.170,.172,.05],[.45,.171,.158,.05],[.71,.123,.127,.05]]);
  bore(a,steel,.58,1.09,.138,.136,.05);
  bore(a,gun,1.02,1.25,.169,.204,.05,0,18);
  bore(a,black,1.245,1.349,.202,.184,.05,0,18);bore(a,steel,1.342,1.35,.117,.116,.05,0,18);
  bore(a,black,1.345,1.352,.097,.093,.05,0,18);
  bore(a,gun,-1.44,-1.29,.210,.187,.05,0,16);
  bore(a,black,-1.475,-1.43,.158,.166,.05,0,16);
  for(const z of [-1.00,-.91,-.81])bore(a,steel,z,z+.029,.187,.187,.05);
  for(const side of [-1,1])spine(a,0x53656e,[[-.63,.033,.04,.069,side*.169],[-.54,.04,.06,.067,side*.17],[.32,.036,.05,.079,side*.162],[.44,.023,.03,.08,side*.149]]);
  a.tube(black,[0,-.06,.03],[0,-.29,-.03],.080,.065,8);
  a.box(gun,[0,-.19,-.72],[.27,.175,.50],[-.14,0,0]);
  a.tube(steel,[.09,.17,-.14],[.213,.27,-.10],.035,.04,8);bore(a,black,-.15,.22,.068,.069,.281,.205);
  bore(a,cyan,.21,.235,.052,.052,.281,.205,12,true);
  bore(a,bronze,.84,.87,.143,.143,.05);
}
function javelin(a){
  bore(a,steel,-1.74,2.62,.049,.047);bore(a,black,-1.82,-1.61,.076,.063);
  bore(a,black,-.20,.26,.067,.067);
  for(const z of [-.15,-.09,-.03,.03,.09,.15])bore(a,steel,z,z+.013,.068,.069);
  for(const z of [.79,1.47,2.12])bore(a,gun,z,z+.11,.063,.063);
  bore(a,white,2.57,2.94,.074,.110);bore(a,bronze,2.88,3.04,.113,.128);
  // A three-pronged beam head blooms from physically separate emitter shoes.
  spine(a,pink,[[3.0,.085,.08],[3.25,.185,.105],[3.58,.144,.082],[4.02,.004,.003]],true);
  for(const s of [-1,1]){
    a.tube(gun,[s*.06,0,2.77],[s*.167,0,2.99],.057,.045,8);
    spine(a,0xff9fce,[[2.97,.041,.041,0,s*.160],[3.20,.062,.056,0,s*.207],[3.50,.035,.035,0,s*.320],[3.68,.004,.003,0,s*.36]],true);
  }
}
function hammer(a){
  a.hull(gun,[[-.43,.05,.05],[-.34,.25,.25],[-.18,.398,.398],[.12,.405,.405],[.31,.30,.30],[.397,.14,.14],[.415,.03,.03]],.84,16);
  for(const [y,N,off] of [[.27,5,0],[-.13,7,.34],[-.36,3,.34]]){
    const r=Math.sqrt(.405*.405-y*y);
    for(let j=0;j<N;j++){
      const q=j*2*Math.PI/N+off,v=[r*Math.cos(q),y,r*Math.sin(q)],mul=t=>v.map(k=>k*t);
      a.tube(steel,mul(.87),mul(1.02),.075,.062,8);a.tube(black,mul(1.01),mul(1.49),.075,.008,7);
    }
  }
}
function chain(a){
  // One hollow elongated link. The native animator alternates its roll through 90°.
  const rx=.040,rz=.074,round=.016,N=12,M=6;
  const g=[];for(let i=0;i<=M;i++)g.push(i/M*Math.PI*2);
  a.skin(steel,g,N,(v,u)=>{const t=u*Math.PI*2;
    return [(rx+round*Math.cos(v))*Math.cos(t),round*Math.sin(v),(rz+round*Math.cos(v))*Math.sin(t)];},true,true);
}

export function federationGear(T,id,part){
  if(id!=='gundam')return null;
  let store=cache.get(T);if(!store)cache.set(T,store=new Map());
  if(store.has(part))return store.get(part);
  const a=casting(T,1);
  switch(part){
    case 'rifle':rifle(a);break;
    case 'hilt':hilt(a);break;
    case 'bazooka':launcher(a);break;
    case 'javelin':javelin(a);break;
    case 'ball':hammer(a);break;
    case 'grip':bore(a,gun,-.22,.25,.056,.065);bore(a,bronze,.21,.29,.075,.072);break;
    case 'link':chain(a);break;
    default:return null;
  }
  const geom=a.end();store.set(part,geom);return geom;
}
