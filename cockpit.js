// Camera-local monitor housings and the forward instrument pedestal of the RX-78.
export function createCockpit(T, camera) {
  const cabin = new T.Group();
  cabin.name = 'RX-78 panoramic monitor bay';
  cabin.visible = false;
  camera.add(cabin);

  const positions = [], colors = [], normals = [];
  const a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3();
  const color = new T.Color();
  function face(points, tint) {
    color.set(tint);
    a.fromArray(points[0]); b.fromArray(points[1]).sub(a);
    n.fromArray(points[2]).sub(a).cross(b).negate().normalize();
    for (let i = 1; i < points.length - 1; i++) {
      for (const p of [points[0], points[i], points[i+1]]) {
        positions.push(...p); normals.push(n.x,n.y,n.z); colors.push(color.r,color.g,color.b);
      }
    }
  }
  const vertex = ([x,y], depth) => [x*depth,y*depth,-depth];
  function plate(outline, depth, thickness, tint, edge = 0x374045) {
    const points = outline.map(p => new T.Vector2(...p));
    const front = outline.map(p => vertex(p,depth));
    const back = front.map(([x,y,z]) => [x,y,z-thickness]);
    for (const [i,j,k] of T.ShapeUtils.triangulateShape(points,[])) face([front[i],front[j],front[k]],tint);
    const reversed = T.ShapeUtils.isClockWise(points);
    for (let i=0;i<front.length;i++) {
      const j=(i+1)%front.length;
      face(reversed?[front[i],front[j],back[j],back[i]]:[front[j],front[i],back[i],back[j]],edge);
    }
  }
  function panel(x,y,w,h,r=.018) {
    r=Math.min(r,w/4,h/4);
    return [[x-w/2+r,y-h/2],[x+w/2-r,y-h/2],[x+w/2,y-h/2+r],[x+w/2,y+h/2-r],
      [x+w/2-r,y+h/2],[x-w/2+r,y+h/2],[x-w/2,y+h/2-r],[x-w/2,y-h/2+r]];
  }
  function strip(x1,y1,x2,y2,width,depth,tint,side) {
    const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),x=-dy/len*width/2,y=dx/len*width/2;
    plate([[x1+x,y1+y],[x2+x,y2+y],[x2-x,y2-y],[x1-x,y1-y]],depth,.033,tint,side);
  }
  const iron=0x454d51, steel=0x737c7c, trim=0x222a2e, rubber=0x12191d;
  // Overhead cowling leaves the top monitors' folded corners distinct from the sky.
  plate([[-1.08,1.12],[1.08,1.12],[1.08,.918],[.916,.919],[.818,.956],
    [.32,.956],[.296,.935],[-.296,.935],[-.32,.956],[-.818,.956],[-.916,.919],[-1.08,.918]],1.08,.078,iron,0x252d31);
  plate(panel(0,.987,.57,.066),1.044,.017,trim);
  for (let i=-4;i<=4;i++) plate(panel(i*.052,.985,.027,.008),1.038,.006,steel);
  for (const side of [-1,1]) {
    const mirror=outline=>outline.map(([x,y])=>[x*side,y]);
    function sidePlate(points,depth,w,tint,edge){plate(mirror(points),depth,w,tint,edge);}
    sidePlate([[1.08,1.06],[.964,.966],[.945,.867],[.975,.70],[.975,-.22],[.939,-.36],[.937,-.62],[1.09,-.78]],1.065,.072,iron);
    sidePlate([[.977,.73],[.996,.69],[.995,-.20],[.977,-.236]],1.040,.021,rubber);
    // Each side CRT has a raised gasket, a gray alloy rib and retaining brackets.
    strip(.811*side,.953,.889*side,-.607,.025,1.16,rubber,trim);
    strip(.809*side,.952,.887*side,-.607,.011,1.139,steel,iron);
    for(const y of [.85,.05,-.45]) {
      const x=.813+(.95-y)*.05;
      plate(panel(x*side,y,.030,.036,.006),1.124,.017,iron,steel);
      plate(panel(x*side,y,.007,.013,.002),1.112,.004,0x929892);
    }
    sidePlate([[1.07,-.42],[.965,-.393],[.892,-.479],[.831,-.550],[.701,-.595],[.629,-.69],
       [.434,-.792],[.403,-1.16],[1.09,-1.20]],.97,.115,0x424a4a,0x222a2b);
    sidePlate([[.981,-.475],[.902,-.509],[.841,-.589],[.730,-.622],[.710,-.658],[.85,-.626],[.917,-.559],[1.02,-.530]],.957,.02,steel);
    sidePlate([[.897,-.613],[.820,-.635],[.737,-.718],[.707,-.880],[.979,-.874],[1.009,-.679]],.924,.045,trim,steel);
    // The two stick grips rise from their own rubber bellows on the arm consoles.
    const rootX=.691*side;
    for (let i=0;i<4;i++) plate(panel(rootX,-.952+i*.024,.15-i*.018,.051,.015),.85-i*.008,.025,i%2?iron:rubber);
    strip(rootX,-.923,.641*side,-.751,.043,.80,steel,trim);
    sidePlate([[.607,-.731],[.631,-.701],[.666,-.717],[.684,-.752],[.689,-.825],[.664,-.86],[.63,-.843],[.611,-.79]],.774,.055,trim,iron);
    sidePlate([[.616,-.731],[.633,-.715],[.656,-.728],[.652,-.749],[.629,-.752]],.764,.007,side<0?0xa35c45:0x718481);
    for(let i=0;i<3;i++) strip(.626*side,(-.775-i*.020),.660*side,(-.781-i*.020),.008,.76,iron);
    for(let i=0;i<4;i++) {
      const x=side*(.804+i*.038),y=-.727+i*.011;
      plate(panel(x,y,.026,.064,.005),.898,.018,i===0?0x9d6046:0x737976,trim);
      plate(panel(x,y+.013,.014,.010,.002),.889,.004,0xb4b3a5);
    }
  }
  // The glare shield projects towards the pilot. The instrument face sits beneath it.
  plate([[-.75,-1.14],[.75,-1.14],[.643,-.902],[.48,-.789],[.381,-.694],[-.381,-.694],[-.48,-.789],[-.643,-.902]],.931,.088,0x394341,0x242b2c);
  plate([[-.515,-.862],[-.396,-.713],[-.366,-.688],[.366,-.688],[.396,-.713],[.515,-.862],[.464,-.831],[.35,-.745],[-.35,-.745],[-.464,-.831]],.905,.036,0x68716c,trim);
  plate([[-.46,-1.10],[-.44,-.859],[-.352,-.745],[.352,-.745],[.44,-.859],[.46,-1.10]],.899,.043,rubber,iron);
  for(const s of [-1,1]) for(const y of [-.823,-.957]) plate(panel(.400*s,y,.014,.022,.004),.88,.007,steel);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const structuralMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.29,
    emissive:0x171d1e,emissiveIntensity:.48,side:T.DoubleSide,fog:false});
  const shell = new T.Mesh(geometry,structuralMaterial); shell.name='CRT housings, stick controls and instrument panel';
  shell.frustumCulled=false; cabin.add(shell);

  const canvas=(typeof document!=='undefined' ? document.createElement('canvas') : null);
  const ctx=canvas?.getContext('2d');
  let texture;
  if(ctx){
    canvas.width=800;canvas.height=172;
    texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
    const glass=new T.Mesh(new T.PlaneGeometry(.718*.883,.199*.883),new T.MeshBasicMaterial({map:texture,toneMapped:false,fog:false}));
    glass.name='Live flight instruments';glass.position.set(0,-.861*.883,-.883);glass.frustumCulled=false;cabin.add(glass);
  }
  const limit=(value,max)=>Math.max(0,Math.min(max,Number(value)||0));
  function gauge(x,y,r,fraction,label,suffix,max){
    ctx.fillStyle='#182529';ctx.strokeStyle='#748085';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#091114';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,r-4,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<=24;i++){
      const angle=(135+i*270/24)*Math.PI/180, s=Math.sin(angle),c=Math.cos(angle),major=i%4===0;
      ctx.strokeStyle=i>20?'#db9b66':'#b7c5bd';ctx.lineWidth=major?2.2:1.2;
      ctx.beginPath();ctx.moveTo(x+(r-8)*c,y+(r-8)*s);ctx.lineTo(x+(r-(major?17:12))*c,y+(r-(major?17:12))*s);ctx.stroke();
    }
    ctx.textAlign='center';ctx.font='bold 11px monospace';ctx.fillStyle='#bac9bd';ctx.fillText(label,x,y-5);
    ctx.font='11px monospace';ctx.fillStyle='#8baca0';ctx.fillText(suffix,x,y+17);ctx.fillText('0',x-r*.42,y+r*.5);ctx.fillText(String(max),x+r*.42,y+r*.5);
    const ang=(135+270*fraction)*Math.PI/180;ctx.strokeStyle='#f1a15d';ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(x-Math.cos(ang)*7,y-Math.sin(ang)*7);ctx.lineTo(x+Math.cos(ang)*(r-16),y+Math.sin(ang)*(r-16));ctx.stroke();
    ctx.fillStyle='#c3cdc4';ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill();
  }
  function paint(speed,alt,energy,roll,advance,hp,fighter,aspect){
    // Draw in physical display coordinates so round gauges stay round in portrait and ultrawide views.
    const width=172*.718/.199*aspect;
    const compact=width<580,wide=width>800;
    ctx.setTransform(800/width,0,0,1,0,0);
    ctx.fillStyle='#182023';ctx.fillRect(0,0,width,172);
    ctx.strokeStyle='#354145';ctx.lineWidth=2;ctx.strokeRect(3,2,width-6,167);
    const dialR=Math.min(62,width*(compact?.128:.085));
    gauge(width*(compact?.146:.095),80,dialR,speed/320,'SPEED','km/h',320);
    if(!compact)gauge(width*(wide?.265:.30),80,dialR,alt/180,'ALT','m',180);
    const x=width*(compact?.50:wide?.495:.566),y=77,w=Math.min(228,width*(compact?.344:.231)),h=108;
    ctx.fillStyle='#070e0f';ctx.fillRect(x-w/2-5,y-h/2-5,w+10,h+10);
    ctx.save();ctx.beginPath();ctx.rect(x-w/2,y-h/2,w,h);ctx.clip();
    ctx.fillStyle='#12312d';ctx.fillRect(x-w/2,y-h/2,w,h);ctx.translate(x,y);ctx.rotate(-roll*.25);ctx.translate(0,advance*9);
    ctx.fillStyle='#223533';ctx.fillRect(-180,0,360,110);ctx.strokeStyle='#7daf98';ctx.lineWidth=1.5;
    for(const dy of [-36,-18,0,18,36]){const span=dy===0?110:dy%36?14:24;ctx.beginPath();ctx.moveTo(-span,dy);ctx.lineTo(span,dy);ctx.stroke();}ctx.restore();
    ctx.strokeStyle='#e3c996';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x-28,y);ctx.lineTo(x-10,y);ctx.lineTo(x-5,y+4);ctx.lineTo(x+5,y+4);ctx.lineTo(x+10,y);ctx.lineTo(x+28,y);ctx.stroke();
    ctx.fillStyle='#93a6a1';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(fighter?'FF-X7':'RX-78',x,150);
    gauge(width*(wide?.731:.857),80,dialR,energy/100,'THRUST','%',100);
    for(let i=0;wide&&i<5;i++){
      const x=width*.840,y=31+i*23;ctx.fillStyle='#0f1518';ctx.fillRect(x,y-2,width*.133,17);
      ctx.fillStyle=[hp>35?'#94bc9c':'#ed775e',energy>16?'#9bba8a':'#e5975f','#8bbbab',advance>0.1?'#e6af61':'#765f45',Math.abs(roll)>.22?'#df9963':'#765f45'][i];ctx.fillRect(x+9,y+2,12,7);
      ctx.font='bold 11px monospace';ctx.textAlign='left';ctx.fillStyle='#afbab6';ctx.fillText(['ARMOR','BUS','OPTIC','THR','YAW'][i],x+30,y+9);
    }
    texture.needsUpdate=true;
  }
  let old='';
  return {update(visible,vehicle={},info={}){
    cabin.visible=Boolean(visible);if(!cabin.visible)return;
    const height=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
    cabin.scale.set(height*camera.aspect,height,1);
    if(!ctx)return;
    const v=vehicle||{},status=info||{};
    const speed=limit(Math.round((v.speed||0)*3.6/3)*3,320),alt=limit(Math.round(v.altitude),180),energy=limit(Math.round(v.energy??100),100);
    const roll=Math.round((v.turn||0)*12)/12,advance=Math.round((v.power||0)*8)/8,hp=limit(status.hp??100,100)>35?100:15;
    const key=[speed,alt,energy,roll,advance,hp,!!status.fighter,camera.aspect].join(',');
    if(key!==old){paint(speed,alt,energy,roll,advance,hp,status.fighter,camera.aspect);old=key;}
  }};
}
