import feedbackCohort from './feedback-cohort.json' with { type: 'json' };
export { feedbackCohort };
// Original whole-service snapshot retained for audit only. Slides use feedbackCohort.
export const policy = 'supported-first-b/1';
export const usage = [
  ['서버에 남은 추천 세션', 33], ['하나 이상 응답 저장', 31],
  ['추천 결과 제공 기록', 26], ['익명 평가 수집 동의', 14], ['피드백 제출', 8],
];
export const experienceSource = [
  { label: '질문을 이해하기 쉬웠다', yes: 6, no: 1, unknown: 0 },
  { label: '선호를 적절히 표현할 수 있었다', yes: 3, no: 1, unknown: 3 },
  { label: '질문 수·과정이 부담스러웠다', yes: 1, no: 5, unknown: 1, rephrase: true },
  { label: '추천 이유가 납득되었다', yes: 5, no: 0, unknown: 2 },
];
// Rephrase the burden statement positively without changing the original answers.
export const experience = experienceSource.map(row => row.rephrase
  ? {...row, label: '질문 수나 과정이 부담스럽지 않았다', yes: row.no, no: row.yes}
  : {...row});
export const usageDisplay = usage.slice(1).map(([label,count],i)=>[i===0?'질문 응답':i===1?'추천 결과 제공':label,count]);
export const liveServiceUrl = 'https://game-recommend.pusan.dev/';
export const budgets = feedbackCohort.budgets;
export const elapsed = feedbackCohort.elapsed;
export const gameRatings = [
  { label: '관심 있음', value: 6, tone: 'positive' },
  { label: '관심은 있으나 확신 없음', value: 7, tone: 'uncertain' },
  { label: '이미 알고 있거나 해봄', value: 2, tone: 'known' },
  { label: '관심 없음', value: 0, tone: 'negative' },
];
export const discoveries = [
  { name: 'Monster Train', appid: 1102190, session: 'S03' },
  { name: 'Hand of Fate', appid: 266510, session: 'S10' },
  { name: 'Noita', appid: 881100, session: 'S10' },
];
export const feedbackThemes = [
  { title: '질문 간 차이', count: '2세션', quote: '동일한 질문이 나온 것이 아닌가하는 생각이 들어', by: 'S08', task: '같은 게임의 다른 질문에서 새로 확인하는 요소를 명확하게' },
  { title: '질문을 돕는 영상', count: '2세션', quote: '당사자가 영상에서 해당하는 부분을 직접 찾아야 하는 번거로움', by: 'S08', task: '질문과 직접 관련된 플레이 장면을 확인' },
  { title: '문장과 판단 부담', count: '1세션', quote: '한 번도 플레이 해보지 않은 시스템을 내가 좋아할 수 있을지 판단하기 어렵다.', by: 'S06', task: '문장 길이와 한 번에 판단할 요소를 줄이는 방향 검토' },
  { title: '선호 강도 표현', count: '1세션', quote: '좋은 것과 매우 좋은 것을 구분해 응답하면', by: 'S03', task: '호감 강도를 구분하는 응답 방식 검토' },
  { title: '지원 게임 다양성', count: '1세션', quote: '지원 게임을 늘렸으면 좋겠다.', by: 'S06', task: '지원 게임 데이터 확장과 후보 노출 범위 점검' },
];

export function assetPath(path) { return (/\/progress(?:\/|\/index.html)?$/.test(window.location.pathname) ? '../' : './') + path; }
