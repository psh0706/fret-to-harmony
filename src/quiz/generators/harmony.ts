/**
 * 월드 6: 다이어토닉, 월드 7: 기능, 월드 8: 2-5-1.
 *
 * 원본 이름과의 대응: g62 → chordOfDegree, g63 → degreeOfChord, g64 → nonDiatonicChord,
 * g72 → chordFunction, g73 → substituteChord, g74 → tritone,
 * g82 → twoFiveOneOfKey, g83 → keyOfTwoFive, g84 → minorTwoFiveOne, g85 → twoFiveOneRoots
 */
import { at } from '../../shared/array.ts';
import * as theory from '../../theory/index.ts';
import { boardQuestion, choiceQuestion } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { chordMidis, diatonicTable, functionTable, scaleLine } from '../explain.ts';
import { bold, para } from '../html.ts';
import type { BoardQuestion, ChoiceQuestion } from '../types.ts';

const name = theory.noteName;
const symbol = theory.chordSymbol;
const tonesString = theory.chordTonesString;
const roman = (i: number) => at(theory.ROMAN, i);
const MAJOR_KEYS: readonly string[] = theory.MAJOR_KEYS;
const MINOR_KEYS: readonly string[] = theory.MINOR_KEYS;
const SEVENTH_QUALITIES: readonly theory.Quality[] = ['maj7', 'm7', 'dom7', 'm7b5'];
const FUNCTION_GROUPS: Readonly<Record<theory.HarmonicFunction, number[]>> = {
  T: [0, 2, 5],
  SD: [1, 3],
  D: [4, 6],
};
const functionName = (i: number) => theory.FUNCTION_KO[at(theory.FUNCTIONS, i)];
const QUALITY_ORDER_NOTE = para(
  '품질 순서는 어느 키든 같아요: maj7 · m7 · m7 · maj7 · 7 · m7 · m7♭5',
);

/** 키 하나와 그 안의 다이어토닉 코드 하나를 무작위로 */
function pickDiatonic(ctx: QuizContext) {
  const key = ctx.pick(MAJOR_KEYS);
  const chords = theory.diatonicChords(key);
  const index = ctx.randomInt(7);
  return { key, chords, index, chord: at(chords, index) };
}

/** 6-2 키 → 코드: "C 메이저 키의 II 코드는?" */
export function chordOfDegree(ctx: QuizContext): ChoiceQuestion {
  const { key, chords, index, chord } = pickDiatonic(ctx);
  const qualitySymbol = theory.QUALITIES[chord.quality].symbol;
  const sameRoot = SEVENTH_QUALITIES.filter((other) => other !== chord.quality).map((other) =>
    symbol(chord.root, other),
  );
  return choiceQuestion(ctx, {
    key: `dg${key}${index}`,
    kind: '다이어토닉',
    prompt: `${bold(`${key} 메이저 키`)}의 ${bold(roman(index))} 코드는?`,
    correct: chord.symbol,
    wrong: [...ctx.shuffle(sameRoot).slice(0, 2), at(chords, (index + 1) % 7).symbol],
    explainWrong: (label) => {
      const other = chords.find((candidate) => candidate.symbol === label);
      if (other) {
        return (
          `${label}는 ${key} 키의 ${bold(other.roman)} 코드예요. ` +
          `${roman(index)}는 스케일 ${index + 1}음 ${name(chord.root)} 위의 코드.`
        );
      }
      return (
        `근음 ${name(chord.root)}는 맞았어요. ${roman(index)} 자리의 품질은 ` +
        `${bold(qualitySymbol || '메이저')}라서 ${chord.symbol}.`
      );
    },
    explain:
      para(
        `${key} 스케일의 ${index + 1}음 = ${bold(name(chord.root))}, ` +
          `${roman(index)} 자리 품질 = ${bold(qualitySymbol)} → ${chord.symbol}`,
      ) +
      diatonicTable(key) +
      QUALITY_ORDER_NOTE,
    play: chordMidis(ctx, chord.root, chord.quality),
    playMode: 'chord',
  });
}

/** 6-3 코드 → 몇 도 */
export function degreeOfChord(ctx: QuizContext): ChoiceQuestion {
  const { key, chords, index, chord } = pickDiatonic(ctx);
  return choiceQuestion(ctx, {
    key: `dr${key}${index}`,
    kind: '다이어토닉',
    prompt: `${bold(`${key} 메이저 키`)}에서 ${bold(chord.symbol)}는 몇 도 코드?`,
    correct: chord.roman,
    wrong: ctx.shuffle(chords.filter((_, j) => j !== index).map((other) => other.roman)),
    explainWrong: (label) => {
      const other = chords.find((candidate) => candidate.roman === label);
      return other ? `${label}는 ${key} 키에서 ${bold(other.symbol)}예요.` : undefined;
    },
    explain:
      para(
        `${key} 스케일에서 ${name(chord.root)}는 ${bold(`${index + 1}번째 음`)} → ${roman(index)}`,
      ) +
      scaleLine(theory.scale(theory.parseNote(key), theory.MAJOR)) +
      diatonicTable(key),
    play: chordMidis(ctx, chord.root, chord.quality),
    playMode: 'chord',
  });
}

/** 6-4 다이어토닉이 아닌 코드: 다이어토닉 코드 하나의 품질만 바꾼 것 */
export function nonDiatonicChord(ctx: QuizContext): ChoiceQuestion | undefined {
  for (let attempt = 0; attempt < 40; attempt++) {
    const key = ctx.pick(MAJOR_KEYS);
    const picked = ctx.shuffle(theory.diatonicChords(key)).slice(0, 4);
    const target = at(picked, 0);
    const wrongQuality = ctx.pick(SEVENTH_QUALITIES.filter((other) => other !== target.quality));
    if (theory.hasDoubleAccidental(theory.chordTones(target.root, wrongQuality))) continue;
    const outsider = symbol(target.root, wrongQuality);
    return choiceQuestion(ctx, {
      key: `dn${key}${outsider}`,
      kind: '다이어토닉',
      prompt: `${bold(`${key} 메이저 키`)}의 다이어토닉 코드가 ${bold('아닌')} 것은?`,
      correct: outsider,
      wrong: picked.slice(1).map((chord) => chord.symbol),
      explain:
        diatonicTable(key) +
        para(
          `${name(target.root)} 자리는 ${bold(target.symbol)} (${target.roman})여야 해요. ` +
            `${outsider}는 ${key} 스케일에 없는 음이 들어가요.`,
        ),
    });
  }
  return undefined;
}

/** 7-2 코드 → 기능 */
export function chordFunction(ctx: QuizContext): ChoiceQuestion {
  const { key, chords, index, chord } = pickDiatonic(ctx);
  const options = Object.values(theory.FUNCTION_KO);
  const members = (group: theory.HarmonicFunction) =>
    FUNCTION_GROUPS[group].map((j) => `${at(chords, j).symbol}(${at(chords, j).roman})`).join(', ');
  return choiceQuestion(ctx, {
    key: `fn${key}${index}`,
    kind: '코드 기능',
    prompt: `${bold(`${key} 메이저 키`)}에서 ${bold(chord.symbol)} (${chord.roman})의 기능은?`,
    correct: functionName(index),
    wrong: options,
    wrongCount: 2,
    fixedOrder: options,
    explainWrong: (label) => {
      const group = (Object.keys(theory.FUNCTION_KO) as theory.HarmonicFunction[]).find(
        (fn) => theory.FUNCTION_KO[fn] === label,
      );
      if (!group) return undefined;
      return (
        `${label} 그룹은 ${members(group)}. ` +
        `${chord.symbol}는 ${chord.roman}라서 ${bold(functionName(index))}.`
      );
    },
    explain:
      para(`${chord.symbol}는 ${key} 키의 ${bold(chord.roman)} → ${functionName(index)}`) +
      functionTable(key) +
      para('T = I·III·VI (안정) / SD = II·IV (출발) / D = V·VII (긴장)'),
    play: chordMidis(ctx, chord.root, chord.quality),
    playMode: 'chord',
  });
}

/** 7-3 대리 코드: 같은 기능 그룹의 다른 코드 */
export function substituteChord(ctx: QuizContext): ChoiceQuestion {
  const key = ctx.pick(MAJOR_KEYS);
  const chords = theory.diatonicChords(key);
  const group = ctx.pick<theory.HarmonicFunction>(['T', 'T', 'SD', 'D']);
  const members = ctx.shuffle(FUNCTION_GROUPS[group]);
  const given = at(chords, at(members, 0));
  const substitute = at(chords, at(members, 1));
  const others = ctx
    .shuffle([0, 1, 2, 3, 4, 5, 6].filter((i) => theory.FUNCTIONS[i] !== group))
    .slice(0, 3)
    .map((i) => at(chords, i).symbol);
  const spelled = (chord: theory.DiatonicChord) =>
    `${chord.symbol} = ${tonesString(theory.chordTones(chord.root, chord.quality))}`;
  return choiceQuestion(ctx, {
    key: `sb${key}${given.symbol}`,
    kind: '대리 코드',
    prompt:
      `${bold(`${key} 메이저 키`)}에서 ${bold(given.symbol)}와 ` +
      `같은 기능(${theory.FUNCTION_KO[group]})의 코드는?`,
    correct: substitute.symbol,
    wrong: others,
    explain:
      functionTable(key) +
      para(
        `${spelled(given)}<br>${spelled(substitute)}<br>` +
          '같은 기능의 코드는 구성음을 많이 공유해서 서로 바꿔 쓸 수 있어요.',
      ),
  });
}

/** 7-4 트라이톤과 해결 (반반) */
export function tritone(ctx: QuizContext): ChoiceQuestion {
  const key = ctx.pick(MAJOR_KEYS);
  const scale = theory.scale(theory.parseNote(key), theory.MAJOR);
  const degree = (i: number) => name(at(scale, i));
  const dominant = at(scale, 4);
  const third = degree(6);
  const seventh = degree(3);
  const v7 = symbol(dominant, 'dom7');

  if (ctx.random() < 0.5) {
    return choiceQuestion(ctx, {
      key: `tt${key}`,
      kind: '트라이톤',
      prompt: `${bold(v7)}의 트라이톤(3음과 7음)은?`,
      correct: `${third} – ${seventh}`,
      wrong: [
        `${name(dominant)} – ${degree(1)}`,
        `${third} – ${degree(1)}`,
        `${degree(1)} – ${seventh}`,
      ],
      explain:
        para(`${v7} = ${tonesString(theory.chordTones(dominant, 'dom7'))}`) +
        para(
          `3음 ${third}와 7음 ${seventh} 사이는 반음 6개(트라이톤). ` +
            '이 불안함이 도미넌트의 긴장이에요.',
        ),
      play: chordMidis(ctx, dominant, 'dom7'),
      playMode: 'chord',
    });
  }
  return choiceQuestion(ctx, {
    key: `tr${key}`,
    kind: '트라이톤 해결',
    prompt: `${bold(`${v7} → ${key}`)}에서 트라이톤 ${third}, ${seventh}는 어디로 갈까요?`,
    correct: `${third}→${degree(0)} (반음 위), ${seventh}→${degree(2)} (반음 아래)`,
    wrong: [
      `${third}→${degree(5)}, ${seventh}→${degree(4)}`,
      `${third}→${degree(0)}, ${seventh}→${degree(0)}`,
      `${third}→${degree(1)}, ${seventh}→${degree(5)}`,
    ],
    explain: para(
      '3음(이끈음)은 반음 위 으뜸음으로, 7음은 반음 아래 토닉 코드의 3음으로. ' +
        '두 음이 반음씩 좁혀지며 풀려요.',
    ),
  });
}

const progression = (chords: [theory.Note, theory.Quality][]) =>
  chords.map(([root, quality]) => symbol(root, quality)).join(' – ');

/** 8-2 키 → 2-5-1 */
export function twoFiveOneOfKey(ctx: QuizContext): ChoiceQuestion {
  const key = ctx.pick(MAJOR_KEYS);
  const scale = theory.scale(theory.parseNote(key), theory.MAJOR);
  const one = at(scale, 0);
  const two = at(scale, 1);
  const four = at(scale, 3);
  const five = at(scale, 4);
  const fourthKey = name(four);
  const answer = theory.twoFiveOne(key);
  return choiceQuestion(ctx, {
    key: `t${key}`,
    kind: '2-5-1',
    prompt: `${bold(`${key} 메이저 키`)}의 2-5-1은?`,
    correct: answer,
    // 오답: II를 7로 / V를 m7로 / IV 키의 2-5-1 (IV가 범위 밖 키면 IVmaj7 – V7 – Imaj7)
    wrong: [
      progression([
        [two, 'dom7'],
        [five, 'dom7'],
        [one, 'maj7'],
      ]),
      progression([
        [two, 'm7'],
        [five, 'm7'],
        [one, 'maj7'],
      ]),
      MAJOR_KEYS.includes(fourthKey)
        ? theory.twoFiveOne(fourthKey)
        : progression([
            [four, 'maj7'],
            [five, 'dom7'],
            [one, 'maj7'],
          ]),
    ],
    explain:
      para(`IIm7 – V7 – Imaj7 → ${bold(answer)}`) +
      para(
        `${key} 스케일 2음 ${name(two)}, 5음 ${name(five)}, 1음 ${name(one)}. ` +
          '근음은 완전4도씩 위로.',
      ),
  });
}

/** 8-3 2-5 → 키 찾기 */
export function keyOfTwoFive(ctx: QuizContext): ChoiceQuestion {
  const key = ctx.pick(MAJOR_KEYS);
  const scale = theory.scale(theory.parseNote(key), theory.MAJOR);
  const two = at(scale, 1);
  const five = at(scale, 4);
  return choiceQuestion(ctx, {
    key: `tk${key}`,
    kind: '2-5-1',
    prompt: `${bold(
      `${progression([
        [two, 'm7'],
        [five, 'dom7'],
      ])} – ?`,
    )} 다음에 올 토닉, 이 진행의 키는?`,
    correct: `${key} 메이저`,
    wrong: [`${name(two)} 메이저`, `${name(five)} 메이저`, `${name(at(scale, 5))} 메이저`],
    explain:
      para(
        `V7(${symbol(five, 'dom7')})의 근음 ${name(five)}에서 완전4도 위 = ${bold(key)}. ` +
          'IIm7는 그 키의 2도.',
      ) + para('2-5를 보면 "5의 4도 위"가 키예요.'),
  });
}

/** 8-4 마이너 2-5-1 */
export function minorTwoFiveOne(ctx: QuizContext): ChoiceQuestion {
  const key = ctx.pick(MINOR_KEYS);
  const root = theory.parseNote(key);
  const two = theory.noteAbove(root, 2, 2);
  const five = theory.noteAbove(root, 5, 7);
  const relativeMajor = name(at(theory.scale(root, theory.NATURAL_MINOR), 2));
  const answer = theory.twoFiveOneMinor(key);
  const withQualities = (twoQuality: theory.Quality, fiveQuality: theory.Quality) =>
    progression([
      [two, twoQuality],
      [five, fiveQuality],
      [root, 'm7'],
    ]);
  return choiceQuestion(ctx, {
    key: `tm${key}`,
    kind: '마이너 2-5-1',
    prompt: `${bold(`${key} 마이너 키`)}의 2-5-1은?`,
    correct: answer,
    wrong: [
      withQualities('m7b5', 'm7'),
      withQualities('m7', 'dom7'),
      MAJOR_KEYS.includes(relativeMajor)
        ? theory.twoFiveOne(relativeMajor)
        : withQualities('m7', 'm7'),
    ],
    explain:
      para(`IIm7♭5 – V7 – Im7 → ${bold(answer)}`) +
      para(
        'V가 m7이 아니라 7인 이유: 7음을 반음 올려(하모닉 마이너) ' +
          `이끈음 ${name(theory.noteAbove(five, 3, 4))}를 만들어서.`,
      ),
    play: null,
  });
}

/** 8-5 지판에서 2-5-1 근음 세 개 */
export function twoFiveOneRoots(ctx: QuizContext): BoardQuestion {
  const key = ctx.pick(MAJOR_KEYS);
  const scale = theory.scale(theory.parseNote(key), theory.MAJOR);
  const roots = [at(scale, 1), at(scale, 4), at(scale, 0)];
  const degrees = ['II', 'V', 'I'];
  const targets = roots.map((note, i) => ({
    cells: ctx.findCells(
      (onString, atFret) => ctx.pitchClassAt(onString, atFret) === theory.pitchClass(note),
    ),
    label: name(note),
    degree: at(degrees, i),
  }));
  const guitarNote = ctx.isGuitar ? ' (G→B줄만 +1)' : '';
  return boardQuestion({
    key: `tb${key}`,
    kind: '지판 2-5-1',
    prompt: `${bold(`${key} 메이저 키`)} 2-5-1의 근음 세 개(II, V, I)를 지판에서 누르세요 (어느 자리든)`,
    targets,
    explain:
      para(`${theory.twoFiveOne(key)} → 근음 ${bold(roots.map(name).join(' → '))}`) +
      para(
        `근음은 완전4도씩 위로 → 지판에서는 ${bold('얇은 쪽 한 줄, 같은 프렛')}${guitarNote}. ` +
          '한 자리만 찾으면 나머지가 바로 옆에 있어요.',
      ),
    play: roots.map((note) => ctx.baseMidi + theory.pitchClass(note)),
    answer: roots.map(name).join(' → '),
  });
}
