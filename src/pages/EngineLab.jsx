import {useEffect,useState} from 'react';
import {Pause,Play,RotateCcw,StepForward} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {uiText,interpolate} from '../lib/i18n';
import SectionHeading from '../components/SectionHeading';
import LabStage3D from '../components/LabStage3D';

const strokes=['intake','compression','power','exhaust'];
export default function EngineLab({stepper=null}){
 const {state,language}=useApp();
 const [stroke,setStroke]=useState(0);
 const [running,setRunning]=useState(false);
 const [speed,setSpeed]=useState(1);
 const t=(k,fallback,values)=>interpolate(uiText(state.ui,k,language,fallback),values);
 useEffect(()=>{return()=>setRunning(false);},[]);
 const key=strokes[stroke];
 const pistonY=(stroke===0||stroke===2)?130:58;
 const intake=stroke===0, exhaust=stroke===3, ignition=stroke===2;
 return <div className="content-page engine-lab-page">
  <div className="lesson-breadcrumb"><a href="/science">Science labs</a><span>/</span>{t('lab_engine','Four-stroke engine')}</div>
  <SectionHeading eyebrow={t('lgCar','VEHICLE AND ENGINE')} title={t('lab_engine','Four-stroke engine')} description={t('labSub_engine','Watch the cycle stroke by stroke')}/>{stepper}
  <div className="engine-lab-card">
   <div className="engine-cycle-visual">
    <LabStage3D lab="fourstroke" nohud values={{stroke,running,speed,onStroke:k=>setStroke(k)}} fallback={null}/>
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
