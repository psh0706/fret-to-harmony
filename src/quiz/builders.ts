/**
 * 문제 객체 만들기. 원본의 mcQ(뒤 정의, 오답 설명 포함), bQ, whyOf.
 */
import type { Cell } from '../theory/index.ts';
import type { QuizContext } from './context.ts';
import type {
  BoardQuestion,
  ChoiceQuestion,
  ExplainWrong,
  Mark,
  Option,
  PlayMode,
  Question,
  Target,
} from './types.ts';

interface CommonInput {
  key: string;
  kind?: string;
  prompt: string;
  explain?: string;
  play?: readonly number[] | null;
  playMode?: PlayMode;
  missCell?: Cell | null;
  recap?: string;
}

export interface ChoiceInput extends CommonInput {
  marks?: readonly Mark[] | null;
  correct: string;
  /** 오답 후보. 중복과 정답은 걸러진다. */
  wrong: readonly string[];
  /** 오답 개수 (기본 3) */
  wrongCount?: number;
  /** 보기를 섞지 않고 이 순서로 */
  fixedOrder?: readonly string[];
  explainWrong?: ExplainWrong;
  listening?: boolean;
}

const DEFAULT_WRONG_COUNT = 3;

function buildOptions(ctx: QuizContext, input: ChoiceInput): Option[] {
  const wrong = [...new Set(input.wrong)]
    .filter((label) => label !== input.correct)
    .slice(0, input.wrongCount ?? DEFAULT_WRONG_COUNT);
  const order = input.fixedOrder;
  if (order) {
    return [input.correct, ...wrong]
      .map((label) => ({ label, correct: label === input.correct }))
      .sort((left, right) => order.indexOf(left.label) - order.indexOf(right.label));
  }
  return ctx.shuffle([
    { label: input.correct, correct: true },
    ...wrong.map((label) => ({ label, correct: false })),
  ]);
}

export function choiceQuestion(ctx: QuizContext, input: ChoiceInput): ChoiceQuestion {
  return {
    type: 'choice',
    key: input.key,
    kind: input.kind ?? '',
    prompt: input.prompt,
    marks: input.marks ?? null,
    options: buildOptions(ctx, input),
    explain: input.explain ?? '',
    explainWrong: input.explainWrong ?? null,
    play: input.play ?? null,
    playMode: input.playMode ?? 'melody',
    listening: input.listening ?? false,
    missCell: input.missCell ?? null,
    answer: input.correct,
    recap: input.recap ?? input.prompt,
  };
}

export interface BoardInput extends CommonInput {
  marks?: readonly Mark[];
  targets: readonly Target[];
  highlightString?: number;
  answer?: string;
}

export function boardQuestion(input: BoardInput): BoardQuestion {
  return {
    type: 'board',
    key: input.key,
    kind: input.kind ?? '',
    prompt: input.prompt,
    marks: input.marks ?? [],
    targets: input.targets,
    highlightString: input.highlightString,
    explain: input.explain ?? '',
    play: input.play ?? null,
    playMode: input.playMode ?? 'melody',
    missCell: input.missCell ?? null,
    answer: input.answer ?? input.targets.map((target) => target.label).join(', '),
    recap: input.recap ?? input.prompt,
  };
}

/** 고른 오답에 대한 설명. 없으면 빈 문자열. */
export function explainWrongAnswer(question: Question, label: string): string {
  if (question.type !== 'choice' || !question.explainWrong) return '';
  const note = question.explainWrong;
  return (typeof note === 'function' ? note(label) : note[label]) ?? '';
}

export const stripTags = (html: string): string => html.replace(/<[^>]+>/g, '');
