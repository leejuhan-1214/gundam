// Original synthesized transients for cockpit feedback; audio starts on pilot interaction.
export function createSound() {
  let ctx,bus,noise,muted=false,timeScale=1;
  function wake(){
    if(muted)return;
    try {
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      if(!ctx){
        ctx=new Audio();bus=ctx.createGain();bus.gain.value=.32;bus.connect(ctx.destination);
        noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);
        const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{}
  }
  function voice(wave,start,end,length,volume,delay=0){
    if(muted||ctx?.state!=='running')return;
    const pitch=Math.sqrt(timeScale);
    start*=pitch;end*=pitch;length/=pitch;delay/=pitch;
    const t=ctx.currentTime+delay,g=ctx.createGain();
    const osc=wave==='noise'?ctx.createBufferSource():ctx.createOscillator();
    const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=.65;
    if(wave==='noise'){osc.buffer=noise;filter.frequency.setValueAtTime(start,t);filter.frequency.exponentialRampToValueAtTime(end,t+length);}
    else {osc.type=wave;osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+length);filter.frequency.value=2200;}
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.009);
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(filter);filter.connect(g);g.connect(bus);osc.start(t);osc.stop(t+length);
    osc.onended=()=>{osc.disconnect();filter.disconnect();g.disconnect();};
  }
  function play(event,step=1){
    switch(event){
      case 'empty':voice('triangle',156,73,.065,.16);break;
      case 'startup':voice('sine',74,306,.9,.25);voice('triangle',436,692,.24,.09,.56);break;
      case 'contact':voice('noise',480,90,.32,.38);voice('sine',94,37,.35,.4);break;
      case 'draw':voice('sawtooth',93,456,.28,.10);break;
      case 'sheath':voice('triangle',345,64,.22,.13);break;
      case 'strike':voice('noise',1550+step*330,165,.22,.42);voice('sawtooth',227+step*28,95,.18,.10);break;
      case 'vulcan':voice('noise',1700,360,.055,.31);break;
      case 'rifle':voice('sawtooth',930,106,.16,.15);voice('noise',1400,200,.11,.22);break;
      case 'opening':voice('sine',615,615,.09,.18);voice('sine',905,905,.13,.16,.10);break;
      case 'sector':voice('triangle',392,523,.13,.15);voice('sine',659,784,.18,.16,.12);break;
      case 'boss':voice('sawtooth',170,112,.22,.10);voice('triangle',240,150,.34,.18,.24);break;
    }
  }
  return {wake,play,setTimeScale(value){timeScale=value;},toggle(){muted=!muted;if(bus)bus.gain.value=muted?0:.32;if(!muted)wake();return muted;}};
}
