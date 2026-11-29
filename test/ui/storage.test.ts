/**
 * 저장 형식 호환 테스트 (SPEC 7절: 기존 사용자 기록이 그대로 읽혀야 한다).
 * 원본은 localStorage['fretboard-harmony.v1']에 상태 객체 S 전체를 JSON으로 저장했다.
 */
import { describe, expect, it } from 'vitest';
import { FX_KEY, STORAGE_KEY, loadFx, loadState, saveState } from '../../src/ui/storage.ts';

class MemoryStorage {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

/** 원본이 저장하던 모양 그대로의 예시 (원본 S 객체의 필드) */
const ORIGINAL_SAVED = {
  inst: 'guitar',
  stars: { 'guitar:1-1': 3, '2-1': 1, 'bass:1-2': 2 },
  xp: 340,
  misses: { guitar: { '2-5': { s: 2, f: 5 } } },
  sound: false,
  octUp: true,
  unlockAll: false,
  updatedAt: 1764000000000,
};

describe('기존 기록 읽기', () => {
  it('원본 저장 키와 형식을 그대로 읽는다', () => {
    expect(STORAGE_KEY).toBe('fretboard-harmony.v1');
    const st = new MemoryStorage();
    st.setItem(STORAGE_KEY, JSON.stringify(ORIGINAL_SAVED));
    expect(loadState(st)).toEqual(ORIGINAL_SAVED);
  });

  it('저장된 값이 없으면 원본 기본값', () => {
    expect(loadState(new MemoryStorage())).toEqual({
      inst: 'bass',
      stars: {},
      xp: 0,
      misses: {},
      sound: true,
      octUp: false,
      unlockAll: false,
    });
  });

  it('JSON이 깨져 있으면 기본값으로 시작한다', () => {
    const st = new MemoryStorage();
    st.setItem(STORAGE_KEY, '{broken');
    expect(loadState(st).inst).toBe('bass');
  });

  it('악기 값이 이상하면 베이스로 (프로토타입 이름 포함)', () => {
    for (const inst of ['piano', 'toString', '__proto__']) {
      const st = new MemoryStorage();
      st.setItem(STORAGE_KEY, JSON.stringify({ inst }));
      expect(loadState(st).inst, inst).toBe('bass');
    }
  });

  it('저장소 접근이 막혀 있어도 죽지 않는다', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadState(throwing).inst).toBe('bass');
    expect(loadState(undefined).inst).toBe('bass');
  });
});

describe('저장', () => {
  it('같은 키에 updatedAt을 붙여 저장하고, 다시 읽으면 같다', () => {
    const st = new MemoryStorage();
    const state = loadState(undefined);
    state.xp = 50;
    saveState(st, state);
    const saved = JSON.parse(st.getItem(STORAGE_KEY)!);
    expect(saved.xp).toBe(50);
    expect(typeof saved.updatedAt).toBe('number');
    expect(loadState(st)).toEqual(saved);
  });

  it('풀이 펼침 상태는 별도 키, 기본값은 풀이 펼침·공식 접힘', () => {
    expect(FX_KEY).toBe('fretboard-harmony.fx');
    expect(loadFx(new MemoryStorage())).toEqual({ sol: true, rule: false });
    const st = new MemoryStorage();
    st.setItem(FX_KEY, JSON.stringify({ rule: true }));
    expect(loadFx(st)).toEqual({ sol: true, rule: true });
  });
});
