import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [baseArg,outArg]=process.argv.slice(2);
if(!baseArg||!outArg)throw Error('Usage: node build-steam-default.mjs CURRENT_V1 NEW_V2');
const base=resolve(baseArg),out=resolve(outArg),sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(await readFile(join(base,'RELEASE.json'),'utf8'));
assert.equal(manifest.operating_release,'20261211-presentation-demo-v1');
for(const [p,h]of Object.entries(manifest.files))assert.equal(sha(await readFile(join(base,p))),h,p);
await mkdir(out);await cp(base,out,{recursive:true,errorOnExist:true,force:false});
const file='recommender-mvp/web/embed-runtime.mjs';
let source=await readFile(join(out,file),'utf8');
const anchor="  if(file==='steam-profile-help.mjs')";
assert.equal(source.split(anchor).length,2);
source=source.replace(anchor,`  if(file==='steam-selection.mjs'){
    const defaultAccount='https://steamcommunity.com/profiles/76561198259986725/';
    text=text.replace("account: ''",'account: '+JSON.stringify(defaultAccount))
      .replace("this.account = ''",'this.account = '+JSON.stringify(defaultAccount));
  }
`+anchor);
await writeFile(join(out,file),source);
manifest.files[file]=sha(Buffer.from(source));manifest.parent_release=manifest.operating_release;
manifest.operating_release='20261211-presentation-demo-v2';
manifest.purpose='Prefill presenter Steam profile in demo UI only; no automatic lookup';
await writeFile(join(out,'RELEASE.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({output:out,changed:[file],demo_default:'https://steamcommunity.com/profiles/76561198259986725/',operating_UI_unchanged:true,automatic_lookup:false}));
