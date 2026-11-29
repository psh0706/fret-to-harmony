# 결정 기록

큰 결정(구조, 라이브러리, 데이터 저장 방식, 배포 방식)마다 하나씩 남긴다. AI가 대안을 비교해 제안하고, 저장소 주인이 정한다.

| 번호 | 제목 | 상태 |
|---|---|---|
| [0001](0001-server.md) | 서버: EC2 한 대에 Nginx로 정적 파일 서빙 | 채택 |
| [0002](0002-deploy.md) | 배포: GitHub Actions → OIDC → S3 → SSM | 채택 |
| [0003](0003-build-and-test.md) | 빌드와 테스트: Vite + TypeScript + Vitest (SSR은 2단계에서) | 채택 |
| [0004](0004-branch-strategy.md) | 브랜치 전략: GitHub Flow + 할 일마다 이슈 | 채택 |
| [0005](0005-lint-format.md) | 린터와 포매터: ESLint + typescript-eslint + Prettier | 채택 |
| [0006](0006-aws-setup.md) | AWS 자원 구성: 콘솔로 직접 생성, t4g.micro, 배포 전 승인 | 채택 |
| [0007](0007-ai-log-unit.md) | ai-log 단위: 작업(이슈·PR)마다 파일 하나 | 채택 |

## 형식

```
# 번호. 제목
- 날짜 / 상태 / 결정한 사람 / 제안한 쪽
## 배경
## 검토한 대안 (장단점)
## 결정과 이유
## 감수한 비용
## 확인한 근거 / 확인하지 못한 것(추론)
```
