# 0002. 배포: GitHub Actions → OIDC → S3 → SSM

- 날짜: 2026-11-24
- 상태: 채택
- 결정: 저장소 주인
- 제안: Claude (대안 비교와 추천)

## 배경

`main`에 머지하면 EC2 서버([0001](0001-server.md))에 자동으로 배포돼야 한다. 공개 저장소라 비밀값 관리와 서버 노출 범위가 중요하다.

## 검토한 대안

| | ① SSH + rsync | ② OIDC + S3 + SSM | ③ 서버가 주기적으로 pull |
|---|---|---|---|
| 들어오는 포트 | 22번을 열어야 함 | 80번만 | 80번만 |
| 저장소 쪽 비밀값 | 만료 없는 SSH 개인 키 | 없음 (작업마다 만료되는 토큰) | 없음 |
| 권한 범위 | 키를 가진 쪽은 서버에서 무엇이든 가능 | IAM 정책으로 저장소, 브랜치, 버킷, 인스턴스를 좁힘 | 서버 권한 |
| 배포 결과 확인 | Actions 로그 | Actions 로그 + SSM 명령 기록 | CI에서 확인할 수 없음 |
| 준비 시간 | 약 15분 | 약 30~40분 | 약 15분 |

①의 22번 포트 문제: GitHub-hosted 러너는 공유 인프라의 동적 IP를 쓰고, GitHub 문서는 IP 허용 목록을 권장하지 않는다. 결국 22번을 넓게 열게 된다.

## 결정과 이유

**② OIDC + S3 + SSM.** 열린 SSH 포트와 만료 없는 키가 둘 다 남지 않는다. 배포 권한을 "이 저장소의 main 브랜치"로 좁힐 수 있다.

흐름:

1. `main` 머지 → CD 워크플로 시작
2. GitHub OIDC 토큰 → AWS STS → 배포 역할의 임시 자격 증명
3. 빌드 결과를 S3에 업로드
4. SSM Run Command로 서버에 배포 스크립트 실행 요청
5. 서버(서버 역할)가 S3에서 받아 새 릴리스 폴더에 풀고 링크를 교체
6. 워크플로가 SSM 결과와 HTTP 응답을 확인

IAM 역할은 두 개다.

| | 배포 역할 | 서버 역할 |
|---|---|---|
| 빌리는 쪽 | GitHub Actions | EC2 (인스턴스 프로파일) |
| 신뢰 조건 | 이 저장소의 `main`에서 온 OIDC 토큰만 | EC2 서비스 |
| 권한 | 배포용 S3 경로 쓰기, 이 인스턴스에 SSM 명령 | `AmazonSSMManagedInstanceCore`, 배포용 S3 경로 읽기 |

역할 ARN, 버킷 이름, 인스턴스 ID는 GitHub Variables에 두고 워크플로에서 이름으로 참조한다.

## 감수한 비용

- IAM 설정이 늘어난다. 저장소 주인이 AWS 개념을 익히면서 진행하므로 시간이 더 든다.
- 권한 오류가 나면 원인을 찾기가 SSH보다 어렵다.
- 1단계 시간이 모자라면 ①로 바꾸고 이 문서에 그 사실을 덧붙인다.

## 확인한 근거

- [GitHub IP 주소 안내](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-githubs-ip-addresses): "GitHub-hosted runners use dynamically assigned IP addresses from shared infrastructure", "We do not recommend allowing by IP address"
- [GitHub Actions OIDC 레퍼런스](https://docs.github.com/en/actions/reference/security/oidc): 신뢰 조건을 최소 하나 걸어야 함, 토큰에 만료(`exp`)가 있음
- [Systems Manager 인스턴스 권한 설정](https://docs.aws.amazon.com/systems-manager/latest/userguide/setup-instance-permissions.html)

## 확인하지 못한 것 (추론) → 2026-11-29 확인

- ~~고를 AMI에 SSM 에이전트가 기본 설치돼 있는지~~ → [AWS 문서](https://docs.aws.amazon.com/systems-manager/latest/userguide/ami-preinstalled-agent.html)에 Amazon Linux 2023이 "SSM Agent가 미리 설치돼 있을 가능성이 높은(likely)" AMI로 나온다. AMI 생성 시점에 따라 없을 수 있어 실제 서버(AL2023, arm64)에서 확인: `amazon-ssm-agent` active (running), 인스턴스 프로파일로 30분마다 자격 증명을 갱신하는 로그, `aws-cli/2.38.0` (2026-11-30).
- 이 저장소의 OIDC 토큰 `sub`는 저장소·소유자 번호가 붙은 형식이다(2026-07-15 이후 만든 저장소). GitHub API(`/actions/oidc/customization/sub`)로 확인: `repo:psh0706@47502552/fret-to-harmony@1469025524`. 신뢰 조건은 이 형식으로 쓴다.
