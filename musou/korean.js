import {archiveUnits} from './archive-index.js';
import {translateField} from './korean-field.js';

const labels = {
  'Gundam Musou: Side 7':'건담무쌍 · 일년전쟁', 'サイド7':'사이드 7', 'SIDE 7 · U.C. 0079':'사이드 7 · 우주세기 0079',
  'Repel the Zeon raid':'지온군의 습격을 저지하라', 'KO':'격추', 'HITS':'연속 명중', 'TRAINING':'훈련',
  'CLEAR!':'성공!', 'CLEAR':'완료', 'SP READY · I':'SP 준비 · I', 'SP READY':'SP 준비', 'BOOST':'부스트',
  'ENEMY COMMANDER':'적 지휘관', 'WARNING · THE RED COMET':'경고 · 붉은 혜성', '必殺':'필살', 'SP ATTACK':'SP 필살기',
  '機動戦士ガンダム':'기동전사 건담', 'GUNDAM':'건담', 'MUSOU':'무쌍', 'VOXEL WARRIORS · SIDE 7 INCIDENT':'우주세기 0079 · 일년전쟁',
  'MISSION 01':'작전 01', 'The Zaku raid':'자쿠의 습격',
  'Zeon has breached Side 7. Pick a mobile suit, clear the plaza, take the three Zeon landing zones, defeat their commanders, and drive off the Red Comet.':'지온군이 사이드 7에 침입했다. 기체를 골라 광장을 확보하고 적의 착륙 지점 세 곳을 탈환하라. 지휘관을 격파하고 붉은 혜성을 물리쳐라.',
  'EASY':'쉬움', 'NORMAL':'보통', 'HARD':'어려움', 'LAUNCH':'출격', 'LEARN THE CONTROLS':'기본 조작 익히기',
  'HOST CO-OP':'협동 방 만들기', 'UP TO 3 PILOTS':'최대 3인', 'Opening a room…':'방을 여는 중…', 'COPY LINK':'링크 복사', 'COPIED':'복사 완료',
  'Send the link to up to two friends. Each picks a mobile suit (the Guntank too) and drops in, even mid-mission.':'친구 두 명까지 초대할 수 있습니다. 초대받은 파일럿은 건탱크를 포함한 기체를 골라 작전 중에도 합류할 수 있습니다.',
  'FULLSCREEN':'전체 화면', 'EXIT FULLSCREEN':'전체 화면 종료', 'more screen to fight in':'더 넓은 화면으로 전투',
  'SOUND: OFF':'소리 꺼짐', 'SOUND: ON':'소리 켜짐', 'tap to turn it on':'눌러서 소리 켜기', 'tap to mute':'눌러서 음소거',
  'Left thumb':'왼손', 'Right thumb':'오른손', 'drag anywhere to move':'아무 곳이나 끌어 이동', 'drag to look · buttons to fight':'끌어서 시점 회전 · 버튼으로 공격',
  'Hold':'길게 누르기', 'BOOST to dash (keep holding to sprint), JUMP to hover, CHG to charge a shot, SP for the charge SP':'부스트로 대시한 뒤 계속 누르면 질주합니다. 점프는 호버링, 차지는 충전 사격, SP는 차지 필살기입니다.',
  'Move':'이동', 'Attack':'공격', 'J / Left click':'J / 좌클릭', 'K / Right click':'K / 우클릭',
  'Charge attack · hold: charge shot, also after a charge attack':'차지 공격 · 길게 누르면 충전 사격. 차지 공격 직후에도 사용 가능',
  'Jump · hold to hover':'점프 · 길게 눌러 호버링', 'Boost · hold to dash, keep holding to sprint':'부스트 · 길게 눌러 대시, 계속 누르면 질주',
  'SP attack · spends one of three stocks · hold for the charge SP, one more stock per beat held':'SP 필살기 · 최대 세 칸 중 한 칸 소모. 길게 누르면 차지 필살기가 발동하고 한 박자마다 한 칸씩 추가 소모',
  'Mouse / Q E':'마우스 / Q E', 'Camera':'시점 회전', 'R / Middle click':'R / 휠 클릭', 'Lock on to a commander':'지휘관 록온',
  'Pause ·':'일시 정지 ·', 'Sound':'소리', 'LMB':'좌클릭', 'RMB':'우클릭', 'MMB':'휠 클릭',
  'charge (hold: charge shot)':'차지 공격 (길게 눌러 충전 사격)', 'jump (hold: hover)':'점프 (길게 눌러 호버링)',
  'boost (hold: dash, then sprint)':'부스트 (길게 눌러 대시 후 질주)', 'SP (hold: charge SP)':'SP (길게 눌러 차지)',
  'lock on':'록온', '/mouse camera':'/ 마우스로 시점 회전', 'combos':'콤보', 'hide':'숨기기',
  '機体選択':'기체 선택', 'MOBILE SUIT SELECT':'출격 기체 선택', 'SORTIE':'출격', 'BACK':'뒤로', 'TRAIN':'훈련 시작', 'READY':'준비 완료',
  'A / D or ← → to choose · Enter to sortie · Esc to go back':'A / D 또는 ← → 선택 · Enter 출격 · Esc 뒤로',
  'A / D or ← → to choose · Enter to start training · Esc to go back':'A / D 또는 ← → 선택 · Enter 훈련 시작 · Esc 뒤로',
  'A / D or ← → to choose · Enter when ready · Esc to go back':'A / D 또는 ← → 선택 · Enter 준비 완료 · Esc 뒤로',
  'A / D or ← → to choose · Enter when ready · Esc to leave':'A / D 또는 ← → 선택 · Enter 준비 완료 · Esc 나가기',
  'CO-OP':'협동 플레이', 'Connecting…':'연결 중…', 'Connected.':'연결됨',
  'WASD move · J attack · K charge · Space jump · Shift boost · I SP · R lock on · Esc pause':'WASD 이동 · J 공격 · K 차지 · Space 점프 · Shift 부스트 · L 방어 · I 필살기 · R 록온 · Esc 일시 정지',
  'CHANGE SUIT':'기체 변경', 'LEAVE':'나가기', 'PAUSED':'일시 정지', 'RESUME':'계속하기', 'RESTART MISSION':'작전 다시 시작',
  'RESTART TRAINING':'훈련 다시 시작', 'COMBO GUIDE: ON':'콤보 안내 켜짐', 'COMBO GUIDE: OFF':'콤보 안내 꺼짐', 'COMBOS · C':'콤보 · C',
  'QUIT TO TITLE':'타이틀로 돌아가기', 'TITLE':'타이틀', 'MISSION COMPLETE':'작전 성공', 'MISSION FAILED':'작전 실패',
  'TRAINING COMPLETE':'훈련 완료', 'SORTIE AGAIN':'다시 출격', 'Waiting for the host to sortie again…':'방장이 다시 출격하기를 기다리는 중…',
  'Preparing Side 7…':'사이드 7 출격 준비 중…', 'Turn your device sideways':'기기를 가로로 돌려 주세요', 'Side 7 is a widescreen war.':'가로 화면에서 전투를 진행합니다.',
  'COMBO':'콤보', 'ATK':'공격', 'CHG':'차지', 'JUMP':'점프', 'LOCK':'록온', 'Pause':'일시 정지',
  'MELEE':'격투', 'SHOT':'사격', 'DEFENSE':'방어', 'ARMOR':'장갑', 'MOBILITY':'기동', 'THRUSTER':'추진',
  'K.O. COUNT':'격추 수', 'MAX COMBO':'최대 콤보', 'COMMANDERS':'격파한 지휘관', 'DAMAGE TAKEN':'받은 피해', 'TIME':'소요 시간', 'DIFFICULTY':'난이도', 'DRILLS':'완료한 훈련',
  'new':'창작', 'made up here':'이 게임의 기술', 'earlier games':'이전 작품', 'Reborn':'진 건담무쌍',
  'Shown in Dynasty Warriors: Gundam Reborn':'진 건담무쌍에서 확인된 기술', 'From Dynasty Warriors: Gundam 1-3; not shown in Reborn':'건담무쌍 1~3편에 등장한 기술', 'Made up for this game':'이 게임을 위해 만든 기술',
  'REPAIR KIT':'수리 키트', 'LARGE REPAIR KIT':'대형 수리 키트', 'E-CAP · SP +1':'에너지 캡슐 · SP +1',
  'SQUAD LEADER DEFEATED':'소대장 격파', 'CHAR REPELLED':'샤아 격퇴', 'COMMANDER DEFEATED':'지휘관 격파',
  'REINFORCEMENTS':'증원 부대', 'HOST DISCONNECTED':'방장과의 연결이 끊어졌습니다.',
  "That room doesn't exist (or the host closed it).":'방을 찾을 수 없습니다. 방장이 방을 닫았을 수 있습니다.',
  "Couldn't reach the host. This network may block direct connections: try mobile data or another Wi-Fi.":'방장과 연결할 수 없습니다. 모바일 데이터나 다른 Wi-Fi로 다시 시도하세요.',
  'Ready. Waiting for the host to launch…':'준비 완료. 방장의 출격을 기다리는 중…',
  'The host is back at the title screen. Waiting for launch…':'방장이 타이틀 화면으로 돌아갔습니다. 다음 출격을 기다리는 중…',
  'someone choosing a suit':'기체 선택 중', 'Host':'방장', 'choosing a suit…':'기체 선택 중…',
  'Beam Saber ×2':'빔 사벨 2자루', 'Beam Rifle':'빔 라이플', 'Beam Saber':'빔 사벨', 'Beam Javelin':'빔 재블린',
  'Hyper Bazooka':'하이퍼 바주카', 'Shield':'실드', 'Gundam Hammer':'건담 해머', '240mm Cannons':'240mm 캐논',
  '180mm Recoilless Cannon':'180mm 무반동포', 'Manipulator Arms':'작업용 매니퓰레이터', 'Beam Spray Gun':'빔 스프레이 건',
  'Grenade Launcher':'그레네이드 런처', 'Beam Cannon':'빔 캐논', 'Beam Launcher':'빔 런처',
  'Beam Saber & Beam Zanber':'빔 사벨 · 빔 잔버', 'Buster Gun':'버스터 건', 'Brand Marker':'브랜드 마커', 'Screw Whip':'스크류 휩', 'Heat Dagger':'히트 대거',
  'Beam Tomahawk & Beam Saber':'빔 토마호크 · 빔 사벨','Beam Shot Rifle':'빔 샷 라이플','Funnel':'판넬','Missile':'미사일',
  'Mega Particle Cannon':'메가 입자포','4-tube Missile Launchers':'4연장 미사일 런처','120mm Cannons':'120mm 캐논'
};

const units = [
  ['RX-78-2 GUNDAM','GUNDAM','ガンダム','건담','AMURO RAY','アムロ・レイ','아무로 레이'],
  ['RX-77-2 GUNCANNON','GUNCANNON','ガンキャノン','건캐논','KAI SHIDEN','カイ・シデン','카이 시덴'],
  ['RB-79 BALL','BALL','ボール','볼','BALL LEADER','ボール隊長','볼 소대장'],
  ['RGM-79 GM','GM','ジム','짐','GM TEAM LEADER','ジム小隊長','짐 소대장'],
  ['MS-06F ZAKU II','ZAKU II','ザクII','자쿠 II','GM TEAM LEADER','ジム小隊長','짐 소대장'],
  ['MS-07B GOUF','GOUF','グフ','구프','GM TEAM LEADER','ジム小隊長','짐 소대장'],
  ["MSM-07 Z'GOK","Z'GOK",'ズゴック','즈고크','GM TEAM LEADER','ジム小隊長','짐 소대장'],
  ['RX-75 GUNTANK','GUNTANK','ガンタンク','건탱크','HAYATO KOBAYASHI','ハヤト・コバヤシ','하야토 코바야시']
];
const names = new Map();
for (const [full, short, jp, ko, pilot, pilotJp, pilotKo] of units) {
  const code = full.split(' ')[0];
  Object.assign(labels, {[full]:code+' '+ko,[short]:ko,[jp]:ko,[pilot]:pilotKo,[pilotJp]:pilotKo,
    [pilotJp+' · '+pilot]:pilotKo, [pilot+' · '+code]:code, [full+' · '+pilot]:code+' '+ko+' · '+pilotKo,
    [short+' · '+pilot.split(' ')[0]]:ko+' · '+pilotKo});
  names.set(pilot.split(' ')[0],pilotKo.split(' ')[0]);
}
Object.assign(labels, {'BRIGHT NOA':'브라이트 노아','DENIM':'데님','デニム':'데님','GENE':'진','ジーン':'진','CHAR AZNABLE':'샤아 아즈나블','シャア・アズナブル':'샤아 아즈나블',
  'SQUAD LEADER':'소대장','小隊長':'소대장','GM SQUAD LEADER':'짐 소대장','ZAKU II':'자쿠 II','ZAKU II S':'샤아 전용 자쿠 II',
  'ALPHA':'알파(A)', 'BRAVO':'브라보(B)', 'CHARLIE':'찰리(C)', 'PLAZA':'광장'});

const dictionary = new Map(Object.entries(labels).map(([text,ko])=>[text.toLowerCase(),ko]));
function nameOf(text) {return dictionary.get(text.toLowerCase()) || names.get(text.toUpperCase()) || text;}
function crew(text) {
  return text.split(', ').map(person=>{
    const m=person.match(/^(.+) \((.+)\)$/);
    return m ? nameOf(m[1])+' ('+nameOf(m[2])+')' : nameOf(person);
  }).join(', ');
}

function template(text) {
  let m;
  if ((m=/^Room ([\w-]+) is open\. Waiting for up to (\d+) pilots…$/.exec(text))) return '방 '+m[1]+' 개설 · 최대 '+m[2]+'명의 참가를 기다리는 중…';
  if ((m=/^In the room: (.+?)\.(?: Room for (\d+) more\.)? Press LAUNCH when ready\.$/.exec(text))) return '참가자 '+crew(m[1])+'. '+(m[2]?'추가 참가 가능 '+m[2]+'명. ':'')+'준비되면 출격을 누르세요.';
  if ((m=/^Joining room (.+)…$/.exec(text))) return m[1]+' 방에 참가하는 중…';
  if ((m=/^That room already has (\d+) pilots\.$/.exec(text))) return '이 방은 이미 '+m[1]+'명으로 가득 찼습니다.';
  if ((m=/^Couldn't open a room \((.+)\)\. Try again\.$/.exec(text))) return '방을 열 수 없습니다 ('+m[1]+'). 다시 시도하세요.';
  if ((m=/^Couldn't connect \((.+)\)\.$/.exec(text))) return '연결할 수 없습니다 ('+m[1]+').';
  if ((m=/^(Host|Player (\d+)):(.*)$/i.exec(text))) return (m[2]?'파일럿 '+m[2]:'방장')+' · '+(m[3].trim()?nameOf(m[3].trim()):'');
  if ((m=/^(?:LZ )?(ALPHA|BRAVO|CHARLIE)$/.exec(text))) return nameOf(m[1])+' 착륙 지점';
  if ((m=/^REDEPLOY (\d+)$/.exec(text))) return m[1]+'초 후 재출격';
  if ((m=/^REDEPLOYING IN (\d+) SECONDS$/.exec(text))) return m[1]+'초 후 재출격';
  if ((m=/^(.+) (DOWN|REDEPLOYED|DISCONNECTED|INBOUND)$/.exec(text))) return nameOf(m[1])+' · '+({DOWN:'격추',REDEPLOYED:'재출격',DISCONNECTED:'연결 끊김',INBOUND:'접근 중'})[m[2]];
  if ((m=/^THE (.+) HAS FALLEN$/.exec(text))) return nameOf(m[1])+' 격추';
  if ((m=/^(.+): (SP ATTACK|FULL BURST)!$/.exec(text))) return nameOf(m[1])+' · '+(m[2]==='FULL BURST'?'일제 사격!':'SP 필살기!');
  if (text.includes(' · ')) {
    const source=text.split(' · '),parts=source.map(nameOf);
    if(parts.some((part,i)=>part!==source[i]))return parts.filter((part,i)=>part!==parts[i-1]).join(' · ');
  }
  return null;
}

function lookup(text) {
  const native = text.trim().replace(/\s+/g,' ');
  if (!native || !/[A-Za-z\u3040-\u30ff\u3400-\u9fff]/.test(native)) return null;
  const exact = dictionary.get(native.toLowerCase());
  if (exact) return exact;
  const field = translateField(native);
  if (field && field !== native) return field;
  if (/^(?:earlier games|Reborn) ·$/.test(native)) return nameOf(native.slice(0,-2))+' ·';
  if (native==='NEW') return '창작';
  if (/\b(?:hold|tap|air|dash|jump|boost|mash|press|ATK|CHG)\b/i.test(native) && /^[A-Z0-9 ×()+.,/·*-]+$/i.test(native)) {
    const keys = native.replace(/\b(hold|tap|air|dash|jump|boost|mash|press|ATK|CHG)\b/gi,m=>({
      hold:'길게',tap:'짧게',air:'공중',dash:'대시',jump:'점프',boost:'부스트',mash:'연타',press:'누르기',atk:'공격',chg:'차지'
    })[m.toLowerCase()]);
    // Only translate abbreviated input sequences here. Move descriptions have
    // their own complete Korean lines, including touchscreen variants.
    if (!/[a-z]{2,}/i.test(keys.replace(/Space|Shift|SP|Ctrl|Enter|Esc/gi,''))) return keys;
  }
  return template(native);
}

function localizeText(node) {
  const source=node.data, parent=node.parentElement;
  if (!parent || !source.trim()) return;
  let ko;
  if (parent.id==='dlg-text') {
    // Keep the native reveal timing and voice animation as each line types.
    const full=window.game?.hud?.dlgCur?.text;
    if(full && full.startsWith(source)) {
      const line=lookup(full);
      if(line) ko=line.slice(0,Math.ceil(line.length*source.length/full.length));
    }
  }
  ko ??= lookup(source);
  if(!ko || ko===source.trim())return;
  node.data=source.replace(/^(\s*)[\s\S]*?(\s*)$/,(_,before,after)=>before+ko+after);
}

function translatesAttributes(el) {
  for(const attr of ['title','aria-label','alt','placeholder']) {
    const source=el.getAttribute(attr);
    if(!source)continue;
    const value=attr==='aria-label'&&source==='SP'?'SP 필살기':lookup(source);
    if(value && value!==source)el.setAttribute(attr,value);
  }
}

function localizeTree(root) {
  if(root.nodeType===Node.TEXT_NODE){localizeText(root);return;}
  if(root.nodeType!==Node.ELEMENT_NODE)return;
  translatesAttributes(root);
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode())) {
    if(node.nodeType===Node.TEXT_NODE)localizeText(node);
    else translatesAttributes(node);
  }
}

export function installKorean(app) {
  document.documentElement.lang='ko';
  document.title='건담무쌍 · 일년전쟁';
  // These sentences surround inline keycaps, names and external links. Give
  // them natural Korean word order without replacing any interactive element.
  const help=app.querySelector('#title .hint');
  const enter=help.querySelector('b');
  help.replaceChildren(enter,' 또는 클릭으로 시작 · 게임패드 지원');
  app.querySelector('#a2hs').innerHTML='아이폰에서는 <b>공유</b> → <b>홈 화면에 추가</b>를 선택한 뒤 홈 화면에서 실행하면 전체 화면으로 플레이할 수 있습니다.';
  app.querySelector('.combo-guide').innerHTML='기체 선택에서 기본 기체와 <b>전시 기체 '+archiveUnits.length+'기</b> 중 하나를 골라 출격하세요. <b>건탱크</b>는 협동 방에서 선택할 수 있습니다. <b>J</b>를 연속으로 누르면 격투를 이어갑니다. 몇 번째 타격 뒤에 <b>K</b>를 누르느냐에 따라 차지 공격이 달라집니다. 기체별 기술은 일시 정지 메뉴의 콤보 안내에서 확인하세요.';
  const credits=app.querySelector('#title .credit');
  credits.textContent='팬이 제작한 헌정 게임입니다. 소츠, 선라이즈, 반다이 남코와 제휴 관계가 없습니다.';
  app.querySelector('.title-inner').append(credits);
  for (const key of app.querySelectorAll('#title .controls b, #keys b')) {
    const row=key.parentElement;
    if (key.textContent==='L / Shift') key.textContent='Shift';
    else if (key.textContent==='L' && key.nextElementSibling?.textContent==='Shift') {
      key.nextSibling.remove();
      key.remove();
    } else continue;
    const guard=document.createElement(row.tagName);
    const cap=document.createElement('b');
    cap.textContent='L';
    guard.append(cap,' 길게 · 정면 방어');
    row.after(guard);
  }
  localizeTree(app);
  const drill=app.querySelector('#dr-keys');
  // The native tutorial lists L as a second boost key on keyboard drills.
  new MutationObserver(()=>{
    const rows=drill.querySelectorAll('.dr-seq');
    if(rows.length!==2)return;
    for(const key of rows[1].querySelectorAll('kbd'))if(key.textContent==='L')key.textContent='SHIFT';
    if(rows[0].textContent===rows[1].textContent){
      drill.querySelector('.dr-or')?.remove();
      rows[1].remove();
    }
  }).observe(drill,{childList:true});
  const observer=new MutationObserver(records=>{
    for(const record of records) {
      if(record.type==='characterData')localizeText(record.target);
      else if(record.type==='attributes')translatesAttributes(record.target);
      else for(const node of record.addedNodes)localizeTree(node);
    }
  });
  observer.observe(app,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','alt','placeholder']});
}
