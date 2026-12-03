const controlKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyF','KeyB','Space','KeyC','KeyQ','KeyE','KeyH','KeyJ','KeyK','KeyV','KeyM','Enter']);
export function bindInputs(canvas, handler) {
  const keyboard=new Set(), touch=new Map(), pointer=new Map();
  let shotQueued=false, saberQueued=false, pinch=0;
  const down=(...keys)=>keys.some(k=>keyboard.has(k) || [...touch.values()].includes(k));
  const clear=()=>{
    keyboard.clear();touch.clear();pointer.clear();shotQueued=false;saberQueued=false;pinch=0;
    document.querySelectorAll('[data-key].pressed').forEach(el=>el.classList.remove('pressed'));
  };
  document.addEventListener('keydown',e=>{
    if(e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input,select,textarea') || !controlKeys.has(e.code))return;
    if(document.querySelector('dialog[open]')){if(e.code==='KeyM' && !e.repeat) handler.command(e.code);return;}
    if(e.code==='Enter' && e.target.closest('button'))return;
    e.preventDefault();
    if(!e.repeat){
      handler.command(e.code);keyboard.add(e.code);
      if(handler.canPlay()){
        if(e.code==='KeyK')saberQueued=true;
        if(e.code==='KeyJ')shotQueued=true;
      }
    }
  });
  document.addEventListener('keyup',e=>keyboard.delete(e.code));
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',clear);
  document.querySelectorAll('button[data-key]').forEach(button=>{
    button.addEventListener('pointerdown',e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);
      touch.set(e.pointerId,button.dataset.key);button.classList.add('pressed');
      if(button.dataset.key==='KeyJ')shotQueued=true;
      if(button.dataset.key==='KeyK')saberQueued=true;
      handler.command(button.dataset.key);
    });
    const end=e=>{touch.delete(e.pointerId);button.classList.remove('pressed');};
    button.addEventListener('lostpointercapture',end);button.addEventListener('pointerup',end);button.addEventListener('pointercancel',end);
  });
  const separation=()=>{const [a,b]=pointer.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  canvas.addEventListener('pointerdown',e=>{
    if(!handler.canPlay() || e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    pointer.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0,select:true});
    if(pointer.size===2){pinch=separation();for(const p of pointer.values())p.select=false;}
  });
  canvas.addEventListener('pointermove',e=>{
    const p=pointer.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;p.travel+=Math.abs(dx)+Math.abs(dy);
    if(pointer.size===2){
      const n=separation();if(n>2&&pinch>2)handler.zoom(pinch/n);pinch=n;
    }else if(p.travel>4)handler.orbit(dx,dy);
  });
  canvas.addEventListener('pointerup',e=>{
    const p=pointer.get(e.pointerId);
    if(p && p.select && p.travel<=7 && handler.canPlay())shotQueued=true;
    pointer.delete(e.pointerId);pinch=0;
  });
  for(const evt of ['pointercancel','lostpointercapture'])canvas.addEventListener(evt,e=>pointer.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{e.preventDefault();if(handler.canPlay())handler.zoom(Math.exp(Math.max(-160,Math.min(160,e.deltaY))*.0015));},{passive:false});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  return {clear,read(){
    const fire=shotQueued||down('KeyJ'),saber=saberQueued||down('KeyK');shotQueued=false;saberQueued=false;
    return {
      forward:Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown')),
      right:Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft')),
      yaw:Number(down('KeyQ'))-Number(down('KeyE')),
      boost:down('KeyF','ShiftLeft','ShiftRight'),brake:down('KeyB'),lift:down('Space'),
      lower:down('KeyC'),fire,saber
    };
  }};
}
