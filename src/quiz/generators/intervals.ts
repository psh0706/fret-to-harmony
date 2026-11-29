/**
 * 월드 2: 음정.
 *
 * 원본 이름과의 대응: g21 → countLetters, g22 → semitonesAndNames,
 * g23 → intervalBetweenNotes, g24 → intervalShape, g25 → hearInterval
 */
import { at, lookup, range } from '../../shared/array.ts';
import * as theory from '../../theory/index.ts';
import { boardQuestion, choiceQuestion } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { INTERVAL_FEELINGS, intervalShapeTip, positionList } from '../explain.ts';
import { arrows, bold, numbered, para, pathPara } from '../html.ts';
import type { BoardQuestion, ChoiceQuestion } from '../types.ts';

const letter = (i: number) => at(theory.LETTERS, i % 7);
const intervalOf = (semitones: number): theory.Interval => {
  const interval = theory.intervalBySemitones(semitones);
  if (!interval) throw new RangeError(`반음 ${semitones}개짜리 음정이 없음`);
  return interval;
};

/** 'C<small>1</small> → D<small>2</small> → …' 글자 세기 경로 */
const letterCount = (startLetter: number, count: number) =>
  range(count).map((i) => numbered(letter(startLetter + i), i + 1));

/** 2-1 "~도" 세기 */
export function countLetters(ctx: QuizContext): ChoiceQuestion {
  const start = ctx.randomInt(7);
  const degree = 2 + ctx.randomInt(6);
  const target = (start + degree - 1) % 7;
  const base = ctx.baseMidi + at(theory.NATURAL_PC, start);
  const semitones = (at(theory.NATURAL_PC, target) - at(theory.NATURAL_PC, start) + 12) % 12;
  return choiceQuestion(ctx, {
    key: `l${start}-${degree}`,
    kind: '~도 세기',
    prompt: `${bold(letter(start))}에서 ${bold(`${degree}도 위`)} 글자는?`,
    correct: letter(target),
    wrong: ctx.shuffle([letter(target + 1), letter(target + 6), letter(target + 2)]),
    explain:
      pathPara(letterCount(start, degree)) +
      para(
        '자기 자신이 1. A B C D E F G 일곱 글자를 하나도 빼지 않고 세요. ' +
          '반음이든 온음이든 글자 하나가 한 칸이에요.',
      ),
    play: [base, base + semitones],
  });
}

/** 2-2 반음 수 ↔ 음정 이름 (반반) */
export function semitonesAndNames(ctx: QuizContext): ChoiceQuestion {
  const index = ctx.randomInt(12);
  const interval = at(theory.INTERVALS, index);
  const base = ctx.baseMidi + ctx.randomInt(8);
  const explain =
    para(`${bold(`${interval.name} = 반음 ${interval.semitones}개`)}. ${interval.tip}`) +
    para('2·3·6·7도는 장/단, 1·4·5·8도는 완전. 단은 장보다 반음 하나 적어요.');
  const common = { explain, play: [base, base + interval.semitones] };

  if (ctx.random() < 0.5) {
    const near = [index - 1, index + 1, index - 2, index + 2].filter((i) => i >= 0 && i < 12);
    return choiceQuestion(ctx, {
      ...common,
      key: `s${index}a`,
      kind: '반음 수 → 이름',
      prompt: `반음 ${bold(`${interval.semitones}개`)} 음정의 이름은?`,
      correct: interval.name,
      wrong: ctx.shuffle(near.map((i) => at(theory.INTERVALS, i).name)),
      explainWrong: (label) => {
        const picked = theory.INTERVALS.find((candidate) => candidate.name === label);
        if (!picked) return undefined;
        const diff = picked.semitones - interval.semitones;
        const compare = diff > 0 ? `반음 ${diff}개 많아요` : `반음 ${-diff}개 적어요`;
        return (
          `${label}는 반음 ${bold(`${picked.semitones}개`)}예요. ` +
          `문제는 반음 ${interval.semitones}개 → ${interval.name}. (${compare})`
        );
      },
    });
  }
  const semis = interval.semitones;
  const near = [semis - 1, semis + 1, semis - 2, semis + 2].filter((n) => n >= 1 && n <= 12);
  return choiceQuestion(ctx, {
    ...common,
    key: `s${index}b`,
    kind: '이름 → 반음 수',
    prompt: `${bold(interval.name)}는 반음 몇 개?`,
    correct: `${semis}개`,
    wrong: ctx.shuffle(near.map((n) => `${n}개`)),
    explainWrong: (label) => {
      const picked = parseInt(label, 10);
      return `반음 ${picked}개는 ${bold(intervalOf(picked).name)}예요. ${interval.name}는 반음 ${semis}개.`;
    },
  });
}

const START_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'B♭', 'E♭', 'F#', 'A♭'];

function explainIntervalGuess(rootName: string, top: theory.Note, interval: theory.Interval) {
  return (label: string): string | undefined => {
    const picked = theory.INTERVALS.find((candidate) => candidate.name === label);
    if (!picked) return undefined;
    if (picked.degree === interval.degree) {
      return (
        `"${interval.degree}도"까지는 맞았어요. ${label}는 반음 ${picked.semitones}개인데, ` +
        `${rootName}→${theory.noteName(top)}는 ` +
        `반음 ${bold(`${interval.semitones}개`)}라서 ${interval.name}예요.`
      );
    }
    return (
      `${label}는 ${picked.degree}도예요. 글자부터 다시 세면 ${rootName}에서 ` +
      `${letter(top.letter)}까지 ${bold(`${interval.degree}글자`)} → ${interval.degree}도.`
    );
  };
}

/** 2-3 두 음 → 음정 (트라이톤 제외) */
export function intervalBetweenNotes(ctx: QuizContext): ChoiceQuestion | undefined {
  for (let attempt = 0; attempt < 80; attempt++) {
    const rootName = ctx.pick(START_NOTES);
    const root = theory.parseNote(rootName);
    const interval = ctx.pick(theory.INTERVALS.filter((candidate) => candidate.semitones !== 6));
    const top = theory.noteAbove(root, interval.degree, interval.semitones);
    if (theory.hasDoubleAccidental([top])) continue;

    const sameDegree = theory.INTERVALS.filter(
      (other) => other.degree === interval.degree && other.semitones !== interval.semitones,
    ).map((other) => other.name);
    const index = theory.INTERVALS.indexOf(interval);
    const neighbors = [index - 1, index + 1, index + 2]
      .filter((i) => i >= 0 && i < 12)
      .map((i) => at(theory.INTERVALS, i).name);
    const base = ctx.baseMidi + theory.pitchClass(root);
    const topName = theory.noteName(top);
    const path = `<span class="path">${arrows(letterCount(root.letter, interval.degree))}</span>`;
    return choiceQuestion(ctx, {
      key: `sp${rootName}-${interval.semitones}`,
      kind: '두 음 → 음정',
      prompt: `${bold(`${rootName} → ${topName}`)} (위로) 몇 도일까요?`,
      correct: interval.name,
      wrong: [...sameDegree, ...ctx.shuffle(neighbors)],
      explainWrong: explainIntervalGuess(rootName, top, interval),
      explain:
        para(`① 글자 세기: ${path} → ${bold(`${interval.degree}도`)}`) +
        para(
          `② 반음 세기: ${rootName}에서 ${topName}까지 반음 ${interval.semitones}개 → ` +
            bold(interval.name),
        ),
      play: [base, base + interval.semitones],
    });
  }
  return undefined;
}

/** 2-4 지판 음정 모양 */
export function intervalShape(ctx: QuizContext): BoardQuestion | undefined {
  for (let attempt = 0; attempt < 80; attempt++) {
    const stringIndex = ctx.randomInt(ctx.stringCount - 1);
    const fret = ctx.randomInt(10);
    const midi = ctx.midiAt(stringIndex, fret);
    const interval = intervalOf(ctx.pick([3, 4, 5, 7, 7, 10, 12, 4, 3, 11]));
    const cells = ctx.findCells(
      (onString, atFret) => ctx.midiAt(onString, atFret) === midi + interval.semitones,
    );
    if (!cells.length) continue;
    const pc = ctx.pitchClassAt(stringIndex, fret);
    const topPc = (pc + interval.semitones) % 12;
    const root = { string: stringIndex, fret: fret };
    return boardQuestion({
      key: `i${stringIndex}-${fret}-${interval.semitones}`,
      kind: '지판 음정 모양',
      prompt: `근음 ${bold(theory.pcPairName(pc))}에서 ${bold(`${interval.name} 위`)}를 누르세요`,
      marks: [{ ...root, label: at(theory.SHARP_NAMES, pc), style: 'root' }],
      targets: [{ cells, label: at(theory.SHARP_NAMES, topPc) }],
      explain:
        para(
          `${theory.pcPairName(pc)}의 ${interval.name} 위 = ${bold(theory.pcPairName(topPc))} ` +
            `(반음 ${interval.semitones}개)`,
        ) +
        positionList(ctx, root, cells) +
        intervalShapeTip(ctx, interval.semitones),
      play: [midi, midi + interval.semitones],
      answer: cells.map((cell) => `${ctx.stringName(cell.string)} ${cell.fret}프렛`).join(' 또는 '),
    });
  }
  return undefined;
}

const LISTENING_INTERVALS = [3, 4, 5, 7, 12];

/** 2-5 귀로 음정 듣기 */
export function hearInterval(ctx: QuizContext): ChoiceQuestion {
  const semitones = ctx.pick(LISTENING_INTERVALS);
  const interval = intervalOf(semitones);
  const base = ctx.baseMidi + ctx.randomInt(10);
  const names = LISTENING_INTERVALS.map((semis) => intervalOf(semis).name);
  return choiceQuestion(ctx, {
    key: `e${semitones}-${base}`,
    kind: '귀로 듣기',
    prompt: '두 음 사이의 음정은?',
    correct: interval.name,
    wrong: names.filter((name) => name !== interval.name),
    wrongCount: 4,
    fixedOrder: names,
    explain:
      para(`정답: ${bold(interval.name)} (반음 ${semitones}개)`) +
      para(lookup(INTERVAL_FEELINGS, semitones)),
    play: [base, base + semitones],
    listening: true,
  });
}
