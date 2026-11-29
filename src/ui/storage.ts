/**
 * 진행 기록 저장. 브라우저 localStorage에만 저장한다(SPEC 7절).
 *
 * 원본의 계정 동기화(window.claude db)는 Claude 아티팩트 안에서만 동작하는 코드라 지웠다.
 * 저장 키와 형식은 원본과 같다. 기존 사용자의 기록이 그대로 읽힌다.
 */
import { INSTRUMENTS, type InstrumentId } from '../theory/index.ts';

export const STORAGE_KEY = 'fretboard-harmony.v1';
export const FX_KEY = 'fretboard-harmony.fx';

export interface MissCell {
  s: number;
  f: number;
}

export interface SaveState {
  inst: InstrumentId;
  /** 스테이지 키 → 별 0~3 */
  stars: Record<string, number>;
  xp: number;
  /** 악기 → '줄-프렛' → 자리 */
  misses: Partial<Record<InstrumentId, Record<string, MissCell>>>;
  sound: boolean;
  octUp: boolean;
  unlockAll: boolean;
  updatedAt?: number;
}

export const defaultState = (): SaveState => ({
  inst: 'bass',
  stars: {},
  xp: 0,
  misses: {},
  sound: true,
  octUp: false,
  unlockAll: false,
});

/** 원본처럼 저장된 값을 기본값 위에 덮어쓴다. 악기 값이 이상하면 베이스로. */
export function loadState(storage: Pick<Storage, 'getItem'> | undefined): SaveState {
  const state = defaultState();
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) Object.assign(state, JSON.parse(raw));
  } catch {
    // 저장소를 못 읽으면 기본값으로 시작한다(원본과 같음)
  }
  if (!Object.hasOwn(INSTRUMENTS, state.inst)) state.inst = 'bass';
  return state;
}

export function saveState(storage: Pick<Storage, 'setItem'> | undefined, state: SaveState): void {
  state.updatedAt = Date.now();
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 저장 실패는 조용히 넘어간다(원본과 같음)
  }
}

export interface FxState {
  /** "이 문제 풀이" 펼침 */
  sol: boolean;
  /** "공식 다시 보기" 펼침 */
  rule: boolean;
}

export function loadFx(storage: Pick<Storage, 'getItem'> | undefined): FxState {
  const fx: FxState = { sol: true, rule: false };
  try {
    const saved: unknown = JSON.parse(storage?.getItem(FX_KEY) ?? 'null');
    if (saved && typeof saved === 'object') Object.assign(fx, saved);
  } catch {
    // 무시
  }
  return fx;
}

export function saveFx(storage: Pick<Storage, 'setItem'> | undefined, fx: FxState): void {
  try {
    storage?.setItem(FX_KEY, JSON.stringify(fx));
  } catch {
    // 무시
  }
}

/** localStorage 접근 자체가 막힌 환경(비공개 창 등)에서도 죽지 않게 */
export function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
