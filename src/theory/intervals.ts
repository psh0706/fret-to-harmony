/**
 * 음정 이름. docs/SPEC.md 6.4절.
 *
 * 원본 이름과의 대응: INTS → INTERVALS, intBy → intervalBySemitones
 */

export interface Interval {
  /** 반음 수 */
  readonly semitones: number;
  /** 도수 (글자 수) */
  readonly degree: number;
  readonly name: string;
  /** 화면에 보여 주는 설명 */
  readonly tip: string;
}

export const INTERVALS: readonly Interval[] = [
  { semitones: 1, degree: 2, name: '단2도', tip: '반음 하나. 같은 줄 1프렛.' },
  { semitones: 2, degree: 2, name: '장2도', tip: '온음. 같은 줄 2프렛.' },
  { semitones: 3, degree: 3, name: '단3도', tip: '마이너 코드의 3음.' },
  { semitones: 4, degree: 3, name: '장3도', tip: '메이저 코드의 3음.' },
  { semitones: 5, degree: 4, name: '완전4도', tip: '줄 사이 간격과 같아요 (5프렛 규칙).' },
  { semitones: 6, degree: 4, name: '증4도', tip: '트라이톤. 딱 반 옥타브. 감5도라고도 불러요.' },
  { semitones: 7, degree: 5, name: '완전5도', tip: '7프렛 규칙과 같은 숫자 7.' },
  { semitones: 8, degree: 6, name: '단6도', tip: '완전5도보다 반음 하나 위.' },
  { semitones: 9, degree: 6, name: '장6도', tip: '옥타브에서 단3도 아래.' },
  {
    semitones: 10,
    degree: 7,
    name: '단7도',
    tip: '도미넌트7·마이너7 코드의 7음. 옥타브에서 온음 아래.',
  },
  { semitones: 11, degree: 7, name: '장7도', tip: 'maj7 코드의 7음. 옥타브에서 반음 아래.' },
  { semitones: 12, degree: 8, name: '완전8도', tip: '옥타브. 같은 음이 높아진 것.' },
];

export function intervalBySemitones(semitones: number): Interval | undefined {
  return INTERVALS.find((interval) => interval.semitones === semitones);
}
