# 최종 발표 검증

npm test: 4개 검증 그룹. 로컬 원본 TXT 대조, 표본·집계 단위, 이미지 해시, 10장 설명과 이전 발표 제거.
npm run build 후 npm run test:browser: Chromium CDP 15개 검증 그룹. 저장소 하위 경로의 두 진입점, 전체10장·이미지, 긍정형 부담 문항의 대응과 예/아니오 범례, 모달, 발표 메모, 이동·번호, 해시 경계, 전체 화면, 4해상도, 자산 HTTP·JS 오류.

tests/artifacts/browser-results.json에 실제 실행 결과와 시각 검토용 slide-01.png ~ slide-10.png, mobile-overview.png를 저장합니다.
브라우저 검사는 독립 임시 프로필을 사용합니다. Chrome 경로는 CHROME_PATH로 지정 가능합니다.

정적 발표 검사는 서비스 세션을 만들지 않습니다. 3장의 명시적 시연 진입 UI와 지속되는 iframe 컴포넌트를 검사합니다.

실제 서비스 새 구현의 검증은 `implementation/browser.mjs`로 구분합니다. 로컬 HTTPS의 네 Chrome/Edge 환경은 `implementation/evidence/local-*.json`에 기록하며, `--live` 조합의 공개 전체 검증은 `deployed-*.json`에 기록합니다. 이 도구는 변경 요청을 /presentation-demo/api/로만 허용하고 기존 운영 API의 변경 요청을 차단합니다.

서버 보안·저장소 분리 8그룹은 서비스 프로젝트의 presentation-embed-2026-12-11/test.mjs에서 검사합니다. 현재 배포와 기능별 검증 결과는 DEMO_IMPLEMENTATION_REPORT.md를 참조하세요.

집계 기준은 모든 평가에서 현재 방식의 피드백7세션입니다. 질문 예산4/3/0과 시간147/164/76/342초는 같은 표본으로 재집계했습니다. 원본 TXT의7세션 색인과 대조하며, 로컬 동의 내보내기 사본이 있을 때 시간도 직접 재검산합니다. 사용자 경험8장과 자유 의견9장의 연속 배치를 확인합니다.
