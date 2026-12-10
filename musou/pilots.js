// Named operators of the television, OVA and manga machines. Mass-production
// machines use one of their depicted pilots. Arch Destiny is the artist's custom.
const crew = {
  gundam: ['amuro', '아무로 레이'],
  'hi-nu': ['amuro-cca', '아무로 레이'],
  guncannon: ['kai', '카이 시덴'],
  guntank: ['hayato', '하야토 코바야시'],
  ball: ['umon', '우몬 사몬'],
  gm: ['shin', '신 소위'],
  zaku: ['denim', '데님'],
  gouf: ['ral', '람바 랄'],
  zgok: ['stampa', '스탐파 할로이'],
  'char-zaku': ['char', '샤아 아즈나블'],
  sazabi: ['char-cca', '샤아 아즈나블'],
  dom: ['gaia', '가이아'],
  'rick-dom': ['badasham', '바타샴'],
  'gundam-f91': ['seabook', '시북 아노'],
  sinanju: ['frontal', '풀 프론탈'],
  'gundam-mk-ii': ['emma', '에마 신'],
  'zeta-gundam': ['kamille', '카미유 비단'],
  'gundam-alex': ['chris', '크리스티나 맥켄지'],
  'gundam-ez8': ['shiro', '시로 아마다'],
  'gundam-ground-type': ['karen', '카렌 조슈아'],
  'ex-s-gundam': ['ryo', '료 루츠'],
  virtue: ['tieria', '티에리아 아데'],
  phenex: ['rita', '리타 베르날'],
  arios: ['allelujah', '알렐루야 합티즘'],
  raiser: ['setsuna', '세츠나 F. 세이에이'],
  'zz-gundam': ['judau', '쥬도 아시타'],
  banshee: ['marida', '마리다 크루스'],
  jesta: ['nigel', '나이젤 개릿'],
  'gerbera-tetra': ['cima', '시마 가라하우'],
  strike: ['kira', '키라 야마토'],
  'arch-destiny': [null, '전용 파일럿 미설정'],
  titus: ['flit', '플리트 아스노'],
  'barbatos-1': ['mika', '미카즈키 오거스'],
  'barbatos-4': ['mika', '미카즈키 오거스'],
  flauros: ['shino', '노르바 시노'],
  bawoo: ['glemy', '글레미 토토'],
  vigna: ['shelf', '셸프 셰필드'],
  qubeley: ['haman', '하만 칸'],
};
const pilots = new Map(
  Object.entries(crew).map(([id, [key, name]]) => [
    id,
    {
      name,
      key: 'pilot-' + id,
      image: key ? new URL('./pilots/' + key + '.webp', import.meta.url).href : null,
    },
  ])
);
export const pilotFor = (id) => pilots.get(id);
