/**
 * 화면 상태: 저장된 진행 기록, 현재 악기의 문제 생성 환경, 진행 중인 판.
 */
import {
  type Question,
  type QuizContext,
  type Stage,
  STAGES,
  createContext,
  stageKey,
} from '../quiz/index.ts';
import { at } from '../shared/array.ts';
import { INSTRUMENTS, type InstrumentId } from '../theory/index.ts';
import { browserStorage, loadFx, loadState, saveFx, saveState } from './storage.ts';

const storage = browserStorage();

/** 별, XP, 오답, 설정 (localStorage에 저장) */
export const progress = loadState(storage);
/** 풀이 펼침 상태 (localStorage에 따로 저장) */
export const foldState = loadFx(storage);

export const saveProgress = (): void => {
  saveState(storage, progress);
};
export const saveFoldState = (): void => {
  saveFx(storage, foldState);
};

let context: QuizContext = createContext(progress.inst, Math.random);
export const quizContext = (): QuizContext => context;

/** 악기 바꾸기. 모르는 값이면 베이스 */
export function setInstrument(id: string): void {
  progress.inst = Object.hasOwn(INSTRUMENTS, id) ? (id as InstrumentId) : 'bass';
  context = createContext(progress.inst, Math.random);
}

export const starsOf = (stage: Stage): number =>
  progress.stars[stageKey(stage, progress.inst)] ?? 0;

/** 첫 단계, 별이 있는 단계, 바로 앞 단계에 별이 있는 단계가 열린다 */
export function isUnlocked(stageIndex: number): boolean {
  if (progress.unlockAll || stageIndex === 0) return true;
  return starsOf(at(STAGES, stageIndex)) > 0 || starsOf(at(STAGES, stageIndex - 1)) > 0;
}

/** 오답 복습 판처럼 STAGES에 없는 가짜 스테이지도 있다 */
export type PlayStage = Pick<Stage, 'id' | 'title'> &
  Partial<Pick<Stage, 'perInstrument' | 'rules' | 'traps'>>;

export interface Game {
  /** STAGES 안의 위치. 오답 복습은 -1 */
  stageIndex: number;
  stage: PlayStage;
  questions: Question[];
  /** 지금 문제 번호 (0부터) */
  current: number;
  score: number;
  combo: number;
  results: boolean[];
  wrongAnswers: { prompt: string; answer: string }[];
  isReview: boolean;
  /** 고른 보기 */
  picked: string | null;
  answered: boolean;
  /** 지판 문제에서 이미 찾은 목표 */
  found: Set<number>;
}

let game: Game | null = null;
export const currentGame = (): Game | null => game;
export const setGame = (next: Game | null): void => {
  game = next;
};

export function newGame(stageIndex: number, stage: PlayStage, questions: Question[]): Game {
  return {
    stageIndex,
    stage,
    questions,
    current: 0,
    score: 0,
    combo: 0,
    results: [],
    wrongAnswers: [],
    isReview: stageIndex < 0,
    picked: null,
    answered: false,
    found: new Set(),
  };
}

export const currentQuestion = (current: Game): Question => at(current.questions, current.current);
