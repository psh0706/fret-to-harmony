import type { Cell } from '../theory/index.ts';

/** 지판에 미리 찍어 두는 표시 */
export interface Mark {
  readonly string: number;
  readonly fret: number;
  readonly label: string;
  /** 화면 스타일(CSS 클래스): 'q'(물음표 자리), 'root'(근음) 등 */
  readonly style: string;
}

export interface Option {
  readonly label: string;
  readonly correct: boolean;
}

/** 오답 보기를 골랐을 때의 설명. 함수이거나 "보기 → 설명" 표. */
export type ExplainWrong =
  ((label: string) => string | undefined) | Readonly<Record<string, string>> | null;

/** 'melody': 한 음씩, 'chord': 한 음씩 펼친 뒤 동시에 */
export type PlayMode = 'melody' | 'chord';

interface QuestionBase {
  readonly key: string;
  readonly kind: string;
  /** HTML */
  readonly prompt: string;
  /** 풀이 (HTML) */
  readonly explain: string;
  /** 재생할 MIDI 번호들 */
  readonly play: readonly number[] | null;
  readonly playMode: PlayMode;
  /** 틀리면 오답 복습에 넣을 자리 */
  readonly missCell: Cell | null;
  /** 정답을 글로 쓴 것 */
  readonly answer: string;
  /** 결과 화면의 틀린 문제 목록에 보일 문장 (HTML) */
  readonly recap: string;
}

/** 보기 고르기 */
export interface ChoiceQuestion extends QuestionBase {
  readonly type: 'choice';
  readonly marks: readonly Mark[] | null;
  readonly options: readonly Option[];
  readonly explainWrong: ExplainWrong;
  /** 듣기 문제 */
  readonly listening: boolean;
}

/** 지판에서 찾을 음 하나. 칸 여러 개 중 하나만 누르면 된다. */
export interface Target {
  readonly cells: readonly Cell[];
  readonly label: string;
  /** 도수 (풀이 표시용) */
  readonly degree?: number | string;
}

/** 지판 누르기 */
export interface BoardQuestion extends QuestionBase {
  readonly type: 'board';
  readonly marks: readonly Mark[];
  readonly targets: readonly Target[];
  /** 강조할 줄 */
  readonly highlightString: number | undefined;
}

export type Question = ChoiceQuestion | BoardQuestion;
