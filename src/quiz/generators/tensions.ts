/**
 * 월드 9: 텐션. 원본 g92, g93.
 */
import * as T from '../../theory/index.ts';
import { mcQ } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { chordMidis } from '../explain.ts';
import type { McQuestion } from '../types.ts';

const ns = T.noteName;
const N = T.parseNote;
const sym = T.chordSymbol;
const cStr = T.chordTonesString;

/** 9-2 텐션 음 찾기 */
export function g92(c: QuizContext): McQuestion | undefined {
  for (let k = 0; k < 60; k++) {
    const q = c.pick<T.Quality>(['maj7', 'm7', 'dom7', 'dom7']);
    const r = N(c.pick<string>(T.isMinorish(q) ? T.MINOR_KEYS : T.MAJOR_KEYS));
    const t = c.pick(T.AVAILABLE_TENSIONS[q]!);
    const n = T.tensionNote(r, t);
    if (T.hasDoubleAccidental([n])) continue;
    const others = T.TENSION_KEYS.filter((x) => x !== t)
      .map((x) => T.tensionNote(r, x))
      .filter((x) => !T.hasDoubleAccidental([x]))
      .map(ns);
    const e = T.enharmonic(n);
    const [degree, semis] = T.TENSIONS[t];
    const base = ({ 9: 2, 11: 4, 13: 6 } as Record<number, number>)[degree]!;
    return mcQ(c, {
      key: `tn${ns(r)}${q}${t}`,
      kind: '텐션 음',
      prompt: `<b>${sym(r, q)}</b>의 <b>${t}</b> 텐션 음은?`,
      cor: ns(n),
      wrong: [e ? ns(e) : null, ...c.shuffle(others)].filter((x): x is string => Boolean(x)),
      explain: `<p>${degree}th = ${base}음을 한 옥타브 위로. ${ns(r)}에서 ${base}도 위 글자 = ${T.LETTERS[(r.letter + base - 1) % 7]}${t.length > degree.toString().length ? `, 거기에 ${t[0]}` : ''} → <b>${ns(n)}</b></p><p>${sym(r, q)} = ${cStr(T.chordTones(r, q))} + ${t}(${ns(n)})</p>`,
      play: [...chordMidis(c, r, q), c.baseM() + T.pitchClass(r) + semis],
      playMode: 'chord',
    });
  }
  return undefined;
}

/** 9-3 코드음 · 텐션 · 어보이드 */
export function g93(c: QuizContext): McQuestion | undefined {
  for (let k = 0; k < 60; k++) {
    const q = c.pick<T.Quality>(['maj7', 'dom7']);
    const r = N(c.pick<string>(T.MAJOR_KEYS));
    const ch = T.chordTones(r, q);
    const cat = c.pick(['tone', 'ten', 'ten', 'avoid']);
    let n: T.Note;
    let why: string;
    if (cat === 'tone') {
      const i = 1 + c.R(3);
      n = ch[i]!;
      why = `${ns(n)}는 ${[3, 5, 7][i - 1]}음, 코드음이에요.`;
    } else if (cat === 'ten') {
      const t = c.pick<T.Tension>(q === 'maj7' ? ['9', '13', '#11'] : ['9', '13', '♭9', '#11']);
      n = T.tensionNote(r, t);
      why = `${ns(n)} = ${t}. ${q === 'maj7' ? 'maj7' : '도미넌트7'}에 쓸 수 있는 텐션이에요.`;
    } else {
      n = T.tensionNote(r, '11');
      why = `${ns(n)} = 11. 3음 ${ns(ch[1]!)}의 바로 반음 위라 부딪혀요 → 어보이드 노트.`;
    }
    if (T.hasDoubleAccidental([n])) continue;
    const opts = ['코드음', '사용 가능한 텐션', '어보이드 노트'];
    const cor = cat === 'tone' ? opts[0]! : cat === 'ten' ? opts[1]! : opts[2]!;
    return mcQ(c, {
      key: `cl${ns(r)}${q}${ns(n)}`,
      kind: '텐션 판단',
      prompt: `<b>${sym(r, q)}</b> 위에서 <b>${ns(n)}</b>는?`,
      cor,
      wrong: opts,
      nWrong: 2,
      keepOrder: opts,
      explain: `<p>${sym(r, q)} = ${cStr(ch)}</p><p>${why}</p><p>${q === 'maj7' ? 'maj7 텐션: 9, #11, 13 / 어보이드: 11' : '도미넌트7 텐션: 9, 13 (+ ♭9 #9 #11 ♭13) / 어보이드: 11'}</p>`,
    });
  }
  return undefined;
}
