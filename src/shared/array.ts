/**
 * 배열 도우미.
 *
 * tsconfig의 noUncheckedIndexedAccess 때문에 items[i]는 `T | undefined`다.
 * 범위를 벗어나면 버그이므로 `!`로 덮지 않고 이 함수로 즉시 오류를 낸다.
 */
export function at<V>(items: readonly V[], index: number): V {
  const value = items[index];
  if (value === undefined)
    throw new RangeError(`범위를 벗어난 위치: ${index} (길이 ${items.length})`);
  return value;
}

/** 레코드에서 값을 꺼낸다. 없으면 오류. */
export function lookup<V>(record: Readonly<Record<string | number, V>>, key: string | number): V {
  const value = record[key];
  if (value === undefined) throw new RangeError(`없는 키: ${String(key)}`);
  return value;
}

/** 0 이상 n 미만의 정수 배열 */
export const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
