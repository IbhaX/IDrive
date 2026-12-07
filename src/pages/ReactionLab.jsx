import {useEffect,useRef,useState} from 'react';
import {Activity,CheckCircle2,Clock3,RotateCcw,Target} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {uiText,interpolate} from '../lib/i18n';
import SectionHeading from '../components/SectionHeading';
import {writeProgress,queueProgress} from '../lib/progress';

export default function ReactionLab(){
 const {state,language}=useApp();
 const [stage,setStage]=useState('idle');
 const [delay,setDelay]=useState(1800);
 const [started,setStarted]=useState(0);
 const [speed,setSpeed]=useState(60);
 const [results,setResults]=useState([]);
 const [last,setLast]=useState(0);
 const timer=useRef(null);
 const t=(k,fallback,values)=>interpolate(uiText(state.ui,k,language,fallback),values);
 const clear=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;};
 const begin=()=>{clear();setDelay(1200+Math.floor(Math.random()*2600));setStage('waiting');};
 const tap=()=>{
  if(stage==='idle'||stage==='result'||stage==='early'){begin();return;}
  if(stage==='waiting'){clear();setStage('early');return;}
  if(stage==='ready'){
   const ms=Math.max(1,Math.round(performance.now()-started));
   setLast(ms);setResults(prev=>{
    const next=[...prev,ms].slice(-5);
    const avg=Math.round(next.reduce((a,b)=>a+b,0)/next.length);
    const current=state.progress||{};
    const existing=current.lab?.rtBest;
    const p={...current,lab:{...(current.lab||{}),rt:avg,rtBest:existing?Math.min(existing,ms):ms}};
    writeProgress(p);queueProgress(p);
    return next;
   });
   setStage('result');
  }
 };
 useEffect(()=>{
  if(stage!=='waiting')return;
  timer.current=setTimeout(()=>{setStarted(performance.now());setStage('ready');},delay);
  return clear;
 },[stage,delay]);
 useEffect(()=>{
  const onKey=e=>{if(e.code==='Space'&&!/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')){e.preventDefault();tap();}};
  window.addEventListener('keydown',onKey);
  return()=>{window.removeEventListener('keydown',onKey);clear();};
 },[stage,started]);
 const average=results.length?Math.round(results.reduce((a,b)=>a+b,0)/results.length):0;
 const best=results.length?Math.min(...results):null;
 const complete=results.length>=5;
 return <div className="content-page reaction-lab-page">
  <div className="lesson-breadcrumb"><a href="/science">Science labs</a><span>/</span>{t('lab_reaction','Reaction time')}</div>
  <SectionHeading eyebrow={t('lgSee','SEEING AND AWARENESS')} title={t('lab_reaction','Reaction time')} description={t('labSub_reaction','Measure how fast you react')}/>
  <div className="reaction-lab-card">
   <button className={`reaction-pad ${stage}`} onClick={tap} aria-label="Reaction test tap pad">
    <span className="reaction-pad-icon">{stage==='ready'?<Target size={43}/>:stage==='result'?<CheckCircle2 size={43}/>:<Clock3 size={43}/>}</span>
    <b>{stage==='idle'?t('rtStart','Tap to start'):stage==='waiting'?t('rtWait','Wait for green…'):stage==='ready'?t('rtGo','TAP!'):stage==='early'?t('rtEarly','Too early - tap to try again'):t('rtResult','{ms} ms - tap to go again',{ms:last})}</b>
    <small>{stage==='waiting'?'':stage==='ready'?'Tap now':stage==='result'?last+' ms':t('rtLede','Tap to start. When it turns green, tap as fast as you can.')}</small>
   </button>
   <div className="reaction-controls">
    <label><span>{t('speed','Speed')} <b>{speed} km/h</b></span><input type="range" min="20" max="120" step="5" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></label>
    <button className="button-secondary" onClick={()=>{clear();setStage('idle');setResults([]);setLast(0);}}><RotateCcw size={15}/> {t('reset','Reset')}</button>
   </div>
   {results.length>0&&<div className="reaction-results">
    <div><span>{t('rtAvg','Average of {n}',{n:results.length})}</span><b>{average} ms</b></div>
    <div><span>{t('rtBest','Your best so far: {ms} ms',{ms:best})}</span><b>{best} ms</b></div>
    <div><span>{t('rtAt','Travelled at {v} km/h',{v:speed})}</span><b>{(speed/3.6*average/1000).toFixed(1)} m</b></div>
   </div>}
   <div className="reaction-attempts">{[0,1,2,3,4].map(i=><span key={i} className={i<results.length?'done':''}>{results[i]?(results[i]+' ms'):i+1}</span>)}</div>
   {complete&&<div className="reaction-complete"><CheckCircle2 size={18}/><b>{t('rtAvg','Average of {n}',{n:5})}: {average} ms</b><button className="button-primary" onClick={()=>{setResults([]);setStage('idle');}}>Run another set</button></div>}
  </div>
  <div className="lesson-callout safety"><Activity size={18}/><div><b>{t('rtReal','On the road you also have to notice and decide, so real reactions are usually 1–2 seconds - longer when tired or distracted.')}</b><p>{t('rtNote','A tap test measures simple reaction to an expected signal. Driving hazards are unexpected and need recognition, so this is a best case.')}</p></div></div>
 </div>;
}
