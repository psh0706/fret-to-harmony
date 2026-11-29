/**
 * 월드 6: 다이어토닉, 월드 7: 기능, 월드 8: 2-5-1.
 * 원본 g62(v2), g63(v2), g64, g72(v2), g73, g74, g82, g83, g84, g85.
 */
import * as T from '../../theory/index.ts';
import { bQ, mcQ } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { chordMidis, diaTable, funcTable, scLine } from '../explain.ts';
import type { BoardQuestion, McQuestion } from '../types.ts';

const ns = T.noteName;
const N = T.parseNote;
const Q = T.QUALITIES;
const sym = T.chordSymbol;
const cStr = T.chordTonesString;
const ROM = T.ROMAN;
const FKO = T.FUNCTION_KO;
const FUNC = T.FUNCTIONS;
const MAJ_KEYS: readonly string[] = T.MAJOR_KEYS;
const MIN_KEYS: readonly string[] = T.MINOR_KEYS;
const SEVENTHS: readonly T.Quality[] = ['maj7', 'm7', 'dom7', 'm7b5'];

/** 6-2 키 → 코드 */
export function g62(c: QuizContext): McQuestion {
  const k = c.pick(MAJ_KEYS);
  const D = T.diatonicChords(k);
  const i = c.R(7);
  const d = D[i]!;
  const alt = SEVENTHS.filter((x) => x !== d.quality).map((x) => sym(d.root, x));
  const why = (l: string): string => {
    const o = D.find((x) => x.symbol === l);
    return o
      ? `${l}는 ${k} 키의 <b>${o.roman}</b> 코드예요. ${ROM[i]}는 스케일 ${i + 1}음 ${ns(d.root)} 위의 코드.`
      : `근음 ${ns(d.root)}는 맞았어요. ${ROM[i]} 자리의 품질은 <b>${Q[d.quality].symbol || '메이저'}</b>라서 ${d.symbol}.`;
  };
  return mcQ(c, {
    key: `dg${k}${i}`,
    kind: '다이어토닉',
    prompt: `<b>${k} 메이저 키</b>의 <b>${ROM[i]}</b> 코드는?`,
    cor: d.symbol,
    wrong: [...c.shuffle(alt).slice(0, 2), D[(i + 1) % 7]!.symbol],
    why,
    explain: `<p>${k} 스케일의 ${i + 1}음 = <b>${ns(d.root)}</b>, ${ROM[i]} 자리 품질 = <b>${Q[d.quality].symbol}</b> → ${d.symbol}</p>${diaTable(k)}<p>품질 순서는 어느 키든 같아요: maj7 · m7 · m7 · maj7 · 7 · m7 · m7♭5</p>`,
    play: chordMidis(c, d.root, d.quality),
    playMode: 'chord',
  });
}

/** 6-3 코드 → 몇 도 */
export function g63(c: QuizContext): McQuestion {
  const k = c.pick(MAJ_KEYS);
  const D = T.diatonicChords(k);
  const i = c.R(7);
  const d = D[i]!;
  const why = (l: string): string => {
    const o = D.find((x) => x.roman === l)!;
    return `${l}는 ${k} 키에서 <b>${o.symbol}</b>예요.`;
  };
  return mcQ(c, {
    key: `dr${k}${i}`,
    kind: '다이어토닉',
    prompt: `<b>${k} 메이저 키</b>에서 <b>${d.symbol}</b>는 몇 도 코드?`,
    cor: d.roman,
    wrong: c.shuffle(D.filter((_, j) => j !== i).map((x) => x.roman)),
    why,
    explain: `<p>${k} 스케일에서 ${ns(d.root)}는 <b>${i + 1}번째 음</b> → ${ROM[i]}</p>${scLine(T.scale(N(k), T.MAJOR))}${diaTable(k)}`,
    play: chordMidis(c, d.root, d.quality),
    playMode: 'chord',
  });
}

/** 6-4 다이어토닉이 아닌 코드 */
export function g64(c: QuizContext): McQuestion | undefined {
  for (let t = 0; t < 40; t++) {
    const k = c.pick(MAJ_KEYS);
    const D = T.diatonicChords(k);
    const pickd = c.shuffle(D).slice(0, 4);
    const tgt = pickd[0]!;
    const q2 = c.pick(SEVENTHS.filter((x) => x !== tgt.quality));
    const bad = T.chordTones(tgt.root, q2);
    if (T.hasDoubleAccidental(bad)) continue;
    const cor = sym(tgt.root, q2);
    return mcQ(c, {
      key: `dn${k}${cor}`,
      kind: '다이어토닉',
      prompt: `<b>${k} 메이저 키</b>의 다이어토닉 코드가 <b>아닌</b> 것은?`,
      cor,
      wrong: pickd.slice(1).map((x) => x.symbol),
      explain: `${diaTable(k)}<p>${ns(tgt.root)} 자리는 <b>${tgt.symbol}</b> (${tgt.roman})여야 해요. ${cor}는 ${k} 스케일에 없는 음이 들어가요.</p>`,
    });
  }
  return undefined;
}

/** 7-2 코드 → 기능 */
export function g72(c: QuizContext): McQuestion {
  const k = c.pick(MAJ_KEYS);
  const D = T.diatonicChords(k);
  const i = c.R(7);
  const d = D[i]!;
  const mem: Record<T.HarmonicFunction, number[]> = { T: [0, 2, 5], SD: [1, 3], D: [4, 6] };
  const why = (l: string): string => {
    const f = (Object.keys(FKO) as T.HarmonicFunction[]).find((x) => FKO[x] === l)!;
    return `${l} 그룹은 ${mem[f].map((j) => `${D[j]!.symbol}(${D[j]!.roman})`).join(', ')}. ${d.symbol}는 ${d.roman}라서 <b>${FKO[FUNC[i]!]}</b>.`;
  };
  return mcQ(c, {
    key: `fn${k}${i}`,
    kind: '코드 기능',
    prompt: `<b>${k} 메이저 키</b>에서 <b>${d.symbol}</b> (${d.roman})의 기능은?`,
    cor: FKO[FUNC[i]!],
    wrong: Object.values(FKO),
    nWrong: 2,
    keepOrder: Object.values(FKO),
    why,
    explain: `<p>${d.symbol}는 ${k} 키의 <b>${d.roman}</b> → ${FKO[FUNC[i]!]}</p>${funcTable(k)}<p>T = I·III·VI (안정) / SD = II·IV (출발) / D = V·VII (긴장)</p>`,
    play: chordMidis(c, d.root, d.quality),
    playMode: 'chord',
  });
}

/** 7-3 대리 코드 */
export function g73(c: QuizContext): McQuestion {
  const k = c.pick(MAJ_KEYS);
  const D = T.diatonicChords(k);
  const groups: Record<T.HarmonicFunction, number[]> = { T: [0, 2, 5], SD: [1, 3], D: [4, 6] };
  const fk = c.pick<T.HarmonicFunction>(['T', 'T', 'SD', 'D']);
  const mem = c.shuffle(groups[fk]);
  const a = D[mem[0]!]!;
  const b = D[mem[1]!]!;
  const others = c
    .shuffle([0, 1, 2, 3, 4, 5, 6].filter((i) => FUNC[i] !== fk))
    .slice(0, 3)
    .map((i) => D[i]!.symbol);
  return mcQ(c, {
    key: `sb${k}${a.symbol}`,
    kind: '대리 코드',
    prompt: `<b>${k} 메이저 키</b>에서 <b>${a.symbol}</b>와 같은 기능(${FKO[fk]})의 코드는?`,
    cor: b.symbol,
    wrong: others,
    explain: `${funcTable(k)}<p>${a.symbol} = ${cStr(T.chordTones(a.root, a.quality))}<br>${b.symbol} = ${cStr(T.chordTones(b.root, b.quality))}<br>같은 기능의 코드는 구성음을 많이 공유해서 서로 바꿔 쓸 수 있어요.</p>`,
  });
}

/** 7-4 트라이톤과 해결 */
export function g74(c: QuizContext): McQuestion {
  const k = c.pick(MAJ_KEYS);
  const sc = T.scale(N(k), T.MAJOR);
  const V = sc[4]!;
  const t3 = sc[6]!;
  const t7 = sc[3]!;
  const v7 = sym(V, 'dom7');
  const n = (i: number) => ns(sc[i]!);
  if (c.random() < 0.5)
    return mcQ(c, {
      key: `tt${k}`,
      kind: '트라이톤',
      prompt: `<b>${v7}</b>의 트라이톤(3음과 7음)은?`,
      cor: `${ns(t3)} – ${ns(t7)}`,
      wrong: [`${ns(V)} – ${n(1)}`, `${ns(t3)} – ${n(1)}`, `${n(1)} – ${ns(t7)}`],
      explain: `<p>${v7} = ${cStr(T.chordTones(V, 'dom7'))}</p><p>3음 ${ns(t3)}와 7음 ${ns(t7)} 사이는 반음 6개(트라이톤). 이 불안함이 도미넌트의 긴장이에요.</p>`,
      play: chordMidis(c, V, 'dom7'),
      playMode: 'chord',
    });
  return mcQ(c, {
    key: `tr${k}`,
    kind: '트라이톤 해결',
    prompt: `<b>${v7} → ${k}</b>에서 트라이톤 ${ns(t3)}, ${ns(t7)}는 어디로 갈까요?`,
    cor: `${ns(t3)}→${n(0)} (반음 위), ${ns(t7)}→${n(2)} (반음 아래)`,
    wrong: [
      `${ns(t3)}→${n(5)}, ${ns(t7)}→${n(4)}`,
      `${ns(t3)}→${n(0)}, ${ns(t7)}→${n(0)}`,
      `${ns(t3)}→${n(1)}, ${ns(t7)}→${n(5)}`,
    ],
    explain: `<p>3음(이끈음)은 반음 위 으뜸음으로, 7음은 반음 아래 토닉 코드의 3음으로. 두 음이 반음씩 좁혀지며 풀려요.</p>`,
  });
}

/** 8-2 키 → 2-5-1 */
export function g82(c: QuizContext): McQuestion {
  const k = c.pick(MAJ_KEYS);
  const sc = T.scale(N(k), T.MAJOR);
  const k4 = ns(sc[3]!);
  const prog = (a: T.Quality, b: T.Quality, x: T.Quality, first = sc[1]!) =>
    [sym(first, a), sym(sc[4]!, b), sym(sc[0]!, x)].join(' – ');
  return mcQ(c, {
    key: `t${k}`,
    kind: '2-5-1',
    prompt: `<b>${k} 메이저 키</b>의 2-5-1은?`,
    cor: T.twoFiveOne(k),
    wrong: [
      prog('dom7', 'dom7', 'maj7'),
      prog('m7', 'm7', 'maj7'),
      MAJ_KEYS.includes(k4) ? T.twoFiveOne(k4) : prog('maj7', 'dom7', 'maj7', sc[3]!),
    ],
    explain: `<p>IIm7 – V7 – Imaj7 → <b>${T.twoFiveOne(k)}</b></p><p>${k} 스케일 2음 ${ns(sc[1]!)}, 5음 ${ns(sc[4]!)}, 1음 ${ns(sc[0]!)}. 근음은 완전4도씩 위로.</p>`,
  });
}

/** 8-3 2-5 → 키 찾기 */
export function g83(c: QuizContext): McQuestion {
  const k = c.pick(MAJ_KEYS);
  const sc = T.scale(N(k), T.MAJOR);
  const prog = [sym(sc[1]!, 'm7'), sym(sc[4]!, 'dom7')].join(' – ');
  const w = [`${ns(sc[1]!)} 메이저`, `${ns(sc[4]!)} 메이저`, `${ns(sc[5]!)} 메이저`];
  return mcQ(c, {
    key: `tk${k}`,
    kind: '2-5-1',
    prompt: `<b>${prog} – ?</b> 다음에 올 토닉, 이 진행의 키는?`,
    cor: `${k} 메이저`,
    wrong: w,
    explain: `<p>V7(${sym(sc[4]!, 'dom7')})의 근음 ${ns(sc[4]!)}에서 완전4도 위 = <b>${k}</b>. IIm7는 그 키의 2도.</p><p>2-5를 보면 "5의 4도 위"가 키예요.</p>`,
  });
}

/** 8-4 마이너 2-5-1 */
export function g84(c: QuizContext): McQuestion {
  const k = c.pick(MIN_KEYS);
  const r = N(k);
  const II = T.noteAbove(r, 2, 2);
  const V = T.noteAbove(r, 5, 7);
  const rel = T.scale(r, T.NATURAL_MINOR)[2]!;
  const prog = (a: T.Quality, b: T.Quality) => [sym(II, a), sym(V, b), sym(r, 'm7')].join(' – ');
  return mcQ(c, {
    key: `tm${k}`,
    kind: '마이너 2-5-1',
    prompt: `<b>${k} 마이너 키</b>의 2-5-1은?`,
    cor: T.twoFiveOneMinor(k),
    wrong: [
      prog('m7b5', 'm7'),
      prog('m7', 'dom7'),
      MAJ_KEYS.includes(ns(rel)) ? T.twoFiveOne(ns(rel)) : prog('m7', 'm7'),
    ],
    explain: `<p>IIm7♭5 – V7 – Im7 → <b>${T.twoFiveOneMinor(k)}</b></p><p>V가 m7이 아니라 7인 이유: 7음을 반음 올려(하모닉 마이너) 이끈음 ${ns(T.noteAbove(V, 3, 4))}를 만들어서.</p>`,
    play: null,
  });
}

/** 8-5 지판 2-5-1 근음 */
export function g85(c: QuizContext): BoardQuestion {
  const k = c.pick(MAJ_KEYS);
  const sc = T.scale(N(k), T.MAJOR);
  const rs = [sc[1]!, sc[4]!, sc[0]!];
  const lbl = ['II', 'V', 'I'];
  const groups = rs.map((n, i) => ({
    cells: c.cells((a, f) => c.pcAt(a, f) === T.pitchClass(n)),
    label: ns(n),
    deg: lbl[i]!,
  }));
  return bQ({
    key: `tb${k}`,
    kind: '지판 2-5-1',
    prompt: `<b>${k} 메이저 키</b> 2-5-1의 근음 세 개(II, V, I)를 지판에서 누르세요 (어느 자리든)`,
    groups,
    explain: `<p>${T.twoFiveOne(k)} → 근음 <b>${rs.map(ns).join(' → ')}</b></p><p>근음은 완전4도씩 위로 → 지판에서는 <b>얇은 쪽 한 줄, 같은 프렛</b>${c.isGtr() ? ' (G→B줄만 +1)' : ''}. 한 자리만 찾으면 나머지가 바로 옆에 있어요.</p>`,
    play: rs.map((n) => c.baseM() + T.pitchClass(n)),
    answer: rs.map(ns).join(' → '),
  });
}
