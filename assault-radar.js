// A heading-up scope. In the RX-78 frame +Z is forward and -X is starboard.
export function drawAssaultRadar(canvas, pilot, yaw, contacts) {
  const size=canvas.clientWidth;
  if(!size)return;
  const scale=Math.min(2,window.devicePixelRatio||1);
  const pixels=Math.round(size*scale);
  if(canvas.width!==pixels||canvas.height!==pixels)canvas.width=canvas.height=pixels;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.setTransform(pixels/100,0,0,pixels/100,0,0);
  ctx.clearRect(0,0,100,100);
  const center=50,radius=44;
  ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(center,center,radius,0,Math.PI*2);
  ctx.fillStyle='rgba(8,25,31,.84)';ctx.fill();
  ctx.strokeStyle='#668a8c';ctx.stroke();
  ctx.beginPath();ctx.arc(center,center,radius/2,0,Math.PI*2);
  ctx.moveTo(6,center);ctx.lineTo(94,center);ctx.moveTo(center,6);ctx.lineTo(center,94);
  ctx.strokeStyle='rgba(124,182,178,.24)';ctx.stroke();
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  for(const object of contacts){
    const dx=object.x-pilot.x,dz=object.z-pilot.z;
    const factor=(radius-4)/Math.max(142,Math.hypot(dx,dz));
    const x=center+(-dx*cs+dz*sn)*factor,y=center-(dx*sn+dz*cs)*factor;
    ctx.beginPath();
    if(object.boss||object.captain){
      const r=object.boss?5.6:4.5;
      ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
      ctx.fillStyle=object.boss?'#ff735d':'#ffca66';ctx.fill();
      ctx.strokeStyle='#fff0d2';ctx.stroke();
    }else{
      ctx.arc(x,y,2.45,0,Math.PI*2);ctx.fillStyle='#ff9384';ctx.fill();
    }
  }
  ctx.beginPath();ctx.moveTo(center,44);ctx.lineTo(54,55);ctx.lineTo(center,53);ctx.lineTo(46,55);ctx.closePath();
  ctx.fillStyle='#8af1dc';ctx.fill();
}
