// Isolated integration: exact deployed code, synthetic data, browser-only HTTPS adapter.
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {join,resolve,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
console.log('flow: native modules loaded');
const root='C:/gamer_recommend/local/pickle-user-test-20261204-reviewed-video-hls-v2';
const web=root+'/recommender-mvp/web';
const {WebSessions}=await import(pathToFileURL(web+'/service.mjs'));
console.log('flow: service module loaded');
const {createWebServer}=await import(pathToFileURL(web+'/server.mjs'));
console.log('flow: server module loaded');
const {runtimeReleases}=await import(pathToFileURL(web+'/runtime-releases.mjs'));
const {OperationalIdentity}=await import(pathToFileURL(web+'/operational-identity.mjs'));
const {UserStudy}=await import(pathToFileURL(web+'/user-study.mjs'));
const out=fileURLToPath(new URL('./evidence/',import.meta.url));await fs.mkdir(out,{recursive:true});
const temporaryRoot=fileURLToPath(new URL('./temporary/',import.meta.url));await fs.mkdir(temporaryRoot,{recursive:true});
const data=await fs.mkdtemp(join(temporaryRoot,'synthetic-'));
const profile=await fs.mkdtemp(join(tmpdir(),'iframe-local-flow-'));
const parentOrigin='https://hakyeoung.github.io',serviceOrigin='https://game-recommend.pusan.dev';
console.log('flow: constructing release registry');const releaseRegistry=runtimeReleases({userTestDeployment:true});console.log('flow: constructing synthetic sessions');
const sessions=new WebSessions({root:join(data,'sessions'),synthetic:true,environment:'synthetic',analytics:new OperationalIdentity(),releases:releaseRegistry,defaultReleaseId:'development-thirty-enriched-v1'});
// Windows Node24.11 rmSync(force) crashes on an already-renamed missing temp file.
// Skip only that no-op inside this experiment's newly created synthetic directory.
const nativeRmSync=fsSync.rmSync;fsSync.rmSync=(target,...args)=>{if(resolve(String(target)).startsWith(resolve(data)+sep)&&!fsSync.existsSync(target))return;return nativeRmSync(target,...args);};syncBuiltinESMExports();
console.log('flow: sessions ready, constructing study');
const study=new UserStudy({sessions,root:join(data,'study'),environment:'synthetic'});
console.log('flow: constructing isolated server');
const server=createWebServer({sessions,study,origin:serviceOrigin,secure:true,assetDirectory:pathToFileURL(web+'/dist/'),creationLimit:100,rateLimit:2000});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;console.log('flow: isolated server listening');
const sourceHashes={};for(const p of ['server.mjs','service.mjs','dist/app.js'])sourceHashes[p]=createHash('sha256').update(await fs.readFile(web+'/'+p)).digest('hex');
console.log('flow: launching browser');
const child=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let socket,id=0,log='';child.stderr.on('data',c=>log+=c);const pending=new Map(),targetSessions=new Map(),initializers=new Map(),errors=[],traffic=[];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=20000){const end=Date.now()+ms;let last;while(Date.now()<end){try{const r=await fn();if(r)return r;}catch(e){last=e;}await delay(70);}throw Error('Timeout '+(last?.message||fn.toString()));}
function send(method,params={},sessionId){return new Promise((resolve,reject)=>{const n=++id,t=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout '+method));},20000);pending.set(n,{resolve,reject,t});socket.send(JSON.stringify({id:n,method,params,...(sessionId?{sessionId}:{})}));});}
async function js(sid,expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sid);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
function localRequest(p){return new Promise((resolve,reject)=>{const headers={...p.request.headers,Host:'game-recommend.pusan.dev'};delete headers['Accept-Encoding'];delete headers['accept-encoding'];const q=http.request({hostname:'127.0.0.1',port,path:new URL(p.request.url).pathname,method:p.request.method,headers},r=>{const chunks=[];r.on('data',b=>chunks.push(b));r.on('end',()=>resolve({status:r.statusCode,headers:r.rawHeaders,body:Buffer.concat(chunks)}));});q.on('error',reject);q.end(p.request.postData??undefined);});}
async function request(sid,p){
 const url=new URL(p.request.url);
 if(url.origin===serviceOrigin){
  // Never continue a request to this origin: all bytes go to the private local server.
  const r=await localRequest(p);const responseHeaders=[];
  for(let i=0;i<r.headers.length;i+=2){const name=r.headers[i];let value=r.headers[i+1];if(name.toLowerCase()==='content-security-policy')value=value.replace("frame-ancestors 'none'",'frame-ancestors '+parentOrigin);if(name.toLowerCase()==='set-cookie')value=value.replace('SameSite=Strict','SameSite=None; Partitioned');if(!['connection','keep-alive','transfer-encoding'].includes(name.toLowerCase()))responseHeaders.push({name,value});}
  traffic.push({method:p.request.method,path:url.pathname,status:r.status,destination:'private local synthetic server',origin:p.request.headers.Origin??null});
  await send('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:r.status,responseHeaders,body:r.body.toString('base64')},sid);return;
 }
 if(!['GET','HEAD'].includes(p.request.method)){await send('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'},sid);return;}
 await send('Fetch.continueRequest',{requestId:p.requestId},sid);
}
async function initialize(sid){await send('Runtime.enable',{},sid);await send('Page.enable',{},sid);await send('Network.enable',{},sid);await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]},sid);await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true},sid);await send('Runtime.runIfWaitingForDebugger',{},sid);}
const observations=[];
try{
 const endpoint=await until(()=>/DevTools listening on (ws:\/\/\S+)/.exec(log)?.[1]);socket=new WebSocket(endpoint);await new Promise(r=>socket.addEventListener('open',r,{once:true}));
 socket.addEventListener('message',ev=>{const m=JSON.parse(ev.data),p=m.params??{},sid=m.sessionId;if(m.id){const w=pending.get(m.id);if(!w)return;pending.delete(m.id);clearTimeout(w.t);m.error?w.reject(Error(m.error.message)):w.resolve(m.result);return;}if(m.method==='Target.attachedToTarget'&&['page','iframe'].includes(p.targetInfo.type)){targetSessions.set(p.targetInfo.targetId,p.sessionId);initializers.set(p.sessionId,initialize(p.sessionId).catch(e=>errors.push(e.message)));}else if(m.method==='Fetch.requestPaused')request(sid,p).catch(e=>errors.push(e.message));else if(m.method==='Runtime.exceptionThrown')errors.push(p.exceptionDetails.text);});
 await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true});const {targetId}=await send('Target.createTarget',{url:'about:blank'});const parent=await until(()=>targetSessions.get(targetId));await initializers.get(parent);
 await send('Emulation.setDeviceMetricsOverride',{width:1600,height:1000,deviceScaleFactor:1,mobile:false},parent);await send('Page.navigate',{url:parentOrigin+'/steam-recommender-progress/progress/#slide-3'},parent);await until(()=>js(parent,"document.readyState==='complete'"));
 await js(parent,`(()=>{const f=document.createElement('iframe');f.id='synthetic-full-flow';f.title='Isolated real-engine test';f.allow='autoplay; fullscreen';f.style='position:fixed;inset:60px 30px;width:calc(100% - 60px);height:calc(100% - 100px);z-index:99999;background:white;border:4px solid #28765f';f.src='${serviceOrigin}/';document.body.append(f);})()`);
 let frame;
 await until(async()=>{for(const s of targetSessions.values()){if(s===parent)continue;try{if(await js(s,"location.origin==='https://game-recommend.pusan.dev'&&!!document.getElementById('study-consent')")){frame=s;return true;}}catch{}}return false;});
 const wait=expr=>until(async()=>{await js(frame,"document.querySelector('#game-intro-start:not(:disabled)')?.click()");return js(frame,`!document.querySelector('#main[aria-busy="true"]')&&(${expr})`);});
 const click=async text=>{await js(frame,`(()=>{const b=[...document.querySelectorAll('button')].find(e=>!e.disabled&&e.textContent.startsWith(${JSON.stringify(text)}));if(!b)throw Error('Missing button');b.click();})()`);};
 const view=()=>js(frame,"fetch('/api/session',{headers:{'X-Question-Contract':'staged-budget/1'}}).then(r=>r.json()).then(v=>({phase:v.phase,count:v.questions_presented,limit:v.limit,pause:v.budget_choice,result_id:v.result_id,attempt_id:v.attempt_id}))");
 await js(frame,"document.getElementById('study-consent').click()");await click('\uBC14\uB85C \uCD94\uCC9C \uC2DC\uC791');await wait("!!document.querySelector('.choices button:not(:disabled)')");observations.push('real recommendation start and session creation in local synthetic store');
 let videoObservation=null;
 for(let i=0;i<25;i++){
  await until(async()=>{await js(frame,"document.querySelector('#game-intro-start:not(:disabled)')?.click()");return js(frame,"!document.querySelector('#main[aria-busy=\"true\"]')&&(!!document.querySelector('.choices button:not(:disabled)')||!!document.querySelector('.budget-choice')||!!document.querySelector('.result-card'))");});
  const v=await view();if(v.pause&&v.limit===12){await click('4문항 더 답하기');await wait("!!document.querySelector('.choices button:not(:disabled)')");observations.push('12-to-16 question extension and sessionStorage request key work inside iframe');continue;}if(v.pause||v.phase!=='questions')break;
  if(!videoObservation&&await js(frame,"!!document.querySelector('.video-preview,.scene-primary')")){
   const pt=await js(frame,"(()=>{const e=document.querySelector('.scene-primary,.video-preview');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
   await send('Emulation.setFocusEmulationEnabled',{enabled:true},parent);await send('Page.bringToFront',{},parent);
   await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...pt},frame);await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...pt},frame);
   // Direct user-activation evaluation also supports OOPIF coordinate differences.
   await send('Runtime.evaluate',{expression:"document.querySelector('.scene-primary,.video-preview')?.click()",userGesture:true},frame);
   await until(()=>js(frame,"['playing','error','blocked'].includes(document.querySelector('[data-playback-status]')?.dataset.playbackStatus)"),20000);
   await delay(1200);videoObservation=await js(frame,"(()=>{const v=document.querySelector('video');return {status:document.querySelector('[data-playback-status]')?.dataset.playbackStatus,currentTime:v?.currentTime,duration:v?.duration,audioDecodedBytes:v?.webkitAudioDecodedByteCount??null,srcKind:v?.currentSrc.startsWith('blob:')?'blob':'direct'}})()");await js(frame,"document.querySelector('video')?.pause()");
  }
  if(v.count===3){const before=v.attempt_id;await js(frame,'location.reload()');await delay(150);await until(()=>js(frame,"!!document.querySelector('.choices button:not(:disabled)')"));const restored=await view();assert.equal(restored.attempt_id,before);assert.equal(restored.count,3);observations.push('iframe reload preserves HttpOnly partitioned session and question position');}
  const previous=v.count;
  await js(frame,"(()=>{const b=[...document.querySelectorAll('.choices button:not(:disabled)')];(b.find(e=>e.textContent==='\uB9C8\uC74C\uC5D0 \uB4E4 \uAC83 \uAC19\uB2E4')??b[0]).click()})()");
  await until(async()=>{const n=await view();return n.count!==previous||n.pause||n.phase!=='questions';});
 }
 let result=await view();if(result.pause){await click('\uC9C0\uAE08 \uCD94\uCC9C \uACB0\uACFC \uBCF4\uAE30');await until(async()=> (await view()).phase==='results');}result=await view();assert.equal(result.phase,'results');observations.push('answers advance through actual planner and final recommendation results are produced');
 const parentHash=await js(parent,'location.hash');await js(frame,"document.querySelector('button:not(:disabled)')?.focus()");await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39},frame);await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39},frame);assert.equal(await js(parent,'location.hash'),parentHash);observations.push('iframe ArrowRight input does not trigger parent slide navigation');
 const resultId=result.result_id;const img=await send('Page.captureScreenshot',{format:'png'},parent);await fs.writeFile(join(out,'isolated-real-engine-result.png'),Buffer.from(img.data,'base64'));
 await click('\uACB0\uACFC\uC5D0 \uB300\uD55C \uD53C\uB4DC\uBC31');await wait("!![...document.querySelectorAll('button')].find(e=>e.textContent==='\uCD5C\uCD08 \uD3C9\uAC00 \uC800\uC7A5')");await click('\uCD5C\uCD08 \uD3C9\uAC00 \uC800\uC7A5');await wait("document.querySelector('#main').textContent.includes('\uCD5C\uCD08 \uACB0\uACFC \uD3C9\uAC00\uB97C \uC800\uC7A5\uD588\uC2B5\uB2C8\uB2E4')");observations.push('feedback saves only in isolated synthetic UserStudy store');assert.equal((await view()).result_id,resultId);
 const ids=(await fs.readdir(join(data,'sessions'))).filter(x=>/^[a-f0-9-]{36}$/.test(x));const states=await Promise.all(ids.map(x=>fs.readFile(join(data,'sessions',x,'web-state.json'),'utf8').then(JSON.parse)));assert.ok(states.length>0&&states.every(x=>x.synthetic===true));
 const marker=JSON.parse(await fs.readFile(join(data,'study','environment.json'),'utf8'));assert.equal(marker.environment,'synthetic');
 for(const [p,h] of Object.entries(sourceHashes))assert.equal(createHash('sha256').update(await fs.readFile(web+'/'+p)).digest('hex'),h);
 const report={at:new Date().toISOString(),scope:'real deployed code copied release, private localhost server and synthetic storage; browser-only CSP/cookie adaptation; NOT a production deployment or full production verification',sourceHashes,observations,video:videoObservation,answers:result.count,result_received:result.phase==='results',result_unchanged_after_feedback:true,synthetic_sessions:states.length,study_environment:marker.environment,source_files_unchanged:true,production_requests_forwarded:0,traffic,errors,limitations:['CSP and cookie attributes were adapted only in the diagnostic browser','No new /presentation-demo/ route or cookie namespace implementation was deployed','Real Fetch-Metadata header coverage and browser third-party blocking require deployment tests','Only this Chrome profile and the first encountered video were tested']};
 await fs.writeFile(join(out,'isolated-real-engine.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({observations,video:videoObservation,answers:result.count,synthetic_sessions:states.length,production_requests_forwarded:0,errors}));
}catch(e){await fs.writeFile(join(out,'local-flow-error.json'),JSON.stringify({error:e.message,traffic,errors},null,2));try{if(socket){const s=[...targetSessions.values()][0],r=await send('Page.captureScreenshot',{format:'png'},s);await fs.writeFile(join(out,'local-flow-failure.png'),Buffer.from(r.data,'base64'));}}catch{}throw e;}
finally{
 if(socket?.readyState===1){try{await send('Browser.close');}catch{}socket.close();}child.kill();server.closeAllConnections();await new Promise(r=>server.close(r));
 await fs.rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200}).catch(()=>{});
 const target=resolve(data),allowed=resolve(temporaryRoot)+sep;if(!target.startsWith(allowed))throw Error('Unsafe temporary cleanup');await fs.rm(target,{recursive:true,force:true});
}
