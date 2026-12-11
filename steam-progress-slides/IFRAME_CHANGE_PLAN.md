> 이 문서는 구현 전 검토 기록입니다. 이후 승인된 구현·검증·배포의 현재 상태는 [시연 구현 보고](DEMO_IMPLEMENTATION_REPORT.md)를 확인하세요.

# 서비스 프로젝트의 iframe 시연 변경 가이드

현재 상태: 검토 문서이며 아래 변경은 적용하지 않았습니다. 운영 배포·재시작·환경 설정 변경을 수행하지 않았습니다.
연결된 [원인·검증 보고서](IFRAME_REVIEW.md)를 먼저 확인하세요.

## 1. 사용할 기준 버전

현재 운영은 `20261204-reviewed-video-hls-v2`입니다. 12월4일의 `supported-budget-v3`만 기준으로 새 서버를 만들면 현재 HLS·오디오 수정이 빠질 수 있습니다.

운영 파일:

```text
/opt/gamer-recommend/current/recommender-mvp/web/server.mjs
/opt/gamer-recommend/current/recommender-mvp/web/service.mjs
/opt/gamer-recommend/current/recommender-mvp/web/config.mjs
/opt/gamer-recommend/current/recommender-mvp/web/user-study.mjs
/opt/gamer-recommend/current/recommender-mvp/web/dist/app.js
/opt/gamer-recommend/current/recommender-mvp/web/dist/segment-player.mjs
```

이번에 읽어 확인한 같은 버전의 로컬 사본:

```text
C:/gamer_recommend/local/pickle-user-test-20261204-reviewed-video-hls-v2/
```

이 사본은 기준 확인용입니다. 기존 릴리스·과거 실험·fixture를 덮어쓰지 말고, 실제 서비스 프로젝트에서 최신 버전 기반의 새 변경 작업과 새 릴리스를 만들어야 합니다.
현재 프로젝트의 배포는 `web/deploy/pickle/build-user-test.mjs`, `staged-budget-deployment-2026-12-04/overrides/`, 영상 배포의 후속 릴리스 조립을 거칩니다. 오래된 `web/public/app.js`나 `web/server.mjs` 하나만 수정해도 최종 배포에 반영된다고 가정하면 안 됩니다.

## 2. 권장 URL과 실행 구조

기존 주소는 유지합니다.

- 발표: https://hakyeoung.github.io/steam-recommender-progress/
- 발표: https://hakyeoung.github.io/steam-recommender-progress/progress/
- 일반 서비스: https://game-recommend.pusan.dev/

같은 서비스 도메인에 전용 경로를 추가하는 안입니다.

```text
https://game-recommend.pusan.dev/presentation-demo/
https://game-recommend.pusan.dev/presentation-demo/api/...
```

새 호스팅·도메인은 필수가 아닙니다. 현재 Node 서버에서 경로를 분기하고 일반 운영용과 시연용 WebSessions·UserStudy 인스턴스를 분리할 수 있습니다.
보안·저장 설정을 한 프로세스에서 명확히 분리하기 어렵다면 기존 VM의 별도 내부 시연 프로세스를 검토할 수 있지만, 이는 선택 사항이며 이번에는 만들지 않았습니다.

## 3. 실제 변경 파일과 범위

아래의 ‘추가 제안’은 아직 존재하지 않는 파일 또는 설정입니다.

| 릴리스 기준 대상 | 필요한 작업 | 유지할 것 |
|---|---|---|
| web/server.mjs | 시연 경로 마운트, CSP 선택, 쿠키 정책 선택, 시연 API를 별도 저장 인스턴스로 전달 | 일반 서비스 라우트·Host·Origin·CSRF·revision 보호 |
| web/config.mjs | 서버가 정한 시연 활성화·허용 부모·별도 데이터 루트 설정 검증 | production의 기존 환경과 데이터 루트 |
| web/embed-policy.mjs (추가 제안) | 허용 origin 검증, 일반/시연 CSP·쿠키 직렬화 공통화 | 빈 값·잘못된 값은 fail closed |
| web/service.mjs | 기존 WebSessions를 분리 인스턴스로 재사용. 필요할 때만 표시용 시연 목적 추가 | 추천 엔진·질문 정책·30게임 릴리스·결과 계약 |
| web/user-study.mjs, operational-identity.mjs | 기존 synthetic 분류·별도 저장 경로·내보내기 분리 재사용 | 일반 사용자 동의와 실제 평가 기록 |
| web/dist/index.html·app.js 및 해당 빌드 원본 | 시연 API prefix, 표시용 시연 상태, 저장소 키 namespace, 선택적 부모 메시지 처리 | 실제 질문·게임 설명·추천 UI와 현재 계약 헤더 |
| web/dist/user-study.mjs·steam-selection.mjs 등 API helper 사용부 | 모든 서비스 API가 같은 시연 prefix를 쓰는지 점검 | 외부 Steam 영상·CDN URL은 prefix를 붙이지 않음 |
| 배포 조립 코드·파일 목록·RELEASE.json | 새 코드와 helper를 실제 배포 패키지에 포함하고 해시 검증 | 현재 HLS full-build 모듈·영상 매핑·공식 자료 |
| web/tests/presentation-embed.test.mjs (추가 제안) | 헤더·쿠키·출처·저장소 분리 회귀 검사 | 잘못된 origin·host 요청 거절 |
| web/tests/presentation-embed-browser.mjs (추가 제안) | 실제 iframe 전체 흐름·권한·재로드·브라우저별 검증 | 운영 사용자 평가에 테스트 제출 금지 |

서비스 폴더 밖에서 이번에는 위 파일을 변경하지 않았습니다. 다음 구현 작업은 `C:/gamer_recommend` 프로젝트에서 수행해야 합니다.

## 4. CSP: 특정 출처·특정 시연 문서만 허용

일반 서비스의 `frame-ancestors 'none'`은 유지하고 시연 HTML 응답에만 아래를 적용합니다.

```text
frame-ancestors https://hakyeoung.github.io
```

현재 CSP의 다른 부분은 그대로 보존해야 합니다.

```text
default-src 'self';
script-src 'self';
style-src 'self';
connect-src 'self' https://video.fastly.steamstatic.com;
img-src 'self' https://cdn.akamai.steamstatic.com https://shared.fastly.steamstatic.com;
media-src https://cdn.akamai.steamstatic.com https://video.fastly.steamstatic.com blob:;
frame-src 'none';
base-uri 'none';
form-action 'self'
```

현재 Node 헤더 설정 위치는 기준 릴리스 server.mjs:89입니다. 해당 정책을 시연 응답에 한해 선택하도록 만들고, 프록시가 같은 응답에 차단 CSP를 덧붙이지 않는지도 배포 후 확인합니다.
현재 X-Frame-Options는 없습니다. 새로 DENY·SAMEORIGIN을 시연 응답에 넣지 말고, 폐기된 ALLOW-FROM으로 해결하려 하지 않습니다.
CSP를 통째로 삭제하거나 모든 사이트를 허용할 필요가 없습니다.

발표 측에는 현재 CSP가 없어 별도 차단이 없었습니다. 추후 부모 정책을 넣는다면 기존 정책과 합쳐 아래 출처를 frame-src에 허용합니다.

```text
frame-src https://game-recommend.pusan.dev
```

허용 parent origin에 localhost를 자동 추가하거나 요청 Referer를 그대로 신뢰하지 않습니다. 로컬 미리보기 검증은 별도 개발 설정이나 승인된 HTTPS 테스트 출처에서 합니다.

## 5. 쿠키: 일반과 시연을 분리

현재 기준 server.mjs의 쿠키 발급 위치는131(방문/복구),148(시작 복구),155(Steam 준비),191(추천 생성·handoff)입니다. 모든 발급·회수·재시작 경로에 같은 정책을 적용해야 합니다.

일반 서비스:

```text
기존 이름 / 기존 Path / HttpOnly / Secure / SameSite=Strict 유지
```

시연용 예시:

```text
__Secure-rogue_demo_pilot=<opaque>; Path=/presentation-demo/; HttpOnly; Secure; SameSite=None; Partitioned
__Secure-rogue_demo_browser=<opaque>; Path=/presentation-demo/; HttpOnly; Secure; SameSite=None; Partitioned
__Secure-rogue_demo_preparation=<opaque>; Path=/presentation-demo/; HttpOnly; Secure; SameSite=None; Partitioned
```

- 실제 세션 비밀을 URL·postMessage·localStorage에 노출하지 않습니다.
- 기존 세션 쿠키를 전역 None으로 바꾸지 않습니다.
- __Host- 접두사는 Path=/ 요구가 있으므로 위와 같은 하위 경로 쿠키에 그대로 사용하지 않습니다.
- iframe의 Partitioned 세션은 일반 탭의 세션과 공유된다고 가정하지 않습니다.
- CHIPS가 실제 발표 브라우저에서 허용되는지, 제3자 쿠키 차단·시크릿·학교 브라우저 정책에서 검증합니다.
- 부득이하게 Storage Access API가 필요하면 권한·사용자 동작·거절 시 안내를 따로 설계합니다. 자동 성공으로 간주하지 않습니다.

## 6. API·정적 자산 경로

현재 프론트엔드는 `/api/...` 절대 경로를 사용하므로 iframe src만 하위 경로로 바꾸면 API가 일반 production 인스턴스로 갈 수 있습니다. 반드시 시연 prefix를 함께 적용합니다.

```js
// 제안 예시. 외부 CDN 요청에는 적용하지 않습니다.
const apiBase = '/presentation-demo';
fetch(apiBase + path, {
  credentials: 'same-origin',
  // 기존 Content-Type, X-Recommend-Request, X-Question-Contract,
  // revision/attempt 전달과 에러 처리를 그대로 유지
});
```

서버는 시연 prefix를 안전하게 라우팅한 뒤 고정된 시연 인스턴스로만 전달해야 합니다. 일반 API와 서로 다른 저장 영역을 쓴다는 테스트가 필요합니다.
index.html의 script·CSS, 상대 모듈 import, 게임 이미지와 HLS vendor 모듈의 URL도 확인합니다. 정적 공개 자산만 제공하고 프로젝트·사용자 저장소를 파일 서버로 노출하지 않습니다.
현재 서버는 URL query를 거절하므로 `?demo=1`만 붙이는 해법은 현재 코드에서400이 됩니다. 시연 분류를 클라이언트 query나 임의 body로 신뢰하는 해법도 사용하지 않습니다.

`WEB_ORIGIN`은 계속 `https://game-recommend.pusan.dev`입니다. iframe JS의 상대 API 호출은 서비스 origin에서 발생하므로 발표 origin을 CORS에 광범위 허용할 필요가 없습니다.
기존 Host·Origin·Fetch-Metadata·X-Recommend-Request 검사를 유지하고, 새 prefix에서도 통과·거절 기준을 실제 HTTPS에서 다시 검사합니다.

## 7. 기록 분리

전용 시연 세션·평가의 생성은 서버에서 다음과 같이 분리하는 안입니다.

```text
일반 /api/...                 -> 기존 production 인스턴스·데이터
시연 /presentation-demo/api/... -> 별도 synthetic 인스턴스·데이터
```

- 기존 코드가 지원하는 synthetic 분류와 environment marker를 재사용합니다.
- 기본 추천 세션, UserStudy, analytics/방문 기록, 피드백, 내보내기 모두 같은 분리를 따릅니다.
- 시연 목적 presentation_demo는 서버가 설정하고 실제 사용자 평가 내보내기에서 제외합니다.
- 전체 서비스의 WEB_ANALYTICS_ENV를 synthetic으로 바꾸거나 기존 production 폴더를 재사용하지 않습니다.
- 단순히 동의를 해제하거나 프론트엔드에서 피드백 버튼을 숨기는 것만으로 해결하지 않습니다.
- 시연 재설정·정리 기능은 시연 루트 안의 데이터만 대상으로 하고 운영 자료를 삭제하지 않습니다.

새로 제안할 환경 변수 예시는 WEB_DEMO_ENABLED, WEB_DEMO_ALLOWED_PARENTS, WEB_DEMO_DATA_ROOT입니다. **현재 코드가 이미 인식하는 설정이 아니므로 이 값을 환경 파일에만 추가해도 기능이 켜지지 않습니다.** config 검증·서버 분기·패키지 반영이 함께 필요합니다.

## 8. 발표 폴더에서 필요한 후속 수정

| 파일 | 구현할 내용 |
|---|---|
| steam-progress-slides/src/slides.jsx | 3장의 새 탭 링크를 iframe 시연 시작·종료 UI로 교체 |
| steam-progress-slides/src/App.jsx | demoActive 동안 슬라이드 이동 단축키 중지, 명시적 복귀 제어 |
| steam-progress-slides/src/styles.css | 16:9 내 충분한 시연 영역·확대·스크롤·오류 안내 배치 |
| steam-progress-slides/tests/browser.mjs | iframe 포커스, 키보드, 활성 상태, 실패·복귀, 상태 유지 검사 |
| PRESENTER_NOTES.md | 슬라이드 안의 시연 순서와 복귀 동작 갱신 |

iframe 예시:

```jsx
<iframe
  src="https://game-recommend.pusan.dev/presentation-demo/"
  title="게임 추천 서비스 실제 시연"
  allow="autoplay; fullscreen"
  allowFullScreen
  referrerPolicy="no-referrer"
/>
```

처음에는 신뢰하는 자체 서비스의 origin을 제한해 삽입합니다. sandbox를 추가한다면 allow-scripts·allow-same-origin·폼·재시작 확인 모달 등 기능별 권한을 실제로 시험해야 합니다. credentialless iframe은 이번 쿠키 기반 추천 복구 방식에 맞지 않습니다.
iframe은 사용자 동작으로 시작하고, 시연 중 불필요하게 제거하지 않습니다. 슬라이드 밖으로 나갈 때 영상 정지·재진입 복구를 처리합니다.

postMessage가 필요하면 부모·자식 양쪽에서 정확한 event.origin, event.source, 고정된 메시지 종류를 검사합니다. 추천 답변이나 세션 비밀을 메시지로 주고받지 않습니다.

## 9. 실제 반영 전 검증 순서

1. 일반 서비스 회귀: 기존 루트·CSP·Strict 쿠키·질문 정책·30게임·기존 세션 복구 유지.
2. 헤더 음성 검사: 승인 origin에서만 시연 HTML이 표시되고 다른 origin에서는 차단. 중복 CSP·X-Frame-Options 충돌 없음.
3. 저장 분리: 기본 추천·동의·질문·결과·피드백·정리·export가 전부 시연 영역만 사용. 일반 API에 demo 플래그를 보내도 분류 전환 불가.
4. 실제 HTTPS iframe: 추천 시작,12문항,4문항 연장, 이전 질문, 새로고침, 추천 결과·이유 확인.
5. 실제 쿠키: Secure·HttpOnly·None·Partitioned 및 이름·Path, 요청 전송·재로드·시연 재진입 확인.
6. 영상: 실제 사용자 클릭·탐색·멈춤·전체 화면, MP4와 HLS native/fallback, 오디오와 자막/controls 확인.
7. 브라우저: 실제 발표 PC의 Chrome/Edge 설정과 필요 시 Firefox/Safari. 제3자 쿠키 제한의 실효성을 확인한 상태에서 시험.
8. 발표 조작: iframe 입력 중 방향키·Space·F·N 충돌 없음, 부모 복귀·슬라이드 이동·영상 정지, 창 크기 변경 확인.
9. 공개 반영은 별도 승인 후 실행하고, 일반 경로와 시연 경로를 다시 검사. 실패하면 새 시연 경로만 끄고 일반 서비스와 기존 데이터를 보존.

이번에 완료한 격리 검증은1·4·5·6·8의 일부 기술 가능성 확인입니다. 새로운 prefix와 cookie namespace 구현 및 실제 운영 프록시의 모든 조건을 검증한 것은 아닙니다.
