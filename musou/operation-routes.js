// World-space coordinates. Each relief wave enters from two approaches to
// its objective so pilots can read the attack direction from the terrain.
export const operationRoutes = {
  blockade: [
    {
      name:'화물 하역 갑판', action:'경비대 격파', kind:'assault', center:[0,12], radius:11,
      order:'화물선 양쪽에서 자쿠가 진입한다. 뒤쪽의 겔구그부터 사격선을 끊어라.',
      waves:[[[-15,7,7],[12,17,7]], [[-26,17,8],[20,2,7]], [[-18,30,8],[19,26,8]]],
      officers:[['yard-gelgoog',0,25],['gouf',13,22]],
    },
    {
      name:'서쪽 통신 중계소', action:'통신 중계소 확보', kind:'capture', center:[-45,49], radius:10,
      order:'중계소에서 포착한 함대 신호를 해독 중이다. 릭 돔의 바주카를 피해 중계소를 확보하라.',
      waves:[[[-58,52,7],[-37,64,6]], [[-57,34,8],[-26,55,7]], [[-64,46,8],[-33,37,8]]],
      officers:[['rickdom',-55,60],['yard-gelgoog',-37,45]],
    },
    {
      name:'북쪽 발진 갑판', action:'발진 갑판 방어', kind:'defend', center:[0,61], radius:12,
      order:'지옹의 출격 신호를 잡았다. 양쪽 통로에서 밀려드는 겔구그를 막고 전방 갑판을 열어라.',
      waves:[[[-12,63,7],[18,54,7]], [[-22,76,8],[28,79,8]], [[-13,78,9],[15,75,9]]],
      officers:[['yard-gelgoog',-15,70],['rickdom',18,71]],
    },
  ],
  desert: [
    {
      name:'남부 보급로', action:'추격 선봉대 차단', kind:'assault', center:[-6,34], radius:11,
      order:'버려진 보급차를 지나 북상하라. 추격 부대를 끊어야 화이트 베이스가 빠져나갈 수 있다.',
      waves:[[[-19,43,5],[18,50,5]], [[25,35,6],[-13,55,5]], [[-24,27,7],[8,57,6]]],
      officers:[['captain',-7,47]],
    },
    {
      name:'서부 보급 기지', action:'보급 기지 확보', kind:'capture', center:[-53,61], radius:9,
      order:'서쪽 안테나 아래 보급 기지가 보인다. 경계 부대를 몰아내고 기지 앞마당을 확보하라.',
      waves:[[[-82,53,5],[-40,51,5]], [[-39,74,6],[-81,42,6]], [[-41,66,6],[-86,62,7]]],
      officers:[['captain',-72,58]],
    },
    {
      name:'사암 협곡', action:'협곡 출구 방어', kind:'defend', center:[-32,13], radius:11,
      order:'기지에서 남동쪽 협곡으로 복귀하라. 랄 특공대가 암벽 양쪽에서 길을 끊으려 한다.',
      waves:[[[-54,-4,5],[-23,27,6]], [[-38,-12,6],[-17,19,6]], [[-49,-10,6],[-15,30,7]]],
      officers:[['gouf',-46,0]],
    },
  ],
  odessa: [
    {
      name:'남부 수송 터널', action:'터널 입구 확보', kind:'capture', center:[32,-53], radius:9,
      order:'남쪽 광석 수송 터널로 전진하라. 터널 앞에서 지온 경계대를 몰아내고 입구를 확보하라.',
      waves:[[[9,-55,6],[53,-44,5]], [[17,-40,6],[57,-56,6]], [[9,-68,6],[48,-35,7]]],
      officers:[['captain',21,-57]],
    },
    {
      name:'동부 선광장', action:'광석 분류 설비 방어', kind:'defend', center:[72,-8], radius:10,
      order:'컨베이어를 따라 선광장으로 이동하라. 양쪽에서 밀려오는 증원 부대를 막아라.',
      waves:[[[52,-17,6],[94,-23,5]], [[64,12,6],[78,-29,6]], [[53,4,7],[91,-30,7]]],
      officers:[['gouf',59,-13]],
    },
    {
      name:'제1 광산 갱구', action:'갱구 경비대 격파', kind:'assault', center:[38,44], radius:11,
      order:'권양탑 아래 집결한 경비대를 돌파하라. 검은 삼연성이 광산 안쪽에서 출격 준비 중이다.',
      waves:[[[20,47,5],[51,62,6]], [[21,30,6],[35,65,6]], [[24,58,7],[36,22,7]]],
      officers:[['captain',33,52],['dom',46,56]],
    },
  ],
  jaburo: [
    {
      name:'남쪽 진입문', action:'지하 진입문 방어', kind:'defend', center:[24,-46], radius:10,
      order:'남쪽 방폭문 앞을 지켜라. 공수 부대가 게이트 양측으로 진입 중이다.',
      waves:[[[8,-47,6],[39,-70,5]], [[23,-27,6],[56,-35,6]], [[12,-64,7],[37,-24,7]]],
      officers:[['gouf',17,-53]],
    },
    {
      name:'동부 격납고', action:'격납고 탈환', kind:'capture', center:[48,16], radius:9,
      order:'수로 건너편 격납고가 공격받고 있다. 침투대를 물리치고 정비 구역을 탈환하라.',
      waves:[[[38,20,6],[28,-1,5]], [[33,9,6],[65,31,6]], [[41,30,7],[71,29,7]]],
      officers:[['zgok',56,23]],
    },
    {
      name:'북측 하역장', action:'도크 침투대 격파', kind:'assault', center:[26,53], radius:11,
      order:'북측 하역장에 숨어든 지온군을 소탕하라. 도크 안쪽 수로에서도 적 반응이 잡힌다.',
      waves:[[[5,54,6],[34,75,6]], [[17,31,6],[7,69,6]], [[38,35,7],[19,77,7]]],
      officers:[['captain',13,49],['zgok',32,65]],
    },
  ],
};

// Each counterattack turns the front toward a different approach to the rally point.
export const operationIntercepts = {
  blockade: {
    name:'조선소 차단선',
    waves:[
      {name:'동쪽 추진기 분대', order:'우측 통로에서 릭 돔이 올라온다. 난간과 화물 적재물을 엄폐물로 써라.',
        groups:[[27,81,8],[21,95,8]], officers:[['rickdom',24,92]]},
      {name:'겔구그 지휘 소대', order:'붉은 지휘관기가 방패를 들었다. 측면에서 호위기를 먼저 떼어내라.',
        groups:[[-19,82,9],[13,100,9]], officers:[['yard-gelgoog',-13,91],['yard-char-gelgoog',4,91]]},
    ],
  },
  desert: {
    name:'사막 돌파전',
    waves:[
      {name:'동쪽 추격대', order:'동쪽 모래 언덕에서 추격대가 내려온다. 선두를 지나쳐 뒤에 남은 사격 기체를 노려라.',
        groups:[[27,6,6],[35,-4,7]], officers:[]},
      {name:'남쪽 차단대', order:'남쪽에서 퇴로를 끊으려 한다. 자쿠 소대장부터 떼어내고 길을 열어라.',
        groups:[[4,-27,7],[20,-23,7]], officers:[['captain',12,-28]]},
      {name:'협곡 우회대', order:'구프가 북서쪽으로 우회했다. 정면 사격을 피하고 구프의 측면으로 돌아라.',
        groups:[[-13,34,7],[-28,27,8]], officers:[['gouf',-20,30]]},
    ],
  },
  odessa: {
    name:'광산 역습',
    waves:[
      {name:'철도 경비대', order:'서쪽 철로에서 경비대가 전개한다. 두 분대 사이로 파고들어 사선을 갈라라.',
        groups:[[-33,7,6],[-29,-12,7]], officers:[]},
      {name:'갱구 예비대', order:'북쪽 갱구에서 예비대가 내려온다. 자쿠 소대장의 엄호를 끊어라.',
        groups:[[-10,36,7],[13,33,7]], officers:[['captain',1,39]]},
      {name:'돔 기동대', order:'동쪽 운반로에 돔이다. 측면으로 빠져 돌진을 흘린 다음 뒤따르는 자쿠를 쳐라.',
        groups:[[34,3,7],[29,-13,8]], officers:[['dom',38,-4]]},
    ],
  },
  jaburo: {
    name:'도크 요격전',
    waves:[
      {name:'남문 공수대', order:'남문 너머로 자쿠가 강하 중이다. 흩어지기 전에 착지 지점을 선점하라.',
        groups:[[-12,-24,6],[7,-31,7]], officers:[], airborne:true},
      {name:'격납고 돌격대', order:'서쪽 격납고에서 구프가 나온다. 사격대를 먼저 걷어내고 거리를 좁혀라.',
        groups:[[-34,-10,7],[-30,9,7]], officers:[['gouf',-37,0]]},
      {name:'수로 상륙대', order:'동쪽 수로에 즈고크 반응! 물가 양측에서 올라오는 엄호대를 끊고 클로를 피하라.',
        groups:[[27,21,8],[33,9,8]], officers:[['zgok',34,19]]},
    ],
  },
};
