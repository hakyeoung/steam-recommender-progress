# 발표 근거와 이미지 출처

기준일: 2026-12-11 (KST). 최종 발표는 원본 집계와 현재 운영 구현을 대조했다.
운영 추천 서비스: https://game-recommend.pusan.dev
발표 화면·그래프·스타일은 정적 자산이다. 3장의 실제 시연은 운영 서비스와 인터넷 연결을 사용하며, 5장 설명에는 검증 캡처 사본을 사용한다.

## 공통 분석 대상과 집계

4~10장의 분석 대상은 현재 추천 방식(supported-first-b/1)으로 피드백을 제출한 동의7세션이다. 모든 평가에 같은 대상을 적용한다.
원본 내보내기 SHA256: 9ae2c5e5a04169a2db1daa930e82682c3c15233f1f0f1667f0fc8053c31ddfc5.
원본과 운영 자료는 변경하지 않았다. 집계 파일은 src/feedback-cohort.json, 생성기는 scripts/feedback-cohort.mjs이다. 개인 식별자·원본 세션은 게시하지 않는다.

| 슬라이드 | 근거와 내용 |
|---|---|
| 1~2 | 현재 운영 구현과 검토된30게임·질문 정책·추천 이유 UI |
| 3 | 실제 /presentation-demo/ 서비스. 시연 기록은 운영 평가와 분리 |
| 4 | 공통7세션의 사용자 평가 개요. 게임별 평가15건·신규발견3건 |
| 5 | 같은7세션의 최종 질문 수12문항4/16문항3/20문항0. 경과 시간 중앙값147초·평균164초·범위76~342초. 밀리초 집계 후 반올림 |
| 6 | 같은7세션에서 제출한 게임 평가15건. 관심6·확신유보7·기존인지2·관심없음0 |
| 7 | 같은7세션의 new+yes 게임 평가3건. Monster Train·Hand of Fate·Noita |
| 8 | 같은7세션의 서비스 평가. 질문이해6/1/0·선호표현3/1/3·부담스럽지않음5/1/1·이유납득5/0/2 |
| 9 | 같은7세션의 자유 의견. 질문차이2·영상2·문장부담1·선호강도1·게임다양성1. 한 세션이 여러 주제에 포함 가능 |
| 10 | 같은7세션을 바탕으로 성과와 개선 과제를 정리. 정확도 일반화나 개선 효과 검증 주장은 없음 |

현재 데이터 릴리스는 development-thirty-enriched-v1이다. 발표용 경로 추가 과정에서도 추천 정책·게임 특징·운영 UI는 유지했다.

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
4~10장의 분석은 같은 피드백7세션으로 통일한다.
8장의 원본 부담 응답은 예1/아니오5/모르겠음1이고, 긍정형 문장 ‘부담스럽지 않았다’의 표시값은 예5/아니오1/모르겠음1이다. 원본은 변경하지 않았다.
