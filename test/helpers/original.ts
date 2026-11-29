/**
 * 원본(v0-original 태그)의 음악 이론 코드를 그대로 실행해 함수를 꺼낸다.
 *
 * 새 모듈이 원본과 같은 결과를 내는지 비교하는 동등성 테스트에 쓴다.
 * 원본 파일은 저장소에 사본을 두지 않고 git 태그에서 읽는다(태그는 바뀌지 않는다).
 * CI에서는 태그까지 checkout해야 한다.
 *
 * 원본 스크립트 전체는 DOM을 건드리므로, DOM을 쓰지 않는 음악 이론 부분만 잘라 실행한다.
 * 잘라 낸 범위는 아래 SECTION과 LINES에 그대로 보인다.
 */
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

export const ORIGINAL_TAG = 'v0-original';

/** 시작 표시부터 끝 표시 직전까지 통째로 가져오는 구간 */
const SECTION = {
  start: '// ===== core music model =====',
  end: '// ===== question builders =====',
};

/** 구간 밖에 흩어진 이론 상수·함수. 줄 시작 문자열로 찾는다. */
const LINES = [
  'const ORD_S=', // 조표 순서
  'const sigOf=',
  'const sigLabel=',
  'const tfo=', // 2-5-1
  'const tfoMin=',
  'const TEN=', // 텐션
  'const AVAIL=',
  'const AVOID=',
  'const tenNote=',
];

export interface OriginalNote {
  l: number;
  a: number;
}

/** 원본 함수들. 원본 이름 그대로 둔다. */
export interface Original {
  LET: string[];
  NAT: number[];
  N(s: string): OriginalNote;
  ns(n: OriginalNote): string;
  npc(n: OriginalNote): number;
  up(r: OriginalNote, num: number, semi: number): OriginalNote;
  dbl(arr: OriginalNote[]): boolean;
  enh(n: OriginalNote): OriginalNote | null;
  isNat(pc: number): boolean;
  pair(pc: number): string;
  spellRoot(pc: number, minorish: boolean): OriginalNote;
  Q: Record<string, { sym: string; ko: string; iv: [number, number][] }>;
  IVN: Record<string, string>;
  chord(r: OriginalNote, q: string): OriginalNote[];
  cStr(arr: OriginalNote[]): string;
  sym(r: OriginalNote, q: string): string;
  minorish(q: string): boolean;
  MAJ: number[];
  NMIN: number[];
  scale(r: OriginalNote, semis: number[]): OriginalNote[];
  MAJ_KEYS: string[];
  MIN_KEYS: string[];
  DIA7: string[];
  FUNC: string[];
  FKO: Record<string, string>;
  romSym(i: number): string;
  diatonic(k: string): { root: OriginalNote; q: string; sym: string; rom: string; i: number }[];
  INTS: { s: number; n: number; name: string; tip: string }[];
  intBy(s: number): { s: number; n: number; name: string; tip: string } | undefined;
  ORD_S: string[];
  ORD_F: string[];
  sigOf(k: string): { type: string; n: number };
  sigLabel(t: string, n: number): string;
  tfo(k: string): string;
  tfoMin(k: string): string;
  TEN: Record<string, [number, number]>;
  AVAIL: Record<string, string[]>;
  AVOID: Record<string, string[]>;
  tenNote(r: OriginalNote, t: string): OriginalNote;
  INSTR: Record<string, { name: string; strings: [string, number][] }>;
  setInst(k: string): void;
  NS(): number;
  pcAt(s: number, f: number): number;
  mAt(s: number, f: number): number;
  gap(a: number, b: number): number;
  baseM(): number;
}

export function readOriginalHtml(): string {
  return execFileSync('git', ['show', `${ORIGINAL_TAG}:index.html`], { encoding: 'utf8' });
}

export function extractTheorySource(html: string): string {
  const start = html.indexOf(SECTION.start);
  const end = html.indexOf(SECTION.end);
  if (start < 0 || end < 0 || end < start) throw new Error('원본에서 음악 이론 구간을 찾지 못함');
  const lines = html.split('\n');
  const extra = LINES.map((prefix) => {
    const found = lines.filter((line) => line.startsWith(prefix));
    if (found.length !== 1) throw new Error(`원본에서 '${prefix}' 줄이 ${found.length}개`);
    return found[0];
  });
  return [html.slice(start, end), ...extra].join('\n');
}

const EXPORTS = [
  'LET',
  'NAT',
  'N',
  'ns',
  'npc',
  'up',
  'dbl',
  'enh',
  'isNat',
  'pair',
  'spellRoot',
  'Q',
  'IVN',
  'chord',
  'cStr',
  'sym',
  'minorish',
  'MAJ',
  'NMIN',
  'scale',
  'MAJ_KEYS',
  'MIN_KEYS',
  'DIA7',
  'FUNC',
  'FKO',
  'romSym',
  'diatonic',
  'INTS',
  'intBy',
  'ORD_S',
  'ORD_F',
  'sigOf',
  'sigLabel',
  'tfo',
  'tfoMin',
  'TEN',
  'AVAIL',
  'AVOID',
  'tenNote',
  'INSTR',
  'setInst',
  'NS',
  'pcAt',
  'mAt',
  'gap',
  'baseM',
];

/**
 * 원본의 음악 이론 + 문제 생성 구간 전체(저장·화면 코드 직전까지)를 실행한다.
 * 같은 이름의 함수가 두 번 정의된 곳은 브라우저와 똑같이 뒤 정의가 쓰인다.
 * Math.random은 setRandom으로 넘긴 함수로 바뀐다.
 */
export interface OriginalQuiz {
  STAGES: {
    id: string;
    w: number;
    t: string | (() => string);
    inst?: 1;
    gen: () => unknown;
    rules: () => string[];
    traps: () => string[];
  }[];
  WORLDS: unknown[];
  BANK: Record<string, unknown[]>;
  setInst(k: string): void;
  makeSet(st: unknown, n: number): unknown[];
  whyOf(q: unknown, l: string): string;
  stageKey(st: unknown): string;
  setRandom(fn: () => number): void;
}

const QUIZ_END = '// ===== storage =====';

export function loadOriginalQuiz(): OriginalQuiz {
  const html = readOriginalHtml();
  const start = html.indexOf(SECTION.start);
  const end = html.indexOf(QUIZ_END);
  if (start < 0 || end < 0 || end < start) throw new Error('원본에서 문제 생성 구간을 찾지 못함');
  const holder = { fn: Math.random };
  const exported = '({STAGES, WORLDS, BANK, setInst, makeSet, whyOf, stageKey})';
  const script = `Math.random = () => __holder.fn();\n${html.slice(start, end)}\n;${exported}`;
  const api = new vm.Script(script, { filename: `${ORIGINAL_TAG}:index.html` }).runInNewContext({
    __holder: holder,
  });
  return Object.assign(api, { setRandom: (fn: () => number) => (holder.fn = fn) }) as OriginalQuiz;
}

export function loadOriginal(): Original {
  const source = extractTheorySource(readOriginalHtml());
  // 원본 코드는 top-level const라서, 같은 스크립트 끝에서 객체로 묶어 돌려받는다.
  const script = `${source}\n;({${EXPORTS.join(',')}})`;
  return new vm.Script(script, { filename: `${ORIGINAL_TAG}:index.html` }).runInNewContext(
    {},
  ) as Original;
}
