/**
 * 음 이름과 음높이.
 *
 * 음은 "글자 + 변화표"로 다룬다. 같은 음높이라도 글자가 다르면 다른 음이다
 * (예: C#과 D♭). 표기 기준은 docs/SPEC.md 6.1절.
 *
 * 원본(v0-original) 이름과의 대응: LET → LETTERS, NAT → NATURAL_PC,
 * SH → SHARP_NAMES, FL → FLAT_NAMES, N → parseNote, ns → noteName,
 * npc → pitchClass, up → noteAbove, dbl → hasDoubleAccidental,
 * enh → enharmonic, isNat → isNaturalPc, pair → pcPairName, spellRoot → spellRoot
 */

import { at, lookup } from '../shared/array.ts';

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
/** 각 글자의 음높이 번호(C=0 기준 반음 수). */
export const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11] as const;
export const SHARP_NAMES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;
export const FLAT_NAMES = [
  'C',
  'D♭',
  'D',
  'E♭',
  'E',
  'F',
  'G♭',
  'G',
  'A♭',
  'A',
  'B♭',
  'B',
] as const;

/** 올림은 ASCII '#', 내림은 유니코드 '♭'(U+266D). SPEC 6.1. */
export const SHARP = '#';
export const FLAT = '♭';

export interface Note {
  /** 글자 번호. 0=C … 6=B */
  readonly letter: number;
  /** 변화표. +1=#, −1=♭, 0=제자리 */
  readonly acc: number;
}

/** 0~11로 맞춘 나머지. 음수도 처리한다. */
export const mod12 = (n: number): number => ((n % 12) + 12) % 12;

/** 'C#', 'B♭' 같은 이름을 음으로. 첫 글자가 글자, 나머지 '#'/'♭' 개수가 변화표. */
export function parseNote(name: string): Note {
  const sharps = (name.match(/#/g) ?? []).length;
  const flats = (name.match(/♭/g) ?? []).length;
  return { letter: LETTERS.indexOf(name[0] as (typeof LETTERS)[number]), acc: sharps - flats };
}

export function noteName(n: Note): string {
  const letter = LETTERS[n.letter];
  if (letter === undefined) throw new RangeError(`글자 번호가 범위를 벗어남: ${n.letter}`);
  return letter + (n.acc > 0 ? SHARP.repeat(n.acc) : FLAT.repeat(-n.acc));
}

export function pitchClass(n: Note): number {
  return mod12(naturalPc(n.letter) + n.acc);
}

function naturalPc(letter: number): number {
  const pc = NATURAL_PC[letter];
  if (pc === undefined) throw new RangeError(`글자 번호가 범위를 벗어남: ${letter}`);
  return pc;
}

/** 글자 하나에 음높이를 맞추는 변화표. −5~+6 범위로 돌려준다. */
function accidentalFor(letter: number, pc: number): number {
  const acc = mod12(pc - naturalPc(letter));
  return acc > 6 ? acc - 12 : acc;
}

/**
 * root에서 degree도 위, semitones 반음 위의 음.
 * 글자는 도수로 정하고(1도 = 같은 글자), 변화표는 반음 수에 맞춘다.
 * 예: noteAbove(C, 3, 3) = E♭ (단3도)
 */
export function noteAbove(root: Note, degree: number, semitones: number): Note {
  const letter = (root.letter + degree - 1) % 7;
  return { letter, acc: accidentalFor(letter, pitchClass(root) + semitones) };
}

/** 겹올림·겹내림이 하나라도 있으면 true. 그런 문제는 만들지 않는다(SPEC 5절, 6.1). */
export function hasDoubleAccidental(notes: readonly Note[]): boolean {
  return notes.some((n) => Math.abs(n.acc) > 1);
}

/**
 * 이웃 글자로 쓴 같은 음높이의 다른 이름(변화표 하나 이하).
 * 위 글자를 먼저 보고, 없으면 아래 글자를 본다. 없으면 null.
 * 예: C# → D♭, E → F♭, B → C♭, D → null
 */
export function enharmonic(n: Note): Note | null {
  const pc = pitchClass(n);
  for (const step of [1, 6]) {
    const letter = (n.letter + step) % 7;
    const acc = accidentalFor(letter, pc);
    if (Math.abs(acc) <= 1) return { letter, acc };
  }
  return null;
}

export const isNaturalPc = (pc: number): boolean => (NATURAL_PC as readonly number[]).includes(pc);

/** 흰건반 자리는 이름 하나, 검은건반 자리는 'C#/D♭'처럼 두 이름. SPEC 6.1. */
export function pcPairName(pc: number): string {
  const sharp = at(SHARP_NAMES, pc);
  return isNaturalPc(pc) ? sharp : `${sharp}/${at(FLAT_NAMES, pc)}`;
}

/** 검은건반 자리 근음 철자. 메이저 계열과 마이너 계열이 다르다. SPEC 6.2. */
const ROOT_SPELLING_MAJOR: Readonly<Record<number, string>> = {
  1: 'D♭',
  3: 'E♭',
  6: 'F#',
  8: 'A♭',
  10: 'B♭',
};
const ROOT_SPELLING_MINOR: Readonly<Record<number, string>> = {
  1: 'C#',
  3: 'E♭',
  6: 'F#',
  8: 'G#',
  10: 'B♭',
};

export function spellRoot(pc: number, minorish: boolean): Note {
  if (isNaturalPc(pc)) return parseNote(at(SHARP_NAMES, pc));
  return parseNote(lookup(minorish ? ROOT_SPELLING_MINOR : ROOT_SPELLING_MAJOR, pc));
}
