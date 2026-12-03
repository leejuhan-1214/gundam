const controls=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyF','KeyB','Space','KeyC','KeyQ','KeyE','KeyH','KeyJ','KeyK','KeyV','KeyM','Digit1','Digit2','Digit3','Enter']);
export function bindInputs(canvas,handler) {
  const keyboard=new Set(),touch=new Map(),fingers=new Map();
  let attackDown=false,attackQueued=false,pinch=0;
  const down=(...keys)=>keys.some(k=>keyboard.has(k)||[...touch.values()].includes(k));
  function clear(){
    keyboard.clear();touch.clear();fingers.clear();attackDown=false;attackQueued=false;pinch=0;
    document.querySelectorAll('[data-key].pressed').forEach(el=>el.classList.remove('pressed'));
  }
  function command(code){
    if(code==='KeyJ'&&handler.canPlay())attackQueued=true;
    handler.command(code);
  }
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select,textarea')||!controls.has(e.code))return;
    if(document.querySelector('dialog[open]')){if(e.code==='KeyM'&&!e.repeat)handler.command(e.code);return;}
    if(e.code==='Enter'&&e.target.closest('button'))return;
    e.preventDefault();
    if(!e.repeat){command(e.code);keyboard.add(e.code);}
  });
  document.addEventListener('keyup',e=>keyboard.delete(e.code));
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  document.querySelectorAll('button[data-key]').forEach(button=>{
    button.addEventListener('pointerdown',e=>{
      if(!handler.canPlay())return;
      e.preventDefault();button.setPointerCapture(e.pointerId);touch.set(e.pointerId,button.dataset.key);
      button.classList.add('pressed');command(button.dataset.key);
    });
    const end=e=>{touch.delete(e.pointerId);button.classList.remove('pressed');};
    for(const evt of ['lostpointercapture','pointerup','pointercancel'])button.addEventListener(evt,end);
  });
  function aimMouse(e){
    const rect=canvas.getBoundingClientRect();
    handler.look(Math.max(-1,Math.min(1,(e.clientX-rect.left)/rect.width*2-1)),
                 Math.max(-1,Math.min(1,(e.clientY-rect.top)/rect.height*2-1)));
  }
  const separation=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  canvas.addEventListener('pointerdown',e=>{
    if(!handler.canPlay())return;
    if(e.pointerType!=='touch'){
      if(e.button!==0&&e.button!==2)return;
      e.preventDefault();canvas.focus({preventScroll:true});aimMouse(e);
      if(e.button===2){handler.command('KeyK');return;}
      attackDown=true;attackQueued=true;canvas.setPointerCapture(e.pointerId);return;
    }
    canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0,tap:true});
    if(fingers.size===2){pinch=separation();for(const f of fingers.values())f.tap=false;}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!handler.canPlay())return;
    if(e.pointerType!=='touch'){aimMouse(e);return;}
    const f=fingers.get(e.pointerId);if(!f)return;
    const dx=e.clientX-f.x,dy=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;f.travel+=Math.abs(dx)+Math.abs(dy);
    if(fingers.size===2){const n=separation();if(n>2&&pinch>2)handler.zoom(pinch/n);pinch=n;}
    else if(f.travel>3)handler.orbit(dx,dy);
  });
  function release(e){
    if(e.pointerType!=='touch'){if(e.button===0||e.type!=='pointerup')attackDown=false;return;}
    const f=fingers.get(e.pointerId);
    if(e.type==='pointerup'&&f?.tap&&f.travel<=7&&handler.canPlay())attackQueued=true;
    fingers.delete(e.pointerId);pinch=0;
  }
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,release);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{if(handler.canPlay()){e.preventDefault();handler.zoom(Math.exp(Math.max(-160,Math.min(160,e.deltaY))*.0015));}},{passive:false});
  return {clear,read(){
    const edge=attackQueued;attackQueued=false;
    return {forward:Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown')),
      right:Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft')),yaw:Number(down('KeyQ'))-Number(down('KeyE')),
      boost:down('KeyF','ShiftLeft','ShiftRight'),brake:down('KeyB'),lift:down('Space'),lower:down('KeyC'),
      fire:edge||attackDown||down('KeyJ'),attackPressed:edge};
  }};
}
