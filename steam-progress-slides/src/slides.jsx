import { assetPath, usageDisplay, liveServiceUrl, experience, budgets, elapsed, gameRatings, discoveries, feedbackThemes } from './data.mjs';

export const slides = [
  { short: '프로젝트 소개', title: '플레이 경험으로 다음 게임을 찾다', imageCredit: '이미지: 공식 Steam' },
  { short: '최종 추천 시스템', title: '응답에 따라 다음 질문이 달라집니다', subtitle: '30개 지원 게임의 플레이 특징을 사용자 선호와 연결' },
  { short: '서비스 이용 과정', title: '직접 답하며 추천 과정을 시연합니다', subtitle: '실제 서비스에서 선호 질문부터 추천 결과까지 확인' },
  { short: '서비스 이용 현황', title: '추천 결과 제공과 사용자 평가까지 운영', subtitle: '2026년 12월 11일 기준 · 현재·이전 추천 방식 포함 · 단위: 세션' },
  { short: '질문 수와 경과 시간', title: '9세션 중 4세션이 추가 질문을 선택', subtitle: '집계 대상: 현재 추천 방식의 기록 수집 동의 13세션 중 추천 결과 확정 9세션' },
  { short: '추천 게임 평가', title: '관심은 확인했지만, 확신은 나뉩니다', subtitle: '현재 정책 · 4세션에서 제출한 세션별 게임 평가 15건' },
  { short: '신규 게임 발견', title: '모르던 게임에 관심을 표현한 3건', subtitle: '현재 정책 · 2세션에서 나온 3개의 게임 평가 · 사전 인지 “처음 알게 됨” + 관심 있음', imageCredit: '이미지: 공식 Steam' },
  { short: '사용자 경험 평가', title: '이해하기 쉬워도, 선호 표현은 남은 과제', subtitle: '전체 피드백 8세션 중 현재 추천 방식 7세션 · 각 문항 응답 합계 7' },
  { short: '피드백 분석', title: '질문 차이와 영상에서 공통 불편이 나왔습니다', subtitle: '사용자 경험 평가에서 드러난 과제를 자유 의견으로 구체화 · 현재 추천 방식 중심' },
  { short: '결론과 개선 방향', title: '특징을 이해하고, 선호를 표현할 수 있어야 합니다', subtitle: '공개 운영과 탐색적 사용자 평가로 가능성과 개선 과제를 확인' },
];

export function Arrow({ loop = false }) {
  return <svg className={loop ? 'loop-arrow' : 'flow-arrow'} viewBox={loop ? '0 0 500 70' : '0 0 52 32'} fill="none" aria-hidden="true">{loop ? <path d="M480 5v25q0 20-20 20H40q-20 0-20-20V5m-10 12L20 5l10 12" /> : <path d="M2 16h44M35 5l11 11-11 11" />}</svg>;
}
function Section({ title, children, className = '' }) { return <div className={className}><h2 className="panel-title">{title}</h2>{children}</div>; }
function Screen({ file, label, className = '', onImage }) {
  return <button className={`screen ${className}`} onClick={() => onImage({ file, label })} aria-label={`${label} 실제 화면 확대`}><img src={assetPath(`media/${file}`)} alt={`${label} 실제 서비스 UI 검증 캡처`} /><span className="screen-zoom">확대 ↗</span></button>;
}
function Cover() {
  return <div className="cover-layout"><div className="cover-copy"><div className="cover-brand"><span className="brand-symbol">↗</span> 다음 한 판</div><p className="cover-kicker">로그라이크·로그라이트 게임 추천 시스템</p><h1 id="slide-title">플레이 경험으로<br />다음 게임을 찾다</h1><p className="cover-description">어떤 플레이를 좋아하는지 묻고,<br />그 응답과 연결된 게임과 이유를 제안합니다.</p><div className="cover-end"><span>최종 발표</span><span>2026.12.11</span></div></div><div className="cover-art" aria-label="서비스에서 지원하는 게임의 공식 이미지"><div className="art-column">{discoveries.map(g => <img key={g.appid} src={assetPath(`media/${g.appid}.jpg`)} alt={g.name} />)}</div><div className="cover-art-shade" /><p className="art-caption">익숙한 장르에서, 새로운 플레이를 발견하도록.</p></div></div>;
}
function System() {
  return <><div className="system-layout"><div className="system-data"><span className="big-number">30<span>개</span></span><h2>지원 게임</h2><p>조작 방식·핵심 활동 등<br />게임별 플레이 특징 정의</p><div className="feature-examples"><span>직접 조작</span><span>계획과 판단</span><span>탐험과 발견</span></div><small>검토된 특징과 응답을 연결</small></div><div className="system-process"><div className="flow-row"><div><span className="step-no">01</span><h2>선호 응답</h2><p>좋음·피하고 싶음<br />상관없음·잘 모름</p></div><Arrow /><div><span className="step-no">02</span><h2>다음 질문 선택</h2><p>응답과 남은 확인 항목을<br />바탕으로 다시 선택</p></div><Arrow /><div><span className="step-no">03</span><h2>추천과 이유</h2><p>선호와 맞는 근거<br />우려·미확인 정보 제공</p></div></div><div className="loop"><Arrow loop /><span>응답할 때마다 질문 선택에 반영</span></div><div className="system-example"><strong>예: 계획하는 플레이가 좋다면</strong><p>전투 방식·공격 예고 등 관련 경험을 구체적으로 확인</p></div></div></div><div className="takeaway">선호와 관련된 질문을 이어 가며, 추천에 필요한 근거를 모읍니다.</div></>;
}
function Journey() { return null; }
function Usage() {
  const max = Math.max(...usageDisplay.map(([,count])=>count));
  return <><div className="usage-overview"><div className="usage-bars" role="img" aria-label={usageDisplay.map(([a,b])=>`${a} ${b}세션`).join(', ')}>{usageDisplay.map(([label,value])=><div className="usage-row" key={label}><span>{label}</span><div className="bar-track"><div style={{width:`${value/max*100}%`}} /></div><strong>{value}<small>세션</small></strong></div>)}<div className="chart-axis"><span>0</span><span>세션 수</span><span>{max}</span></div></div></div><div className="cohort-summary" aria-label="전체 기록과 현재 추천 방식의 분석 대상 구분"><p>평가 수집 동의 <strong>14</strong> = 현재 <strong>13</strong> + 이전 <strong>1</strong></p><p>피드백 <strong>8</strong> = 현재 <strong>7</strong> + 이전 <strong>1</strong></p></div><p className="takeaway small">이후 분석은 현재 추천 방식을 기준으로 대상 기록을 구분해 살펴봅니다.</p></>;
}
function Experience() {
  return <><div className="chart-legend"><span><i className="answer-yes" />예</span><span><i className="answer-no" />아니오</span><span><i className="answer-unknown" />모르겠음</span><small>오른쪽: ‘예’ 응답 수 / 7</small></div><div className="experience-chart" role="img" aria-label="현재 정책 7세션의 사용자 경험 응답 분포">{experience.map(row=><div className="experience-row" key={row.label}><div className="experience-label">{row.rephrase ? <>질문 수나 과정이 <br />부담스럽지 않았다</> : row.label}</div><div className="stack">{[['yes','예'],['no','아니오'],['unknown','모르겠음']].filter(([key])=>row[key]>0).map(([key,label])=><div key={key} className={`answer-${key}`} style={{width:`${row[key]/7*100}%`}}><span>{label} {row[key]}</span></div>)}</div><strong className="ratio">{row.yes}<span>/7</span></strong></div>)}</div><div className="takeaway experience-insight"><strong>선호 표현 ‘예’는 3/7</strong><span>어떤 점이 불편했는지, 다음 장의 자유 의견에서 살펴봅니다.</span></div></>;
}
function Duration({ onImage }) {
  return <><div className="duration-layout"><Section title="추천 결과를 확정한 9세션의 질문 수" className="budget-chart"><div className="budget-columns" role="img" aria-label="12문항 5세션, 16문항 4세션, 20문항 0세션">{budgets.map(([n,count])=><div className="budget-column" key={n}><strong>{count}<small>세션</small></strong><div className="column-space"><div className={n===16?'extended':''} style={{height:`${count/5*100}%`}} /></div><span>{n}문항</span></div>)}</div><p className="chart-caption">9세션 = 피드백 제출 <strong>7</strong> + 미제출 <strong>2</strong></p></Section><div className="duration-right"><div className="time-main"><span>결과 확정까지 경과 시간 중앙값</span><strong>{Math.floor(elapsed.median/60)}<small>분</small> {elapsed.median%60}<small>초</small></strong><p>평균 2분 29초 <span>범위 1분~5분 42초</span></p></div><div className="checkpoint"><Screen file="checkpoint.png" label="12문항 후 선택" onImage={onImage} /><div><strong>원하면 4문항 더</strong><p>12·16문항 후 선택<br />최대 20문항</p></div></div></div></div><p className="takeaway small">경과 시간에는 중단·대기가 포함됩니다. 추가 질문의 정확도·만족도 개선 효과는 미검증입니다.</p></>;
}
function Results() {
  return <><div className="results-layout"><div className="ratings-chart" role="img" aria-label={gameRatings.map(x=>`${x.label} ${x.value}건`).join(', ')}>{gameRatings.map(item=><div className="rating-row" key={item.label}><span>{item.label}</span><div className="rating-track"><div className={item.tone} style={{width:`${item.value/7*100}%`}} /></div><strong>{item.value}<small>건</small></strong></div>)}</div><aside className="ratings-note"><h2>확신을 높이기 위한 과제</h2><p>확신을 유보한 이유를<br />후속 평가로 살펴볼 필요</p><p className="result-question">구매·실제 플레이 여부는<br />확인하지 않았습니다.</p></aside></div><p className="takeaway small">15건은 게임 평가 수입니다. 기존 인지·경험은 중립적으로 표시하며, 관심 없음 0건을 정확도 100%로 해석하지 않습니다.</p></>;
}
function Discovery() {
  return <><div className="discovery-layout"><div className="discovery-games">{discoveries.map(g=><figure key={g.appid}><img src={assetPath(`media/${g.appid}.jpg`)} alt={`${g.name} 공식 Steam 이미지`} /><figcaption><strong>{g.name}</strong><span>처음 알게 됨 + 관심 있음</span></figcaption></figure>)}</div><aside className="discovery-quotes"><span className="quote-intro">게임을 새롭게 이해한 의견</span><blockquote><span>Slay the Spire</span><p>“이름만 들어보고 뭐하는 게임인지<br />이번에 처음 알게됨”</p></blockquote><blockquote><span>Balatro</span><p>“영상에서 보이는 플레이 스타일은<br />상당히 취향에 맞는다”</p></blockquote><p className="discovery-note">두 자유 의견은 왼쪽의 엄격한<br />신규 발견 3건에 추가하지 않았습니다.</p></aside></div><div className="takeaway small">게임을 몰랐던 이용자가 관심을 갖거나, 게임의 플레이 특징을 새롭게 이해한 사례를 확인했습니다.</div></>;
}
function Feedback() {
  return <div className="feedback-table"><div className="feedback-head"><span>확인한 주제</span><span>실제 사용자 의견 발췌</span><span>후속 검토 방향</span></div>{feedbackThemes.map((f,i)=><div className={`feedback-row ${i<2?'shared':''}`} key={f.title}><div><strong>{f.title}</strong><small>{f.count}</small></div><blockquote>“{f.quote}”</blockquote><p>{f.task}</p></div>)}<p className="feedback-caution">반복처럼 느낀 체감과 실제 동일 질문 중복은 구분합니다. 영상 오연결·재생 시점 버그를 재현한 결과도 아닙니다.</p></div>;
}
function Conclusion() {
  return <><div className="conclusion-layout"><Section title="프로젝트에서 확인한 성과" className="conclusion-achievements"><p>플레이 경험 기반 추천을 구현하고 공개 운영</p><div className="conclusion-evidence"><strong>5/7<span>추천 이유 납득</span></strong><strong>3건<span>신규 게임 발견 · 2세션</span></strong></div><p>실제 평가를 수집하고<br />구체적인 개선 과제를 발견</p></Section><Section title="앞으로 검토할 과제" className="future-tasks"><ol>{['질문 간 차이를 명확하게 전달', '질문과 관련된 플레이 장면 제공', '질문 길이와 판단 요소 개선', '선호 강도 표현 방식 검토', '지원 게임 데이터 확장'].map(s=><li key={s}>{s}</li>)}</ol><small>향후 검토 사항이며 구현·효과 검증 전입니다.</small></Section></div><div className="limitations"><strong>탐색적 평가의 한계</strong><p>표본 제한 · 일부 피드백 미제출<br />적합 후보 누락 미평가 · 추천 정확도 일반화 불가</p></div></>;
}
export const slideComponents = [Cover, System, Journey, Usage, Duration, Results, Discovery, Experience, Feedback, Conclusion];
