/**
 * 문제 객체 만들기. 원본의 mcQ(v2, 오답 설명 포함), bQ, whyOf.
 */
import type { Cell } from '../theory/index.ts';
import type { QuizContext } from './context.ts';
import type { BoardQuestion, Group, Mark, McQuestion, PlayMode, Question, Why } from './types.ts';

export interface McInput {
  key: string;
  kind?: string;
  prompt: string;
  marks?: readonly Mark[] | null;
  /** 정답 */
  cor: string;
  /** 오답 후보. 중복과 정답은 걸러진다. */
  wrong: readonly string[];
  /** 오답 개수 (기본 3) */
  nWrong?: number;
  /** 보기를 이 순서로 고정 (섞지 않음) */
  keepOrder?: readonly string[];
  explain?: string;
  why?: Why;
  play?: readonly number[] | null;
  playMode?: PlayMode;
  ear?: boolean;
  miss?: Cell | null;
  recap?: string;
}

export function mcQ(ctx: QuizContext, o: McInput): McQuestion {
  const wrong = [...new Set(o.wrong)].filter((x) => x !== o.cor).slice(0, o.nWrong || 3);
  const keep = o.keepOrder;
  const options = keep
    ? [o.cor, ...wrong]
        .map((l) => ({ l, ok: l === o.cor }))
        .sort((a, b) => keep.indexOf(a.l) - keep.indexOf(b.l))
    : ctx.shuffle([{ l: o.cor, ok: true }, ...wrong.map((l) => ({ l, ok: false }))]);
  return {
    type: 'mc',
    key: o.key,
    kind: o.kind || '',
    prompt: o.prompt,
    marks: o.marks || null,
    options,
    explain: o.explain || '',
    why: o.why || null,
    play: o.play || null,
    playMode: o.playMode || 'mel',
    ear: !!o.ear,
    miss: o.miss || null,
    answer: o.cor,
    recap: o.recap || o.prompt,
  };
}

export interface BoardInput {
  key: string;
  kind?: string;
  prompt: string;
  marks?: readonly Mark[];
  groups: readonly Group[];
  rowHi?: number;
  explain?: string;
  play?: readonly number[] | null;
  playMode?: PlayMode;
  miss?: Cell | null;
  answer?: string;
  recap?: string;
}

export function bQ(o: BoardInput): BoardQuestion {
  return {
    type: 'board',
    key: o.key,
    kind: o.kind || '',
    prompt: o.prompt,
    marks: o.marks || [],
    groups: o.groups,
    rowHi: o.rowHi,
    explain: o.explain || '',
    play: o.play || null,
    playMode: o.playMode || 'mel',
    miss: o.miss || null,
    answer: o.answer || o.groups.map((g) => g.label).join(', '),
    recap: o.recap || o.prompt,
  };
}

/** 고른 오답 label에 대한 설명. 없으면 빈 문자열. */
export function whyOf(q: Question, label: string): string {
  if (q.type !== 'mc' || !q.why) return '';
  return typeof q.why === 'function' ? q.why(label) || '' : q.why[label] || '';
}

export const stripTags = (html: string): string => html.replace(/<[^>]+>/g, '');
