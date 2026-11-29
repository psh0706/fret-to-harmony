/**
 * 다이어토닉 코드, 기능, 2-5-1. docs/SPEC.md 6.6절.
 *
 * 원본 이름과의 대응: DIA7 → DIATONIC_QUALITIES, ROM → ROMAN, romSym → romanSymbol,
 * FUNC → FUNCTIONS, FKO → FUNCTION_KO, diatonic → diatonicChords,
 * tfo → twoFiveOne, tfoMin → twoFiveOneMinor
 */
import { at } from '../shared/array.ts';
import { type Quality, QUALITIES, chordSymbol } from './chords.ts';
import { type Note, noteAbove, parseNote } from './notes.ts';
import { MAJOR, scale } from './scales.ts';

/** 메이저 키 I~VII의 4화음 품질 */
export const DIATONIC_QUALITIES: readonly Quality[] = [
  'maj7',
  'm7',
  'm7',
  'maj7',
  'dom7',
  'm7',
  'm7b5',
];
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

export type HarmonicFunction = 'T' | 'SD' | 'D';
/** I~VII의 기능 */
export const FUNCTIONS: readonly HarmonicFunction[] = ['T', 'SD', 'T', 'SD', 'D', 'T', 'D'];
export const FUNCTION_KO: Readonly<Record<HarmonicFunction, string>> = {
  T: '토닉 (T)',
  SD: '서브도미넌트 (SD)',
  D: '도미넌트 (D)',
};

/** 'IIm7', 'V7' 처럼 로마 숫자 + 품질 기호. index는 0=I … 6=VII */
export function romanSymbol(index: number): string {
  return at(ROMAN, index) + QUALITIES[at(DIATONIC_QUALITIES, index)].symbol;
}

export interface DiatonicChord {
  readonly root: Note;
  readonly quality: Quality;
  /** 'Dm7' */
  readonly symbol: string;
  /** 'IIm7' */
  readonly roman: string;
  /** 0=I … 6=VII */
  readonly index: number;
}

export function diatonicChords(key: string): DiatonicChord[] {
  return scale(parseNote(key), MAJOR).map((root, index) => {
    const quality = at(DIATONIC_QUALITIES, index);
    return { root, quality, symbol: chordSymbol(root, quality), roman: romanSymbol(index), index };
  });
}

/** 메이저 2-5-1: 'Dm7 – G7 – Cmaj7' */
export function twoFiveOne(key: string): string {
  const degrees = scale(parseNote(key), MAJOR);
  return [
    chordSymbol(at(degrees, 1), 'm7'),
    chordSymbol(at(degrees, 4), 'dom7'),
    chordSymbol(at(degrees, 0), 'maj7'),
  ].join(' – ');
}

/** 마이너 2-5-1: 'Bm7♭5 – E7 – Am7'. V7은 하모닉 마이너에서 온다. */
export function twoFiveOneMinor(key: string): string {
  const root = parseNote(key);
  return [
    chordSymbol(noteAbove(root, 2, 2), 'm7b5'),
    chordSymbol(noteAbove(root, 5, 7), 'dom7'),
    chordSymbol(root, 'm7'),
  ].join(' – ');
}
