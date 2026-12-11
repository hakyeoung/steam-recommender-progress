# 실제 서비스 iframe 시연 구현 보고

기준: 2026-12-11(KST). 기존 [검토 결과](IFRAME_REVIEW.md)와 [변경 계획](IFRAME_CHANGE_PLAN.md)을 바탕으로 구현했습니다. 이전의 변경 없는 격리 실험은 반복하지 않았습니다.

## 현재 상태

| 단계 | 상태 | 근거 |
|---|---|---|
| 코드 구현 | 완료 | 서비스 전용 경로, 별도 서버 저장소, 분할 쿠키, 슬라이드 시연 모드 |
| 로컬 환경 검증 | 완료 | 서버 8그룹, 발표자료 정적 4그룹·브라우저 14그룹 |
| 격리 환경 검증 | 완료 | 새 구현을 로컬 HTTPS에서 Chrome·Edge 각각 일반/서드파티 쿠키 차단으로 전체 흐름 검증 |
| 운영 서비스 배포 | 완료 | 사용자가 관리자 설치 명령 실행. 공개 HTTPS 전용 경로와 운영 root 보호 확인 |
| 발표자료 배포 | 준비 중 | 기존 main → GitHub Pages 절차 사용 |
| 실제 배포된 웹슬라이드 전체 시연 | 미검증 | 서비스 관리자 설치와 Pages 반영 후에만 완료 판정 |

화면 표시만으로 완료 판정하지 않습니다. 위 마지막 단계가 통과해야 최종 목표를 달성한 것입니다.

## 서비스 변경

정식 변경 폴더: `C:/gamer_recommend/recommender-mvp/presentation-embed-2026-12-11/`.
기준 릴리스: `20261204-reviewed-video-hls-v2`. 새 후보: `C:/gamer_recommend/local/pickle-user-test-20261211-presentation-demo-v1/`.

| 파일 | 주요 내용 |
|---|---|
| build.mjs | 현재 운영 릴리스를 검증하고 새 릴리스 조립. 기존 런타임 파일 중 server.mjs만 변경 |
| embed-runtime.mjs | 고정 경로 라우팅, 독립 WebSessions·UserStudy·SteamImports, 경로·환경 검증, 기존 UI의 API/저장소 namespace 적용 |
| demo-bridge.mjs | 부모 origin·source 검사, 영상 정지, 시연 쿠키·브라우저 저장소 초기화 |
| test.mjs | 쿠키·헤더·출처·저장소 격리 검사 |
| install.sh / rollback.sh | 백업·기존 세션 복구 검사·원자적 코드 교체·실패 복구 / 명시적 복구 |
| demo.conf | 전용 환경 변수와 시연용 systemd StateDirectory만 추가 |
| verify-release.mjs | 전체 파일 해시와 추천 정책·데이터·영상·기존 UI의 불변 검증 |
| session-preservation.mjs / check-locations.mjs | 기존 배포의 검증기를 그대로 재사용 |

실제 배포 대상은 `web/server.mjs` 변경과 `web/embed-runtime.mjs`, `web/dist/demo-bridge.mjs` 추가입니다. `RELEASE.json`에 전체 해시를 기록합니다. 기존 추천 시스템을 별도 작성하지 않고 같은 WebSessions·UserStudy 클래스와 같은 UI 자산을 두 요청 문맥에서 재사용합니다. 게임·특징·정책·영상 매핑·HLS 모듈은 변경하지 않았습니다. 기존 root HTML·app.js도 원본 바이트를 유지합니다.

## 운영 기록 보호

| 구분 | 일반 운영 | 발표 시연 |
|---|---|---|
| 경로 | `/`, `/api/...` | `/presentation-demo/`, `/presentation-demo/api/...` |
| CSP frame-ancestors | `'none'` | `https://hakyeoung.github.io`만 |
| 세션·평가 | 기존 production 인스턴스 | 별도 synthetic 인스턴스 |
| 저장소 | `/var/lib/gamer-recommend/production/...` | `/var/lib/gamer-recommend-presentation/synthetic/...` |
| 쿠키 | 기존 이름·Path=/·SameSite=Strict | `__Secure-rogue_demo_*`·Path=/presentation-demo/·Secure·HttpOnly·SameSite=None·Partitioned |
| 브라우저 저장소·BroadcastChannel | 기존 키 | `presentation-demo:` prefix |

요청 본문·query·Referer로 저장소나 실행 모드를 선택하지 않습니다. 서버가 정확한 전용 경로를 별도 인스턴스로 전달합니다. 운영 쿠키가 함께 전달되어도 시연 처리기는 읽지 않습니다. 쿠키 이름을 일부러 바꿔 전달해도 별도 저장소의 소유권 검증에서 거절됩니다. 반대 방향도 거절됩니다.

시연 피드백은 별도 UserStudy의 synthetic 기록이며 운영 연구 내보내기 경로에 포함되지 않습니다. 시연 초기화는 시연 쿠키와 해당 브라우저 키만 회수하고 서버의 운영 자료를 변경·삭제하지 않습니다. 시연 서버 정리도 시연 루트만 사용합니다. 운영의 Host·Origin·Fetch-Metadata·CSRF·질문 계약 검사와 보관 정책은 유지합니다. 공개 시연 생성은 시간당 30개로 제한하며 기존 운영 제한은 유지합니다.

서버 8그룹 검사에서 시연 생성·동의·조회·초기화 후 운영 검사용 데이터 파일 전체의 목록과 SHA256가 그대로임을 확인했습니다. 실제 운영 데이터에 대한 동일성 검사는 관리자 설치 시 기존 배포의 읽기 전용 복구 검증기가 수행합니다. 현재 작업에서 운영 사용자 세션·평가에 변경 요청을 보내지 않았습니다.

## 슬라이드 변경과 발표 방법

`src/DemoPanel.jsx`, `src/demo.css`, `src/App.jsx`, `src/slides.jsx`, `PRESENTER_NOTES.md`를 변경했습니다. 3장은 장식·설명 카드를 없애고 실제 서비스 iframe이 발표 영역을 채웁니다. iframe은 최초 시작 때 한 번만 만들고 다른 장을 다녀와도 제거하지 않습니다.

1. 3장에서 **시연 모드 시작**을 누릅니다. 전체 화면은 시작 전에 F 또는 상단 버튼으로 설정합니다.
2. 서비스의 시작 버튼을 누르고 실제 질문에 응답합니다. 게임 설명과 영상은 iframe 내부에서 스크롤해 확인합니다.
3. 12문항 후 추가 4문항을 선택할 수 있습니다. 최종 게임·추천 이유를 확인하고 피드백을 제출합니다.
4. 상단 **시연 종료 · 발표로**를 누릅니다. 영상이 정지하고 슬라이드 이동이 활성화됩니다.
5. 3장으로 복귀해 **시연 계속하기**를 누르면 같은 진행 상태를 이어갑니다.
6. **새 시연 시작**과 확인 버튼으로 새 세션을 시작합니다.

시연 중 방향키·Space·F·N과 하단 이동 버튼이 슬라이드를 이동시키지 않습니다. 서비스 창의 새로고침으로 세션을 복구할 수 있습니다. 발표자료 전체 새로고침은 시연 시작 버튼을 다시 눌러 연결하며 쿠키가 유효하면 서비스가 복구합니다. 서비스 시작 화면이 나타나지 않으면 15초 후 연결 재시도와 새 탭 보조 수단이 표시됩니다. 보조 수단도 운영 루트가 아닌 시연 전용 경로를 사용합니다.

## 브라우저 검증

새 코드의 로컬 HTTPS에서 네 환경 모두 아래 전체 흐름이 통과했습니다.

| 항목 | Chrome 일반 | Chrome 3PC 차단 | Edge 일반 | Edge 3PC 차단 |
|---|---|---|---|---|
| 시작·질문 응답·설명·영상·오디오 디코딩 | 통과 | 통과 | 통과 | 통과 |
| 12→16문항·실제 최종 추천·추천 이유 | 통과 | 통과 | 통과 | 통과 |
| 피드백 제출·새 시연 초기화 | 통과 | 통과 | 통과 | 통과 |
| iframe 새로고침·슬라이드 복귀·키 충돌 방지 | 통과 | 통과 | 통과 | 통과 |
| 분할 쿠키·운영 삽입 차단·다른 부모 차단 | 통과 | 통과 | 통과 | 통과 |

서드파티 차단 환경은 플래그 설정만으로 판정하지 않았습니다. 실제 HTTPS 요청에서 일반 SameSite=None 대조 쿠키가 전송되지 않고 시연용 Partitioned 쿠키는 전송·복구됨을 확인했습니다. 일반 환경에서는 대조 쿠키 전송을 확인했습니다. 세션 비밀은 보고서에 저장하지 않았습니다. 영상 검증은 실제 재생 상태·진행 시간·오디오 디코딩·음소거 해제를 확인했으며 사람의 청취 평가는 포함하지 않습니다.

증거: [Chrome 일반](implementation/evidence/local-chrome-normal.json), [Chrome 차단](implementation/evidence/local-chrome-blocked.json), [Edge 일반](implementation/evidence/local-edge-normal.json), [Edge 차단](implementation/evidence/local-edge-blocked.json). 각 파일은 브라우저 버전·단계·영상 상태·쿠키 속성·요청 경로를 포함합니다.

이는 새 구현의 격리 검증입니다. 학교 PC 정책, 모든 쿠키 차단, 확장 기능, Safari·Firefox, CDN 장애, 사람의 실제 오디오 출력은 별도 확인이 필요합니다. 로컬 HTTPS 검사 전용 임시 인증서·DNS 매핑·루프백 접근 예외는 운영 코드나 공개 배포에 포함되지 않습니다.

## 관리자 설치와 실제 배포 검증

서버 업로드: `/home/ubuntu/presentation-demo-upload-20261211-v1/`. 체크섬과 셸 문법, 업로드한 릴리스의 전체 파일 검증을 완료했습니다. 사용자가 관리자 인증 후 설치를 완료했습니다. 기존 production 데이터의 읽기 전용 복구 검사와 바이트 보존 검사가 통과했습니다.

PowerShell에서 실행:

```powershell
ssh -t -i "C:\Users\이학영\.ssh\pickle-vm484-kdy1.pem" vm484-kdy1@ssh.pcl.kr "sudo sh /home/ubuntu/presentation-demo-upload-20261211-v1/install.sh"
```

기존 `/etc/gamer-recommend/web.env`는 수정하지 않습니다. 시연 전용 drop-in을 추가하고 서비스를 재시작합니다. 기존 production 자료를 비공개 백업한 뒤 기존 세션의 복구 결과가 같고 읽기 검사 중 데이터 바이트가 그대로인지 검증합니다. 통과해야 코드 심볼릭 링크를 교체합니다. 실패 시 이전 코드·drop-in 상태를 복구하며 자료를 덮어쓰지 않습니다. 설치 전 단계에서 실패한 경우 오류를 확인하고 임의로 기존 폴더를 삭제하지 마세요.

명시적 복구:

```sh
sudo sh /home/ubuntu/presentation-demo-upload-20261211-v1/rollback.sh
```

설치 후 공개 `/presentation-demo/` 응답, root CSP, 기존 30게임 API, 기존 app.js 해시, 실제 웹슬라이드 전체 흐름을 다시 검증해야 합니다. Chrome/Edge 일반·차단 검사는 `node implementation/browser.mjs --live`에 `--blocked`, `--edge` 조합을 사용합니다. 실제 배포 검사에는 로컬 HTTPS 가로채기나 쿠키 속성 대체를 사용하지 않습니다.

## 발표 전 확인

- 기존 두 Pages URL에서 최신 3장과 시연 진입 버튼이 표시되는지 확인.
- 학교 발표 PC의 Chrome/Edge에서 추천 시작·12문항 추가 선택·결과·초기화를 직접 확인.
- 영상 재생 버튼을 클릭하고 실제 스피커·음량·네트워크를 확인.
- 시연 종료 후 다음 장 이동과 복귀가 되는지 확인.
- 관리자 설치 및 공개 전체 시연 검증이 완료되기 전에는 배포 완료로 취급하지 않음.
