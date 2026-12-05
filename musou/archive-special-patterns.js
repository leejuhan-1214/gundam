// Each entry is an authored sequence. Times are offsets from the end of the
// wind-up, in game seconds. The same cues drive the attack pose and its weapon.
const cue = (at, kind, fields = {}) => ({at, kind, ...fields});
const beam = (at, damage, options = {}) => cue(at, 'beam', {damage, ...options});
const burst = (at, count, damage, options = {}) => cue(at, 'burst', {count,damage,...options});
const shell = (at, count, damage, options = {}) => cue(at, 'shell', {count,damage,...options});
const slash = (at, damage, reach, arc, options = {}) => cue(at, 'slash', {damage,reach,arc,...options});
const slam = (at, damage, reach) => cue(at, 'slam', {damage,reach});
const bits = (at, count) => cue(at, 'deploy', {count});
const volley = (at, damage, options = {}) => cue(at,'volley',{damage,...options});
const rush = (at, dist, options = {}) => cue(at,'rush',{dist,...options});
const charge = at => cue(at,'charge');
const aim = at => cue(at,'sight');
const repeat = (count,start,step,fn) => Array.from({length:count}, (_,i)=>fn(start+i*step,i));
const technique = (name, description, color, weapon, choreography, cues) =>
  ({name,description,color,weapon,choreography,cues});

export const archiveSpecials = {
  sazabi:technique('복부 메가 입자포 · 판넬 협공','좌우 컨테이너에서 나온 판넬이 표적을 협공하고, 복부의 확산 메가 입자포가 전방을 쓸어낸다.',0x88ff79,'remote','brace',[
    bits(.04,6),volley(.50,23),cue(.72,'charge',{source:'belly'}),burst(1.09,5,45,{spread:.38,width:.70,source:'belly'}),cue(1.35,'recall')]),
  freedom:technique('하이맷 풀 버스트','날개를 펴고 양옆의 플라즈마 수렴포와 레일건, 중앙 빔 라이플로 여러 표적을 동시에 조준한다.',0x79e8ff,'fullburst','wing',[
    charge(.05),cue(.30,'lock-fan',{count:5}),burst(.62,5,48,{battery:true,targets:true,spread:.25}),burst(.92,5,50,{battery:true,targets:true,spread:.22}),beam(1.26,80,{width:.85,color:0x77ff9f})]),
  'gundam-f91':technique('M.E.P.E. · VSBR','금속 박리 잔상을 남기며 회피하고, 등에서 허리 양쪽으로 전개한 베스바를 교대로 쏜 뒤 두 문을 일제 발사한다.',0x95ffd8,'vsbr','dash',[
    rush(.07,4,{side:2.8,echo:true}),rush(.43,3,{side:-4.8,echo:true}),beam(.7,84,{source:'waist',side:-1,width:.95}),beam(.91,87,{source:'waist',side:1,width:.95}),burst(1.2,2,55,{source:'waist',width:.8})]),
  sinanju:technique('고기동 빔 액스 연격','추진기를 점화해 빔 액스로 두 번 돌파하고, 재차 틀어진 공격선에서 라이플을 발사한다.',0xff855e,'axe','dash',[
    rush(.07,5,{side:1.8,echo:true}),slash(.30,69,5.8,145),rush(.59,5,{side:-2.8}),slash(.77,95,6.8,215,{left:true}),beam(1.2,82,{weapon:'rifle'})]),
  'hi-nu':technique('핀 판넬 집중 포화','좌우 바인더에서 전개한 판넬이 한 표적에 세 차례 사격하고, 뉴 하이퍼 바주카의 폭발로 끝낸다.',0xb9a2ff,'remote','command',[
    bits(.05,6),volley(.44,14),volley(.72,15,{rotate:1}),volley(1.01,16,{rotate:2}),shell(1.33,1,90,{weapon:'launcher',radius:4.5}),cue(1.54,'recall')]),
  'gundam-mk-ii':technique('하이퍼 바주카 교대 사격','실드 쪽으로 짧게 비켜 라이플을 쏜 뒤, 좌우로 흩어진 적에게 바주카탄을 차례로 보낸다.',0xffbf72,'launcher','brace',[
    rush(.08,1,{side:3}),beam(.26,48,{weapon:'rifle'}),shell(.60,1,83,{weapon:'launcher',radius:4.3}),shell(.95,2,67,{targets:true,radius:3.8})]),
  'zeta-gundam':technique('웨이브 라이더 돌격','빔을 선행 발사하고 기체를 수평으로 접어 긴 거리를 돌진한다. 돌진 경로와 기수 끝의 충격이 각각 타격한다.',0xff8fbd,'rifle','flight',[
    beam(.08,58),rush(.44,8,{echo:true,ram:67}),rush(.68,7,{echo:true,ram:70}),slam(1.02,92,5)]),
  'gundam-alex':technique('양팔 90mm 개틀링','상체를 낮춰 양 팔뚝을 교대로 들며 좌우로 탄막을 옮긴다. 마지막에는 두 총구가 중앙에 집중한다.',0xffca69,'gatling','guns',[
    ...repeat(7,.13,.16,(t,i)=>burst(t,2,13,{source:'forearm',side:i%2?1:-1,spread:.06,sweep:(i-3)*.060,bullet:true})),burst(1.43,4,23,{source:'forearm',spread:.1,bullet:true})]),
  'gundam-ez8':technique('전탄 발사','지면에 버티고 서서 라이플, 흉부 기관총, 두부 발칸을 높이와 간격을 바꿔 교대로 쏟아붓는다.',0xffc78b,'rifle','guns',[
    beam(.10,68),burst(.29,3,13,{source:'belly',bullet:true,spread:.12}),burst(.49,3,12,{source:'head',bullet:true,spread:.17}),beam(.76,68),burst(.92,4,13,{source:'belly',bullet:true,spread:.2}),burst(1.13,4,15,{source:'head',bullet:true,spread:.12})]),
  'gundam-ground-type':technique('180mm 캐논 엄호 사격','한쪽 무릎을 꿇고 캐논을 고정한다. 세 발의 대구경 포탄이 적 대열의 앞·중앙·뒤를 차례로 때린다.',0xffca7a,'cannon','kneel',[
    aim(.02),shell(.47,1,80,{depth:-2,radius:4}),shell(.86,1,86,{radius:4.8}),shell(1.30,1,96,{depth:3,radius:5.6})]),
  'ex-s-gundam':technique('리플렉터 인컴 · 빔 스마트건','유선 반사기를 양옆으로 쏘아 보내고, 스마트건의 빔을 반사기에 튕겨 표적의 측면으로 보낸다.',0x9ad9ff,'remote','brace',[
    bits(.06,2),cue(.57,'reflect',{damage:101,lane:0}),cue(.94,'reflect',{damage:94,lane:1}),beam(1.30,81,{weapon:'rifle',width:1.1}),cue(1.52,'recall')]),
  virtue:technique('GN 바주카 버스트 모드','GN 필드를 펼쳐 자세를 고정하고, 흉부에 연결한 바주카의 포구를 넓혀 고출력 빔을 지속 발사한다.',0xb8ffb5,'cannon','brace',[
    cue(.03,'shield'),aim(.22),charge(.49),beam(.86,76,{fixed:true,width:1.4}),beam(1.13,88,{fixed:true,width:1.9}),beam(1.40,102,{fixed:true,width:2.2})]),
  'dynames-repair-iii':technique('GN 바주카 · 정밀 저격','조준 센서를 켜고 먼 표적을 고정한다. 예광선 이후 같은 사선을 꿰뚫는 고밀도 단발을 발사한다.',0x95f7b5,'sniper','kneel',[
    aim(.02),charge(.45),beam(1.04,235,{fixed:true,width:1.0,range:78,shock:32})])
};
for (const p of Object.values(archiveSpecials)) p.cues.sort((a,b)=>a.at-b.at);
