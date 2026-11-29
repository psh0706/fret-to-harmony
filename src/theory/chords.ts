/**
 * 코드 품질과 구성음. 기호와 구성은 docs/SPEC.md 6.5절.
 *
 * 원본 이름과의 대응: Q → QUALITIES, IVN → CHORD_INTERVAL_NAMES, chord → chordTones,
 * cStr → chordTonesString, sym → chordSymbol, minorish → isMinorish
 */
import { type Note, noteAbove, noteName } from './notes.ts';

export type Quality = 'maj' | 'min' | 'dim' | 'aug' | 'maj7' | 'dom7' | 'm7' | 'm7b5' | 'dim7';

/** 근음 위 구성음 하나: [도수, 근음에서 반음 수] */
export type ChordInterval = readonly [degree: number, semitones: number];

export interface QualityInfo {
  /** 코드 기호에서 근음 뒤에 붙는 부분 */
  readonly symbol: string;
  readonly ko: string;
  readonly intervals: readonly ChordInterval[];
}

export const QUALITIES: Readonly<Record<Quality, QualityInfo>> = {
  maj: {
    symbol: '',
    ko: '메이저',
    intervals: [
      [3, 4],
      [5, 7],
    ],
  },
  min: {
    symbol: 'm',
    ko: '마이너',
    intervals: [
      [3, 3],
      [5, 7],
    ],
  },
  dim: {
    symbol: 'dim',
    ko: '디미니시',
    intervals: [
      [3, 3],
      [5, 6],
    ],
  },
  aug: {
    symbol: 'aug',
    ko: '오그먼트',
    intervals: [
      [3, 4],
      [5, 8],
    ],
  },
  maj7: {
    symbol: 'maj7',
    ko: '메이저7',
    intervals: [
      [3, 4],
      [5, 7],
      [7, 11],
    ],
  },
  dom7: {
    symbol: '7',
    ko: '도미넌트7',
    intervals: [
      [3, 4],
      [5, 7],
      [7, 10],
    ],
  },
  m7: {
    symbol: 'm7',
    ko: '마이너7',
    intervals: [
      [3, 3],
      [5, 7],
      [7, 10],
    ],
  },
  m7b5: {
    symbol: 'm7♭5',
    ko: '하프 디미니시',
    intervals: [
      [3, 3],
      [5, 6],
      [7, 10],
    ],
  },
  dim7: {
    symbol: 'dim7',
    ko: '디미니시7',
    intervals: [
      [3, 3],
      [5, 6],
      [7, 9],
    ],
  },
};

export const QUALITY_KEYS = Object.keys(QUALITIES) as Quality[];

/** 구성음 이름표. 키는 `${도수}-${반음 수}` */
export const CHORD_INTERVAL_NAMES: Readonly<Record<string, string>> = {
  '3-3': '단3도',
  '3-4': '장3도',
  '5-6': '감5도',
  '5-7': '완전5도',
  '5-8': '증5도',
  '7-9': '감7도',
  '7-10': '단7도',
  '7-11': '장7도',
};

/** [근음, 3음, 5음, (7음)] */
export function chordTones(root: Note, quality: Quality): Note[] {
  return [
    root,
    ...QUALITIES[quality].intervals.map(([degree, semis]) => noteAbove(root, degree, semis)),
  ];
}

/** 'C – E – G'. 구분자는 앞뒤 공백이 있는 en dash(–). */
export function chordTonesString(notes: readonly Note[]): string {
  return notes.map(noteName).join(' – ');
}

export function chordSymbol(root: Note, quality: Quality): string {
  return noteName(root) + QUALITIES[quality].symbol;
}

/** 근음 철자를 마이너 계열로 고를 코드 품질. SPEC 6.2. */
export function isMinorish(quality: Quality): boolean {
  return (
    quality === 'min' ||
    quality === 'm7' ||
    quality === 'm7b5' ||
    quality === 'dim' ||
    quality === 'dim7'
  );
}
