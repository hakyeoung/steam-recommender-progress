import {cp,mkdir,readFile,writeFile,readdir,lstat} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url));
const [previousArg,outputArg]=process.argv.slice(2);
if(!previousArg||!outputArg)throw Error('Usage: node build.mjs CURRENT_V2 NEW_RELEASE');
const previous=resolve(previousArg),output=resolve(outputArg);
const sha=b=>createHash('sha256').update(b).digest('hex');
const old=JSON.parse(await readFile(join(previous,'RELEASE.json'),'utf8'));
assert.equal(old.operating_release,'20261204-reviewed-video-hls-v2');
for(const [p,h]of Object.entries(old.files))assert.equal(sha(await readFile(join(previous,p))),h,p);
await mkdir(output);await cp(previous,output,{recursive:true,errorOnExist:true,force:false});
const web=join(output,'recommender-mvp/web');
await cp(join(here,'embed-runtime.mjs'),join(web,'embed-runtime.mjs'));
await cp(join(here,'demo-bridge.mjs'),join(web,'dist/demo-bridge.mjs'));
let source=await readFile(join(web,'server.mjs'),'utf8');
const change=(before,after)=>{assert.equal(source.split(before).length,2,'Unique patch: '+before.slice(0,70));source=source.replace(before,after);};
change("import http from 'node:http';","import http from 'node:http';\nimport { DEMO_PARENT, DEMO_COOKIES, presentationConfig, createPresentationServer, presentationAsset } from './embed-runtime.mjs';");
change('  study = null,','  study = null, presentation = false,');
change('  const buckets = new Map();',`  const cookieNames=presentation?DEMO_COOKIES:{session:COOKIE,visitor:VISITOR_COOKIE,preparation:PREPARATION_COOKIE};
  if(presentation&&(!secure||!sessions.synthetic||study?.environment!=='synthetic'))throw Error('Invalid demo context');
  const cookiePolicy=maxAge=>presentation?\`; Path=/presentation-demo/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=\${maxAge}\`:\`; Path=/; HttpOnly; SameSite=Strict; Max-Age=\${maxAge}\${secure?'; Secure':''}\`;
  const buckets = new Map();`);
change("frame-ancestors 'none'; base-uri", "frame-ancestors "+'${presentation ? DEMO_PARENT : "\'none\'"}'+'; base-uri');
// Change this one CSP string into a template literal, keeping every other directive.
source=source.replace("res.setHeader('Content-Security-Policy', \"default-src", "res.setHeader('Content-Security-Policy', `default-src").replace("form-action 'self'\");","form-action 'self'`);");
change("      if (['GET', 'HEAD'].includes(req.method) && assets.has(url.pathname)) {",`      if(presentation&&url.pathname==='/'&&req.url!=='/' )throw new WebError(400,'Invalid demo path');
      if(presentation&&['GET','HEAD'].includes(req.method)&&url.pathname==='/demo-bridge.mjs'){
        const bytes=readFileSync(new URL('demo-bridge.mjs',assetDirectory));res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Content-Length':bytes.length});res.end(req.method==='HEAD'?undefined:bytes);return;
      }
      if (['GET', 'HEAD'].includes(req.method) && assets.has(url.pathname)) {`);
change('        const bytes = readFileSync(new URL(file, assetDirectory));','        const raw = readFileSync(new URL(file, assetDirectory));\n        const bytes = presentation ? presentationAsset(file,raw) : raw;');
change("      const action = routes.get", "      const action = (presentation&&req.method==='POST'&&url.pathname==='/api/demo/reset'?'demo-reset':null) ?? routes.get");
change('      const credential = cookie(COOKIE);',`      if(action==='demo-reset'){
        fields(body,[]);res.setHeader('Set-Cookie',Object.values(cookieNames).map(name=>name+'='+cookiePolicy(0)));json(200,{reset:true});return;
      }
      const credential = cookie(cookieNames.session);`);
// All ownership reads and all cookie write sites use this context's names.
source=source.replaceAll('cookie(VISITOR_COOKIE)','cookie(cookieNames.visitor)').replaceAll('cookie(PREPARATION_COOKIE)','cookie(cookieNames.preparation)');
source=source.replaceAll('${VISITOR_COOKIE}=', '${cookieNames.visitor}=').replaceAll('${PREPARATION_COOKIE}=', '${cookieNames.preparation}=').replaceAll('${COOKIE}=', '${cookieNames.session}=');
for(const age of ['2592000','900','${Math.floor(sessions.ttl / 1000)}']) {
  const before='; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+"${secure ? '; Secure' : ''}";
  assert(source.includes(before));source=source.replaceAll(before,'${cookiePolicy('+(age.startsWith('${')?age.slice(2,-1):age)+')}');
}
change('  const releases = runtimeReleases(config);','  const demoConfig = presentationConfig(config);\n  const releases = runtimeReleases(config);');
change('    const server = createWebServer({ ...config, sessions, study });','    const server = createPresentationServer({config,demoConfig,sessions,study,releases,createWebServer});');
await writeFile(join(web,'server.mjs'),source);
const files={};async function walk(dir,rel=''){for(const e of await readdir(dir,{withFileTypes:true})){const key=rel?rel+'/'+e.name:e.name;if(key==='RELEASE.json')continue;assert(!(await lstat(join(dir,e.name))).isSymbolicLink());if(e.isDirectory())await walk(join(dir,e.name),key);else files[key]=sha(await readFile(join(dir,e.name)));}}await walk(output);
const changed=Object.keys(old.files).filter(p=>old.files[p]!==files[p]);assert.deepEqual(changed,['recommender-mvp/web/server.mjs']);
const manifest={...old,operating_release:'20261211-presentation-demo-v1',purpose:'Origin-limited presentation route with isolated synthetic storage; same operating recommender and UI',parent_release:old.operating_release,demo_parent:'https://hakyeoung.github.io',files};
await writeFile(join(output,'RELEASE.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({output,changed,added:Object.keys(files).filter(p=>!old.files[p]),engine_policy_data_ui_unchanged:true}));
