# AWS 콘솔 작업 안내

[결정 0006](../decisions/0006-aws-setup.md)에 따라 AWS 자원은 저장소 주인이 콘솔에서 직접 만든다. 이 문서는 그 순서와 이유다.

- 콘솔 화면의 메뉴 이름과 배치는 바뀔 수 있다. 다르게 보이면 이 문서를 고친다. 아래 메뉴 이름은 2026-11-29 한국어 콘솔에서 실제로 본 이름이다(괄호 안은 영어).
- 같은 이메일로 AWS Builder ID와 루트 로그인이 함께 걸려 있으면, 같은 브라우저에서 섞어 쓸 때 400 오류가 날 수 있다. 이 계정은 시크릿 창에서 **Sign in with root user**로 로그인한다.
- 계정 ID, 역할 ARN, 버킷 이름, 인스턴스 ID는 저장소에 적지 않는다. GitHub Environment 변수에만 넣는다(CLAUDE.md).
- 정책 JSON의 `ACCOUNT_ID`, `BUCKET_NAME`, `INSTANCE_ID`는 붙여 넣을 때 실제 값으로 바꾼다.
- [`iam/`](iam/)의 JSON은 콘솔에 붙여 넣은 정책의 **참고용 사본**이다. 어떤 코드도 읽지 않고, 콘솔과 자동으로 맞춰지지 않는다. 권한을 바꿀 때는 이 파일을 PR로 먼저 고친 뒤 콘솔에 반영한다. 자동으로 맞추는 방식(IaC)은 2단계에서 검토한다.

## 전체 그림

```mermaid
flowchart LR
  gha["GitHub Actions<br/>(production 환경, 승인 후)"] -- "OIDC 토큰" --> role["배포 역할<br/>fret-to-harmony-deploy"]
  role -- "업로드" --> s3[("S3 버킷<br/>releases/")]
  role -- "명령 요청" --> ssm["SSM Run Command"]
  ssm --> ec2["EC2 t4g.micro<br/>서버 역할 fret-to-harmony-server"]
  ec2 -- "다운로드" --> s3
  user["방문자"] -- "HTTP 80" --> eip["Elastic IP"] --> ec2
```

| 순서 | 만드는 것 | 왜 |
|---|---|---|
| 0 | 루트 MFA, 결제 알림 | 계정이 털리거나 요금이 새는 것을 먼저 막는다 |
| 1 | S3 버킷 | 빌드 결과를 서버에 넘겨주는 중간 보관소 |
| 2 | 서버 역할 (IAM) | EC2가 SSM 명령을 받고, S3에서 빌드 결과를 읽게 한다 |
| 3 | EC2 + 보안 그룹 + Elastic IP | 사이트를 서빙하는 서버. 들어오는 문은 80번 하나 |
| 4 | OIDC 공급자 (IAM) | AWS가 "GitHub이 발급한 토큰을 믿는다"고 등록 |
| 5 | 배포 역할 (IAM) | GitHub Actions가 저장된 키 없이 빌려 쓰는 권한 |
| 6 | GitHub Environment `production` | 배포 직전 승인, 배포에 쓰는 값 |

## 계정 확인 (먼저)

이 문서는 **"Sign up for AWS (advanced)"로 만든 일반 계정** 기준이다([결정 0006](../decisions/0006-aws-setup.md)). 간편 가입("Sign up for AWS (new)", 프로젝트 방식) 계정은 리전을 고를 수 없고 루트 사용자가 없어서 이 문서대로 되지 않는다.

- 가입: https://signin.aws.amazon.com/signup?request_type=register
- 계정 메뉴(오른쪽 위)에 **Security credentials**가 있고, 리전 선택 메뉴에서 **Asia Pacific (Seoul)**을 고를 수 있으면 맞는 계정이다.

## 0. 계정 보호

1. **루트 계정 MFA**: 오른쪽 위 계정 이름 → Security credentials → Multi-factor authentication(MFA) → Assign MFA device.
2. **결제 알림**: Billing and Cost Management → 예산(Budgets) → 예산 생성
   - 사용자 지정(고급) → 비용 예산
   - 기간 월별, 예산 갱신 유형 **기본 예산**(매달 반복. "만료 예산"은 종료일 뒤 끝난다), 금액 고정 **$15**
   - 범위 **모든 AWS 서비스**, 요금 집계 기준 **일반요금**(Unblended)
   - 알림 1: 실제 비용 80% / 알림 2: 예측 비용 100%, 받을 이메일 입력
   - 태그는 필요 없다
3. (추천) 평소 작업은 루트 계정 대신 관리자 권한 사용자로 한다. 루트 계정은 권한 제한이 없어서 털리면 피해가 가장 크다. 이번 단계에서 할지는 저장소 주인이 정한다.

## 1. S3 버킷

오른쪽 위 리전을 **아시아 태평양(서울) ap-northeast-2**로 맞춘 뒤 S3 → Create bucket.

| 항목 | 값 | 이유 |
|---|---|---|
| 버킷 네임스페이스 | **계정 리전 네임스페이스** | 이름 뒤에 `-<계정ID>-ap-northeast-2-an`이 자동으로 붙고 이 계정만 쓸 수 있다. 버킷을 지운 뒤 남이 같은 이름을 가져가는 일이 없다([S3 문서](https://docs.aws.amazon.com/AmazonS3/latest/userguide/gpbucketnamespaces.html), 2026-03 도입, 추가 비용 없음) |
| 이름 | `fret-to-harmony-releases` (뒷부분 자동) | |
| Block all public access | **켬** (기본값) | 빌드 결과는 서버만 읽는다. 공개할 이유가 없다 |
| Versioning | 끔 | 파일 이름에 커밋 SHA가 들어가 덮어쓸 일이 없다 |
| Default encryption | SSE-S3 (기본값) | |

만든 뒤: 버킷 → Management → Create lifecycle rule
- 이름 `expire-releases`, 범위: Prefix `releases/`
- Expire current versions of objects: **30일**

## 2. 서버 역할 (EC2가 빌려 쓰는 권한)

IAM → Roles → Create role
1. Trusted entity: AWS service → Use case **EC2**
2. 권한: **AmazonSSMManagedInstanceCore** 검색해 체크 (SSM 에이전트가 명령을 받는 데 필요한 AWS 관리형 정책)
3. 이름: `fret-to-harmony-server` → Create role
4. 만든 역할 → Add permissions → Create inline policy → JSON 탭에 [`iam/server-role-s3-read.json`](iam/server-role-s3-read.json) 붙여 넣기 (`BUCKET_NAME` 바꾸기) → 이름 `read-release-archives`

이 역할이 할 수 있는 것: SSM 명령 받기, 버킷의 `releases/` 아래 파일 읽기. 그 외에는 없다.

## 3. EC2 서버

EC2 → Launch instance

| 항목 | 값 | 이유 |
|---|---|---|
| 이름 | `fret-to-harmony` | |
| AMI | **Amazon Linux 2023**, 아키텍처 **64-bit (Arm)** | t4g는 ARM. SSM 에이전트가 보통 미리 설치돼 있다 |
| 인스턴스 유형 | **t4g.micro** | 결정 0006. 서울 온디맨드 Linux $0.0104/시간(콘솔 표시). 유료 계정이라 "프리 티어" 표시는 없다 |
| Key pair | **Proceed without a key pair** | SSH를 쓰지 않는다. 접속은 SSM Session Manager |
| Network settings → Firewall | Create security group, 이름 `fret-to-harmony-web` | |
| ├ Allow SSH traffic | **체크 해제** | 22번을 열지 않는다(결정 0002). 콘솔 기본값이 체크라 꼭 끈다 |
| └ Allow HTTP traffic from the internet | **체크** | 80번만 연다. 오른쪽 요약에는 규칙 대신 "새 보안 그룹"으로만 보인다. 규칙은 만든 뒤 인스턴스 → 보안 탭에서 확인한다 |
| Storage | 8 GiB gp3 (기본값) | |
| Advanced details → IAM instance profile | **fret-to-harmony-server** | 2단계에서 만든 역할 |

Launch 후:
1. **Elastic IP(탄력적 IP)**: EC2 → 네트워크 및 보안 → 탄력적 IP → 할당 → 만든 IP 선택 → Associate → 인스턴스 `fret-to-harmony`. 이 IP가 사이트 주소다. 서버를 없앨 때는 IP도 **Release**해야 요금이 멈춘다.
2. **SSM 연결 확인** (몇 분 걸릴 수 있다): Systems Manager → Fleet Manager에 인스턴스가 Online으로 보이는지.
3. **서버 안 확인**: EC2 → 인스턴스 → Connect → Session Manager → Connect. 열린 창에서:
   ```
   sudo systemctl status amazon-ssm-agent
   aws --version
   ```
   첫 줄에 `active (running)`, 둘째 줄에 버전이 나오면 된다. 배포 스크립트가 서버의 AWS CLI로 S3에서 파일을 받는다.

## 4. OIDC 공급자

IAM → **ID 제공업체**(Identity providers) → 공급자 추가
- Provider type: **OpenID Connect**
- Provider URL: `https://token.actions.githubusercontent.com`
- Audience: `sts.amazonaws.com`
- "신뢰할 수 있는 자격 증명 전파" 섹션은 기본값 그대로 둔다

계정마다 한 번만 만든다.

## 5. 배포 역할 (GitHub Actions가 빌려 쓰는 권한)

IAM → Roles → Create role
1. Trusted entity: **Custom trust policy** → [`iam/deploy-role-trust.json`](iam/deploy-role-trust.json) 붙여 넣기 (`ACCOUNT_ID` 바꾸기)
   - `sub` 조건이 이 저장소의 `production` 환경만 허용한다. 이 저장소는 2026-07-15 이후 만들어져 저장소·소유자 번호가 붙은 형식이다(GitHub API로 확인: `repo:psh0706@47502552/fret-to-harmony@1469025524`).
2. 권한은 건너뛰고 이름 `fret-to-harmony-deploy` → Create role
3. 만든 역할 → Add permissions → Create inline policy → JSON에 [`iam/deploy-role-permissions.json`](iam/deploy-role-permissions.json) 붙여 넣기 (`BUCKET_NAME`, `ACCOUNT_ID`, `INSTANCE_ID` 바꾸기) → 이름 `deploy-fret-to-harmony`

이 역할이 할 수 있는 것: 버킷 `releases/`에 업로드, 이 인스턴스 하나에만 셸 명령 보내기, 명령 결과 읽기.

## 6. GitHub Environment

저장소 Settings → Environments → New environment → 이름 **`production`**

| 항목 | 값 |
|---|---|
| Required reviewers | 저장소 주인 계정 |
| Prevent self-review | **끔** (머지한 사람이 승인한다) |
| Allow administrators to bypass | **끔** |
| Deployment branches and tags | Selected branches → `main` |

같은 화면 아래 Environment variables에 추가:

| 이름 | 값 |
|---|---|
| `AWS_REGION` | `ap-northeast-2` |
| `AWS_DEPLOY_ROLE_ARN` | 5단계 역할의 ARN |
| `DEPLOY_BUCKET` | 1단계 버킷 이름 |
| `EC2_INSTANCE_ID` | 3단계 인스턴스 ID (`i-`로 시작) |
| `SITE_URL` | `http://<Elastic IP>` |

비밀값이 아니라서 Secrets가 아니라 Variables에 둔다. 저장소 파일에는 적지 않는다.

## 다 만든 뒤

Claude에게 "콘솔 작업 끝"이라고 알리고, 다음을 공유한다(값 자체는 적지 않아도 된다).
- 3단계 확인 결과 (`amazon-ssm-agent` 상태, `aws --version` 결과)
- t4g.micro에 프리 티어 표시가 있었는지
- 다르게 보였던 화면이나 막힌 곳
