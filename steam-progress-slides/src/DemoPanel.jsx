import { useEffect, useRef, useState } from 'react';
export const demoUrl='https://game-recommend.pusan.dev/presentation-demo/';
const serviceOrigin=new URL(demoUrl).origin;
export default function DemoPanel({visible,active,onActive}) {
  const frame=useRef(null),enterButton=useRef(null),timer=useRef(null);
  const [loaded,setLoaded]=useState(false),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[message,setMessage]=useState('');
  const send=type=>frame.current?.contentWindow?.postMessage({type},serviceOrigin);
  useEffect(()=>{
    const receive=event=>{
      if(event.origin!==serviceOrigin||event.source!==frame.current?.contentWindow)return;
      if(event.data?.type==='presentation:ready'){setReady(true);setFailed(false);clearTimeout(timer.current);}
      if(event.data?.type==='presentation:reset-error')setMessage('초기화하지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.');
    };
    window.addEventListener('message',receive);return()=>{window.removeEventListener('message',receive);clearTimeout(timer.current);};
  },[]);
  useEffect(()=>{if(!visible||!active)send('presentation:pause');},[visible,active]);
  const enter=()=>{
    onActive(true);setMessage('');
    if(!loaded){setLoaded(true);timer.current=setTimeout(()=>setFailed(true),15000);}
    else frame.current?.focus();
  };
  const exit=()=>{send('presentation:pause');onActive(false);enterButton.current?.focus();};
  const reset=()=>{
    if(!window.confirm('시연을 새로 시작할까요? 현재 시연 진행을 종료합니다.'))return;
    setMessage('');send('presentation:reset');
  };
  return <section className={`demo-panel ${active?'demo-active':''}`} hidden={!visible} aria-label="실제 추천 시스템 시연">
    <div className="demo-toolbar"><div><span className="eyebrow">03 / 실제 서비스 시연</span><h1>직접 답하고, 추천 결과까지</h1></div><div className="demo-actions">
      {active?<><button id="demo-reset" disabled={!ready} onClick={reset}>새 시연 시작</button><button id="demo-exit" className="primary" onClick={exit}>시연 종료 · 발표로</button></>:<button id="demo-enter" ref={enterButton} className="primary" onClick={enter}>{loaded?'시연 계속하기':'시연 모드 시작'}</button>}
    </div></div>
    <div className="demo-viewport">
      {loaded&&<iframe id="live-demo" ref={frame} src={demoUrl} title="게임 추천 시스템 실제 시연" allow="autoplay; fullscreen" allowFullScreen referrerPolicy="no-referrer" onLoad={()=>send('presentation:ping')} tabIndex={active?0:-1}/>}
      {!active&&<div className="demo-cover"><div><span>다음 한 판</span><p>{loaded?'진행 중인 추천이 유지되어 있습니다.':'선호 질문부터 게임과 추천 이유까지 직접 확인합니다.'}</p><button className="primary" onClick={enter}>{loaded?'시연 계속하기':'시연 모드 시작'}</button></div></div>}
      {active&&!ready&&!failed&&<div className="demo-status" role="status">서비스를 연결하고 있습니다…</div>}
      {active&&failed&&<div className="demo-failure" role="alert"><strong>서비스 연결을 확인해 주세요.</strong><p>연결이 지연되거나 브라우저가 삽입을 차단했습니다.</p><button onClick={()=>{setFailed(false);setReady(false);frame.current.src=demoUrl;timer.current=setTimeout(()=>setFailed(true),15000);}}>연결 다시 시도</button><a id="demo-fallback" href={demoUrl} target="_blank" rel="noopener noreferrer">연결 실패 시 새 탭에서 시연 ↗</a></div>}
    </div>
    <div className="demo-caption" aria-live="polite">{message||(active?'서비스 조작 중에는 슬라이드 이동 키가 잠깁니다. 상단의 ‘시연 종료 · 발표로’로 돌아오세요.':'시연을 종료해도 진행 상황은 유지됩니다.')}</div>
  </section>;
}
