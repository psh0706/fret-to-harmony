/**
 * 풀이 설명에 쓰는 HTML 조각.
 *
 * 원본의 why5, why7, nameNote, explainPos, crossB, rel, SHAPE, shapeTip, posList,
 * scLine, scMidis, chordExplain, chordMidis, diaTable, funcTable, sigOfLabel,
 * keyOfSigLabel, sigCheck, EARI. 이름을 그대로 둔다.
 */
import * as T from '../theory/index.ts';
import { type QuizContext, sg } from './context.ts';

const SH = T.SHARP_NAMES;
const FL = T.FLAT_NAMES;

export function why5(c: QuizContext, s: number): string {
  if (s === c.NS() - 1)
    return `${c.sName(s)} 5프렛은 ${SH[c.pcAt(s, 5)]}. 얇은 쪽 옆 줄이 없어서 따로 기억해요.`;
  const g = c.gap(s, s + 1);
  return g === 5
    ? `5프렛 = 얇은 쪽 옆 ${c.sName(s + 1)} 개방현과 같은 음 (튜닝할 때 짚는 프렛)`
    : `G→B 줄 간격은 반음 ${g}개라서 ${c.sName(s)} 5프렛은 ${SH[c.pcAt(s, 5)]}. B줄 개방현과 같은 음은 4프렛이에요.`;
}

export function why7(c: QuizContext, s: number): string {
  if (s === 0)
    return `${c.sName(s)} 7프렛은 ${SH[c.pcAt(s, 7)]}. 굵은 쪽 옆 줄이 없어서 따로 기억해요 (6프렛 아님!).`;
  const g = c.gap(s - 1, s);
  return g === 5
    ? `7프렛 = 굵은 쪽 옆 ${c.sName(s - 1)} 개방현과 같은 음 (옥타브 위)`
    : `B줄은 G줄과 간격이 달라서 7프렛 = ${SH[c.pcAt(s, 7)]} (G는 8프렛).`;
}

export function nameNote(pc: number): string {
  if (!T.isNaturalPc(pc))
    return `<p>#은 아래 글자 <b>${SH[pc]![0]}</b>에 붙여 <b>${SH[pc]}</b>, ♭은 위 글자 <b>${FL[pc]![0]}</b>에 붙여 <b>${FL[pc]}</b>. 두 이름의 글자는 항상 알파벳 바로 옆이에요.</p>`;
  if (pc === 11 || pc === 4)
    return `<p>${SH[pc]}와 ${SH[(pc + 1) % 12]} 사이에는 반음이 없어요. 이 음은 그냥 <b>${SH[pc]}</b>로 불러요.</p>`;
  if (pc === 0 || pc === 5)
    return `<p>${SH[(pc + 11) % 12]}와 ${SH[pc]} 사이에는 반음이 없어요. 이 음은 그냥 <b>${SH[pc]}</b>로 불러요.</p>`;
  return '';
}

export function explainPos(c: QuizContext, s: number, f: number): string {
  const refs = [0, 5, 7, 10, 12];
  let r = 0;
  for (const x of refs) if (Math.abs(x - f) < Math.abs(r - f)) r = x;
  const rp = c.pcAt(s, r);
  const pc = c.pcAt(s, f);
  const why: Record<number, string> = {
    0: '개방현',
    5: why5(c, s),
    7: why7(c, s),
    10: '10프렛 = 개방현에서 온음(2프렛) 아래',
    12: '12프렛 = 개방현과 같은 음 (한 옥타브 위)',
  };
  let h = `<p><b>기준점: ${c.sName(s)} ${r}프렛 = ${SH[rp]}</b><br>${why[r]}</p>`;
  if (r !== f) {
    const st = f > r ? 1 : -1;
    const p: string[] = [];
    for (let x = r; x !== f + st; x += st) {
      const q = c.pcAt(s, x);
      p.push(`${T.isNaturalPc(q) ? SH[q] : st > 0 ? SH[q] : FL[q]}<small>${x}</small>`);
    }
    h += `<p class="path">${p.join(' → ')}</p>`;
  }
  return h + nameNote(pc);
}

/** 두 줄 사이에 G→B(반음 4개) 간격이 끼어 있는지 */
export function crossB(c: QuizContext, a: number, b: number): boolean {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  for (let i = lo; i < hi; i++) if (c.gap(i, i + 1) === 4) return true;
  return false;
}

export function rel(c: QuizContext, s: number, f: number, cell: T.Cell): string {
  const ds = cell.s - s;
  const df = cell.f - f;
  const side = ds === 0 ? '같은 줄' : ds > 0 ? `얇은 쪽 ${ds}줄` : `굵은 쪽 ${-ds}줄`;
  return `${side}, ${sg(df)}프렛${crossB(c, s, cell.s) ? ' <small>(B줄을 넘어서 1칸 차이)</small>' : ''}`;
}

export const SHAPE: Readonly<Record<number, string>> = {
  1: '단2도: 같은 줄 +1',
  2: '장2도: 같은 줄 +2',
  3: '단3도: 같은 줄 +3, 또는 얇은 쪽 한 줄 −2',
  4: '장3도: 얇은 쪽 한 줄 −1',
  5: '완전4도: 얇은 쪽 한 줄, 같은 프렛',
  6: '트라이톤: 얇은 쪽 한 줄 +1',
  7: '완전5도: 얇은 쪽 한 줄 +2',
  8: '단6도: 얇은 쪽 한 줄 +3',
  9: '장6도: 얇은 쪽 두 줄 −1',
  10: '단7도: 얇은 쪽 두 줄, 같은 프렛',
  11: '장7도: 얇은 쪽 두 줄 +1',
  12: '옥타브: 얇은 쪽 두 줄 +2 ("두 줄, 두 칸")',
};

export const shapeTip = (c: QuizContext, s: number): string =>
  `<p>모양: <b>${SHAPE[s]}</b>${c.isGtr() ? ' <small>(기타는 G→B줄을 넘으면 1프렛 더)</small>' : ''}</p>`;

export const posList = (c: QuizContext, r: T.Cell, t: readonly T.Cell[]): string =>
  `<ul>${t.map((x) => `<li>${c.sName(x.s)} ${x.f}프렛 · ${rel(c, r.s, r.f, x)}</li>`).join('')}</ul>`;

export const scLine = (sc: readonly T.Note[], extra?: string): string =>
  `<p class="path">${sc.map((n, i) => `${T.noteName(n)}<small>${i + 1}</small>`).join(' → ')}</p>${extra || ''}`;

/** 스케일 재생: 근음부터 7음 + 옥타브 위 근음 */
export const scMidis = (c: QuizContext, r: T.Note, semis: readonly number[]): number[] => {
  const b = c.baseM() + T.pitchClass(r);
  return [...semis.map((x) => b + x), b + 12];
};

export const chordMidis = (c: QuizContext, r: T.Note, q: T.Quality): number[] => {
  const b = c.baseM() + T.pitchClass(r);
  return [b, ...T.QUALITIES[q].intervals.map((x) => b + x[1])];
};

export function chordExplain(r: T.Note, q: T.Quality): string {
  const ch = T.chordTones(r, q);
  const iv = T.QUALITIES[q].intervals;
  const items = iv
    .map(
      ([n, s], i) =>
        `<li>${n}음 ${T.noteName(ch[i + 1]!)} — 근음에서 ${T.CHORD_INTERVAL_NAMES[`${n}-${s}`]} (반음 ${s})</li>`,
    )
    .join('');
  const skip = [0, 1, 2, 3, 4, 5, 6]
    .slice(0, iv.length * 2 + 1)
    .map((i) =>
      i % 2
        ? `<span class="muted">(${T.LETTERS[(r.letter + i) % 7]})</span>`
        : `<b>${T.LETTERS[(r.letter + i) % 7]}</b>`,
    )
    .join(' ');
  return `<p><b>${T.chordSymbol(r, q)} = ${T.chordTonesString(ch)}</b></p><ul>${items}</ul><p>글자 건너뛰기: ${skip} → 글자는 고정, #/♭은 반음 수에 맞춰요.</p>`;
}

export function diaTable(k: string): string {
  const D = T.diatonicChords(k);
  return `<div class="tbl"><table><tr>${D.map((d) => `<th>${d.roman}</th>`).join('')}</tr><tr>${D.map((d) => `<td>${d.symbol}</td>`).join('')}</tr></table></div>`;
}

export function funcTable(k: string): string {
  const D = T.diatonicChords(k);
  const syms = (ix: number[]) => ix.map((i) => D[i]!.symbol).join(', ');
  return `<div class="tbl"><table><tr><th>토닉 (T)</th><th>서브도미넌트 (SD)</th><th>도미넌트 (D)</th></tr><tr><td>${syms([0, 2, 5])}</td><td>${syms([1, 3])}</td><td>${syms([4, 6])}</td></tr></table></div>`;
}

export const sigOfLabel = (k: string): string => {
  const g = T.keySignature(k);
  return T.keySignatureLabel(g.type, g.count);
};

export const keyOfSigLabel = (l: string): string | undefined =>
  T.MAJOR_KEYS.find((x) => sigOfLabel(x) === l);

export function sigCheck(k: string): string {
  const g = T.keySignature(k);
  if (!g.count) return `<p>C 메이저는 자연음만 써서 조표가 없어요.</p>`;
  if (g.type === '#') {
    const last = `${T.SHARP_ORDER[g.count - 1]}#`;
    const k2 = T.noteName(T.noteAbove(T.parseNote(last), 2, 1));
    return `<p>공식: 마지막 # <b>${last}</b>의 반음 위 = <b>${k2}</b> → ${k2} 메이저</p>`;
  }
  if (g.count === 1) return `<p>공식: ♭ 1개(B♭)는 예외로 <b>F 메이저</b>. 이것만 따로 외워요.</p>`;
  return `<p>공식: ♭ ${g.count}개 중 끝에서 두 번째 ♭ = <b>${T.FLAT_ORDER[g.count - 2]}♭</b> → ${T.FLAT_ORDER[g.count - 2]}♭ 메이저</p>`;
}

/** 귀로 듣는 음정의 느낌 */
export const EARI: Readonly<Record<number, string>> = {
  3: '단3도: 어둡고 쓸쓸한 느낌',
  4: '장3도: 밝고 따뜻한 느낌',
  5: '완전4도: 위로 떠오르는, 아직 덜 끝난 느낌',
  7: '완전5도: 비어 있고 단단한 느낌 (파워코드)',
  12: '옥타브: 같은 음이 높아진 느낌',
};
