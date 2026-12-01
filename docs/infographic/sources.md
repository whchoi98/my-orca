# 인포그래픽의 근거

그림에 적은 값과 동작을 어디에서 확인했는지 적습니다. 확인하지 못한 것은 그림의 각주와 아래 "확인하지 않은 것"에 적습니다. 확인일은 2026-11-22이고 상세 아키텍처 그림(05)에 새로 적은 값은 2026-11-26에 확인했습니다. 데스크톱 앱 경로, WAF web ACL, Orca 1.4.284에 해당하는 값은 2026-12-01에 확인했습니다.

## 코드에서 확인한 것

| 주장 | 값 | 근거 |
|---|---|---|
| Orca 포트와 설정 서비스 포트 | 6768, 6769 | `infra-cdk/lib/orca-front-door.ts`의 `ORCA_PORT`, `GATE_SETUP_PORT` |
| `X-Custom-Secret` 값 | Secrets Manager가 만든 48자, 문장 부호 제외 | `infra-cdk/lib/orca-front-door.ts`의 `passwordLength`, `excludePunctuation` |
| ALB 리스너 규칙의 우선순위 | 설정 경로 5, Orca 10 | `infra-cdk/lib/orca-front-door.ts`, `infra-cdk/lib/orca-attach-stack.ts` |
| ALB의 기본 동작 | 403 `Access Denied` | `infra-cdk/lib/orca-stack.ts`의 `fixedResponse(403)` |
| ALB 보안 그룹 | CloudFront origin-facing prefix list의 TCP 80만, `open: false` | `infra-cdk/lib/orca-stack.ts` |
| 캐시 | `/assets/*`만 | `infra-cdk/lib/orca-front-door.ts` |
| 전용 서버의 VPC와 인스턴스 | 10.253.0.0/16, 기본 r6g.xlarge, EBS 100GB gp3 암호화 | `infra-cdk/lib/orca-stack.ts` |
| 게이트 쿠키 | 이름 `orca_gate`, 7일, `Secure; HttpOnly; SameSite=Lax`, 만료 시각의 HMAC-SHA256 서명 | `infra-cdk/lib/functions/password-gate.js` |
| KeyValueStore의 키 | `auth-salt`, `auth-hash`(sha256), `auth-signkey` | `infra-cdk/lib/functions/password-gate.js` |
| 게이트의 응답 | 설정 전 HTML 401, 그 밖 503, `/__gate/setup`은 POST만(405). 설정 후 `/__gate/setup` 409, 로그인 성공 204, 쿠키 없음 401, 로그아웃 302 | `infra-cdk/lib/functions/password-gate.js`의 `handler` |
| 설정 서비스 | 암호 8자 이상, 코드 오입력 20회에서 423 | `infra-cdk/lib/gate/setup_service.py`의 `MIN_LENGTH`, `MAX_FAILURES` |
| 설정 코드 | 암호가 없을 때만 만들고 root 전용 파일에 보관, 암호를 정하면 삭제 | `infra-cdk/lib/gate/install.sh`, `infra-cdk/lib/gate/setup_service.py` |
| 암호 변경과 세션 | 기본은 서명 키를 새로 만들어 기존 세션 만료, `--keep-sessions`는 유지 | `set_password.sh` |
| 기존 서버에 추가할 때 더하는 것 | 리스너 규칙 2개, 보안 그룹 규칙 2개, 역할 정책 1개 | `infra-cdk/lib/orca-attach-stack.ts`, `docs/deployment.md` |
| 기존 서버 설치 | SSM Run Command, `rpm -Uvh --nodeps --oldpackage`, `orca-serve`만 재시작, 상태 확인 | `infra-cdk/lib/host/install_orca.sh`, `infra-cdk/lib/host/handler.py` |
| 배포 전 점검 | 호스트 ALB의 열린 규칙, 리스너 HTTP:80, 우선순위 5와 10, SSM 온라인 | `deploy_orca.sh` |
| 전용 서버의 네트워크 | NAT 게이트웨이 1개, 프라이빗 서브넷의 SSM 인터페이스 엔드포인트 3개(ssm, ssmmessages, ec2messages) | `infra-cdk/lib/orca-stack.ts`의 `natGateways`, `endpoints` |
| EC2 보안 그룹 | ALB 보안 그룹의 6768과 6769만, 인스턴스는 프라이빗 서브넷 | `infra-cdk/lib/orca-stack.ts`의 `ec2Sg.addIngressRule`, `vpcSubnets` |
| ALB 유휴 제한 시간 | 3,600초 | `infra-cdk/lib/orca-stack.ts`의 `idleTimeout` |
| 대상 그룹 상태 확인 | 30초마다 `/web-index.html`, 200 | `infra-cdk/lib/orca-front-door.ts`의 `healthCheck` |
| 페어링 출력 | Lambda 커스텀 리소스가 30초마다 SSM Run Command로 조회, 40분이 지나면 `unavailable` 보고 | `infra-cdk/lib/orca-front-door.ts`의 `queryInterval`, `infra-cdk/lib/pairing/handler.py`의 `GIVE_UP_SECONDS` |
| 인스턴스 역할 | `AmazonSSMManagedInstanceCore`, `CloudWatchAgentServerPolicy`, Bedrock 호출, KeyValueStore의 `UpdateKeys` | `infra-cdk/lib/orca-stack.ts`의 `ec2Role`, `infra-cdk/lib/orca-front-door.ts`의 `PasswordGateFirstLoginSetup` |
| 전용 서버의 설치 | UserData가 `orca-bootstrap.service`를 만들고 완료 표시 파일이 생길 때까지 부팅마다 실행. GitHub Releases의 `orca-ide` RPM, S3의 설정 서비스 묶음, Claude Code와 Codex와 Kiro CLI를 설치 | `infra-cdk/lib/orca-stack.ts`의 `setupScript`, `userData` |
| 암호 게이트 함수 | viewer request에 연결, JavaScript runtime 2.0 | `infra-cdk/lib/orca-front-door.ts`의 `addPasswordGate` |
| 두 방식의 차이 | 기존 서버에 추가하는 방식은 호스트의 VPC, ALB, EC2를 함께 쓰고 호스트 리스너에 규칙 2개를 더하며 SSM Run Command로 설치. 삭제하면 Orca만 제거 | `infra-cdk/lib/orca-attach-stack.ts`, `infra-cdk/lib/host/handler.py`, `infra-cdk/lib/host/uninstall_orca.sh` |
| 데스크톱 앱 옵션 | `ALLOW_NATIVE_WEBSOCKET`이 켜지면 `/__gate/` 밖의 쿠키 없는 WebSocket GET을 통과시키고 화면과 자산은 그대로 쿠키를 확인. WebSocket은 `Sec-WebSocket-Key`와 `Sec-WebSocket-Version` 헤더로 판별 | `infra-cdk/lib/functions/password-gate.js`의 `handler`, `infra-cdk/lib/orca-front-door.ts`의 `passwordGateSource` |
| WAF web ACL | 범위 CLOUDFRONT, us-east-1의 별도 스택. 규칙은 AWS 관리형 IP 평판 목록(`AWSManagedRulesAmazonIpReputationList`)과 IP당 5분(300초) 2,000건 초과 차단이고 기본 동작은 허용 | `infra-cdk/lib/orca-edge-waf-stack.ts`의 `rateLimit`, `evaluationWindowSec`, `infra-cdk/bin/app.ts` |
| web ACL 연결 | context `webAclArn`의 값을 배포의 `webAclId`로 넘김 | `infra-cdk/lib/orca-front-door.ts`의 `addDistribution` |
| 기본 Orca 버전 | 1.4.284 | `infra-cdk/lib/orca-stack.ts`, `infra-cdk/lib/orca-attach-stack.ts`, `infra-tf/dedicated/variables.tf`, `infra-tf/attach/variables.tf` |
| 옵션으로 배포한 스택의 업그레이드 | `upgrade_orca.sh`는 `--allow-native-clients`와 `--web-acl-arn`을 넘기지 못해 같은 옵션을 붙인 `deploy_orca.sh`를 씀 | `upgrade_orca.sh`, `deploy_orca.sh` |

## 실행으로 확인한 것 (2026-11-22, 서울 리전의 `--attach` 스택)

| 주장 | 결과 |
|---|---|
| 1.4.253에서 1.4.269로 업그레이드 | 스택 `UPDATE_COMPLETE`, `orca-serve` 한 번 재시작, code-server는 재시작 없음 |
| 업그레이드 뒤 경로 | 대상 그룹 둘 healthy, 사설 IP의 `/web-index.html` 200, CloudFront 쿠키 없는 요청 401, `/__gate/setup` 409, ALB 직접 접속 불가 |
| 새 RPM의 의존성 | 1.4.269가 `/usr/bin/dbus-send`를 추가로 요구(`rpm -qp --requires`) |
| 공인 주소 거부 정책 | 시작 로그에 `Accepting connections from any address`(`--pairing-address`가 호스트 이름이기 때문) |

## 실행으로 확인한 것 (2026-12-01, 서울 리전의 `--attach` 스택)

| 주장 | 결과 |
|---|---|
| `--allow-native-clients`로 배포한 뒤의 게이트 | CloudFront를 거친 쿠키 없는 WebSocket 101, 쿠키 없는 HTML과 `/assets/*` 401, `/__gate/setup` 409 |
| WebSocket 헤더만 붙인 일반 GET | `/web-index.html` 200, 그 밖의 경로 404 |
| web ACL 연결 | 배포(distribution)의 `WebACLId`에 값이 있음 |
| 1.4.269에서 1.4.284로 업그레이드 | 스택 `UPDATE_COMPLETE`, `orca-serve` 한 번 재시작, code-server는 재시작 없음 |
| 새 RPM의 의존성 | 1.4.284가 `libsecret`, `mesa-libgbm`을 추가로 요구(`rpm -qp --requires`) |

## 외부 자료

| 주장 | 출처 |
|---|---|
| CloudFront Function은 KeyValueStore를 읽기만 함 | [Amazon CloudFront KeyValueStore](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/kvs-with-functions.html) ("allows read access from within CloudFront Functions") |
| 페어링 링크는 1회용, `orca serve`는 공인 주소를 기본으로 거부 (1.4.254부터) | [Orca v1.4.254 릴리스 노트](https://github.com/stablyai/orca/releases/tag/v1.4.254) |
| 시작할 때마다 새 링크를 출력하고 이전의 미사용 링크를 폐기 | 1.4.269와 1.4.284 패키지의 `orca-ide serve --help` |
| 브라우저가 아닌 클라이언트는 `orca://pair?...` 페어링 코드로 서버에 연결 | 1.4.284 패키지의 `orca-ide --help`(`--pairing-code`, `environment add`) |
| 페어링한 브라우저의 디바이스 키 저장과 RPC의 종단 간 암호화 | upstream 소스(2026-11-07의 main): `src/renderer/src/web/web-device-key-store.ts`, `src/shared/remote-runtime/e2ee/` |

## 확인하지 않은 것

- 업그레이드가 실패했을 때의 롤백. CloudFormation이 이전 버전으로 설치를 다시 실행하고 `--oldpackage`가 낮은 버전 설치를 허용한다는 것은 코드와 `rpm`의 동작에서 추론한 것이고, 실제 서버에서 실행된 적이 없습니다.
- 업그레이드 뒤 이미 페어링한 브라우저의 재접속. 접속 암호가 없어 확인하지 못했습니다.
- 페어링 링크의 1회용 동작. 릴리스 노트를 인용했고 직접 시험하지 않았습니다.
- 데스크톱 Orca 앱으로 하는 실제 페어링. 게이트가 쿠키 없는 WebSocket을 통과시키는 것까지만 확인했습니다.
- WAF 규칙이 요청을 실제로 차단하는 동작. 규칙의 정의와 web ACL이 배포에 연결된 것까지만 확인했습니다.
- 전용 서버 스택에 두 옵션을 준 배포와 Orca 1.4.284의 새 설치. 기존 서버에 추가한 스택에서만 확인했습니다.
