/**
 * 원본 동등성 테스트.
 *
 * v0-original 태그의 원본 함수와 src/theory/의 새 함수를 같은 입력으로 실행해
 * 결과가 같은지 본다. 입력은 문제에서 쓰는 범위보다 넓게, 가능한 조합을 모두 넣는다.
 * 이 테스트가 통과하면 "옮기면서 동작이 바뀌지 않았다"는 근거가 된다.
 * 음악 이론으로 맞는지는 golden.test.ts가 따로 본다.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import * as theory from '../../src/theory/index.ts';
import { type Original, type OriginalNote, loadOriginal } from '../helpers/original.ts';

let original: Original;
beforeAll(() => {
  original = loadOriginal();
});

const toOriginal = (n: theory.Note): OriginalNote => ({ l: n.letter, a: n.acc });
const fromOriginal = (n: OriginalNote): theory.Note => ({ letter: n.l, acc: n.a });
const plain = <V>(value: V): V => JSON.parse(JSON.stringify(value)) as V;

/** 글자 7개 × 변화표 −2~+2 = 35개 */
const ALL_NOTES: theory.Note[] = [0, 1, 2, 3, 4, 5, 6].flatMap((letter) =>
  [-2, -1, 0, 1, 2].map((acc) => ({ letter, acc })),
);
/** 변화표 하나 이하 = 21개 (코드 근음으로 쓰는 범위) */
const SINGLE_ACC_NOTES = ALL_NOTES.filter((n) => Math.abs(n.acc) <= 1);
const PCS = [...Array(12).keys()];
const label = (n: theory.Note) => theory.noteName(n);

describe('상수가 원본과 같다', () => {
  it.each([
    ['LETTERS', () => [...theory.LETTERS], () => original.LET],
    ['NATURAL_PC', () => [...theory.NATURAL_PC], () => original.NAT],
    ['MAJOR', () => [...theory.MAJOR], () => original.MAJ],
    ['NATURAL_MINOR', () => [...theory.NATURAL_MINOR], () => original.NMIN],
    ['MAJOR_KEYS', () => [...theory.MAJOR_KEYS], () => original.MAJ_KEYS],
    ['MINOR_KEYS', () => [...theory.MINOR_KEYS], () => original.MIN_KEYS],
    ['SHARP_ORDER', () => [...theory.SHARP_ORDER], () => original.ORD_S],
    ['FLAT_ORDER', () => [...theory.FLAT_ORDER], () => original.ORD_F],
    ['DIATONIC_QUALITIES', () => [...theory.DIATONIC_QUALITIES], () => original.DIA7],
    ['FUNCTIONS', () => [...theory.FUNCTIONS], () => original.FUNC],
    ['FUNCTION_KO', () => theory.FUNCTION_KO, () => original.FKO],
    ['CHORD_INTERVAL_NAMES', () => theory.CHORD_INTERVAL_NAMES, () => original.IVN],
    ['TENSIONS', () => theory.TENSIONS, () => original.TEN],
    ['AVAILABLE_TENSIONS', () => theory.AVAILABLE_TENSIONS, () => original.AVAIL],
    ['AVOID_NOTES', () => theory.AVOID_NOTES, () => original.AVOID],
  ] as const)('%s', (_, ours, theirs) => {
    expect(plain(ours())).toEqual(plain(theirs()));
  });

  it('QUALITIES (원본 Q의 sym/ko/iv)', () => {
    const ours = Object.fromEntries(
      Object.entries(theory.QUALITIES).map(([key, info]) => [
        key,
        { sym: info.symbol, ko: info.ko, iv: info.intervals },
      ]),
    );
    expect(plain(ours)).toEqual(plain(original.Q));
  });

  it('INTERVALS (원본 INTS의 s/n/name/tip)', () => {
    const ours = theory.INTERVALS.map((interval) => ({
      s: interval.semitones,
      n: interval.degree,
      name: interval.name,
      tip: interval.tip,
    }));
    expect(plain(ours)).toEqual(plain(original.INTS));
  });

  it('INSTRUMENTS (원본 INSTR의 name/strings)', () => {
    const ours = Object.fromEntries(
      Object.entries(theory.INSTRUMENTS).map(([key, info]) => [
        key,
        { name: info.name, strings: info.strings },
      ]),
    );
    expect(plain(ours)).toEqual(plain(original.INSTR));
  });
});

describe('음', () => {
  it.each(ALL_NOTES.map((n) => [label(n), n] as const))('%s: 이름, 음높이, 이웃 이름', (_, n) => {
    expect(theory.noteName(n)).toBe(original.ns(toOriginal(n)));
    expect(theory.pitchClass(n)).toBe(original.npc(toOriginal(n)));
    const theirEnharmonic = original.enh(toOriginal(n));
    expect(theory.enharmonic(n)).toEqual(
      theirEnharmonic === null ? null : fromOriginal(theirEnharmonic),
    );
    expect(theory.parseNote(theory.noteName(n))).toEqual(
      fromOriginal(original.N(original.ns(toOriginal(n)))),
    );
    expect(theory.hasDoubleAccidental([n])).toBe(original.dbl([toOriginal(n)]));
  });

  it('noteAbove: 모든 음 × 도수 1~13 × 반음 0~23', () => {
    let checked = 0;
    for (const n of ALL_NOTES)
      for (let degree = 1; degree <= 13; degree++)
        for (let semis = 0; semis <= 23; semis++) {
          expect(
            theory.noteAbove(n, degree, semis),
            `${label(n)} ${degree}도 ${semis}반음`,
          ).toEqual(fromOriginal(original.up(toOriginal(n), degree, semis)));
          checked++;
        }
    expect(checked).toBe(35 * 13 * 24);
  });

  it.each(PCS)('음높이 %i: 두 이름 표기, 흰건반 여부, 근음 철자', (pc) => {
    expect(theory.pcPairName(pc)).toBe(original.pair(pc));
    expect(theory.isNaturalPc(pc)).toBe(original.isNat(pc));
    expect(theory.spellRoot(pc, false)).toEqual(fromOriginal(original.spellRoot(pc, false)));
    expect(theory.spellRoot(pc, true)).toEqual(fromOriginal(original.spellRoot(pc, true)));
  });
});

describe('코드', () => {
  it('근음 21개 × 품질 9개: 구성음, 표기, 기호', () => {
    for (const root of SINGLE_ACC_NOTES)
      for (const quality of theory.QUALITY_KEYS) {
        const ours = theory.chordTones(root, quality);
        const theirs = original.chord(toOriginal(root), quality);
        expect(ours, `${label(root)} ${quality}`).toEqual(theirs.map(fromOriginal));
        expect(theory.chordTonesString(ours)).toBe(original.cStr(theirs));
        expect(theory.chordSymbol(root, quality)).toBe(original.sym(toOriginal(root), quality));
        expect(theory.hasDoubleAccidental(ours)).toBe(original.dbl(theirs));
      }
  });

  it.each(theory.QUALITY_KEYS)('%s: 마이너 계열 여부', (quality) => {
    expect(theory.isMinorish(quality)).toBe(original.minorish(quality));
  });

  it.each([...Array(14).keys()])('반음 %i개 음정 찾기', (semitones) => {
    const ours = theory.intervalBySemitones(semitones);
    const theirs = original.intBy(semitones);
    expect(ours === undefined ? undefined : ours.name).toBe(
      theirs === undefined ? undefined : theirs.name,
    );
  });
});

describe('스케일과 키', () => {
  it('근음 21개 × 메이저/내추럴 마이너', () => {
    for (const root of SINGLE_ACC_NOTES)
      for (const semis of [theory.MAJOR, theory.NATURAL_MINOR]) {
        expect(theory.scale(root, semis), label(root)).toEqual(
          original.scale(toOriginal(root), [...semis]).map(fromOriginal),
        );
      }
  });

  it.each([...theory.MAJOR_KEYS])('%s 메이저: 조표, 조표 이름, 다이어토닉, 2-5-1', (key) => {
    const sig = theory.keySignature(key);
    const theirs = original.sigOf(key);
    expect({ type: sig.type, n: sig.count }).toEqual(plain(theirs));
    expect(theory.keySignatureLabel(sig.type, sig.count)).toBe(
      original.sigLabel(theirs.type, theirs.n),
    );
    expect(
      theory.diatonicChords(key).map((chord) => ({
        root: toOriginal(chord.root),
        q: chord.quality,
        sym: chord.symbol,
        rom: chord.roman,
        i: chord.index,
      })),
    ).toEqual(plain(original.diatonic(key)));
    expect(theory.twoFiveOne(key)).toBe(original.tfo(key));
  });

  it.each([...theory.MINOR_KEYS])('%s 마이너: 2-5-1', (key) => {
    expect(theory.twoFiveOneMinor(key)).toBe(original.tfoMin(key));
  });

  it.each([0, 1, 2, 3, 4, 5, 6, 7])('조표 이름: # %i개, ♭ %i개', (n) => {
    for (const sign of ['#', '♭']) {
      expect(theory.keySignatureLabel(sign, n)).toBe(original.sigLabel(sign, n));
    }
  });

  it.each([0, 1, 2, 3, 4, 5, 6])('로마 숫자 기호 %i', (i) => {
    expect(theory.romanSymbol(i)).toBe(original.romSym(i));
  });
});

describe('텐션', () => {
  it('근음 21개 × 텐션 7개', () => {
    for (const root of SINGLE_ACC_NOTES)
      for (const tension of theory.TENSION_KEYS) {
        expect(theory.tensionNote(root, tension), `${label(root)} ${tension}`).toEqual(
          fromOriginal(original.tenNote(toOriginal(root), tension)),
        );
      }
  });
});

describe('지판', () => {
  it.each(['bass', 'guitar'] as const)(
    '%s: 모든 줄 × 프렛 0~12의 음높이와 MIDI, 줄 간격, 기준 음높이',
    (inst) => {
      original.setInst(inst);
      const n = theory.stringsOf(inst).length;
      expect(n).toBe(original.NS());
      for (let str = 0; str < n; str++) {
        for (let fret = 0; fret <= theory.MAX_FRET; fret++) {
          expect(theory.pcAt(inst, str, fret), `${str}줄 ${fret}프렛`).toBe(
            original.pcAt(str, fret),
          );
          expect(theory.midiAt(inst, str, fret)).toBe(original.mAt(str, fret));
        }
        for (let other = 0; other < n; other++) {
          expect(theory.stringGap(inst, str, other)).toBe(original.gap(str, other));
        }
      }
      expect(theory.baseMidi(inst)).toBe(original.baseM());
    },
  );
});
