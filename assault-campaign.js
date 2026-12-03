// A combat adaptation of the TV campaign. The named encounters follow the original episodes.
// The surrounding screen and reserve sizes are authored for play, not TV force counts.
import {CHAPTERS as TV_CHAPTERS} from './campaign-data.js';

const cannon=['guncannon'], tank=['guntank'], team=['guncannon','guntank'];
const unit=(kind,name,traits={})=>({kind,name,escape:false,...traits});
const flight=(kind,name,count)=>Array.from({length:count},(_,i)=>unit(kind,name+' '+(i+1)+'번기'));
const captain=(kind,name)=>unit(kind,name,{captain:true});
const boss=(kind,name,traits={})=>unit(kind,name,{ace:true,boss:true,...traits});

function battle(sector,text,speaker,line,vanguard,reserve=[],allies=[]){
  return {
    type:'battle',assault:true,vehicle:'gundam',sector,text,radio:{speaker,text:line},allies:[...allies],
    point:null,radius:0,duration:0,boss:vanguard.some(enemy=>enemy.boss===true),
    roster:[...vanguard,...reserve.map(enemy=>({...enemy,reserve:true}))]
  };
}

function operation(id,storyId,title,briefing,ending,stages){
  const {location,theater,source}=TV_CHAPTERS.find(chapter=>chapter.id===storyId);
  return {
    id,storyId,title,location,theater,briefing,ending,debrief:ending,source,assault:true,
    stages:stages.map((stage,i)=>({...stage,id:'assault-'+id+'-'+(i+1)}))
  };
}

export const ASSAULT_CHAPTERS=[
  operation(1,2,'사이드 7 돌파',
    '사이드 7의 격납고가 포화에 휩싸였다. 수송 트레일러에서 일어선 건담 앞에 초록색 자쿠들이 보인다. 브라이트는 외벽 출구를 열고 화이트베이스를 발진시키려 한다.',
    '붉은 자쿠가 사선을 벗어나 무사이로 돌아갔다. 샤아가 물러난 틈에 화이트베이스는 사이드 7을 떠나 루나 2로 향한다.',[
      battle('V작전 수송 야드','수송 야드에 들어온 자쿠를 격파하라','amuro','트레일러 바로 앞이다. 한 기가 이쪽을 보는 동안 뒤의 자쿠들이 도크로 들어오고 있어.',
        [unit('zaku','진의 자쿠 II'),unit('zaku','데님의 자쿠 II'),unit('zaku','야드 엄호 자쿠')],flight('zaku','도크 증원 자쿠',2)),
      battle('외벽 출항구','무사이대의 엄호 지휘기를 꺾고 출항구를 열어라','bright','슬렌더의 뒤에 있는 지휘기가 무사이에 증원을 부르고 있다. 저기서 출항구가 내려다보여.',
        [unit('zaku','슬렌더의 자쿠 II'),captain('zaku','무사이 엄호대 지휘기'),...flight('zaku','출항구 봉쇄 자쿠',2)],flight('zaku','무사이 예비 자쿠',2)),
      battle('무사이 추격선','샤아의 붉은 자쿠를 물리쳐 화이트베이스의 추격을 끊어라','char','소총 한 발이 자쿠의 장갑을 뚫었어. 이번엔 내가 직접 녀석의 옆으로 돌아간다.',
        [boss('char-zaku','샤아 아즈나블의 자쿠 II',{retreat:true})])
    ]),
  operation(2,19,'사막의 푸른 거성',
    '북아메리카를 벗어난 화이트베이스를 람바 랄의 갤롭이 뒤쫓는다. 마을 밖 사구에 자쿠들이 흩어지자 건담의 조종석에서 푸른 모노아이가 보인다.',
    '갈라진 구프의 조종석 너머로 랄과 아무로는 서로를 알아봤다. 랄은 기체를 버리고 빠져나갔고, 사막에는 히트 로드의 자국이 남았다.',[
      battle('마을 외곽 사구','사구를 넘는 랄 부대의 자쿠를 막아라','ryu','먼지가 세 갈래로 갈라졌다. 건탱크로 오른쪽을 맡을 테니 앞의 자쿠를 부탁해.',
        [...flight('zaku','사막 선발 자쿠',2),unit('zaku','갤롭 엄호 자쿠')],flight('zaku','사구 기동 자쿠',3),tank),
      battle('갤롭 보급로','보급로의 자쿠 지휘기를 끊어 갤롭의 압박을 풀어라','kai','모래기둥보다 먼저 보이는 게 있어. 대열 뒤에서 팔을 드는 자쿠야. 녀석이 다음 편대를 부르고 있어.',
        [captain('zaku','갤롭 기동대 지휘기'),...flight('zaku','갤롭 호위 자쿠',2)],flight('zaku','보급로 후속 자쿠',3),cannon),
      battle('마른 협곡','람바 랄의 구프와 맞서라','ramba','자쿠를 상대하던 거리에서 멈췄군. 그 간격이면 내 히트 로드가 먼저 닿는다.',
        [boss('gouf','람바 랄의 구프')])
    ]),
  operation(3,25,'오데사의 검은 삼연성',
    '마틸다의 미데아가 엔진 부품을 싣고 오데사의 수리 야드로 향한다. 마 쿠베의 구프대 뒤에서 검은 돔 세 기가 고도를 낮춘다. 화이트베이스는 다음 날 연방의 총공세에 합류해야 한다.',
    '첫 야습에서 매시가 쓰러졌고, 마틸다의 미데아도 돌아오지 못했다. 오데사 본공세에서 남은 가이아와 오르테가의 돔까지 멈췄다.',[
      battle('미데아 수리 야드','미데아의 착륙장을 포위한 지상대를 격파하라','matilda','부품을 내릴 때까지 활주로가 필요합니다. 저 구프가 돌아서기 전에 통로를 열어 주세요.',
        [unit('gouf','착륙장 선두 구프'),...flight('zaku','야드 봉쇄 자쿠',3)],flight('gouf','도다이 강하 구프',2),cannon),
      battle('야간 보급선','매시의 돔과 보급선 습격대의 지휘기를 쓰러뜨려라','amuro','검은 기체가 앞 기체의 그늘에서 튀어나왔어. 다음 놈이 들어오기 전에 매시를 멈춰야 해.',
        [unit('dom','검은 삼연성 매시의 돔',{ace:true}),captain('gouf','보급선 습격대 지휘기'),unit('zaku','야습 엄호 자쿠')],flight('zaku','야습 후속 자쿠',3)),
      battle('오데사 공세선','가이아와 오르테가의 마지막 연속 돌격을 꺾어라','bright','이번에는 두 기가 일직선으로 온다. 선두가 비켜도 그 자리에 서 있으면 안 돼!',
        [boss('dom','검은 삼연성 가이아의 돔'),unit('dom','검은 삼연성 오르테가의 돔',{ace:true})])
    ]),
  operation(4,29,'자브로 지하 도크',
    '지온이 화이트베이스의 입항을 뒤쫓아 자브로의 위치를 알아냈다. 지표에 강하한 자쿠와 구프가 입구를 붙드는 사이 수륙양용기가 지하 수로를 타고 들어온다.',
    '붉은 즈고크는 추격을 떨치고 수로로 사라졌다. 우디 대위는 돌아오지 못했지만 그가 수리하던 화이트베이스는 다시 우주로 오를 수 있게 됐다.',[
      battle('강하 격납구','격납구 앞으로 강하한 지온의 선발대를 저지하라','hayato','서로 다른 고도에서 내려와. 착지한 자쿠는 내가 맡을게. 구프가 도크 쪽으로 향했어.',
        [unit('gouf','강하대 선두 구프'),...flight('zaku','강하 자쿠',3)],flight('zaku','제2강하 자쿠',2),tank),
      battle('지하 배수로','수로의 지휘 즈고크를 격파해 후속 침투를 끊어라','kai','배수로 안에서 발톱 소리가 울려. 앗가이 뒤의 즈고크가 수문마다 멈춰서 다음 조를 부른다.',
        [captain('zgok','수로 침투대 지휘 즈고크'),...flight('acguy','배수로 잠입 앗가이',2)], [unit('gogg','수문 엄호 곡그'),...flight('acguy','후속 잠입 앗가이',2)],cannon),
      battle('우디의 지하 도크','샤아의 즈고크를 도크에서 몰아내라','amuro','짐을 관통한 붉은 발톱이 보여. 우디 대위, 그 함정으로 앞을 막으면 안 돼!',
        [boss('char-zgok','샤아 아즈나블의 즈고크',{retreat:true})])
    ]),
  operation(5,36,'솔로몬 공략',
    '솔라 시스템의 거울들이 솔로몬을 향해 펼쳐진다. 화이트베이스대에 맡겨진 임무는 요새의 시선을 붙드는 일이다. 그 안에서는 도즐 자비가 거대한 모빌아머를 직접 기동하고 있다.',
    '슬레거가 연 틈으로 건담이 파고들어 빅 잠을 격파했다. 도즐의 저항이 끝나면서 솔로몬이 함락됐다. 화이트베이스에 남은 미라이는 맡아 둔 반지를 쥐었다.',[
      battle('거울 전개 공역','거울을 향해 출격한 솔로몬 초계대를 차단하라','bright','빛이 모이기까지 시간이 걸린다. 카이와 하야토는 바깥을 맡고 건담은 거울 앞으로 나가라.',
        [...flight('zaku','솔로몬 초계 자쿠',2),...flight('rick-dom','외곽 요격 릭 돔',2)],flight('rick-dom','거울 차단 릭 돔',2),team),
      battle('요새 방벽 돌파구','요새 방벽의 릭 돔 지휘기를 제거하라','kai','방벽이 열렸어! 릭 돔 하나가 입구에서 다른 놈들을 좌우로 내보내고 있어.',
        [captain('rick-dom','방벽 수비대 지휘 릭 돔'),...flight('rick-dom','돌파구 수비 릭 돔',2)], [unit('zaku','항구 경계 자쿠'),...flight('rick-dom','솔로몬 예비 릭 돔',2)],cannon),
      battle('솔로몬 함대 정박지','도즐 자비의 빅 잠을 격파하라','sleggar','빔이 저 거체 앞에서 튕긴다. 내가 먼저 아래로 들어갈 테니 아무로, 그 틈을 놓치지 마!',
        [boss('big-zam','도즐 자비의 빅 잠')])
    ]),
  operation(6,37,'텍사스의 덫',
    '솔로몬에서 물러난 마 쿠베가 텍사스 콜로니에 길을 열어 놓았다. 폐쇄 도크를 지나면 총성이 차례로 멀어진다. 마 쿠베는 건담이 홀로 목축 지대로 들어오기를 기다리고 있다.',
    '샤아의 개입을 거절하고 홀로 결투를 택한 마 쿠베는 걍과 함께 쓰러졌다. 고요해진 콜로니에서 아무로는 무선에 실리지 않은 라라아의 목소리를 느꼈다.',[
      battle('텍사스 접현 도크','접현 도크를 봉쇄한 릭 돔대를 격파하라','mirai','저 편대가 도크 입구를 반쯤 비워 놨어. 우리 배가 들어서면 양쪽에서 닫아 버릴 거야.',
        [...flight('rick-dom','접현 도크 릭 돔',2),unit('zaku','도크 감시 자쿠')],flight('rick-dom','외벽 대기 릭 돔',2),cannon),
      battle('콜로니 물류 터널','터널의 유도대 지휘기를 끊고 매복을 깨뜨려라','sayla','포격이 한 방향으로만 몰아. 뒤에서 움직이는 지휘기부터 잡으면 녀석들이 어디로 유인하는지 보일 거야.',
        [captain('rick-dom','유도대 지휘 릭 돔'),...flight('zaku','물류선 경계 자쿠',2)],flight('rick-dom','터널 후속 릭 돔',3)),
      battle('폐목장의 결투장','마 쿠베의 걍과 일대일로 싸워라','amuro','방패를 세운 한 기만 남았어. 사격을 유도하고 천천히 찌를 거리를 잡고 있어.',
        [boss('gyan','마 쿠베의 걍')])
    ]),
  operation(7,41,'빛나는 우주',
    '연방 함선들이 적의 모습도 보지 못하고 격침됐다. 마그넷 코팅을 마친 건담은 처음으로 엘메스의 비트를 따라잡는다. 아무로는 그 포화 너머에서 낯익은 목소리를 듣는다.',
    '샤아의 겔구그를 가로막은 엘메스가 건담의 사벨을 받았다. 라라아는 돌아오지 못했다. 짧은 감응 속에서 서로를 이해했던 두 사람에게 남은 시간은 없었다.',[
      battle('제13독립부대 전방','함대 전면으로 파고드는 지온 전위대를 격파하라','bright','우리 함선에 포격이 들어왔는데 발사한 기체가 안 보인다. 먼저 눈앞의 전위대를 걷어 내.',
        [...flight('rick-dom','함대 견제 릭 돔',2),unit('gelgoog','전방 엄호 겔구그')],flight('rick-dom','기동 예비 릭 돔',3),cannon),
      battle('무인 포화 공역','겔구그 지휘기를 쓰러뜨려 호위대의 증원을 끊어라','amuro','빔이 본체하고 다른 데서 와. 저 겔구그들이 비켜선 자리에서 다음 사격이 들어온다.',
        [captain('gelgoog','엘메스 엄호대 지휘 겔구그'),unit('gelgoog','비트 공역 경계 겔구그'),unit('rick-dom','측면 릭 돔')],flight('gelgoog','엄호 예비 겔구그',2)),
      battle('엘메스 감응 공역','샤아의 호위를 뚫고 라라아의 엘메스와 맞서라','lalah','내 비트가 어디로 갈지 이미 알고 있군요. 당신이 먼저 보이는데, 왜 우리는 여기서 싸우고 있죠?',
        [boss('elmeth','라라아 슨의 엘메스'),unit('char-gelgoog','샤아 아즈나블의 겔구그',{ace:true,retreat:true})])
    ]),
  operation(8,43,'아 바오아 쿠 최종 결전',
    '솔라 레이를 맞고 살아남은 연방 함대가 지온의 마지막 요새로 향한다. 화이트베이스가 돌입로를 여는 동안 샤아는 다리 없는 지옹으로 출격한다. 건담과 지옹의 항적이 요새 위에서 교차한다.',
    '건담과 지옹의 마지막 빔이 서로의 기체를 꿰뚫었다. 샤아의 지옹은 파괴됐다. 승무원들의 목소리를 따라 아무로가 돌아왔고, 우주세기 0080년 1월 1일 종전 협정이 체결됐다.',[
      battle('N필드 방어선','N필드의 릭 돔과 겔구그를 격파하라','kai','돌로스에서 또 나온다! 우리가 포격을 끌 테니 아무로는 대열 가운데를 열어 줘.',
        [...flight('rick-dom','N필드 전위 릭 돔',2),...flight('gelgoog','요새 전위 겔구그',2)],flight('gelgoog','돌로스 예비 겔구그',3),team),
      battle('요새 돌입구','최종 방어대 지휘기를 격파해 요새 안까지 돌파하라','bright','엔진이 맞았다. 화이트베이스는 여기서 멈춘다. 건담은 앞의 지휘기를 넘어 마지막 기체로 가라.',
        [captain('gelgoog','최종 방어대 지휘 겔구그'),...flight('gelgoog','돌입구 겔구그',2),unit('rick-dom','돌입구 릭 돔')],flight('rick-dom','요새 예비 릭 돔',3),cannon),
      battle('지옹 최종 교전선','샤아의 지옹을 격파해 전쟁의 마지막 교전을 끝내라','char','팔의 포구가 다른 쪽을 본다고 안심했나, 아무로. 이 기체는 아직 널 겨누고 있다.',
        [boss('zeong','샤아 아즈나블의 지옹')])
    ])
];
