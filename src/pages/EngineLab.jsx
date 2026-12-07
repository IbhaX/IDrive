import {useEffect,useState} from 'react';
import {Pause,Play,RotateCcw,StepForward} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {uiText,interpolate} from '../lib/i18n';
import SectionHeading from '../components/SectionHeading';

const strokes=['intake','compression','power','exhaust'];
export default function EngineLab(){
 const {state,language}=useApp();
 const [stroke,setStroke]=useState(0);
 const [running,setRunning]=useState(false);
 const [speed,setSpeed]=useState(1);
 const t=(k,fallback,values)=>interpolate(uiText(state.ui,k,language,fallback),values);
 useEffect(()=>{
  if(!running)return;
  const timer=setInterval(()=>setStroke(s=>(s+1)%4),Math.max(350,1200/speed));
  return()=>clearInterval(timer);
 },[running,speed]);
 useEffect(()=>{return()=>setRunning(false);},[]);
 const key=strokes[stroke];
 const pistonY=(stroke===0||stroke===2)?130:58;
 const intake=stroke===0, exhaust=stroke===3, ignition=stroke===2;
 return <div className="content-page engine-lab-page">
  <div className="lesson-breadcrumb"><a href="/science">Science labs</a><span>/</span>{t('lab_engine','Four-stroke engine')}</div>
  <SectionHeading eyebrow={t('lgCar','VEHICLE AND ENGINE')} title={t('lab_engine','Four-stroke engine')} description={t('labSub_engine','Watch the cycle stroke by stroke')}/>
  <div className="engine-lab-card">
   <div className="engine-cycle-visual">
    <svg viewBox="0 0 420 340" role="img" aria-label={t('lab_engine','Four-stroke engine')}>
     <defs><linearGradient id="engineCylinder" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#64748b"/><stop offset=".45" stopColor="#cbd5e1"/><stop offset="1" stopColor="#475569"/></linearGradient><linearGradient id="enginePiston" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e2e8f0"/><stop offset="1" stopColor="#64748b"/></linearGradient></defs>
     <rect x="106" y="38" width="208" height="214" rx="16" fill="url(#engineCylinder)" stroke="#94a3b8" strokeWidth="3"/>
     <rect x="121" y="53" width="178" height="184" rx="7" fill="#0f172a" stroke="#475569" strokeWidth="2"/>
     <rect x="129" y="58" width="162" height="174" rx="4" fill={stroke===2?'rgba(245,158,11,.22)':stroke===0?'rgba(56,189,248,.18)':'rgba(148,163,184,.08)'}/>
     <path d="M168 46 L168 89 L181 89 L181 46" fill="none" stroke="#38bdf8" strokeWidth="8" strokeLinecap="round" opacity={intake?1:.22}/>
     <path d="M239 46 L239 89 L252 89 L252 46" fill="none" stroke="#f87171" strokeWidth="8" strokeLinecap="round" opacity={exhaust?1:.22}/>
     <rect x="140" y={pistonY} width="140" height="26" rx="7" fill="url(#enginePiston)" stroke="#e2e8f0" strokeWidth="2"/>
     <rect x="200" y={pistonY+26} width="20" height={240-pistonY-26} rx="4" fill="#94a3b8" stroke="#475569" strokeWidth="2"/>
     <circle cx="210" cy="278" r="29" fill="#64748b" stroke="#cbd5e1" strokeWidth="4"/>
     <circle cx="210" cy="278" r="9" fill="#0f172a"/>
     <path d="M210 278 L246 252" stroke="#f59e0b" strokeWidth="8" strokeLinecap="round"/>
     <path d="M198 13 L210 32 L222 13" fill="none" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" opacity={ignition?1:.2}/>
     {ignition&&<g><path d="M210 80 l-12 25 15-4 -8 24 22-32 -15 3 9-16Z" fill="#f59e0b"/><circle cx="210" cy="115" r="38" fill="#f59e0b" opacity=".14"/></g>}
     {intake&&<path d="M78 102 Q115 102 142 123" fill="none" stroke="#38bdf8" strokeWidth="5" strokeDasharray="7 6"/>}
     {exhaust&&<path d="M280 123 Q320 102 350 102" fill="none" stroke="#f87171" strokeWidth="5" strokeDasharray="7 6"/>}
     <text x="210" y="321" textAnchor="middle" fill="currentColor" fontSize="11">Crankshaft · 2 revolutions per cycle</text>
    </svg>
    <div className="engine-valve-legend"><span className={intake?'active':''}><i className="intake-dot"/> Intake valve</span><span className={exhaust?'active':''}><i className="exhaust-dot"/> Exhaust valve</span><span className={ignition?'active':''}><i className="spark-dot"/> Ignition</span></div>
   </div>
   <div className="engine-cycle-info">
    <span className="eyebrow">{t('engineCycle','ENGINE CYCLE')} · {stroke+1}/4</span>
    <h2>{t('st_'+key,key)}</h2>
    <p>{t('stD_'+key,'')}</p>
    <div className="engine-step-track">{strokes.map((x,i)=><button key={x} className={i===stroke?'active':i<stroke?'done':''} onClick={()=>{setRunning(false);setStroke(i);}}><b>{i+1}</b><span>{t('st_'+x,x)}</span></button>)}</div>
    <label className="engine-speed"><span>{t('engSpeed','Animation speed')} <b>{speed.toFixed(1)}×</b></span><input type="range" min=".5" max="2" step=".1" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></label>
    <div className="engine-actions"><button className="button-primary" onClick={()=>setRunning(v=>!v)}>{running?<Pause size={16}/>:<Play size={16}/>} {running?t('pause','Pause'):t('play','Play')}</button><button className="button-secondary" onClick={()=>{setRunning(false);setStroke(s=>(s+1)%4);}}><StepForward size={16}/>{t('nextStroke','Next stroke')}</button><button className="button-secondary" onClick={()=>{setRunning(false);setStroke(0);}}><RotateCcw size={15}/>{t('reset','Reset')}</button></div>
   </div>
  </div>
  <div className="lesson-callout"><span>i</span><div><b>{t('engNote','Two full crank turns make one cycle; only one stroke in four produces power.')}</b><p>{t('engModel','Proportions and timing are simplified; real valves overlap and ignition happens slightly before the top.')}</p></div></div>
 </div>;
}
