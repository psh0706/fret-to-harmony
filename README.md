# 지판에서 화성까지 (fret-to-harmony)

베이스·기타 지판의 음 이름부터 음정, 스케일, 코드, 다이어토닉, 기능, 2-5-1, 텐션까지 단계별로 깨는 화성학 퀴즈 게임입니다.

> **진행 상황:** 1단계 진행 중. 원본 이관, 모듈 분리와 테스트, CI, AWS EC2 자동 배포(CD)까지 마쳤고, 도메인·HTTPS([#17](https://github.com/psh0706/fret-to-harmony/issues/17))와 마무리가 남았습니다. 할 일별 상태는 [이슈 목록](https://github.com/psh0706/fret-to-harmony/issues?q=is%3Aissue)에 있습니다.
> 지금 서비스 주소: https://fret-to-harmony.netlify.app/ (AWS 서버는 도메인과 HTTPS를 붙인 뒤 이 자리에 적습니다)

---

## 이 저장소를 읽는 법

이 저장소는 게임 자체보다 **AI 코딩 에이전트(Claude Code)와 일하는 방식**을 보여 주려고 만든 포트폴리오입니다. 검토하시는 분이 "사람이 무엇을 결정했고, AI가 무엇을 했고, 결과를 어떻게 검증했는지"를 저장소 안의 기록만으로 따라갈 수 있게 정리했습니다.

### 역할 분담

| 저장소 주인 (사람) | Claude (AI 에이전트) |
|---|---|
| 무엇을 만들지, 범위, 설계 기준을 정한다 | 원본 분석, 대안 비교, 근거 조사, 코드와 문서 작성 |
| 대안 중 하나를 고른다 | 추천은 하되 결정은 사람에게 묻는다 |
| 결과를 확인하고, 의심 가는 부분은 반론한다 | 반론을 받으면 바로 수긍하지 않고 근거를 확인한 뒤 답한다 |
| PR을 머지하고, 서버와 계정 작업을 승인한다 | 서버·저장소에 영향을 주는 작업은 실행 전에 확인을 받는다 |

### 5분 코스

| 순서 | 볼 곳 | 여기서 보이는 것 |
|---|---|---|
| 1 | [CLAUDE.md](CLAUDE.md) | AI에게 준 작업 규칙. 확실하지 않으면 "근거 확인 → 추론 표시 → 사람에게 질문" 순서를 따르게 한 것 |
| 2 | [결정 기록](docs/decisions/) | 결정마다 검토한 대안, 고른 이유, 감수한 비용, 확인한 근거. 머리말에 **결정한 쪽(사람)과 제안한 쪽(AI)**을 나눠 적었습니다 |
| 3 | [PR 목록](https://github.com/psh0706/fret-to-harmony/pulls?q=is%3Apr) | PR 설명의 **"사람이 정한 것 / AI가 한 것 / 사람이 확인한 것"** 칸 |
| 4 | [원본과 지금 비교](https://github.com/psh0706/fret-to-harmony/compare/v0-original...main) | 첫 커밋(`v0-original` 태그)은 원본 그대로입니다. 이후의 모든 변경이 이 비교에 diff로 보입니다 |
| 5 | [협업 기록](docs/ai-log/) | 작업(이슈·PR)별로 요청 → AI의 첫 제안 → 사람이 짚은 부분 → 확인한 근거 → 결론. **AI가 틀린 것도 지우지 않고 남깁니다.** 첫 기록: [1단계 계획과 문서 뼈대](docs/ai-log/2026-11-24-phase1.md). AI의 안내가 틀려 비용이 생긴 일까지 담긴 기록: [T6 AWS 배포](docs/ai-log/2026-11-30-t6-deploy.md) |

### 기록에서 찾을 수 있는 표시

| 표시 | 뜻 |
|---|---|
| 결정 기록 머리말의 "결정: 저장소 주인 / 제안: Claude" | 누가 정했고 누가 제안했는지 |
| "추론" | 공식 문서·코드·실행 결과로 확인하지 못한 내용. 무엇을 확인하지 못했는지 함께 적습니다 |
| 커밋의 `Co-Authored-By: Claude` | AI가 내용을 함께 쓴 커밋. 원본 이관 커밋처럼 AI가 내용을 쓰지 않은 커밋에는 붙이지 않았습니다 |
| 이슈 → 브랜치(`<종류>/<이슈번호>-<설명>`) → PR(`Closes #번호`) | 할 일 하나가 어떻게 처리됐는지 이어서 볼 수 있습니다 ([결정 0004](docs/decisions/0004-branch-strategy.md)) |

### 예시: AI의 추천이 사람의 질문으로 바뀐 경우

[결정 0003](docs/decisions/0003-build-and-test.md)에서 Claude는 처음에 "1단계는 번들러 없이"를 추천했습니다. 저장소 주인이 "나중에 구조를 개편하느니 미리 넣는 게 낫지 않나"를 짚었고, Claude가 "2단계에 TypeScript나 프레임워크를 쓸 계획이 있는지"를 되물었습니다. 그 답("TS + SSR 구조를 경험해 보고 싶다")에 따라 추천이 "Vite + TS는 지금, SSR은 서버 DB가 생기는 2단계에"로 바뀌었습니다. 비교한 세 안과 각 안의 비용이 결정 기록에 남아 있습니다.

---

## 서비스 소개

- 9개 월드, 44개 스테이지, 스테이지마다 10문제
- 베이스(4현)와 기타(6현) 지판 모드
- 지판을 눌러 답하는 문제, 귀로 듣는 문제, 오답별 설명

기획 정본은 [docs/SPEC.md](docs/SPEC.md)입니다. 코드와 SPEC이 다르면 SPEC을 먼저 고칩니다.

## 저장소 구조

```
CLAUDE.md                 AI 에이전트 작업 규칙
docs/SPEC.md              기획 정본 (음악 이론 표기 기준 포함)
docs/decisions/           결정 기록
docs/ai-log/              작업별 협업 기록
docs/manual-check.md      화면 동작 확인 체크리스트 (SPEC 기준)
docs/reviews/             코드 리뷰 기록 (찾은 것, 재현, 처리)
docs/deploy/              AWS 콘솔 작업 안내, IAM 정책 참고 사본
deploy/                   서버 배포·되돌리기 스크립트, Nginx 설정
index.html                Vite 진입점 (원본 단일 파일은 v0-original 태그에)
src/theory/               음악 이론 계산 (TS 순수 함수)
src/quiz/                 문제 생성 (시드 RNG를 받는 순수 함수)
src/ui/                   화면, 소리, 저장 (DOM은 여기서만)
src/ui/screens/           홈, 레슨, 문제, 결과 화면
src/shared/               공통 도우미 (배열 범위 검사 등)
test/theory/              원본 동등성 테스트, 정답표 테스트
test/quiz/                문제 생성 원본 동등성 테스트
test/ui/                  저장 형식 호환 테스트
test/deploy/              배포 스크립트 테스트 (CI에서 실행)
.github/                  PR 템플릿, CI·CD·Rollback 워크플로
```

## 실행 방법

Node.js 22 이상이 필요합니다(CI는 `.nvmrc`의 Node 26 LTS).

```bash
npm ci
npm run dev         # 로컬 실행 (http://localhost:5173/)
npm test            # 테스트 (원본 동등성 + 정답표 + 저장 형식)
npm run typecheck   # 타입 검사
npm run lint        # 린트
npm run format      # 포맷 (검사만: npm run format:check)
npm run build       # 배포용 빌드 → dist/
```

## 어떻게 만들었나

### 출발점

원본은 저장소 주인이 Claude 아티팩트로 만든 `index.html` 한 파일(약 1,100줄)입니다. 첫 커밋(`v0-original` 태그)에 수정 없이 남겼습니다.

### 사람이 정한 것 / AI에 맡긴 것 / 검증 방법 / 걸린 시간

> 1단계를 마치면 채웁니다. 그때까지는 위 "이 저장소를 읽는 법"의 기록을 봐 주세요.

## 다음 단계

> 1단계를 마치면 정직하게 채웁니다. 현재 후보: SSR 프레임워크 도입, API 서버와 DB, 학습 기록 저장, 틀린 문제 복습 주기, HTTPS(도메인), 로그인.
