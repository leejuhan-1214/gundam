// Each entry is an authored sequence. Times are offsets from the end of the
// wind-up, in game seconds. The same cues drive the attack pose and its weapon.
const cue = (at, kind, fields = {}) => ({at, kind, ...fields});
const beam = (at, damage, options = {}) => cue(at, 'beam', {damage, ...options});
const burst = (at, count, damage, options = {}) => cue(at, 'burst', {count,damage,...options});
const shell = (at, count, damage, options = {}) => cue(at, 'shell', {count,damage,...options});
const slash = (at, damage, reach, arc, options = {}) => cue(at, 'slash', {damage,reach,arc,...options});
const slam = (at, damage, reach) => cue(at, 'slam', {damage,reach});
const bits = (at, count, formation) => cue(at, 'deploy', {count, formation});
const volley = (at, damage, options = {}) => cue(at,'volley',{damage,...options});
const rush = (at, dist, options = {}) => cue(at,'rush',{dist,...options});
const charge = at => cue(at,'charge');
const aim = at => cue(at,'sight');
const repeat = (count,start,step,fn) => Array.from({length:count}, (_,i)=>fn(start+i*step,i));
const technique = (name, description, color, weapon, choreography, cues) =>
  ({name,description,color,weapon,choreography,cues});

export const archiveSpecials = {
  'nu-gundam':technique('핀 판넬 포위 사격','핀 판넬 여섯 기가 적을 둘러싸고 교차 사격한 뒤 빔 라이플로 마무리한다.',0x81eaff,'remote','command',[
    bits(.06,6,'ring'),volley(.52,24),volley(.90,24,{rotate:1}),beam(1.34,104,{width:.95}),cue(1.5,'recall')]),
  sazabi:technique('복부 메가 입자포 · 판넬 협공','판넬이 양옆의 적을 묶고, 기체 중앙에서 발사한 확산 메가 입자포가 전방을 쓸어낸다.',0x88ff79,'remote','brace',[
    bits(.04,6,'flanks'),volley(.50,23,{spreadTargets:true}),charge(.72),burst(1.09,5,45,{spread:.38,width:.70,belly:true}),cue(1.35,'recall')]),
  'hyaku-shiki':technique('메가 바주카 런처','기체를 낮추고 대형 런처의 사선을 고정한다. 두꺼운 관통 광선이 그 선을 따라 세 차례 타격한다.',0xffdb88,'cannon','kneel',[
    aim(.03),charge(.22),beam(.84,76,{fixed:true,width:1.5}),beam(1.04,78,{fixed:true,width:1.7}),beam(1.27,112,{fixed:true,width:1.95})]),
  kampfer:technique('체인 마인','표적 주변에 연결 지뢰를 펼친다. 지뢰가 감긴 자리를 따라 왼쪽부터 연쇄 폭발한다.',0xffbb59,'launcher','cast',[
    cue(.03,'mark-mines'),cue(.52,'detonate',{site:0}),cue(.72,'detonate',{site:1}),cue(.92,'detonate',{site:2}),cue(1.16,'detonate',{site:3})]),
  freedom:technique('하이맷 풀 버스트','날개를 펴고 양옆의 플라즈마 수렴포와 레일건, 중앙 빔 라이플로 여러 표적을 동시에 조준한다.',0x79e8ff,'cannon','wing',[
    charge(.05),cue(.30,'lock-fan',{count:5}),burst(.62,5,48,{targets:true,spread:.25}),burst(.92,5,50,{targets:true,spread:.22}),beam(1.26,80,{width:.85})]),
  'deathscythe-hell':technique('액티브 클로크 · 빔 시저스','클로크의 잔상을 남기며 표적을 스쳐 지나가고, 넓은 대낫의 역방향 베기로 주변을 휩쓴다.',0x88ff9d,'scythe','reap',[
    cue(.03,'echo'),rush(.25,7,{echo:true}),slash(.43,92,7.3,185),rush(.78,4,{echo:true}),slash(1.04,160,9.5,320,{left:true})]),
  'astray-red-frame':technique('가베라 스트레이트 발도','칼집에 손을 대고 기다리다가 앞으로 파고들며 발도한다. 돌아오는 칼끝이 긴 사선을 한 번 더 가른다.',0xff8a7a,'katana','draw',[
    aim(.07),rush(.51,10,{echo:true}),slash(.55,148,6.4,120),slash(.9,95,7,170,{left:true}),cue(1.22,'sheath')]),
  'gundam-f91':technique('M.E.P.E. · VSBR','최대 가동으로 잔상을 두 번 남긴 뒤, 양 허리의 베스바가 서로 다른 각도에서 표적을 관통한다.',0x95ffd8,'dual','dash',[
    rush(.07,4,{side:2.8,echo:true}),rush(.43,3,{side:-4.8,echo:true}),beam(.7,84,{side:-.95,width:.95}),beam(.91,87,{side:.95,width:.95}),burst(1.2,2,55,{spread:.045,width:.8})]),
  sinanju:technique('고기동 빔 액스 연격','추진기를 점화해 빔 액스로 두 번 돌파하고, 재차 틀어진 공격선에서 라이플을 발사한다.',0xff855e,'axe','dash',[
    rush(.07,5,{side:1.8,echo:true}),slash(.30,69,5.8,145),rush(.59,5,{side:-2.8}),slash(.77,95,6.8,215,{left:true}),beam(1.2,82,{weapon:'rifle'})]),
  'hi-nu':technique('핀 판넬 집중 포화','좌우 바인더에서 전개한 판넬이 한 표적에 세 차례 사격하고, 뉴 하이퍼 바주카의 폭발로 끝낸다.',0xb9a2ff,'remote','command',[
    bits(.05,6,'flanks'),volley(.44,14),volley(.72,15,{rotate:1}),volley(1.01,16,{rotate:2}),shell(1.33,1,90,{radius:4.5}),cue(1.54,'recall')]),
  'rx-78-2':technique('빔 사벨 올려베기 · 라스트 슈팅','사벨로 눈앞의 적을 띄운 뒤 라이플을 치켜들어 상승하는 표적을 쏜다.',0xff91c4,'saber','uppercut',[
    rush(.1,3),slash(.32,84,5.8,135,{lift:13}),beam(.68,72,{weapon:'rifle',lift:1}),beam(.98,96,{weapon:'rifle',lift:1,width:1.0})]),
  'gundam-mk-ii':technique('하이퍼 바주카 교대 사격','실드 쪽으로 짧게 비켜 라이플을 쏜 뒤, 좌우로 흩어진 적에게 바주카탄을 차례로 보낸다.',0xffbf72,'launcher','brace',[
    rush(.08,1,{side:3}),beam(.26,48,{weapon:'rifle'}),shell(.60,1,83,{radius:4.3}),shell(.95,2,67,{targets:true,radius:3.8})]),
  'zeta-gundam':technique('웨이브 라이더 돌격','빔을 선행 발사하고 기체를 수평으로 접어 긴 거리를 돌진한다. 돌진 경로와 기수 끝의 충격이 각각 타격한다.',0xff8fbd,'rifle','flight',[
    beam(.08,58),rush(.44,8,{echo:true,ram:67}),rush(.68,7,{echo:true,ram:70}),slam(1.02,92,5)]),
  'unicorn-gundam':technique('NT-D · 빔 매그넘','사이코 프레임이 점등된 뒤 측면 가속과 함께 매그넘을 발사한다. 주광선 주변의 적도 폭발에 휘말린다.',0xff566f,'rifle','dash',[
    cue(.05,'psycho'),rush(.34,3,{side:3.2,echo:true}),beam(.65,107,{width:1.15,shock:38}),rush(.94,2,{side:-4}),beam(1.18,120,{width:1.25,shock:44})]),
  'xi-gundam':technique('미노프스키 비행 · 판넬 미사일','상승 자세에서 판넬 미사일을 좌우로 분리 전개하고, 서로 다른 방향으로 접근한 탄두를 적진에 떨어뜨린다.',0x97e1ff,'launcher','wing',[
    bits(.06,5,'rain'),cue(.53,'missile-bits',{damage:47}),cue(.90,'missile-bits',{damage:37}),beam(1.32,72,{weapon:'rifle'}),cue(1.53,'recall')]),
  'gundam-gp01fb':technique('풀 버니언 고기동전','좌우 버니어로 궤도를 세 번 바꾸며 적의 옆을 파고들고, 마지막 가속에서 빔 사벨로 벤다.',0x82d6ff,'saber','dash',[
    rush(.06,3,{side:3.8,echo:true}),beam(.28,54,{weapon:'rifle'}),rush(.54,3,{side:-6,echo:true}),beam(.74,54,{weapon:'rifle'}),rush(.97,6,{side:2}),slash(1.17,138,6.4,170)]),
  'gundam-alex':technique('양팔 90mm 개틀링','상체를 낮춰 양 팔뚝을 교대로 들며 좌우로 탄막을 옮긴다. 마지막에는 두 총구가 중앙에 집중한다.',0xffca69,'gatling','guns',[
    ...repeat(7,.13,.16,(t,i)=>burst(t,2,13,{side:i%2?.7:-.7,spread:.06,sweep:(i-3)*.060,bullet:true})),burst(1.43,4,23,{spread:.1,bullet:true})]),
  'gundam-ez8':technique('전탄 발사','지면에 버티고 서서 라이플, 흉부 기관총, 두부 발칸을 높이와 간격을 바꿔 교대로 쏟아붓는다.',0xffc78b,'rifle','guns',[
    beam(.10,68),burst(.29,3,13,{belly:true,bullet:true,spread:.12}),burst(.49,3,12,{head:true,bullet:true,spread:.17}),beam(.76,68),burst(.92,4,13,{belly:true,bullet:true,spread:.2}),burst(1.13,4,15,{head:true,bullet:true,spread:.12})]),
  'gundam-ground-type':technique('180mm 캐논 엄호 사격','한쪽 무릎을 꿇고 캐논을 고정한다. 세 발의 대구경 포탄이 적 대열의 앞·중앙·뒤를 차례로 때린다.',0xffca7a,'cannon','kneel',[
    aim(.02),shell(.47,1,80,{depth:-2,radius:4}),shell(.86,1,86,{radius:4.8}),shell(1.30,1,96,{depth:3,radius:5.6})]),
  'ex-s-gundam':technique('리플렉터 인컴 · 빔 스마트건','유선 반사기를 양옆으로 쏘아 보내고, 스마트건의 빔을 반사기에 튕겨 표적의 측면으로 보낸다.',0x9ad9ff,'remote','brace',[
    bits(.06,2,'reflect'),cue(.57,'reflect',{damage:101,lane:0}),cue(.94,'reflect',{damage:94,lane:1}),beam(1.30,81,{width:1.1}),cue(1.52,'recall')]),
  'barbatos-lupus-rex-frame':technique('테일 블레이드 · 초대형 메이스','꼬리 칼날로 먼 표적을 걸어 당기고 메이스를 내리찍어 지면에 충격을 퍼뜨린다.',0xffb55e,'mace','hammer',[
    cue(.12,'hook',{damage:44,reach:17}),rush(.63,4),slash(.81,61,5,95),slam(1.29,160,8)]),
  aerial:technique('건비트 · 에스커천','실드 비트가 넓게 퍼져 서로 다른 적의 사선을 맞춘 뒤 한 점에 재집결해 집중 사격한다.',0x72f4e2,'remote','command',[
    bits(.05,7,'field'),volley(.58,23,{spreadTargets:true}),volley(.9,22,{spreadTargets:true,rotate:1}),cue(1.25,'recall'),beam(1.47,118,{width:1.2})]),
  'exia-repair-iv':technique('GN 그라함 소드','왼손의 GN 그라함 소드를 앞으로 내밀고 돌진한 뒤, 왼쪽에서 오른쪽으로 되돌아오는 대각 베기를 잇는다.',0x91ffc3,'saber','left',[
    rush(.10,5,{echo:true}),slash(.29,71,6.7,100,{left:true}),slash(.64,67,7,210),rush(.91,4,{side:-1.8}),slash(1.12,120,7.3,185,{left:true})]),
  'wing-zero-ew':technique('트윈 버스터 라이플 · 롤링 사격','좌우 라이플을 벌려 서로 반대 방향으로 발사하며 기체를 회전시켜 원형 사격 범위를 만든다.',0xffe6a0,'dual','spin',[
    ...repeat(8,.22,.135,(t,i)=>cue(t,'rolling',{angle:i*Math.PI/8,damage:36})),burst(1.53,2,64,{spread:.05,width:.95})]),
  'aile-strike':technique('에일 스트라이커 기동 참격','에일 팩으로 몸을 띄워 라이플을 쏘고, 추진 방향을 바꿔 사벨로 적진을 가로지른다.',0x7ad6ff,'saber','flight',[
    beam(.12,63,{weapon:'rifle'}),rush(.41,4,{side:2,echo:true}),slash(.61,76,6,145),rush(.87,5,{side:-2,echo:true}),slash(1.12,104,7.2,235,{left:true})]),
  'heavyarms-kai-ew':technique('전 무장 일제 사격','양손 더블 개틀링으로 넓은 전방을 훑는 동안, 어깨와 다리에서 미사일이 여러 표적에 날아간다.',0xffac68,'gatling','guns',[
    ...repeat(6,.12,.18,(t,i)=>burst(t,3,10,{spread:.24,sweep:(i-2.5)*.052,bullet:true})),shell(.44,3,35,{targets:true,radius:3.5}),shell(1.18,4,41,{targets:true,radius:4})]),
  virtue:technique('GN 바주카 버스트 모드','GN 필드를 펼쳐 자세를 고정하고, 흉부에 연결한 바주카의 포구를 넓혀 고출력 빔을 지속 발사한다.',0xb8ffb5,'cannon','brace',[
    cue(.03,'shield'),aim(.22),charge(.49),beam(.86,76,{fixed:true,width:1.4}),beam(1.13,88,{fixed:true,width:1.9}),beam(1.40,102,{fixed:true,width:2.2})]),
  vidar:technique('버스트 사벨 · 헌터 에지','표적에게 사벨을 찔러 칼날을 박고, 발끝의 헌터 에지로 걷어차며 남겨 둔 칼날을 폭발시킨다.',0x8daeff,'saber','kick',[
    rush(.09,5),slash(.31,78,5.6,75),cue(.36,'pin'),slash(.72,58,4.8,125,{weapon:'kick',lift:7}),cue(1.03,'burst-pin',{damage:130})]),
  'infinite-justice':technique('파툼-01 · 그리폰 빔 블레이드','분리한 파툼-01을 표적에 돌진시키고, 본체는 회전 발차기로 다리의 빔 블레이드를 교차시킨다.',0xff88cf,'kick','kick',[
    cue(.05,'fly-pack'),rush(.41,5,{side:1.3}),slash(.65,77,6.2,200,{weapon:'kick'}),slash(.92,86,6.8,260,{left:true,weapon:'kick'}),cue(1.18,'pack-hit',{damage:93})]),
  'dynames-repair-iii':technique('GN 바주카 · 정밀 저격','조준 센서를 켜고 먼 표적을 고정한다. 예광선 이후 같은 사선을 꿰뚫는 고밀도 단발을 발사한다.',0x95f7b5,'sniper','kneel',[
    aim(.02),charge(.45),beam(1.04,235,{fixed:true,width:1.0,range:78,shock:32})])
};
for (const p of Object.values(archiveSpecials)) p.cues.sort((a,b)=>a.at-b.at);
