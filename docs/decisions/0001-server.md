# 0001. 서버: EC2 한 대에 Nginx로 정적 파일 서빙

- 날짜: 2026-11-24
- 상태: 채택
- 결정: 저장소 주인
- 제안: Claude (대안 비교와 추천)

## 배경

1단계 목표는 단일 HTML 앱을 Netlify에서 AWS 서버 한 대로 옮기는 것이다. "AWS 서버 한 대"는 처음부터 정해 둔 조건이다. 2단계에서 API와 DB를 붙일 수 있어야 한다.

## 검토한 대안

### 서버 종류

| | EC2 | Lightsail |
|---|---|---|
| 요금 | 인스턴스, 디스크, 트래픽, 공인 IPv4(시간당 $0.005)를 따로 계산 | 월 정액. $5(0.5GB), $7(1GB), $12(2GB). 공인 IPv4 포함 |
| SSM 연결 | IAM 인스턴스 프로파일만 붙이면 됨 | 바로 안 됨. 하이브리드 활성화 절차가 필요 |
| 확장 | AWS 다른 서비스와 바로 연결 | Lightsail 전용 상품 위주 |

### 서버 안의 구성

| 안 | 구성 | 장점 | 단점 |
|---|---|---|---|
| A | Nginx 정적 서빙만 | 가장 단순. 작은 인스턴스로 충분 | 서버를 쓰는 의미가 아직 적음 |
| B | Nginx + API + DB, systemd | 가볍고 디버깅이 쉬움 | 수작업 설정이 쌓여 다시 만들기 어려움 |
| C | Docker Compose | 재현성, 롤백 | 처음 설정이 많고 메모리를 더 씀 |

## 결정과 이유

- **EC2, 서울 리전(ap-northeast-2).** 배포 방식으로 SSM을 쓰기로 해서([0002](0002-deploy.md)), SSM에 바로 연결되는 EC2를 골랐다. Lightsail은 하이브리드 활성화 절차가 더 붙어 1단계 시간 안에 부담이 된다.
- **1단계는 A안(Nginx 정적 서빙).** 지금 앱은 서버 로직이 없다. 2단계에서는 SSR 프레임워크를 도입하기로 해서([0003](0003-build-and-test.md)) Node 프로세스를 운영해야 한다. 그때 C안(Docker Compose)을 우선 검토하고 다시 결정 기록을 남긴다.
- **도메인 없음 → HTTP로 공개.** 저장소 주인이 도메인이 없고 1단계에서는 상관없다고 정했다. 주소가 바뀌지 않게 Elastic IP를 붙인다.

## 감수한 비용

- Lightsail 정액제보다 요금 계산이 복잡하고, 공인 IPv4 요금이 따로 나온다.
- HTTPS가 없다. Netlify(HTTPS)보다 한 단계 후퇴한다. README의 다음 단계에 적는다.

## 확인한 근거

- [Lightsail 요금](https://aws.amazon.com/lightsail/pricing/)
- [Lightsail을 Systems Manager에 추가 (AWS 지식 센터)](https://www.repost.aws/knowledge-center/add-lightsail-to-systems-manager): 직접 지원하지 않고 하이브리드 활성화를 안내함
- [AWS 공인 IPv4 요금 공지](https://aws.amazon.com/blogs/aws/new-aws-public-ipv4-address-charge-public-ip-insights)
- [AWS 프리 티어 변경 공지 (2025-07)](https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan)

## 확인하지 못한 것 (추론)

- 새 계정 프리 플랜에서 고를 수 있는 인스턴스 종류. 인스턴스를 만들 때 콘솔에서 확인한다.
- 이 앱의 `localStorage`와 Web Audio가 HTTP에서 문제없이 동작하는지. 배포 뒤 브라우저에서 확인한다.
