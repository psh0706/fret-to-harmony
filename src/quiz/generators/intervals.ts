/**
 * 월드 2: 음정. 원본 g21, g22(v2), g23(v2), g24, g25.
 */
import * as T from '../../theory/index.ts';
import { bQ, mcQ } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { EARI, posList, shapeTip } from '../explain.ts';
import type { BoardQuestion, McQuestion } from '../types.ts';

const LET = T.LETTERS;
const NAT = T.NATURAL_PC;
const SH = T.SHARP_NAMES;
const INTS = T.INTERVALS;
const ns = T.noteName;
const intBy = (s: number): T.Interval => T.intervalBySemitones(s)!;

/** 2-1 "~도" 세기 */
export function g21(c: QuizContext): McQuestion {
  const r = c.R(7);
  const n = 2 + c.R(6);
  const t = (r + n - 1) % 7;
  const seq: string[] = [];
  for (let i = 0; i < n; i++) seq.push(`${LET[(r + i) % 7]}<small>${i + 1}</small>`);
  const b = c.baseM() + NAT[r]!;
  return mcQ(c, {
    key: `l${r}-${n}`,
    kind: '~도 세기',
    prompt: `<b>${LET[r]}</b>에서 <b>${n}도 위</b> 글자는?`,
    cor: LET[t]!,
    wrong: c.shuffle([LET[(t + 1) % 7]!, LET[(t + 6) % 7]!, LET[(t + 2) % 7]!]),
    explain: `<p class="path">${seq.join(' → ')}</p><p>자기 자신이 1. A B C D E F G 일곱 글자를 하나도 빼지 않고 세요. 반음이든 온음이든 글자 하나가 한 칸이에요.</p>`,
    play: [b, b + ((NAT[t]! - NAT[r]! + 12) % 12)],
  });
}

/** 2-2 반음 수와 음정 이름 */
export function g22(c: QuizContext): McQuestion {
  const i = c.R(12);
  const it = INTS[i]!;
  const b = c.baseM() + c.R(8);
  const ex = `<p><b>${it.name} = 반음 ${it.semitones}개</b>. ${it.tip}</p><p>2·3·6·7도는 장/단, 1·4·5·8도는 완전. 단은 장보다 반음 하나 적어요.</p>`;
  if (c.random() < 0.5) {
    const w = [i - 1, i + 1, i - 2, i + 2]
      .filter((x) => x >= 0 && x < 12)
      .map((x) => INTS[x]!.name);
    return mcQ(c, {
      key: `s${i}a`,
      kind: '반음 수 → 이름',
      prompt: `반음 <b>${it.semitones}개</b> 음정의 이름은?`,
      cor: it.name,
      wrong: c.shuffle(w),
      why: (l) => {
        const x = INTS.find((y) => y.name === l)!;
        return `${l}는 반음 <b>${x.semitones}개</b>예요. 문제는 반음 ${it.semitones}개 → ${it.name}. (${x.semitones > it.semitones ? '반음 ' + (x.semitones - it.semitones) + '개 많아요' : '반음 ' + (it.semitones - x.semitones) + '개 적어요'})`;
      },
      explain: ex,
      play: [b, b + it.semitones],
    });
  }
  const w = [it.semitones - 1, it.semitones + 1, it.semitones - 2, it.semitones + 2]
    .filter((x) => x >= 1 && x <= 12)
    .map((x) => `${x}개`);
  return mcQ(c, {
    key: `s${i}b`,
    kind: '이름 → 반음 수',
    prompt: `<b>${it.name}</b>는 반음 몇 개?`,
    cor: `${it.semitones}개`,
    wrong: c.shuffle(w),
    why: (l) => {
      const n = parseInt(l);
      return `반음 ${n}개는 <b>${intBy(n).name}</b>예요. ${it.name}는 반음 ${it.semitones}개.`;
    },
    explain: ex,
    play: [b, b + it.semitones],
  });
}

/** 2-3 두 음 → 음정 */
export function g23(c: QuizContext): McQuestion | undefined {
  for (let k = 0; k < 80; k++) {
    const rs = c.pick(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'B♭', 'E♭', 'F#', 'A♭']);
    const r = T.parseNote(rs);
    const it = c.pick(INTS.filter((x) => x.semitones !== 6));
    const t = T.noteAbove(r, it.degree, it.semitones);
    if (T.hasDoubleAccidental([t])) continue;
    const seq: string[] = [];
    for (let i = 0; i < it.degree; i++)
      seq.push(`${LET[(r.letter + i) % 7]}<small>${i + 1}</small>`);
    const same = INTS.filter((x) => x.degree === it.degree && x.semitones !== it.semitones).map(
      (x) => x.name,
    );
    const idx = INTS.indexOf(it);
    const nb = [idx - 1, idx + 1, idx + 2]
      .filter((x) => x >= 0 && x < 12)
      .map((x) => INTS[x]!.name);
    const b = c.baseM() + T.pitchClass(r);
    const why = (l: string): string => {
      const x = INTS.find((y) => y.name === l)!;
      return x.degree === it.degree
        ? `"${it.degree}도"까지는 맞았어요. ${l}는 반음 ${x.semitones}개인데, ${rs}→${ns(t)}는 반음 <b>${it.semitones}개</b>라서 ${it.name}예요.`
        : `${l}는 ${x.degree}도예요. 글자부터 다시 세면 ${rs}에서 ${LET[t.letter]}까지 <b>${it.degree}글자</b> → ${it.degree}도.`;
    };
    return mcQ(c, {
      key: `sp${rs}-${it.semitones}`,
      kind: '두 음 → 음정',
      prompt: `<b>${rs} → ${ns(t)}</b> (위로) 몇 도일까요?`,
      cor: it.name,
      wrong: [...same, ...c.shuffle(nb)],
      why,
      explain: `<p>① 글자 세기: <span class="path">${seq.join(' → ')}</span> → <b>${it.degree}도</b></p><p>② 반음 세기: ${rs}에서 ${ns(t)}까지 반음 ${it.semitones}개 → <b>${it.name}</b></p>`,
      play: [b, b + it.semitones],
    });
  }
  return undefined;
}

/** 2-4 지판 음정 모양 */
export function g24(c: QuizContext): BoardQuestion | undefined {
  for (let k = 0; k < 80; k++) {
    const s = c.R(c.NS() - 1);
    const f = c.R(10);
    const m = c.mAt(s, f);
    const it = intBy(c.pick([3, 4, 5, 7, 7, 10, 12, 4, 3, 11]));
    const t = c.cells((a, b) => c.mAt(a, b) === m + it.semitones);
    if (!t.length) continue;
    const pc = c.pcAt(s, f);
    const tp = (pc + it.semitones) % 12;
    return bQ({
      key: `i${s}-${f}-${it.semitones}`,
      kind: '지판 음정 모양',
      prompt: `근음 <b>${T.pcPairName(pc)}</b>에서 <b>${it.name} 위</b>를 누르세요`,
      marks: [{ s, f, label: SH[pc]!, cls: 'root' }],
      groups: [{ cells: t, label: SH[tp]! }],
      explain: `<p>${T.pcPairName(pc)}의 ${it.name} 위 = <b>${T.pcPairName(tp)}</b> (반음 ${it.semitones}개)</p>${posList(c, { s, f }, t)}${shapeTip(c, it.semitones)}`,
      play: [m, m + it.semitones],
      answer: t.map((x) => `${c.sName(x.s)} ${x.f}프렛`).join(' 또는 '),
    });
  }
  return undefined;
}

/** 2-5 귀로 음정 듣기 */
export function g25(c: QuizContext): McQuestion {
  const s = c.pick([3, 4, 5, 7, 12]);
  const it = intBy(s);
  const b = c.baseM() + c.R(10);
  return mcQ(c, {
    key: `e${s}-${b}`,
    kind: '귀로 듣기',
    prompt: '두 음 사이의 음정은?',
    cor: it.name,
    wrong: [3, 4, 5, 7, 12].filter((x) => x !== s).map((x) => intBy(x).name),
    nWrong: 4,
    keepOrder: [3, 4, 5, 7, 12].map((x) => intBy(x).name),
    explain: `<p>정답: <b>${it.name}</b> (반음 ${s}개)</p><p>${EARI[s]}</p>`,
    play: [b, b + s],
    ear: true,
  });
}
