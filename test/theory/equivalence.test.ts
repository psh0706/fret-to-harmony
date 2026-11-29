/**
 * 원본 동등성 테스트.
 *
 * v0-original 태그의 원본 함수와 src/theory/의 새 함수를 같은 입력으로 실행해
 * 결과가 같은지 본다. 입력은 문제에서 쓰는 범위보다 넓게, 가능한 조합을 모두 넣는다.
 * 이 테스트가 통과하면 "옮기면서 동작이 바뀌지 않았다"는 근거가 된다.
 * 음악 이론으로 맞는지는 golden.test.ts가 따로 본다.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import * as T from '../../src/theory/index.ts';
import { type Original, type OriginalNote, loadOriginal } from '../helpers/original.ts';

let O: Original;
beforeAll(() => {
  O = loadOriginal();
});

const toOriginal = (n: T.Note): OriginalNote => ({ l: n.letter, a: n.acc });
const fromOriginal = (n: OriginalNote): T.Note => ({ letter: n.l, acc: n.a });
const plain = <V>(v: V): V => JSON.parse(JSON.stringify(v)) as V;

/** 글자 7개 × 변화표 −2~+2 = 35개 */
const ALL_NOTES: T.Note[] = [0, 1, 2, 3, 4, 5, 6].flatMap((letter) =>
  [-2, -1, 0, 1, 2].map((acc) => ({ letter, acc })),
);
/** 변화표 하나 이하 = 21개 (코드 근음으로 쓰는 범위) */
const SINGLE_ACC_NOTES = ALL_NOTES.filter((n) => Math.abs(n.acc) <= 1);
const PCS = [...Array(12).keys()];
const label = (n: T.Note) => T.noteName(n);

describe('상수가 원본과 같다', () => {
  it.each([
    ['LETTERS', () => [...T.LETTERS], () => O.LET],
    ['NATURAL_PC', () => [...T.NATURAL_PC], () => O.NAT],
    ['MAJOR', () => [...T.MAJOR], () => O.MAJ],
    ['NATURAL_MINOR', () => [...T.NATURAL_MINOR], () => O.NMIN],
    ['MAJOR_KEYS', () => [...T.MAJOR_KEYS], () => O.MAJ_KEYS],
    ['MINOR_KEYS', () => [...T.MINOR_KEYS], () => O.MIN_KEYS],
    ['SHARP_ORDER', () => [...T.SHARP_ORDER], () => O.ORD_S],
    ['FLAT_ORDER', () => [...T.FLAT_ORDER], () => O.ORD_F],
    ['DIATONIC_QUALITIES', () => [...T.DIATONIC_QUALITIES], () => O.DIA7],
    ['FUNCTIONS', () => [...T.FUNCTIONS], () => O.FUNC],
    ['FUNCTION_KO', () => T.FUNCTION_KO, () => O.FKO],
    ['CHORD_INTERVAL_NAMES', () => T.CHORD_INTERVAL_NAMES, () => O.IVN],
    ['TENSIONS', () => T.TENSIONS, () => O.TEN],
    ['AVAILABLE_TENSIONS', () => T.AVAILABLE_TENSIONS, () => O.AVAIL],
    ['AVOID_NOTES', () => T.AVOID_NOTES, () => O.AVOID],
  ] as const)('%s', (_, ours, theirs) => {
    expect(plain(ours())).toEqual(plain(theirs()));
  });

  it('QUALITIES (원본 Q의 sym/ko/iv)', () => {
    const ours = Object.fromEntries(
      Object.entries(T.QUALITIES).map(([k, v]) => [
        k,
        { sym: v.symbol, ko: v.ko, iv: v.intervals },
      ]),
    );
    expect(plain(ours)).toEqual(plain(O.Q));
  });

  it('INTERVALS (원본 INTS의 s/n/name/tip)', () => {
    const ours = T.INTERVALS.map((x) => ({
      s: x.semitones,
      n: x.degree,
      name: x.name,
      tip: x.tip,
    }));
    expect(plain(ours)).toEqual(plain(O.INTS));
  });

  it('INSTRUMENTS (원본 INSTR의 name/strings)', () => {
    const ours = Object.fromEntries(
      Object.entries(T.INSTRUMENTS).map(([k, v]) => [k, { name: v.name, strings: v.strings }]),
    );
    expect(plain(ours)).toEqual(plain(O.INSTR));
  });
});

describe('음', () => {
  it.each(ALL_NOTES.map((n) => [label(n), n] as const))('%s: 이름, 음높이, 이웃 이름', (_, n) => {
    expect(T.noteName(n)).toBe(O.ns(toOriginal(n)));
    expect(T.pitchClass(n)).toBe(O.npc(toOriginal(n)));
    const e = O.enh(toOriginal(n));
    expect(T.enharmonic(n)).toEqual(e === null ? null : fromOriginal(e));
    expect(T.parseNote(T.noteName(n))).toEqual(fromOriginal(O.N(O.ns(toOriginal(n)))));
    expect(T.hasDoubleAccidental([n])).toBe(O.dbl([toOriginal(n)]));
  });

  it('noteAbove: 모든 음 × 도수 1~13 × 반음 0~23', () => {
    let checked = 0;
    for (const n of ALL_NOTES)
      for (let degree = 1; degree <= 13; degree++)
        for (let semis = 0; semis <= 23; semis++) {
          expect(T.noteAbove(n, degree, semis), `${label(n)} ${degree}도 ${semis}반음`).toEqual(
            fromOriginal(O.up(toOriginal(n), degree, semis)),
          );
          checked++;
        }
    expect(checked).toBe(35 * 13 * 24);
  });

  it.each(PCS)('음높이 %i: 두 이름 표기, 흰건반 여부, 근음 철자', (pc) => {
    expect(T.pcPairName(pc)).toBe(O.pair(pc));
    expect(T.isNaturalPc(pc)).toBe(O.isNat(pc));
    expect(T.spellRoot(pc, false)).toEqual(fromOriginal(O.spellRoot(pc, false)));
    expect(T.spellRoot(pc, true)).toEqual(fromOriginal(O.spellRoot(pc, true)));
  });
});

describe('코드', () => {
  it('근음 21개 × 품질 9개: 구성음, 표기, 기호', () => {
    for (const r of SINGLE_ACC_NOTES)
      for (const q of T.QUALITY_KEYS) {
        const ours = T.chordTones(r, q);
        const theirs = O.chord(toOriginal(r), q);
        expect(ours, `${label(r)} ${q}`).toEqual(theirs.map(fromOriginal));
        expect(T.chordTonesString(ours)).toBe(O.cStr(theirs));
        expect(T.chordSymbol(r, q)).toBe(O.sym(toOriginal(r), q));
        expect(T.hasDoubleAccidental(ours)).toBe(O.dbl(theirs));
      }
  });

  it.each(T.QUALITY_KEYS)('%s: 마이너 계열 여부', (q) => {
    expect(T.isMinorish(q)).toBe(O.minorish(q));
  });

  it.each([...Array(14).keys()])('반음 %i개 음정 찾기', (s) => {
    const ours = T.intervalBySemitones(s);
    const theirs = O.intBy(s);
    expect(ours === undefined ? undefined : ours.name).toBe(
      theirs === undefined ? undefined : theirs.name,
    );
  });
});

describe('스케일과 키', () => {
  it('근음 21개 × 메이저/내추럴 마이너', () => {
    for (const r of SINGLE_ACC_NOTES)
      for (const semis of [T.MAJOR, T.NATURAL_MINOR]) {
        expect(T.scale(r, semis), label(r)).toEqual(
          O.scale(toOriginal(r), [...semis]).map(fromOriginal),
        );
      }
  });

  it.each([...T.MAJOR_KEYS])('%s 메이저: 조표, 조표 이름, 다이어토닉, 2-5-1', (k) => {
    const sig = T.keySignature(k);
    const theirs = O.sigOf(k);
    expect({ type: sig.type, n: sig.count }).toEqual(plain(theirs));
    expect(T.keySignatureLabel(sig.type, sig.count)).toBe(O.sigLabel(theirs.type, theirs.n));
    expect(
      T.diatonicChords(k).map((d) => ({
        root: toOriginal(d.root),
        q: d.quality,
        sym: d.symbol,
        rom: d.roman,
        i: d.index,
      })),
    ).toEqual(plain(O.diatonic(k)));
    expect(T.twoFiveOne(k)).toBe(O.tfo(k));
  });

  it.each([...T.MINOR_KEYS])('%s 마이너: 2-5-1', (k) => {
    expect(T.twoFiveOneMinor(k)).toBe(O.tfoMin(k));
  });

  it.each([0, 1, 2, 3, 4, 5, 6, 7])('조표 이름: # %i개, ♭ %i개', (n) => {
    for (const t of ['#', '♭']) expect(T.keySignatureLabel(t, n)).toBe(O.sigLabel(t, n));
  });

  it.each([0, 1, 2, 3, 4, 5, 6])('로마 숫자 기호 %i', (i) => {
    expect(T.romanSymbol(i)).toBe(O.romSym(i));
  });
});

describe('텐션', () => {
  it('근음 21개 × 텐션 7개', () => {
    for (const r of SINGLE_ACC_NOTES)
      for (const t of T.TENSION_KEYS) {
        expect(T.tensionNote(r, t), `${label(r)} ${t}`).toEqual(
          fromOriginal(O.tenNote(toOriginal(r), t)),
        );
      }
  });
});

describe('지판', () => {
  it.each(['bass', 'guitar'] as const)(
    '%s: 모든 줄 × 프렛 0~12의 음높이와 MIDI, 줄 간격, 기준 음높이',
    (inst) => {
      O.setInst(inst);
      const n = T.stringsOf(inst).length;
      expect(n).toBe(O.NS());
      for (let s = 0; s < n; s++) {
        for (let f = 0; f <= T.MAX_FRET; f++) {
          expect(T.pcAt(inst, s, f), `${s}줄 ${f}프렛`).toBe(O.pcAt(s, f));
          expect(T.midiAt(inst, s, f)).toBe(O.mAt(s, f));
        }
        for (let b = 0; b < n; b++) expect(T.stringGap(inst, s, b)).toBe(O.gap(s, b));
      }
      expect(T.baseMidi(inst)).toBe(O.baseM());
    },
  );
});
