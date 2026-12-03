// Bandai RX-78-2 manual 1066, p. 4, gives 15 E-cap shots (12 in other accounts).
// The health of each saber cell and its discharge/recharge rates are gameplay values.
const RIFLE=15,VULCAN=100,CELL=100,SWING=12,SERVICE_SECONDS=2.5;
export function createWeaponReserve(){
  const state={rifle:RIFLE,rifleMax:RIFLE,vulcan:VULCAN,vulcanMax:VULCAN,
    cells:[CELL,CELL],activeHilt:0,serviceProgress:0};
  let serviceLatched=false;
  function canStrike(slot){return state.cells[slot]>=SWING;}
  function chooseHilt(preferred=state.activeHilt){
    if(canStrike(preferred))return preferred;
    return canStrike(1-preferred)?1-preferred:-1;
  }
  function spendStrike(slot){
    if(!canStrike(slot))return false;
    state.cells[slot]-=SWING;return true;
  }
  function spendShot(mode){
    if((mode!=='rifle'&&mode!=='vulcan')||state[mode]<=0)return false;
    state[mode]--;return true;
  }
  function updateCells(dt,heldSlot,extension=0){
    if(!(dt>0)||!Number.isFinite(dt))return;
    for(let i=0;i<2;i++){
      // The removed handle cannot charge until it is physically back in its rack.
      const rate=heldSlot===i?-.65*Math.max(0,Math.min(1,extension)):1.25;
      state.cells[i]=Math.max(0,Math.min(CELL,state.cells[i]+rate*dt));
    }
  }
  function resupply(){state.rifle=RIFLE;state.vulcan=VULCAN;state.cells.fill(CELL);state.serviceProgress=0;serviceLatched=false;}
  function needsService(){return state.rifle<RIFLE||state.vulcan<VULCAN||state.cells.some(v=>v<CELL-.02);}
  function service(dt,{requested=false,eligible=false}={}){
    if(!requested)serviceLatched=false;
    if(!requested||!eligible||serviceLatched||!needsService()){state.serviceProgress=0;return false;}
    if(!(dt>0)||!Number.isFinite(dt))return false;
    state.serviceProgress=Math.min(1,state.serviceProgress+dt/SERVICE_SECONDS);
    if(state.serviceProgress<1-1e-7)return false;
    resupply();serviceLatched=true;return true;
  }
  function readout(mode){
    if(mode==='saber'){
      return (chooseHilt()<0?'출력 부족 · ':'')+'우 '+Math.floor(state.cells[0])+'% · 좌 '+Math.floor(state.cells[1])+'%';
    }
    if(mode==='rifle'||mode==='vulcan')return state[mode]===0?'잔탄 0 · 보급 필요':state[mode]+' / '+(mode==='rifle'?RIFLE:VULCAN)+'발';
    return '';
  }
  return {state,canStrike,chooseHilt,spendStrike,spendShot,updateCells,service,resupply,needsService,readout};
}
