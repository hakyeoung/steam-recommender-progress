import { useEffect, useRef, useState } from 'react';
import { slides, slideComponents } from './slides.jsx';
import { assetPath } from './data.mjs';
import DemoPanel from './DemoPanel.jsx';
import './demo.css';
import presenterNotes from '../PRESENTER_NOTES.md?raw';
const notesBySlide = presenterNotes.split(/^## \d+\.[^\n]*\n/gm).slice(1);
function indexFromHash() {
  const match = window.location.hash.match(/^#slide-(\d+)$/);
  return match ? Math.max(0, Math.min(slides.length - 1, Number(match[1]) - 1)) : 0;
}
export default function App() {
  const [index, setIndex] = useState(indexFromHash);
  const [demoActive, setDemoActive] = useState(false);
  const activeRef=useRef(false);activeRef.current=demoActive;
  const [scale, setScale] = useState(1), [notes, setNotes] = useState(false);
  const [image, setImage] = useState(null), [notice, setNotice] = useState('');
  const stage = useRef(null), notesDialog = useRef(null), imageDialog = useRef(null);
  const slide = slides[index], SlideContent = slideComponents[index];
  const goTo = next => { if(activeRef.current)return; window.location.hash = `slide-${Math.max(0, Math.min(slides.length - 1, next)) + 1}`; };
  const fullscreen = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
    catch { setNotice('브라우저 메뉴에서 전체 화면을 선택해 주세요.'); }
  };
  useEffect(() => {
    const resize = () => { const el=stage.current, css=getComputedStyle(el); setScale(Math.min((el.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))/1600,(el.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom))/900)); };
    const observer = new ResizeObserver(resize); observer.observe(stage.current); resize();
    const hash = () => {if(activeRef.current){window.location.hash='slide-3';return;}setIndex(indexFromHash());}; window.addEventListener('hashchange', hash);
    return () => { observer.disconnect(); window.removeEventListener('hashchange', hash); };
  }, []);
  useEffect(() => { document.title = `${index+1}. ${slide.title} · 다음 한 판 최종 발표`; setNotes(false); setImage(null); }, [index, slide.title]);
  useEffect(() => {
    if (notes && !notesDialog.current.open) notesDialog.current.showModal();
    if (!notes && notesDialog.current.open) notesDialog.current.close();
  }, [notes]);
  useEffect(() => {
    if (image && !imageDialog.current.open) imageDialog.current.showModal();
    if (!image && imageDialog.current.open) imageDialog.current.close();
  }, [image]);
  useEffect(() => {
    function key(e) {
      if(demoActive)return;
      if (e.key === 'Escape') { setNotes(false); setImage(null); return; }
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input,textarea,select,[contenteditable="true"]') || notes || image) return;
      if (e.key.toLowerCase() === 'f') { e.preventDefault(); fullscreen(); return; }
      if (e.key.toLowerCase() === 'n') { e.preventDefault(); setNotes(true); return; }
      if (e.key === ' ' && e.target.closest('button,a')) return;
      const next = ['ArrowRight','ArrowDown','PageDown',' '].includes(e.key), prev = ['ArrowLeft','ArrowUp','PageUp'].includes(e.key);
      if (next || prev || e.key === 'Home' || e.key === 'End') { e.preventDefault(); goTo(e.key === 'Home' ? 0 : e.key === 'End' ? slides.length - 1 : index + (next ? 1 : -1)); }
    }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [index, notes, image, demoActive]);
  return <div className="app-shell">
    <a className="skip-link" href="#presentation" onClick={e=>{e.preventDefault();document.getElementById('presentation').focus();}}>슬라이드 본문으로 이동</a>
    <header className="app-header"><a href="#slide-1" className="brand" onClick={e=>{if(demoActive)e.preventDefault();}}><span>↗</span> 다음 한 판 <small>최종 발표</small></a><div className="header-actions"><button id="notes-toggle" disabled={demoActive} onClick={()=>setNotes(true)} aria-haspopup="dialog">발표 메모 <kbd>N</kbd></button><button id="fullscreen" onClick={fullscreen}>전체 화면 <kbd>F</kbd></button></div></header>
    <main className="stage" ref={stage} id="presentation" tabIndex={-1}>
      <div className="canvas-wrap" hidden={index===2} style={{width:1600*scale,height:900*scale}}>
        <section className={`slide slide-${index+1} ${index===0||index===9?'dark':''}`} style={{transform:`scale(${scale})`}} aria-labelledby="slide-title" data-slide={index+1}>
          {index!==0&&<header className="slide-heading"><div className="eyebrow">{String(index+1).padStart(2,'0')} / {slide.short}</div><h1 id="slide-title">{slide.title}</h1><p>{slide.subtitle}</p></header>}
          <div className="slide-body"><SlideContent onImage={setImage}/></div>
          <footer className="slide-source"><span>{slide.imageCredit || ''}</span><span>2026.12.11</span></footer>
        </section>
      </div>
      <DemoPanel visible={index===2} active={demoActive} onActive={setDemoActive}/>
    </main>
    <footer className="app-controls"><div className="keyboard-hint">← → 이동 <span>Home 처음 · End 마지막</span></div><nav className="pagination" aria-label="슬라이드 목차">{slides.map((s,i)=><button key={s.short} disabled={demoActive} className={i===index?'current':''} aria-current={i===index?'step':undefined} aria-label={`${i+1}. ${s.short}`} title={`${i+1}. ${s.short}`} onClick={()=>goTo(i)} />)}</nav><div className="page-controls"><span className="page-count" role="status" aria-live="polite">{String(index+1).padStart(2,'0')} <span>/ {slides.length}</span></span><button id="previous" disabled={demoActive||!index} aria-label="이전 슬라이드" onClick={()=>goTo(index-1)}>←</button><button id="next" disabled={demoActive||index===slides.length-1} aria-label="다음 슬라이드" onClick={()=>goTo(index+1)}>→</button></div></footer>
    {notice&&<button className="notice" onClick={()=>setNotice('')}>{notice}</button>}
    <dialog className="notes-dialog" ref={notesDialog} onCancel={()=>setNotes(false)} onClose={()=>setNotes(false)} aria-labelledby="notes-title"><div className="dialog-header"><h2 id="notes-title">{index+1}. {slide.short}</h2><button id="notes-close" onClick={()=>setNotes(false)} autoFocus>닫기 Esc</button></div><div className="notes-copy">{notesBySlide[index]?.trim()}</div></dialog>
    <dialog className="image-dialog" ref={imageDialog} onCancel={()=>setImage(null)} onClose={()=>setImage(null)} aria-label="실제 서비스 화면 전체 이미지">{image&&<><div className="dialog-header"><h2>{image.label} · UI 검증 캡처</h2><button onClick={()=>setImage(null)} autoFocus>닫기 Esc</button></div><img src={assetPath(`media/${image.file}`)} alt={`${image.label} 캡처 전체 원본`} /></>}</dialog>
  </div>;
}
