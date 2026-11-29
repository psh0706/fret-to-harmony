/**
 * 골든 표 테스트: 음악 이론으로 맞는지 정답표와 대조한다.
 *
 * equivalence.test.ts는 "원본과 같은가"를, 이 파일은 "음악 이론으로 맞는가"를 본다.
 * 원본에 이론 오류가 있었다면 동등성 테스트는 통과하고 이 테스트가 실패한다.
 *
 * 기대값의 근거:
 * - [SPEC x.y] docs/SPEC.md의 해당 절 (저장소 주인이 정한 표기 기준)
 * - [표준] 조성 음악의 표준 규칙. 음계는 글자를 하나씩 늘어놓고(같은 글자 두 번 금지)
 *   온-온-반-온-온-온-반(메이저)에 맞춰 변화표를 붙인다. 조표 개수는 그 결과를 센 것과 같다.
 * - [튜닝] 표준 튜닝: 베이스 E1 A1 D2 G2, 기타 E2 A2 D3 G3 B3 E4 (MIDI 28.., 40..)
 */
import { describe, expect, it } from 'vitest';
import * as T from '../../src/theory/index.ts';

const n = T.parseNote;
const names = (notes: readonly T.Note[]) => notes.map(T.noteName).join(' ');

describe('음 이름 [SPEC 6.1]', () => {
  it('올림은 #, 내림은 ♭(U+266D)', () => {
    expect(T.noteName({ letter: 0, acc: 1 })).toBe('C#');
    expect(T.noteName({ letter: 6, acc: -1 })).toBe('B♭');
    expect('♭'.codePointAt(0)).toBe(0x266d);
  });

  it.each([
    ['C#', 'D♭'],
    ['D♭', 'C#'],
    ['E', 'F♭'], // 위 글자를 먼저 본다
    ['B', 'C♭'],
    ['F', 'E#'],
    ['C', 'B#'],
  ])('%s의 이웃 이름은 %s', (a, b) => {
    expect(T.noteName(T.enharmonic(n(a))!)).toBe(b);
  });

  it('D, G, A는 변화표 하나로 쓰는 이웃 이름이 없다', () => {
    for (const x of ['D', 'G', 'A']) expect(T.enharmonic(n(x))).toBeNull();
  });

  it('검은건반 자리는 두 이름, 흰건반 자리는 한 이름', () => {
    expect(T.pcPairName(1)).toBe('C#/D♭');
    expect(T.pcPairName(10)).toBe('A#/B♭');
    expect(T.pcPairName(4)).toBe('E');
  });
});

describe('근음 철자 [SPEC 6.2]', () => {
  it.each([
    [1, 'D♭', 'C#'],
    [3, 'E♭', 'E♭'],
    [6, 'F#', 'F#'],
    [8, 'A♭', 'G#'],
    [10, 'B♭', 'B♭'],
  ])('음높이 %i: 메이저 계열 %s, 마이너 계열 %s', (pc, major, minor) => {
    expect(T.noteName(T.spellRoot(pc, false))).toBe(major);
    expect(T.noteName(T.spellRoot(pc, true))).toBe(minor);
  });
});

describe('음정 [SPEC 6.4, 표준]', () => {
  it.each([
    // 같은 음높이라도 도수에 따라 글자가 다르다
    ['C', 3, 3, 'E♭'], // 단3도
    ['C', 4, 6, 'F#'], // 증4도
    ['C', 5, 6, 'G♭'], // 감5도
    ['E', 3, 4, 'G#'], // 장3도: A♭이 아니다
    ['F', 4, 5, 'B♭'], // 완전4도: A#이 아니다
    ['B', 2, 1, 'C'], // 단2도
  ])('%s에서 %i도, 반음 %i개 = %s', (root, degree, semis, expected) => {
    expect(T.noteName(T.noteAbove(n(root), degree, semis))).toBe(expected);
  });

  it('음정 이름표: 반음 1~12', () => {
    expect(T.INTERVALS.map((x) => `${x.semitones}:${x.name}`)).toEqual([
      '1:단2도',
      '2:장2도',
      '3:단3도',
      '4:장3도',
      '5:완전4도',
      '6:증4도',
      '7:완전5도',
      '8:단6도',
      '9:장6도',
      '10:단7도',
      '11:장7도',
      '12:완전8도',
    ]);
  });
});

describe('스케일 [표준]', () => {
  it.each([
    ['C', 'C D E F G A B'],
    ['G', 'G A B C D E F#'],
    ['D', 'D E F# G A B C#'],
    ['F', 'F G A B♭ C D E'],
    ['B♭', 'B♭ C D E♭ F G A'],
    ['F#', 'F# G# A# B C# D# E#'], // 7음은 F가 아니라 E#
    ['D♭', 'D♭ E♭ F G♭ A♭ B♭ C'],
  ])('%s 메이저: %s', (k, expected) => {
    expect(names(T.scale(n(k), T.MAJOR))).toBe(expected);
  });

  it.each([
    ['A', 'A B C D E F G'],
    ['E', 'E F# G A B C D'],
    ['C', 'C D E♭ F G A♭ B♭'],
    ['G#', 'G# A# B C# D# E F#'],
  ])('%s 내추럴 마이너: %s', (k, expected) => {
    expect(names(T.scale(n(k), T.NATURAL_MINOR))).toBe(expected);
  });
});

describe('조표 [표준, SPEC 6.3]', () => {
  it.each([
    ['C', '', 0],
    ['G', '#', 1],
    ['D', '#', 2],
    ['A', '#', 3],
    ['E', '#', 4],
    ['B', '#', 5],
    ['F#', '#', 6],
    ['F', '♭', 1],
    ['B♭', '♭', 2],
    ['E♭', '♭', 3],
    ['A♭', '♭', 4],
    ['D♭', '♭', 5],
  ])('%s 메이저: %s %i개', (k, type, count) => {
    expect(T.keySignature(k)).toEqual({ type, count });
  });

  it('조표 이름은 붙는 순서대로', () => {
    expect(T.keySignatureLabel('#', 3)).toBe('# 3개 (F# C# G#)');
    expect(T.keySignatureLabel('♭', 4)).toBe('♭ 4개 (B♭ E♭ A♭ D♭)');
    expect(T.keySignatureLabel('', 0)).toBe('#/♭ 없음');
  });
});

describe('코드 [SPEC 6.5, 표준]', () => {
  it.each([
    ['E', 'maj', 'E', 'E G# B'],
    ['C', 'min', 'Cm', 'C E♭ G'],
    ['B', 'dim', 'Bdim', 'B D F'],
    ['C', 'aug', 'Caug', 'C E G#'],
    ['C', 'maj7', 'Cmaj7', 'C E G B'],
    ['G', 'dom7', 'G7', 'G B D F'],
    ['D', 'm7', 'Dm7', 'D F A C'],
    ['B', 'm7b5', 'Bm7♭5', 'B D F A'],
    ['C#', 'dim7', 'C#dim7', 'C# E G B♭'],
    ['A♭', 'maj7', 'A♭maj7', 'A♭ C E♭ G'],
  ] as const)('%s %s = %s: %s', (root, q, symbol, tones) => {
    expect(T.chordSymbol(n(root), q)).toBe(symbol);
    expect(names(T.chordTones(n(root), q))).toBe(tones);
  });

  it('구성음 구분자는 앞뒤 공백 있는 en dash', () => {
    expect(T.chordTonesString(T.chordTones(n('C'), 'maj'))).toBe('C – E – G');
  });

  it('Cdim7의 7음은 겹내림(B♭♭)이라 문제에서 제외된다 [SPEC 6.1]', () => {
    const tones = T.chordTones(n('C'), 'dim7');
    expect(names(tones)).toBe('C E♭ G♭ B♭♭');
    expect(T.hasDoubleAccidental(tones)).toBe(true);
  });
});

describe('다이어토닉과 기능 [SPEC 6.6]', () => {
  it('C 메이저 다이어토닉 4화음', () => {
    expect(T.diatonicChords('C').map((d) => d.symbol)).toEqual([
      'Cmaj7',
      'Dm7',
      'Em7',
      'Fmaj7',
      'G7',
      'Am7',
      'Bm7♭5',
    ]);
  });

  it('E♭ 메이저 다이어토닉 4화음', () => {
    expect(T.diatonicChords('E♭').map((d) => d.symbol)).toEqual([
      'E♭maj7',
      'Fm7',
      'Gm7',
      'A♭maj7',
      'B♭7',
      'Cm7',
      'Dm7♭5',
    ]);
  });

  it('로마 숫자와 기능', () => {
    expect(T.diatonicChords('C').map((d) => d.roman)).toEqual([
      'Imaj7',
      'IIm7',
      'IIIm7',
      'IVmaj7',
      'V7',
      'VIm7',
      'VIIm7♭5',
    ]);
    expect(T.FUNCTIONS).toEqual(['T', 'SD', 'T', 'SD', 'D', 'T', 'D']);
  });

  it.each([
    ['C', 'Dm7 – G7 – Cmaj7'],
    ['F', 'Gm7 – C7 – Fmaj7'],
    ['B♭', 'Cm7 – F7 – B♭maj7'],
  ])('%s 메이저 2-5-1: %s', (k, expected) => {
    expect(T.twoFiveOne(k)).toBe(expected);
  });

  it.each([
    ['A', 'Bm7♭5 – E7 – Am7'],
    ['C', 'Dm7♭5 – G7 – Cm7'],
    ['E', 'F#m7♭5 – B7 – Em7'],
  ])('%s 마이너 2-5-1: %s', (k, expected) => {
    expect(T.twoFiveOneMinor(k)).toBe(expected);
  });
});

describe('텐션 [SPEC 6.7, 표준]', () => {
  it.each([
    ['C', '9', 'D'],
    ['C', '♭9', 'D♭'],
    ['C', '#9', 'D#'],
    ['C', '11', 'F'],
    ['C', '#11', 'F#'],
    ['C', '13', 'A'],
    ['C', '♭13', 'A♭'],
    ['F', '♭9', 'G♭'],
    ['F', '#11', 'B'],
    ['F', '♭13', 'D♭'],
    ['E', '#9', 'F##'], // 겹올림: 문제에서 제외되는 경우
  ] as const)('%s의 %s = %s', (root, t, expected) => {
    expect(T.noteName(T.tensionNote(n(root), t))).toBe(expected);
  });

  it('코드별 사용 가능한 텐션과 어보이드 노트', () => {
    expect(T.AVAILABLE_TENSIONS).toEqual({
      maj7: ['9', '#11', '13'],
      m7: ['9', '11'],
      dom7: ['9', '13', '♭9', '#9', '#11', '♭13'],
    });
    expect(T.AVOID_NOTES).toEqual({ maj7: ['11'], dom7: ['11'] });
  });
});

describe('지판 [튜닝, SPEC 2]', () => {
  it('개방현 음 이름', () => {
    expect(T.stringsOf('bass').map((s) => s.name)).toEqual(['E', 'A', 'D', 'G']);
    expect(T.stringsOf('guitar').map((s) => s.name)).toEqual(['E', 'A', 'D', 'G', 'B', 'e']);
  });

  it('5프렛 = 얇은 쪽 옆 줄 개방현 (기타 G줄만 4프렛)', () => {
    for (const inst of ['bass', 'guitar'] as const) {
      const ss = T.stringsOf(inst);
      for (let s = 0; s < ss.length - 1; s++) {
        const fret = inst === 'guitar' && ss[s]!.name === 'G' ? 4 : 5;
        expect(T.pcAt(inst, s, fret), `${inst} ${ss[s]!.name}줄`).toBe(ss[s + 1]!.pc);
      }
    }
  });

  it('12프렛 = 개방현 한 옥타브 위', () => {
    for (const inst of ['bass', 'guitar'] as const)
      T.stringsOf(inst).forEach((st, s) => {
        expect(T.midiAt(inst, s, 12)).toBe(st.midi + 12);
      });
  });

  it('줄 사이 간격: 완전4도(5), 기타 G→B만 장3도(4)', () => {
    expect([0, 1, 2].map((s) => T.stringGap('bass', s, s + 1))).toEqual([5, 5, 5]);
    expect([0, 1, 2, 3, 4].map((s) => T.stringGap('guitar', s, s + 1))).toEqual([5, 5, 5, 4, 5]);
  });

  it('줄 번호: 가장 얇은 줄이 1번', () => {
    expect(T.stringsOf('guitar').map((s) => s.number)).toEqual([6, 5, 4, 3, 2, 1]);
  });

  it('지판 칸은 프렛 0~12', () => {
    expect(T.cells('bass', () => true)).toHaveLength(4 * 13);
    expect(T.cells('guitar', () => true)).toHaveLength(6 * 13);
  });
});
