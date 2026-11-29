/**
 * 문제 생성에 필요한 환경: 악기와 난수.
 *
 * 원본은 현재 악기와 Math.random을 전역에서 읽었다. 여기서는 둘을 묶은 QuizContext를
 * 문제 생성 함수에 넘긴다. 같은 시드면 같은 문제가 나온다.
 *
 * 난수를 쓰는 순서는 원본과 같아야 한다. test/quiz/equivalence.test.ts가 확인한다.
 */
import { at } from '../shared/array.ts';
import * as theory from '../theory/index.ts';
import type { Random } from './rng.ts';

export interface QuizContext {
  readonly instrument: theory.InstrumentId;
  readonly isGuitar: boolean;
  readonly stringCount: number;
  /** 소리 재생 기준 음높이 (베이스 36, 기타 48) */
  readonly baseMidi: number;

  /** 0 이상 1 미만 */
  random(): number;
  /** 0 이상 n 미만의 정수 */
  randomInt(n: number): number;
  pick<V>(items: readonly V[]): V;
  /** 섞은 사본 (피셔-예이츠) */
  shuffle<V>(items: readonly V[]): V[];

  pitchClassAt(stringIndex: number, fret: number): number;
  midiAt(stringIndex: number, fret: number): number;
  /** 두 줄의 개방현 사이 반음 수 */
  stringGap(from: number, to: number): number;
  /** 'E줄' */
  stringName(stringIndex: number): string;
  findCells(match: (stringIndex: number, fret: number) => boolean): theory.Cell[];
}

export function createContext(instrument: theory.InstrumentId, random: Random): QuizContext {
  const strings = theory.stringsOf(instrument);
  const randomInt = (n: number) => Math.floor(random() * n);

  return {
    instrument,
    isGuitar: instrument === 'guitar',
    stringCount: strings.length,
    baseMidi: theory.baseMidi(instrument),

    random,
    randomInt,
    pick(items) {
      if (items.length === 0) throw new RangeError('빈 배열에서 고를 수 없음');
      return at(items, randomInt(items.length));
    },
    shuffle(items) {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = randomInt(i + 1);
        [out[i], out[j]] = [at(out, j), at(out, i)];
      }
      return out;
    },

    pitchClassAt: (stringIndex, fret) => theory.pcAt(instrument, stringIndex, fret),
    midiAt: (stringIndex, fret) => theory.midiAt(instrument, stringIndex, fret),
    stringGap: (from, to) => theory.stringGap(instrument, from, to),
    stringName: (stringIndex) => `${at(strings, stringIndex).name}줄`,
    findCells: (match) => theory.cells(instrument, match),
  };
}

/** 부호 붙은 정수: +2, −3 (마이너스는 U+2212) */
export const signed = (n: number): string => (n >= 0 ? '+' : '−') + String(Math.abs(n));
