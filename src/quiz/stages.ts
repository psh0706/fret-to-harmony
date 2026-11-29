/**
 * 월드와 스테이지. 원본 WORLDS, STAGES, makeSet.
 * 스테이지의 규칙·실수 문구 중 악기에 따라 바뀌는 것은 QuizContext를 받는다.
 */
import { lookup } from '../shared/array.ts';
import * as theory from '../theory/index.ts';
import { conceptQuestion } from './bank.ts';
import type { QuizContext } from './context.ts';
import { INTERVAL_FEELINGS, INTERVAL_SHAPES } from './explain.ts';
import { table } from './html.ts';
import {
  chordQualityFromNotes,
  chordSpelling,
  chordTonesOnFretboard,
  hearChordQuality,
} from './generators/chords.ts';
import {
  accidentalNames,
  findNoteOnString,
  fretboardMix,
  noteOnEveryString,
  octaveShape,
  openStringNaturals,
  referenceFrets,
} from './generators/fretboard.ts';
import {
  chordFunction,
  chordOfDegree,
  degreeOfChord,
  keyOfTwoFive,
  minorTwoFiveOne,
  nonDiatonicChord,
  substituteChord,
  tritone,
  twoFiveOneOfKey,
  twoFiveOneRoots,
} from './generators/harmony.ts';
import {
  countLetters,
  hearInterval,
  intervalBetweenNotes,
  intervalShape,
  semitonesAndNames,
} from './generators/intervals.ts';
import {
  hearScale,
  keySignatureQuestion,
  majorScaleNotes,
  relativeKeys,
  scaleOnFretboard,
} from './generators/scales.ts';
import { tensionNoteOf, toneTensionOrAvoid } from './generators/tensions.ts';
import type { Question } from './types.ts';

export interface World {
  readonly n: number;
  readonly name: string;
  readonly desc: string;
}

export const WORLDS: readonly World[] = [
  { n: 1, name: '지판', desc: '모든 위치의 음 이름. 기준 프렛과 줄 사이 규칙으로 외워요.' },
  { n: 2, name: '음정', desc: '두 음 사이의 거리. 스케일과 코드를 만드는 재료예요.' },
  { n: 3, name: '스케일', desc: '온음·반음 공식, 조표, 나란한조.' },
  { n: 4, name: '3화음', desc: '3도를 두 번 쌓은 코드. 메이저·마이너·디미니시·오그먼트.' },
  { n: 5, name: '4화음', desc: '3화음 + 7음. maj7, 7, m7, m7♭5, dim7.' },
  { n: 6, name: '다이어토닉 코드', desc: '한 키 안에서 쓰는 일곱 개의 코드.' },
  { n: 7, name: '토닉 · 도미넌트 · 서브도미넌트', desc: '코드마다 맡은 역할: 안정, 출발, 긴장.' },
  { n: 8, name: '2-5-1', desc: '가장 많이 쓰는 진행. 메이저와 마이너.' },
  { n: 9, name: '텐션', desc: '9·11·13. 어떤 코드에 무엇을 얹고 무엇을 피하는지.' },
];

type Gen = (c: QuizContext) => Question | undefined;
type Lines = (c: QuizContext) => string[];

export interface Stage {
  readonly id: string;
  /** 월드 번호 */
  readonly world: number;
  /** 제목. 악기에 따라 바뀌면 함수 */
  readonly title: string | ((ctx: QuizContext) => string);
  /** 악기마다 별을 따로 기록하는 스테이지 */
  readonly perInstrument?: true;
  readonly gen: Gen;
  readonly rules: Lines;
  readonly traps: Lines;
}

const none: Lines = () => [];
const stringNames = (ctx: QuizContext) => theory.stringsOf(ctx.instrument).map((info) => info.name);

export const STAGES: readonly Stage[] = [
  {
    id: '1-1',
    world: 1,
    title: '개방현과 자연음',
    perInstrument: true,
    gen: openStringNaturals,
    rules: (ctx) => [
      `개방현은 굵은 줄부터 <b>${stringNames(ctx).join(' - ')}</b>`,
      '<b>B-C, E-F</b> 사이에는 #/♭이 없어요 (1프렛 차이)',
      '나머지 자연음 사이는 2프렛',
    ],
    traps: () => ['E줄 B는 <b>7프렛</b> (6프렛 아님)'],
  },
  {
    id: '1-2',
    world: 1,
    title: '기준 프렛 0·5·7·10·12',
    perInstrument: true,
    gen: referenceFrets,
    rules: (ctx) => [
      ctx.isGuitar
        ? '<b>5프렛</b> = 얇은 쪽 옆 줄 개방현 (G줄만 예외: 4프렛이 B)'
        : '<b>5프렛</b> = 얇은 쪽 옆 줄 개방현 (튜닝할 때 짚는 프렛)',
      ctx.isGuitar
        ? '<b>7프렛</b> = 굵은 쪽 옆 줄 개방현 (B줄만 예외: 7프렛은 F#)'
        : '<b>7프렛</b> = 굵은 쪽 옆 줄 개방현',
      '<b>10프렛</b> = 개방현에서 온음 아래',
      '<b>12프렛</b> = 개방현과 같은 음, 이후 반복',
    ],
    traps: () => ['5와 7이 헷갈리면: 5는 튜닝 프렛 → 얇은 쪽, 7은 반대쪽'],
  },
  {
    id: '1-3',
    world: 1,
    title: '#/♭ 이름 붙이기',
    perInstrument: true,
    gen: accidentalNames,
    rules: () => [
      '<b>#</b> = 아래 글자 + # · <b>♭</b> = 위 글자 + ♭',
      '두 이름의 글자는 항상 알파벳 바로 옆 (D#/E♭)',
      '한 프렛 아래 = 같은 글자 + ♭ (E → E♭)',
    ],
    traps: () => [
      'C#/E♭, B#/A♭처럼 글자가 두 칸 떨어지면 틀린 이름',
      'C 아래는 C♭이 아니라 <b>B</b>, F 아래는 <b>E</b>',
    ],
  },
  {
    id: '1-4',
    world: 1,
    title: '음 이름 → 위치',
    perInstrument: true,
    gen: findNoteOnString,
    rules: () => [
      '가장 가까운 기준 프렛(0·5·7·10·12)에서 출발해서 세기',
      '#은 위로 세며, ♭은 아래로 세며 찾으면 편해요',
    ],
    traps: () => ['다른 줄과 섞이지 않게 줄 이름을 먼저 확인'],
  },
  {
    id: '1-5',
    world: 1,
    title: '옥타브',
    perInstrument: true,
    gen: octaveShape,
    rules: (ctx) => [
      ctx.isGuitar
        ? '<b>얇은 쪽 두 줄, +2프렛</b>. B줄을 넘으면 <b>+3</b>'
        : '<b>얇은 쪽 두 줄, +2프렛</b> ("두 줄, 두 칸")',
      '같은 줄 +12프렛도 옥타브',
    ],
    traps: () => ['+5(규칙 A)는 같은 높이 음이에요. 옥타브가 아니에요'],
  },
  {
    id: '1-6',
    world: 1,
    title: (ctx) => (ctx.isGuitar ? '모든 줄에서 찾기' : '네 점 묶음'),
    perInstrument: true,
    gen: noteOnEveryString,
    rules: (ctx) =>
      ctx.isGuitar
        ? [
            '얇은 쪽 한 줄 → <b>−5프렛</b>, G→B줄은 <b>−4</b>',
            '범위 밖이면 ±12',
            '옥타브 모양과 함께 쓰면 빨라요',
          ]
        : [
            'E줄 X → A줄 <b>X−5</b> / D줄 <b>X+2</b> / G줄 <b>X−3</b>',
            '음수면 +12, 12를 넘으면 −12',
            '바로 옆 음은 묶음째 ±1 밀기',
          ],
    traps: () => ['D줄(옥타브 자리)은 +2. +3이 아니에요'],
  },
  {
    id: '1-7',
    world: 1,
    title: '지판 마스터',
    perInstrument: true,
    gen: fretboardMix,
    rules: () => ['지금까지의 모든 규칙을 섞어서 내요'],
    traps: () => ['G줄 0~4프렛: G G# A A# B'],
  },
  {
    id: '2-1',
    world: 2,
    title: '"~도" 세기',
    gen: countLetters,
    rules: () => [
      '자기 자신이 <b>1</b>, 알파벳 순서대로 세기',
      'A B C D E F G 일곱 글자, 반음이든 온음이든 글자 하나가 한 칸',
    ],
    traps: () => ['C-D-E-<b>F</b>-G: F를 빼먹지 않기'],
  },
  {
    id: '2-2',
    world: 2,
    title: '반음 수와 음정 이름',
    gen: semitonesAndNames,
    rules: () => [
      '2·3·6·7도 → <b>장/단</b> (단 = 장 − 반음)',
      '1·4·5·8도 → <b>완전</b>',
      table(
        theory.INTERVALS.map((interval) => interval.name.replace('도', '')),
        theory.INTERVALS.map((interval) => String(interval.semitones)),
      ),
    ],
    traps: () => ['완전5도 = 반음 <b>7</b>, 완전4도 = 반음 <b>5</b>'],
  },
  {
    id: '2-3',
    world: 2,
    title: '두 음 → 음정',
    gen: intervalBetweenNotes,
    rules: () => ['① 글자 세기로 "몇 도"', '② 반음 세기로 장/단/완전'],
    traps: () => ['C→E♭도 글자는 C-D-E라서 3도 (단3도)'],
  },
  {
    id: '2-4',
    world: 2,
    title: '지판 음정 모양',
    perInstrument: true,
    gen: intervalShape,
    rules: (ctx) =>
      [3, 4, 5, 7, 10, 12]
        .map((semitones) => lookup(INTERVAL_SHAPES, semitones))
        .concat(ctx.isGuitar ? ['기타는 G→B줄을 넘으면 +1'] : []),
    traps: () => ['같은 높이에 여러 자리가 있어요. 어느 자리든 정답'],
  },
  {
    id: '2-5',
    world: 2,
    title: '귀로 음정 듣기',
    gen: hearInterval,
    rules: () => Object.values(INTERVAL_FEELINGS),
    traps: () => ['소리가 꺼져 있으면 설정에서 켜주세요'],
  },
  {
    id: '3-1',
    world: 3,
    title: '스케일 개념',
    gen: (ctx) => conceptQuestion(ctx, 'scale'),
    rules: () => [
      '메이저: <b>온-온-반-온-온-온-반</b>',
      '내추럴 마이너: <b>온-반-온-온-반-온-온</b>',
      '1음 으뜸음 · 4음 버금딸림음 · 5음 딸림음 · 7음 이끈음',
    ],
    traps: () => ['스케일 안에 같은 글자는 한 번만'],
  },
  {
    id: '3-2',
    world: 3,
    title: '메이저 스케일 구성음',
    gen: majorScaleNotes,
    rules: () => ['근음부터 글자를 하나씩 늘어놓고', '온-온-반-온-온-온-반에 맞게 #/♭을 붙여요'],
    traps: () => ['F 메이저 4음은 A#이 아니라 B♭'],
  },
  {
    id: '3-3',
    world: 3,
    title: '조표',
    gen: keySignatureQuestion,
    rules: () => [
      '# 붙는 순서: <b>F C G D A E B</b>',
      '♭ 붙는 순서: <b>B E A D G C F</b>',
      '# 키: 마지막 # 반음 위가 키 (F# → G)',
      '♭ 키: 끝에서 두 번째 ♭이 키 (B♭ E♭ → B♭). F는 ♭ 1개',
    ],
    traps: none,
  },
  {
    id: '3-4',
    world: 3,
    title: '마이너 스케일과 나란한조',
    gen: relativeKeys,
    rules: () => [
      '메이저의 <b>6음</b> = 나란한 마이너',
      '마이너의 <b>3음</b> = 나란한 메이저',
      '내추럴 마이너 = 메이저에서 3·6·7음 ♭',
    ],
    traps: none,
  },
  {
    id: '3-5',
    world: 3,
    title: '지판 스케일',
    perInstrument: true,
    gen: scaleOnFretboard,
    rules: () => ['온음 = 2프렛, 반음 = 1프렛', '한 줄에서 3~4음 → 얇은 쪽 줄로 넘어가기'],
    traps: () => ['근음보다 높은 음으로, 한 옥타브 안에서'],
  },
  {
    id: '3-6',
    world: 3,
    title: '귀로 스케일 듣기',
    gen: hearScale,
    rules: () => ['메이저: 밝게 올라가요', '마이너: 3음에서 어두워져요'],
    traps: none,
  },
  {
    id: '4-1',
    world: 4,
    title: '3화음 개념',
    gen: (ctx) => conceptQuestion(ctx, 'triad'),
    rules: () => [
      '메이저 4+3 · 마이너 3+4 · 디미니시 3+3 · 오그먼트 4+4 (반음)',
      '글자는 하나씩 건너뛰기: C (D) E (F) G',
    ],
    traps: () => ['E 메이저의 3음은 A♭이 아니라 G#'],
  },
  {
    id: '4-2',
    world: 4,
    title: '메이저·마이너 구성음',
    gen: (ctx) => chordSpelling(ctx, ['maj', 'min'], '3화음 구성음'),
    rules: () => ['메이저 = 근음 + 장3도 + 완전5도', '마이너 = 메이저에서 3음만 반음 ♭'],
    traps: () => ['글자는 고정, #/♭은 반음 수에 맞춰요'],
  },
  {
    id: '4-3',
    world: 4,
    title: '코드 종류 맞히기',
    gen: (ctx) => chordQualityFromNotes(ctx, ['maj', 'min', 'dim', 'aug'], '3화음 종류'),
    rules: () => ['음 사이 반음 수: 4+3 메이저, 3+4 마이너, 3+3 디미니시, 4+4 오그먼트'],
    traps: none,
  },
  {
    id: '4-4',
    world: 4,
    title: '지판 코드톤',
    perInstrument: true,
    gen: (ctx) => chordTonesOnFretboard(ctx, ['maj', 'min'], '지판 3화음'),
    rules: () => [
      '장3도: 얇은 쪽 한 줄 −1',
      '단3도: 얇은 쪽 한 줄 −2 (또는 같은 줄 +3)',
      '완전5도: 얇은 쪽 한 줄 +2',
    ],
    traps: (ctx) => (ctx.isGuitar ? ['G→B줄을 넘으면 +1'] : []),
  },
  {
    id: '4-5',
    world: 4,
    title: '귀로 메이저·마이너',
    gen: (ctx) => hearChordQuality(ctx, ['maj', 'min'], '귀로 듣기'),
    rules: () => ['메이저: 밝고 안정', '마이너: 어둡고 차분'],
    traps: none,
  },
  {
    id: '5-1',
    world: 5,
    title: '4화음 개념',
    gen: (ctx) => conceptQuestion(ctx, 'seventh'),
    rules: () => [
      'maj7 = 메이저 + 장7도',
      '7 = 메이저 + 단7도',
      'm7 = 마이너 + 단7도',
      'm7♭5 = 디미니시 + 단7도',
      'dim7 = 디미니시 + 감7도',
    ],
    traps: () => ['Cmaj7(B)과 C7(B♭) 구별'],
  },
  {
    id: '5-2',
    world: 5,
    title: '4화음 구성음',
    gen: (ctx) => chordSpelling(ctx, ['maj7', 'dom7', 'm7', 'm7b5'], '4화음 구성음'),
    rules: () => ['3화음을 먼저 만들고 7음 추가', '장7 = 옥타브 반음 아래, 단7 = 옥타브 온음 아래'],
    traps: none,
  },
  {
    id: '5-3',
    world: 5,
    title: '4화음 종류 맞히기',
    gen: (ctx) => chordQualityFromNotes(ctx, ['maj7', 'dom7', 'm7', 'm7b5'], '4화음 종류'),
    rules: () => ['3화음 부분을 먼저 판단', '근음 → 7음: 장7(11) 또는 단7(10)'],
    traps: none,
  },
  {
    id: '5-4',
    world: 5,
    title: '지판 4화음',
    perInstrument: true,
    gen: (ctx) => chordTonesOnFretboard(ctx, ['maj7', 'dom7', 'm7'], '지판 4화음'),
    rules: () => ['단7도: 얇은 쪽 두 줄, 같은 프렛', '장7도: 얇은 쪽 두 줄 +1'],
    traps: (ctx) => (ctx.isGuitar ? ['G→B줄을 넘으면 +1'] : []),
  },
  {
    id: '5-5',
    world: 5,
    title: '귀로 4화음',
    gen: (ctx) => hearChordQuality(ctx, ['maj7', 'dom7', 'm7'], '귀로 듣기'),
    rules: () => ['maj7: 부드럽고 몽환적', '7: 긴장, 어딘가로 가고 싶음', 'm7: 어둡지만 부드러움'],
    traps: none,
  },
  {
    id: '6-1',
    world: 6,
    title: '다이어토닉 개념',
    gen: (ctx) => conceptQuestion(ctx, 'diatonic'),
    rules: () => [
      '품질 순서: <b>maj7 · m7 · m7 · maj7 · 7 · m7 · m7♭5</b>',
      '3화음: I IIm IIIm IV V VIm VIIdim',
    ],
    traps: none,
  },
  {
    id: '6-2',
    world: 6,
    title: '키 → 코드',
    gen: chordOfDegree,
    rules: () => ['키의 스케일을 적고', '각 음에 품질 순서를 붙여요'],
    traps: none,
  },
  {
    id: '6-3',
    world: 6,
    title: '코드 → 몇 도',
    gen: degreeOfChord,
    rules: () => ['코드 근음이 스케일 몇 번째 음인지'],
    traps: none,
  },
  {
    id: '6-4',
    world: 6,
    title: '다이어토닉이 아닌 코드',
    gen: nonDiatonicChord,
    rules: () => ['근음은 맞아도 품질이 다르면 다이어토닉이 아니에요'],
    traps: none,
  },
  {
    id: '7-1',
    world: 7,
    title: '기능 개념',
    gen: (ctx) => conceptQuestion(ctx, 'func'),
    rules: () => [
      'T = I · IIIm7 · VIm7 (안정)',
      'SD = IIm7 · IVmaj7 (출발)',
      'D = V7 · VIIm7♭5 (긴장)',
    ],
    traps: none,
  },
  {
    id: '7-2',
    world: 7,
    title: '코드 → 기능',
    gen: chordFunction,
    rules: () => ['먼저 몇 도인지 → 기능 그룹'],
    traps: none,
  },
  {
    id: '7-3',
    world: 7,
    title: '대리 코드',
    gen: substituteChord,
    rules: () => ['같은 기능 = 구성음을 많이 공유 = 바꿔 쓰기 가능'],
    traps: none,
  },
  {
    id: '7-4',
    world: 7,
    title: '트라이톤과 해결',
    gen: tritone,
    rules: () => ['V7의 3음과 7음 = 트라이톤', '3음은 반음 위로, 7음은 반음 아래로 해결'],
    traps: none,
  },
  {
    id: '8-1',
    world: 8,
    title: '2-5-1 개념',
    gen: (ctx) => conceptQuestion(ctx, 'tfo'),
    rules: () => [
      '메이저: <b>IIm7 – V7 – Imaj7</b>',
      '마이너: <b>IIm7♭5 – V7 – Im7</b>',
      '근음은 완전4도씩 위로',
    ],
    traps: none,
  },
  {
    id: '8-2',
    world: 8,
    title: '키 → 2-5-1',
    gen: twoFiveOneOfKey,
    rules: () => ['스케일 2·5·1음 + m7 · 7 · maj7'],
    traps: none,
  },
  {
    id: '8-3',
    world: 8,
    title: '2-5 → 키 찾기',
    gen: keyOfTwoFive,
    rules: () => ['V7 근음의 4도 위가 키'],
    traps: none,
  },
  {
    id: '8-4',
    world: 8,
    title: '마이너 2-5-1',
    gen: minorTwoFiveOne,
    rules: () => ['IIm7♭5 – V7 – Im7', 'V7은 하모닉 마이너에서 (7음 반음 올림)'],
    traps: none,
  },
  {
    id: '8-5',
    world: 8,
    title: '지판 2-5-1 근음',
    perInstrument: true,
    gen: twoFiveOneRoots,
    rules: () => ['근음 4도 위 = 얇은 쪽 한 줄, 같은 프렛'],
    traps: (ctx) => (ctx.isGuitar ? ['G→B줄만 +1'] : []),
  },
  {
    id: '9-1',
    world: 9,
    title: '텐션 개념',
    gen: (ctx) => conceptQuestion(ctx, 'tension'),
    rules: () => [
      '9 = 2음, 11 = 4음, 13 = 6음 (한 옥타브 위)',
      'maj7: 9 #11 13 · m7: 9 11 · 7: 9 13 + 얼터드',
    ],
    traps: () => ['maj7·7에서 11은 3음과 부딪혀 어보이드'],
  },
  {
    id: '9-2',
    world: 9,
    title: '텐션 음 찾기',
    gen: tensionNoteOf,
    rules: () => ['근음에서 2·4·6도 위 글자를 찾고', '♭/#은 반음 수로 맞춰요'],
    traps: none,
  },
  {
    id: '9-3',
    world: 9,
    title: '코드음 · 텐션 · 어보이드',
    gen: toneTensionOrAvoid,
    rules: () => ['코드음: 1 3 5 7', '어보이드: 코드음 반음 위에 오는 음'],
    traps: none,
  },
];

/** 스테이지 제목 */
export const titleOf = (stage: Pick<Stage, 'title'>, ctx: QuizContext): string =>
  typeof stage.title === 'function' ? stage.title(ctx) : stage.title;

/** 별 기록 키. 악기별 스테이지는 'bass:1-1'처럼 악기를 붙인다. */
export const stageKey = (
  stage: Pick<Stage, 'id' | 'perInstrument'>,
  instrument: theory.InstrumentId,
): string => (stage.perInstrument ? `${instrument}:${stage.id}` : stage.id);

const MAX_ATTEMPTS = 400;
/** 이 횟수부터는 key가 겹쳐도 넣는다 */
const ALLOW_DUPLICATES_AFTER = 300;

/**
 * 문제 세트. key가 겹치는 문제는 되도록 빼고 count개를 모은다.
 * 400번 시도해도 못 채우면 모인 만큼만 돌려준다(원본 동작).
 */
export function makeSet(stage: Pick<Stage, 'gen'>, count: number, ctx: QuizContext): Question[] {
  const questions: Question[] = [];
  const keys = new Set<string>();
  for (let attempt = 1; questions.length < count && attempt <= MAX_ATTEMPTS; attempt++) {
    const question = stage.gen(ctx);
    if (!question) continue;
    if (keys.has(question.key) && attempt < ALLOW_DUPLICATES_AFTER) continue;
    keys.add(question.key);
    questions.push(question);
  }
  return questions;
}
