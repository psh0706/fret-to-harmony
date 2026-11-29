/**
 * 텐션. docs/SPEC.md 6.7절.
 *
 * 원본 이름과의 대응: TEN → TENSIONS, AVAIL → AVAILABLE_TENSIONS,
 * AVOID → AVOID_NOTES, tenNote → tensionNote
 */
import type { Quality } from './chords.ts';
import { type Note, noteAbove } from './notes.ts';

export type Tension = '9' | '♭9' | '#9' | '11' | '#11' | '13' | '♭13';

/** 텐션 → [도수, 근음에서 반음 수(옥타브 위 포함)] */
export const TENSIONS: Readonly<Record<Tension, readonly [degree: number, semitones: number]>> = {
  '9': [9, 14],
  '♭9': [9, 13],
  '#9': [9, 15],
  '11': [11, 17],
  '#11': [11, 18],
  '13': [13, 21],
  '♭13': [13, 20],
};

export const TENSION_KEYS = Object.keys(TENSIONS) as Tension[];

export const AVAILABLE_TENSIONS: Readonly<Partial<Record<Quality, readonly Tension[]>>> = {
  maj7: ['9', '#11', '13'],
  m7: ['9', '11'],
  dom7: ['9', '13', '♭9', '#9', '#11', '♭13'],
};

export const AVOID_NOTES: Readonly<Partial<Record<Quality, readonly Tension[]>>> = {
  maj7: ['11'],
  dom7: ['11'],
};

/** 근음 위 텐션 음. 9도 = 2도 글자, 11도 = 4도 글자, 13도 = 6도 글자. */
export function tensionNote(root: Note, tension: Tension): Note {
  const [degree, semis] = TENSIONS[tension];
  return noteAbove(root, degree, semis % 12);
}
