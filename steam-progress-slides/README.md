# 다음 한 판 · 최종 발표 (10장)

기존 웹 발표를 최종 추천 시스템과 사용자 평가 중심으로 교체했습니다. 평가 기준일은 2026년 12월 11일(KST)입니다.

## 실행과 빌드

Node.js 22.12 이상. 이 폴더에서 실행합니다. Windows에서는 npm.cmd, macOS/Linux에서는 npm을 사용합니다.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd test
npm.cmd run build
npm.cmd run test:browser
npm.cmd run preview -- --host 127.0.0.1
```

개발 화면: http://localhost:5173/ 또는 http://localhost:5173/progress/
빌드 미리보기: http://127.0.0.1:4173/ 또는 http://127.0.0.1:4173/progress/
file:// 대신 HTTP 서버를 사용합니다. Node·프론트엔드 의존성·잠금 파일은 기존 설정을 유지합니다.

## 발표 조작

- 방향키·PageUp/PageDown·Space·하단 버튼: 이동
- Home/End: 처음/마지막
- F·전체 화면 버튼: 전체 화면 진입/해제
- N·발표 메모: 슬라이드별 설명과 주의사항
- 화면 이미지 클릭: 캡처 전체 확대, Esc로 닫기
- 하단 점: 원하는 슬라이드 선택, 현재/전체 번호 표시
- #slide-1 ~ #slide-10: 직접 링크, 잘못된 범위는 유효한 장으로 보정

시연 모드에서는 슬라이드 이동 키와 하단 이동 버튼이 잠깁니다. ‘시연 종료 · 발표로’로 해제하며 진행은 유지합니다. ‘새 시연 시작’은 시연 쿠키와 브라우저 저장소만 초기화합니다.

일반 장은 1600×900 캔버스를 화면 안에 비율 유지하여 배치합니다. 3장은 화면 크기에 맞는 서비스 영역을 최대한 확보합니다. 모바일도 같은 발표 구도를 축소 표시하므로 휴대전화에서 세부 문구를 읽을 때는 확대 이미지·발표 메모를 활용합니다.

## 발표 구성

1. 프로젝트 소개
2. 최종 추천 시스템과 응답 반영 구조
3. 실제 서비스 시연 시작
4. 사용자 평가 개요
5. 질문 수와 경과 시간
6. 추천 게임 평가
7. 신규 게임 발견 사례
8. 사용자 경험 평가
9. 자유 의견 분석
10. 결론과 향후 개선 방향

[발표자 설명](PRESENTER_NOTES.md)에 핵심 메시지·그래프 해석·주의사항을 정리했습니다. 같은 파일을 화면의 발표 메모에도 사용해 내용이 어긋나지 않게 했습니다.
[내용·화면·공식 이미지 출처](public/progress/sources.md)와 [이미지 해시 기록](public/media/assets-manifest.json)을 함께 제공합니다.

4~10장의 분석 대상은 현재 추천 방식의 피드백 제출7세션으로 통일했습니다. 같은7세션의 질문 수는12문항4/16문항3/20문항0, 경과 시간은 중앙값2분27초·평균2분44초·범위1분16초~5분42초입니다. 게임별 평가15건과 신규발견3건도 같은 대상에서 집계합니다.
3장에서 ‘시연 모드 시작’을 누르면 /presentation-demo/의 실제 추천 UI를 iframe 내부에서 조작합니다. 추천 로직과 UI는 운영 릴리스를 재사용하고 기록은 별도 synthetic 저장소로 보냅니다. 새 탭은 연결 실패 시에만 제공하며 같은 시연 경로를 사용합니다. 5장의 질문 추가 선택 설명에는 기존 UI 캡처를 유지합니다.

## 검증

npm test는 원본 수치/인용 대조, 표본 구분, 공식 이미지·캡처 SHA256, 10장 설명과 이전 발표 제거를 확인합니다. 원본 집계 TXT 두 파일이 없는 체크아웃에서는 원본 대조 항목만 skip되며 나머지는 실행됩니다. 원본 TXT는 발표에 자동 복사하지 않습니다.

브라우저 검사는 프로덕션 dist를 /steam-recommender-progress/ 하위 경로로 서비스해 루트와 /progress/ 모두 검사합니다. Chrome을 사용하며 CHROME_PATH로 다른 Chromium 실행 경로를 지정할 수 있습니다. 브라우저 프로필은 별도 임시 디렉터리이고 사용자 브라우저 프로필은 사용하지 않습니다.

검증 해상도: 1680×1044(1600×900 캡처), 1600×900, 1280×720, 1920×1080, 390×844. 스크린샷과 결과는 tests/artifacts/에 저장합니다. [최종 검증 보고](FINAL_REPORT.md)를 참고하세요.

## 기존 배포 유지

기존 .github/workflows/deploy.yml은 수정하지 않았습니다. main push 시 기존 GitHub Actions가 npm ci → npm test → npm run build를 실행하고 steam-progress-slides/dist 하나를 기존 Pages에 올립니다.
Vite base는 계속 ./입니다. 빌드에서 루트 HTML과 /progress/index.html이 같은 해시 자산을 참조하도록 깊이만 조정합니다. 이미지와 스타일은 모두 사이트 안에 포함되어 외부 서비스가 끊겨도 발표 화면을 표시합니다.

- https://hakyeoung.github.io/steam-recommender-progress/
- https://hakyeoung.github.io/steam-recommender-progress/progress/

배포는 기존 main 브랜치와 GitHub Actions → GitHub Pages 절차를 사용합니다. 서비스 배포는 별도 관리자 인증이 필요합니다. 서비스와 발표자료의 배포 및 공개 4환경 전체 시연 검증을 완료했습니다. 결과와 설치·복구 명령은 [시연 구현 및 배포 보고](DEMO_IMPLEMENTATION_REPORT.md)를 확인하세요.
이전 발표 정적 페이지·스타일·검색 데모와 과거 캡처는 정리했으며 Git 이력에 남습니다. /demo/는 최종 발표에서 사용하지 않아 제거했습니다.

## 시연 구현 검증

- `implementation/service/test.mjs`: HTTP 보안·쿠키·운영 저장소 분리 8개 검사 그룹.
- `implementation/browser.mjs`: 새 경로의 전체 추천 흐름. Chrome/Edge × 일반/서드파티 쿠키 차단의 4환경.
- `implementation/evidence/local-*.json`: 실제 새 코드의 로컬 HTTPS 검증 증거. 공개 운영 배포 검증과 구분합니다.
- `node implementation/browser.mjs --live` / `--live --blocked` / `--live --edge` / `--live --edge --blocked`: 실제 배포 후 전체 시연 검증. 운영 경로의 변경 요청은 검사 도구가 차단합니다.

로컬 HTTPS 검사에는 임시 인증서 고정과 DNS 매핑을 사용하고, 루프백 테스트용 로컬 네트워크 접근 검사만 해제합니다. 실제 공개 배포 검사에는 이 설정을 사용하지 않습니다. 기존 격리 조사(`investigation/iframe/`)는 다시 실행하지 않았습니다.
소스의 정식 변경 폴더는 `C:/gamer_recommend/recommender-mvp/presentation-embed-2026-12-11/`입니다. `implementation/service/`는 검토 가능한 변경 파일 사본입니다.

## 후속 수정 반영

8장 사용자 경험 평가의 범례는 예·아니오·모르겠음으로 통일했습니다. 부담 문항은 부담스럽지 않았다로 바꾸어 예5·아니오1·모르겠음1로 대응합니다.
일반 출처 표기는 제거하고1·7장의 공식 Steam 이미지 표기만 남겼습니다. 세션 보관·재이용·운영 점검·고유 이용자·방문자 수 설명을 발표에서 제거했습니다.
요청별 반영 여부와 검증 범위는 FINAL_REPORT.md에 정리했습니다. 브라우저 검사는 현재15개 그룹입니다.

## 공통 분석 대상

모든 평가 슬라이드는 현재 추천 방식의 피드백 제출7세션을 사용합니다. 기존의 표본 차이 설명과 전체 이용 현황은 제외하고4장을 사용자 평가 개요로 바꿨습니다. 사용자 경험 평가8장과 자유 의견9장은 연속 배치합니다.

공통 통계는 src/feedback-cohort.json에 기록합니다. scripts/feedback-cohort.mjs로 동의한 운영 평가 내보내기 원본에서 재생성하며 공개 파일에는 집계값과 원본 해시만 저장합니다.

```powershell
node scripts/feedback-cohort.mjs PRIVATE_EXPORT src/feedback-cohort.json
```
