// Chromium CDP checks against production files under a GitHub Pages repository prefix.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep,join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const artifacts=fileURLToPath(new URL('./artifacts/',import.meta.url));
const prefix='/steam-recommender-progress/';
const types={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.json':'application/json','.md':'text/plain; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const failedRequests=[],errors=[],checks=[];
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(!url.pathname.startsWith(prefix)){res.writeHead(404).end();return;}
  let path=resolve(root,decodeURIComponent(url.pathname.slice(prefix.length))||'.');
  if(!path.startsWith(resolve(root)+sep)&&path!==resolve(root)){res.writeHead(403).end();return;}
  if(url.pathname.endsWith('/'))path=join(path,'index.html');
  const body=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'}).end(body);
 }catch{failedRequests.push(req.url);res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const deployed=process.argv.includes('--live');
const origin=deployed?'https://hakyeoung.github.io':`http://127.0.0.1:${server.address().port}`,profile=await mkdtemp(join(tmpdir(),'final-slides-browser-'));
const browser=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let socket,id=0,lastError; let browserLog=''; child.stderr.on('data', c=>{browserLog+=c;}); child.on('exit',(code)=>{if(code)lastError=new Error('Browser exit '+code+': '+browserLog.slice(-2000));});const pending=new Map();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function eventually(fn,timeout=15000){lastError=undefined;const start=Date.now();while(Date.now()-start<timeout){try{if(await fn())return;}catch(e){lastError=e;}await delay(80);}throw new Error('Timed out: '+(lastError?.message||fn.toString())+' Browser log: '+browserLog.slice(-2500));}
function send(method,params={}){return new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>{pending.delete(n);reject(new Error('CDP timeout '+method));},20000);pending.set(n,{resolve,reject,timer});socket.send(JSON.stringify({id:n,method,params}));});}
async function js(expression,userGesture=false){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function click(selector){const point=await js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);assert.ok(point,selector);await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});await delay(30);}
async function key(key,code=key){const windowsVirtualKeyCode=({Escape:27,Home:36,End:35,PageDown:34,ArrowRight:39,ArrowLeft:37,f:70,n:78})[key]||0;await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode});}
async function go(n){await js(`location.hash='#slide-${n}'`);await eventually(()=>js(`document.querySelector('.slide')?.dataset.slide==='${n}'`));await js('document.fonts.ready');await delay(70);}
async function shot(name,canvas=true){const clip=canvas?await js(`(()=>{const r=(document.querySelector('.demo-panel:not([hidden])')||document.querySelector('.canvas-wrap')).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1}})()`):undefined;const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,...(clip?{clip}:{})});await writeFile(join(artifacts,name+'.png'),Buffer.from(r.data,'base64'));}
function pass(name){checks.push(name);process.stdout.write('PASS '+name+'\n');}
async function layout(n){
 if(n===3){const r=await js(`(()=>{const p=document.querySelector('.demo-panel'),r=p.getBoundingClientRect();return {visible:!p.hidden,inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,overflow:document.documentElement.scrollWidth>innerWidth+1};})()`);assert.equal(r.visible,true);assert.equal(r.inside,true);assert.equal(r.overflow,false);return;}

 const report=await js(`(()=>{const s=document.querySelector('.slide'),r=s.getBoundingClientRect(),f=document.querySelector('.slide-source').getBoundingClientRect();const issues=[];
 for(const e of s.querySelectorAll('h1,h2,p,figcaption,blockquote,.experience-label,.ratio,.usage-row>span,.rating-row>span,.feedback-row strong,.feedback-row small,.future-tasks li')){if(e.closest('.cover-art'))continue;const b=e.getBoundingClientRect();if(b.left<r.left-1||b.right>r.right+1||b.bottom>r.bottom+1||b.top<r.top-1)issues.push('outside: '+e.textContent);if(e.scrollWidth>e.clientWidth+2)issues.push('text width: '+e.textContent);if(!e.closest('.slide-source')&&b.bottom>f.top-5&&e!==s.querySelector('h1'))issues.push('footer overlap: '+e.textContent);}
 return {issues,slideOverflow:s.scrollHeight>s.clientHeight+1,pageOverflow:document.documentElement.scrollWidth>innerWidth+1};})()`);
 assert.deepEqual(report.issues,[],`slide ${n}: text geometry`);assert.equal(report.slideOverflow,false,`slide ${n}: vertical overflow`);assert.equal(report.pageOverflow,false,`slide ${n}: page width`);
}
try{
 let port;child.on('error',e=>{lastError=e;});
 await eventually(async()=>{const endpoint=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(browserLog);if(endpoint){port=Number(endpoint[1]);return true;}const lines=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n');port=Number(lines[0]);return port>0;});
 const targets=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(new Error(m.error.message));else p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);else if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')process.stderr.write('BROWSER '+m.params.entry.text+'\\n');else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failedRequests.push(m.params.response.url);});
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Log.enable');await mkdir(artifacts,{recursive:true});
 await send('Emulation.setDeviceMetricsOverride',{width:1680,height:1044,deviceScaleFactor:1,mobile:false});
 const htmlRoot=await readFile(join(root,'index.html'),'utf8'), htmlProgress=await readFile(join(root,'progress','index.html'),'utf8');
 assert.ok(htmlProgress.includes('../assets/'));assert.ok(htmlRoot.includes('./assets/'));
 for(const entry of ['', 'progress/']){
  await send('Page.navigate',{url:origin+prefix+entry+'#slide-1'});await eventually(()=>js(`document.querySelector('.slide')?.dataset.slide==='1'`));
  for(let n=1;n<=10;n++){
    await go(n);await js(`Promise.all([...document.querySelectorAll('.slide img')].map(i=>i.decode()))`);await layout(n);
    assert.doesNotMatch(await js(`document.querySelector('.slide').innerText`),/출처:|재이용|운영 점검|고유 이용자|전체 방문자|서버에 남은|저장된 세션|긍정적 경험|개선 신호|\?{2,}/);
    assert.equal(await js(`document.querySelector('.slide-source>span').textContent`),n===1||n===7?'이미지: 공식 Steam':'');
    if(entry==='progress/')await shot(`slide-${String(n).padStart(2,'0')}`);
  }
  pass(`${entry||'root/'}: all 10 slides fit, requested caveats removed, only Steam image credits remain`);
 }
 await go(8);
 assert.deepEqual(await js(`[...document.querySelectorAll('.experience-row')].map(r=>[...r.querySelectorAll('.stack>div')].map(x=>x.textContent.trim()))`),[['예 6','아니오 1'],['예 3','아니오 1','모르겠음 3'],['예 5','아니오 1','모르겠음 1'],['예 5','모르겠음 2']]);
 assert.equal(await js(`document.querySelectorAll('.experience-row')[2].querySelector('.answer-yes').textContent`),'예 5');
 assert.equal(await js(`document.querySelectorAll('.experience-row')[2].querySelector('.experience-label').textContent`),'질문 수나 과정이 부담스럽지 않았다');
 assert.deepEqual(await js(`[...document.querySelectorAll('.chart-legend>span')].map(e=>e.textContent)`),['예','아니오','모르겠음']);
 pass('consistent yes/no/unknown legend and correctly rephrased burden counts');
 await go(4);assert.equal(await js(`document.querySelector('.evaluation-sample>strong').textContent`),'7세션');
 assert.doesNotMatch(await js(`document.querySelector('.slide').innerText`),/이전|미제출|13세션|14|8세션|9세션/);
 await go(5);assert.match(await js(`document.querySelector('#slide-title').textContent`),/7세션 중 3세션/);assert.match(await js(`document.querySelector('.chart-caption').textContent`),/12문항 종료 4세션 · 16문항까지 연장 3세션/);assert.match(await js(`document.querySelector('.time-main').innerText`),/2분 27초/);
 for(let n=4;n<=9;n++){await go(n);assert.match(await js(`document.querySelector('.slide-heading>p').textContent`),/피드백 7세션/);assert.doesNotMatch(await js(`document.querySelector('.slide').innerText`),/현재 7 \+ 이전|피드백 제출 7 \+ 미제출|9세션|13세션|전체 피드백 8/);}
 await go(8);assert.ok(await js(`!!document.querySelector('.experience-chart')`));await go(9);assert.ok(await js(`!!document.querySelector('.feedback-table')`));pass('all evaluation slides share the seven-session cohort; 4/3 question budgets and recalculated time agree; experience directly precedes free-text feedback');
 await go(3);assert.equal(await js(`!!document.querySelector('#demo-enter')&&!document.querySelector('#live-demo')`),true);pass('slide 3 prepares persistent embedded demo with explicit entry; network starts only on entry');
 await go(5);await click('.checkpoint .screen');assert.ok(await js(`document.querySelector('.image-dialog').open`));await key('ArrowRight');assert.equal(await js(`document.querySelector('.slide').dataset.slide`),'5');await key('Escape');await eventually(()=>js(`!document.querySelector('.image-dialog').open`));pass('actual screen enlargement, Escape and modal keyboard isolation');
 for(let n=1;n<=10;n++){await go(n);await click('#notes-toggle');assert.ok(await js(`document.querySelector('.notes-dialog').open && document.querySelector('.notes-copy').textContent.includes('핵심 메시지')`));await click('#notes-close');}
 pass('all 10 presenter notes are available and close normally');
 await go(1);await key('End');await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='10'`));await key('Home');await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='1'`));await key('ArrowRight');await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='2'`));await key('PageDown');await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='3'`));await key('ArrowLeft');await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='2'`));await click('#next');await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='3'`));await click('.pagination button:nth-child(8)');await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='8'`));assert.match(await js(`document.querySelector('.page-count').textContent`),/08.*10/);pass('keyboard, buttons, pagination and current/total slide counter');
 await js(`location.hash='#slide-999'`);await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='10'`));await js(`location.hash='#slide-0'`);await eventually(()=>js(`document.querySelector('.slide').dataset.slide==='1'`));pass('out-of-range hashes clamp to valid slide indices');
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});await send('Page.bringToFront');
 await click('#fullscreen');await eventually(()=>js(`!!document.fullscreenElement`));await layout(1);await key('f','KeyF');await eventually(()=>js(`!document.fullscreenElement`));
 await key('f','KeyF');await eventually(()=>js(`!!document.fullscreenElement`));await key('f','KeyF');await eventually(()=>js(`!document.fullscreenElement`));
 const fullscreenProbe={ok:true,method:'button and F key, focused Chromium'};pass('native fullscreen button and F shortcut enter, fit and exit');
 for(const [width,height] of [[1600,900],[1280,720],[1920,1080],[390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
  for(let n=1;n<=10;n++){await go(n);await layout(n);}if(width===390)await shot('mobile-overview',false);
  pass(`${width}x${height}: all 10 slides preserve canvas ratio without overflow`);
 }
 for(const path of ['', 'progress/','media/1102190.jpg','media/assets-manifest.json','progress/sources.md'])assert.equal((await fetch(origin+prefix+path)).status,200,path);
 assert.deepEqual(errors,[]);assert.deepEqual(failedRequests,[]);pass('all local production resources load with no JavaScript errors or HTTP failures');
 await writeFile(join(artifacts,'browser-results.json'),JSON.stringify({verified_at:new Date().toISOString(),checks,errors,failedRequests,static_prefix:prefix,slide_count:10,viewports:['1680x1044','1600x900','1280x720','1920x1080','390x844'],live_deployment_checked:deployed,fullscreen:fullscreenProbe},null,2)+'\n');
 process.stdout.write(`${checks.length} browser checks passed.\n`);
}catch(e){try{await shot('failure',false);}catch{}throw e;}
finally{
 if(socket?.readyState===1){try{await send('Browser.close');}catch{}socket.close();}child.kill();server.closeAllConnections();await new Promise(r=>server.close(r));
 // Exact uniquely-created temporary profile only, never a user browser profile.
 await delay(300);await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200}).catch(()=>{});
}
