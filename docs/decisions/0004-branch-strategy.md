# 0004. 브랜치 전략: GitHub Flow + 할 일마다 이슈

- 날짜: 2026-11-29
- 상태: 채택
- 결정: 저장소 주인
- 제안: Claude (대안 비교와 추천)

## 배경

PR #1까지는 브랜치 전략을 정하지 않은 채 Claude가 관례대로 `main`에서 작업 브랜치를 바로 땄다. 저장소 주인이 이를 짚고 전략을 정하자고 했다. 조건은 CI/CD를 쓰고, `main` 머지 시 서버 한 대에 자동 배포하는 것이다([0001](0001-server.md), [0002](0002-deploy.md)).

## 검토한 대안

| 항목 | GitHub Flow | Git Flow | 트렁크 기반 |
|---|---|---|---|
| 구조 | `main` + 짧게 쓰는 작업 브랜치 | `main` + `develop` + `feature/`, `release/`, `hotfix/` | `main`에 아주 짧은 브랜치나 직접 커밋 |
| CI 실행 | PR마다, `main` 머지 시 | 같은 변경이 `develop`, `release`, `main`을 거치며 여러 번 | 커밋마다 |
| CD | `main` 머지 → 운영 | 보통 `develop` → 스테이징, `main` → 운영. 환경 두 개가 있어야 제 역할 | `main` → 운영 |
| 운영까지 가는 길 | 브랜치 → PR → `main` | `feature` → `develop` → `release` → `main` → `develop`에 다시 합침 | 커밋 → `main` |
| 긴급 수정 | 일반 작업과 같음 | `hotfix`를 `main`과 `develop` 양쪽에 합쳐야 함 | 일반 작업과 같음 |
| 포트폴리오에서 | 이슈 → PR → CI → 배포가 한 줄로 이어짐 | 스테이징·릴리스 절차가 보이지만 PR이 두 배 | PR과 리뷰 흔적이 적음 |
| 1단계 추가 비용 | 없음 | 스테이징 환경, CD 두 개, IAM 분리 | 없음 |

## 결정과 이유

**GitHub Flow. 할 일마다 이슈를 만들고, 이슈마다 브랜치 → PR → `main` 머지.**

- `main` 머지 = 배포라는 기존 설계와 바로 맞는다.
- 혼자 작업하고 배포 환경이 하나라서 Git Flow의 `develop`, `release`가 할 일이 거의 없다.
- Git Flow를 만든 Vincent Driessen도 2020년 원문에 덧붙인 글에서 "지속적으로 배포하는 팀이라면 훨씬 단순한 흐름(예: GitHub Flow)을 쓰라"고 했다. 예외로 든 것은 명시적으로 버전을 매기거나 여러 버전을 동시에 유지하는 소프트웨어인데, 이 앱은 해당하지 않는다.
- 할 일마다 이슈를 두는 이유(저장소 주인): 나중에 확인하기 편하다. 이슈 → 브랜치 → PR → 커밋이 GitHub 화면에서 서로 연결된다.

### 규칙

| 항목 | 규칙 |
|---|---|
| 이슈 | 할 일마다 하나. 할 일, 완료 기준을 적는다 |
| 브랜치 이름 | `<종류>/<이슈번호>-<설명>`. 종류: `feat`, `fix`, `docs`, `test`, `ci`, `chore` |
| PR | 본문에 `Closes #이슈번호`. PR 템플릿 칸을 채운다 |
| 머지 방식 | 머지 커밋, squash, rebase 모두 허용. 저장소 주인이 되돌리기(revert)에 대비해 열어 두기로 했다. 작은 커밋 기록을 남기려면 머지 커밋을 쓴다 |
| `main` 보호 | PR 필수, 필요한 승인 수 0(혼자서는 자기 PR을 승인할 수 없음), 관리자에게도 적용, 강제 push·삭제 금지, CI `check` 통과 필수(strict: `main`보다 뒤처진 브랜치는 최신으로 맞춘 뒤 머지) |
| 머지 후 | 브랜치 자동 삭제 |

`main` 보호와 자동 삭제는 2026-11-29 저장소 주인의 허락을 받아 Claude가 `gh api`로 설정했고, 설정값을 다시 읽어 확인했다.

CI 통과 필수는 T5(#6)에서 CI가 처음 통과한 뒤 같은 방식으로 추가했다(2026-11-29). 처음에 Claude가 준 명령(`PATCH .../required_status_checks`)은 필수 검사가 한 번도 켜진 적 없는 브랜치에서는 404로 실패했다. 현재 규칙을 읽은 뒤 기존 값을 모두 담아 `PUT .../protection`으로 다시 설정했다.

## 감수한 비용

- 운영에 내보내기 전에 검증할 스테이징 환경이 없다. 대신 운영 배포 직전 사람 승인(GitHub Environments)을 T6에서 검토한다.
- 2단계에서 DB 스키마 변경처럼 운영 전에 시험해야 할 일이 생기면 스테이징 환경을 추가하고 이 결정을 다시 본다.

## 확인한 근거

- [A successful Git branching model, Note of reflection (2020-03-05)](https://nvie.com/posts/a-successful-git-branching-model/)
- [GitHub Docs: GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow)

## 확인하지 못한 것 (추론)

- ~~공개 저장소에서 GitHub Environments의 배포 전 승인을 무료로 쓸 수 있는지~~ → 쓸 수 있다. [GitHub 문서](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments): 무료 플랜은 공개 저장소에서 필수 승인자 사용 가능 (2026-11-29 확인, [0006](0006-aws-setup.md)에서 채택)
