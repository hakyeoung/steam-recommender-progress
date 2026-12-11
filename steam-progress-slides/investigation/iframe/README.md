# iframe 조사 증거와 재현

이 폴더는 조사용이며 public/와 dist/에 포함되지 않습니다. 실제 운영 설정·코드는 변경하지 않았습니다.

- inspect.mjs: 실제 공개 헤더·콘솔 확인, 브라우저 내 헤더 미리보기, 가짜 응답의 쿠키 전달·origin 제한 비교. 운영 쓰기 API는 차단합니다.
- local-service-flow.mjs: 현재 운영과 같은 로컬 릴리스 사본을 읽어 사설 서버·임시 synthetic 저장소에서 전체 흐름을 시험합니다. 서비스 도메인 요청은 전부 로컬로만 처리합니다.
- evidence/http-headers.json: 공개 URL 응답.
- evidence/vm-readonly.txt: SSH로 읽은 실제 릴리스·루프백 헤더·코드 해시.
- evidence/browser-evidence.json: 실제 차단 오류, client-only 미리보기, 모의 쿠키 실험과 그 한계.
- evidence/isolated-real-engine.json: 실제 코드 사본의16문항·세션 복구·영상·결과·피드백·키보드 검사.

재현 명령은 저장소 루트에서 node steam-progress-slides/investigation/iframe/inspect.mjs 및 node steam-progress-slides/investigation/iframe/local-service-flow.mjs 입니다.
두 번째 스크립트는 C:/gamer_recommend/local/pickle-user-test-20261204-reviewed-video-hls-v2/ 사본과 Chrome을 전제로 합니다. 운영 버전이 달라지면 현재 버전의 해시를 다시 대조해야 합니다.
운영 원본 데이터나 독립 검증 게임 자료는 사용하지 않습니다. 실제 운영 환경에서 추천 시작·답변·피드백을 실행하는 도구가 아닙니다.

진단 도구의 브라우저 한정 CSP·쿠키 교체를 운영 적용으로 오해하지 마세요. None 쿠키 전달 실험도 제3자 쿠키 차단을 효과적으로 강제한 검증이 아니며 결과에 한계를 명시했습니다.
