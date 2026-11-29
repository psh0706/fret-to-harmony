/**
 * 문제 화면: 보기 고르기, 지판 누르기, 듣기, 정답·오답 풀이, 키보드.
 *
 * 원본 이름과의 대응: startStage → startStage, startReview → startReview,
 * renderQ → renderQuestion, answerMC → answerChoice, clickCell → pressCell,
 * finish → finish, next → nextQuestion, fxRules → rulesFold
 */
import {
  type BoardQuestion,
  type Question,
  STAGES,
  explainWrongAnswer,
  makeSet,
  nameThePosition,
  stripTags,
  titleOf,
} from '../../quiz/index.ts';
import { at } from '../../shared/array.ts';
import { SHARP_NAMES } from '../../theory/index.ts';
import { audioContext } from '../audio.ts';
import { boardHtml, setMark } from '../board.ts';
import { appRoot, mustQuery, onClick, query, scrollToTop } from '../dom.ts';
import { navigate } from '../navigation.ts';
import { playNotes, playTone } from '../sound.ts';
import {
  type Game,
  currentGame,
  currentQuestion,
  foldState,
  newGame,
  progress,
  quizContext,
  saveFoldState,
  saveProgress,
  setGame,
} from '../state.ts';
import { rulesList } from './lesson.ts';
import { renderResult } from './result.ts';

const QUESTIONS_PER_STAGE = 10;
const REVIEW_STAGE = { id: '복습', title: '오답 복습', perInstrument: true } as const;

export function startStage(stageIndex: number): void {
  const stage = at(STAGES, stageIndex);
  audioContext();
  const questions = makeSet(stage, QUESTIONS_PER_STAGE, quizContext());
  setGame(newGame(stageIndex, stage, questions));
  renderQuestion();
}

/** 틀린 자리를 섞어서 최대 10개, "이 자리의 음 이름은?"으로 다시 낸다 */
export function startReview(): void {
  const misses = Object.values(progress.misses[progress.inst] ?? {});
  if (!misses.length) return;
  audioContext();
  const ctx = quizContext();
  const questions = ctx
    .shuffle(misses)
    .slice(0, QUESTIONS_PER_STAGE)
    // 저장 형식(#12)은 그대로 { s, f }
    .map((miss) => nameThePosition(ctx, miss.s, miss.f, 'std'));
  setGame(newGame(-1, REVIEW_STAGE, questions));
  renderQuestion();
}

const game = (): Game => {
  const current = currentGame();
  if (!current) throw new Error('진행 중인 판이 없음');
  return current;
};

const isListening = (question: Question) => question.type === 'choice' && question.listening;

function topBarHtml(current: Game): string {
  const dots = current.questions
    .map((_, k) => {
      let state = '';
      if (k < current.current) state = current.results[k] ? 'ok' : 'bad';
      else if (k === current.current) state = 'cur';
      return `<i class="${state}"></i>`;
    })
    .join('');
  const combo = current.combo > 1 ? `콤보 ×${current.combo}` : '';
  const position = `${current.current + 1}/${current.questions.length}`;
  return (
    '<div class="bar"><button type="button" class="back" id="quit">← 그만하기</button>' +
    `<span class="st"><span>${current.stage.id}</span>` +
    `${titleOf(current.stage, quizContext())}</span>` +
    `<span class="dots" aria-label="${position}">${dots}</span>` +
    `<span class="combo">${combo}</span></div>`
  );
}

function questionBodyHtml(question: Question): string {
  let html = '';
  if (isListening(question)) {
    const muted = progress.sound
      ? ''
      : '<span class="hint">소리가 꺼져 있어요. 홈 아래 설정에서 켜주세요.</span>';
    html +=
      '<div class="ear"><button type="button" class="btn ghost" id="replay">▶ 다시 듣기</button>' +
      `${muted}</div>`;
  }
  if (question.type === 'board' || question.marks) {
    const board = boardHtml(quizContext(), {
      marks: question.marks ?? [],
      highlightString: question.type === 'board' ? question.highlightString : undefined,
      locked: question.type !== 'board',
    });
    html += `<div id="qb">${board}</div>`;
  }
  if (question.type === 'board') {
    const count = question.targets.length;
    const hint = count > 1 ? `남은 음: <b>${count}</b>개` : '지판에서 한 칸을 누르세요';
    html += `<p class="hint" id="prog">${hint}</p>`;
  }
  if (question.type === 'choice') {
    const options = question.options
      .map(
        (option, k) =>
          `<button type="button" class="opt" data-k="${k}"><kbd>${k + 1}</kbd>` +
          `<span>${option.label}</span></button>`,
      )
      .join('');
    html += `<div class="opts">${options}</div>`;
  }
  return html;
}

function bindQuestion(question: Question): void {
  onClick(query('#quit'), () => {
    navigate().home();
  });
  if (isListening(question)) {
    onClick(query('#replay'), () => {
      playNotes(question.play, question.playMode);
    });
    setTimeout(() => {
      playNotes(question.play, question.playMode);
    }, 250);
  }
  if (question.type === 'choice') {
    appRoot()
      .querySelectorAll<HTMLElement>('.opt')
      .forEach((button) => {
        button.onclick = () => {
          answerChoice(Number(button.dataset.k));
        };
      });
  }
  if (question.type === 'board') {
    mustQuery('#qb')
      .querySelectorAll<HTMLElement>('.cell')
      .forEach((cell) => {
        cell.onclick = () => {
          pressCell({ string: Number(cell.dataset.string), fret: Number(cell.dataset.fret) });
        };
      });
  }
}

function renderQuestion(): void {
  const current = game();
  const question = currentQuestion(current);
  current.picked = null;
  current.answered = false;
  current.found = new Set();
  const position = `${current.current + 1}/${current.questions.length}`;
  appRoot().innerHTML =
    topBarHtml(current) +
    `<div class="card"><div class="kind">${question.kind} · ${position}</div>` +
    `<div class="prompt">${question.prompt}</div>` +
    questionBodyHtml(question) +
    '<div id="fb"></div></div>';
  bindQuestion(question);
}

function answerChoice(optionIndex: number): void {
  const current = game();
  const question = currentQuestion(current);
  if (current.answered || question.type !== 'choice') return;
  const option = question.options[optionIndex];
  if (!option) return;
  current.picked = option.label;
  appRoot()
    .querySelectorAll<HTMLButtonElement>('.opt')
    .forEach((button, j) => {
      button.disabled = true;
      if (at(question.options, j).correct) button.classList.add('ok');
      else if (j === optionIndex) button.classList.add('bad');
    });
  const asked = question.marks?.find((mark) => mark.style === 'q');
  if (asked) setMark(mustQuery('#qb'), asked, question.answer, option.correct ? 'ok' : 'bad');
  finish(option.correct);
}

const sameCell = (
  left: { string: number; fret: number },
  right: { string: number; fret: number },
) => left.string === right.string && left.fret === right.fret;

function pressCell(cell: { string: number; fret: number }): void {
  const current = game();
  const question = currentQuestion(current);
  if (current.answered || question.type !== 'board') return;
  if (question.marks.some((mark) => sameCell(mark, cell))) return;
  const board = mustQuery('#qb');
  const midi = quizContext().midiAt(cell.string, cell.fret);
  const hit = question.targets.findIndex(
    (target, i) => !current.found.has(i) && target.cells.some((spot) => sameCell(spot, cell)),
  );
  if (hit >= 0) {
    current.found.add(hit);
    setMark(board, cell, at(question.targets, hit).label, 'ok');
    playTone(midi, 0, 0.8);
    const left = question.targets.length - current.found.size;
    const progressHint = query('#prog');
    if (progressHint) progressHint.innerHTML = left ? `남은 음: <b>${left}</b>개` : '완료!';
    if (!left) finish(true);
    return;
  }
  const alreadyFound = question.targets.some(
    (target, i) => current.found.has(i) && target.cells.some((spot) => sameCell(spot, cell)),
  );
  if (alreadyFound) return;
  const pc = quizContext().pitchClassAt(cell.string, cell.fret);
  setMark(board, cell, at(SHARP_NAMES, pc), 'bad');
  playTone(midi, 0, 0.6, 0.2);
  question.targets.forEach((target, i) => {
    if (!current.found.has(i)) {
      target.cells.forEach((spot) => {
        setMark(board, spot, target.label, 'ans');
      });
    }
  });
  finish(false);
}

/** 점수, 콤보, XP, 오답 복습 목록 갱신 */
function recordAnswer(current: Game, question: Question, correct: boolean): void {
  current.answered = true;
  current.results.push(correct);
  const missKey = question.missCell
    ? `${question.missCell.string}-${question.missCell.fret}`
    : null;
  if (correct) {
    current.score++;
    current.combo++;
    progress.xp += 10 + Math.min(current.combo - 1, 5) * 2;
    const misses = progress.misses[progress.inst];
    if (missKey && misses) {
      progress.misses[progress.inst] = Object.fromEntries(
        Object.entries(misses).filter(([key]) => key !== missKey),
      );
    }
  } else {
    current.combo = 0;
    current.wrongAnswers.push({ prompt: stripTags(question.recap), answer: question.answer });
    if (missKey && question.missCell) {
      const misses = (progress.misses[progress.inst] ??= {});
      misses[missKey] = { s: question.missCell.string, f: question.missCell.fret };
    }
  }
  saveProgress();
}

/** 지판 문제를 맞히면 같은 음의 다른 자리를 흐리게 보여 준다 */
function showOtherPositions(question: BoardQuestion): void {
  const board = mustQuery('#qb');
  question.targets.forEach((target) => {
    target.cells.forEach((cell) => {
      const element = board.querySelector(
        `.cell[data-string="${cell.string}"][data-fret="${cell.fret}"]`,
      );
      if (element && !element.innerHTML) setMark(board, cell, target.label, 'ghost');
    });
  });
}

const fold = (key: 'sol' | 'rule', summary: string, body: string) =>
  `<details class="fx" data-fx="${key}"${foldState[key] ? ' open' : ''}>` +
  `<summary>${summary}</summary><div class="fxb">${body}</div></details>`;

const FALLBACK_RULES = rulesList([
  '기준 프렛 <b>0·5·7·10·12</b>에서 출발해서 세기',
  '<b>#</b> = 아래 글자 + # · <b>♭</b> = 위 글자 + ♭',
  '<b>B-C, E-F</b> 사이에는 #/♭ 없음',
]);

/** "공식 다시 보기": 스테이지 규칙과 실수. 오답 복습처럼 규칙이 없으면 기본 지판 규칙 */
function rulesFold(current: Game): string {
  const stage = current.stage;
  if (!stage.rules) return fold('rule', '공식 다시 보기', FALLBACK_RULES);
  const ctx = quizContext();
  const items = stage.rules(ctx).map((rule) => `<li>${rule}</li>`);
  const traps = (stage.traps?.(ctx) ?? []).map((trap) => `<li class="trap">${trap}</li>`);
  return fold(
    'rule',
    `공식 다시 보기 · ${titleOf(stage, ctx)}`,
    `<ul class="rules">${items.join('')}${traps.join('')}</ul>`,
  );
}

function feedbackHtml(current: Game, question: Question, correct: boolean): string {
  const praise = ['정답!', '맞아요!', '좋아요!'];
  const heading = correct
    ? at(praise, Math.floor(Math.random() * praise.length))
    : `아쉬워요. 정답은 ${question.answer}`;
  const picked = current.picked;
  const why = !correct && picked ? explainWrongAnswer(question, picked) : '';
  const whyBox =
    why && picked
      ? `<div class="whybox"><span class="wl">고른 답: ${picked}</span>${why}</div>`
      : '';
  const last = current.current === current.questions.length - 1;
  const hearButton =
    question.play && !isListening(question)
      ? '<button type="button" class="btn ghost" id="hear">▶ 소리</button>'
      : '';
  return (
    `<div class="fb ${correct ? 'ok' : 'bad'}"><h3>${heading}</h3>${whyBox}` +
    fold('sol', '이 문제 풀이', question.explain) +
    rulesFold(current) +
    `<div class="fb-actions">${hearButton}` +
    `<button type="button" class="btn" id="next">${last ? '결과 보기' : '다음'}</button></div></div>`
  );
}

function bindFeedback(question: Question): void {
  onClick(query('#hear'), () => {
    playNotes(question.play, question.playMode);
  });
  document.querySelectorAll<HTMLDetailsElement>('#fb details.fx').forEach((details) => {
    details.addEventListener('toggle', () => {
      foldState[details.dataset.fx as 'sol' | 'rule'] = details.open;
      saveFoldState();
    });
  });
  const nextButton = mustQuery('#next');
  nextButton.onclick = nextQuestion;
  nextButton.focus({ preventScroll: true });
  mustQuery('#fb').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function finish(correct: boolean): void {
  const current = game();
  const question = currentQuestion(current);
  recordAnswer(current, question, correct);
  if (question.type === 'board' && correct) showOtherPositions(question);
  if (!isListening(question) && question.play) playNotes(question.play, question.playMode);
  mustQuery('#fb').innerHTML = feedbackHtml(current, question, correct);
  bindFeedback(question);
}

function nextQuestion(): void {
  const current = game();
  if (current.current < current.questions.length - 1) {
    current.current++;
    renderQuestion();
    scrollToTop();
  } else {
    renderResult(current);
  }
}

const hasModifier = (event: KeyboardEvent) => event.metaKey || event.ctrlKey || event.altKey;
const isNextKey = (key: string) => key === 'Enter' || key === ' ';

function onKeyDown(event: KeyboardEvent): void {
  const current = currentGame();
  if (!current || hasModifier(event)) return;
  if (current.answered) {
    if (isNextKey(event.key) && query('#next')) {
      event.preventDefault();
      nextQuestion();
    }
    return;
  }
  if (/^[1-9]$/.test(event.key) && currentQuestion(current).type === 'choice') {
    answerChoice(Number(event.key) - 1);
  }
}

/** 숫자 1~9로 보기 고르기, Enter·Space로 다음 */
export function bindKeyboard(): void {
  document.addEventListener('keydown', onKeyDown);
}
