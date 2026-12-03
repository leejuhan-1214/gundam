const ink = {
  field: '#142631', outside: '#0c1c24', fieldGrid: '#203640', street: '#304651', roadEdge: '#405661',
  block: '#465b64', blockEdge: '#566970', player: '#80e2df', enemy: '#ff857d', waypoint: '#ffc076'
};
const arteries = [-470,-245,0,245,470];
const clamp = (n, a, b) => Math.max(a, Math.min(b,n));

/** A world-metre coordinate converts to north-up display space; +Z lies south. */
function viewport(canvas, actor, bound, expanded) {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;
  const w = bounds.width, h = bounds.height;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const backingW = Math.round(w*dpr), backingH = Math.round(h*dpr);
  if (canvas.width !== backingW || canvas.height !== backingH) {
    canvas.width = backingW;
    canvas.height = backingH;
  }
  const pad = expanded ? (w < 450 ? 12 : 24) : 0;
  const scale = (Math.min(w,h)-2*pad) / (expanded ? 2*bound : 290);
  const cx = expanded ? 0 : actor.x;
  const cz = expanded ? 0 : actor.z;
  return {w,h,dpr,scale,cx,cz,
    x: value => w/2+(value-cx)*scale,
    y: value => h/2+(value-cz)*scale,
    worldX: px => (px-w/2)/scale+cx,
    worldZ: py => (py-h/2)/scale+cz
  };
}

function makeChart(world) {
  const extent = world.bounds;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 1536;
  const c = sheet.getContext('2d');
  const scale = sheet.width/(extent*2);
  c.setTransform(scale,0,0,scale,sheet.width/2,sheet.height/2);
  c.fillStyle=ink.field;
  c.fillRect(-extent,-extent,extent*2,extent*2);
  c.lineWidth=.9;
  c.strokeStyle=ink.fieldGrid;
  c.beginPath();
  for(let n=-600;n<=600;n+=50) {
    c.moveTo(-extent,n);c.lineTo(extent,n);
    c.moveTo(n,-extent);c.lineTo(n,extent);
  }
  c.stroke();
  for (const value of (world.theaterId==='side7'?arteries:[])) {
    c.fillStyle=ink.roadEdge;
    c.fillRect(-extent,value-12,2*extent,24);
    c.fillRect(value-12,-extent,24,2*extent);
  }
  for (const value of (world.theaterId==='side7'?arteries:[])) {
    c.fillStyle=ink.street;
    c.fillRect(-extent,value-11,2*extent,22);
    c.fillRect(value-11,-extent,22,2*extent);
  }
  c.strokeStyle='#5c6b6e';c.lineWidth=.9;c.setLineDash([6,12]);
  c.beginPath();
  for(const n of (world.theaterId==='side7'?arteries:[])){
    c.moveTo(-extent,n);c.lineTo(extent,n);
    c.moveTo(n,-extent);c.lineTo(n,extent);
  }
  c.stroke();c.setLineDash([]);
  const fills = {building:'#485d67', power:'#5c5d58', garden:'#34514c', cargo:'#586162', harbour:'#415965', warehouse:'#506170', crane:'#736955'};
  for(const b of world.mapFootprints || []) {
    const left=b.x-b.w/2, top=b.z-b.d/2;
    c.fillStyle=fills[b.kind] || ink.block;
    c.fillRect(left,top,b.w,b.d);
    if(b.w>9 && b.d>9) {
      c.strokeStyle=ink.blockEdge;c.lineWidth=1.4;
      c.strokeRect(left+.7,top+.7,b.w-1.4,b.d-1.4);
    }
  }
  c.fillStyle='#9c8053';
  if(world.theaterId==='side7')c.fillRect(-9,-24,18,30);
  return sheet;
}

function fitLabel(ctx, name, x, y, w) {
  const width = ctx.measureText(name).width;
  const x0 = clamp(x-width/2,3,w-width-3);
  ctx.fillStyle='rgba(10,25,32,.9)'; ctx.fillRect(x0-3,y-9,width+6,15);
  ctx.fillStyle='#d9e6e8'; ctx.fillText(name,x0,y+2);
}
function diamond(c,x,y,r) {
  c.beginPath(); c.moveTo(x,y-r); c.lineTo(x+r,y); c.lineTo(x,y+r); c.lineTo(x-r,y); c.closePath();
}

export function createMaps(world, minimapCanvas, largeCanvas) {
  let chart=makeChart(world),extent=world.bounds;
  const info=document.getElementById('map-nav-info'), distance=document.getElementById('waypoint-distance');
  const clear=document.getElementById('clear-waypoint');
  let waypoint=null,keyboardMarker=null,arrived=false,lastDraw=-Infinity,lastState=null,lastFrame=null;
  function clearWaypoint() {
    waypoint=null;arrived=false;keyboardMarker=null;lastDraw=-Infinity;
    if(clear)clear.disabled=true;
    if(info)info.textContent='지도를 눌러 목적지를 지정하세요.';
    if(distance)distance.hidden=true;
  }
  function setWaypoint(x,z) {
    // Ground destinations remain reachable even when the operator taps a rooftop.
    x=clamp(x,-extent+4,extent-4);z=clamp(z,-extent+4,extent-4);
    const blocked=(a,b)=>world.blocks?.(a,b,2,world.heightAt?.(a,b)||0);
    if(blocked(x,z)){
      let nearest=null;
      for(let radius=3;radius<110 && !nearest;radius+=4) {
        for(let step=0;step<24;step++){
          const angle=step*Math.PI/12;
          const ax=clamp(x+radius*Math.cos(angle),-extent+4,extent-4);
          const az=clamp(z+radius*Math.sin(angle),-extent+4,extent-4);
          if(!blocked(ax,az)){nearest={x:ax,z:az};break;}
        }
      }
      if(!nearest)return;
      ({x,z}=nearest);
    }
    waypoint={x,z};keyboardMarker=null;arrived=false;lastDraw=-Infinity;
    if(clear)clear.disabled=false;
    if(lastState)update({...lastState,expanded:true},true);
  }
  function pointer(e) {
    if(!lastFrame || e.button!==0) return;
    const b=largeCanvas.getBoundingClientRect();
    const x=lastFrame.worldX(e.clientX-b.left), z=lastFrame.worldZ(e.clientY-b.top);
    if(Math.abs(x)<=extent && Math.abs(z)<=extent)setWaypoint(x,z);
  }
  largeCanvas.addEventListener('click',pointer);
  largeCanvas.tabIndex=0;
  largeCanvas.setAttribute('aria-label','전역 지도. 화살표 키로 위치를 고르고 Enter로 목적지를 지정하세요.');
  largeCanvas.addEventListener('keydown',e=>{
    if(!lastState)return;
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' '].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(!keyboardMarker){
      const src=waypoint || lastState.actor.position;
      keyboardMarker={x:src.x,z:src.z};
    }
    if(e.key==='Enter'||e.key===' '){setWaypoint(keyboardMarker.x,keyboardMarker.z);return;}
    const step=e.shiftKey?75:15;
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const dz=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
    keyboardMarker.x=clamp(keyboardMarker.x+step*dx,-extent+4,extent-4);
    keyboardMarker.z=clamp(keyboardMarker.z+step*dz,-extent+4,extent-4);
    update({...lastState,expanded:true},true);
  });
  clear?.addEventListener('click',clearWaypoint);
  clearWaypoint();

  function render(canvas,actor,yaw,blips,expanded) {
    const view=viewport(canvas,actor,extent,expanded);
    if(!view)return;
    if(expanded)lastFrame=view;
    const {w,h,scale,dpr}=view,c=canvas.getContext('2d');
    c.setTransform(dpr,0,0,dpr,0,0);
    c.fillStyle=ink.outside;c.fillRect(0,0,w,h);
    const left=view.x(-extent), top=view.y(-extent), size=2*extent*scale;
    c.save();
    c.beginPath();c.rect(0,0,w,h);c.clip();
    c.drawImage(chart,left,top,size,size);
    if(expanded) {
      c.strokeStyle='#66818a';c.lineWidth=.7;c.strokeRect(left,top,size,size);
      c.font=(w<480?'10px':'12px')+' system-ui, sans-serif';
      for(const zone of world.zones) {
        const x=view.x(zone.x),y=view.y(zone.z);
        c.strokeStyle='#aabec1';c.lineWidth=.9;diamond(c,x,y,3);c.stroke();
        fitLabel(c,zone.name,x,y+16,w);
      }
    } else {
      c.beginPath();c.strokeStyle='rgba(152,199,198,.21)';c.lineWidth=.7;
      c.arc(w*.5,h*.5,Math.min(w,h)*.29,0,Math.PI*2);c.stroke();
    }
    const px=view.x(actor.x),py=view.y(actor.z);
    if(lastState?.objective){
      const p=lastState.objective,dx=view.x(p.x)-px,dy=view.y(p.z)-py;
      const clip=expanded?1:Math.min(1,(w/2-8)/Math.max(.01,Math.abs(dx)),(h/2-8)/Math.max(.01,Math.abs(dy)));
      c.strokeStyle='#ffcf72';c.lineWidth=2;diamond(c,px+dx*clip,py+dy*clip,expanded?8:5);c.stroke();
    }
    if(waypoint) {
      let wx=view.x(waypoint.x), wy=view.y(waypoint.z);
      if(!expanded) {
        // Clip distant destinations to the edge without changing their bearing.
        const dx=wx-px,dy=wy-py;
        const factor=Math.min(1,(w/2-6)/Math.max(.001,Math.abs(dx)),(h/2-6)/Math.max(.001,Math.abs(dy)));
        wx=px+dx*factor;wy=py+dy*factor;
      }
      c.strokeStyle=ink.waypoint;c.lineWidth=1.2;c.setLineDash([4,4]);
      c.beginPath();c.moveTo(px,py);c.lineTo(wx,wy);c.stroke();c.setLineDash([]);
      c.lineWidth=1.8;diamond(c,wx,wy,expanded?6:4.4);c.fillStyle=ink.outside;c.fill();c.stroke();
    }
    for(const b of blips || []) {
      const xx=view.x(b.x),yy=view.y(b.z);
      if(xx < -8 || xx>w+8 || yy < -8 || yy>h+8)continue;
      const radius=b.commander?(expanded?4.4:3.3):(expanded?3.1:2.6);
      c.fillStyle=ink.enemy;c.strokeStyle='#371c26';c.lineWidth=1.2;
      diamond(c,xx,yy,radius);c.fill();c.stroke();
      if(b.locked){c.strokeStyle=ink.enemy;c.strokeRect(xx-radius-2,yy-radius-2,(radius+2)*2,(radius+2)*2);}
    }
    if(expanded && keyboardMarker){
      c.strokeStyle=ink.waypoint;c.setLineDash([2,3]);c.lineWidth=1.2;
      c.strokeRect(view.x(keyboardMarker.x)-7,view.y(keyboardMarker.z)-7,14,14);c.setLineDash([]);
    }
    c.save();c.translate(px,py);c.rotate(Math.PI-yaw);
    const r=expanded?8:6;
    c.fillStyle=ink.player;c.strokeStyle='#142729';c.lineWidth=1.4;
    c.beginPath();c.moveTo(0,-r);c.lineTo(r*.72,r*.7);c.lineTo(0,r*.35);c.lineTo(-r*.72,r*.7);c.closePath();c.fill();c.stroke();c.restore();
    c.restore();
  }

  function update(state,force=false) {
    const previousExpanded=lastState?.expanded;
    lastState=state;
    // Use wall time so resizing, reallocating buffers and text never run at simulation speed.
    const now=performance.now();
    if(!force && previousExpanded===state.expanded && now-lastDraw<75)return;
    lastDraw=now;
    const pos=state.actor.position;
    render(minimapCanvas,pos,state.yaw,state.blips,false);
    if(state.expanded)render(largeCanvas,pos,state.yaw,state.blips,true);
    if(waypoint) {
      const m=Math.round(Math.hypot(waypoint.x-pos.x,waypoint.z-pos.z));
      arrived=m<(arrived?15:9);
      const mark=arrived?'목적지 도착':'목적지 '+m.toLocaleString('ko-KR')+' m';
      if(distance){distance.hidden=false;distance.textContent=mark;}
      if(info)info.textContent=mark+'　·　X '+Math.round(waypoint.x)+'　Z '+Math.round(waypoint.z);
    }
  }
  return {update,clearWaypoint,refresh(){chart=makeChart(world);extent=world.bounds;clearWaypoint();},getWaypoint:()=>waypoint && {...waypoint}};
}
