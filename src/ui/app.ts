/**
 * 화면: 홈, 레슨, 문제, 결과. 원본 renderHome, renderLesson, startStage, startReview,
 * renderQ, answerMC, clickCell, finish, next, renderEnd와 키보드 처리.
 *
 * 화면 동작은 원본과 같게 옮겼다. 바뀐 것은 계정 동기화 제거뿐이고,
 * 저장 상태 표시(chip)는 원본이 Claude 밖에서 보여 주던 문구("이 브라우저에만 저장")를 그대로 쓴다.
 */
import {
  type QuizContext,
  type Question,
  type Stage,
  STAGES,
  WORLDS,
  createContext,
  makeSet,
  qName,
  stageKey,
  stripTags,
  titleOf,
  whyOf,
} from '../quiz/index.ts';
import {
  INSTRUMENTS,
  type InstrumentId,
  SHARP_NAMES,
  isNaturalPc,
  pcPairName,
  stringsOf,
} from '../theory/index.ts';
import { type AudioSettings, ac, play as playRaw, tone as toneRaw } from './audio.ts';
import { boardHTML, mkHTML, setMark } from './board.ts';
import { type SaveState, browserStorage, loadFx, loadState, saveFx, saveState } from './storage.ts';

/** 복습 판처럼 STAGES에 없는 가짜 스테이지 */
type PlayStage = Pick<Stage, 'id' | 't'> & Partial<Pick<Stage, 'inst' | 'rules' | 'traps'>>;

interface Game {
  i: number;
  st: PlayStage;
  qs: Question[];
  n: number;
  score: number;
  combo: number;
  res: boolean[];
  wrong: { p: string; a: string }[];
  review?: boolean;
  q?: Question;
  picked: string | null;
  answered: boolean;
  found: Set<number>;
}

const storage = browserStorage();
const S: SaveState = loadState(storage);
const FX = loadFx(storage);
let ctx: QuizContext = createContext(S.inst, Math.random);
let G: Game | null = null;
let explorerMode: 'nat' | 'all' | 'hide' = 'nat';

/** 저장 상태 표시. 원본에서 Claude 밖일 때의 문구 */
const STORAGE_CHIP = { st: 'local', text: '이 브라우저에만 저장' };

const $ = <E extends Element = HTMLElement>(sel: string): E | null =>
  document.querySelector<E>(sel);
const app = (): HTMLElement => $('#app')!;
const save = () => saveState(storage, S);
const audio = (): AudioSettings => ({ sound: S.sound, octUp: S.octUp, guitar: ctx.isGtr() });
const play = (ms: readonly number[] | null, mode?: Question['playMode']) =>
  playRaw(audio(), ms, mode);
const tone = (m: number, t0: number, dur: number, vol?: number) =>
  toneRaw(audio(), m, t0, dur, vol);
const pick = <V>(arr: readonly V[]): V => arr[Math.floor(Math.random() * arr.length)]!;
const shuffle = <V>(arr: readonly V[]): V[] => createContext(S.inst, Math.random).shuffle(arr);

function setInst(k: string): void {
  S.inst = Object.hasOwn(INSTRUMENTS, k) ? (k as InstrumentId) : 'bass';
  ctx = createContext(S.inst, Math.random);
}

const T = (st: PlayStage) => titleOf(st, ctx);
const starsOf = (st: Stage) => S.stars[stageKey(st, S.inst)] || 0;
const isUnlocked = (i: number) =>
  S.unlockAll || i === 0 || starsOf(STAGES[i]!) > 0 || starsOf(STAGES[i - 1]!) > 0;

function toast(t: string): void {
  const el = $('#toast')!;
  el.textContent = t;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 1400);
}
let toastTimer: ReturnType<typeof setTimeout> | undefined;

const starHTML = (n: number) =>
  [1, 2, 3].map((i) => `<span class="${i <= n ? 'on' : ''}">★</span>`).join('');
const onClick = (el: Element | null, fn: (e: MouseEvent) => void) => {
  if (el) (el as HTMLElement).onclick = fn;
};
const scrollTop = () => window.scrollTo && window.scrollTo(0, 0);

// ===== HOME =====
export function renderHome(): void {
  G = null;
  const total = STAGES.length * 3;
  const got = STAGES.reduce((a, st) => a + starsOf(st), 0);
  const cleared = STAGES.filter((st) => starsOf(st) > 0).length;
  const nextIdx = STAGES.findIndex((st, i) => isUnlocked(i) && !starsOf(st));
  const missN = Object.keys(S.misses[S.inst] || {}).length;
  const names = stringsOf(S.inst).map((x) => x.name);
  let h = `<header class="top"><div><div class="eyebrow">${INSTRUMENTS[S.inst].name} · ${names.join(' ')} 튜닝</div><h1>지판에서 화성까지</h1><p>지판의 모든 음부터 텐션까지, 단계를 깨면서 화성악을 익혀요.</p></div>
  <div class="seg" role="group" aria-label="악기 선택">${(Object.keys(INSTRUMENTS) as InstrumentId[]).map((k) => `<button type="button" data-inst="${k}" aria-pressed="${S.inst === k}">${INSTRUMENTS[k].name}</button>`).join('')}</div></header>
  <div class="stats"><span class="chip">별 <b>${got}</b>/${total}</span><span class="chip">클리어 <b>${cleared}</b>/${STAGES.length}</span><span class="chip">XP <b>${S.xp}</b></span><span class="chip cloud" id="cloudChip" data-st="${STORAGE_CHIP.st}">${STORAGE_CHIP.text}</span>${missN ? `<button type="button" class="chip" id="review" style="cursor:pointer;border-color:var(--bad)">오답 복습 <b>${missN}</b></button>` : ''}${nextIdx >= 0 ? `<button type="button" class="chip" id="cont" style="cursor:pointer;border-color:var(--accent)">이어하기 <b>${STAGES[nextIdx]!.id}</b></button>` : ''}</div>
  <section class="hero"><div class="hero-head"><h2>지판 탐색</h2><div class="toggles" role="group" aria-label="표시">${(
    [
      ['nat', '자연음'],
      ['all', '모든 음'],
      ['hide', '숨기기'],
    ] as const
  )
    .map(
      ([k, l]) =>
        `<button type="button" class="tg" data-ex="${k}" aria-pressed="${explorerMode === k}">${l}</button>`,
    )
    .join('')}</div></div>
  <div id="explorer">${explorerBoard()}</div><div class="legend"><span>칸을 누르면 소리와 이름이 나와요.</span><span>점: 3 · 5 · 7 · 9 · 12프렛</span></div></section>`;
  for (const w of WORLDS) {
    h += `<section class="world"><div class="world-head"><span class="wnum">WORLD ${w.n}</span><h2>${w.name}</h2></div><p class="wdesc">${w.desc}</p><div class="tiles">`;
    STAGES.forEach((st, i) => {
      if (st.w !== w.n) return;
      const un = isUnlocked(i);
      const stars = starsOf(st);
      h += `<button type="button" class="tile${un ? '' : ' locked'}${i === nextIdx ? ' next' : ''}" data-st="${i}" ${un ? '' : 'aria-disabled="true"'}><span class="id"><span>${st.id}</span>${st.inst ? `<span class="tag inst">${INSTRUMENTS[S.inst].name}</span>` : ''}</span><span class="tt">${T(st)}</span><span class="stars">${un ? starHTML(stars) : '잠김'}</span></button>`;
    });
    h += '</div></section>';
  }
  h += `<div class="settings"><span class="lbl">설정</span>
   <button type="button" class="tg" id="sSound" aria-pressed="${S.sound}">소리 ${S.sound ? '켜짐' : '꺼짐'}</button>
   <button type="button" class="tg" id="sOct" aria-pressed="${S.octUp}">한 옥타브 올려 듣기${S.inst === 'bass' ? ' (노트북 스피커용)' : ''}</button>
   <button type="button" class="tg" id="sAll" aria-pressed="${S.unlockAll}">모든 단계 열기</button>
   <button type="button" class="tg" id="sReset">기록 초기화</button></div>`;
  const root = app();
  root.innerHTML = h;
  scrollTop();
  root.querySelectorAll<HTMLElement>('[data-inst]').forEach(
    (b) =>
      (b.onclick = () => {
        setInst(b.dataset.inst!);
        save();
        renderHome();
        toast(`${INSTRUMENTS[S.inst].name} 모드`);
      }),
  );
  root.querySelectorAll<HTMLElement>('[data-ex]').forEach(
    (b) =>
      (b.onclick = () => {
        explorerMode = b.dataset.ex as typeof explorerMode;
        root
          .querySelectorAll('[data-ex]')
          .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        $('#explorer')!.innerHTML = explorerBoard();
        bindExplorer();
      }),
  );
  bindExplorer();
  root.querySelectorAll<HTMLElement>('.tile').forEach(
    (b) =>
      (b.onclick = () => {
        const i = +b.dataset.st!;
        if (!isUnlocked(i)) {
          toast('이전 단계를 먼저 깨주세요 (별 1개 이상)');
          return;
        }
        renderLesson(i);
      }),
  );
  onClick($('#review'), startReview);
  onClick($('#cont'), () => renderLesson(nextIdx));
  onClick($('#sSound'), () => {
    S.sound = !S.sound;
    save();
    renderHome();
  });
  onClick($('#sOct'), () => {
    S.octUp = !S.octUp;
    save();
    renderHome();
    if (S.octUp) play([ctx.mAt(0, 0)]);
  });
  onClick($('#sAll'), () => {
    S.unlockAll = !S.unlockAll;
    save();
    renderHome();
  });
  onClick($('#sReset'), (e) => {
    const b = e.currentTarget as HTMLElement;
    if (b.dataset.arm) {
      S.stars = {};
      S.xp = 0;
      S.misses = {};
      save();
      renderHome();
      toast('기록을 지웠어요');
    } else {
      b.dataset.arm = '1';
      b.textContent = '한 번 더 누르면 모두 지워져요';
      b.style.borderColor = 'var(--bad)';
    }
  });
}

function explorerBoard(): string {
  const marks: { s: number; f: number; label: string; cls: string }[] = [];
  if (explorerMode !== 'hide')
    for (const cell of ctx.cells(() => true)) {
      const pc = ctx.pcAt(cell.s, cell.f);
      if (explorerMode === 'nat' && !isNaturalPc(pc)) continue;
      marks.push({
        ...cell,
        label: isNaturalPc(pc) ? SHARP_NAMES[pc]! : pcPairName(pc),
        cls: 'name' + (isNaturalPc(pc) ? '' : ' sharp'),
      });
    }
  return boardHTML(ctx, { marks });
}

function bindExplorer(): void {
  $('#explorer')!
    .querySelectorAll<HTMLElement>('.cell')
    .forEach(
      (cell) =>
        (cell.onclick = () => {
          const s = +cell.dataset.s!;
          const f = +cell.dataset.f!;
          const pc = ctx.pcAt(s, f);
          play([ctx.mAt(s, f)]);
          toast(`${ctx.sName(s)} ${f}프렛 = ${pcPairName(pc)}`);
          const prev = cell.innerHTML;
          cell.innerHTML = mkHTML(isNaturalPc(pc) ? SHARP_NAMES[pc]! : pcPairName(pc), 'flash');
          setTimeout(() => {
            if (cell.isConnected) cell.innerHTML = prev;
          }, 900);
        }),
    );
}

// ===== LESSON =====
function renderLesson(i: number): void {
  const st = STAGES[i]!;
  const w = WORLDS[st.w - 1]!;
  const traps = st.traps(ctx);
  app().innerHTML = `<div class="bar"><button type="button" class="back" id="home">← 홈</button></div>
  <div class="card lesson"><div class="eyebrow">WORLD ${w.n} · ${w.name} · ${st.id}${st.inst ? ' · ' + INSTRUMENTS[S.inst].name : ''}</div><h2>${T(st)}</h2><p class="sub">10문제 · 6개 이상 맞히면 다음 단계가 열려요 (8개 ★★, 10개 ★★★)</p>
  <h3>규칙</h3><ul class="rules">${st
    .rules(ctx)
    .map((r) => `<li>${r}</li>`)
    .join('')}</ul>
  ${traps.length ? `<h3>자주 하는 실수</h3><ul class="rules">${traps.map((r) => `<li class="trap">${r}</li>`).join('')}</ul>` : ''}
  <div class="row" style="justify-content:flex-start"><button type="button" class="btn" id="go">시작하기</button><span class="hint">키보드: 숫자 1~5로 선택, Enter로 다음</span></div></div>`;
  onClick($('#home'), renderHome);
  onClick($('#go'), () => startStage(i));
  scrollTop();
}

// ===== PLAY =====
function startStage(i: number): void {
  const st = STAGES[i]!;
  ac();
  G = {
    i,
    st,
    qs: makeSet(st, 10, ctx),
    n: 0,
    score: 0,
    combo: 0,
    res: [],
    wrong: [],
    picked: null,
    answered: false,
    found: new Set(),
  };
  renderQ();
}

function startReview(): void {
  const m = Object.values(S.misses[S.inst] || {});
  if (!m.length) return;
  ac();
  const qs = shuffle(m)
    .slice(0, 10)
    .map((p) => qName(ctx, p.s, p.f, 'std'));
  G = {
    i: -1,
    st: { id: '복습', t: '오답 복습', inst: true },
    qs,
    n: 0,
    score: 0,
    combo: 0,
    res: [],
    wrong: [],
    review: true,
    picked: null,
    answered: false,
    found: new Set(),
  };
  renderQ();
}

function renderQ(): void {
  const g = G!;
  const q = g.qs[g.n]!;
  g.q = q;
  g.picked = null;
  g.answered = false;
  g.found = new Set();
  const dots = g.qs
    .map(
      (_, k) => `<i class="${k < g.n ? (g.res[k] ? 'ok' : 'bad') : k === g.n ? 'cur' : ''}"></i>`,
    )
    .join('');
  let h = `<div class="bar"><button type="button" class="back" id="quit">← 그만하기</button><span class="st"><span>${g.st.id}</span>${T(g.st)}</span><span class="dots" aria-label="${g.n + 1}/${g.qs.length}">${dots}</span><span class="combo">${g.combo > 1 ? `콤보 ×${g.combo}` : ''}</span></div>
  <div class="card"><div class="kind">${q.kind} · ${g.n + 1}/${g.qs.length}</div><div class="prompt">${q.prompt}</div>`;
  const ear = q.type === 'mc' && q.ear;
  if (ear)
    h += `<div class="ear"><button type="button" class="btn ghost" id="replay">▶ 다시 듣기</button>${S.sound ? '' : '<span class="hint">소리가 꺼져 있어요. 홈 아래 설정에서 켜주세요.</span>'}</div>`;
  if (q.type === 'board' || q.marks)
    h += `<div id="qb">${boardHTML(ctx, { marks: q.marks || [], rowHi: q.type === 'board' ? q.rowHi : undefined, locked: q.type !== 'board' })}</div>`;
  if (q.type === 'board')
    h += `<p class="hint" id="prog">${q.groups.length > 1 ? `남은 음: <b>${q.groups.length}</b>개` : '지판에서 한 칸을 누르세요'}</p>`;
  if (q.type === 'mc')
    h += `<div class="opts">${q.options.map((o, k) => `<button type="button" class="opt" data-k="${k}"><kbd>${k + 1}</kbd><span>${o.l}</span></button>`).join('')}</div>`;
  h += `<div id="fb"></div></div>`;
  const root = app();
  root.innerHTML = h;
  onClick($('#quit'), renderHome);
  if (ear) {
    onClick($('#replay'), () => play(q.play, q.playMode));
    setTimeout(() => play(q.play, q.playMode), 250);
  }
  if (q.type === 'mc')
    root
      .querySelectorAll<HTMLElement>('.opt')
      .forEach((b) => (b.onclick = () => answerMC(+b.dataset.k!)));
  if (q.type === 'board')
    $('#qb')!
      .querySelectorAll<HTMLElement>('.cell')
      .forEach((cell) => (cell.onclick = () => clickCell(+cell.dataset.s!, +cell.dataset.f!)));
}

function answerMC(k: number): void {
  const g = G!;
  const q = g.q!;
  if (g.answered || q.type !== 'mc') return;
  const o = q.options[k];
  if (!o) return;
  g.picked = o.l;
  app()
    .querySelectorAll<HTMLButtonElement>('.opt')
    .forEach((b, j) => {
      b.disabled = true;
      if (q.options[j]!.ok) b.classList.add('ok');
      else if (j === k) b.classList.add('bad');
    });
  if (q.marks) {
    const m = q.marks.find((x) => x.cls === 'q');
    if (m) setMark($('#qb')!, m.s, m.f, q.answer, o.ok ? 'ok' : 'bad');
  }
  finish(o.ok);
}

function clickCell(s: number, f: number): void {
  const g = G!;
  const q = g.q!;
  if (g.answered || q.type !== 'board') return;
  const qb = $('#qb')!;
  if ((q.marks || []).some((m) => m.s === s && m.f === f)) return;
  const gi = q.groups.findIndex(
    (gr, i) => !g.found.has(i) && gr.cells.some((x) => x.s === s && x.f === f),
  );
  if (gi >= 0) {
    g.found.add(gi);
    setMark(qb, s, f, q.groups[gi]!.label, 'ok');
    tone(ctx.mAt(s, f), 0, 0.8);
    const left = q.groups.length - g.found.size;
    const pr = $('#prog');
    if (pr) pr.innerHTML = left ? `남은 음: <b>${left}</b>개` : '완료!';
    if (!left) finish(true);
    return;
  }
  if (q.groups.some((gr, i) => g.found.has(i) && gr.cells.some((x) => x.s === s && x.f === f)))
    return;
  setMark(qb, s, f, SHARP_NAMES[ctx.pcAt(s, f)]!, 'bad');
  tone(ctx.mAt(s, f), 0, 0.6, 0.2);
  q.groups.forEach((gr, i) => {
    if (!g.found.has(i)) gr.cells.forEach((x) => setMark(qb, x.s, x.f, gr.label, 'ans'));
  });
  finish(false);
}

function explainRuleFallback(): string {
  return '<ul class="rules"><li>기준 프렛 <b>0·5·7·10·12</b>에서 출발해서 세기</li><li><b>#</b> = 아래 글자 + # · <b>♭</b> = 위 글자 + ♭</li><li><b>B-C, E-F</b> 사이에는 #/♭ 없음</li></ul>';
}

function fxRules(): string {
  const st = G!.st;
  if (!st || typeof st.rules !== 'function')
    return `<details class="fx" data-fx="rule"${FX.rule ? ' open' : ''}><summary>공식 다시 보기</summary><div class="fxb">${explainRuleFallback()}</div></details>`;
  const r = st.rules(ctx);
  const t = st.traps ? st.traps(ctx) : [];
  return `<details class="fx" data-fx="rule"${FX.rule ? ' open' : ''}><summary>공식 다시 보기 · ${T(st)}</summary><div class="fxb"><ul class="rules">${r.map((x) => `<li>${x}</li>`).join('')}${t.map((x) => `<li class="trap">${x}</li>`).join('')}</ul></div></details>`;
}

function bindFx(): void {
  document.querySelectorAll<HTMLDetailsElement>('#fb details.fx').forEach((d) =>
    d.addEventListener('toggle', () => {
      FX[d.dataset.fx as keyof typeof FX] = d.open;
      saveFx(storage, FX);
    }),
  );
}

function finish(ok: boolean): void {
  const g = G!;
  const q = g.q!;
  g.answered = true;
  g.res.push(ok);
  if (ok) {
    g.score++;
    g.combo++;
    const gain = 10 + Math.min(g.combo - 1, 5) * 2;
    S.xp += gain;
    if (q.miss && S.misses[S.inst]) delete S.misses[S.inst]![q.miss.s + '-' + q.miss.f];
  } else {
    g.combo = 0;
    g.wrong.push({ p: stripTags(q.recap), a: q.answer });
    if (q.miss) {
      S.misses[S.inst] = S.misses[S.inst] || {};
      S.misses[S.inst]![q.miss.s + '-' + q.miss.f] = { s: q.miss.s, f: q.miss.f };
    }
  }
  save();
  if (q.type === 'board' && ok) {
    const qb = $('#qb')!;
    q.groups.forEach((gr) =>
      gr.cells.forEach((x) => {
        const cell = qb.querySelector(`.cell[data-s="${x.s}"][data-f="${x.f}"]`);
        if (cell && !cell.innerHTML) setMark(qb, x.s, x.f, gr.label, 'ghost');
      }),
    );
  }
  const ear = q.type === 'mc' && q.ear;
  if (!ear && q.play) play(q.play, q.playMode);
  const last = g.n === g.qs.length - 1;
  const why = !ok && q.type === 'mc' && g.picked ? whyOf(q, g.picked) : '';
  $('#fb')!.innerHTML =
    `<div class="fb ${ok ? 'ok' : 'bad'}"><h3>${ok ? pick(['정답!', '맞아요!', '좋아요!']) : '아쉬워요. 정답은 ' + q.answer}</h3>${why ? `<div class="whybox"><span class="wl">고른 답: ${g.picked}</span>${why}</div>` : ''}<details class="fx" data-fx="sol"${FX.sol ? ' open' : ''}><summary>이 문제 풀이</summary><div class="fxb">${q.explain}</div></details>${fxRules()}
   <div class="fb-actions">${q.play && !ear ? '<button type="button" class="btn ghost" id="hear">▶ 소리</button>' : ''}<button type="button" class="btn" id="next">${last ? '결과 보기' : '다음'}</button></div></div>`;
  onClick($('#hear'), () => play(q.play, q.playMode));
  bindFx();
  const nb = $('#next')!;
  nb.onclick = next;
  nb.focus({ preventScroll: true });
  const fb = $('#fb')!;
  if (fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function next(): void {
  const g = G!;
  if (g.n < g.qs.length - 1) {
    g.n++;
    renderQ();
    scrollTop();
  } else renderEnd();
}

function renderEnd(): void {
  const g = G!;
  const sc = g.score;
  const tot = g.qs.length;
  const stars = sc >= tot ? 3 : sc >= Math.ceil(tot * 0.8) ? 2 : sc >= Math.ceil(tot * 0.6) ? 1 : 0;
  if (!g.review) {
    const k = stageKey(g.st, S.inst);
    S.stars[k] = Math.max(S.stars[k] || 0, stars);
    save();
  }
  const nxt = g.i >= 0 && g.i < STAGES.length - 1 && isUnlocked(g.i + 1) ? g.i + 1 : -1;
  app().innerHTML = `<div class="bar"><button type="button" class="back" id="home">← 홈</button><span class="st"><span>${g.st.id}</span>${T(g.st)}</span></div>
  <div class="card result"><div class="big">${sc}<span class="muted" style="font-size:.45em"> / ${tot}</span></div><div class="stars">${starHTML(stars)}</div>
  <p>${stars === 3 ? '완벽해요. 이 단계는 확실히 익혔어요.' : stars > 0 ? (g.review ? '복습 완료.' : '통과! 다음 단계가 열렸어요.') : '6개 이상 맞히면 통과예요. 규칙을 한 번 더 보고 다시 도전해요.'}</p>
  ${g.wrong.length ? `<ul class="misslist">${g.wrong.map((w) => `<li><span>${w.p}</span><b>${w.a}</b></li>`).join('')}</ul>` : ''}
  <div class="row"><button type="button" class="btn ghost" id="again">다시 하기</button>${nxt >= 0 ? `<button type="button" class="btn" id="nx">다음 단계 ${STAGES[nxt]!.id}</button>` : ''}</div></div>`;
  onClick($('#home'), renderHome);
  onClick($('#again'), () => (g.review ? startReview() : renderLesson(g.i)));
  onClick($('#nx'), () => renderLesson(nxt));
}

export function bindKeyboard(): void {
  document.addEventListener('keydown', (e) => {
    if (!G || e.metaKey || e.ctrlKey || e.altKey) return;
    if (G.answered && (e.key === 'Enter' || e.key === ' ') && $('#next')) {
      e.preventDefault();
      next();
      return;
    }
    if (!G.answered && G.q && G.q.type === 'mc' && /^[1-9]$/.test(e.key)) answerMC(+e.key - 1);
  });
}

/** 저장된 악기로 시작 (원본: 불러온 뒤 setInst(S.inst)) */
export function start(): void {
  setInst(S.inst);
  bindKeyboard();
  renderHome();
}
