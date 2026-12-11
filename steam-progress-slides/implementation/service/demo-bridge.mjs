const parentOrigin='https://hakyeoung.github.io';
const prefix='/presentation-demo';
const tell=(type,extra={})=>{if(parent!==window)parent.postMessage({type,...extra},parentOrigin);};
const pause=()=>document.querySelectorAll('video,audio').forEach(v=>v.pause());
let resetting=false;
window.addEventListener('message',async event=>{
  if(event.origin!==parentOrigin||event.source!==parent||!event.data||typeof event.data!=='object')return;
  if(event.data.type==='presentation:pause'){pause();return;}
  if(event.data.type==='presentation:ping'){tell('presentation:ready');return;}
  if(event.data.type!=='presentation:reset'||resetting)return;
  resetting=true;pause();
  try {
    const response=await fetch(prefix+'/api/demo/reset',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Recommend-Request':'1','X-Question-Contract':'staged-budget/1'},body:'{}'});
    if(!response.ok)throw Error('Reset failed');
    for(const name of ['sessionStorage','localStorage'])try{const storage=window[name];for(const key of Object.keys(storage))if(key.startsWith('presentation-demo:'))storage.removeItem(key);}catch{/* Storage may be disabled; cookie reset is sufficient. */}
    location.reload();
  }catch{resetting=false;tell('presentation:reset-error');}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
tell('presentation:ready');
