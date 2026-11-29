# 0006. AWS 자원 구성: 콘솔로 직접 생성, t4g.micro, 배포 전 승인

- 날짜: 2026-11-29
- 상태: 채택
- 결정: 저장소 주인
- 제안·조사: Claude

## 배경

[0001](0001-server.md)(EC2 한 대, 서울)과 [0002](0002-deploy.md)(OIDC → S3 → SSM)를 실제로 만들기 전에 정할 것들이다.

## 결정

| 항목 | 결정 | 이유 |
|---|---|---|
| 계정 | **Sign up for AWS (advanced)로 만든 일반 계정** (아래 추가 결정) | |
| 자원 만드는 방법 | **AWS 콘솔에서 직접 만들고**, 단계별 안내([docs/deploy/aws-setup.md](../deploy/aws-setup.md))로 기록 | 저장소 주인이 AWS를 익히려고. 코드로 정의(CloudFormation, Terraform)하는 방식은 2단계에 검토 |
| 인스턴스 | **t4g.micro** (ARM, Graviton2, 2 vCPU, 1 GiB) | 같은 사양의 t3.micro보다 저렴. 정적 사이트(앞으로 비슷한 개인 포트폴리오 사이트 하나 더 포함)에는 충분하다고 봄(추론) |
| 결제 알림 | 월 $15 예산, 실제 80%·예상 100%에서 메일 | 예상 월 비용 약 $10~12에 여유를 둠 |
| 배포 전 승인 | GitHub Environment **`production`**, 승인자 = 저장소 주인 | CLAUDE.md의 "배포 실행 전 확인"을 GitHub이 강제하게 한다 |
| 본인 승인 금지 | 끔 | 머지하는 사람과 승인하는 사람이 같다 |
| 관리자 우회 | 끔 | 관리자도 승인 없이 배포하지 못하게 |
| 배포 가능한 브랜치 | `main`만 | |
| CD 실행 방식 | CD 워크플로 안에서 검사·빌드 → 승인 대기 → 배포 | 배포하는 파일이 방금 검사한 바로 그 파일 |
| 서버에 남길 이전 버전 | 5개 | 되돌릴 때 링크만 바꾼다 |
| 되돌리기 | `workflow_dispatch`로 직전 버전 되돌리기 (승인 포함) | 서버 접속 없이 |
| S3 빌드 결과 | 30일 뒤 자동 삭제 | 비용 |
| Nginx 캐시 | `index.html`은 `no-cache`, `/assets/*`(내용 해시 이름)는 1년 | [0003](0003-build-and-test.md) |
| 배포 후 확인 | CD 마지막에 사이트에 요청해 200과 새 버전 확인 | "명령이 끝났다"가 아니라 "사이트가 응답한다"로 판단 |
| 서버 접속 | SSH 키 없음. 필요하면 SSM Session Manager | 22번 포트를 열지 않는다 |
| 디스크 | 기본 8GB gp3 | |
| 자원 이름 | 공용 자원은 `portfolio-*`, 사이트 전용 자원은 `fret-to-harmony-*` (아래 추가 결정) | 같은 서버에 다른 포트폴리오 사이트를 올릴 수 있게 |

## 추가 결정 (2026-11-29): AWS 계정 가입 방식

저장소 주인이 처음 만든 계정은 **"Sign up for AWS (new)"**(간편 가입)였다. 콘솔 작업 중 안내와 화면이 달라 확인해 보니 다음과 같았다. Claude가 안내 문서를 기존 방식 기준으로 쓰기 전에 계정 종류를 확인하지 않은 것이 원인이다.

| 간편 가입(new)에서 | 이 프로젝트에 미치는 영향 |
|---|---|
| 리전은 주소 국가로 배정되고 바꿀 수 없다. 한국은 시드니(ap-southeast-2) | 결정 0001(서울)과 맞지 않는다 |
| 루트 사용자가 없다(AWS Builder ID가 주인). IAM 콘솔 사용자를 만들 수 없다 | 일반적인 AWS 계정 구조와 다르다 |
| OIDC 공급자 지원 여부가 문서에 없다 | 결정 0002가 막힐 수 있다 |
| 고급 기능을 켜면 리전 선택이 되지만 되돌릴 수 없고 지출 상한이 없어진다 | |

| 안 | 내용 |
|---|---|
| A | 지금 계정 그대로 시드니 |
| B | 지금 계정에서 고급 기능 활성화 (되돌릴 수 없음) |
| **C (채택)** | **"Sign up for AWS (advanced)"로 새 계정을 만든다** |

C를 고른 이유(처음 판단): 실무에서 쓰는 일반적인 계정 구조(루트 + MFA, IAM)를 그대로 익힐 수 있고, 되돌릴 수 없는 선택을 하지 않으며, 서울 리전과 OIDC가 문서대로 동작한다. 서울(ap-northeast-2)은 기본으로 켜져 있고 끌 수 없는 리전이다([AWS 리전 관리](https://docs.aws.amazon.com/accounts/latest/reference/manage-acct-regions.html)). 간편 가입 계정에는 자원을 만들지 않고, 나중에 AWS Settings에서 프로젝트를 닫는다.

### 그 뒤 경과: 크레딧 100 USD를 잃음

1. advanced로 새 계정을 가입하려 하자 "신규 고객 크레딧 대상이 아님(기존 계정과 연결된 정보)"이 나왔다. AWS 프리 티어 약관상 크레딧은 한 사람(계정 하나)만 받는다. Claude는 새 계정을 추천하기 전에 이 약관을 확인하지 않았다.
2. 저장소 주인이 크레딧을 살리려고 B(첫 계정 고급 기능 활성화)를 시도했다. 유료 플랜 업그레이드 뒤에는 크레딧 100 USD가 남아 있었지만, **고급 기능을 활성화하자 프로젝트 계정과 관리 계정 모두에서 크레딧이 사라졌다.** 약관의 "무료 플랜 계정이 AWS Organizations에 가입하면 크레딧을 쓰거나 받을 수 없다"는 문장대로다(Claude가 이 문장을 찾은 것은 활성화 직전).
3. 결국 **크레딧이 없는 advanced 새 계정(단독 계정, 유료 플랜, 기본 지원)**을 쓰기로 했다. 처음 계정 쪽 조직(관리 계정, Identity Delegated Admin 계정, 프로젝트 계정)에는 자원을 만들지 않았다. 크레딧 재적용을 AWS Support에 요청할지는 저장소 주인이 정한다.

이 일에서 Claude가 잘못한 것:
- 콘솔 안내를 쓰기 전에 저장소 주인의 계정이 어떤 가입 방식인지 확인하지 않았다.
- 돈이 걸린 선택(새 계정, 활성화)을 추천하기 전에 약관을 먼저 확인하지 않았다.

근거: [AWS 프리 티어 약관](https://aws.amazon.com/free/terms/), [프리 티어 FAQ](https://aws.amazon.com/free/free-tier-faqs/), [가입 방식 비교](https://docs.aws.amazon.com/accounts/latest/reference/sign-up-for-aws.html), [프로젝트 리전](https://docs.aws.amazon.com/accounts/latest/reference/project-regions.html), [고급 기능 활성화](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html), [advanced 가입 절차](https://docs.aws.amazon.com/accounts/latest/reference/getting-started.html)

## 추가 결정 (2026-11-30): 공용 자원 이름

저장소 주인이 같은 EC2에 다른 포트폴리오 사이트를 올릴 수 있는지 물었다. Nginx가 사이트별 설정으로 나눠 서빙할 수 있지만, 모든 자원 이름이 `fret-to-harmony`라 다른 사이트까지 맡으면 헷갈린다. 아직 배포 전이라 바꾸는 수고와 위험이 가장 작을 때라고 보고 지금 바꾸기로 했다.

| 자원 | 구분 | 이름 |
|---|---|---|
| EC2 인스턴스 | 공용 | `fret-to-harmony` → **`portfolio-web`** (Name 태그만 수정) |
| 서버 역할 | 공용 | `fret-to-harmony-server` → **`portfolio-server`** (새로 만들어 교체, IAM 역할은 이름 변경 불가) |
| 보안 그룹 | 공용 | `launch-wizard-1` → **`portfolio-web`** (새로 만들어 교체, 이름 변경 불가) |
| S3 버킷, 배포 역할 | 사이트 전용 | 그대로 `fret-to-harmony-*`. 배포 역할은 `sub` 조건이 저장소 하나만 허용하므로 사이트마다 따로 둔다 |

GitHub Environment 변수(인스턴스 ID, 버킷, 배포 역할 ARN, 주소)는 바뀌지 않았다.

교체하며 생긴 일:
- 안내 문서에 보안 그룹 이름을 `fret-to-harmony-web`이라고 적었지만, 이름 칸을 바꾸라는 단계를 쓰지 않아 실제로는 콘솔 기본 이름 `launch-wizard-1`로 만들어져 있었다. Claude는 확인하지 않고 `fret-to-harmony-web`이 있다고 안내했다.
- 서버 역할을 바꾼 뒤 `aws sts get-caller-identity`가 새 역할을 보여 주자 옛 역할을 지웠는데, 그 뒤 Session Manager 접속이 되지 않았다(Fleet Manager는 Online). 재부팅하자 해결됐다. SSM 에이전트가 삭제된 옛 역할의 자격 증명을 들고 있었던 것으로 본다(추론). Claude가 옛 역할을 지우기 전에 에이전트까지 새 역할로 바뀌었는지 확인하는 단계(재부팅)를 안내하지 않았다. 바꾸는 순서는 [안내 문서](../deploy/aws-setup.md#서버-역할보안-그룹을-바꿀-때)에 넣었다.

## 검토한 대안

### 인스턴스

| | t4g.micro | t3.micro |
|---|---|---|
| CPU | ARM (Graviton2) | x86 (Intel) |
| vCPU / 메모리 | 2 / 1 GiB | 2 / 1 GiB |
| 시간당 (Vantage, 제3자) | 약 $0.0084 | 약 $0.0104 |
| 무제한 모드 초과 CPU | vCPU 시간당 $0.04 | vCPU 시간당 $0.05 |

- 둘 다 기본이 무제한 모드다. 24시간 평균 CPU가 기준(t4g.micro는 vCPU당 10%)을 넘으면 넘은 만큼 요금이 붙는다.
- 크기(micro → small)는 서버를 멈추고 바꿀 수 있지만, CPU 종류(ARM ↔ x86)는 AMI가 달라 서버를 새로 만들어야 한다.

## 예상 비용 (월 약 730시간)

| 항목 | 기준 | 예상 |
|---|---|---|
| EC2 t4g.micro | 켜져 있는 시간 × 서울 $0.0104 (인스턴스 생성 화면에서 확인) | 약 $7.6 |
| 공인 IPv4 | 보유 시간당 $0.005 (쓰지 않아도) | 약 $3.7 |
| EBS 8GB gp3 | GB-월 (서울 단가 미확인, 예시 단가 $0.08로 계산) | 약 $0.7 |
| S3, 트래픽(월 100GB까지 무료), SSM Run Command, IAM, Budgets 알림 | | 거의 $0 |
| **합계** | | **약 $12~13** |

처음에는 제3자 사이트(Vantage)의 $0.0084로 계산해 약 $10~12라고 했다. 인스턴스를 만들 때 콘솔에 나온 서울 실제 요금($0.0104)이 더 높았다. Vantage 값은 서울이 아닌 최저가 리전 값이었던 것으로 본다(추론).

## 감수한 비용

- 콘솔로 만들면 같은 구성을 다시 만들거나 바뀐 점을 추적하기 어렵다. 안내 문서로 보완한다.
- t4g는 ARM이라 2단계에서 Docker 이미지가 ARM을 지원해야 한다(Node.js, Nginx, Postgres 공식 이미지는 지원하는 것으로 알고 있음, 추론).
- 배포마다 승인을 눌러야 한다.

## 확인한 근거

- [AWS T4g](https://aws.amazon.com/ec2/instance-types/t4/): 사양, 기준 CPU 10%, 기본 무제한 모드
- [AWS 무제한 모드](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/burstable-performance-instances-unlimited-mode-concepts.html)
- [AWS EC2 요금](https://aws.amazon.com/ec2/pricing/on-demand/): 초 단위 과금, 초과 CPU 요금, 월 100GB 무료 트래픽
- [AWS VPC 요금](https://aws.amazon.com/vpc/pricing/): 공인 IPv4 $0.005/시간
- [AWS Budgets 요금](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/): 알림 무료
- [AWS Systems Manager 요금](https://aws.amazon.com/systems-manager/pricing/): EC2에서 Run Command 무료
- [GitHub 배포 환경](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments): 무료 플랜은 공개 저장소에서 필수 승인자 사용 가능, 본인 승인 금지 옵션
- [Vantage t4g.micro](https://instances.vantage.sh/aws/ec2/t4g.micro?region=ap-northeast-2), [t3.micro](https://instances.vantage.sh/aws/ec2/t3.micro?region=ap-northeast-2) (제3자)

## 확인하지 못한 것 (추론)

- 서울 리전의 EBS 정확한 단가 (EC2는 인스턴스 생성 화면에서 $0.0104로 확인)
