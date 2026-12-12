// Share the live roster and the pause-menu renderer without starting WebGL,
// loading any field models or touching the player's saved selection.
import {SOLO_ROSTER, suitInfo} from './roster.js';
import {roster} from './reinforcements/roster.js';
import {MoveBook} from './guide-ui.js';

export function showGuidePage() {
  const app=document.createElement('div');
  app.id='app';
  app.className='guide-page';
  document.body.replaceChildren(app);
  const book=new MoveBook();
  const header=book.dialog.querySelector('header');
  const pick=document.createElement('select');
  pick.setAttribute('aria-label','기체 선택');
  for(const entry of SOLO_ROSTER){
    const {code,name}=roster.get(entry.id);
    pick.add(new Option(name.includes(code)?name:code+' · '+name,entry.id));
  }
  const top=document.createElement('nav');
  top.innerHTML='<label>기체 선택</label><a href="./">게임 실행</a>';
  top.querySelector('label').append(pick);
  header.before(top);
  header.querySelector('small').textContent='콤보와 필살기 · 총 '+SOLO_ROSTER.length+'기';
  const change=()=>{
    const entry=suitInfo(location.hash.slice(1));
    const {name}=roster.get(entry.id);
    pick.value=entry.id;
    document.title=name+' 콤보와 필살기 · 건담무쌍';
    book.open({...entry,unit:name});
  };
  pick.onchange=()=>{location.hash=pick.value;};
  window.addEventListener('hashchange',change);
  change();
}
