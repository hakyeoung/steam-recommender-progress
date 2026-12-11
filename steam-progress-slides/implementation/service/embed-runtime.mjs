import http from 'node:http';
import { accessSync, constants, lstatSync, realpathSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { WebSessions } from './service.mjs';
import { UserStudy } from './user-study.mjs';
import { OperationalIdentity } from './operational-identity.mjs';
import { cleanup } from './cleanup.mjs';

export const DEMO_PREFIX = '/presentation-demo';
export const DEMO_PARENT = 'https://hakyeoung.github.io';
export const DEMO_COOKIES = Object.freeze({session:'__Secure-rogue_demo_pilot',visitor:'__Secure-rogue_demo_browser',preparation:'__Secure-rogue_demo_preparation'});
const inside = (parent, child) => { const p=relative(parent,child);return !p || (!isAbsolute(p)&&p!=='..'&&!p.startsWith('..'+sep)); };

// Operator configuration only. Never select storage from a URL, body, cookie or Referer.
export function presentationConfig(config, env=process.env) {
  if (env.WEB_DEMO_ENABLED !== '1') return null;
  if (!config.secure || new URL(config.origin).protocol!=='https:') throw Error('Presentation demo requires HTTPS and Secure cookies');
  if (!env.WEB_DEMO_DATA_ROOT || !isAbsolute(env.WEB_DEMO_DATA_ROOT)) throw Error('Explicit absolute demo data root required');
  const root=realpathSync(env.WEB_DEMO_DATA_ROOT), production=realpathSync(env.WEB_DATA_ROOT);
  if (inside(root,production)||inside(production,root)) throw Error('Demo and production storage must be disjoint');
  accessSync(root,constants.R_OK|constants.W_OK|constants.X_OK);
  for(const name of ['synthetic','synthetic/sessions','synthetic/user-study','synthetic/sessions/_analytics']) {
    try { const path=join(root,...name.split('/'));if(lstatSync(path).isSymbolicLink()||realpathSync(path)!==path)throw Error('Demo child storage must not contain symlinks'); }
    catch(e){if(e.code!=='ENOENT')throw e;}
  }
  return {...config,environment:'synthetic',synthetic:true,root:join(root,'synthetic','sessions'),analyticsRoot:join(root,'synthetic','sessions','_analytics'),studyRoot:join(root,'synthetic','user-study'),presentation:true};
}

export function createPresentationServer({config,demoConfig,sessions,study,releases,createWebServer}) {
  const normal=createWebServer({...config,sessions,study});
  if(!demoConfig)return normal;
  const demoSessions=new WebSessions({...demoConfig,releases,analytics:new OperationalIdentity()});
  const demoStudy=new UserStudy({sessions:demoSessions,root:demoConfig.studyRoot,environment:'synthetic'});
  // Independent, bounded rehearsal capacity; production limits remain unchanged.
  const demo=createWebServer({...demoConfig,creationLimit:30,sessions:demoSessions,study:demoStudy});
  const server=http.createServer((req,res)=>{
    // Exact raw prefix: no normalization or traversal may cross between contexts.
    const demoRequest=req.url===DEMO_PREFIX||req.url.startsWith(DEMO_PREFIX+'/');
    if(demoRequest){req.url=req.url.slice(DEMO_PREFIX.length)||'/';demo.emit('request',req,res);}
    else normal.emit('request',req,res);
  });
  server.requestTimeout=15000;server.headersTimeout=10000;
  const prune=()=>{try{cleanup({root:demoSessions.root,apply:true});demoSessions.analytics.cleanup({apply:true});demoStudy.cleanup();}catch{console.error('presentation_demo_retention_failed');}};
  const timer=setInterval(prune,3600000);timer.unref();
  server.on('listening',prune);
  server.on('close',()=>{clearInterval(timer);normal.emit('close');demo.emit('close');});
  return server;
}

// Serve one UI and one recommendation engine. Only transport paths and browser
// storage namespaces differ; root assets are served byte-for-byte unchanged.
export function presentationAsset(file,bytes) {
  if(!/\.(html|js|mjs|json)$/.test(file)||file.startsWith('vendor/'))return bytes;
  let text=bytes.toString('utf8');
  if(file==='index.html')text=text.replace(/(src|href)="\/(?!\/)/g,`$1="${DEMO_PREFIX}/`).replace('</head>','  <script src="'+DEMO_PREFIX+'/demo-bridge.mjs" type="module"></script>\n</head>').replace('초기 테스트</span>','발표 시연 · 평가 기록 분리</span>');
  if(file==='app.js')text=text.replace('fetch(path,','fetch('+JSON.stringify(DEMO_PREFIX)+' + path,');
  if(file==='steam-profile-help.mjs')text=text.replaceAll("'/help/","'"+DEMO_PREFIX+"/help/").replaceAll("'/steam-profile-help.css'","'"+DEMO_PREFIX+"/steam-profile-help.css'");
  if(file==='game-images.json')text=text.replaceAll('"/game-images/','"'+DEMO_PREFIX+'/game-images/');
  if(file.endsWith('.js')||file.endsWith('.mjs'))text=text.replaceAll('rogue-','presentation-demo:rogue-').replaceAll('study-seen:','presentation-demo:study-seen:');
  return Buffer.from(text);
}
