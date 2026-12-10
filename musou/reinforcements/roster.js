import {casts} from './casts.js';
// Reinforcements use complete external body models credited in CREDITS.txt.
const federation = [
  ['gundam', 'RX-78-2', '건담'],
  ['gm', 'RGM-79', '짐'],
  ['guncannon', 'RX-77-2', '건캐논', 'cannon'],
  ['guntank', 'RX-75', '건탱크', 'tank'],
  ['ball', 'RB-79', '볼', 'pod'],
  ['gundam-alex', 'RX-78NT-1', '알렉스'],
  ['gundam-ground-type', 'RX-79[G]', '육전형 건담'],
  ['gundam-ez8', 'RX-79[G]Ez-8', '건담 Ez8'],
  ['gundam-mk-ii', 'RX-178', '건담 Mk-II'],
  ['zeta-gundam', 'MSZ-006', 'Z 건담'],
  ['ex-s-gundam', 'MSA-0011[Ext]', 'Ex-S 건담', 'cannon'],
  ['hi-nu', 'RX-93-ν2', '하이뉴 건담', 'remote'],
  ['gundam-f91', 'F91', '건담 F91'],
  ['virtue', 'GN-005', '건담 버체', 'cannon'],
  ['phenex', 'RX-0 03', '페넥스', 'remote'],
  ['arios', 'GN-007', '아리오스 건담'],
  ['raiser', 'GN-0000+GNR-010', '더블오라이저'],
];
const zeon = [
  ['zaku', 'MS-06F', '자쿠 II', 'mg'],
  ['char-zaku', 'MS-06S', '샤아 전용 자쿠 II', 'mg'],
  ['gouf', 'MS-07B', '구프', 'mg'],
  ['dom', 'MS-09', '돔', 'bazooka'],
  ['rick-dom', 'MS-09R', '릭 돔', 'bazooka'],
  ['zgok', 'MSM-07', '즈고크', 'claw'],
  ['char-zgok', 'MSM-07S', '샤아 전용 즈고크', 'claw'],
  ['zeong', 'MSN-02', '지옹', 'wire'],
  ['bawoo', 'AMX-107', '바우'],
  ['vigna', 'XM-07G', '비기나 제라'],
  ['qubeley', 'AMX-004', '큐베레이', 'remote'],
  ['sazabi', 'MSN-04', '사자비', 'remote'],
  ['sinanju', 'MSN-06S', '시난주'],
];
for (const [id, code, name, team, kit] of casts) (team ? zeon : federation).push([id, code, name, kit]);
export const units = [federation, zeon].flatMap((rows, team) =>
  rows.map(([id, code, name, kit = 'beam']) => ({id, code, name, team, kit}))
);
export const roster = new Map(units.map((u) => [u.id, u]));

export const guns = {
  impact: ['빔 래리어트', 214, 0.49, 9],
  mace: ['메이스', 260, 0.71, 9],
  dragon: ['드래곤 행', 165, 0.49, 13],
  beam: ['빔 라이플', 95, 0.43, 135],
  mg: ['기관포', 32, 0.145, 102],
  cannon: ['캐논', 165, 0.83, 150],
  tank: ['120mm 포', 170, 0.86, 155],
  pod: ['180mm 포', 144, 0.72, 147],
  remote: ['빔 포 · 원격 병기', 82, 0.34, 130],
  bazooka: ['자이언트 바주카', 163, 0.78, 122],
  claw: ['내장 입자포', 70, 0.29, 106],
  wire: ['유선 메가 입자포', 80, 0.33, 136],
};
export const closeKits = new Set(['impact', 'mace', 'dragon']);
export const hoverSuits = new Set(['dom', 'rick-dom', 'zeong']);
export function height(id) {
  return id === 'zeong' ? 4.9 : 4.1;
}
