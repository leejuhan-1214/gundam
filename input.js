const controls=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyF','KeyB','Space','KeyC','KeyX','KeyR','KeyQ','KeyE','KeyH','KeyJ','KeyK','KeyV','KeyM','Escape','Digit1','Digit2','Digit3','Enter']);
export function bindInputs(canvas,handler) {
  const keyboard=new Set(),touch=new Map(),fingers=new Map(),stage=canvas.closest('#stage');
  let attackDown=false,attackQueued=false,interactQueued=false,pinch=0;
  let mouseActive=false,lockPending=false,hadLock=false,lastPointer='',fallbackPoint=null;
  let blockedByEmbed=false,promiseReportsFailure=false,failedRequests=0,retryAt=0;
  let edgeX=0,edgeY=0;
  const locked=()=>document.pointerLockElement===canvas;
  function activateMouse(active){
    mouseActive=active;
    if(stage)stage.dataset.mouseLook=String(active);
  }
  function resetFallback(){fallbackPoint=null;edgeX=0;edgeY=0;}
  function edgeSpeed(position,size){
    const band=Math.min(42,size*.09);
    if(!band)return 0;
    const low=Math.max(0,1-position/band),high=Math.max(0,1-(size-position)/band);
    return Math.max(-1,Math.min(1,high*high-low*low));
  }
  function fallbackEdges(x,y){
    const bounds=canvas.getBoundingClientRect();
    edgeX=edgeSpeed(x-bounds.left,bounds.width);
    edgeY=edgeSpeed(y-bounds.top,bounds.height);
  }
  function lockFailed(error){
    lockPending=false;
    blockedByEmbed=error?.name==='NotSupportedError'||/sandbox|permissions?[- ]policy/i.test(error?.message||'');
    // Give a transient denial one immediate, deliberate retry. Legacy browsers
    // which cannot explain repeated failures then back off while drag look stays live.
    if(++failedRequests>1)retryAt=performance.now()+Math.min(5000,450*2**Math.min(4,failedRequests-2));
  }
  function capture(pointer=lastPointer){
    if(!handler.canCapture()||pointer==='touch'||pointer==='pen'||(pointer!=='mouse'&&!window.matchMedia('(any-pointer:fine)').matches))return;
    activateMouse(true);
    if(locked()||lockPending||blockedByEmbed||performance.now()<retryAt||!canvas.requestPointerLock)return;
    lockPending=true;promiseReportsFailure=false;
    try{
      const result=canvas.requestPointerLock();
      promiseReportsFailure=Boolean(result?.catch);
      result?.catch(lockFailed);
    }catch(error){lockFailed(error);}
  }
  function releaseMouse(){
    activateMouse(false);failedRequests=0;retryAt=0;resetFallback();
    if(locked())document.exitPointerLock();
  }
  document.addEventListener('pointerdown',e=>{
    lastPointer=e.pointerType;
    if(e.pointerType!=='mouse'&&!locked()){activateMouse(false);resetFallback();}
  },true);
  document.addEventListener('pointerlockerror',event=>{if(lockPending&&!promiseReportsFailure)lockFailed(event);});
  document.addEventListener('pointerlockchange',()=>{
    lockPending=false;resetFallback();
    if(locked()){
      if(!mouseActive||!handler.canCapture()){document.exitPointerLock();return;}
      hadLock=true;failedRequests=0;retryAt=0;return;
    }
    const escaped=hadLock&&mouseActive;hadLock=false;
    if(escaped){clear();releaseMouse();handler.pause();}
  });
  // Locked mouse movement is unbounded and may have a stationary clientX/Y.
  document.addEventListener('mousemove',e=>{
    if(locked()&&handler.canPlay()){handler.look();handler.turn(e.movementX,e.movementY);}
  });
  const down=(...keys)=>keys.some(k=>keyboard.has(k)||touch.size>0&&Array.from(touch.values()).includes(k));
  function clear(){
    keyboard.clear();touch.clear();fingers.clear();attackDown=false;attackQueued=false;interactQueued=false;pinch=0;resetFallback();
    document.querySelectorAll('[data-key].pressed').forEach(el=>el.classList.remove('pressed'));
  }
  function command(code){
    handler.gesture();
    if(code==='KeyJ'&&handler.canPlay())attackQueued=true;
    if(code==='KeyR'&&handler.canPlay())interactQueued=true;
    handler.command(code);
  }
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select,textarea')||!controls.has(e.code))return;
    if(stage?.dataset.gallery==='true'||document.querySelector('#model-gallery[open]'))return;
    if(document.querySelector('dialog[open]')){
      if(e.code==='KeyM'&&!e.repeat&&document.querySelector('#map-dialog[open],#pause-dialog[open]'))handler.command(e.code);
      return;
    }
    if(e.code==='Enter'&&e.target.closest('button'))return;
    e.preventDefault();
    if(e.code==='Escape'&&locked()){handler.pause();return;}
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
  const separation=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  canvas.addEventListener('pointerdown',e=>{
    handler.gesture();
    if(e.pointerType==='mouse'&&e.button>=0&&e.button<=2){
      if(!locked()){fallbackPoint={x:e.clientX,y:e.clientY};fallbackEdges(e.clientX,e.clientY);}
      capture('mouse');
    }
    if(!handler.canPlay())return;
    if(e.pointerType==='mouse'){
      if(e.button<0||e.button>2)return;
      e.preventDefault();canvas.focus({preventScroll:true});
      if(!document.pointerLockElement&&!lockPending){
        // A browser may start native pointer lock before its change event is delivered.
        try{canvas.setPointerCapture(e.pointerId);}catch{}
      }
      if(e.button===1)return;
      if(e.button===2){handler.command('KeyK');return;}
      attackDown=true;attackQueued=true;return;
    }
    canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0,tap:true});
    if(fingers.size===2){pinch=separation();for(const f of fingers.values())f.tap=false;}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!handler.canPlay())return;
    if(e.pointerType==='mouse'){
      if(locked()||!mouseActive)return;
      fallbackEdges(e.clientX,e.clientY);
      // Embeds may deny pointer lock. Track displacement in the canvas, keeping the sight centered.
      if(fallbackPoint){
        handler.look();handler.turn(e.clientX-fallbackPoint.x,e.clientY-fallbackPoint.y);
        fallbackPoint.x=e.clientX;fallbackPoint.y=e.clientY;
      }else fallbackPoint={x:e.clientX,y:e.clientY};
      return;
    }
    const f=fingers.get(e.pointerId);if(!f)return;
    handler.look();
    const dx=e.clientX-f.x,dy=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;f.travel+=Math.abs(dx)+Math.abs(dy);
    if(fingers.size===2){const n=separation();if(n>2&&pinch>2)handler.zoom(pinch/n);pinch=n;}
    else if(f.travel>3)handler.turn(dx*1.5,dy*1.5);
  });
  function release(e){
    if(e.pointerType==='mouse'){if(e.button===0||e.type==='pointercancel')attackDown=false;return;}
    const f=fingers.get(e.pointerId);
    if(e.type==='pointerup'&&f?.tap&&f.travel<=7&&handler.canPlay())attackQueued=true;
    fingers.delete(e.pointerId);pinch=0;
  }
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(evt,release);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{if(handler.canPlay()){e.preventDefault();handler.zoom(Math.exp(Math.max(-160,Math.min(160,e.deltaY))*.0015));}},{passive:false});
  canvas.addEventListener('pointerleave',e=>{
    if(!mouseActive||locked()||e.pointerType!=='mouse')return;
    // Continue a turn at the iframe boundary. Entering an in-game button stops it.
    resetFallback();
    if(!e.relatedTarget||e.relatedTarget===document.documentElement||e.relatedTarget===document.body)fallbackEdges(e.clientX,e.clientY);
  });
  return {clear,capture,releaseMouse,get mouseLook(){return mouseActive;},read(dt=0){
    if(dt>0&&mouseActive&&!locked()&&(edgeX||edgeY)&&handler.canPlay()){
      handler.look();handler.turn(edgeX*780*dt,edgeY*520*dt);
    }
    const edge=attackQueued,interactPressed=interactQueued;attackQueued=interactQueued=false;
    return {forward:Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown')),
      right:Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft')),yaw:Number(down('KeyQ'))-Number(down('KeyE')),
      boost:down('KeyF','ShiftLeft','ShiftRight'),brake:down('KeyB'),lift:down('Space'),lower:down('KeyX'),interactPressed,interactHeld:down('KeyR'),
      fire:edge||attackDown||down('KeyJ'),attackPressed:edge};
  }};
}
