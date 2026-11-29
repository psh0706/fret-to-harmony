/**
 * 월드 4·5: 3화음, 4화음. 원본 spellQ(v2), idQ(v2), boardChordQ, earChordQ.
 */
import * as T from '../../theory/index.ts';
import { bQ, mcQ } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { chordExplain, chordMidis, posList } from '../explain.ts';
import type { BoardQuestion, McQuestion } from '../types.ts';

const ns = T.noteName;
const N = T.parseNote;
const Q = T.QUALITIES;
const sym = T.chordSymbol;
const cStr = T.chordTonesString;

/** 구성음 고르기 */
export function spellQ(
  c: QuizContext,
  types: readonly T.Quality[],
  kindName: string,
): McQuestion | undefined {
  for (let k = 0; k < 80; k++) {
    const q = c.pick(types);
    const r = N(c.pick<string>(T.isMinorish(q) ? T.MINOR_KEYS : T.MAJOR_KEYS));
    const ch = T.chordTones(r, q);
    if (T.hasDoubleAccidental(ch)) continue;
    const why: Record<string, string> = {};
    const otherT = types.filter((x) => x !== q);
    if (types.length <= 2) otherT.push(q === 'maj' ? 'aug' : 'dim');
    const w: string[] = [];
    for (const x of otherT) {
      const cc = T.chordTones(r, x);
      if (T.hasDoubleAccidental(cc)) continue;
      const l = cStr(cc);
      w.push(l);
      const diff = Q[x].intervals
        .map((v, i) => (v[1] !== (Q[q].intervals[i] || [])[1] ? `${v[0]}음` : null))
        .filter((d): d is string => Boolean(d));
      why[l] =
        `그건 <b>${sym(r, x)} (${Q[x].ko})</b>의 구성음이에요. ${diff.length ? diff.join('·') + '이 달라요.' : ''}`;
    }
    const e = T.enharmonic(ch[1]!);
    if (e) {
      const mis = ch.slice();
      mis[1] = e;
      const l = cStr(mis);
      w.unshift(l);
      why[l] =
        `소리는 같지만 3음 이름이 틀렸어요. ${ns(r)}에서 3도 위 글자는 <b>${T.LETTERS[(r.letter + 2) % 7]}</b>라서 ${ns(e)}가 아니라 <b>${ns(ch[1]!)}</b>로 써요.`;
    }
    return mcQ(c, {
      key: `cs${ns(r)}${q}`,
      kind: kindName,
      prompt: `<b>${sym(r, q)}</b> (${ns(r)} ${Q[q].ko}) 코드의 구성음은?`,
      cor: cStr(ch),
      wrong: c.shuffle(w.slice(1)).concat(w.slice(0, 1)),
      why,
      explain: chordExplain(r, q),
      play: chordMidis(c, r, q),
      playMode: 'chord',
    });
  }
  return undefined;
}

/** 구성음 → 코드 종류 */
export function idQ(
  c: QuizContext,
  types: readonly T.Quality[],
  kindName: string,
): McQuestion | undefined {
  for (let k = 0; k < 80; k++) {
    const q = c.pick(types);
    const r = N(c.pick(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'B♭', 'E♭', 'F#']));
    const ch = T.chordTones(r, q);
    if (T.hasDoubleAccidental(ch)) continue;
    const gaps = (x: T.Quality) =>
      Q[x].intervals.map((v, i, a) => v[1] - (i ? a[i - 1]![1] : 0)).join('+');
    const why: Record<string, string> = {};
    types
      .filter((x) => x !== q)
      .forEach((x) => {
        why[`${sym(r, x)} (${Q[x].ko})`] =
          `${Q[x].ko}라면 반음 간격이 <b>${gaps(x)}</b> (${cStr(T.chordTones(r, x))}). 문제의 코드는 <b>${gaps(q)}</b>예요.`;
      });
    return mcQ(c, {
      key: `ci${ns(r)}${q}`,
      kind: kindName,
      prompt: `<b>${cStr(ch)}</b> 는 어떤 코드일까요?`,
      cor: `${sym(r, q)} (${Q[q].ko})`,
      wrong: types.filter((x) => x !== q).map((x) => `${sym(r, x)} (${Q[x].ko})`),
      nWrong: types.length - 1,
      why,
      explain: `<p>${ch
        .map(ns)
        .map((x, i) => (i ? `→ <small>반음 ${gaps(q).split('+')[i - 1]}</small> → ${x}` : x))
        .join(
          ' ',
        )}</p><p>${Q[types[0]!].intervals.length > 2 ? '3화음 부분 + 7음 (근음에서 단7=10, 장7=11, 감7=9)' : '4+3 메이저 · 3+4 마이너 · 3+3 디미니시 · 4+4 오그먼트'}</p>${chordExplain(r, q)}`,
      play: chordMidis(c, r, q),
      playMode: 'chord',
    });
  }
  return undefined;
}

/** 지판에서 코드톤 누르기 */
export function boardChordQ(
  c: QuizContext,
  types: readonly T.Quality[],
  kindName: string,
): BoardQuestion | undefined {
  for (let k = 0; k < 80; k++) {
    const q = c.pick(types);
    const s = c.R(Math.min(c.isGtr() ? 3 : 2, c.NS() - 2));
    const f = 1 + c.R(9);
    const m = c.mAt(s, f);
    const r = T.spellRoot(c.pcAt(s, f), T.isMinorish(q));
    const ch = T.chordTones(r, q);
    if (T.hasDoubleAccidental(ch)) continue;
    const groups = Q[q].intervals.map(([n, x], i) => ({
      cells: c.cells((a, b) => c.mAt(a, b) === m + x),
      label: ns(ch[i + 1]!),
      deg: n,
    }));
    if (groups.some((g) => !g.cells.length)) continue;
    const names = Q[q].intervals.map((x) => x[0] + '음').join('·');
    return bQ({
      key: `bc${s}-${f}-${q}`,
      kind: kindName,
      prompt: `<b>${sym(r, q)}</b>: 근음 위의 <b>${names}</b>을 누르세요 (근음보다 높게, 한 옥타브 안)`,
      marks: [{ s, f, label: ns(r), cls: 'root' }],
      groups,
      explain: `${chordExplain(r, q)}${groups.map((g) => `<p><b>${g.deg}음 ${g.label}</b></p>${posList(c, { s, f }, g.cells)}`).join('')}`,
      play: chordMidis(c, r, q).map((x) => x - c.baseM() - T.pitchClass(r) + m),
      playMode: 'chord',
      answer: groups.map((g) => g.label).join(', '),
    });
  }
  return undefined;
}

const EAR_DESC: Partial<Record<T.Quality, string>> = {
  maj: '밝고 안정된 소리',
  min: '어둡고 차분한 소리',
  maj7: '부드럽고 몽환적인 소리 (7음이 근음 반음 아래)',
  dom7: '끝나지 않은 듯 긴장된 소리 (트라이톤)',
  m7: '마이너의 어두움 + 부드러운 소리',
};

/** 귀로 코드 종류 듣기 */
export function earChordQ(
  c: QuizContext,
  types: readonly T.Quality[],
  kindName: string,
): McQuestion {
  const q = c.pick(types);
  const r = N(c.pick(['C', 'D', 'E', 'F', 'G', 'A', 'B♭']));
  return mcQ(c, {
    key: `ec${c.random()}`,
    kind: kindName,
    prompt: '이 코드의 종류는?',
    cor: Q[q].ko,
    wrong: types.filter((x) => x !== q).map((x) => Q[x].ko),
    nWrong: types.length - 1,
    keepOrder: types.map((x) => Q[x].ko),
    explain: `<p>정답: <b>${sym(r, q)} (${Q[q].ko})</b> — ${EAR_DESC[q] || ''}</p><p>${cStr(T.chordTones(r, q))}</p>`,
    play: chordMidis(c, r, q),
    playMode: 'chord',
    ear: true,
  });
}
