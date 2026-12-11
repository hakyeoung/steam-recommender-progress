# 다음 한 판 · 게임 추천 시스템 최종 발표

플레이 경험 중심 로그라이크·로그라이트 추천 시스템의 최종 구현과 실제 사용자 평가를 다루는 10장 웹 발표입니다.

- 기존 발표 주소: https://hakyeoung.github.io/steam-recommender-progress/
- 기존 진행 발표 주소: https://hakyeoung.github.io/steam-recommender-progress/progress/
- 두 주소에 같은 최종 발표를 배포했으며, 3장의 실제 iframe 시연을 공개 환경에서 검증했습니다.
- [실행·검증·배포 안내](steam-progress-slides/README.md)
- [슬라이드별 발표자 설명](steam-progress-slides/PRESENTER_NOTES.md)
- [최종 작업 보고](steam-progress-slides/FINAL_REPORT.md)

```powershell
cd steam-progress-slides
npm.cmd ci
npm.cmd run dev
```

기존 React + Vite 프로젝트와 GitHub Actions → GitHub Pages 배포를 그대로 사용합니다. 별도 환경·사이트·비밀 환경변수는 필요하지 않습니다.
추천 서비스에 출처를 제한한 /presentation-demo/ 경로를 추가합니다. 추천 정책·게임 데이터·운영 UI는 재사용하고 시연 기록을 분리합니다. 구현·검증·배포 상태는 [시연 구현 보고](steam-progress-slides/DEMO_IMPLEMENTATION_REPORT.md)에 명시합니다.
