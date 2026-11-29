/**
 * 월드 1: 지판. 원본 qName(v2), g11~g17.
 */
import * as T from '../../theory/index.ts';
import { bQ, mcQ } from '../builders.ts';
import { type QuizContext, sg } from '../context.ts';
import { explainPos } from '../explain.ts';
import type { BoardQuestion, Group, Mark, McQuestion, Question } from '../types.ts';

const SH = T.SHARP_NAMES;
const FL = T.FLAT_NAMES;
const LET = T.LETTERS;
const NAT = T.NATURAL_PC as readonly number[];
const pair = T.pcPairName;
const isNat = T.isNaturalPc;

export type NameMode = 'letters' | 'std' | 'trap';

/** "이 자리의 음 이름은?" letters: 자연음 글자만, trap: 틀리기 쉬운 이름을 보기에 넣음 */
export function qName(c: QuizContext, s: number, f: number, mode: NameMode): McQuestion {
  const pc = c.pcAt(s, f);
  const cor = pair(pc);
  let w: string[] = [];
  if (mode === 'letters') {
    const li = NAT.indexOf(pc);
    w = c.shuffle([LET[(li + 1) % 7]!, LET[(li + 6) % 7]!, LET[(li + 2) % 7]!, LET[(li + 5) % 7]!]);
  } else if (!isNat(pc)) {
    const lo = NAT.indexOf((pc + 11) % 12);
    const hi = NAT.indexOf((pc + 1) % 12);
    const w1 = `${LET[(lo + 6) % 7]}#/${FL[pc]}`;
    const w2 = `${SH[pc]}/${LET[(hi + 1) % 7]}♭`;
    const nb = c.shuffle([pair((pc + 2) % 12), pair((pc + 10) % 12)]);
    w = mode === 'trap' ? [w1, w2, nb[0]!] : c.shuffle([w1, nb[0]!, nb[1]!]);
  } else {
    const alias = ({ 11: 'C♭', 0: 'B#', 4: 'F♭', 5: 'E#' } as Record<number, string>)[pc];
    const nb = c.shuffle([
      pair((pc + 1) % 12),
      pair((pc + 11) % 12),
      pair((pc + 2) % 12),
      pair((pc + 10) % 12),
    ]);
    w = mode === 'trap' && alias ? [alias, nb[0]!, nb[1]!] : nb;
  }
  const why = (l: string): string => {
    const p = [...Array(12).keys()].find((x) => pair(x) === l || SH[x] === l);
    if (p !== undefined) {
      const fr = c.cells((a, b) => a === s && c.pcAt(a, b) === p).map((x) => x.f);
      const nf = fr.reduce((b, x) => (Math.abs(x - f) < Math.abs(b - f) ? x : b), fr[0]!);
      const d = f - nf;
      return `${l}는 ${c.sName(s)} <b>${nf}프렛</b>에 있어요. 문제의 ${f}프렛보다 ${Math.abs(d)}프렛 ${d > 0 ? '아래' : '위'}예요.`;
    }
    if (['C♭', 'B#', 'F♭', 'E#'].includes(l))
      return `${l}는 이론상 같은 높이지만, B-C·E-F 사이에는 반음이 없어서 지판에서는 자연음 이름 <b>${cor}</b>로 불러요.`;
    const [a, b] = l.split('/');
    return `${a}와 ${b}는 같은 음이 아니에요. #과 ♭ 이름의 글자는 알파벳 바로 옆이어야 해요. 이 자리는 <b>${cor}</b>.`;
  };
  return mcQ(c, {
    key: `n${s}-${f}`,
    kind: '위치 → 음 이름',
    prompt: `<b>${c.sName(s)} ${f}프렛</b>은 무슨 음일까요?`,
    marks: [{ s, f, label: '?', cls: 'q' }],
    cor,
    wrong: w,
    why,
    explain: explainPos(c, s, f),
    play: [c.mAt(s, f)],
    miss: { s, f },
    recap: `${c.sName(s)} ${f}프렛`,
  });
}

/** 1-1 개방현과 자연음 */
export function g11(c: QuizContext): Question {
  const s = c.R(c.NS());
  const fr: number[] = [];
  for (let f = 0; f <= 7; f++) if (isNat(c.pcAt(s, f))) fr.push(f);
  return qName(c, s, c.pick(fr), 'letters');
}

/** 1-2 기준 프렛 */
export function g12(c: QuizContext): Question {
  return qName(c, c.R(c.NS()), c.pick([0, 5, 7, 10, 12, 5, 7, 10]), 'std');
}

/** 1-3 #/♭ 이름 */
export function g13(c: QuizContext): Question {
  const s = c.R(c.NS());
  const fr: number[] = [];
  for (let f = 1; f <= 11; f++) {
    const p = c.pcAt(s, f);
    if (!isNat(p) || [0, 4, 5, 11].includes(p)) fr.push(f);
  }
  return qName(c, s, c.pick(fr), 'trap');
}

/** 1-4 음 이름 → 위치 */
export function g14(c: QuizContext): BoardQuestion {
  const s = c.R(c.NS());
  const pc = c.R(12);
  const t = c.cells((a, f) => a === s && c.pcAt(a, f) === pc);
  return bQ({
    key: `p${s}-${pc}`,
    kind: '음 이름 → 위치',
    prompt: `<b>${c.sName(s)}</b>에서 <b>${pair(pc)}</b> 위치를 누르세요`,
    rowHi: s,
    groups: [{ cells: t, label: SH[pc]! }],
    explain: explainPos(c, s, t[0]!.f),
    miss: { s, f: t[0]!.f },
    answer: `${c.sName(s)} ${t.map((x) => x.f).join(' 또는 ')}프렛`,
  });
}

/** 1-5 옥타브 */
export function g15(c: QuizContext): BoardQuestion | undefined {
  for (let k = 0; k < 80; k++) {
    const s = c.R(c.NS() - 2);
    const f = c.R(11);
    const m = c.mAt(s, f);
    const g = c.gap(s, s + 2);
    const df = 12 - g;
    if (f + df > 12) continue;
    const t = c.cells((a, b) => c.mAt(a, b) === m + 12);
    if (!t.length) continue;
    const pc = c.pcAt(s, f);
    let ex = `<p><b>얇은 쪽 두 줄, ${sg(df)}프렛</b> → ${c.sName(s + 2)} ${f + df}프렛</p>`;
    ex +=
      df === 3
        ? `<p>기타는 B줄을 넘어가면 1프렛 더 가요 (G→B 줄 간격이 반음 4개라서). 그래서 "두 줄, 세 칸".</p>`
        : `<p>"두 줄, 두 칸". +5는 같은 높이 음이지 옥타브가 아니에요.</p>`;
    const others = t.filter((x) => !(x.s === s + 2 && x.f === f + df));
    if (others.length)
      ex += `<p>같은 높이의 다른 자리: ${others.map((x) => `${c.sName(x.s)} ${x.f}프렛`).join(', ')}</p>`;
    return bQ({
      key: `o${s}-${f}`,
      kind: '옥타브',
      prompt: `<b>${c.sName(s)} ${f}프렛 (${pair(pc)})</b>의 한 옥타브 위를 누르세요`,
      marks: [{ s, f, label: SH[pc]!, cls: 'root' }],
      groups: [{ cells: t, label: SH[pc]! }],
      explain: ex,
      play: [m, m + 12],
      answer: `${c.sName(s + 2)} ${f + df}프렛`,
    });
  }
  return undefined;
}

/** 1-6 모든 줄에서 찾기 */
export function g16(c: QuizContext): BoardQuestion {
  const pc = c.R(12);
  const groups: Group[] = [];
  for (let s = 0; s < c.NS(); s++)
    groups.push({ cells: c.cells((a, f) => a === s && c.pcAt(a, f) === pc), label: SH[pc]! });
  const anchor = c.random() < 0.5;
  const marks: Mark[] = [];
  let gs = groups;
  if (anchor) {
    const first = groups[0]!.cells[0]!;
    marks.push({ ...first, label: SH[pc]!, cls: 'root' });
    gs = groups.slice(1);
  }
  const fs = groups.map((g) => g.cells[0]!.f);
  const lines = [`${c.sName(0)} ${fs[0]}프렛`];
  for (let s = 1; s < c.NS(); s++) {
    const g = c.gap(s - 1, s);
    const raw = fs[s - 1]! - g;
    lines.push(
      `${c.sName(s)} ${fs[s]}프렛 <small>(${fs[s - 1]} − ${g}${raw < 0 ? ' + 12' : ''})</small>`,
    );
  }
  let ex = `<p>얇은 쪽으로 한 줄 갈 때마다 <b>−5프렛</b>${c.isGtr() ? ' (G→B줄은 −4)' : ''}, 0보다 작아지면 +12.</p><p class="path">${lines.join('<br>')}</p>`;
  if (!c.isGtr()) ex += `<p>네 점 묶음: E줄 X → A줄 X−5 / D줄 X+2 / G줄 X−3</p>`;
  return bQ({
    key: `a${pc}-${anchor}`,
    kind: '모든 줄에서 찾기',
    prompt: `<b>${pair(pc)}</b> — 모든 줄에서 하나씩 누르세요 (0~12프렛)`,
    marks,
    groups: gs,
    explain: ex,
    answer: groups.map((_, i) => `${c.sName(i)} ${fs[i]}`).join(' / '),
  });
}

/** 1-7 지판 마스터: 앞 단계 문제를 섞어서 */
export function g17(c: QuizContext): Question | undefined {
  const std = () => qName(c, c.R(c.NS()), c.R(13), 'std');
  return c.pick<() => Question | undefined>([
    std,
    () => g13(c),
    () => g14(c),
    () => g15(c),
    () => g16(c),
    std,
  ])();
}
