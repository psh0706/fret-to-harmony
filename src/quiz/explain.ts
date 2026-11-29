/**
 * 여러 문제가 같이 쓰는 풀이 조각.
 *
 * 원본 이름과의 대응: why5/why7 → fret5Note/fret7Note, nameNote → accidentalNameNote,
 * explainPos → explainPosition, crossB → crossesGToB, rel → relativePosition,
 * SHAPE → INTERVAL_SHAPES, shapeTip → intervalShapeTip, posList → positionList,
 * scLine → scaleLine, scMidis → scaleMidis, chordMidis → chordMidis,
 * chordExplain → explainChord, diaTable → diatonicTable, funcTable → functionTable,
 * sigOfLabel → keySignatureLabelOf, keyOfSigLabel → keyWithSignatureLabel,
 * sigCheck → keySignatureFormula, EARI → INTERVAL_FEELINGS
 */
import { at, lookup } from '../shared/array.ts';
import * as theory from '../theory/index.ts';
import { type QuizContext, signed } from './context.ts';
import { bold, bulletList, numbered, para, pathPara, small, table } from './html.ts';

const sharpName = (pc: number) => at(theory.SHARP_NAMES, pc);
const flatName = (pc: number) => at(theory.FLAT_NAMES, pc);

/** 5프렛 기준점 설명: 보통 얇은 쪽 옆 줄 개방현과 같은 음 */
export function fret5Note(ctx: QuizContext, stringIndex: number): string {
  const name = ctx.stringName(stringIndex);
  const fret5 = sharpName(ctx.pitchClassAt(stringIndex, 5));
  if (stringIndex === ctx.stringCount - 1) {
    return `${name} 5프렛은 ${fret5}. 얇은 쪽 옆 줄이 없어서 따로 기억해요.`;
  }
  const gap = ctx.stringGap(stringIndex, stringIndex + 1);
  if (gap === 5) {
    const next = ctx.stringName(stringIndex + 1);
    return `5프렛 = 얇은 쪽 옆 ${next} 개방현과 같은 음 (튜닝할 때 짚는 프렛)`;
  }
  return (
    `G→B 줄 간격은 반음 ${gap}개라서 ${name} 5프렛은 ${fret5}. ` +
    'B줄 개방현과 같은 음은 4프렛이에요.'
  );
}

/** 7프렛 기준점 설명: 보통 굵은 쪽 옆 줄 개방현과 같은 음 */
export function fret7Note(ctx: QuizContext, stringIndex: number): string {
  const fret7 = sharpName(ctx.pitchClassAt(stringIndex, 7));
  if (stringIndex === 0) {
    const name = ctx.stringName(stringIndex);
    return `${name} 7프렛은 ${fret7}. 굵은 쪽 옆 줄이 없어서 따로 기억해요 (6프렛 아님!).`;
  }
  if (ctx.stringGap(stringIndex - 1, stringIndex) === 5) {
    const prev = ctx.stringName(stringIndex - 1);
    return `7프렛 = 굵은 쪽 옆 ${prev} 개방현과 같은 음 (옥타브 위)`;
  }
  return `B줄은 G줄과 간격이 달라서 7프렛 = ${fret7} (G는 8프렛).`;
}

/** 검은건반 이름 붙이는 법, B-C·E-F 사이 설명 */
export function accidentalNameNote(pc: number): string {
  const sharp = sharpName(pc);
  if (!theory.isNaturalPc(pc)) {
    const flat = flatName(pc);
    return para(
      `#은 아래 글자 ${bold(sharp.charAt(0))}에 붙여 ${bold(sharp)}, ` +
        `♭은 위 글자 ${bold(flat.charAt(0))}에 붙여 ${bold(flat)}. ` +
        '두 이름의 글자는 항상 알파벳 바로 옆이에요.',
    );
  }
  const noSemitone = (lower: string, upper: string) =>
    para(`${lower}와 ${upper} 사이에는 반음이 없어요. 이 음은 그냥 ${bold(sharp)}로 불러요.`);
  if (pc === 11 || pc === 4) return noSemitone(sharp, sharpName((pc + 1) % 12));
  if (pc === 0 || pc === 5) return noSemitone(sharpName((pc + 11) % 12), sharp);
  return '';
}

const REFERENCE_FRETS = [0, 5, 7, 10, 12];

function nearestReferenceFret(fret: number): number {
  let nearest = 0;
  for (const ref of REFERENCE_FRETS)
    if (Math.abs(ref - fret) < Math.abs(nearest - fret)) nearest = ref;
  return nearest;
}

function referenceNote(ctx: QuizContext, stringIndex: number, ref: number): string {
  if (ref === 5) return fret5Note(ctx, stringIndex);
  if (ref === 7) return fret7Note(ctx, stringIndex);
  return lookup(
    {
      0: '개방현',
      10: '10프렛 = 개방현에서 온음(2프렛) 아래',
      12: '12프렛 = 개방현과 같은 음 (한 옥타브 위)',
    },
    ref,
  );
}

/** 기준 프렛에서 목표 프렛까지 한 칸씩 짚은 경로. 올라가면 # 이름, 내려가면 ♭ 이름 */
function stepPath(ctx: QuizContext, stringIndex: number, from: number, to: number): string[] {
  const step = to > from ? 1 : -1;
  const steps: string[] = [];
  for (let fret = from; fret !== to + step; fret += step) {
    const pc = ctx.pitchClassAt(stringIndex, fret);
    const name = theory.isNaturalPc(pc) || step > 0 ? sharpName(pc) : flatName(pc);
    steps.push(numbered(name, fret));
  }
  return steps;
}

/** 이 자리 음을 가장 가까운 기준 프렛에서 찾아가는 풀이 */
export function explainPosition(ctx: QuizContext, stringIndex: number, fret: number): string {
  const ref = nearestReferenceFret(fret);
  const refName = sharpName(ctx.pitchClassAt(stringIndex, ref));
  let html = para(
    `${bold(`기준점: ${ctx.stringName(stringIndex)} ${ref}프렛 = ${refName}`)}<br>` +
      referenceNote(ctx, stringIndex, ref),
  );
  if (ref !== fret) html += pathPara(stepPath(ctx, stringIndex, ref, fret));
  return html + accidentalNameNote(ctx.pitchClassAt(stringIndex, fret));
}

/** 두 줄 사이에 G→B(반음 4개) 간격이 끼어 있는지 */
export function crossesGToB(ctx: QuizContext, from: number, to: number): boolean {
  for (let i = Math.min(from, to); i < Math.max(from, to); i++) {
    if (ctx.stringGap(i, i + 1) === 4) return true;
  }
  return false;
}

/** 기준 자리에서 본 상대 위치: '얇은 쪽 1줄, +2프렛' */
export function relativePosition(ctx: QuizContext, origin: theory.Cell, cell: theory.Cell): string {
  const stringDiff = cell.string - origin.string;
  let side = '같은 줄';
  if (stringDiff > 0) side = `얇은 쪽 ${stringDiff}줄`;
  if (stringDiff < 0) side = `굵은 쪽 ${-stringDiff}줄`;
  const crossNote = crossesGToB(ctx, origin.string, cell.string)
    ? ` ${small('(B줄을 넘어서 1칸 차이)')}`
    : '';
  return `${side}, ${signed(cell.fret - origin.fret)}프렛${crossNote}`;
}

/** 반음 수 → 지판 모양 */
export const INTERVAL_SHAPES: Readonly<Record<number, string>> = {
  1: '단2도: 같은 줄 +1',
  2: '장2도: 같은 줄 +2',
  3: '단3도: 같은 줄 +3, 또는 얇은 쪽 한 줄 −2',
  4: '장3도: 얇은 쪽 한 줄 −1',
  5: '완전4도: 얇은 쪽 한 줄, 같은 프렛',
  6: '트라이톤: 얇은 쪽 한 줄 +1',
  7: '완전5도: 얇은 쪽 한 줄 +2',
  8: '단6도: 얇은 쪽 한 줄 +3',
  9: '장6도: 얇은 쪽 두 줄 −1',
  10: '단7도: 얇은 쪽 두 줄, 같은 프렛',
  11: '장7도: 얇은 쪽 두 줄 +1',
  12: '옥타브: 얇은 쪽 두 줄 +2 ("두 줄, 두 칸")',
};

export function intervalShapeTip(ctx: QuizContext, semitones: number): string {
  const guitarNote = ctx.isGuitar ? ` ${small('(기타는 G→B줄을 넘으면 1프렛 더)')}` : '';
  return para(`모양: ${bold(lookup(INTERVAL_SHAPES, semitones))}${guitarNote}`);
}

export function positionList(
  ctx: QuizContext,
  origin: theory.Cell,
  cells: readonly theory.Cell[],
): string {
  return bulletList(
    cells.map(
      (cell) =>
        `${ctx.stringName(cell.string)} ${cell.fret}프렛 · ${relativePosition(ctx, origin, cell)}`,
    ),
  );
}

/** 스케일 음을 번호와 함께 화살표로: 'C<small>1</small> → D<small>2</small> …' */
export function scaleLine(notes: readonly theory.Note[], extra = ''): string {
  return pathPara(notes.map((note, i) => numbered(theory.noteName(note), i + 1))) + extra;
}

/** 스케일 재생: 근음부터 7음 + 옥타브 위 근음 */
export function scaleMidis(
  ctx: QuizContext,
  root: theory.Note,
  semitones: readonly number[],
): number[] {
  const base = ctx.baseMidi + theory.pitchClass(root);
  return [...semitones.map((semis) => base + semis), base + 12];
}

export function chordMidis(ctx: QuizContext, root: theory.Note, quality: theory.Quality): number[] {
  const base = ctx.baseMidi + theory.pitchClass(root);
  return [base, ...theory.QUALITIES[quality].intervals.map(([, semis]) => base + semis)];
}

/** 'C (D) E (F) G': 코드음 글자는 굵게, 건너뛴 글자는 괄호 */
function letterSkipping(root: theory.Note, toneCount: number): string {
  return Array.from({ length: toneCount * 2 - 1 }, (_, i) => {
    const letter = at(theory.LETTERS, (root.letter + i) % 7);
    return i % 2 ? `<span class="muted">(${letter})</span>` : bold(letter);
  }).join(' ');
}

export function explainChord(root: theory.Note, quality: theory.Quality): string {
  const tones = theory.chordTones(root, quality);
  const intervals = theory.QUALITIES[quality].intervals;
  const toneLines = intervals.map(([degree, semis], i) => {
    const name = lookup(theory.CHORD_INTERVAL_NAMES, `${degree}-${semis}`);
    return `${degree}음 ${theory.noteName(at(tones, i + 1))} — 근음에서 ${name} (반음 ${semis})`;
  });
  return (
    para(bold(`${theory.chordSymbol(root, quality)} = ${theory.chordTonesString(tones)}`)) +
    bulletList(toneLines) +
    para(
      `글자 건너뛰기: ${letterSkipping(root, tones.length)} → ` +
        '글자는 고정, #/♭은 반음 수에 맞춰요.',
    )
  );
}

export function diatonicTable(key: string): string {
  const chords = theory.diatonicChords(key);
  return table(
    chords.map((chord) => chord.roman),
    chords.map((chord) => chord.symbol),
  );
}

export function functionTable(key: string): string {
  const chords = theory.diatonicChords(key);
  const symbols = (indexes: number[]) => indexes.map((i) => at(chords, i).symbol).join(', ');
  return table(
    ['토닉 (T)', '서브도미넌트 (SD)', '도미넌트 (D)'],
    [symbols([0, 2, 5]), symbols([1, 3]), symbols([4, 6])],
  );
}

export function keySignatureLabelOf(key: string): string {
  const signature = theory.keySignature(key);
  return theory.keySignatureLabel(signature.type, signature.count);
}

export function keyWithSignatureLabel(label: string): string | undefined {
  return theory.MAJOR_KEYS.find((key) => keySignatureLabelOf(key) === label);
}

/** 조표에서 키 이름을 찾는 공식 */
export function keySignatureFormula(key: string): string {
  const { type, count } = theory.keySignature(key);
  if (!count) return para('C 메이저는 자연음만 써서 조표가 없어요.');
  if (type === '#') {
    const last = `${at(theory.SHARP_ORDER, count - 1)}#`;
    const keyName = theory.noteName(theory.noteAbove(theory.parseNote(last), 2, 1));
    return para(`공식: 마지막 # ${bold(last)}의 반음 위 = ${bold(keyName)} → ${keyName} 메이저`);
  }
  if (count === 1) return para(`공식: ♭ 1개(B♭)는 예외로 ${bold('F 메이저')}. 이것만 따로 외워요.`);
  const secondLast = `${at(theory.FLAT_ORDER, count - 2)}♭`;
  return para(
    `공식: ♭ ${count}개 중 끝에서 두 번째 ♭ = ${bold(secondLast)} → ${secondLast} 메이저`,
  );
}

/** 귀로 듣는 음정의 느낌 */
export const INTERVAL_FEELINGS: Readonly<Record<number, string>> = {
  3: '단3도: 어둡고 쓸쓸한 느낌',
  4: '장3도: 밝고 따뜻한 느낌',
  5: '완전4도: 위로 떠오르는, 아직 덜 끝난 느낌',
  7: '완전5도: 비어 있고 단단한 느낌 (파워코드)',
  12: '옥타브: 같은 음이 높아진 느낌',
};
