/** 레슨 화면: 스테이지 규칙과 자주 하는 실수, 시작 버튼 */
import { STAGES, WORLDS, titleOf } from '../../quiz/index.ts';
import { at } from '../../shared/array.ts';
import { INSTRUMENTS } from '../../theory/index.ts';
import { appRoot, onClick, query, scrollToTop } from '../dom.ts';
import { navigate } from '../navigation.ts';
import { progress, quizContext } from '../state.ts';

/** 규칙 목록. itemClass를 주면 항목마다 class를 붙인다 (자주 하는 실수는 'trap') */
export function rulesList(items: readonly string[], itemClass = ''): string {
  const open = itemClass ? `<li class="${itemClass}">` : '<li>';
  return `<ul class="rules">${items.map((item) => `${open}${item}</li>`).join('')}</ul>`;
}

export function renderLesson(stageIndex: number): void {
  const ctx = quizContext();
  const stage = at(STAGES, stageIndex);
  const world = at(WORLDS, stage.w - 1);
  const traps = stage.traps(ctx);
  const instrument = stage.inst ? ` · ${INSTRUMENTS[progress.inst].name}` : '';
  appRoot().innerHTML =
    '<div class="bar"><button type="button" class="back" id="home">← 홈</button></div>\n' +
    '  <div class="card lesson">' +
    `<div class="eyebrow">WORLD ${world.n} · ${world.name} · ${stage.id}${instrument}</div>` +
    `<h2>${titleOf(stage, ctx)}</h2>` +
    '<p class="sub">10문제 · 6개 이상 맞히면 다음 단계가 열려요 (8개 ★★, 10개 ★★★)</p>\n' +
    `  <h3>규칙</h3>${rulesList(stage.rules(ctx))}\n` +
    `  ${traps.length ? `<h3>자주 하는 실수</h3>${rulesList(traps, 'trap')}` : ''}\n` +
    '  <div class="row" style="justify-content:flex-start">' +
    '<button type="button" class="btn" id="go">시작하기</button>' +
    '<span class="hint">키보드: 숫자 1~5로 선택, Enter로 다음</span></div></div>';
  onClick(query('#home'), () => {
    navigate().home();
  });
  onClick(query('#go'), () => {
    navigate().playStage(stageIndex);
  });
  scrollToTop();
}
