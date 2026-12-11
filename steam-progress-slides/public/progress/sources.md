# 발표 근거와 이미지 출처

기준일: 2026-12-11 (KST). 최종 발표는 원본 집계와 현재 운영 구현을 대조했다.
운영 추천 서비스: https://game-recommend.pusan.dev
발표 화면·그래프·스타일은 정적 자산이다. 3장의 실제 시연은 운영 서비스와 인터넷 연결을 사용하며, 5장 설명에는 검증 캡처 사본을 사용한다.

## 수치와 해석

| 슬라이드 | 출처 | 표본과 해석 |
|---|---|---|
| 1~2 | 운영 배포 보고서, adaptive-supported-b.mjs, question-planner-v2.mjs, web/question-presentation.mjs, 운영 overrides/service.mjs·app.js | 30게임, 적응형 질문, 추천 이유·우려. 과거 실험과 미채택 정책은 제외 |
| 3 | 실제 서비스 https://game-recommend.pusan.dev/presentation-demo/ | 발표 origin만 허용하는 iframe에서 실제 추천 로직·UI를 조작. 시연 기록은 synthetic 저장소로 분리 |
| 4 | 전체-이용-집계-2026-12-11.txt | 08:33 KST 저장소 마지막 상태. 전체 정책 33/31/26/14/8세션. 고유 인원·전환 퍼널 아님 |
| 5 | 피드백-정리-2026-12-11.txt §7, 운영 배포 보고서 §3 | 전체 동의14 중 현재 방식13, 그중 결과 확정9 = 피드백 제출7 + 미제출2. 12문항 5/16문항 4/20문항 0. 중앙값 133초/평균149초/범위60~342초 |
| 6 | 같은 정리 §4·§9 | 현재 정책 4세션(S03·S06·S10·S12), 게임 평가 15건. 관심 6/유보7/기존인지2/비관심0. 구매·플레이 미확인 |
| 7 | 같은 정리 §4·§5·§10 | new + yes 3건, 2세션. Slay the Spire·Balatro 의견은 엄격한 발견에 추가하지 않음 |
| 8 | 피드백-정리-2026-12-11.txt §3 | 08:09:59 KST 평가 스냅샷. 전체 피드백8 = 현재 방식7 + 이전 방식1 중 현재7세션. 부담 문항은 긍정형으로 표시 변환 |
| 9 | 같은 정리 §5·§10 | 원문 발췌. 반복·영상 각각 현재 2세션. 게임 수는 현재1+이전1. 인용 식별자는 정리의 임시 익명 번호 |
| 10 | 같은 정리 §2~8, 현재 구현 | 탐색적 평가. 개선 효과·정확도 일반화 불가. 후보 누락 미평가 |

현재 정책: supported-first-b/1. 현재 데이터 릴리스: development-thirty-enriched-v1.
원 프로젝트는 C:/gamer_recommend/recommender-mvp 이다. presentation-embed-2026-12-11/에 시연 전용 경로를 구현했으며 추천 정책·게임 특징·기존 UI 바이트를 유지했다.
현재 운영 반영 근거: staged-budget-deployment-2026-12-04/REPORT.md 및 overrides/.
배포 보고서의 출시 당시 ‘동의 평가 0건’은 12월 4일 시점이다. 최신 사용자 평가 수치는 지정된 12월 11일 두 원본 집계를 우선했다.
개인정보·원본 세션·실험용 가상 응답·독립 검증 게임 데이터는 발표에 포함하지 않았다.

## 서비스 캡처

캡처 원본은 변경하지 않고 복사했다. CSS로 일부 영역을 확대 표시하고 클릭 시 전체 사본을 보여 준다.
각 파일의 원본 상대 경로와 SHA256: [이미지 출처·해시](../media/assets-manifest.json).

- start.png: user-test-deployment-2026-12-03/browser/public-mobile-start.png. 공개 운영 UI 검증 캡처.
- question.png: candidate-policy-2026-12-01/verification/screenshots/1280-new-candidate-question.png. 같은 문구·영상 UI의 검증 캡처이며 12·16·20 구조의 증거로 쓰지 않음.
- result.png: staged-budget-deployment-2026-12-04/browser/desktop-result-20.png. 최종 예산 정책 UI 검증 캡처.
- feedback.png: user-test-deployment-2026-12-03/browser/mobile-initial-feedback.png. 현재 사용자 평가 UI의 검증 캡처. 캡처의 선택값은 실제 이용 평가와 별개.
- checkpoint.png: staged-budget-deployment-2026-12-04/browser/desktop-checkpoint-12.png. 결과 보기/4문항 더 답하기 선택 구조.

캡처는 동일 실제 이용자의 연속 흐름을 기록한 자료가 아니며 검증 화면의 추천 개수와 선택값은 발표의 평가 건수에 포함하지 않는다.

## 공식 게임 이미지

실제 서비스 web/public/game-images/에서 복사. 출처·원본 해시는 web/public/game-images.json과 대조했다.
권리는 각 게임의 권리자에게 있다. 생성형 이미지나 임의 게임 화면은 사용하지 않았다.

- Monster Train: https://cdn.akamai.steamstatic.com/steam/apps/1102190/library_600x900.jpg
- Hand of Fate: https://cdn.akamai.steamstatic.com/steam/apps/266510/library_600x900.jpg
- Noita: https://cdn.akamai.steamstatic.com/steam/apps/881100/library_600x900.jpg

표지는 게임 이미지를 배경 요소로 재사용한다. 신규 발견 슬라이드에서는 게임명·전체 캡슐 구도를 식별할 수 있게 표시한다.

## 후속 수정의 표시 규칙

슬라이드 화면에는1·7장의 공식 Steam 이미지 크레딧만 표시한다. 이 파일은 검증용 근거로 보관하며 발표 화면에서 링크하지 않는다.
4장은 저장총량33과 관련 설명을 제외해31/26/14/8만 표시한다.
8장 원본 부담 응답은 예1/아니오5/모르겠음1이고, 긍정형 문장 ‘부담스럽지 않았다’의 표시값은 예5/아니오1/모르겠음1이다. 원본은 변경하지 않았다.
