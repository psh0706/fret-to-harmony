/**
 * 문제 생성에 필요한 환경: 악기와 난수.
 *
 * 원본은 현재 악기(전역 S.inst, ST)와 Math.random을 전역에서 읽었다.
 * 여기서는 둘을 묶은 QuizContext를 문제 생성 함수에 넘긴다.
 * 원본의 짧은 도우미 이름(R, pick, shuffle, NS, pcAt, mAt, gap, sName, isGtr, baseM, cells)은
 * 대응을 쉽게 보도록 메서드 이름으로 그대로 둔다.
 *
 * 난수 소비 순서는 원본과 같아야 한다. 같은 시드로 원본과 같은 문제가 나오는지
 * test/quiz/equivalence.test.ts가 확인한다.
 */
import * as T from '../theory/index.ts';
import type { Random } from './rng.ts';

export interface QuizContext {
  readonly inst: T.InstrumentId;
  /** 0 이상 1 미만 (원본 Math.random) */
  readonly random: Random;
  /** 0 이상 n 미만의 정수 */
  R(n: number): number;
  pick<V>(arr: readonly V[]): V;
  /** 섞은 사본 (피셔-예이츠) */
  shuffle<V>(arr: readonly V[]): V[];
  /** 줄 수 */
  NS(): number;
  pcAt(s: number, f: number): number;
  mAt(s: number, f: number): number;
  gap(a: number, b: number): number;
  /** 'E줄' */
  sName(s: number): string;
  isGtr(): boolean;
  baseM(): number;
  cells(pred: (s: number, f: number) => boolean): T.Cell[];
}

export function createContext(inst: T.InstrumentId, random: Random): QuizContext {
  const strings = T.stringsOf(inst);
  const R = (n: number) => Math.floor(random() * n);
  return {
    inst,
    random,
    R,
    pick: (arr) => {
      const i = R(arr.length); // 원본처럼 빈 배열이어도 난수 하나를 쓴다
      if (arr.length === 0) throw new RangeError('빈 배열에서 고를 수 없음');
      return arr[i]!;
    },
    shuffle: (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = R(i + 1);
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return a;
    },
    NS: () => strings.length,
    pcAt: (s, f) => T.pcAt(inst, s, f),
    mAt: (s, f) => T.midiAt(inst, s, f),
    gap: (a, b) => T.stringGap(inst, a, b),
    sName: (s) => `${strings[s]!.name}줄`,
    isGtr: () => inst === 'guitar',
    baseM: () => T.baseMidi(inst),
    cells: (pred) => T.cells(inst, pred),
  };
}

/** 기호 있는 정수: +2, −3 (마이너스는 U+2212) */
export const sg = (n: number): string => (n >= 0 ? '+' : '−') + Math.abs(n);
