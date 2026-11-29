/**
 * 월드 1: 지판.
 *
 * 원본 이름과의 대응: qName → nameThePosition, g11 → openStringNaturals,
 * g12 → referenceFrets, g13 → accidentalNames, g14 → findNoteOnString,
 * g15 → octaveShape, g16 → noteOnEveryString, g17 → fretboardMix
 */
import { at, range } from '../../shared/array.ts';
import * as theory from '../../theory/index.ts';
import { boardQuestion, choiceQuestion } from '../builders.ts';
import { type QuizContext, signed } from '../context.ts';
import { explainPosition } from '../explain.ts';
import { bold, para, small } from '../html.ts';
import type { BoardQuestion, ChoiceQuestion, Mark, Question, Target } from '../types.ts';

const letter = (i: number) => at(theory.LETTERS, ((i % 7) + 7) % 7);
const sharpName = (pc: number) => at(theory.SHARP_NAMES, pc);
const pairName = theory.pcPairName;
const naturalIndex = (pc: number) => (theory.NATURAL_PC as readonly number[]).indexOf(pc);

/** 흰건반 자리를 이론상 다른 이름으로 부른 것 (지판에서는 쓰지 않는 이름) */
const ODD_NATURAL_NAMES: Readonly<Record<number, string>> = { 11: 'C♭', 0: 'B#', 4: 'F♭', 5: 'E#' };

export type NameMode = 'letters' | 'std' | 'trap';

/** 'letters': 자연음 글자만 보기로 / 'trap': 틀리기 쉬운 이름을 보기에 넣는다 */
function wrongNames(ctx: QuizContext, pc: number, mode: NameMode): string[] {
  if (mode === 'letters') {
    const i = naturalIndex(pc);
    return ctx.shuffle([letter(i + 1), letter(i + 6), letter(i + 2), letter(i + 5)]);
  }
  if (!theory.isNaturalPc(pc)) {
    const below = naturalIndex((pc + 11) % 12);
    const above = naturalIndex((pc + 1) % 12);
    // 글자가 두 칸 떨어진 잘못된 이름 쌍
    const wrongSharp = `${letter(below + 6)}#/${at(theory.FLAT_NAMES, pc)}`;
    const wrongFlat = `${sharpName(pc)}/${letter(above + 1)}♭`;
    const neighbors = ctx.shuffle([pairName((pc + 2) % 12), pairName((pc + 10) % 12)]);
    return mode === 'trap'
      ? [wrongSharp, wrongFlat, at(neighbors, 0)]
      : ctx.shuffle([wrongSharp, at(neighbors, 0), at(neighbors, 1)]);
  }
  const oddName = ODD_NATURAL_NAMES[pc];
  const neighbors = ctx.shuffle([1, 11, 2, 10].map((offset) => pairName((pc + offset) % 12)));
  return mode === 'trap' && oddName ? [oddName, at(neighbors, 0), at(neighbors, 1)] : neighbors;
}

function explainWrongName(ctx: QuizContext, cell: theory.Cell, label: string): string {
  const correct = pairName(ctx.pitchClassAt(cell.string, cell.fret));
  const pc = range(12).find(
    (candidate) => pairName(candidate) === label || sharpName(candidate) === label,
  );
  if (pc !== undefined) {
    const frets = ctx
      .findCells(
        (onString, atFret) => onString === cell.string && ctx.pitchClassAt(onString, atFret) === pc,
      )
      .map((found) => found.fret);
    const nearest = frets.reduce(
      (best, fret) => (Math.abs(fret - cell.fret) < Math.abs(best - cell.fret) ? fret : best),
      at(frets, 0),
    );
    const diff = cell.fret - nearest;
    return (
      `${label}는 ${ctx.stringName(cell.string)} ${bold(`${nearest}프렛`)}에 있어요. ` +
      `문제의 ${cell.fret}프렛보다 ${Math.abs(diff)}프렛 ${diff > 0 ? '아래' : '위'}예요.`
    );
  }
  if (Object.values(ODD_NATURAL_NAMES).includes(label)) {
    return (
      `${label}는 이론상 같은 높이지만, B-C·E-F 사이에는 반음이 없어서 ` +
      `지판에서는 자연음 이름 ${bold(correct)}로 불러요.`
    );
  }
  const [first = '', second = ''] = label.split('/');
  return (
    `${first}와 ${second}는 같은 음이 아니에요. ` +
    `#과 ♭ 이름의 글자는 알파벳 바로 옆이어야 해요. 이 자리는 ${bold(correct)}.`
  );
}

/** "이 자리의 음 이름은?" */
export function nameThePosition(
  ctx: QuizContext,
  stringIndex: number,
  fret: number,
  mode: NameMode,
): ChoiceQuestion {
  const cell = { string: stringIndex, fret: fret };
  const place = `${ctx.stringName(stringIndex)} ${fret}프렛`;
  const pc = ctx.pitchClassAt(stringIndex, fret);
  return choiceQuestion(ctx, {
    key: `n${stringIndex}-${fret}`,
    kind: '위치 → 음 이름',
    prompt: `${bold(place)}은 무슨 음일까요?`,
    marks: [{ ...cell, label: '?', style: 'q' }],
    correct: pairName(pc),
    wrong: wrongNames(ctx, pc, mode),
    explainWrong: (label) => explainWrongName(ctx, cell, label),
    explain: explainPosition(ctx, stringIndex, fret),
    play: [ctx.midiAt(stringIndex, fret)],
    missCell: cell,
    recap: place,
  });
}

/** 줄 하나에서 음높이 조건에 맞는 프렛들 */
function fretsWhere(
  ctx: QuizContext,
  stringIndex: number,
  frets: number[],
  match: (pc: number) => boolean,
): number[] {
  return frets.filter((fret) => match(ctx.pitchClassAt(stringIndex, fret)));
}

/** 1-1 개방현과 자연음: 0~7프렛의 자연음 */
export function openStringNaturals(ctx: QuizContext): Question {
  const stringIndex = ctx.randomInt(ctx.stringCount);
  const frets = fretsWhere(ctx, stringIndex, range(8), theory.isNaturalPc);
  return nameThePosition(ctx, stringIndex, ctx.pick(frets), 'letters');
}

/** 1-2 기준 프렛 0·5·7·10·12 */
export function referenceFrets(ctx: QuizContext): Question {
  const stringIndex = ctx.randomInt(ctx.stringCount);
  return nameThePosition(ctx, stringIndex, ctx.pick([0, 5, 7, 10, 12, 5, 7, 10]), 'std');
}

/** 1-3 #/♭ 이름: 1~11프렛의 검은건반 자리와 B·C·E·F */
export function accidentalNames(ctx: QuizContext): Question {
  const stringIndex = ctx.randomInt(ctx.stringCount);
  const frets = fretsWhere(
    ctx,
    stringIndex,
    range(11).map((i) => i + 1),
    (pc) => !theory.isNaturalPc(pc) || [0, 4, 5, 11].includes(pc),
  );
  return nameThePosition(ctx, stringIndex, ctx.pick(frets), 'trap');
}

/** 1-4 음 이름 → 위치 */
export function findNoteOnString(ctx: QuizContext): BoardQuestion {
  const stringIndex = ctx.randomInt(ctx.stringCount);
  const pc = ctx.randomInt(12);
  const cells = ctx.findCells(
    (onString, atFret) => onString === stringIndex && ctx.pitchClassAt(onString, atFret) === pc,
  );
  const first = at(cells, 0);
  const name = ctx.stringName(stringIndex);
  return boardQuestion({
    key: `p${stringIndex}-${pc}`,
    kind: '음 이름 → 위치',
    prompt: `${bold(name)}에서 ${bold(pairName(pc))} 위치를 누르세요`,
    highlightString: stringIndex,
    targets: [{ cells, label: sharpName(pc) }],
    explain: explainPosition(ctx, stringIndex, first.fret),
    missCell: { string: stringIndex, fret: first.fret },
    answer: `${name} ${cells.map((cell) => cell.fret).join(' 또는 ')}프렛`,
  });
}

function octaveExplain(
  ctx: QuizContext,
  from: theory.Cell,
  fretShift: number,
  cells: theory.Cell[],
): string {
  const to = { string: from.string + 2, fret: from.fret + fretShift };
  const shape = bold(`얇은 쪽 두 줄, ${signed(fretShift)}프렛`);
  let html = para(`${shape} → ${ctx.stringName(to.string)} ${to.fret}프렛`);
  html +=
    fretShift === 3
      ? para(
          '기타는 B줄을 넘어가면 1프렛 더 가요 (G→B 줄 간격이 반음 4개라서). ' +
            '그래서 "두 줄, 세 칸".',
        )
      : para('"두 줄, 두 칸". +5는 같은 높이 음이지 옥타브가 아니에요.');
  const others = cells.filter((cell) => !(cell.string === to.string && cell.fret === to.fret));
  if (others.length) {
    const list = others.map((cell) => `${ctx.stringName(cell.string)} ${cell.fret}프렛`).join(', ');
    html += para(`같은 높이의 다른 자리: ${list}`);
  }
  return html;
}

/** 1-5 옥타브: 얇은 쪽 두 줄, +2프렛 (기타는 B줄을 넘으면 +3) */
export function octaveShape(ctx: QuizContext): BoardQuestion | undefined {
  for (let attempt = 0; attempt < 80; attempt++) {
    const stringIndex = ctx.randomInt(ctx.stringCount - 2);
    const fret = ctx.randomInt(11);
    const midi = ctx.midiAt(stringIndex, fret);
    const fretShift = 12 - ctx.stringGap(stringIndex, stringIndex + 2);
    if (fret + fretShift > 12) continue;
    const cells = ctx.findCells((onString, atFret) => ctx.midiAt(onString, atFret) === midi + 12);
    if (!cells.length) continue;
    const pc = ctx.pitchClassAt(stringIndex, fret);
    const from = { string: stringIndex, fret: fret };
    const place = `${ctx.stringName(stringIndex)} ${fret}프렛 (${pairName(pc)})`;
    return boardQuestion({
      key: `o${stringIndex}-${fret}`,
      kind: '옥타브',
      prompt: `${bold(place)}의 한 옥타브 위를 누르세요`,
      marks: [{ ...from, label: sharpName(pc), style: 'root' }],
      targets: [{ cells, label: sharpName(pc) }],
      explain: octaveExplain(ctx, from, fretShift, cells),
      play: [midi, midi + 12],
      answer: `${ctx.stringName(stringIndex + 2)} ${fret + fretShift}프렛`,
    });
  }
  return undefined;
}

function everyStringExplain(ctx: QuizContext, frets: number[]): string {
  const lines = [`${ctx.stringName(0)} ${at(frets, 0)}프렛`];
  for (let stringIndex = 1; stringIndex < ctx.stringCount; stringIndex++) {
    const gap = ctx.stringGap(stringIndex - 1, stringIndex);
    const prev = at(frets, stringIndex - 1);
    const wrap = prev - gap < 0 ? ' + 12' : '';
    lines.push(
      `${ctx.stringName(stringIndex)} ${at(frets, stringIndex)}프렛 ` +
        small(`(${prev} − ${gap}${wrap})`),
    );
  }
  const guitarNote = ctx.isGuitar ? ' (G→B줄은 −4)' : '';
  let html =
    para(`얇은 쪽으로 한 줄 갈 때마다 ${bold('−5프렛')}${guitarNote}, 0보다 작아지면 +12.`) +
    `<p class="path">${lines.join('<br>')}</p>`;
  if (!ctx.isGuitar) html += para('네 점 묶음: E줄 X → A줄 X−5 / D줄 X+2 / G줄 X−3');
  return html;
}

/** 1-6 모든 줄에서 같은 음 찾기. 반쯤은 굵은 줄 자리를 미리 찍어 준다 */
export function noteOnEveryString(ctx: QuizContext): BoardQuestion {
  const pc = ctx.randomInt(12);
  const perString: Target[] = range(ctx.stringCount).map((stringIndex) => ({
    cells: ctx.findCells(
      (onString, atFret) => onString === stringIndex && ctx.pitchClassAt(onString, atFret) === pc,
    ),
    label: sharpName(pc),
  }));
  const anchored = ctx.random() < 0.5;
  const marks: Mark[] = [];
  let targets = perString;
  if (anchored) {
    marks.push({ ...at(at(perString, 0).cells, 0), label: sharpName(pc), style: 'root' });
    targets = perString.slice(1);
  }
  const lowestFrets = perString.map((target) => at(target.cells, 0).fret);
  return boardQuestion({
    key: `a${pc}-${String(anchored)}`,
    kind: '모든 줄에서 찾기',
    prompt: `${bold(pairName(pc))} — 모든 줄에서 하나씩 누르세요 (0~12프렛)`,
    marks,
    targets,
    explain: everyStringExplain(ctx, lowestFrets),
    answer: lowestFrets
      .map((fret, stringIndex) => `${ctx.stringName(stringIndex)} ${fret}`)
      .join(' / '),
  });
}

/** 1-7 지판 마스터: 앞 단계 문제를 섞어서 */
export function fretboardMix(ctx: QuizContext): Question | undefined {
  const anyPosition = () => {
    const stringIndex = ctx.randomInt(ctx.stringCount);
    return nameThePosition(ctx, stringIndex, ctx.randomInt(13), 'std');
  };
  const kinds: (() => Question | undefined)[] = [
    anyPosition,
    () => accidentalNames(ctx),
    () => findNoteOnString(ctx),
    () => octaveShape(ctx),
    () => noteOnEveryString(ctx),
    anyPosition,
  ];
  return ctx.pick(kinds)();
}
