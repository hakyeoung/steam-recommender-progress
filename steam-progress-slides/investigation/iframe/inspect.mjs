import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('./evidence/',import.meta.url));await fs.mkdir(out,{recursive:true});
const parentOrigin='https://hakyeoung.github.io',serviceOrigin='https://game-recommend.pusan.dev';
const parentBase=parentOrigin+'/steam-recommender-progress/';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const save=(name,obj)=>fs.writeFile(join(out,name),typeof obj==='string'?obj:JSON.stringify(obj,null,2)+'\n');
const wanted=['server','content-security-policy','content-security-policy-report-only','x-frame-options','permissions-policy','cross-origin-embedder-policy','cross-origin-opener-policy','cross-origin-resource-policy','access-control-allow-origin','strict-transport-security','content-type','cache-control'];
const audits=await Promise.all([parentBase,parentBase+'progress/',serviceOrigin+'/',serviceOrigin+'/app.js',serviceOrigin+'/api/study/config'].map(async url=>{
 const r=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(20000)}),body=await r.text();
 return {requested_url:url,final_url:r.url,status:r.status,headers:Object.fromEntries(wanted.map(k=>[k,r.headers.get(k)])),sha256:createHash('sha256').update(body).digest('hex'),title:body.match(/<title>(.*?)<\/title>/s)?.[1]??null,meta_csp:[...body.matchAll(/<meta[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/gi)].map(m=>m[0]),...(url.endsWith('/api/study/config')?{response:JSON.parse(body)}:{}),...(url.endsWith('/app.js')?{public_code:body}:{})};
}));
for(const row of audits){if(row.public_code){await save('live-app.js',row.public_code);delete row.public_code;}}
await save('http-headers.json',{at:new Date().toISOString(),requests:'GET only; no session, answers or feedback created',responses:audits});
console.log('HTTP audit saved');
const profile=await fs.mkdtemp(join(tmpdir(),'iframe-audit-'));
const child=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let log='',socket,id=0;const waiting=new Map(),targetSessions=new Map(),initializers=new Map();
const events=[],prevented=[],labCalls=[],forwardedLive=[];let phase='startup', restrictCookies=false;
child.stderr.on('data',c=>log+=c);
function send(method,params={},sessionId){return new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>{waiting.delete(n);reject(new Error('CDP timeout '+method));},18000);waiting.set(n,{resolve,reject,timer});socket.send(JSON.stringify({id:n,method,params,...(sessionId?{sessionId}:{})}));});}
async function until(fn,ms=18000){const end=Date.now()+ms;let last;while(Date.now()<end){try{const x=await fn();if(x)return x;}catch(e){last=e;}await delay(80);}throw new Error('Timeout '+(last?.message||fn.toString()));}
async function evaluate(sid,expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sid);if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function fulfill(sid,requestId,body,headers=[],status=200){return send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'},...headers],body:Buffer.from(body).toString('base64')},sid);}
const labParent=parentBase+'__iframe_analysis_only__.html';const deniedParent='https://untrusted.example/__iframe_analysis_only__.html';
const labPath='/__iframe_analysis_only__/';
const childScript=`(async()=>{const rows=[];for(const kind of ['strict','none','chips']){await fetch('${labPath}set/'+kind,{method:'POST',credentials:'same-origin'});const r=await fetch('${labPath}check/'+kind,{credentials:'same-origin'});rows.push(await r.json());}parent.postMessage({kind:'iframe-cookie-lab',rows},'${parentOrigin}');})().catch(e=>parent.postMessage({kind:'lab-error',error:String(e)},'${parentOrigin}'));`;
const childBody=`<!doctype html><title>Controlled cookie transport lab</title><h1>Browser-only transport probe</h1><script nonce="iframe-analysis">${childScript}</script>`;
const parentBody=`<!doctype html><title>Browser-only iframe lab</title><h1>Controlled probe; no production APIs</h1><script>window.probeMessages=[];addEventListener('message',e=>{if(e.origin==='${serviceOrigin}'&&e.source===document.querySelector('iframe').contentWindow)probeMessages.push(e.data)});</script><iframe style="width:100%;height:500px" src="${serviceOrigin+labPath}"></iframe>`;
async function onRequest(sid,p){
 const u=new URL(p.request.url),method=p.request.method;
 if(p.responseStatusCode!==undefined){
  if(phase==='client-policy-preview'&&p.request.url===serviceOrigin+'/'){
   const b=await send('Fetch.getResponseBody',{requestId:p.requestId},sid);
   const h=p.responseHeaders.map(x=>x.name.toLowerCase()==='content-security-policy'?{...x,value:x.value.replace("frame-ancestors 'none'",'frame-ancestors '+parentOrigin)}:x);
   await send('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:p.responseStatusCode,responseHeaders:h,body:b.base64Encoded?b.body:Buffer.from(b.body).toString('base64')},sid);
  }else await send('Fetch.continueResponse',{requestId:p.requestId},sid);return;
 }
 if(phase.startsWith('lab')){
  if(p.request.url===labParent||p.request.url===deniedParent){await fulfill(sid,p.requestId,parentBody,[{name:'Content-Security-Policy',value:`default-src 'self'; script-src 'unsafe-inline'; frame-src ${serviceOrigin}`}]);return;}
  if(u.origin===serviceOrigin&&u.pathname.startsWith(labPath)){
   const suffix=u.pathname.slice(labPath.length),headers=p.request.headers;
   labCalls.push({phase,method,path:u.pathname,origin:headers.Origin??headers.origin??null,fetchSite:headers['Sec-Fetch-Site']??headers['sec-fetch-site']??null,cookie_names:String(headers.Cookie??headers.cookie??'').split(';').map(x=>x.trim().split('=')[0]).filter(Boolean)});
   if(suffix===''){await fulfill(sid,p.requestId,childBody,[{name:'Content-Security-Policy',value:`default-src 'none'; script-src 'nonce-iframe-analysis'; connect-src 'self'; frame-ancestors ${parentOrigin}`}]);return;}
   if(suffix.startsWith('set/')){
    const kind=suffix.slice(4),attributes=kind==='strict'?'SameSite=Strict':'SameSite=None'+(kind==='chips'?'; Partitioned':'');
    await fulfill(sid,p.requestId,'{}',[{name:'Content-Type',value:'application/json'},{name:'Set-Cookie',value:`iframe_lab_${kind}=probe; Path=${labPath}; HttpOnly; Secure; ${attributes}`}]);return;
   }
   if(suffix.startsWith('check/')){
    const kind=suffix.slice(6),cookie=String(headers.Cookie??headers.cookie??'');
    await fulfill(sid,p.requestId,JSON.stringify({kind,sent:cookie.includes('iframe_lab_'+kind+'=probe')}),[{name:'Content-Type',value:'application/json'}]);return;
   }
  }
  prevented.push({phase,method,url:u.origin+u.pathname,reason:'lab mode permits only synthetic browser responses'});await send('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'},sid);return;
 }
 if(u.origin===serviceOrigin&&(method!=='GET'&&method!=='HEAD'||u.pathname.startsWith('/api/')&&!(phase==='client-policy-preview'&&method==='GET'&&['/api/study/config','/api/session','/api/activity-anchors'].includes(u.pathname)))){
  prevented.push({phase,method,url:u.origin+u.pathname,reason:'production API blocked by inspection harness'});await send('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'},sid);return;
 }
 if(method!=='GET'&&method!=='HEAD'){
  prevented.push({phase,method,url:u.origin+u.pathname,reason:'read-only investigation'});await send('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'},sid);return;
 }
 if(u.origin===serviceOrigin)forwardedLive.push({phase,method,path:u.pathname});await send('Fetch.continueRequest',{requestId:p.requestId},sid);
}
async function initialize(sid,info){
 await send('Runtime.enable',{},sid);await send('Network.enable',{},sid);await send('Log.enable',{},sid);await send('Page.enable',{},sid);
 await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'},{urlPattern:serviceOrigin+'/',requestStage:'Response'}]},sid);
 await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true},sid);
 if(restrictCookies)await send('Network.setCookieControls',{enableThirdPartyCookieRestriction:true,disableThirdPartyCookieMetadata:true,disableThirdPartyCookieHeuristics:true},sid).catch(()=>{});await send('Runtime.runIfWaitingForDebugger',{},sid);return info;
}
try{
 const endpoint=await until(()=>/DevTools listening on (ws:\/\/\S+)/.exec(log)?.[1]);socket=new WebSocket(endpoint);await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
 socket.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id){const w=waiting.get(m.id);if(!w)return;waiting.delete(m.id);clearTimeout(w.timer);m.error?w.reject(new Error(m.error.message)):w.resolve(m.result);return;}
  const sid=m.sessionId,p=m.params??{};
  if(m.method==='Target.attachedToTarget'&&['page','iframe'].includes(p.targetInfo.type)){
   targetSessions.set(p.targetInfo.targetId,p.sessionId);const work=initialize(p.sessionId,p.targetInfo).catch(e=>events.push({phase,type:'initialization-error',message:e.message}));initializers.set(p.sessionId,work);return;
  }
  if(m.method==='Fetch.requestPaused'){onRequest(sid,p).catch(e=>events.push({phase,type:'interception-error',message:e.message}));return;}
  if(m.method==='Log.entryAdded')events.push({phase,type:'console',level:p.entry.level,text:p.entry.text,url:p.entry.url??null});
  if(m.method==='Network.loadingFailed')events.push({phase,type:'network-failure',error:p.errorText,blockedReason:p.blockedReason??null});
  if(m.method==='Network.responseReceived'&&p.response.url.startsWith(serviceOrigin))events.push({phase,type:'service-response',url:p.response.url,status:p.response.status});
  if(m.method==='Runtime.exceptionThrown')events.push({phase,type:'exception',message:p.exceptionDetails.text});
 });
 await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true});
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});const sid=await until(()=>targetSessions.get(targetId));await initializers.get(sid);
 const version=await send('Browser.getVersion');await send('Emulation.setDeviceMetricsOverride',{width:1600,height:1000,deviceScaleFactor:1,mobile:false},sid);
 const cases=[];
 for(const url of [parentBase,parentBase+'progress/']){
  phase=url===parentBase+'progress/'?'live-progress-parent':'live-root-parent';
  await send('Page.navigate',{url},sid);await until(()=>evaluate(sid,"document.readyState==='complete'"));
  const parentInfo=await evaluate(sid,"({url:location.href,title:document.title,csp:[...document.querySelectorAll('meta[http-equiv]')].filter(x=>x.httpEquiv.toLowerCase()==='content-security-policy').map(x=>x.content),secure:isSecureContext})");
  const before=events.length;
  await evaluate(sid,`(()=>{const f=document.createElement('iframe');f.id='live-iframe-analysis';f.title='Read-only live iframe diagnosis';f.style='position:fixed;inset:80px 40px;width:calc(100% - 80px);height:calc(100% - 130px);background:white;z-index:99999;border:4px solid #28765f';f.src='${serviceOrigin}/';document.body.append(f);})()`);
  await until(()=>events.slice(before).some(e=>e.type==='console'&&/frame-ancestors/.test(e.text)));await delay(300);
  const relevant=events.slice(before);const image=await send('Page.captureScreenshot',{format:'png'},sid);await fs.writeFile(join(out,phase+'.png'),Buffer.from(image.data,'base64'));
  cases.push({parent:parentInfo,child:serviceOrigin+'/',events:relevant});console.log(phase+': actual frame-ancestors console failure captured');
 }
 // Client-only header preview; no production write requests may pass.
 phase='client-policy-preview';const previewStart=events.length;await send('Page.navigate',{url:parentBase+'progress/'},sid);await until(()=>evaluate(sid,"document.readyState==='complete'"));
 await evaluate(sid,`(()=>{const f=document.createElement('iframe');f.id='live-iframe-analysis';f.title='Client-only header preview';f.style='position:fixed;inset:80px 40px;width:calc(100% - 80px);height:calc(100% - 130px);background:white;z-index:99999;border:4px solid #28765f';f.src='${serviceOrigin}/';document.body.append(f);})()`);
 let childSid;
 await until(async()=>{for(const s of targetSessions.values()){if(s===sid)continue;try{const v=await evaluate(s,"({url:location.href,text:document.body?.innerText??'',ready:document.readyState})");if(v.url===serviceOrigin+'/'&&v.text.includes('\uB2E4\uC74C \uD55C \uD310')&&v.text.includes('\uC2DC\uC791')){childSid=s;return true;}}catch{}}return false;});
 await delay(600);
 const previewState=await evaluate(childSid,"({url:location.href,title:document.title,text:document.body.innerText,storage:{session:typeof sessionStorage.getItem==='function',local:typeof localStorage.getItem==='function'}})");
 const previewShot=await send('Page.captureScreenshot',{format:'png'},sid);await fs.writeFile(join(out,'client-only-header-preview.png'),Buffer.from(previewShot.data,'base64'));
 const clientPolicyPreview={scope:'browser-only CSP replacement on child HTML, not a deployed change; all production non-GET APIs blocked',state:previewState,events:events.slice(previewStart),writes_blocked:prevented.filter(x=>x.phase==='client-policy-preview')};console.log('Client-only header preview: actual start UI visible');
 // In-memory synthetic HTTP responses only. Never changes the live service headers.
 phase='lab-cookie-default';await send('Page.navigate',{url:labParent},sid);
 await until(()=>evaluate(sid,"window.probeMessages?.some(x=>x.kind==='iframe-cookie-lab')"));
 const defaultCookie=await evaluate(sid,'window.probeMessages');console.log('Cookie lab default '+JSON.stringify(defaultCookie));
 await evaluate(sid,`document.querySelector('iframe').src='${serviceOrigin+labPath}?resume=1'`);await until(()=>evaluate(sid,'window.probeMessages.length>=2'));
 const afterReload=await evaluate(sid,'window.probeMessages.at(-1)');
 let restrictedCookie;
 try{
  restrictCookies=true;await send('Network.setCookieControls',{enableThirdPartyCookieRestriction:true,disableThirdPartyCookieMetadata:true,disableThirdPartyCookieHeuristics:true},sid);
  await send('Network.clearBrowserCookies',{},sid);phase='lab-cookie-restricted';await send('Page.navigate',{url:labParent},sid);
  await until(()=>evaluate(sid,"window.probeMessages?.some(x=>x.kind==='iframe-cookie-lab')"));restrictedCookie=await evaluate(sid,'window.probeMessages');console.log('Cookie lab restricted '+JSON.stringify(restrictedCookie));
 }catch(e){restrictedCookie={not_verified:e.message};}
 phase='lab-disallowed-parent';const beforeDenied=events.length;await send('Page.navigate',{url:deniedParent},sid);
 await until(()=>events.slice(beforeDenied).some(e=>e.type==='console'&&/frame-ancestors/.test(e.text)));
 const deniedResult={parent:deniedParent,events:events.slice(beforeDenied)};
 await save('browser-evidence.json',{at:new Date().toISOString(),browser:version,actual_live_cases:cases,client_policy_preview:clientPolicyPreview,controlled_cookie_lab:{scope:'browser interception only; all lab responses are synthetic; no service API or configuration was changed',results:defaultCookie,after_iframe_reload:afterReload,requested_third_party_restriction:{observed:restrictedCookie,restriction_effectiveness_verified:false,note:'None cookie also passed; this intercepted experiment does not prove effective third-party-cookie blocking'},disallowed_parent:deniedResult,requests:labCalls},prevented_requests:prevented,forwarded_service_requests:forwardedLive,production_mutations_forwarded:forwardedLive.filter(x=>!['GET','HEAD'].includes(x.method)).length,events});
 console.log('Saved browser evidence; production mutations forwarded: 0');
}finally{
 if(socket?.readyState===1){try{await send('Browser.close');}catch{}socket.close();}child.kill();
 await delay(300);await fs.rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200}).catch(()=>{});
}
