# 0005. 린터와 포매터: ESLint + typescript-eslint + Prettier

- 날짜: 2026-11-29
- 상태: 채택
- 결정: 저장소 주인
- 제안·조사: Claude

## 배경

T3에서 원본 코드를 동작 그대로 옮긴 뒤, 저장소 주인이 "코드 가독성이 너무 나빠 읽을 수 없다"고 짚었다. 한 줄이 600자를 넘는 곳이 있었고, 원본의 짧은 이름(`g11`, `R`, `NS`, `ns`)이 그대로 남아 있었다. Claude는 바로 정리를 시작했지만, 저장소 주인이 "정리하기 전에 포매터와 린터를 먼저 정해야 하지 않느냐"고 멈췄다. 정리 기준(한 줄 길이, 이름 규칙, 함수 복잡도)이 린터 규칙에서 나오기 때문이다.

## 검토한 대안

| | A. ESLint + typescript-eslint + Prettier | B. Biome | C. oxlint + Prettier |
|---|---|---|---|
| 도구 수 | 3개 | 1개 | 2개 |
| TypeScript 7 | 지원 안 함(`<6.1.0`). TS를 내려야 함 | TypeScript 패키지에 의존하지 않음 | 타입 검사 부분이 typescript-go(TS 7) 기반 |
| 규칙과 생태계 | 가장 풍부함. 타입 정보를 쓰는 검사가 가장 깊음 | ESLint 주요 규칙을 상당 부분 옮김. 플러그인 없음 | ESLint 규칙을 옮기는 중 |
| 실측 속도 (파일 34개) | 3.5초 | 1.1초 (실제 검사 36ms, 나머지는 `npx` 실행) | 측정 안 함 |

Claude는 B를 추천했다. TS 7을 유지할 수 있고 도구가 하나라는 이유였다.

저장소 주인은 "성능상 ESLint가 좋아 보인다"며 TS 버전을 내리는 것이 얼마나 치명적인지 확인해 달라고 했다. Claude는 두 가지를 확인했다. 실측 속도는 ESLint가 더 느렸다. ESLint의 강점은 속도가 아니라 규칙의 양과 타입 정보를 쓰는 검사의 깊이다. TS를 6.0.3으로 내렸을 때의 영향은 [결정 0003의 변경 기록](0003-build-and-test.md)에 적었고, 이 프로젝트에서는 치명적이지 않았다.

## 결정과 이유

**A. ESLint + typescript-eslint + Prettier, TypeScript 6.0.3.**

- 타입 정보를 쓰는 엄격한 규칙(`strictTypeChecked`)이 가장 풍부하다. 시험 삼아 돌렸을 때 현재 코드에서 실제로 손볼 곳을 찾아냈다(템플릿 안의 값 타입, `!` 단정 등).
- TS를 내리는 비용은 이 규모에서 작다고 확인했다.

### 설정

| 항목 | 값 | 이유 |
|---|---|---|
| 한 줄 길이 | 100자 (Prettier `printWidth` + ESLint `max-len`) | 저장소 주인 결정. Prettier는 긴 문자열 템플릿을 자르지 않아서 `max-len`으로 템플릿까지 검사한다. 일반 문자열(문제 은행 문장 같은 데이터)은 예외. `max-len`은 ESLint 8.53부터 폐기 예정이고 11.0까지 제공된다. 그 뒤에는 `@stylistic/eslint-plugin`으로 옮긴다. 주의: `ignoreStrings`는 문자열이 하나라도 들어 있는 줄 전체를 빼므로, 템플릿이 있는 줄도 같이 빠질 수 있다. 정리 중 이렇게 빠진 줄을 문자 수로 따로 세어 확인했다 |
| 따옴표 | 작은따옴표 | 기존 코드와 같게 |
| ESLint 기본 규칙 | `@eslint/js` recommended + typescript-eslint `strictTypeChecked`, `stylisticTypeChecked` | |
| 이름 | `id-length` 최소 2자(반복 변수 `i j k n`, 무시용 `_` 예외), `naming-convention` | 원본의 한 글자 이름을 없앤다 |
| 함수 크기 | `complexity` 10, `max-depth` 3, `max-lines-per-function` 60, `max-params` 4 | 긴 함수를 단계별로 나누게 한다 |
| 구조 분해로 빼낸 변수 | 쓰지 않아도 허용 (`no-unused-vars`의 `ignoreRestSiblings`) | `const { a, ...rest } = x`로 필드를 빼는 흔한 방법이라서 |
| 템플릿 안 숫자 | 허용 | 프렛 번호, 반음 수를 문장에 넣는 일이 많다 |
| 테스트 파일 | `!` 단정, 타입 없는 값 사용, 함수 길이 제한을 끔 | 원본 코드를 `node:vm`으로 실행해 타입 없는 값을 비교하고, 표 형태의 긴 테스트가 있다 |
| `test/helpers/original.ts` | 이름 규칙을 끔 | 원본 함수를 원본 이름(`N`, `NS`, `ns` 등) 그대로 불러 비교하는 파일이라서 |
| Markdown | Prettier 대상에서 뺌 | 문서 표가 통째로 다시 정렬되는 diff를 피한다 |
| CI | `lint`와 `format:check`를 필수 검사로 (저장소 주인 결정) | T5(#6)에서 적용 |

규칙 값(복잡도 10, 함수 60줄 등)은 Claude가 정한 출발점이다. 정리하면서 맞지 않는 곳이 생기면 이 표를 고치고 이유를 적는다.

## 감수한 비용

- TypeScript 7의 속도 이점을 잃는다([0003](0003-build-and-test.md)).
- 도구가 3개라서 설정 파일과 개발 의존성이 늘어난다.
- 린트 실행이 Biome보다 느리다. 이 규모에서는 문제가 되지 않는다.

## 버전

공개 2주가 지난 버전 중 최신으로 고정했다: eslint 10.15.0, @eslint/js 10.0.1, typescript-eslint 8.72.2, prettier 3.10.1, typescript 6.0.3.

## 근거

- npm 레지스트리: 각 패키지의 버전과 공개일, typescript-eslint의 peer dependency 범위(`typescript >=4.8.4 <6.1.0`)
- [typescript-eslint 이슈 #12518](https://github.com/typescript-eslint/typescript-eslint/issues/12518)
- [tsgolint (oxlint 타입 검사)](https://github.com/oxc-project/tsgolint)
- 실측: 저장소 복사본에서 ESLint, Biome 2.6.7을 같은 파일에 실행

## 확인하지 못한 것 (추론)

- Biome의 포맷 결과가 Prettier와 얼마나 같은지, 타입 정보를 쓰는 검사를 어디까지 지원하는지. B를 고르지 않아 더 확인하지 않았다.
