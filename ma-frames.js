// Smooth sectional master forms for the three 0079 mobile armors, moving along +Z.
export function buildMaFrames(T,kit) {
  const {group,add,orb,tube,shell,plate,batch,girder,trace,bullseye,exhaust}=kit;
  const dark=0x242530,steel=0x676b77,black=0x151c25,tau=Math.PI*2;
  const vec=a=>new T.Vector3(...a);
  function surface(parent,color,U,V,fn,texture=true) {
    const positions=[],uv=[],indices=[];
    for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
      positions.push(...fn(i/U,j/V));uv.push(i/U*1.7,j/V*.8);
    }
    for(let j=0;j<V;j++)for(let i=0;i<U;i++){
      const k=j*(U+1)+i;indices.push(k,k+1,k+U+1,k+1,k+U+2,k+U+1);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
    geo.userData.armorUV=texture;return add(parent,geo,color);
  }
  // Stations follow the craft from stern to bow. Their offsets allow the width,
  // camber, and thickness to change independently along its length.
  function stations(parent,color,rows,power=2,arc=[0,tau]) {
    const p=2/power,trig=x=>Math.sign(x)*Math.abs(x)**p;
    return surface(parent,color,36,rows.length-1,(u,v)=>{
      const [z,x,y,w,h]=rows[Math.round(v*(rows.length-1))],a=arc[0]+(arc[1]-arc[0])*u;
      return [x+w*trig(Math.cos(a)),y+h*trig(Math.sin(a)),z];
    });
  }
  function axial(parent,c,a,b,r,profile) {
    const axis=vec(b).sub(vec(a)),len=axis.length();
    const geo=shell(profile.map(([p,w,h])=>[p*len,w*r,(h??w)*r]),2.1,0,tau,32);
    const m=add(parent,geo,c,a);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  }
  function blade(parent,rows,c,edge,vertical=false){
    const ring=r=>vertical?[[r[0],r[1]-r[3],r[2]],[r[0]+r[4],r[1],r[2]],[r[0],r[1]+r[3],r[2]],[r[0]-r[4],r[1],r[2]]]:
      [[r[0]-r[3],r[1],r[2]],[r[0],r[1]+r[4],r[2]],[r[0]+r[3],r[1],r[2]],[r[0],r[1]-r[4],r[2]]];
    for(let k=0;k<4;k++)surface(parent,k===1||k===2?edge:c,1,rows.length-1,(u,v)=>{
      const section=ring(rows[Math.round(v*(rows.length-1))]);return section[(k+u)%4];
    },false);
  }
  function finish(root,hip,height){
    batch(root);const b=new T.Box3().setFromObject(root,true);hip.position.y-=b.min.y;
    root.scale.setScalar(height/(b.max.y-b.min.y));root.userData.height=height;return root;
  }

  function bigZam() {
    const root=group('MA-08 Big Zam'),hip=group('Hip',root,[0,6.9,0]),chest=group('Chest',hip,[0,1.15,0]),head=group('Head',chest,[0,3.03,.04]);
    const green=0x4c885f,shadow=0x345d49,olive=0x526449,light=0x629369,alloy=0x5a5363;
    // The oval hull curls upward at the two aft quarter points and remains flat
    // along the forward artillery gallery, as on the 1/550 physical kit.
    const section=(a,r,y,wing=0)=>{
      const sx=Math.sin(a),cz=Math.cos(a),swept=Math.exp(-((Math.abs(Math.acos(cz))-1.98)**2)/.12);
      return [sx*5.65*r+Math.sign(sx)*wing*swept*.55,y+wing*(swept*1.65+Math.abs(sx)*.27),
        cz*(cz>0?3.63:3.87)*r-wing*swept*.39];
    };
    function mantle(rows,col,lo=0,hi=tau){
      surface(chest,col,64,rows.length-1,(u,v)=>{
        const [y,r,w=0]=rows[Math.round(v*(rows.length-1))];return section(lo+(hi-lo)*u,r,y,w);
      });
    }
    mantle([[-1.01,.39],[-.83,.58],[-.36,.75],[-.07,.85],[.12,.95],[.25,1],[.34,1.008],[.40,.985]],shadow);
    mantle([[.37,.98],[.44,.966],[.47,.948]],light);
    mantle([[.43,.944],[.53,.916],[1.15,.923],[1.24,.946]],0x283e36);
    for(let i=1;i<26;i++){
      const a=tau*i/26,dir=vec([Math.sin(a)*.73,.03,Math.cos(a)]).normalize(),p=vec(section(a,.946,.84)),at=k=>p.clone().addScaledVector(dir,k).toArray();
      axial(chest,0x464849,at(-.19),at(.11),.23,[[0,.9],[.34,1],[.74,.99],[1,.83]]);
      tube(chest,0x172825,at(.109),at(.116),.154);tube(chest,0x6b5451,at(.116),at(.12),.075);
    }
    const dome=[[1.18,.947,.12],[1.21,.984,.19],[1.30,1.018,.33],[1.42,1.024,.52],[1.61,.998,.71],[1.92,.931,.77],[2.25,.831,.60],[2.56,.697,.34],[2.83,.507,.13],[2.99,.323,0],[3.02,.14,0]];
    for(const s of [-1,1]){
      mantle(dome,green,s<0?Math.PI+.008:.008,s<0?tau-.008:Math.PI-.008);
      surface(chest,0x293637,30,4,(u,v)=>{
        const a=s*(1.48+.92*u),fade=Math.sin(Math.PI*u)**1.25;
        const p=section(a,1.018-.019*v,1.42,.59+.38*v);
        p[0]+=s*fade*.48*v;p[1]+=fade*(.4+.97*v);p[2]-=fade*.40*v;return p;
      },false);
      // Raised horseshoe-shaped shoulder armor has its own double edge; it dives
      // into the two cheeks forward of the command dome, then sweeps aft.
      const rail=(u,v)=>{
        const a=s*(.16+1.81*u),end=Math.sin(Math.PI*u)**.48;
        const r=.465+.455*u+.052*v*end;
        let j=4;while(j<dome.length-2&&dome[j+1][1]>r)j++;
        const t=(dome[j][1]-r)/(dome[j][1]-dome[j+1][1]),w=T.MathUtils.lerp(dome[j][2],dome[j+1][2],t);
        const y=T.MathUtils.lerp(dome[j][0],dome[j+1][0],t)+.034+.12*end*Math.sin(v*Math.PI*.79);
        return section(a,r,y,w);
      };
      surface(chest,0x3c6f51,30,3,rail);
      const shoulder=[];for(let n=0;n<=20;n++)shoulder.push(rail(n/20,.94));
      trace(chest,0x709873,shoulder,.043);
      // A second rail defines the rolled lower lip above the flank battery.
      const lip=[];for(let n=0;n<=19;n++)lip.push(section(s*(.21+n*.119),1.017,1.404,.59));
      trace(chest,0x638c69,lip,.060);
      for(let q=0;q<3;q++){const a=s*(.75+q*.076);orb(chest,0x293e32,section(a,.963,1.98,.72),[.06,.046,.08]);}
      const cheek=group('Housing scalloped window',chest,[s*3.28,1.91,2.78]);cheek.rotation.y=s*.55;cheek.rotation.x=-.28;
      orb(cheek,shadow,[0,0,0],[.86,.44,.20]);orb(cheek,black,[0,.035,.09],[.74,.31,.18]);
      orb(cheek,0x71656a,[0,-.13,.22],[.38,.16,.09]);
      for(let i=0;i<4;i++)orb(chest,0x293f34,section(s*(.41+i*.14),1,1.56,.50),[.074,.067,.061]);
      axial(head,0x496e49,[s*.85,.98,.10],[s*1.56,2.78,-.73],.13,[[0,1],[.15,.93],[.68,.40],[1,.02]]);
      const nozzle=[s*.87,-1.52,-.74];
      axial(chest,olive,[s*.69,-.61,-.53],nozzle,.54,[[0,.92],[.21,1.03],[.41,.91],[.83,.73],[1,.82]]);
      exhaust(chest,nozzle,[s*.04,-.98,-.13],.42,.63);
      plate(chest,green,[[s*.50,1.70,3.62],[s*1.29,1.95,3.39],[s*2.09,1.79,3.30],[s*2.28,1.52,3.29],[s*.67,1.33,3.66]],.18,[0,.33,1]);
      plate(chest,green,[[s*.58,.39,3.48],[s*1.44,.51,3.56],[s*2.51,.53,3.23],[s*2.18,.12,3.13],[s*.74,-.04,3.28]],.17,[0,-.30,1]);
    }
    add(head,shell([[-.21,1.90,1.62],[.01,2.02,1.67],[.39,1.91,1.59],[.68,1.64,1.38],[.94,1.27,1.02],[1.09,.62,.54],[1.11,.08,.08]],2.85),green);
    add(head,shell([[.19,1.997,1.69],[.36,1.955,1.65],[.55,1.83,1.56]],2.72,-1.51,1.51,42),0x191f24);
    const eye=group('Eye',head,[0,.36,0]);
    orb(eye,0xf4437f,[0,0,1.66],[.216,.117,.074],undefined,2);orb(eye,0xffc7d9,[0,.02,1.715],[.09,.061,.034],undefined,2);
    for(let s of [-1,1])girder(head,light,[0,.11,1.75],[s*1.15,.22,1.52],.076,.058);
    axial(chest,shadow,[0,.97,3.10],[0,.97,4.10],.86,[[0,.87],[.15,1],[.60,1],[.78,.95],[.95,.99],[1,.97]]);
    axial(chest,0x587b5c,[0,.97,4.06],[0,.97,4.18],.83,[[0,1],[.18,1],[1,.86]]);
    tube(chest,0x2b272f,[0,.97,4.15],[0,.97,4.18],.673);tube(chest,0x5c3c4f,[0,.97,4.183],[0,.97,4.19],.46);tube(chest,0x302634,[0,.97,4.19],[0,.97,4.195],.29);
    group('Muzzle',chest,[0,.97,4.22]);
    for(const [key,s] of [['R',-1],['L',1]]){
      const thigh=group('Thigh'+key,hip,[s*2.14,0,-.15]),k=[s*.69,-3.25,.95],shin=group('Shin'+key,thigh,k),foot=group('Foot'+key,shin,[s*.48,-3.38,-.55]);
      orb(thigh,0x424f43,[0,0,0],[.93,.85,.91]);
      axial(thigh,olive,[0,-.10,0],k,1,[[0,.63],[.1,.82],[.30,.87],[.54,.75],[.82,.49],[.95,.48],[1,.43]]);
      axial(thigh,0x687258,[s*.11,-.38,.41],[s*.58,-2.76,1.20],.76,[[0,.35],[.14,.82],[.43,.87],[.85,.48],[1,.15]]);
      // Tapered armor above and below the transverse knee hinge.
      axial(thigh,olive,[s*.49,-2.63,.80],[s*.67,-3.04,.91],.75,[[0,.85],[.14,1],[.32,1.05],[.82,.96],[1,.82]]);
      tube(shin,dark,[-.76,0,0],[.76,0,0],.57);tube(shin,alloy,[s*.68,0,0],[s*.83,0,0],.43);
      axial(shin,alloy,[0,-.64,.52],[0,.98,.72],.67,[[0,.24],[.22,.79],[.49,.83],[.75,.52],[1,.04]]);
      axial(shin,olive,[0,-.19,-.13],[s*.48,-2.99,-.55],.77,[[0,.69],[.17,.90],[.37,1],[.58,.89],[.82,.71],[1,.86]]);
      axial(shin,0x64705a,[s*.26,-1.24,-.65],[s*.48,-2.96,-.76],.73,[[0,.33],[.17,.92],[.40,.99],[.75,.92],[1,.75]]);
      axial(shin,0x404d3f,[s*.41,-2.75,-.58],[s*.48,-3.24,-.59],.75,[[0,.87],[.21,1.10],[.39,1.10],[.64,.95],[.90,.94],[1,.79]]);
      for(let i of [-1,1]){
        tube(shin,0x505450,[i*.49,-.39,-.41],[s*.28+i*.47,-1.85,-.86],.113);
        tube(shin,steel,[s*.28+i*.47,-1.85,-.86],[s*.42+i*.42,-2.80,-.87],.072,1);
      }
      orb(foot,0x526348,[0,-.03,0],[.80,.57,.91]);
      for(const a of [-.70,.70,Math.PI]){
        const g=group('Housing talon',foot);g.rotation.y=a;g.scale.set(1.48,1.05,1.10);
        axial(g,0x61704f,[0,-.05,.28],[0,-.30,1.06],.36,[[0,.92],[.38,1],[.7,.89],[1,.67]]);
        orb(g,0x3f4241,[0,-.30,1.0],[.27,.24,.25]);
        blade(g,[[0,-.3,.96,.26,.19],[0,-.30,1.26,.27,.23],[0,-.44,1.72,.19,.17],[0,-.67,2.19,.10,.085],[0,-.89,2.64,.003,.008]],0x5f5769,0x81727c);
      }
      if(s<0)group('MeleeSocket',foot,[0,-.84,2.47]);
    }
    return finish(root,hip,59.6);
  }

  function brauBro() {
    const root=group('MAN-03 Braw Bro'),hip=group('Hip',root),chest=group('Chest',hip),head=group('Head',chest);
    const shellGray=0xa3acbd,belly=0x868ea6,gray=0x919db1,purple=0x735794,deep=0x483e62;
    // Stern pairs flank the independently removable violet command spine. Each
    // gray hull half has a straight internal bulkhead and a pointed split prow.
    const sections=[[-4.75,1.63,.10,1.49,1.57],[-4.50,1.71,.12,1.60,1.65],
      [-3.47,1.89,.13,1.76,1.63],[-2.18,2.07,.16,1.86,1.64],[-.35,2.18,.20,1.82,1.62],
      [1.45,2.08,.22,1.62,1.48],[2.96,1.87,.18,1.32,1.20],[4.12,1.50,.17,.94,.88],
      [4.97,1.02,.16,.56,.57],[5.60,.65,.18,.25,.32],[5.93,.43,.20,.035,.065]];
    function sideBody(s) {
      // Photographs of the old kit show four independently cylindrical stern
      // exhausts, two on each side. The outer louver edge floats over its backing.
      const rows=sections.map(([z,x,y,w,h])=>[z,s*x,y,w,h]);
      stations(chest,shellGray,rows,2.33,[.33,Math.PI-.33]);
      const inner=sections.map(([z,x,y,w,h])=>[z,s*x,y,w*.96,h*.65]);
      stations(chest,0x635769,inner,2.33);
      const points=(i,yy,offset)=>{const [z,x,y,w,h]=sections[i];return [s*(x+w*.965+offset),y+yy*h,z];};
      // Deep chevron heat-exchanger throats open on the outer sides only.
      const bank=sections.slice(0,9);
      for(let j=0;j<bank.length-1;j++){
        const a=points(j,.32,0),b=points(j+1,.32,0),c=points(j+1,-.36,0),d=points(j,-.36,0);
        plate(chest,0x5c4650,[a,b,c,d],.12,[s,0,0]);
      }
      for(let j=0;j<13;j++){
        const z=-3.93+j*.62;
        let i=0;while(i<sections.length-2&&sections[i+1][0]<z)i++;
        const t=(z-sections[i][0])/(sections[i+1][0]-sections[i][0]),lerp=(v,k)=>T.MathUtils.lerp(sections[i][k],sections[i+1][k],v);
        const x=lerp(t,1)+1.012*lerp(t,3)+.11,h=lerp(t,4),y=lerp(t,2);
        plate(chest,j%3===0?0xc87959:0xd88b65,[[s*x,y+.385*h,z+.23],[s*x,y+.37*h,z+.02],
          [s*(x+.035),y,z-.28],[s*x,y-.42*h,z+.03],[s*x,y-.42*h,z+.23],[s*(x+.065),y,z-.07]],.04,[s,0,0]);
      }
      for(let j=2;j<8;j+=2){
        const [z,x,y,w,h]=sections[j],seam=[];
        for(let n=1;n<14;n++){const a=n*Math.PI/15;seam.push([s*(x+w*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.86),y+h*Math.sin(a)**.86+.018,z+.08*Math.sin(a)]);}
        trace(chest,0x798296,seam,.020);
      }
      // Top deck access hatches and intake grilles are flush with the cambered casting.
      const deck=(z,a,lift=0)=>{
        let j=0;while(j<sections.length-2&&sections[j+1][0]<z)j++;
        const t=(z-sections[j][0])/(sections[j+1][0]-sections[j][0]),m=k=>T.MathUtils.lerp(sections[j][k],sections[j+1][k],t);
        return [s*(m(1)+m(3)*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.858),
          m(2)+m(4)*Math.sin(a)**.858+lift,z];
      };
      for(const [z,an,size] of [[-3.18,1.26,.52],[-1.93,1.83,.57],[-.52,1.26,.61],[.63,1.82,.69],[2.09,1.36,.48],[3.40,1.35,.39]]){
        const outline=[[-.20,-.60],[.16,-.60],[.23,-.43],[.23,.44],[.15,.60],[-.20,.60],[-.25,.45],[-.25,-.43],[-.20,-.60]];
        trace(chest,0x707c90,outline.map(([a,t])=>deck(z+t*size,an+a,.020)),.018);
        for(let n=0;n<3;n++)trace(chest,0x788498,[deck(z+.09*n-.10,an-.14,.028),deck(z+.09*n-.10,an+.12,.028)],.025);
      }
      for(let j=2;j<8;j++){
        const [z,x,y,w,h]=sections[j];tube(chest,0x444957,[s*(x+w*.986),y+.38*h,z],[s*(x+w*1.008),y+.38*h,z],.064);
      }
    }
    for(const s of [-1,1]){
      sideBody(s); // Lower croissant in a separate draw shares the same real inter-hull gap.
      stations(chest,belly,sections.map(([z,x,y,w,h])=>[z,s*x,y-.17,w,h*.88]),2.33,[Math.PI+.31,tau-.31]);
      for(const up of [-1,1]){
        const x=s*1.79,y=up*.99,z=-4.3;
        axial(chest,gray,[x,y,z+.88],[x,y,z-2.14],.99,[[0,.82],[.12,.96],[.21,1.02],[.76,1],[.92,1.04],[1,1.02]]);
        axial(chest,0x707f99,[x,y,z-1.99],[x,y,z-2.27],1.02,[[0,1],[.3,1.035],[.89,1.035],[1,.965]]);
        exhaust(chest,[x,y,z-2.26],[0,0,-1],.94,1.08);
        for(let f=0;f<8;f++){const a=f*tau/8;orb(chest,0x525d74,[x+.992*Math.cos(a),y+.992*Math.sin(a),z-2.13],[.045,.044,.042]);}
      }
    }
    stations(chest,purple,[[-5.95,0,0,.09,.15],[-5.20,0,0,1.15,1.12],[-3.35,0,0,1.04,1.57],
      [-.43,0,.08,.67,1.75],[2.5,0,.11,.48,1.13],[4.47,0,.14,.31,.64],[6.76,0,.12,.02,.025]],2.08);
    exhaust(chest,[0,0,-5.47],[0,0,-1],.89,1.02);
    plate(head,0x665481,[[-.19,.52,4.85],[0,.60,4.99],[.19,.52,4.85],[.13,.62,4.23],[-.13,.62,4.23]],.09);
    orb(head,0xe3a763,[0,.643,4.43],[.091,.044,.21],undefined,2);
    for(let i=0;i<4;i++){
      const upper=i===0,lower=i===1,side=i===2?-1:i===3?1:0;
      const a=side?[side*2.62,-.56,1.17]:[0,upper?1.0:-1.02,-.54];
      const b=side?[side*3.97,-3.68,2.14]:[0,upper?5.98:-5.43,.25];
      const color=side?gray:purple,arm=group('Pylon'+i,chest,a);
      // The tall vertical dorsal and ventral pylons have a thin leading foil, a
      // heavy swept root and a collar which remains behind when a pod deploys.
      const axis=vec(b).normalize(),len=vec(b).length(),frame=group('Housing remote pylon',arm);
      frame.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);
      add(frame,shell([[0,.68,1.06],[.12*len,.76,1.23],[.27*len,.68,1.06],[.70*len,.37,.55],[.87*len,.32,.44],[len,.29,.40]],3.4,0,tau,24),color);
      for(const k of [-1,1])girder(frame,side?0x68758b:deep,[k*.42,.51,.66],[k*.25,len*.83,.37],.046,.052);
      tube(frame,dark,[0,len*.92,0],[0,len*.988,0],.34);
      const pod=group('GunPod'+i,arm,b);
      stations(pod,side?belly:0x80749c,[[-1.12,0,0,.39,.33],[-1.02,0,0,.66,.44],[-.39,0,.04,.77,.53],[.49,0,.07,.71,.56],[.83,0,.07,.57,.45],[.91,0,.07,.45,.38]],3.6);
      for(const s of [-1,1]){
        plate(pod,side?0x9aa5b9:0x9082a8,[[s*.47,.44,.61],[s*.68,.43,.39],[s*.77,.11,-.65],[s*.55,-.25,-.97],[s*.44,-.04,-.55]],.07,[s,.22,0]);
      }
      for(const x of (side?[0]:[-.27,.27])){
        axial(pod,0x80a8a2,[x,.07,.72],[x,.07,1.67],.27,[[0,1],[.17,1.13],[.48,1.01],[.74,.72],[1,.19]]);
        tube(pod,0x405b60,[x,.07,1.66],[x,.07,1.677],.055);
        if((upper&&x<0)||i===3)group(upper?'Muzzle':'MeleeSocket',pod,[x,.07,1.69]);
      }
    }
    const ready=finish(root,hip,60.2);
    // The physical 1/550 hull measures a little longer than the dorsal-to-ventral span.
    ready.scale.z*=62.4/(new T.Box3().setFromObject(ready,true).getSize(new T.Vector3()).z);
    return ready;
  }

  function zakrello() {
    const root=group('MA-04X Zakrello'),hip=group('Hip',root),chest=group('Chest',hip),head=group('Head',chest);
    const gold=0xd9a22d,yellow=0xeab93e,ochre=0x9c682c,bronze=0xae7030,red=0x723342;
    // The helmet overhangs an actual hollow box jaw. The upper half has a
    // trapezoidal cross section with a central ridge ending in a low hooked beak.
    const skull=[[-3.12,0,.91,1.87,1.02],[-2.91,0,.96,2.12,1.19],[-2.10,0,1.00,2.31,1.55],
      [-1.00,0,.99,2.41,1.72],[-.01,0,.95,2.38,1.66],[1.06,0,.88,2.24,1.46],
      [1.82,0,.80,1.96,1.13],[2.37,0,.71,1.38,.76],[2.78,0,.65,.66,.44],[2.99,0,.55,.10,.09]];
    stations(head,gold,skull,2.64,[.02,Math.PI-.02]);
    const face=(s,x,y,off=0)=>[s*x,y,2.73-.29*x*x+.062*y+off];
    for(const s of [-1,1]){
      const flank=skull.map(([z,x,y,w,h])=>[z,0,y,w,h*.74]);
      stations(head,0xcd952f,flank,2.64,s===1?[-.49,.028]:[Math.PI-.028,Math.PI+.49]);
      // Recessed lower window and tall violet eyebrow rise obliquely toward the shoulder.
      const shape=(c,arr,d,off)=>plate(head,c,arr.map(([x,y])=>face(s,x,y,off)),d,[s*.30,0,.95]);
      shape(yellow,[[.02,.54],[.28,1.12],[.69,1.87],[1.51,2.31],[1.97,2.11],[2.15,1.46],[1.98,.70],[1.60,.35],[.55,.23]],.24,.03);
      shape(0x69494b,[[.16,.66],[.36,1.34],[.78,1.93],[1.48,2.18],[1.76,2.09],[1.38,1.45],[.81,.92],[.28,.61]],.086,.20);
      shape(0x594b94,[[.28,.76],[.47,1.35],[.87,1.83],[1.48,2.06],[1.57,2.02],[1.28,1.53],[.78,1.02]],.070,.262);
      shape(0x473844,[[.24,.48],[.79,.64],[1.69,.92],[1.63,.56],[1.23,.19],[.58,.17]],.073,.222);
      shape(0x48b5be,[[.44,.43],[.85,.52],[1.46,.73],[1.32,.47],[.99,.31],[.64,.24]],.044,.300);
      shape(0x9fe5d6,[[.54,.42],[1.26,.59],[.82,.42]],.01,.342);
      trace(head,0xebc863,[[s*.09,.65,2.93],[s*.07,1.00,2.67],[s*.13,1.54,2.20],[s*.23,2.04,1.64],[s*.27,2.38,.89]],.034);
      const top=group('Housing inspection cap',head,[s*1.05,2.36,-1.66]);top.rotation.z=-s*.19;
      tube(top,ochre,[0,-.14,0],[0,.06,0],.55);orb(top,red,[0,.05,0],[.50,.29,.51]);
      // Flat sides of the mouth open at the front. The side missile launchers
      // face across the flanks; in the original armor they are not forward jet pods.
      stations(head,gold,[[-2.83,s*1.87,-.15,.24,.81],[-2.0,s*2.02,-.16,.31,1.00],
        [-.20,s*2.05,-.27,.39,1.17],[1.21,s*1.97,-.42,.42,1.11],[2.03,s*1.67,-.42,.28,.98],[2.37,s*1.43,-.37,.16,.83]],3.62);
      const side=group('Housing flank missile ports',head,[s*2.26,-.137,.13]);side.rotation.y=s*Math.PI/2;
      plate(side,ochre,[[-.48,-.67,0],[.49,-.67,0],[.50,.56,0],[.28,.73,0],[-.47,.62,0]],.11,[0,0,1]);
      for(const x of [-.21,.20])for(const y of [-.36,.19])bullseye(side,[x,y,.16],[0,0,1],.172,0x804744);
    }
    stations(head,0x5f3b41,[[-3.0,0,-.20,1.70,1.18],[-2.0,0,-.23,1.78,1.22],[.69,0,-.23,1.61,1.07],[.90,0,-.23,1.49,1.00]],4.35);
    plate(head,0x302935,[[-1.6,.59,1.02],[1.6,.59,1.02],[1.43,-1.05,.99],[-1.43,-1.05,.99]],.025,[0,0,1]);
    stations(head,gold,[[-2.85,0,-1.00,1.64,.23],[-1.9,0,-1.24,1.96,.33],[.61,0,-1.35,1.91,.31],
      [1.73,0,-1.36,1.71,.25],[2.15,0,-1.21,1.44,.17],[2.38,0,-1.13,1.22,.055]],3.31);
    plate(head,0x743f43,[[-1.35,-1.22,2.20],[-1.61,-1.18,1.49],[-1.45,-1.01,1.04],
      [1.45,-1.01,1.04],[1.61,-1.18,1.49],[1.35,-1.22,2.20]],.065);
    for(const side of [-1,1])trace(head,0x995d4e,[[side*1.42,-1.15,2.14],[side*1.54,-1.12,1.73],[side*1.51,-1.05,1.29]],.053);
    for(let s of [-1,1]){
      // Twin tapered upper tusks sit high on the jaw rim and are visible in profile.
      axial(head,0xf1dfb1,[s*1.31,.50,2.39],[s*1.14,-.51,2.65],.228,[[0,.96],[.11,1],[.39,.82],[.76,.37],[1,.035]]);
      axial(head,0xece1b6,[s*1.28,-1.22,2.16],[s*1.36,-.73,2.32],.113,[[0,1],[.34,.76],[1,.032]]);
      for(let z of [1.10,1.38,1.66])girder(head,0x95614f,[s*1.64,-.76,z],[s*1.56,-.20,z+.20],.06,.068);
    }
    axial(head,red,[0,-.36,1],[0,-.36,1.80],.46,[[0,.80],[.17,1],[.35,1],[.45,.77],[.72,.75],[.86,.99],[1,1]]);
    bullseye(head,[0,-.36,1.80],[0,0,1],.43,0xc97952);group('Muzzle',head,[0,-.36,1.88]);
    // The two long ochre engine drums hang below and behind the hull on ribbed
    // pylons. The dark forward ends are featureless pressure caps, while each
    // aft opening contains three exhausts arranged in a triangle.
    for(const [key,s] of [['R',-1],['L',1]]){
      const x=s*2.32;
      axial(chest,bronze,[s*1.66,-.62,-1.75],[x,-1.56,-2.53],.39,[[0,.9],[.15,1],[.35,.88],[.83,.69],[1,.84]]);
      for(let j=0;j<6;j++)tube(chest,ochre,[s*(1.73+j*.079),-.70-j*.114,-1.87-j*.094],[s*(1.74+j*.079),-.73-j*.114,-1.89-j*.094],.39-j*.012);
      const y=-1.72;
      axial(chest,bronze,[x,y,-5.51],[x,y,.98],1.03,[[0,1],[.026,1.025],[.075,1.02],[.082,.95],[.34,.95],[.36,1.005],
        [.38,1.005],[.40,.95],[.67,.94],[.68,.99],[.72,.99],[.73,.945],[.90,.91],[.97,.88],[1,.83]]);
      axial(chest,0x8a562c,[x,y,.84],[x,y,1.05],.90,[[0,.90],[.3,1],[.72,1],[1,.93]]);
      orb(chest,0x783449,[x,y,1.04],[.78,.78,.125]);
      tube(chest,0x573c38,[x,y,-5.55],[x,y,-5.52],.875);
      for(const a of [.50*Math.PI,1.167*Math.PI,1.833*Math.PI])exhaust(chest,[x+.435*Math.cos(a),y+.435*Math.sin(a),-5.57],[0,0,-1],.39,.63);
      const arm=group('ScytheArm'+key,chest,[s*2.32,.83,-.41]);
      tube(arm,ochre,[-.56,0,0],[.56,0,0],.73);tube(arm,yellow,[s*.46,0,0],[s*.65,0,0],.67);
      orb(arm,gold,[s*.76,-.02,.02],[.72,.70,.78]);orb(arm,yellow,[s*.83,.09,.04],[.66,.61,.70]);
      // Personal markings of the MA-04X test pilot sit on the arm domes.
      plate(arm,0xbb6596,[[s*1.43,.13,.17],[s*1.43,.21,.02],[s*1.453,.10,-.12],[s*1.47,-.08,.018]],.018,[s,0,0]);
      for(const k of [-1,1]) {
        trace(arm,0xbe872e,[[s*.42,.46,k*.38],[s*.67,.61,k*.31],[s*.98,.57,k*.34],[s*1.25,.36,k*.38]],.032);
      }
      plate(arm,gold,[[s*.47,.42,.53],[s*.93,.44,.69],[s*1.30,.27,.44],[s*1.24,-.10,.50],
        [s*.70,-.24,.55],[s*.44,-.02,.53]],.075,[s*.27,.16,1]);
      const elbow=[s*1.33,-.98,.02];
      axial(arm,gold,[s*.54,-.14,.02],elbow,.44,[[0,.74],[.2,.95],[.60,.95],[.80,.69],[1,.52]]);
      tube(arm,ochre,[elbow[0]-s*.29,elbow[1],elbow[2]],[elbow[0]+s*.25,elbow[1],elbow[2]],.37);
      const fore=group('ScytheFore'+key,arm,elbow),wrist=[s*.20,-.63,1.03];
      axial(fore,yellow,[0,0,0],wrist,.39,[[0,.77],[.17,1],[.54,.85],[.78,.70],[1,.48]]);
      const sickle=group('Scythe'+key,fore,wrist);
      tube(sickle,ochre,[-.23,0,0],[.23,0,0],.30);tube(sickle,gold,[s*.19,0,0],[s*.255,0,0],.254);
      const path=[[0,-.02,.03,.25,.13],[s*.05,-.17,.48,.38,.13],[s*.12,-.41,.96,.39,.11],
        [s*.18,-.76,1.41,.34,.088],[s*.22,-1.23,1.82,.26,.066],[s*.22,-1.78,2.15,.18,.042],[s*.15,-2.38,2.36,.065,.025],[s*.08,-2.86,2.42,.005,.006]];
      blade(sickle,path,0x508d9d,0xb0d4d4,true);
      // Cant the broad blade faces outward; both cutting planes stay visible in a frontal pass.
      sickle.rotation.y=s*.44;sickle.rotation.z=-s*.16;
      if(s<0)group('MeleeSocket',sickle,path.at(-1).slice(0,3));
    }
    // A continuous stern bulkhead closes the open end of both shell skins.
    // The actual kit has a four-port panel above the engine-bearing crossbeam.
    stations(head,gold,[[-3.26,0,.74,.04,.04],[-3.23,0,.74,1.55,.91],[-3.15,0,.74,1.85,1.06],[-3.04,0,.77,1.95,1.13]],3.17);
    stations(head,ochre,[[-3.18,0,-.42,.04,.04],[-3.15,0,-.42,1.54,.53],[-3.06,0,-.40,1.72,.65],[-2.87,0,-.36,1.82,.69]],3.45);
    plate(head,0xb98628,[[-1.69,.61,-3.245],[-1.46,.18,-3.27],[1.46,.18,-3.27],[1.69,.61,-3.245],[1.45,.96,-3.24],[-1.45,.96,-3.24]],.078,[0,0,-1]);
    for(const x of [-1.13,-.38,.38,1.13])bullseye(head,[x,.55,-3.326],[0,0,-1],.267,0x65424a);
    for(const s of [-1,1])trace(head,0x9c7126,[[s*1.36,1.34,-2.99],[s*1.59,1.20,-3.08],[s*1.69,1.01,-3.13]],.033);
    const ready=finish(root,hip,14);
    ready.scale.z*=25/(new T.Box3().setFromObject(ready,true).getSize(new T.Vector3()).z);
    return ready;
  }
  return {bigZam,brauBro,zakrello};
}
