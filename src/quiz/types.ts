import type { Cell } from '../theory/index.ts';

/** 지판에 미리 찍어 두는 표시 */
export interface Mark {
  readonly s: number;
  readonly f: number;
  readonly label: string;
  /** 'q'(물음표 자리), 'root'(근음) 등 화면 스타일 이름 */
  readonly cls: string;
}

export interface Option {
  readonly l: string;
  readonly ok: boolean;
}

/** 오답을 골랐을 때 왜 틀렸는지 설명. 함수이거나 보기 이름 → 설명 표. */
export type Why = ((label: string) => string | undefined) | Readonly<Record<string, string>> | null;

export type PlayMode = 'mel' | 'chord';

interface QuestionBase {
  readonly key: string;
  readonly kind: string;
  /** HTML */
  readonly prompt: string;
  /** HTML */
  readonly explain: string;
  /** 재생할 MIDI 번호들 */
  readonly play: readonly number[] | null;
  readonly playMode: PlayMode;
  /** 틀렸을 때 오답 복습에 넣을 자리 */
  readonly miss: Cell | null;
  /** 정답을 글로 쓴 것 */
  readonly answer: string;
  /** 결과 화면의 틀린 문제 목록에 보이는 문장(HTML) */
  readonly recap: string;
}

/** 보기 고르기 */
export interface McQuestion extends QuestionBase {
  readonly type: 'mc';
  readonly marks: readonly Mark[] | null;
  readonly options: readonly Option[];
  readonly why: Why;
  /** 듣기 문제 */
  readonly ear: boolean;
}

/** 지판에서 찾을 음 묶음. 묶음 안의 칸 중 하나만 누르면 된다. */
export interface Group {
  readonly cells: readonly Cell[];
  readonly label: string;
  readonly deg?: number | string;
}

/** 지판 누르기 */
export interface BoardQuestion extends QuestionBase {
  readonly type: 'board';
  readonly marks: readonly Mark[];
  readonly groups: readonly Group[];
  /** 강조할 줄 */
  readonly rowHi: number | undefined;
}

export type Question = McQuestion | BoardQuestion;
