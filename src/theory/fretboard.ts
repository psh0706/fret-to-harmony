/**
 * 악기와 지판. docs/SPEC.md 2절.
 *
 * 원본은 현재 악기를 전역 변수(S.inst, ST)에 두고 모든 함수가 그것을 읽었다.
 * 여기서는 악기를 인자로 받는다.
 *
 * 원본 이름과의 대응: INSTR → INSTRUMENTS, setInst가 만들던 ST → stringsOf,
 * pcAt → pcAt, mAt → midiAt, gap → stringGap, baseM → baseMidi, cells → cells,
 * NS → stringsOf(inst).length
 */
import { mod12 } from './notes.ts';

export type InstrumentId = 'bass' | 'guitar';

export interface Instrument {
  readonly name: string;
  /** 굵은 줄부터 [줄 이름, 개방현 MIDI 번호] */
  readonly strings: readonly (readonly [name: string, midi: number])[];
  /** 소리 재생 기준 음높이 */
  readonly baseMidi: number;
}

export const INSTRUMENTS: Readonly<Record<InstrumentId, Instrument>> = {
  bass: {
    name: '베이스',
    strings: [
      ['E', 28],
      ['A', 33],
      ['D', 38],
      ['G', 43],
    ],
    baseMidi: 36,
  },
  guitar: {
    name: '기타',
    strings: [
      ['E', 40],
      ['A', 45],
      ['D', 50],
      ['G', 55],
      ['B', 59],
      ['e', 64],
    ],
    baseMidi: 48,
  },
};

/** 지판 프렛 범위: 0~12 */
export const MAX_FRET = 12;

export interface StringInfo {
  readonly name: string;
  readonly midi: number;
  readonly pc: number;
  /** 화면에 보여 주는 줄 번호. 가장 얇은 줄이 1번 */
  readonly number: number;
}

export function stringsOf(inst: InstrumentId): StringInfo[] {
  const strings = INSTRUMENTS[inst].strings;
  return strings.map(([name, midi], i) => ({
    name,
    midi,
    pc: midi % 12,
    number: strings.length - i,
  }));
}

function stringAt(inst: InstrumentId, stringIndex: number): StringInfo {
  const info = stringsOf(inst)[stringIndex];
  if (info === undefined) throw new RangeError(`${inst}에 ${stringIndex}번째 줄이 없음`);
  return info;
}

export function pcAt(inst: InstrumentId, stringIndex: number, fret: number): number {
  return mod12(stringAt(inst, stringIndex).pc + fret);
}

export function midiAt(inst: InstrumentId, stringIndex: number, fret: number): number {
  return stringAt(inst, stringIndex).midi + fret;
}

/** 두 줄의 개방현 사이 반음 수 */
export function stringGap(inst: InstrumentId, from: number, to: number): number {
  return stringAt(inst, to).midi - stringAt(inst, from).midi;
}

export const baseMidi = (inst: InstrumentId): number => INSTRUMENTS[inst].baseMidi;

export interface Cell {
  readonly string: number;
  readonly fret: number;
}

/** 조건을 만족하는 지판 칸. 줄 순서(굵은 줄부터), 프렛 순서로. */
export function cells(inst: InstrumentId, pred: (s: number, f: number) => boolean): Cell[] {
  const out: Cell[] = [];
  const n = INSTRUMENTS[inst].strings.length;
  for (let stringIndex = 0; stringIndex < n; stringIndex++) {
    for (let fret = 0; fret <= MAX_FRET; fret++) {
      if (pred(stringIndex, fret)) out.push({ string: stringIndex, fret });
    }
  }
  return out;
}
