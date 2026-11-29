/**
 * 난수. 문제 생성은 Math.random을 직접 부르지 않고 이 함수형 RNG를 받는다.
 * 같은 시드면 같은 문제 세트가 나와서 테스트에서 재현할 수 있다.
 */

/** 0 이상 1 미만의 수를 돌려주는 함수. Math.random과 같은 모양. */
export type Random = () => number;

/** 시드를 받는 작은 RNG(mulberry32). 암호용이 아니다. */
export function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
