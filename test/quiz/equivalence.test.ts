/**
 * 문제 생성 원본 동등성 테스트.
 *
 * 원본(v0-original)의 Math.random과 새 코드의 RNG에 같은 시드의 난수열을 넣고,
 * 모든 스테이지 × 두 악기 × 여러 시드에서 만들어진 문제가 글자 하나까지 같은지 본다.
 * 문제를 만든 뒤 다음 난수도 같아야 한다(난수를 쓴 횟수까지 같다는 뜻).
 *
 * 원본에서 같은 이름으로 두 번 정의된 함수 11개는 브라우저처럼 뒤 정의가 실행된다.
 * 새 코드는 뒤 정의만 옮겼으므로, 이 테스트가 통과하면 앞 정의를 지워도 동작이 같다는 근거가 된다.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import * as Q from '../../src/quiz/index.ts';
import type { InstrumentId } from '../../src/theory/index.ts';
import { type OriginalQuiz, loadOriginalQuiz } from '../helpers/original.ts';

let O: OriginalQuiz;
beforeAll(() => {
  O = loadOriginalQuiz();
});

const INSTS: InstrumentId[] = ['bass', 'guitar'];
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

interface Comparable {
  [k: string]: unknown;
}

/** 함수(why)는 각 오답 보기에 대해 실행한 결과로 바꾸고, 나머지는 JSON으로 비교한다. */
function normalize(q: unknown, whyOf: (q: unknown, l: string) => string): Comparable | null {
  if (!q) return null;
  const obj = JSON.parse(JSON.stringify(q, (k, v) => (k === 'why' ? undefined : v))) as Comparable;
  const options = (obj.options as { l: string; ok: boolean }[] | undefined) ?? [];
  if (obj.type === 'mc') obj.whyTexts = options.filter((o) => !o.ok).map((o) => whyOf(q, o.l));
  return obj;
}

describe('스테이지 목록이 원본과 같다', () => {
  it('개수, id, 월드, 악기별 여부', () => {
    expect(Q.STAGES.map((s) => [s.id, s.w, !!s.inst])).toEqual(
      O.STAGES.map((s) => [s.id, s.w, !!s.inst]),
    );
    expect(JSON.parse(JSON.stringify(Q.WORLDS))).toEqual(JSON.parse(JSON.stringify(O.WORLDS)));
    expect(JSON.parse(JSON.stringify(Q.BANK))).toEqual(JSON.parse(JSON.stringify(O.BANK)));
  });

  it.each(INSTS)('%s: 제목, 규칙, 자주 하는 실수, 별 기록 키', (inst) => {
    O.setInst(inst);
    const c = Q.createContext(inst, Math.random);
    Q.STAGES.forEach((st, i) => {
      const o = O.STAGES[i]!;
      expect(Q.titleOf(st, c), st.id).toBe(typeof o.t === 'function' ? o.t() : o.t);
      expect(st.rules(c), st.id).toEqual(o.rules());
      expect(st.traps(c), st.id).toEqual(o.traps());
      expect(Q.stageKey(st, inst), st.id).toBe(O.stageKey(o));
    });
  });
});

describe.each(INSTS)('%s: 같은 시드면 원본과 같은 문제', (inst) => {
  it.each(Q.STAGES.map((st, i) => [st.id, i] as const))('%s', (_, i) => {
    O.setInst(inst);
    for (const seed of SEEDS) {
      const theirsRandom = Q.seeded(seed);
      O.setRandom(theirsRandom);
      const theirs = normalize(O.STAGES[i]!.gen(), O.whyOf);
      const c = Q.createContext(inst, Q.seeded(seed));
      const ours = normalize(Q.STAGES[i]!.gen(c), (q, l) => Q.whyOf(q as Q.Question, l));
      expect(ours, `시드 ${seed}`).toEqual(theirs);
      expect(c.random(), `시드 ${seed}: 난수 사용 횟수`).toBe(theirsRandom());
    }
  });
});

describe.each(INSTS)('%s: 문제 세트(makeSet 10문제)가 원본과 같다', (inst) => {
  it.each(Q.STAGES.map((st, i) => [st.id, i] as const))('%s', (_, i) => {
    O.setInst(inst);
    for (const seed of [101, 202, 303]) {
      O.setRandom(Q.seeded(seed));
      const theirs = O.makeSet(O.STAGES[i], 10).map((q) => normalize(q, O.whyOf));
      const ours = Q.makeSet(Q.STAGES[i]!, 10, Q.createContext(inst, Q.seeded(seed))).map((q) =>
        normalize(q, (x, l) => Q.whyOf(x as Q.Question, l)),
      );
      expect(ours, `시드 ${seed}`).toEqual(theirs);
    }
  });
});
