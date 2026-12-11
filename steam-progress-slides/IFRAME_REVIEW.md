> 이 문서는 구현 전 검토 기록입니다. 이후 승인된 구현·검증·배포의 현재 상태는 [시연 구현 보고](DEMO_IMPLEMENTATION_REPORT.md)를 확인하세요.

# 슬라이드 내부 실제 서비스 시연 검토

검토일: 2026-12-11 (KST).

## 결론

슬라이드 안에서 실제 추천 서비스를 시연하는 방향으로 진행할 수 있습니다. 새 탭이나 현재 탭 이동만 가능한 상태로 결론 내리지 않습니다.

현재 운영은 서비스의 CSP `frame-ancestors 'none'` 때문에 삽입을 차단합니다. 진단 브라우저 안에서만 발표 출처를 허용한 결과 실제 시작 화면이 표시됐습니다.
별도 임시 저장소와 운영 코드 사본을 사용한 격리 실험에서는 추천 시작·질문 응답·추가 질문·세션 복구·영상 재생·추천 결과·피드백 저장을 확인했습니다.

다만 **운영 서비스에 해결책을 적용하거나 운영 환경의 전체 추천 과정을 검증한 것은 아닙니다.** 이번에는 운영 설정·코드·사용자 기록을 변경하지 않았습니다.

권장 구현은 기존 도메인 안의 전용 시연 경로 `/presentation-demo/`에만 발표 출처를 허용하고, 별도 세션·쿠키·저장 영역을 사용하는 방식입니다. 기존 두 발표 URL과 서비스 루트 URL은 유지할 수 있습니다.
필요한 코드·설정 변경은 [서비스 프로젝트 변경 가이드](IFRAME_CHANGE_PLAN.md)에 정리했습니다.

## 요청별 확인 결과

| 요청 | 확인 결과 | 증거·범위 |
|---|---|---|
| 실제 HTTP 헤더와 콘솔 확인 | 완료 | 공개 응답, VM 루프백 응답, 실제 두 발표 출처의 Chrome 오류 수집 |
| 발표 배포 출처만 제한적으로 허용 가능 여부 | 가능성 확인 | 정확한 origin을 넣은 브라우저 내 진단에서 실제 서비스 시작 화면 표시 |
| 모든 사이트 허용·보안 전면 제거 금지 | 준수 | 운영 변경0. 제안도 시연 경로의 frame-ancestors만 정확한 발표 origin으로 제한 |
| 추천 과정 전체의 기능 검토 | 격리 실험 통과, 운영 미검증 | 실제 코드 사본과 임시 synthetic 저장소에서 수행. 운영 쓰기 요청0 |
| 쿠키·저장소·API 교차 출처 문제 | 확인·변경 필요 | Strict 쿠키 전달 실패 재현. None/Partitioned 기본 환경 전달, iframe 재로드 복구 확인 |
| 시연과 기존 평가 기록 분리 | 필요·구현 방식 확인 | 동의 해제만으로 기본 세션은 분리되지 않음. 서버 측 별도 인스턴스/저장소 제안 |
| 슬라이드 단축키 충돌 | 검토·격리 확인 | iframe의 ArrowRight가 부모 슬라이드를 이동시키지 않음. 명시적 시연 상태 제어 추가 권장 |
| 현재 단계에서 운영 임의 변경 금지 | 준수 | SSH는 상태·헤더·코드 해시 읽기만 수행. 운영 재시작·배포·파일 수정 없음 |

## 1. 실제 차단 원인

### HTTP 응답

| 확인 대상 | 관측값 | 판단 |
|---|---|---|
| 서비스 `X-Frame-Options` | 헤더 없음 | 현재 차단 원인 아님 |
| 서비스 CSP `frame-ancestors` | `'none'` | 직접적인 삽입 차단 원인 |
| 서비스 CSP `frame-src` | `'none'` | 서비스가 자식 프레임을 로드할 때의 제한. 서비스 자신이 삽입되는 원인과 구분 |
| 발표 루트·`/progress/` CSP HTTP 헤더 | 없음 | 현재 발표 측 frame-src 차단 없음 |
| 발표 두 페이지 CSP meta | 없음 | 현재 발표 HTML에도 별도 프레임 제한 없음 |
| Permissions-Policy / COEP / COOP / CORP | 이번 응답에서 없음 | 현재 관측한 추가 차단 원인은 아님 |
| HTTPS | 서비스·발표 모두 HTTPS | 이번 문제는 혼합 콘텐츠 차단이 아님 |

실제 콘솔 오류:

```text
Framing 'https://game-recommend.pusan.dev/' violates the following
Content Security Policy directive: "frame-ancestors 'none'".
The request has been blocked.
```

같이 관측한 네트워크 실패는 `net::ERR_BLOCKED_BY_RESPONSE`입니다. 서버가 HTTP200을 반환해도 브라우저가 표시를 차단합니다.

`frame-ancestors`는 누가 해당 페이지를 감쌀 수 있는지, `frame-src`는 그 페이지가 어떤 자식 프레임을 불러올 수 있는지를 결정합니다. 따라서 서비스의 `frame-src 'none'`을 무조건 제거할 이유가 없습니다. [MDN frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors), [MDN frame-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-src)

### 호스팅·리버스 프록시

읽기 전용 SSH로 확인한 실행 릴리스:

```text
/opt/gamer-recommend/releases/20261204-reviewed-video-hls-v2
systemd: gamer-recommend.service, active
```

VM의 `127.0.0.1:3100`에서 공개 Host를 지정해 받은 CSP와 외부 HTTPS 응답의 CSP가 일치합니다. 현재 실행 중인 `web/server.mjs:89`가 그 헤더를 설정합니다.
공개 응답의 Server는 nginx이며 VM PATH에는 nginx 명령이 없습니다. 플랫폼의 프록시 전체 설정 파일은 직접 확인하지 않았지만, **앱의 Node 응답에 이미 차단 정책이 들어 있다는 점은 확인**했습니다. 이번 관측에는 추가 X-Frame-Options나 중복 CSP가 없었습니다.
프록시에서 허용 정책을 하나 추가하는 것만으로 Node의 차단 정책을 덮어쓸 수는 없습니다. 여러 CSP는 함께 적용되므로 기존 차단 정책 자체를 적절히 교체해야 합니다. [MDN CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy)

현재 운영과 일치하는 로컬 사본의 서버 SHA256:

```text
fc64a39454ed0a7623622ed11a9b48fa4f54c8ced6263ea657c2b15428b5b161
```

현재 VM과 공개 JS 해시를 대조했으며 이번 조사 뒤에도 같은 릴리스와 해시를 확인했습니다.

## 2. 출처를 제한한 허용 방법

발표의 두 URL은 모두 다음 origin을 사용합니다.

```text
https://hakyeoung.github.io
```

전용 시연 문서의 HTTP CSP에서 아래 지시문만 교체하는 방안을 권장합니다.

```text
frame-ancestors https://hakyeoung.github.io
```

- `*`, `https:`, 광범위 서브도메인 허용을 사용하지 않습니다.
- 나머지 script-src·style-src·connect-src·img-src·media-src·base-uri·form-action·HSTS·nosniff는 유지합니다.
- 일반 서비스 `/`는 기존 차단 정책을 유지하고 `/presentation-demo/`에만 예외를 두는 편이 좋습니다.
- 허용 단위는 발표 origin입니다. 같은 origin 안의 저장소별 접근 제어까지 이 한 줄로 보장한다고 설명하지 않습니다.
- frame-ancestors는 HTTP 응답 헤더에서 적용하며 meta 태그만 바꾸는 해결책을 사용하지 않습니다.
- 허용하지 않은 부모 출처는 계속 차단해야 합니다. 브라우저 내부의 제한 정책 실험에서도 다른 부모 origin은 차단됐습니다.

진단 브라우저에서만 서비스 HTML의 frame-ancestors를 교체하자 실제 서비스 시작 화면과 `GET /api/study/config` HTTP200을 확인했습니다. `GET /api/session`의401은 새 프로필에 기존 세션이 없어서 발생한 정상 응답이며 삽입 실패가 아닙니다.
`POST /api/visit`은 운영 기록 생성을 막기 위해 진단 도구가 명시적으로 차단했습니다.

## 3. 페이지 표시와 전체 시연을 구별한 결과

| 단계 | 실제 운영 응답 그대로 | 브라우저 내 허용 헤더 가정 | 격리한 실제 코드 사본 |
|---|---|---|---|
| iframe 문서 표시 | 차단 재현 | 실제 시작 화면 확인 | 확인 |
| 설명·버튼·정적 이미지 | 문서 차단으로 진행 불가 | 시작 화면 로드 확인 | 확인 |
| 추천 시작·세션 생성 | 실행하지 않음 | 쓰기 API 차단 | 통과 |
| 질문 응답·다음 질문 | 실행하지 않음 | 실행하지 않음 | 실제 planner로 통과 |
| 추가 질문 선택 | 실행하지 않음 | 실행하지 않음 | 12→16 연장 통과 |
| iframe 새로고침·세션 복구 | 실행하지 않음 | 실행하지 않음 | 같은 시도·질문 위치 복구 |
| 공식 영상 재생 | 실행하지 않음 | 재생하지 않음 | 첫 실제 영상 playing·재생 시각 진행·오디오 디코딩 확인 |
| 최종 추천 결과 | 실행하지 않음 | 실행하지 않음 | 실제 엔진 결과 생성 확인 |
| 피드백 저장 | 실행하지 않음 | 차단 | 별도 synthetic 저장소에만 저장, 결과 유지 |

격리 실험은 VM과 해시가 같은 릴리스의 `server.mjs`, `service.mjs`, `dist/app.js`를 읽어 사용했습니다. 추천 정책과 게임 데이터는 변경하지 않았습니다.
HTTPS 서비스 주소로 보이는 브라우저 요청을 진단 도구가 전부 사설 localhost 서버로 전달했고, 응답의 CSP·쿠키 속성만 제안한 형태로 바꿨습니다. 모든 기록은 새 임시 synthetic 디렉터리였습니다. **실서비스로 전달한 요청은0건**입니다.

이 결과는 실제 코드가 교차 출처 iframe에서도 동작할 수 있다는 근거입니다. 아직 구현하지 않은 `/presentation-demo/` 경로·새 쿠키 이름·운영 프록시·실제 배포의 검증을 대신하지는 않습니다.

## 4. 쿠키·저장소·API

### 쿠키

현재 서버는 세션·방문/복구·Steam 준비 쿠키를 `SameSite=Strict; HttpOnly; Secure`로 발급합니다. 발표의 github.io와 서비스의 pusan.dev는 서로 다른 사이트입니다.
브라우저 내부의 모의 응답 실험에서는 Strict 쿠키가 다음 요청에 전달되지 않았고, None 및 Partitioned 쿠키는 전달됐습니다. iframe 재로드 뒤에도 Partitioned 세션 복구가 격리 실제 코드에서 확인됐습니다.

전용 시연 쿠키 예시는 다음과 같습니다. 실제 세션 값은 노출하지 않습니다.

```text
__Secure-rogue_demo_pilot=<opaque>;
Path=/presentation-demo/;
HttpOnly; Secure; SameSite=None; Partitioned
```

CHIPS는 top-level site별로 쿠키를 나눕니다. 기존 일반 서비스의 쿠키는 Strict로 유지하고 시연용 쿠키에만 적용해야 합니다. [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie), [MDN CHIPS](https://developer.mozilla.org/en-US/docs/Web/Privacy/Guides/Third-party_cookies/Partitioned_cookies)

`SameSite=None`만 바꾸면 모든 브라우저에서 해결된다고 단정하지 않습니다. 이번 CDP의 제3자 쿠키 제한 명령은 수락됐지만 None 쿠키도 전달되어 제한이 실제 적용됐다고 검증할 수 없었습니다. 실제 발표 브라우저의 차단 설정과 CHIPS 호환성 검사는 운영 전 별도 항목입니다.
필요하면 Storage Access API를 검토하되 사용자 동작·권한 요구가 생길 수 있으므로 기본 해결책으로 자동 성공을 가정하지 않습니다. [MDN Storage Access API](https://developer.mozilla.org/en-US/docs/Web/API/Storage_Access_API)

### 브라우저 저장소

현재 앱은 시작 재전송 키·추가 질문 키·평가 초안에 sessionStorage를, 기기 전환 신호에 localStorage를 사용합니다.
교차 사이트 저장소는 분리될 수 있으므로 일반 탭에서 쓰던 진행 상태가 iframe에 그대로 나타난다고 가정하지 않습니다. 시연 전용 쿠키·저장소 키를 구분하고, 발표가 iframe을 제거·재생성할 때 초안이 보존되는지 확인해야 합니다. [Chrome storage partitioning](https://privacysandbox.google.com/cookies/storage-partitioning)

### API와 Origin

서비스 iframe 안의 JS가 서비스 자신의 `/api/...`를 호출하면 JS와 API의 origin은 같습니다. 발표 부모가 직접 서비스 API를 호출하도록 바꿀 필요가 없습니다.
현재 코드의 `credentials: 'same-origin'`, 서비스 origin 검사, `X-Recommend-Request`, revision·attempt 검사와 Host·Fetch-Metadata 보호는 유지해야 합니다.
`WEB_ORIGIN`을 발표 origin으로 바꾸거나 CORS를 `*`로 개방하면 안 됩니다. sandbox를 적용한다면 `allow-scripts`와 `allow-same-origin`이 없을 때 스크립트 또는 origin/저장소가 깨질 수 있습니다.

## 5. 시연 기록과 기존 사용자 평가의 분리

현재 `/api/study/config`는 평가 수집 활성화를 반환합니다. 동의를 체크하지 않으면 연구 평가 저장은 피할 수 있지만, 추천을 시작하면 기본 추천 세션은 별도로 저장됩니다. 따라서 ‘동의하지 않기’만으로 시연 기록의 혼합을 완전히 방지할 수 없습니다.

권장안:

1. 서버가 신뢰하는 `/presentation-demo/` 라우트에서만 별도 WebSessions·UserStudy 인스턴스를 사용합니다.
2. 기존 `synthetic` 시험 분류와 별도 데이터 루트를 재사용하고 목적을 `presentation_demo`로 표시합니다. 시연 입력을 실제 사용자 평가 표본으로 합산하지 않습니다.
3. 기본 세션·평가·방문/결과 통계·내보내기 모두 별도로 분리합니다. 시연 경로도 동의·피드백 화면을 시험할 수 있습니다.
4. 일반 production 저장소와 전역 `WEB_ANALYTICS_ENV`는 그대로 둡니다. 운영 전체를 synthetic으로 전환하지 않습니다.
5. URL 쿼리·프론트엔드 플래그·임의 요청 본문만으로 시험 분류를 선택하게 하지 않습니다.

이번 격리 실행은 실제로 별도 synthetic 세션과 평가 마커를 확인했습니다. 기존 운영 데이터는 읽거나 변경하지 않았습니다.

## 6. 슬라이드 단축키와 영상

iframe에서 발생한 키보드 입력은 부모의 일반 DOM 이벤트로 전파되지 않습니다. 격리 실험에서는 iframe에 포커스를 둔 ArrowRight가 부모 슬라이드 해시를 바꾸지 않았습니다.
다만 부모의 버튼으로 포커스가 이동하면 부모 단축키가 다시 작동할 수 있으므로, 발표 코드에는 명시적 `demoActive` 상태를 두고 시연 중 이동 단축키를 중지하는 방식이 좋습니다.
‘시연 종료·발표로 복귀’ 버튼으로 해제하고, iframe은 슬라이드 이동으로 불필요하게 제거하지 않도록 생명주기를 정합니다.
부모와 서비스가 postMessage로 소통하면 event.origin·event.source·메시지 종류를 모두 확인하고, 메시지로 추천 답변을 자동 입력하거나 세션 비밀을 전달하지 않습니다.

영상은 실제 서비스의 video와 HLS 모듈을 그대로 사용합니다. iframe 권한의 fullscreen·사용자 클릭 재생을 확인하고 기존 Steam CDN·blob 미디어 CSP를 보존해야 합니다.
이번 재생 검증은 처음 노출된1개 영상입니다. 모든 게임 영상·HLS native/fallback·Safari·발표장 브라우저 검증을 완료한 것은 아닙니다.

## 7. 현재 변경한 것과 변경하지 않은 것

이번 작업에서는 발표 폴더에 조사 문서·진단 스크립트·증거만 추가했습니다. 발표의 실제 시연 UI 전환, 서비스 소스 수정, 운영 설정 변경, 배포는 적용하지 않았습니다.
읽기 전용 SSH는 릴리스·서비스 상태·HTTP 헤더·선택한 코드 해시만 확인했습니다. 비밀 환경 파일·세션·사용자 피드백 원문은 읽지 않았습니다.
브라우저 헤더 교체와 모의 쿠키 응답은 해당 임시 프로필 안에서만 유효했고 서버나 공개 웹사이트를 수정하지 않았습니다.

운영 반영 전에는 전용 시연 경로와 기록 분리 구현, 실제 HTTPS 배포 후 기능·쿠키·보안 음성 검사를 별도로 통과해야 합니다. 필요한 수정 파일과 검증 순서는 [변경 가이드](IFRAME_CHANGE_PLAN.md)에 있습니다.

## 증거

- [공개 HTTP 헤더](investigation/iframe/evidence/http-headers.json)
- [VM 읽기 전용 확인](investigation/iframe/evidence/vm-readonly.txt)
- [실제 차단 콘솔·브라우저 한정 허용 실험·쿠키 실험](investigation/iframe/evidence/browser-evidence.json)
- [실제 코드 사본 전체 흐름 검증](investigation/iframe/evidence/isolated-real-engine.json)
- [제한 정책을 가정한 실제 시작 화면](investigation/iframe/evidence/client-only-header-preview.png)
- [격리한 실제 엔진 결과 화면](investigation/iframe/evidence/isolated-real-engine-result.png)

진단 스크립트는 조사 폴더 안에 있으며 현재 배포나 npm build에 자동 포함되지 않습니다. Windows Node24.11의 이미 사라진 임시 파일 rmSync 문제는 해당 격리 디렉터리에 대한 no-op만으로 우회했습니다. 이 로컬 환경 적응도 운영 배포 검증과 구분합니다.
