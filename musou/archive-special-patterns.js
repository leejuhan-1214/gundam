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
  'gundam-f91':technique('M.E.P.E. · VSBR','금속 박리 잔상을 남기며 회피하고, 등에서 허리 양쪽으로 전개한 베스바를 교대로 쏜 뒤 두 문을 일제 발사한다.',0x95ffd8,'vsbr','dash',[
    rush(.07,4,{side:2.8,echo:true}),rush(.43,3,{side:-4.8,echo:true}),beam(.7,84,{source:'waist',side:-1,width:.95}),beam(.91,87,{source:'waist',side:1,width:.95}),burst(1.2,2,55,{source:'waist',width:.8})]),
  sinanju:technique('고기동 빔 액스 연격','추진기를 점화해 빔 액스로 두 번 돌파하고, 재차 틀어진 공격선에서 라이플을 발사한다.',0xff855e,'axe','dash',[
    rush(.07,5,{side:1.8,echo:true}),slash(.30,69,5.8,145),rush(.59,5,{side:-2.8}),slash(.77,95,6.8,215,{left:true}),beam(1.2,82,{weapon:'rifle'})]),
  'hi-nu':technique('핀 판넬 집중 포화','좌우 바인더에서 전개한 판넬이 집중 사격을 가한 뒤 여러 표적으로 사선을 나누고, 뉴 하이퍼 바주카의 폭발로 끝낸다.',0xb9a2ff,'remote','command',[
    bits(.05,6),volley(.44,14),volley(.72,15,{rotate:1}),volley(1.01,16,{rotate:2}),shell(1.33,1,90,{weapon:'launcher',radius:4.5}),cue(1.54,'recall')]),
  'gundam-mk-ii':technique('하이퍼 바주카 교대 사격','실드 쪽으로 짧게 비켜 라이플을 쏜 뒤, 좌우로 흩어진 적에게 바주카탄을 차례로 보낸다.',0xffbf72,'launcher','brace',[
    rush(.08,1,{side:3}),beam(.26,48,{weapon:'rifle'}),shell(.60,1,83,{weapon:'launcher',radius:4.3}),shell(.95,2,67,{targets:true,radius:3.8})]),
  'zeta-gundam':technique('웨이브 라이더 돌격','머리와 팔다리를 접고 실드를 기수에 결합한다. 양쪽 날개를 펼쳐 직선으로 돌파하며 경로에 닿는 적을 들이받고, 변형을 풀어 하이퍼 메가 런처로 후속 포격한다.',0xff8fbd,'hypermega','brace',[aim(.05),beam(.32,67,{width:1.3,splash:6}),beam(.85,74,{offset:1,width:1.4,splash:6}),beam(1.43,88,{width:1.7,splash:8})]),
  'gundam-alex':technique('양팔 90mm 개틀링','상체를 낮춰 양 팔뚝을 교대로 들며 좌우로 탄막을 옮긴다. 마지막에는 두 총구가 중앙에 집중한다.',0xffca69,'gatling','guns',[
    ...repeat(7,.13,.16,(t,i)=>burst(t,2,13,{source:'forearm',side:i%2?1:-1,spread:.06,sweep:(i-3)*.060,bullet:true})),burst(1.43,4,23,{source:'forearm',spread:.1,bullet:true})]),
  'gundam-ez8':technique('전탄 발사','지면에 버티고 서서 라이플, 흉부 기관총, 두부 발칸을 높이와 간격을 바꿔 교대로 쏟아붓는다.',0xffc78b,'rifle','guns',[
    beam(.10,68),burst(.29,3,13,{source:'belly',bullet:true,spread:.12}),burst(.49,3,12,{source:'head',bullet:true,spread:.17}),beam(.76,68),burst(.92,4,13,{source:'belly',bullet:true,spread:.2}),burst(1.13,4,15,{source:'head',bullet:true,spread:.12})]),
  'gundam-ground-type':technique('180mm 캐논 엄호 사격','한쪽 무릎을 꿇고 캐논을 고정한다. 연속으로 쏜 대구경 포탄이 적 대열의 앞·중앙·뒤를 차례로 때린다.',0xffca7a,'cannon','kneel',[
    aim(.02),shell(.47,1,80,{depth:-2,radius:4}),shell(.86,1,86,{radius:4.8}),shell(1.30,1,96,{depth:3,radius:5.6})]),
  'ex-s-gundam':technique('리플렉터 인컴 · 빔 스마트건','유선 반사기를 양옆으로 쏘아 보내고, 스마트건의 빔을 반사기에 튕겨 표적의 측면으로 보낸다.',0x9ad9ff,'remote','brace',[
    bits(.06,2),cue(.57,'reflect',{damage:101,lane:0}),cue(.94,'reflect',{damage:94,lane:1}),beam(1.30,81,{weapon:'rifle',width:1.1}),cue(1.52,'recall')]),
  virtue:technique('GN 바주카 버스트 모드','GN 필드를 펼쳐 자세를 고정하고, 흉부에 연결한 바주카의 포구를 넓혀 고출력 빔을 지속 발사한다.',0xb8ffb5,'cannon','brace',[
    cue(.03,'shield'),aim(.22),charge(.49),beam(.86,76,{fixed:true,width:1.4}),beam(1.13,88,{fixed:true,width:1.9}),beam(1.40,102,{fixed:true,width:2.2})]),
};
for (const p of Object.values(archiveSpecials)) p.cues.sort((a,b)=>a.at-b.at);

// Second beats of the ground techniques keep their original weapon choreography.
const groundFinish={
  sazabi:[volley(1.53,25,{targets:true,splash:4.5}),burst(1.96,3,31,{source:'belly',spread:.32,width:1}),volley(2.36,26,{targets:true,rotate:2,splash:4.8}),burst(2.85,3,40,{source:'belly',spread:.24,splash:5}),cue(3.13,'recall')],
  'gundam-f91':[rush(1.55,3,{side:4,echo:true}),beam(1.95,63,{source:'waist',side:-1,width:1.4,splash:5}),beam(2.36,63,{source:'waist',side:1,width:1.4,splash:5}),burst(2.95,2,50,{source:'waist',width:1.45,splash:7})],
  sinanju:[rush(1.48,6,{side:2.2,echo:true}),slash(1.80,60,7,300,{weapon:'axe'}),slash(2.23,67,8,340,{left:true}),rush(2.53,4,{side:-2}),slash(3.02,82,9,360)],
  'hi-nu':[volley(1.78,22,{targets:true,splash:4.9}),volley(2.18,21,{targets:true,rotate:2}),volley(2.59,25,{targets:true,rotate:4,splash:5.5}),shell(3.05,2,65,{targets:true,radius:7.5}),cue(3.26,'recall')],
  'gundam-mk-ii':[shell(1.43,1,64,{radius:6,offset:1}),rush(1.85,2,{side:-3}),shell(2.13,2,50,{targets:true,radius:6.6,offset:2}),shell(2.86,2,61,{targets:true,radius:8,offset:1})],
  'gundam-alex':[...repeat(7,1.66,.19,(t,i)=>burst(t,3,16,{source:'forearm',targets:true,offset:i,bullet:true})),rush(2.94,7,{side:2.8}),slash(3.21,90,9.2,360,{weapon:'saber'}),slash(3.64,82,9.7,355,{left:false,spin:true})],
  'gundam-ez8':[...repeat(5,1.48,.25,(t,i)=>burst(t,4,16,{source:i%2?'head':'belly',targets:true,offset:i,bullet:true})),burst(2.92,3,49,{targets:true,width:.95,splash:6.8}),burst(3.44,2,51,{targets:true,offset:2,width:1.1,splash:7})],
  'gundam-ground-type':[shell(1.73,1,68,{offset:2,radius:6.4}),shell(2.17,1,73,{offset:1,radius:7}),shell(2.62,1,75,{offset:3,radius:7.4}),shell(3.14,1,83,{radius:8.5})],
  'ex-s-gundam':[cue(1.76,'reflect',{damage:56,lane:1,offset:2,splash:5}),cue(2.16,'reflect',{damage:59,lane:0,offset:1,splash:5}),cue(2.54,'reflect',{damage:64,lane:1,offset:3,splash:5}),beam(3.03,80,{width:1.7,splash:7}),cue(3.27,'recall')],
  virtue:[...repeat(5,1.68,.30,(t,i)=>beam(t,50,{width:2.1,splash:5.8,offset:[1,2,0,3,0][i]})),beam(3.16,85,{width:2.6,splash:8.5})],
};
for(const [id,finish] of Object.entries(groundFinish)){
  const p=archiveSpecials[id];
  p.cues=p.cues.filter(action=>action.kind!=='recall').concat(finish);
}
export const aerialSpecials={
  sazabi:technique('판넬 포위망 · 공중 교차 포화','판넬 여섯 기가 적 대열을 나눠 맡고 사자비가 측면을 선회하며 복부 입자포를 쏜다.',0x88ff79,'remote','orbit',[
    bits(.04,6),volley(.46,25,{targets:true}),burst(.83,3,37,{source:'belly',targets:true}),volley(1.21,34,{targets:true,rotate:2,splash:4.8}),
    burst(1.62,3,38,{source:'belly',targets:true,offset:1}),volley(2.08,28,{targets:true,rotate:4}),volley(2.54,35,{targets:true,rotate:1,splash:5.2}),burst(3.05,3,44,{source:'belly',targets:true,splash:7}),cue(3.30,'recall')]),
  'gundam-f91':technique('M.E.P.E. 공중 교차 베기','잔상을 남기며 좌우로 교차하고, 낮게 파고들어 빔 사벨 두 자루로 회전 베기를 잇는다.',0x95ffd8,'dual','cross',[
    cue(.06,'echo'),slash(.49,67,7.3,300,{spin:true}),cue(.86,'echo'),slash(1.18,73,7.7,315,{left:true,spin:true}),
    cue(1.57,'echo'),slash(1.94,80,8,360,{spin:true}),cue(2.32,'echo'),slash(2.65,81,8.2,360,{left:true,spin:true}),slam(3.10,125,9)]),
  sinanju:technique('빔 액스 나선 강습','양손의 빔 액스를 펴고 적진을 낮게 휘돌며 연속으로 베고 수직으로 내려찍는다.',0xff855e,'axe','helix',[
    slash(.41,66,7,300,{spin:true}),slash(.87,66,7.6,330,{left:true,spin:true}),slash(1.31,72,8,350,{spin:true}),
    slash(1.79,77,8,360,{left:true,spin:true}),cue(2.16,'charge'),slash(2.62,86,8.7,360,{spin:true}),slam(3.17,100,9.4)]),
  'hi-nu':technique('핀 판넬 입체 십자포화','기체가 옆으로 빠지며 핀 판넬을 분산시킨다. 반대편 판넬끼리 사선을 교차하고 바주카로 마무리한다.',0xb9a2ff,'remote','orbit',[
    bits(.03,6),...repeat(7,.46,.35,(t,i)=>volley(t,25,{targets:true,rotate:i,splash:i%2===0?5:0})),shell(3.02,2,76,{weapon:'launcher',targets:true,radius:8}),cue(3.30,'recall')]),
  'gundam-mk-ii':technique('실드 강하 · 사벨 회전참','실드를 앞세워 강하한 뒤 빔 사벨로 착지 지점 주위를 연달아 베어낸다.',0xffa8d4,'saber','dive',[
    cue(.06,'charge'),slam(.59,83,7.6),slash(1.03,76,7.7,285),slash(1.56,77,8.2,325,{left:true}),slash(2.11,80,8.5,360,{spin:true}),slash(2.62,82,9,360,{left:true,spin:true}),slam(3.12,96,9.3)]),
  'zeta-gundam':technique('웨이브 라이더 급강하 폭격','변형 후 고도를 올리고 기체를 기울여 빔 라이플로 지상을 훑는다. 마지막 선회에서 적진에 급강하한다.',0xff8fbd,'rifle','flyby',[
    ...repeat(6,.28,.43,(t,i)=>beam(t,65,{offset:i,range:52,width:1.15,splash:5.8})),beam(2.98,92,{width:1.45,splash:7}),slam(3.30,110,9)]),
  'gundam-alex':technique('90mm 개틀링 저공 소사','좌우로 뱅크를 바꾸며 양팔 개틀링으로 부채꼴 탄막을 세 번 가르고, 사벨로 착지한다.',0xffca69,'gatling','strafe',[
    ...repeat(12,.16,.22,(t,i)=>burst(t,4,20,{source:'forearm',side:i%2?1:-1,targets:true,offset:i,bullet:true})),slash(3.00,108,9,360,{weapon:'saber',spin:true}),slam(3.26,85,8)]),
  'gundam-ez8':technique('급강하 라이플 제압사격','상승하며 두부 발칸을 흩뿌린 뒤 활강하며 빔 라이플로 대열을 가로지른다.',0xffc78b,'rifle','strafe',[
    ...repeat(5,.16,.25,(t,i)=>burst(t,4,17,{source:'head',bullet:true,targets:true,offset:i})),...repeat(5,1.49,.36,(t,i)=>beam(t,69,{offset:i,width:1.14,splash:5.8})),beam(3.23,86,{width:1.4,splash:7.5})]),
  'gundam-ground-type':technique('180mm 도약 탄막','포를 아래로 겨눈 채 반동으로 뒤로 빠지며 적 대열에 연속 착탄시킨다.',0xffca7a,'cannon','recoil',[
    ...repeat(6,.20,.47,(t,i)=>shell(t,1,69,{offset:[0,2,1,3,2,0][i],radius:6.8})),shell(3.14,2,72,{targets:true,radius:8.2})]),
  'ex-s-gundam':technique('인컴 교차 반사 · 고속 이탈','반사기를 좌우에 띄우고 기체가 측면으로 파고든다. 빔 스마트건의 반사광이 서로 다른 적을 번갈아 관통한다.',0x9ad9ff,'remote','strafe',[
    bits(.02,2),...repeat(6,.46,.41,(t,i)=>cue(t,'reflect',{lane:i%2,damage:73,offset:i,splash:5.1})),beam(3.22,83,{weapon:'rifle',width:1.6,splash:7.8}),cue(3.42,'recall')]),
  virtue:technique('GN 캐논 하강 포격','GN 필드 안에서 상승한 뒤 양쪽 GN 캐논으로 적진을 넓게 포격한다.',0xb8ffb5,'cannon','recoil',[
    cue(.04,'shield'),...repeat(6,.38,.43,(t,i)=>burst(t,2,48,{source:'battery',targets:true,offset:i,width:1.3,splash:5.2})),beam(3.12,101,{width:2.1,splash:8.8})]),
};
