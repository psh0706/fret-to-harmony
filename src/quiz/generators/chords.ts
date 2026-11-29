/**
 * 월드 4·5: 3화음, 4화음.
 *
 * 원본 이름과의 대응: spellQ → chordSpelling, idQ → chordQualityFromNotes,
 * boardChordQ → chordTonesOnFretboard, earChordQ → hearChordQuality
 */
import { at, lookup } from '../../shared/array.ts';
import * as theory from '../../theory/index.ts';
import { boardQuestion, choiceQuestion } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { chordMidis, explainChord, positionList } from '../explain.ts';
import { bold, para, small } from '../html.ts';
import type { BoardQuestion, ChoiceQuestion } from '../types.ts';

const name = theory.noteName;
const qualityOf = (quality: theory.Quality) => theory.QUALITIES[quality];
const symbol = theory.chordSymbol;
const tonesString = theory.chordTonesString;
const COMMON_ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'B♭', 'E♭', 'F#'];

/** 두 코드 품질에서 반음 수가 다른 음 이름들: ['3음', '5음'] */
function differingTones(quality: theory.Quality, other: theory.Quality): string[] {
  const mine = qualityOf(quality).intervals;
  return qualityOf(other)
    .intervals.filter(([, semis], i) => semis !== mine[i]?.[1])
    .map(([degree]) => `${degree}음`);
}

/** 3화음 문제는 보기가 하나뿐이라 오그먼트/디미니시를 더 넣는다 */
function otherQualities(
  quality: theory.Quality,
  types: readonly theory.Quality[],
): theory.Quality[] {
  const others = types.filter((other) => other !== quality);
  if (types.length <= 2) others.push(quality === 'maj' ? 'aug' : 'dim');
  return others;
}

/** 4-2, 5-2 구성음 고르기. 오답: 다른 품질의 구성음, 3음 이름을 이웃 글자로 쓴 것 */
export function chordSpelling(
  ctx: QuizContext,
  types: readonly theory.Quality[],
  kind: string,
): ChoiceQuestion | undefined {
  for (let attempt = 0; attempt < 80; attempt++) {
    const quality = ctx.pick(types);
    const keys: readonly string[] = theory.isMinorish(quality)
      ? theory.MINOR_KEYS
      : theory.MAJOR_KEYS;
    const root = theory.parseNote(ctx.pick(keys));
    const tones = theory.chordTones(root, quality);
    if (theory.hasDoubleAccidental(tones)) continue;

    const notes: Record<string, string> = {};
    const wrong: string[] = [];
    for (const other of otherQualities(quality, types)) {
      const otherTones = theory.chordTones(root, other);
      if (theory.hasDoubleAccidental(otherTones)) continue;
      const label = tonesString(otherTones);
      wrong.push(label);
      const diff = differingTones(quality, other);
      notes[label] =
        `그건 ${bold(`${symbol(root, other)} (${qualityOf(other).ko})`)}의 구성음이에요. ` +
        (diff.length ? `${diff.join('·')}이 달라요.` : '');
    }
    const third = at(tones, 1);
    const misspelledThird = theory.enharmonic(third);
    if (misspelledThird) {
      const label = tonesString([root, misspelledThird, ...tones.slice(2)]);
      wrong.unshift(label);
      notes[label] =
        `소리는 같지만 3음 이름이 틀렸어요. ${name(root)}에서 3도 위 글자는 ` +
        `${bold(at(theory.LETTERS, (root.letter + 2) % 7))}라서 ` +
        `${name(misspelledThird)}가 아니라 ${bold(name(third))}로 써요.`;
    }
    return choiceQuestion(ctx, {
      key: `cs${name(root)}${quality}`,
      kind,
      prompt: `${bold(symbol(root, quality))} (${name(root)} ${qualityOf(quality).ko}) 코드의 구성음은?`,
      correct: tonesString(tones),
      wrong: ctx.shuffle(wrong.slice(1)).concat(wrong.slice(0, 1)),
      explainWrong: notes,
      explain: explainChord(root, quality),
      play: chordMidis(ctx, root, quality),
      playMode: 'chord',
    });
  }
  return undefined;
}

/** 근음부터 이웃한 음 사이 반음 수: '4+3' */
function stepPattern(quality: theory.Quality): string {
  const intervals = qualityOf(quality).intervals;
  return intervals.map(([, semis], i) => semis - (i ? at(intervals, i - 1)[1] : 0)).join('+');
}

function qualityStepsExplain(
  tones: theory.Note[],
  quality: theory.Quality,
  types: readonly theory.Quality[],
) {
  const steps = stepPattern(quality).split('+');
  const walk = tones
    .map(name)
    .map((note, i) => (i ? `→ ${small(`반음 ${at(steps, i - 1)}`)} → ${note}` : note))
    .join(' ');
  const hint =
    qualityOf(at(types, 0)).intervals.length > 2
      ? '3화음 부분 + 7음 (근음에서 단7=10, 장7=11, 감7=9)'
      : '4+3 메이저 · 3+4 마이너 · 3+3 디미니시 · 4+4 오그먼트';
  return para(walk) + para(hint);
}

/** 4-3, 5-3 구성음 → 코드 종류 */
export function chordQualityFromNotes(
  ctx: QuizContext,
  types: readonly theory.Quality[],
  kind: string,
): ChoiceQuestion | undefined {
  for (let attempt = 0; attempt < 80; attempt++) {
    const quality = ctx.pick(types);
    const root = theory.parseNote(ctx.pick(COMMON_ROOTS));
    const tones = theory.chordTones(root, quality);
    if (theory.hasDoubleAccidental(tones)) continue;
    const label = (other: theory.Quality) => `${symbol(root, other)} (${qualityOf(other).ko})`;
    const others = types.filter((other) => other !== quality);
    const notes = Object.fromEntries(
      others.map((other) => [
        label(other),
        `${qualityOf(other).ko}라면 반음 간격이 ${bold(stepPattern(other))} ` +
          `(${tonesString(theory.chordTones(root, other))}). ` +
          `문제의 코드는 ${bold(stepPattern(quality))}예요.`,
      ]),
    );
    return choiceQuestion(ctx, {
      key: `ci${name(root)}${quality}`,
      kind,
      prompt: `${bold(tonesString(tones))} 는 어떤 코드일까요?`,
      correct: label(quality),
      wrong: others.map(label),
      wrongCount: types.length - 1,
      explainWrong: notes,
      explain: qualityStepsExplain(tones, quality, types) + explainChord(root, quality),
      play: chordMidis(ctx, root, quality),
      playMode: 'chord',
    });
  }
  return undefined;
}

/** 4-4, 5-4 지판에서 근음 위 코드톤 누르기 (한 옥타브 안) */
export function chordTonesOnFretboard(
  ctx: QuizContext,
  types: readonly theory.Quality[],
  kind: string,
): BoardQuestion | undefined {
  for (let attempt = 0; attempt < 80; attempt++) {
    const quality = ctx.pick(types);
    const stringIndex = ctx.randomInt(Math.min(ctx.isGuitar ? 3 : 2, ctx.stringCount - 2));
    const fret = 1 + ctx.randomInt(9);
    const midi = ctx.midiAt(stringIndex, fret);
    const root = theory.spellRoot(ctx.pitchClassAt(stringIndex, fret), theory.isMinorish(quality));
    const tones = theory.chordTones(root, quality);
    if (theory.hasDoubleAccidental(tones)) continue;
    const intervals = qualityOf(quality).intervals;
    const targets = intervals.map(([degree, semis], i) => ({
      cells: ctx.findCells((onString, atFret) => ctx.midiAt(onString, atFret) === midi + semis),
      label: name(at(tones, i + 1)),
      degree,
    }));
    if (targets.some((target) => !target.cells.length)) continue;
    const origin = { string: stringIndex, fret: fret };
    const toneNames = intervals.map(([degree]) => `${degree}음`).join('·');
    const perTone = targets
      .map(
        (target) =>
          para(bold(`${target.degree}음 ${target.label}`)) +
          positionList(ctx, origin, target.cells),
      )
      .join('');
    // 재생은 문제의 근음 자리 음높이에 맞춘다
    const play = chordMidis(ctx, root, quality).map(
      (chordMidi) => chordMidi - ctx.baseMidi - theory.pitchClass(root) + midi,
    );
    return boardQuestion({
      key: `bc${stringIndex}-${fret}-${quality}`,
      kind,
      prompt: `${bold(symbol(root, quality))}: 근음 위의 ${bold(toneNames)}을 누르세요 (근음보다 높게, 한 옥타브 안)`,
      marks: [{ ...origin, label: name(root), style: 'root' }],
      targets,
      explain: explainChord(root, quality) + perTone,
      play,
      playMode: 'chord',
      answer: targets.map((target) => target.label).join(', '),
    });
  }
  return undefined;
}

const CHORD_FEELINGS: Partial<Record<theory.Quality, string>> = {
  maj: '밝고 안정된 소리',
  min: '어둡고 차분한 소리',
  maj7: '부드럽고 몽환적인 소리 (7음이 근음 반음 아래)',
  dom7: '끝나지 않은 듯 긴장된 소리 (트라이톤)',
  m7: '마이너의 어두움 + 부드러운 소리',
};

/** 4-5, 5-5 귀로 코드 종류 듣기 */
export function hearChordQuality(
  ctx: QuizContext,
  types: readonly theory.Quality[],
  kind: string,
): ChoiceQuestion {
  const quality = ctx.pick(types);
  const root = theory.parseNote(ctx.pick(['C', 'D', 'E', 'F', 'G', 'A', 'B♭']));
  const names = types.map((type) => qualityOf(type).ko);
  const feeling = lookup(CHORD_FEELINGS, quality);
  return choiceQuestion(ctx, {
    key: `ec${String(ctx.random())}`,
    kind,
    prompt: '이 코드의 종류는?',
    correct: qualityOf(quality).ko,
    wrong: names.filter((label) => label !== qualityOf(quality).ko),
    wrongCount: types.length - 1,
    fixedOrder: names,
    explain:
      para(`정답: ${bold(`${symbol(root, quality)} (${qualityOf(quality).ko})`)} — ${feeling}`) +
      para(tonesString(theory.chordTones(root, quality))),
    play: chordMidis(ctx, root, quality),
    playMode: 'chord',
    listening: true,
  });
}
