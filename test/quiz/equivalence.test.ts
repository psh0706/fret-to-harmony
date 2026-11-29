/**
 * 문제 생성 원본 동등성 테스트.
 *
 * 원본(v0-original)의 Math.random과 새 코드의 RNG에 같은 시드의 난수열을 넣고,
 * 모든 스테이지 × 두 악기 × 여러 시드에서 만들어진 문제가 글자 하나까지 같은지 본다.
 * 문제를 만든 뒤 다음 난수도 같아야 한다(난수를 쓴 횟수까지 같다는 뜻).
 *
 * 원본에서 같은 이름으로 두 번 정의된 함수 11개는 브라우저처럼 뒤 정의가 실행된다.
 * 새 코드는 뒤 정의만 옮겼으므로, 이 테스트가 통과하면 앞 정의를 지워도 동작이 같다는 근거가 된다.
 *
 * 새 코드는 읽기 쉽게 필드 이름을 바꿨다. 비교 전에 원본 이름으로 되돌린다(toOriginalShape).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import * as Quiz from '../../src/quiz/index.ts';
import type { InstrumentId } from '../../src/theory/index.ts';
import { type OriginalQuiz, loadOriginalQuiz } from '../helpers/original.ts';

let original: OriginalQuiz;
beforeAll(() => {
  original = loadOriginalQuiz();
});

const INSTRUMENTS: InstrumentId[] = ['bass', 'guitar'];
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

type Plain = Record<string, unknown>;

const toOriginalCell = (cell: { string: number; fret: number } | null) =>
  cell ? { s: cell.string, f: cell.fret } : null;
const toOriginalMarks = (marks: readonly Quiz.Mark[] | null) =>
  marks?.map((mark) => ({ ...toOriginalCell(mark), label: mark.label, cls: mark.style })) ?? null;
/** 원본의 재생 방식 이름은 'mel' */
const toOriginalPlayMode = (mode: Quiz.PlayMode) => (mode === 'melody' ? 'mel' : mode);

/** 새 필드 이름 → 원본 필드 이름. 오답 설명 함수는 normalize에서 실행 결과로 비교한다. */
function toOriginalShape(question: Quiz.Question): Plain {
  const common = {
    miss: toOriginalCell(question.missCell),
    playMode: toOriginalPlayMode(question.playMode),
  };
  if (question.type === 'choice') {
    // explainWrong은 함수라서 구조 분해로 빼고, normalize에서 실행 결과로 비교한다
    const { options, explainWrong, listening, missCell, marks, ...rest } = question;
    return {
      ...rest,
      ...common,
      type: 'mc',
      marks: toOriginalMarks(marks),
      options: options.map((option) => ({ l: option.label, ok: option.correct })),
      ear: listening,
    };
  }
  const { targets, highlightString, missCell, marks, ...rest } = question;
  return {
    ...rest,
    ...common,
    marks: toOriginalMarks(marks),
    groups: targets.map(({ degree, cells, label }) => ({
      cells: cells.map(toOriginalCell),
      label,
      deg: degree,
    })),
    rowHi: highlightString,
  };
}

/** JSON으로 비교하고, 오답 설명 함수는 각 오답 보기에 대해 실행한 결과로 바꾼다 */
function normalize(question: unknown, explain: (label: string) => string): Plain | null {
  if (!question) return null;
  const plain = JSON.parse(
    JSON.stringify(question, (key, value) => (key === 'why' ? undefined : value)),
  );
  const options = (plain.options ?? []) as { l: string; ok: boolean }[];
  if (plain.type === 'mc')
    plain.whyTexts = options.filter((option) => !option.ok).map((option) => explain(option.l));
  return plain;
}

const normalizeOurs = (question: Quiz.Question | undefined) =>
  question
    ? normalize(toOriginalShape(question), (label) => Quiz.explainWrongAnswer(question, label))
    : null;
const normalizeTheirs = (question: unknown) =>
  normalize(question, (label) => original.whyOf(question, label));

describe('스테이지 목록이 원본과 같다', () => {
  it('개수, id, 월드, 악기별 여부, 월드 설명, 개념 문제 은행', () => {
    const ours = Quiz.STAGES.map((stage) => [stage.id, stage.world, Boolean(stage.perInstrument)]);
    const theirs = original.STAGES.map((stage) => [stage.id, stage.w, Boolean(stage.inst)]);
    expect(ours).toEqual(theirs);
    expect(JSON.parse(JSON.stringify(Quiz.WORLDS))).toEqual(
      JSON.parse(JSON.stringify(original.WORLDS)),
    );
    expect(JSON.parse(JSON.stringify(Quiz.BANK))).toEqual(
      JSON.parse(JSON.stringify(original.BANK)),
    );
  });

  it.each(INSTRUMENTS)('%s: 제목, 규칙, 자주 하는 실수, 별 기록 키', (instrument) => {
    original.setInst(instrument);
    const ctx = Quiz.createContext(instrument, Math.random);
    Quiz.STAGES.forEach((stage, i) => {
      const theirs = original.STAGES[i]!;
      const theirTitle = typeof theirs.t === 'function' ? theirs.t() : theirs.t;
      expect(Quiz.titleOf(stage, ctx), stage.id).toBe(theirTitle);
      expect(stage.rules(ctx), stage.id).toEqual(theirs.rules());
      expect(stage.traps(ctx), stage.id).toEqual(theirs.traps());
      expect(Quiz.stageKey(stage, instrument), stage.id).toBe(original.stageKey(theirs));
    });
  });
});

const stageCases = Quiz.STAGES.map((stage, i) => [stage.id, i] as const);

describe.each(INSTRUMENTS)('%s: 같은 시드면 원본과 같은 문제', (instrument) => {
  it.each(stageCases)('%s', (_, i) => {
    original.setInst(instrument);
    for (const seed of SEEDS) {
      const theirRandom = Quiz.seeded(seed);
      original.setRandom(theirRandom);
      const theirs = normalizeTheirs(original.STAGES[i]!.gen());
      const ctx = Quiz.createContext(instrument, Quiz.seeded(seed));
      const ours = normalizeOurs(Quiz.STAGES[i]!.gen(ctx));
      expect(ours, `시드 ${seed}`).toEqual(theirs);
      expect(ctx.random(), `시드 ${seed}: 난수 사용 횟수`).toBe(theirRandom());
    }
  });
});

describe.each(INSTRUMENTS)('%s: 문제 세트(makeSet 10문제)가 원본과 같다', (instrument) => {
  it.each(stageCases)('%s', (_, i) => {
    original.setInst(instrument);
    for (const seed of [101, 202, 303]) {
      original.setRandom(Quiz.seeded(seed));
      const theirs = original.makeSet(original.STAGES[i], 10).map(normalizeTheirs);
      const ctx = Quiz.createContext(instrument, Quiz.seeded(seed));
      const ours = Quiz.makeSet(Quiz.STAGES[i]!, 10, ctx).map(normalizeOurs);
      expect(ours, `시드 ${seed}`).toEqual(theirs);
    }
  });
});
