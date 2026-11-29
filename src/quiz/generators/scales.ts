/**
 * 월드 3: 스케일. 원본 g32, g33(v2), g34(v2), g35, g36.
 */
import * as T from '../../theory/index.ts';
import { bQ, mcQ } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { keyOfSigLabel, scLine, scMidis, sigCheck, sigOfLabel } from '../explain.ts';
import type { BoardQuestion, McQuestion } from '../types.ts';

const ns = T.noteName;
const N = T.parseNote;
const MAJ = T.MAJOR;
const NMIN = T.NATURAL_MINOR;
const MAJ_KEYS: readonly string[] = T.MAJOR_KEYS;
const MIN_KEYS: readonly string[] = T.MINOR_KEYS;

/** 3-2 메이저 스케일 구성음 */
export function g32(c: QuizContext): McQuestion | undefined {
  for (let k = 0; k < 50; k++) {
    const kk = c.pick(MAJ_KEYS);
    const r = N(kk);
    const sc = T.scale(r, MAJ);
    const ex = scLine(
      sc,
      '<p>온-온-반-온-온-온-반. 글자는 하나씩만, 같은 글자가 두 번 나오지 않아요.</p>',
    );
    if (c.random() < 0.65) {
      const d = 1 + c.R(6);
      const n = sc[d]!;
      const cor = ns(n);
      const e = T.enharmonic(n);
      const w = [
        e ? ns(e) : null,
        Math.abs(n.acc + 1) <= 1 ? ns({ letter: n.letter, acc: n.acc + 1 }) : null,
        Math.abs(n.acc - 1) <= 1 ? ns({ letter: n.letter, acc: n.acc - 1 }) : null,
        ns(sc[(d % 6) + 1]!),
      ].filter((x): x is string => Boolean(x));
      return mcQ(c, {
        key: `sc${kk}-${d}`,
        kind: '메이저 스케일',
        prompt: `<b>${kk} 메이저 스케일</b>의 <b>${d + 1}음</b>은?`,
        cor,
        wrong: c.shuffle(w),
        explain: ex,
        play: scMidis(c, r, MAJ),
      });
    }
    const cor = sc.map(ns).join(' ');
    const mi = T.scale(r, NMIN).map(ns).join(' ');
    const bad = sc.slice();
    const j = 1 + c.R(6);
    const e = T.enharmonic(bad[j]!);
    if (!e) continue;
    bad[j] = e;
    const w2 = bad.map(ns).join(' ');
    const bad2 = sc.slice();
    bad2[3] = T.noteAbove(r, 4, 6);
    if (T.hasDoubleAccidental(bad2)) continue;
    return mcQ(c, {
      key: `scf${kk}`,
      kind: '메이저 스케일',
      prompt: `<b>${kk} 메이저 스케일</b>로 맞는 것은?`,
      cor,
      wrong: [mi, w2, bad2.map(ns).join(' ')],
      explain: ex,
      play: scMidis(c, r, MAJ),
    });
  }
  return undefined;
}

/** 3-3 조표 */
export function g33(c: QuizContext): McQuestion {
  const k = c.pick(MAJ_KEYS);
  const g = T.keySignature(k);
  const sc = T.scale(N(k), MAJ);
  const lab = T.keySignatureLabel(g.type, g.count);
  const accs = sc.filter((n) => n.acc !== 0).map(ns);
  const ord = g.count
    ? (g.type === '#' ? T.SHARP_ORDER : T.FLAT_ORDER).slice(0, g.count).map((x) => x + g.type)
    : [];
  const order = g.type === '#' ? 'F C G D A E B' : 'B E A D G C F';
  if (c.random() < 0.55) {
    const t = g.type || '#';
    const other = t === '#' ? '♭' : '#';
    const w = [
      T.keySignatureLabel(t, Math.max(0, g.count - 1)),
      T.keySignatureLabel(t, Math.min(6, g.count + 1)),
      T.keySignatureLabel(other, Math.max(1, g.count)),
    ];
    const ex = `<p>① <b>${k} 메이저 스케일</b>을 적어요</p>${scLine(sc)}${
      g.count
        ? `<p>② ${g.type}이 붙은 음을 고르면: ${accs.join(' ')} → <b>${g.type} ${g.count}개</b></p><p>③ ${g.type} 붙는 순서(${order})대로 정리하면 <b>${ord.join(' ')}</b></p>`
        : '<p>② #/♭이 붙은 음이 없어요 → <b>조표 없음</b></p>'
    }${sigCheck(k)}`;
    const why = (l: string): string => {
      const kk = keyOfSigLabel(l);
      return kk
        ? `${l}는 <b>${kk} 메이저</b>의 조표예요.`
        : `${l} 조표를 가진 메이저 키는 이 게임 범위에 없어요.`;
    };
    return mcQ(c, {
      key: `ks${k}`,
      kind: '조표',
      prompt: `<b>${k} 메이저</b>의 조표는?`,
      cor: lab,
      wrong: w,
      why,
      explain: ex,
      play: scMidis(c, N(k), MAJ),
    });
  }
  const w = c.shuffle(MAJ_KEYS.filter((x) => x !== k)).slice(0, 3);
  const ex = !g.count
    ? `<p>조표가 없다 = #/♭ 없이 자연음만 쓰는 키 → <b>C 메이저</b></p>${scLine(sc)}`
    : `<p>① ${g.type || '#/♭'} 붙는 순서로 ${g.count ? `${g.count}개 세면 <b>${ord.join(' ')}</b>` : '아무것도 없음'}</p>${sigCheck(k).replace('<p>공식:', '<p>② 공식:')}<p>③ ${k} 메이저 스케일로 확인</p>${scLine(sc)}`;
  const why = (l: string): string => {
    const kk = l.replace(' 메이저', '');
    return `${l}의 조표는 <b>${sigOfLabel(kk)}</b>예요. 문제는 ${lab}.`;
  };
  return mcQ(c, {
    key: `kr${k}`,
    kind: '조표',
    prompt: `조표가 <b>${lab}</b>인 메이저 키는?`,
    cor: `${k} 메이저`,
    wrong: w.map((x) => `${x} 메이저`),
    why,
    explain: ex,
    play: scMidis(c, N(k), MAJ),
  });
}

/** 3-4 마이너 스케일과 나란한조 */
export function g34(c: QuizContext): McQuestion | undefined {
  const v = c.R(3);
  if (v === 0) {
    const k = c.pick(MAJ_KEYS);
    const sc = T.scale(N(k), MAJ);
    const cor = ns(sc[5]!) + ' 마이너';
    const why = (l: string): string => {
      const m = l.replace(' 마이너', '');
      const rel = ns(T.scale(N(m), NMIN)[2]!);
      return `${l}의 나란한 메이저는 <b>${rel} 메이저</b>예요. ${k} 메이저와는 쓰는 음이 달라요.`;
    };
    return mcQ(c, {
      key: `rm${k}`,
      kind: '나란한조',
      prompt: `<b>${k} 메이저</b>와 같은 음을 쓰는 마이너 키(나란한조)는?`,
      cor,
      wrong: [ns(sc[2]!) + ' 마이너', k + ' 마이너', ns(sc[1]!) + ' 마이너'],
      why,
      explain: scLine(
        sc,
        `<p>메이저 스케일의 <b>6음</b>에서 시작하면 나란한조 마이너. ${k}의 6음 = <b>${ns(sc[5]!)}</b></p>`,
      ),
    });
  }
  if (v === 1) {
    const k = c.pick(MIN_KEYS);
    const sc = T.scale(N(k), NMIN);
    const cor = ns(sc[2]!) + ' 메이저';
    const why = (l: string): string => {
      const m = l.replace(' 메이저', '');
      const rel = ns(T.scale(N(m), MAJ)[5]!);
      return `${l}의 나란한 마이너는 <b>${rel} 마이너</b>예요. ${k} 마이너와는 쓰는 음이 달라요.`;
    };
    return mcQ(c, {
      key: `rM${k}`,
      kind: '나란한조',
      prompt: `<b>${k} 마이너</b>와 같은 음을 쓰는 메이저 키는?`,
      cor,
      wrong: [k + ' 메이저', ns(sc[4]!) + ' 메이저', ns(sc[5]!) + ' 메이저'],
      why,
      explain: scLine(
        sc,
        `<p>마이너 스케일의 <b>3음</b>에서 시작하면 나란한 메이저. ${k} 마이너의 3음 = <b>${ns(sc[2]!)}</b></p>`,
      ),
    });
  }
  for (let k2 = 0; k2 < 40; k2++) {
    const k = c.pick(MIN_KEYS);
    const r = N(k);
    const sc = T.scale(r, NMIN);
    const d = c.pick([2, 5, 6, 1, 3]);
    const n = sc[d]!;
    const maj = T.scale(r, MAJ)[d]!;
    const e = T.enharmonic(n);
    const w = [ns(maj), e ? ns(e) : null, ns(sc[(d % 6) + 1]!)].filter((x): x is string =>
      Boolean(x),
    );
    if (T.hasDoubleAccidental([maj])) continue;
    const why = (l: string): string =>
      l === ns(maj)
        ? `${l}는 ${k} <b>메이저</b> 스케일의 ${d + 1}음이에요. 마이너는 3·6·7음이 반음 낮아요.`
        : l[0] !== T.LETTERS[n.letter]
          ? `${d + 1}음의 글자는 <b>${T.LETTERS[n.letter]}</b>여야 해요 (${k}부터 글자 ${d + 1}번째). 같은 높이라도 글자가 다르면 틀린 이름이에요.`
          : `${l}는 다른 자리 음이에요.`;
    return mcQ(c, {
      key: `nm${k}-${d}`,
      kind: '내추럴 마이너',
      prompt: `<b>${k} 내추럴 마이너 스케일</b>의 <b>${d + 1}음</b>은?`,
      cor: ns(n),
      wrong: w,
      why,
      explain: scLine(
        sc,
        '<p>온-반-온-온-반-온-온. 같은 근음 메이저보다 3·6·7음이 반음 낮아요.</p>',
      ),
      play: scMidis(c, r, NMIN),
    });
  }
  return undefined;
}

/** 3-5 지판 스케일 */
export function g35(c: QuizContext): BoardQuestion | undefined {
  for (let k = 0; k < 80; k++) {
    const s = c.R(Math.min(2, c.NS() - 2));
    const f = 1 + c.R(7);
    const m = c.mAt(s, f);
    const minor = c.random() < 0.35;
    const semis = minor ? NMIN : MAJ;
    const r = T.spellRoot(c.pcAt(s, f), minor);
    const sc = T.scale(r, semis);
    if (T.hasDoubleAccidental(sc)) continue;
    const groups = [...semis.slice(1), 12].map((x, i) => ({
      cells: c.cells((a, b) => c.mAt(a, b) === m + x),
      label: i === 6 ? ns(r) : ns(sc[i + 1]!),
    }));
    if (groups.some((g) => !g.cells.length)) continue;
    const ty = minor ? '내추럴 마이너' : '메이저';
    return bQ({
      key: `bs${s}-${f}-${minor}`,
      kind: '지판 스케일',
      prompt: `근음 <b>${ns(r)}</b>에서 <b>${ty} 스케일</b> 나머지 7음을 모두 누르세요 (한 옥타브 위 근음까지)`,
      marks: [{ s, f, label: ns(r), cls: 'root' }],
      groups,
      explain: scLine(
        [...sc, r],
        `<p>${minor ? '온-반-온-온-반-온-온' : '온-온-반-온-온-온-반'} · 온음 = 2프렛, 반음 = 1프렛.</p><p>한 줄에서 3~4음 치고 얇은 쪽 줄로 넘어가면 손 이동이 적어요.</p>`,
      ),
      play: scMidis(c, r, semis),
      answer: [...sc.slice(1), r].map(ns).join(' '),
    });
  }
  return undefined;
}

/** 3-6 귀로 스케일 듣기 */
export function g36(c: QuizContext): McQuestion {
  const minor = c.random() < 0.5;
  const r = N(c.pick(['C', 'D', 'E', 'F', 'G', 'A']));
  const semis = minor ? NMIN : MAJ;
  return mcQ(c, {
    key: `es${c.random()}`,
    kind: '귀로 듣기',
    prompt: '이 스케일은?',
    cor: minor ? '내추럴 마이너 스케일' : '메이저 스케일',
    wrong: [minor ? '메이저 스케일' : '내추럴 마이너 스케일'],
    keepOrder: ['메이저 스케일', '내추럴 마이너 스케일'],
    explain: `<p>정답: <b>${ns(r)} ${minor ? '내추럴 마이너' : '메이저'}</b></p>${scLine(T.scale(r, semis))}<p>3음에서 갈려요. 메이저는 3음이 밝게, 마이너는 어둡게 들려요.</p>`,
    play: scMidis(c, r, semis),
    ear: true,
  });
}
