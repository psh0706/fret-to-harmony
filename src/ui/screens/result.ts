/** 결과 화면: 점수, 별, 틀린 문제 목록, 다시 하기 / 다음 단계 */
import { STAGES, stageKey, titleOf } from '../../quiz/index.ts';
import { at } from '../../shared/array.ts';
import { appRoot, onClick, query, starsHtml } from '../dom.ts';
import { navigate } from '../navigation.ts';
import { type Game, isUnlocked, progress, quizContext, saveProgress } from '../state.ts';

/** 10개 ★★★, 8개 이상 ★★, 6개 이상 ★ (10문제 기준) */
export function starsFor(score: number, total: number): number {
  if (score >= total) return 3;
  if (score >= Math.ceil(total * 0.8)) return 2;
  if (score >= Math.ceil(total * 0.6)) return 1;
  return 0;
}

function message(stars: number, isReview: boolean): string {
  if (stars === 3) return '완벽해요. 이 단계는 확실히 익혔어요.';
  if (stars > 0) return isReview ? '복습 완료.' : '통과! 다음 단계가 열렸어요.';
  return '6개 이상 맞히면 통과예요. 규칙을 한 번 더 보고 다시 도전해요.';
}

function recordStars(game: Game, stars: number): void {
  if (game.isReview) return;
  const key = stageKey(game.stage, progress.inst);
  progress.stars[key] = Math.max(progress.stars[key] ?? 0, stars);
  saveProgress();
}

function wrongListHtml(game: Game): string {
  if (!game.wrongAnswers.length) return '';
  const items = game.wrongAnswers.map(
    (wrong) => `<li><span>${wrong.prompt}</span><b>${wrong.answer}</b></li>`,
  );
  return `<ul class="misslist">${items.join('')}</ul>`;
}

export function renderResult(game: Game): void {
  const total = game.questions.length;
  const stars = starsFor(game.score, total);
  recordStars(game, stars);
  const index = game.stageIndex;
  const next = index >= 0 && index < STAGES.length - 1 && isUnlocked(index + 1) ? index + 1 : -1;
  const nextButton =
    next >= 0
      ? `<button type="button" class="btn" id="nx">다음 단계 ${at(STAGES, next).id}</button>`
      : '';
  appRoot().innerHTML =
    '<div class="bar"><button type="button" class="back" id="home">← 홈</button>' +
    `<span class="st"><span>${game.stage.id}</span>` +
    `${titleOf(game.stage, quizContext())}</span></div>\n` +
    '  <div class="card result">' +
    `<div class="big">${game.score}` +
    `<span class="muted" style="font-size:.45em"> / ${total}</span></div>` +
    `<div class="stars">${starsHtml(stars)}</div>\n` +
    `  <p>${message(stars, game.isReview)}</p>\n` +
    `  ${wrongListHtml(game)}\n` +
    '  <div class="row"><button type="button" class="btn ghost" id="again">다시 하기</button>' +
    `${nextButton}</div></div>`;
  onClick(query('#home'), () => {
    navigate().home();
  });
  onClick(query('#again'), () => {
    if (game.isReview) navigate().playReview();
    else navigate().lesson(index);
  });
  onClick(query('#nx'), () => {
    navigate().lesson(next);
  });
}
