// The viewer is loaded on request. Its isolated WebGL context can be released without
// disposing a material, animated skeleton or texture in the running campaign.
import {modelReferences} from './model-references.js';
const FED='지구연방군', ZEON='지온 공국군';
const units=[
  ['rx78','RX-78-2','건담',FED,'모빌슈트','화이트 베이스에 배치된 V작전의 근접전용 모빌슈트.'],
  ['g3','RX-78-3','G-3 건담',FED,'모빌슈트','건담의 형상을 회색과 보랏빛으로 재현한 게임 내 선택 도장.'],
  ['guncannon','RX-77-2','건캐논',FED,'모빌슈트','양어깨에 실은 대구경 캐논으로 건담을 엄호한다.'],
  ['guntank','RX-75-4','건탱크',FED,'모빌슈트','궤도식 차체 위로 장거리 포격용 주포 두 문이 길게 뻗는다.'],
  ['core-fighter','FF-X7','코어 파이터',FED,'전투기','건담의 조종석과 동력부를 겸하는 소형 전투기.'],
  ['white-base','SCV-70','화이트 베이스',FED,'강습상륙함','함수의 두 격납고에서 모빌슈트를 발진시키는 페가수스급 모함.'],
  ['medea','MEDEA','미데아',FED,'수송기','동체 아래 탈착식 화물 모듈로 화이트 베이스에 보급품을 나른다.'],
  ['shuttle','SHUTTLE','구조 셔틀',FED,'구조정','캠페인에서 회수와 탈출에 쓰이는 소형 구조정.'],
  ['zaku-i','MS-05B','자쿠 I',ZEON,'모빌슈트','한쪽 어깨의 장갑과 동력 파이프가 드러나지 않는 외장이 특징인 초기형.'],
  ['zaku','MS-06F','자쿠 II',ZEON,'모빌슈트','모노아이와 한쪽 어깨의 사각 실드를 갖춘 지온의 주력 양산기.'],
  ['char-zaku','MS-06S','샤아 전용 자쿠 II',ZEON,'모빌슈트','붉은 장갑과 머리의 지휘관용 안테나로 알아볼 수 있는 샤아의 기체.'],
  ['gouf','MS-07B','구프',ZEON,'모빌슈트','푸른 장갑과 굽은 어깨 스파이크를 지닌 람바 랄의 육전용 기체.'],
  ['dom','MS-09','돔',ZEON,'모빌슈트','중장갑 다리의 호버 장치로 지상을 활주하는 검은 삼연성의 기체.'],
  ['rick-dom','MS-09R','릭 돔',ZEON,'모빌슈트','돔의 외형을 바탕으로 배면과 다리의 추진계를 우주전에 맞춘 기체.'],
  ['gogg','MSM-03','곡그',ZEON,'수륙양용 모빌슈트','두꺼운 흉부 장갑과 접히는 발톱을 갖춘 수륙양용기.'],
  ['acguy','MSM-04','앗가이',ZEON,'수륙양용 모빌슈트','넓은 머리와 둥근 몸통을 갖춘 잠입용 기체.'],
  ['zgok','MSM-07','즈고크',ZEON,'수륙양용 모빌슈트','낮은 머리와 집게발 형태의 팔에 사격과 근접전 무장을 모았다.'],
  ['char-zgok','MSM-07S','샤아 전용 즈고크',ZEON,'수륙양용 모빌슈트','샤아가 자브로 공략에서 몰았던 붉은 수륙양용기.'],
  ['gyan','YMS-15','걍',ZEON,'모빌슈트','마 쿠베의 전용기로, 가느다란 검과 원형 실드를 장비한다.'],
  ['gelgoog','MS-14A','겔구그',ZEON,'모빌슈트','빔 라이플을 정식으로 채용한 지온의 후기 주력기.'],
  ['char-gelgoog','MS-14S','샤아 전용 겔구그',ZEON,'모빌슈트','일년전쟁 말기에 샤아가 운용한 붉은 선행 양산형 겔구그.'],
  ['adzam','MAX-03','앗잠',ZEON,'모빌아머','네 개의 착륙 다리를 펼치는 지상 실험용 모빌아머.'],
  ['grabro','MAM-07','그라브로',ZEON,'수중 모빌아머','물속에서 고속으로 접근해 거대한 두 집게로 상대를 붙잡는다.'],
  ['bigro','MA-05','비그로',ZEON,'우주 모빌아머','대형 추진기와 돌출된 클로 암을 지닌 우주전용 기체.'],
  ['zakrello','MA-04X','자쿠레로',ZEON,'우주 모빌아머','커다란 송곳니와 좌우의 낫 모양 팔이 드러나는 시험기.'],
  ['big-zam','MA-08','빅 잠',ZEON,'모빌아머','솔로몬에서 도즐 자비가 탑승한 거대한 이족 보행 병기.'],
  ['brau-bro','MAN-03','브라우 브로',ZEON,'뉴타입 전용 모빌아머','유선식 포대를 분리해 여러 방향에서 사격하는 시험기.'],
  ['elmeth','MAN-08','엘메스',ZEON,'뉴타입 전용 모빌아머','라라아 슨이 탑승하며, 무선 공격 단말 비트를 운용한다.'],
  ['zeong','MSN-02','지옹',ZEON,'모빌슈트','거대한 스커트의 추진기와 유선식 전완부를 갖춘 샤아의 마지막 기체.'],
  ['gaw','GAW','가우',ZEON,'공격항모','넓은 주익과 모빌슈트 격납고를 갖춘 지온의 공중 항모.']
];
const byId=new Map(units.map(unit=>[unit[0],unit]));
const asset=name=>import.meta.resolve(name);
let session=null,stylesheet;
function loadStyle(){
  if(stylesheet)return stylesheet;
  stylesheet=new Promise((resolve,reject)=>{
    const link=document.createElement('link');link.rel='stylesheet';link.href=asset('./model-gallery.css');
    link.onload=resolve;link.onerror=()=>{stylesheet=null;link.remove();reject(new Error('기체 도감 스타일을 열 수 없습니다.'));};
    document.head.append(link);
  });
  return stylesheet;
}
function element(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function button(cls,name,text=name){
  const b=element('button',cls,text);b.type='button';b.setAttribute('aria-label',name);b.title=name;return b;
}
function symbol(path){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',path);svg.append(p);return svg;
}
function iconButton(name,path){
  const control=button('mg-icon',name,'');control.append(symbol(path));return control;
}
function sourceLink(label,url){
  const link=element('a','mg-source',label);
  link.href=url;link.target='_blank';link.rel='noopener noreferrer';
  return link;
}

export function openModelGallery({opener=document.activeElement,initial='rx78'}={}){
  if(session)return session;
  session=mountGallery(opener,initial).finally(()=>{session=null;});return session;
}
async function mountGallery(opener,initial){
  await loadStyle();
  const dialog=element('dialog','mg-dialog');dialog.id='model-gallery';dialog.setAttribute('aria-labelledby','mg-title');
  const head=element('header','mg-head'),title=element('h2','','기체 도감');title.id='mg-title';
  const total=element('span','mg-total',units.length+'기'),close=iconButton('도감 닫기','M6 6l12 12M18 6L6 18');
  head.append(title,total,close);
  const layout=element('div','mg-layout'),side=element('nav','mg-side'),groups=element('div','mg-factions'),list=element('div','mg-list');
  side.setAttribute('aria-label','수록 기체');groups.setAttribute('role','group');groups.setAttribute('aria-label','소속 필터');
  const mobile=element('select','mg-select');mobile.setAttribute('aria-label','전시할 기체');
  const detail=element('section','mg-detail'),caption=element('div','mg-caption'),code=element('span','mg-code'),name=element('h3','mg-name');
  const classification=element('span','mg-class'),about=element('p','mg-about'),titleline=element('div','mg-titleline');
  const sources=element('div','mg-sources'),meta=element('div','mg-meta');
  meta.append(code,sources);titleline.append(name,classification);caption.append(meta,titleline,about);detail.setAttribute('aria-label','선택 기체');
  const viewport=element('div','mg-viewport'),frame=element('iframe','mg-frame');frame.title='3D 기체 관찰 화면';
  const feedback=element('div','mg-feedback'),status=element('span','','3D 모델을 불러오는 중…'),retry=button('mg-retry','다시 불러오기');
  status.setAttribute('role','status');retry.hidden=true;feedback.append(status,retry);viewport.append(frame,feedback);
  const toolbar=element('div','mg-tools'),hint=element('span','mg-hint','드래그로 회전 · 휠 또는 두 손가락으로 확대');
  const controls=element('div','mg-controls'),out=iconButton('축소','M5 12h14'),inside=iconButton('확대','M5 12h14M12 5v14'),fit=iconButton('화면에 맞추기','M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5');
  controls.append(out,inside,fit);toolbar.append(hint,controls);detail.append(caption,viewport,toolbar);side.append(groups,list,mobile);layout.append(side,detail);dialog.append(head,layout);
  const filterLabels=['전체',FED,ZEON],filterButtons=[],buttons=new Map();
  for(const f of filterLabels){
    const b=button('mg-filter',f);groups.append(b);filterButtons.push(b);
    b.onclick=()=>filter(f,true);
  }
  let current=byId.has(initial)?initial:'rx78',faction='전체',ready=false,failedStartup=false;
  let referenceFrame=null;
  const gameHint=hint.textContent;
  function closeReference(){
    referenceFrame?.remove();referenceFrame=null;
    frame.hidden=false;controls.hidden=false;hint.textContent=gameHint;
    viewport.removeAttribute('data-reference');
  }
  function displaySources(id){
    closeReference();sources.replaceChildren();
    const ref=modelReferences[id];
    if(!ref)return;
    if(ref.model){
      const label=ref.usesModel?'원본 3D':'참고 3D';
      const toggle=button('mg-source',label);
      toggle.setAttribute('aria-pressed','false');
      toggle.onclick=()=>{
        if(referenceFrame){
          closeReference();toggle.textContent=label;
        }else{
          referenceFrame=element('iframe','mg-reference-frame');
          referenceFrame.title=byId.get(id)[2]+' 참고 3D · '+ref.artist;
          referenceFrame.allow='fullscreen';referenceFrame.allowFullscreen=true;
          referenceFrame.referrerPolicy='strict-origin-when-cross-origin';
          referenceFrame.src='https://sketchfab.com/models/'+ref.model+'/embed?autostart=1';
          viewport.append(referenceFrame);viewport.setAttribute('data-reference','true');
          frame.hidden=true;controls.hidden=true;hint.textContent=ref.artist+' · ';
          hint.append(sourceLink('Sketchfab에서 열기','https://sketchfab.com/models/'+ref.model));
          toggle.textContent='게임 모델';
        }
        toggle.title=toggle.textContent;toggle.setAttribute('aria-label',toggle.textContent);
        toggle.setAttribute('aria-pressed',String(Boolean(referenceFrame)));
      };
      sources.append(toggle);
    }
    if(ref.source)sources.append(sourceLink('Blender 원본',ref.source));
    if(ref.study)sources.append(sourceLink('참고 3D 작품',ref.study));
    if(ref.kit)sources.append(sourceLink('실물 모형',ref.kit));
    sources.append(sourceLink('공식 설정화',ref.design));
  }
  for(const record of units){
    const b=button('mg-record',record[2],'');b.dataset.id=record[0];b.dataset.faction=record[3];
    b.append(element('span','mg-record-code',record[1]),element('span','mg-record-name',record[2]));
    b.onclick=()=>select(record[0]);list.append(b);buttons.set(record[0],b);
  }
  function filter(which,choose){
    faction=which;filterButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(filterLabels[i]===which)));
    mobile.replaceChildren();
    for(const side of [FED,ZEON]){
      if(which!=='전체'&&side!==which)continue;
      const g=element('optgroup');g.label=side;
      for(const r of units.filter(r=>r[3]===side))g.append(new Option(r[1]+' · '+r[2],r[0]));
      mobile.append(g);
    }
    for(const b of buttons.values())b.hidden=which!=='전체'&&b.dataset.faction!==which;
    if(choose&&which!=='전체'&&byId.get(current)[3]!==which)select(units.find(r=>r[3]===which)[0]);
    else mobile.value=current;
  }
  const signal=(cmd,value)=>{if(ready)frame.contentWindow?.postMessage({gallery:'command',cmd,value},location.origin);};
  function select(id){
    current=id;const r=byId.get(id);mobile.value=id;code.textContent=r[1];name.textContent=r[2];
    displaySources(id);
    classification.textContent=r[3]+' / '+r[4];about.textContent=r[5];
    buttons.forEach((b,key)=>{if(key===id)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
    if(failedStartup)return;
    feedback.hidden=false;retry.hidden=true;status.textContent='3D 모델을 불러오는 중…';
    viewport.setAttribute('aria-busy','true');signal('model',id);
  }
  mobile.onchange=()=>select(mobile.value);
  list.onkeydown=e=>{
    const keys={ArrowDown:1,ArrowUp:-1,Home:-Infinity,End:Infinity};
    if(!Object.hasOwn(keys,e.key))return;
    const options=[...buttons.values()].filter(b=>!b.hidden),start=options.indexOf(document.activeElement);
    if(start<0)return;
    e.preventDefault();e.stopPropagation();
    const idx=Math.max(0,Math.min(options.length-1,start+keys[e.key]));options[idx].focus();select(options[idx].dataset.id);
  };
  out.onclick=()=>signal('zoom',.8);inside.onclick=()=>signal('zoom',1.25);fit.onclick=()=>signal('fit');
  close.onclick=()=>dialog.close();dialog.oncancel=e=>{e.preventDefault();dialog.close();};
  dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();dialog.close();}};
  dialog.onkeyup=e=>e.stopPropagation();
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
  const abort=new AbortController();
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.gallery!=='stage')return;
    const {type,id}=e.data;
    if(type==='close'){dialog.close();return;}
    if(type==='ready'){ready=true;signal('model',current);return;}
    if(type==='boot-error'){failedStartup=true;}
    else if(id!==current)return;
    if(type==='loaded'){feedback.hidden=true;viewport.setAttribute('aria-busy','false');}
    if(type==='error'||type==='boot-error'){
      viewport.setAttribute('aria-busy','false');feedback.hidden=false;retry.hidden=false;
      status.textContent=type==='boot-error'?'이 기기에서 3D 화면을 시작하지 못했습니다.':'모델을 가져오지 못했습니다.';
    }
  },{signal:abort.signal});
  function loadStage(){
    ready=false;failedStartup=false;select(current);
    // A separate module registry isolates the campaign's pooled geometry and textures.
    // All URLs come from this module and the frame inherits the document's origin.
    const src=asset('./model-gallery-stage.js');
    const importMap=document.getElementById?.('release-imports')?.textContent || JSON.stringify({imports:{three:asset('./vendor/three.module.min.js')}});
    frame.srcdoc='<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>3D 기체 관찰</title><style>html,body,canvas{width:100%;height:100%;margin:0;display:block;overflow:hidden}html{color-scheme:dark;background:radial-gradient(ellipse at 48% 53%,#516671 0%,#344953 39%,#1e303a 71%,#17242c 100%)}body,canvas{background:transparent}canvas{touch-action:none;cursor:grab;outline:0}canvas:active{cursor:grabbing}canvas:focus-visible{outline:2px solid #eba956;outline-offset:-3px}</style><canvas tabindex="0" aria-label="3D 기체. 방향키로 회전, 더하기와 빼기로 확대와 축소, Home 키로 처음 시점 복원."></canvas><script type="importmap">'+importMap+'</script><script type="module">try { await import('+JSON.stringify(src)+'); } catch { parent.postMessage({gallery:"stage",type:"boot-error"},'+JSON.stringify(location.origin)+'); }</script></html>';
  }
  retry.onclick=()=>failedStartup?loadStage():select(current);
  filter(faction,false);select(current);document.body.append(dialog);
  const closed=new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
  try{
    dialog.showModal();close.focus({preventScroll:true});buttons.get(current).scrollIntoView({block:'nearest'});loadStage();await closed;
  }finally{
    abort.abort();try{frame.contentWindow?.releaseModelGallery?.();}catch{}
    dialog.remove();if(opener?.isConnected)opener.focus({preventScroll:true});
  }
}
