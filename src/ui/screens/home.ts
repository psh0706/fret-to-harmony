/**
 * 홈 화면: 악기 선택, 진행 칩, 지판 탐색, 월드·스테이지 타일, 설정.
 * 원본 이름과의 대응: renderHome → renderHome, explorerBoard → explorerBoardHtml,
 * bindExplorer → bindExplorer
 */
import { STAGES, WORLDS, titleOf } from '../../quiz/index.ts';
import { at } from '../../shared/array.ts';
import {
  INSTRUMENTS,
  type InstrumentId,
  SHARP_NAMES,
  isNaturalPc,
  pcPairName,
  stringsOf,
} from '../../theory/index.ts';
import { boardHtml, markHtml } from '../board.ts';
import { appRoot, mustQuery, onClick, query, scrollToTop, starsHtml, toast } from '../dom.ts';
import { navigate } from '../navigation.ts';
import { playNotes } from '../sound.ts';
import {
  isUnlocked,
  progress,
  quizContext,
  saveProgress,
  setGame,
  setInstrument,
  starsOf,
} from '../state.ts';

type ExplorerMode = 'nat' | 'all' | 'hide';
const EXPLORER_MODES: readonly [ExplorerMode, string][] = [
  ['nat', '자연음'],
  ['all', '모든 음'],
  ['hide', '숨기기'],
];
let explorerMode: ExplorerMode = 'nat';

/** 저장 상태 표시. 원본이 Claude 밖에서 보여 주던 문구 그대로 */
const STORAGE_CHIP = { state: 'local', text: '이 브라우저에만 저장' };

const noteLabel = (pc: number) => (isNaturalPc(pc) ? at(SHARP_NAMES, pc) : pcPairName(pc));

function headerHtml(): string {
  const instrument = INSTRUMENTS[progress.inst];
  const tuning = stringsOf(progress.inst)
    .map((info) => info.name)
    .join(' ');
  const buttons = (Object.keys(INSTRUMENTS) as InstrumentId[])
    .map(
      (id) =>
        `<button type="button" data-inst="${id}" aria-pressed="${String(progress.inst === id)}">` +
        `${INSTRUMENTS[id].name}</button>`,
    )
    .join('');
  return (
    `<header class="top"><div><div class="eyebrow">${instrument.name} · ${tuning} 튜닝</div>` +
    '<h1>지판에서 화성까지</h1>' +
    '<p>지판의 모든 음부터 텐션까지, 단계를 깨면서 화성악을 익혀요.</p></div>' +
    `<div class="seg" role="group" aria-label="악기 선택">${buttons}</div></header>`
  );
}

/** 처음으로 별이 없는 열린 단계. 없으면 -1 */
const nextStageIndex = () => STAGES.findIndex((stage, i) => isUnlocked(i) && !starsOf(stage));

function statsHtml(): string {
  const total = STAGES.length * 3;
  const stars = STAGES.reduce((sum, stage) => sum + starsOf(stage), 0);
  const cleared = STAGES.filter((stage) => starsOf(stage) > 0).length;
  const missCount = Object.keys(progress.misses[progress.inst] ?? {}).length;
  const next = nextStageIndex();
  const chip = (html: string) => `<span class="chip">${html}</span>`;
  const button = (id: string, color: string, html: string) =>
    `<button type="button" class="chip" id="${id}" ` +
    `style="cursor:pointer;border-color:var(--${color})">${html}</button>`;
  return (
    '<div class="stats">' +
    chip(`별 <b>${stars}</b>/${total}`) +
    chip(`클리어 <b>${cleared}</b>/${STAGES.length}`) +
    chip(`XP <b>${progress.xp}</b>`) +
    `<span class="chip cloud" id="cloudChip" data-st="${STORAGE_CHIP.state}">` +
    `${STORAGE_CHIP.text}</span>` +
    (missCount ? button('review', 'bad', `오답 복습 <b>${missCount}</b>`) : '') +
    (next >= 0 ? button('cont', 'accent', `이어하기 <b>${at(STAGES, next).id}</b>`) : '') +
    '</div>'
  );
}

function explorerBoardHtml(): string {
  const ctx = quizContext();
  const marks =
    explorerMode === 'hide'
      ? []
      : ctx
          .findCells(() => true)
          .map((cell) => ({ ...cell, pc: ctx.pitchClassAt(cell.string, cell.fret) }))
          .filter((cell) => explorerMode === 'all' || isNaturalPc(cell.pc))
          .map((cell) => ({
            string: cell.string,
            fret: cell.fret,
            label: noteLabel(cell.pc),
            style: 'name' + (isNaturalPc(cell.pc) ? '' : ' sharp'),
          }));
  return boardHtml(ctx, { marks });
}

function explorerHtml(): string {
  const toggles = EXPLORER_MODES.map(
    ([mode, label]) =>
      `<button type="button" class="tg" data-ex="${mode}" ` +
      `aria-pressed="${String(explorerMode === mode)}">${label}</button>`,
  ).join('');
  return (
    '<section class="hero"><div class="hero-head"><h2>지판 탐색</h2>' +
    `<div class="toggles" role="group" aria-label="표시">${toggles}</div></div>` +
    `<div id="explorer">${explorerBoardHtml()}</div>` +
    '<div class="legend"><span>칸을 누르면 소리와 이름이 나와요.</span>' +
    '<span>점: 3 · 5 · 7 · 9 · 12프렛</span></div></section>'
  );
}

function tileHtml(stageIndex: number, next: number): string {
  const stage = at(STAGES, stageIndex);
  const unlocked = isUnlocked(stageIndex);
  const tag = stage.perInstrument
    ? `<span class="tag inst">${INSTRUMENTS[progress.inst].name}</span>`
    : '';
  const classes = `tile${unlocked ? '' : ' locked'}${stageIndex === next ? ' next' : ''}`;
  return (
    `<button type="button" class="${classes}" data-st="${stageIndex}" ` +
    `${unlocked ? '' : 'aria-disabled="true"'}>` +
    `<span class="id"><span>${stage.id}</span>${tag}</span>` +
    `<span class="tt">${titleOf(stage, quizContext())}</span>` +
    `<span class="stars">${unlocked ? starsHtml(starsOf(stage)) : '잠김'}</span></button>`
  );
}

function worldsHtml(): string {
  const next = nextStageIndex();
  return WORLDS.map((world) => {
    const tiles = STAGES.map((stage, i) => (stage.world === world.n ? tileHtml(i, next) : '')).join(
      '',
    );
    return (
      `<section class="world"><div class="world-head"><span class="wnum">WORLD ${world.n}</span>` +
      `<h2>${world.name}</h2></div><p class="wdesc">${world.desc}</p>` +
      `<div class="tiles">${tiles}</div></section>`
    );
  }).join('');
}

function settingsHtml(): string {
  const octaveNote = progress.inst === 'bass' ? ' (노트북 스피커용)' : '';
  const toggle = (id: string, pressed: boolean, label: string) =>
    `<button type="button" class="tg" id="${id}" aria-pressed="${String(pressed)}">` +
    `${label}</button>`;
  return (
    '<div class="settings"><span class="lbl">설정</span>' +
    toggle('sSound', progress.sound, `소리 ${progress.sound ? '켜짐' : '꺼짐'}`) +
    toggle('sOct', progress.octUp, `한 옥타브 올려 듣기${octaveNote}`) +
    toggle('sAll', progress.unlockAll, '모든 단계 열기') +
    '<button type="button" class="tg" id="sReset">기록 초기화</button></div>'
  );
}

function bindExplorer(): void {
  const ctx = quizContext();
  mustQuery('#explorer')
    .querySelectorAll<HTMLElement>('.cell')
    .forEach((cell) => {
      cell.onclick = () => {
        const stringIndex = Number(cell.dataset.string);
        const fret = Number(cell.dataset.fret);
        const pc = ctx.pitchClassAt(stringIndex, fret);
        playNotes([ctx.midiAt(stringIndex, fret)]);
        toast(`${ctx.stringName(stringIndex)} ${fret}프렛 = ${pcPairName(pc)}`);
        const before = cell.innerHTML;
        cell.innerHTML = markHtml(noteLabel(pc), 'flash');
        setTimeout(() => {
          if (cell.isConnected) cell.innerHTML = before;
        }, 900);
      };
    });
}

function bindInstrumentAndExplorer(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('[data-inst]').forEach((button) => {
    button.onclick = () => {
      setInstrument(button.dataset.inst ?? '');
      saveProgress();
      renderHome();
      toast(`${INSTRUMENTS[progress.inst].name} 모드`);
    };
  });
  root.querySelectorAll<HTMLElement>('[data-ex]').forEach((button) => {
    button.onclick = () => {
      explorerMode = button.dataset.ex as ExplorerMode;
      root.querySelectorAll('[data-ex]').forEach((other) => {
        other.setAttribute('aria-pressed', String(other === button));
      });
      mustQuery('#explorer').innerHTML = explorerBoardHtml();
      bindExplorer();
    };
  });
  bindExplorer();
}

function bindTiles(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('.tile').forEach((tile) => {
    tile.onclick = () => {
      const stageIndex = Number(tile.dataset.st);
      if (!isUnlocked(stageIndex)) {
        toast('이전 단계를 먼저 깨주세요 (별 1개 이상)');
        return;
      }
      navigate().lesson(stageIndex);
    };
  });
  onClick(query('#review'), () => {
    navigate().playReview();
  });
  onClick(query('#cont'), () => {
    navigate().lesson(nextStageIndex());
  });
}

/** 설정 하나를 뒤집고 저장한 뒤 다시 그린다 */
function toggleSetting(key: 'sound' | 'octUp' | 'unlockAll'): void {
  progress[key] = !progress[key];
  saveProgress();
  renderHome();
}

/** 기록 초기화는 두 번 눌러야 한다 */
function onResetClick(event: MouseEvent): void {
  const button = event.currentTarget as HTMLElement;
  if (button.dataset.arm) {
    progress.stars = {};
    progress.xp = 0;
    progress.misses = {};
    saveProgress();
    renderHome();
    toast('기록을 지웠어요');
    return;
  }
  button.dataset.arm = '1';
  button.textContent = '한 번 더 누르면 모두 지워져요';
  button.style.borderColor = 'var(--bad)';
}

function bindSettings(): void {
  onClick(query('#sSound'), () => {
    toggleSetting('sound');
  });
  onClick(query('#sOct'), () => {
    toggleSetting('octUp');
    if (progress.octUp) playNotes([quizContext().midiAt(0, 0)]);
  });
  onClick(query('#sAll'), () => {
    toggleSetting('unlockAll');
  });
  onClick(query('#sReset'), onResetClick);
}

export function renderHome(): void {
  setGame(null);
  const root = appRoot();
  root.innerHTML = headerHtml() + statsHtml() + explorerHtml() + worldsHtml() + settingsHtml();
  scrollToTop();
  bindInstrumentAndExplorer(root);
  bindTiles(root);
  bindSettings();
}
