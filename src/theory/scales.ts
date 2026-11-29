/**
 * 스케일, 키, 조표. docs/SPEC.md 6.3절.
 *
 * 원본 이름과의 대응: MAJ → MAJOR, NMIN → NATURAL_MINOR, scale → scale,
 * MAJ_KEYS → MAJOR_KEYS, MIN_KEYS → MINOR_KEYS, ORD_S → SHARP_ORDER,
 * ORD_F → FLAT_ORDER, sigOf → keySignature, sigLabel → keySignatureLabel
 */
import { type Note, FLAT, SHARP, noteAbove, parseNote } from './notes.ts';

/** 근음에서 각 음까지 반음 수 (1음~7음) */
export const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;
export const NATURAL_MINOR = [0, 2, 3, 5, 7, 8, 10] as const;

export const MAJOR_KEYS = [
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'F',
  'B♭',
  'E♭',
  'A♭',
  'D♭',
] as const;
export const MINOR_KEYS = [
  'A',
  'E',
  'B',
  'F#',
  'C#',
  'G#',
  'D',
  'G',
  'C',
  'F',
  'B♭',
  'E♭',
] as const;

/** 조표에 #/♭이 붙는 순서 */
export const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'] as const;
export const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'] as const;

/** 근음에서 글자를 하나씩 늘어놓고 반음 수에 맞춰 변화표를 붙인다. */
export function scale(root: Note, semitones: readonly number[]): Note[] {
  return semitones.map((semis, i) => noteAbove(root, i + 1, semis));
}

export interface KeySignature {
  /** '#', '♭', 조표가 없으면 '' */
  readonly type: '' | typeof SHARP | typeof FLAT;
  readonly count: number;
}

/** 메이저 키의 조표. 메이저 스케일에서 변화표가 붙은 음을 센다. */
export function keySignature(key: string): KeySignature {
  const altered = scale(parseNote(key), MAJOR).filter((n) => n.acc !== 0);
  const first = altered[0];
  if (first === undefined) return { type: '', count: 0 };
  return { type: first.acc > 0 ? SHARP : FLAT, count: altered.length };
}

/** '# 2개 (F# C#)', 조표가 없으면 '#/♭ 없음' */
export function keySignatureLabel(type: string, count: number): string {
  if (count === 0) return '#/♭ 없음';
  const order = type === SHARP ? SHARP_ORDER : FLAT_ORDER;
  return `${type} ${count}개 (${order
    .slice(0, count)
    .map((letter) => letter + type)
    .join(' ')})`;
}
