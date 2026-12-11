import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {usage, usageDisplay, experienceSource, experience, liveServiceUrl, budgets, elapsed, gameRatings, discoveries, feedbackThemes, policy, feedbackCohort} from '../src/data.mjs';
const root = new URL('../',import.meta.url), publicRoot = new URL('../public/',import.meta.url);
const read = async path => (await readFile(new URL(path,root),'utf8')).replace(/^\uFEFF/,'');
const usageFile = new URL('../../전체-이용-집계-2026-12-11.txt',import.meta.url);
const feedbackFile = new URL('../../피드백-정리-2026-12-11.txt',import.meta.url);
test('source snapshots agree with every displayed measurement and quotation', {skip:!existsSync(usageFile)||!existsSync(feedbackFile)}, async () => {
 const usageText=await readFile(usageFile,'utf8'), feedback=await readFile(feedbackFile,'utf8');
 const measured=[...usageText.matchAll(/^(?:현재 서버|하나 이상의|추천 결과 제공|익명 평가 기록|피드백을 제출)[^\n]*?: (\d+)개/gm)].map(m=>Number(m[1]));
 assert.deepEqual(usage.map(x=>x[1]),measured);
 const block=feedback.split('3. 서비스 평가')[1].split('4. 추천 게임')[0];
 const rows=[...block.matchAll(/^[^\n|]+\| (\d) \| (\d) \| (\d) \| (\d)/gm)].map(m=>m.slice(1,4).map(Number));
 assert.deepEqual(experienceSource.map(r=>[r.yes,r.no,r.unknown]),rows);
 assert.deepEqual(experience.map(r=>[r.yes,r.no,r.unknown]),rows.map((r,i)=>i===2?[r[1],r[0],r[2]]:r));
 assert.match(feedback,/현재 정책만: 15건 중 관심 있음6 \/ 확신 없음7 \/ 이미 알고 있거나 해봄2 \/ 관심 없음0/);
 assert.deepEqual(gameRatings.map(x=>x.value),[6,7,2,0]);
 assert.match(feedback,/12문항 단계에서 종료5 \/ 16문항 단계에서 종료4 \/ 20문항 단계 종료0/);
 const index=feedback.split('9. 세션별 색인')[1].split('10. 제출된')[0];
 const cohort=[...index.matchAll(/^S\d+ \| [^|]+ \| supported-first-b\/1 \| 예 \| 제출 \| (\d+) \| (\d+) \|/gm)];
 assert.equal(cohort.length,7);assert.deepEqual(budgets,[12,16,20].map(n=>[n,cohort.filter(r=>Number(r[2])===n).length]));
 assert.match(feedback,/중앙값2분13초, 평균2분29초, 범위1분00초~5분42초/);
 assert.deepEqual(elapsed,{median:147,mean:164,min:76,max:342});
 const privateExport='C:/gamer_recommend/local/feedback-review-2026-12-11/feedback-8b9aVk.json';
 if(existsSync(privateExport)){
  const bytes=await readFile(privateExport);assert.equal(createHash('sha256').update(bytes).digest('hex'),feedbackCohort.source_sha256);
  const rows=JSON.parse(bytes).records.filter(r=>r.policy?.id===policy&&r.consent?.accepted&&!r.synthetic&&(r.initial||r.after));assert.equal(rows.length,7);
  const times=rows.map(r=>r.duration_ms).sort((a,b)=>a-b);
  assert.deepEqual(elapsed,{median:Math.round(times[3]/1000),mean:Math.round(times.reduce((a,b)=>a+b,0)/7/1000),min:Math.round(times[0]/1000),max:Math.round(times.at(-1)/1000)});
 }
 for(const {quote} of feedbackThemes)assert.ok(feedback.includes(quote),quote);
 assert.match(feedback,/Monster Train\(S03\), Hand of Fate\(S10\), Noita\(S10\)/);
});
test('all evaluation exhibits use the same seven feedback sessions',()=>{
 assert.equal(policy,'supported-first-b/1');
 assert.ok(experience.every(x=>x.yes+x.no+x.unknown===7));
 assert.equal(experience.filter(x=>x.rephrase).length,1);
 assert.deepEqual([experience[2].yes,experience[2].no,experience[2].unknown],[5,1,1]);
 assert.equal(experience[2].label,'질문 수나 과정이 부담스럽지 않았다');
 assert.deepEqual(usageDisplay.map(x=>x[1]),[31,26,14,8]);
 assert.equal(liveServiceUrl,'https://game-recommend.pusan.dev/');
 assert.equal(feedbackCohort.sessions,7);assert.equal(budgets.reduce((s,x)=>s+x[1],0),7);
 assert.equal(gameRatings.reduce((s,x)=>s+x.value,0),15);
 assert.equal(discoveries.length,3);assert.equal(new Set(discoveries.map(x=>x.session)).size,2);
});
test('all official images and existing service captures match recorded SHA256',async()=>{
 const manifest=JSON.parse(await read('public/media/assets-manifest.json'));
 assert.equal(manifest.files.length,8);
 for(const entry of manifest.files){const bytes=await readFile(new URL('media/'+entry.file,publicRoot));assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,entry.file);}
 const expected=['b0b25cbbfc7608af4871a010fbf884ce3029b446f980a7843ac55c9e38609973','ac31989f0f6f05009a64d64d98581083a56200abec42ca5844d74a61398cd30e','87dd4c08aa3273769ca28aedd2bba1823e8dd8d576595b6a1590a300ddd9c4c0'];
 assert.deepEqual(discoveries.map(g=>manifest.files.find(f=>f.file===g.appid+'.jpg').sha256),expected);
});
test('ten speaker explanations and no obsolete presentation payload remain',async()=>{
 const notes=await read('PRESENTER_NOTES.md');assert.equal([...notes.matchAll(/^## \d+\./gm)].length,10);
 const app=await read('src/App.jsx'), slides=await read('src/slides.jsx');
 for(const legacy of ['SEPTEMBER','OCTOBER','User-KNN','Steam API 기반 개인','LLM에 제공할 입력'])assert.ok(!app.includes(legacy)&&!slides.includes(legacy),legacy);
 const demo=await read('src/DemoPanel.jsx');assert.match(demo,/<iframe/);assert.match(demo,/id="live-demo"/);assert.match(demo,/presentation-demo\//);assert.match(demo,/event.source!==frame.current/);assert.doesNotMatch(app,/출처:/);assert.doesNotMatch(slides,/재이용|운영 점검|고유 이용자|전체 방문자|긍정적 경험|개선 신호/);assert.ok(!existsSync(new URL('demo/',publicRoot)));
 for(const path of ['progress/sources.md','favicon.svg'])await access(new URL(path,publicRoot));
});
