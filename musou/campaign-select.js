const chapters = new Map([
  ['side7', {
    title: '사이드 7 · 자쿠의 습격',
    objective: '광장과 착륙 지점을 탈환하라. 샤아의 자쿠 II를 격퇴하면 화이트 베이스와 함께 지구로 향한다.',
  }],
  ['desert', {
    title: '사막 · 람바 랄 특공대',
    objective: '서부 보급 기지를 확보하고 협곡에서 화이트 베이스의 퇴로를 지켜라. 람바 랄의 구프가 추격 중이다.',
  }],
  ['odessa', {
    title: '오데사 · 검은 삼연성',
    objective: '수송 터널을 점령하고 선광장을 지켜라. 광산의 경비대를 돌파하면 검은 삼연성이 기다린다.',
  }],
  ['jaburo', {
    title: '자브로 · 샤아 전용 즈고크',
    objective: '진입문을 방어하고 격납고를 탈환하라. 북쪽 도크로 침투하는 샤아의 붉은 즈고크를 격퇴하라.',
  }],
  ['blockade', {
    title: '궤도 조선소 · 지온 봉쇄선',
    objective: '화물 갑판과 통신 구역을 확보하라. 겔구그 호위대를 돌파한 뒤 조선소의 지옹을 격파하라.',
  }],
]);

const storageKey = 'gmusou.chapter';
let current = 'side7';
let select, objective;

try {
  const saved = localStorage.getItem(storageKey);
  if (chapters.has(saved)) current = saved;
} catch { /* The current session also works with storage disabled. */ }

export function selectedChapter() {
  return current;
}

function updateCard() {
  if (!select) return;
  select.value = current;
  objective.textContent = chapters.get(current).objective;
}

export function rememberChapter(id) {
  if (!chapters.has(id)) return;
  current = id;
  try { localStorage.setItem(storageKey, id); } catch { /* Session only. */ }
  updateCard();
}

export function installCampaignSelect(app) {
  const card = app.querySelector('#title .mission');
  const label = document.createElement('label');
  label.className = 'mission-tag';
  label.htmlFor = 'chapter-select';
  label.textContent = '출격 작전';

  select = document.createElement('select');
  select.id = label.htmlFor;
  select.setAttribute('aria-describedby', 'chapter-objective');
  for (const [id, chapter] of chapters) select.add(new Option(chapter.title, id));
  select.addEventListener('change', () => rememberChapter(select.value));
  // Let the browser operate its native menu before the game's window shortcuts.
  select.addEventListener('keydown', event => event.stopPropagation());

  objective = document.createElement('div');
  objective.className = 'mission-desc';
  objective.id = 'chapter-objective';
  card.replaceChildren(label, select, objective);
  updateCard();
}
