/**
 * 난수. 문제 생성은 Math.random을 직접 부르지 않고 이 함수형 RNG를 받는다.
 * 같은 시드면 같은 문제 세트가 나와서 테스트에서 재현할 수 있다.
 */

/** 0 이상 1 미만의 수를 돌려주는 함수. Math.random과 같은 모양. */
export type Random = () => number;

/** 시드를 받는 작은 RNG(mulberry32). 암호용이 아니다. */
export function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
