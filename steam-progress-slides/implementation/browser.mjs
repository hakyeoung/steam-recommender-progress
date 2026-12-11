// Actual implementation E2E. Local mode uses private HTTPS with a pinned ephemeral
// certificate and DNS mapping; --live uses the deployed URLs without those test flags.
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import https from 'node:https';
import {spawn,spawnSync} from 'node:child_process';
import {join,resolve,sep,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const live=process.argv.includes('--live'),blocked=process.argv.includes('--blocked'),edge=process.argv.includes('--edge');
const steamDefault=process.argv.includes('--steam-default');
const name=(live?'deployed':'local')+'-'+(edge?'edge':'chrome')+'-'+(blocked?'blocked':'normal')+(steamDefault?'-steam-default':'');
const out=fileURLToPath(new URL('./evidence/',import.meta.url));await fs.mkdir(out,{recursive:true});
const parentOrigin='https://hakyeoung.github.io',serviceOrigin='https://game-recommend.pusan.dev',prefix='/presentation-demo';
const web=(process.env.PRESENTATION_TEST_RELEASE||'C:/gamer_recommend/local/pickle-user-test-20261211-presentation-demo-v1')+'/recommender-mvp/web';
const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const profile=await fs.mkdtemp(join(tmpdir(),'presentation-'+name+'-'));
await fs.mkdir(join(profile,'Default'));await fs.writeFile(join(profile,'Default','Preferences'),JSON.stringify({profile:{block_third_party_cookies:blocked,cookie_controls_mode:blocked?1:0},tracking_protection:{block_all_3pc_toggle_enabled:blocked}}));
let server,data,normalRoot,spki;
if(!live){
 data=await fs.mkdtemp(join(tmpdir(),'presentation-browser-data-'));normalRoot=join(data,'normal');const demoRoot=join(data,'demo');await fs.mkdir(normalRoot);await fs.mkdir(demoRoot);
 const original=fsSync.rmSync;fsSync.rmSync=(p,...a)=>{if(resolve(String(p)).startsWith(data+sep)&&!fsSync.existsSync(p))return;return original(p,...a);};syncBuiltinESMExports();
 const load=p=>import(pathToFileURL(web+'/'+p)),{createWebServer}=await load('server.mjs'),{WebSessions}=await load('service.mjs'),{UserStudy}=await load('user-study.mjs'),{runtimeReleases}=await load('runtime-releases.mjs'),{OperationalIdentity}=await load('operational-identity.mjs'),{presentationConfig,createPresentationServer}=await load('embed-runtime.mjs');
 const config={root:join(normalRoot,'production','sessions'),studyRoot:join(normalRoot,'production','user-study'),analyticsRoot:join(normalRoot,'production','sessions','_analytics'),environment:'production',origin:serviceOrigin,secure:true,assetDirectory:pathToFileURL(web+'/dist/'),defaultReleaseId:'development-thirty-enriched-v1',userTestDeployment:true,creationLimit:30,rateLimit:1000};
 const demoConfig=presentationConfig(config,{WEB_DEMO_ENABLED:'1',WEB_DATA_ROOT:normalRoot,WEB_DEMO_DATA_ROOT:demoRoot}),releases=runtimeReleases(config),sessions=new WebSessions({...config,releases,analytics:new OperationalIdentity()}),study=new UserStudy({sessions,root:config.studyRoot,environment:'production'});
 const application=createPresentationServer({config,demoConfig,sessions,study,releases,createWebServer});
 const certificate=spawnSync('python',[fileURLToPath(new URL('./create-test-certificate.py',import.meta.url)),data],{encoding:'utf8',windowsHide:true});if(certificate.status!==0)throw Error(certificate.stderr);spki=certificate.stdout.trim();
 server=https.createServer({key:await fs.readFile(join(data,'test-key.pem')),cert:await fs.readFile(join(data,'test-cert.pem'))},(req,res)=>application.emit('request',req,res));server.on('close',()=>application.emit('close'));await new Promise(r=>server.listen(0,'127.0.0.1',r));application.emit('listening');
}
const binary=edge?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'C:/Program Files/Google/Chrome/Application/chrome.exe';
const child=spawn(binary,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',...(!live?['--disable-features=LocalNetworkAccessChecks','--no-proxy-server','--host-resolver-rules=MAP game-recommend.pusan.dev 127.0.0.1:'+server.address().port,'--ignore-certificate-errors-spki-list='+spki]:[]),...(blocked?['--test-third-party-cookie-phaseout']:[]),'--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let socket,id=0,log='',parent,frame,controlSent=null;child.stderr.on('data',c=>log+=c);child.on('error',e=>log+=e.message);
const pending=new Map(),targetSessions=new Map(),initializers=new Map(),errors=[],traffic=[],cspErrors=[],checks=[];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let apiQueue=Promise.resolve(),nextApiAt=0;
const paceAPI=()=>{const job=apiQueue.then(async()=>{await delay(Math.max(0,nextApiAt-Date.now()));nextApiAt=Date.now()+700;});apiQueue=job.catch(()=>{});return job;};
async function until(fn,ms=25000){const end=Date.now()+ms;let last;while(Date.now()<end){try{const r=await fn();if(r)return r;}catch(e){last=e;}await delay(80);}throw Error('Timeout '+(last?.message||fn.toString()));}
function send(method,params={},sessionId){return new Promise((resolve,reject)=>{const n=++id,t=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout '+method));},25000);pending.set(n,{resolve,reject,t});socket.send(JSON.stringify({id:n,method,params,...(sessionId?{sessionId}:{})}));});}
async function js(sid,expression,userGesture=false){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture},sid);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json'};
async function request(sid,p){
 const url=new URL(p.request.url);
 if(url.origin===serviceOrigin){
  if(live&&url.pathname.includes('/api/'))await paceAPI();
  if(url.pathname==='/api/study/config'&&p.request.headers['X-Cookie-Control-Probe']==='1'){await send('Fetch.continueRequest',{requestId:p.requestId},sid);return;}
  if(!['GET','HEAD'].includes(p.request.method)&&!url.pathname.startsWith(prefix+'/api/')){errors.push('Blocked production mutation: '+url.pathname);await send('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'},sid);return;}
  traffic.push({method:p.request.method,path:url.pathname});

  if(!live){await send('Fetch.continueRequest',{requestId:p.requestId},sid);return;}
 }
 if(!live&&url.origin===parentOrigin){
  const path=url.pathname.slice('/steam-recommender-progress/'.length);const file=resolve(dist,path.endsWith('/')?path+'index.html':path);assert(file.startsWith(resolve(dist)+sep));const body=await fs.readFile(file);await send('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:types[extname(file)]??'text/plain'}],body:body.toString('base64')},sid);return;
 }
 if(url.origin==='https://example.org'){await send('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html'}],body:Buffer.from('<!doctype html><title>Unauthorized parent test</title>').toString('base64')},sid);return;}
 await send('Fetch.continueRequest',{requestId:p.requestId},sid);
}
async function initialize(sid){await send('Runtime.enable',{},sid);await send('Page.enable',{},sid);await send('Network.enable',{},sid);await send('Log.enable',{},sid);await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]},sid);await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true},sid);await send('Runtime.runIfWaitingForDebugger',{},sid);}
const pass=s=>{checks.push(s);console.log(name+': PASS '+s);};
const findFrame=async()=>until(async()=>{for(const sid of targetSessions.values()){if(sid===parent)continue;try{if(await js(sid,`location.origin==='${serviceOrigin}'&&location.pathname==='${prefix}/'&&!!document.getElementById('study-consent')`)){frame=sid;return sid;}}catch{}}return false;});
const view=()=>js(frame,`fetch('${prefix}/api/session',{headers:{'X-Question-Contract':'staged-budget/1'}}).then(r=>r.json()).then(v=>({phase:v.phase,count:v.questions_presented,limit:v.limit,pause:v.budget_choice,result_id:v.result_id,attempt_id:v.attempt_id}))`);
const wait=expr=>until(async()=>{await js(frame,"document.querySelector('#game-intro-start:not(:disabled)')?.click()");return js(frame,`!document.querySelector('#main[aria-busy="true"]')&&(${expr})`);});
const click=async text=>js(frame,`(()=>{const b=[...document.querySelectorAll('button')].find(e=>!e.disabled&&e.textContent.startsWith(${JSON.stringify(text)}));if(!b)throw Error('Missing button '+${JSON.stringify(text)});b.click();})()`,true);
let videoObservation=null,result,browserVersion,cookies,protection;
try{
 const endpoint=await until(()=>/DevTools listening on (ws:\/\/\S+)/.exec(log)?.[1]);socket=new WebSocket(endpoint);await new Promise(r=>socket.addEventListener('open',r,{once:true}));
 socket.addEventListener('message',ev=>{const m=JSON.parse(ev.data),p=m.params??{},sid=m.sessionId;if(m.id){const w=pending.get(m.id);if(!w)return;pending.delete(m.id);clearTimeout(w.t);m.error?w.reject(Error(m.error.message)):w.resolve(m.result);return;}if(m.method==='Target.attachedToTarget'&&['page','iframe'].includes(p.targetInfo.type)){targetSessions.set(p.targetInfo.targetId,p.sessionId);initializers.set(p.sessionId,initialize(p.sessionId).catch(e=>errors.push(e.message)));}else if(m.method==='Fetch.requestPaused')request(sid,p).catch(e=>errors.push(e.message));else if(m.method==='Network.loadingFailed'&&!['net::ERR_BLOCKED_BY_RESPONSE','net::ERR_ABORTED'].includes(p.errorText))errors.push(p.errorText);else if(m.method==='Runtime.exceptionThrown')errors.push(p.exceptionDetails.exception?.description??p.exceptionDetails.text);else if(m.method==='Log.entryAdded'&&p.entry.text.includes('frame-ancestors'))cspErrors.push(p.entry.text);else if(m.method==='Network.requestWillBeSentExtraInfo'&&sid===frame){controlSent=!!(p.headers.Cookie??p.headers.cookie??'').includes('demo_thirdparty_control=');}});
 browserVersion=await send('Browser.getVersion');await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true});const {targetId}=await send('Target.createTarget',{url:'about:blank'});parent=await until(()=>targetSessions.get(targetId));await initializers.get(parent);
 await send('Network.setCookie',{name:'demo_thirdparty_control',value:'probe',url:serviceOrigin+prefix+'/',path:'/',secure:true,httpOnly:true,sameSite:'None'},parent);
 await send('Emulation.setDeviceMetricsOverride',{width:1680,height:1044,deviceScaleFactor:1,mobile:false},parent);await send('Emulation.setFocusEmulationEnabled',{enabled:true},parent);
 await send('Page.navigate',{url:parentOrigin+'/steam-recommender-progress/progress/#slide-3'},parent);await until(()=>js(parent,"!!document.querySelector('#demo-enter')"));await js(parent,"document.querySelector('#demo-enter').click()",true);await findFrame();await until(()=>js(parent,"!document.querySelector('.demo-status')"));pass('Real deck enters the origin-limited embedded service');
 if(steamDefault){
  const expected='https://steamcommunity.com/profiles/76561198259986725/';
  const open=async()=>{await click('Steam 기록으로 시작하기');await wait("!![...document.querySelectorAll('button')].find(b=>b.textContent==='프로필 주소 입력하기')");await click('프로필 주소 입력하기');await wait("!!document.getElementById('steam-account')&&!document.getElementById('steam-account').disabled");};
  await open();assert.equal(await js(frame,"document.getElementById('steam-account').value"),expected);pass('Presenter Steam profile is prefilled without paste');
  assert.equal(traffic.some(r=>r.path.endsWith('/api/steam/import')),false);pass('Prefill does not trigger Steam account lookup');
  await js(frame,"(()=>{const e=document.getElementById('steam-account');e.value='76561198000000000';e.dispatchEvent(new Event('input',{bubbles:true}));})()");await click('공개 설정 안내');await click('프로필 주소 입력하기');await wait("!!document.getElementById('steam-account')&&!document.getElementById('steam-account').disabled");assert.equal(await js(frame,"document.getElementById('steam-account').value"),'76561198000000000');pass('Presenter may edit the value and return without it being overwritten');
  await js(frame,'location.reload()');await findFrame();await open();assert.equal(await js(frame,"document.getElementById('steam-account').value"),expected);pass('Fresh iframe load restores the requested default');
  await js(frame,"document.getElementById('steam-account').scrollIntoView({block:'center'})");const shot=await send('Page.captureScreenshot',{format:'png'},parent);await fs.writeFile(join(out,name+'.png'),Buffer.from(shot.data,'base64'));
  assert.equal(errors.length,0,errors.join('\n'));await fs.writeFile(join(out,name+'.json'),JSON.stringify({passed:true,browser:browserVersion,scope:live?'public deployed iframe':'local HTTPS new release',checks,default_profile:expected,automatic_lookup:false,production_mutations:0,traffic,errors},null,2)+'\n');
 }else{
 // Probe request headers contain an ordinary SameSite=None cookie only when unblocked.
 controlSent=null;await js(frame,`fetch('/api/study/config',{headers:{'X-Cookie-Control-Probe':'1'}}).then(r=>r.json())`);await until(()=>controlSent!==null);protection={requestedBlocked:blocked,ordinaryThirdPartyCookieSent:controlSent};assert.equal(controlSent,!blocked,'Effective third-party cookie setting');pass(blocked?'Third-party blocking proved by rejected unpartitioned control cookie':'Normal cookie environment proved by unpartitioned control cookie');
 await js(frame,"document.getElementById('study-consent').click()");await click('바로 추천 시작');await wait("!!document.querySelector('.choices button:not(:disabled)')");pass('New recommendation and consent use demo APIs');
 for(let i=0;i<25;i++){
  await wait("!!document.querySelector('.choices button:not(:disabled)')||!!document.querySelector('.budget-choice')||!!document.querySelector('.game-card')");const v=await view();
  if(v.pause&&v.limit===12){await click('4문항 더 답하기');await wait("!!document.querySelector('.choices button:not(:disabled)')");pass('12-question checkpoint extends to 16 using actual policy');continue;}
  if(v.pause||v.phase!=='questions')break;
  if(!videoObservation&&await js(frame,"!!document.querySelector('.scene-primary,.video-preview')")){
   assert(await js(frame,"document.querySelector('#main').innerText.length>150"));await send('Page.bringToFront',{},parent);await js(frame,"document.querySelector('.scene-primary,.video-preview')?.click()",true);
   await until(()=>js(frame,"['playing','error','blocked'].includes(document.querySelector('[data-playback-status]')?.dataset.playbackStatus)"));await delay(1300);
   videoObservation=await js(frame,"(()=>{const v=document.querySelector('video');return {status:document.querySelector('[data-playback-status]')?.dataset.playbackStatus,currentTime:v?.currentTime,duration:v?.duration,audioDecodedBytes:v?.webkitAudioDecodedByteCount??0,muted:v?.muted,volume:v?.volume,kind:v?.currentSrc.startsWith('blob:')?'HLS':'direct'}})()");assert.equal(videoObservation.status,'playing');assert(videoObservation.currentTime>0);assert(videoObservation.audioDecodedBytes>0);assert.equal(videoObservation.muted,false);assert(videoObservation.volume>0);await js(frame,"document.querySelector('video')?.pause()");pass('Game explanation and real video/audio decode and play');
  }
  if(v.count===3){const before=v.attempt_id;await js(frame,'location.reload()');await wait("!!document.querySelector('.choices button:not(:disabled)')");assert.deepEqual(await view(),v);pass('Reload restores demo attempt and question');
   await js(parent,"window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))");assert.equal(await js(parent,'location.hash'),'#slide-3');assert.equal(await js(parent,"document.getElementById('next').disabled"),true);
   await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39},frame);await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39},frame);assert.equal(await js(parent,'location.hash'),'#slide-3');pass('Parent and iframe keys cannot move slides during demo');
   await js(parent,"document.getElementById('demo-exit').click();location.hash='slide-4'");await until(()=>js(parent,"location.hash==='#slide-4'&&document.querySelector('.slide')?.dataset.slide==='4'"));await js(parent,"location.hash='slide-3'");await until(()=>js(parent,"!document.querySelector('.demo-panel').hidden"));await js(parent,"document.getElementById('demo-enter').click()",true);assert.equal((await view()).attempt_id,before);assert.equal((await view()).count,3);pass('Explicit exit, slide navigation and return preserve the same iframe and attempt');
  }
  const previous=v.count;await js(frame,"(()=>{const b=[...document.querySelectorAll('.choices button:not(:disabled)')];(b.find(e=>e.textContent==='마음에 들 것 같다')??b[0]).click()})()");await until(()=>js(frame,`!document.querySelector('#main[aria-busy="true"]')&&(document.querySelector('progress')?.value!==${previous}||!!document.querySelector('.budget-choice')||!!document.querySelector('.game-card'))`));
 }
 result=await view();if(result.pause){await click('지금 추천 결과 보기');await until(async()=>(await view()).phase==='results');}result=await view();assert.equal(result.phase,'results');assert.equal(result.count,16);assert(await js(frame,"document.querySelectorAll('.game-card').length>0"));assert(await js(frame,"document.getElementById('main').innerText.includes('내 선호와 연결된 추천 이유')"));pass('Actual engine produces final games and recommendation explanations after 16 answers');
 let screenshot=await send('Page.captureScreenshot',{format:'png'},parent);await fs.writeFile(join(out,name+'-results.png'),Buffer.from(screenshot.data,'base64'));
 await click('결과에 대한 피드백');await wait("!![...document.querySelectorAll('button')].find(e=>e.textContent==='최초 평가 저장')");await click('최초 평가 저장');await wait("document.querySelector('#main').textContent.includes('최초 결과 평가를 저장했습니다')");pass('Feedback is accepted through the demo study endpoint');
 cookies=(await send('Storage.getCookies')).cookies.filter(c=>c.name.startsWith('__Secure-rogue_demo_')).map(({name,path,secure,httpOnly,sameSite,partitionKey})=>({name,path,secure,httpOnly,sameSite,partitionKey}));assert(cookies.length>=2);assert(cookies.every(c=>c.secure&&c.httpOnly&&c.sameSite==='None'&&c.path===prefix+'/'&&c.partitionKey));pass('Cookie attributes confirm partitioned HttpOnly demo namespace');
 // Reset uses the real parent confirmation; accept only this explicit test action.
 const dialog=p=>{if(p.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:true},p.sessionId).catch(()=>{});};const listener=e=>dialog(JSON.parse(e.data));socket.addEventListener('message',listener);await js(parent,"document.getElementById('demo-reset').click()",true);await until(()=>js(frame,"!![...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('바로 추천 시작'))"));socket.removeEventListener('message',listener);assert.equal((await view()).phase,undefined);await click('바로 추천 시작');await wait("!!document.querySelector('.choices button:not(:disabled)')");assert.notEqual((await view()).attempt_id,result.attempt_id);pass('Parent reset clears only demo cookies/storage and starts a distinct recommendation');
 await js(parent,"document.getElementById('demo-exit').click()");
 // Browser enforces actual CSP for both forbidden embedding cases, without API writes.
 await js(parent,`(()=>{const f=document.createElement('iframe');f.id='forbidden-root';f.src='${serviceOrigin}/';document.body.append(f)})()`);await until(()=>cspErrors.some(x=>x.includes("'none'")));pass('Normal operating page remains blocked inside the authorized deck');
 const badTarget=await send('Target.createTarget',{url:'about:blank'}),bad=await until(()=>targetSessions.get(badTarget.targetId));await initializers.get(bad);await send('Page.navigate',{url:'https://example.org/'},bad);await until(()=>js(bad,"document.readyState==='complete'"));const count=cspErrors.length;await js(bad,`(()=>{const f=document.createElement('iframe');f.src='${serviceOrigin}${prefix}/';document.body.append(f)})()`);await until(()=>cspErrors.length>count);pass('Unauthorized parent is rejected by demo frame-ancestors');await send('Target.closeTarget',{targetId:badTarget.targetId});
 assert.equal(errors.length,0,errors.join('\n'));assert(!traffic.some(x=>!['GET','HEAD'].includes(x.method)&&!x.path.startsWith(prefix+'/api/')));
 const report={passed:true,mode:live?'actual deployed deck and service':'new route implementation on private HTTPS server; exact hostname and real cookie transport; ephemeral pinned test certificate',browser:browserVersion,protection,checks,video:videoObservation,answers:result.count,result_received:true,cookies,traffic,errors,cspErrors,production_mutations:0,fixture:data??null};await fs.writeFile(join(out,name+'.json'),JSON.stringify(report,null,2)+'\n');
 }
 console.log(name+': COMPLETE');
}catch(e){await fs.writeFile(join(out,name+'-failure.json'),JSON.stringify({error:e.message,checks,cookies,browserVersion,protection,video:videoObservation,errors,traffic,cspErrors},null,2));try{if(parent){const shot=await send('Page.captureScreenshot',{format:'png'},parent);await fs.writeFile(join(out,name+'-failure.png'),Buffer.from(shot.data,'base64'));}}catch{}throw e;}
finally{if(socket?.readyState===1){try{await send('Browser.close');}catch{}socket.close();}child.kill();if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}await fs.rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200}).catch(()=>{});}
