import {useEffect,useRef,useState} from 'react';
import {Pause,Play,RotateCcw,StepForward} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {uiText,interpolate} from '../lib/i18n';
import SectionHeading from '../components/SectionHeading';
import LabStage3D from '../components/LabStage3D';

const strokes=['intake','compression','power','exhaust'];
const TWO=[['Upstroke: compression + inlet','The piston rises, squeezing the mixture above it while its underside sucks fresh mixture into the crankcase through the reed valve.'],['Downstroke: power + exhaust + transfer','The spark fires and the piston is pushed down. It uncovers the exhaust port, then the transfer ports, where mixture squeezed in the crankcase rushes up and pushes the burnt gas out.']];
function Panel(){const r=useRef(null);useEffect(()=>{let id;const f=()=>{const s=window.__clutchSchem,c=r.current;if(s&&c){if(c.width!==s.width)c.width=s.width;if(c.height!==s.height)c.height=s.height;c.getContext('2d').drawImage(s,0,0);}id=requestAnimationFrame(f);};f();return()=>cancelAnimationFrame(id);},[]);return <canvas ref={r} width={1024} height={330} style={{width:'100%',height:'auto',display:'block',marginTop:10,borderRadius:16}} aria-label="Valve timing, pressure and stroke guide"/>;}
const Chips=({label,val,set,opts})=><div className="science-control"><span>{label}</span><div className="surface-chips gear-tabs" role="tablist">{opts.map(([k,n])=><button type="button" role="tab" aria-selected={val===k} key={String(k)} className={val===k?'on':''} onClick={()=>set(k)}>{n}</button>)}</div></div>;
export default function EngineLab({stepper=null}){
 const {state,language}=useApp();
 const [stroke,setStroke]=useState(0);
 const [running,setRunning]=useState(true);
 const [speed,setSpeed]=useState(1);
 const [type,setType]=useState('four'),[cyl,setCyl]=useState(1),[view,setView]=useState('cutaway'),[cam,setCam]=useState('orbit'),[labels,setLabels]=useState('on');
 const two=type==='two',N=two?2:4;
 const t=(k,fallback,values)=>interpolate(uiText(state.ui,k,language,fallback),values);
 useEffect(()=>{return()=>setRunning(false);},[]);
 const sk=stroke%N,key=strokes[sk];
  const intake=stroke===0, exhaust=stroke===3, ignition=stroke===2;
 return <div className="content-page engine-lab-page">
  <div className="lesson-breadcrumb"><a href="/science">Science labs</a><span>/</span>{t('lab_engine','Four-stroke engine')}</div>
  <SectionHeading eyebrow={t('lgCar','VEHICLE AND ENGINE')} title={t('lab_engine','Four-stroke engine')} description={t('labSub_engine','Watch the cycle stroke by stroke')}/>{stepper}
  <div className="engine-lab-card">
   <div className="engine-cycle-visual">
    <LabStage3D lab="fourstroke" nohud values={{stroke:sk,running,speed,type,cyl,view,cam,labels,onStroke:k=>setStroke(k)}} fallback={null}/>
    <div className="engine-valve-legend"><span className={intake?'active':''}><i className="intake-dot"/> {two?'Inlet / transfer':'Intake valve'}</span><span className={exhaust?'active':''}><i className="exhaust-dot"/> {two?'Exhaust port':'Exhaust valve'}</span><span className={ignition?'active':''}><i className="spark-dot"/> Ignition</span></div>
   </div>
   <div className="engine-side">
   <div className="engine-cycle-info">
    <span className="eyebrow">{t('engineCycle','ENGINE CYCLE')} · {sk+1}/{N}</span>
    <h2>{two?TWO[sk][0]:t('st_'+key,key)}</h2>
    <p>{two?TWO[sk][1]:t('stD_'+key,'')}</p>
    <div className="engine-step-track">{(two?[0,1]:[0,1,2,3]).map(i=><button key={i} className={i===sk?'active':i<sk?'done':''} onClick={()=>{setRunning(false);setStroke(i);}}><b>{i+1}</b><span>{two?(i?'Down: power':'Up: compress'):t('st_'+strokes[i],strokes[i])}</span></button>)}</div>
    <label className="engine-speed"><span>{t('engSpeed','Animation speed')} <b>{speed.toFixed(1)}×</b></span><input type="range" min=".5" max="2" step=".1" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></label>
    <div className="engine-actions"><button className="button-primary" onClick={()=>setRunning(v=>!v)}>{running?<Pause size={16}/>:<Play size={16}/>} {running?t('pause','Pause'):t('play','Play')}</button><button className="button-secondary" onClick={()=>{setRunning(false);setStroke(s=>(s+1)%N);}}><StepForward size={16}/>{t('nextStroke','Next stroke')}</button><button className="button-secondary" onClick={()=>{setRunning(false);setStroke(0);}}><RotateCcw size={15}/>{t('reset','Reset')}</button></div>
   </div>
   <div className="engine-extra">
    <Panel/>
    <Chips label="Engine" val={type} set={k=>{setType(k);setStroke(0);}} opts={[['four','4-stroke'],['two','2-stroke']]}/>
    <Chips label="Cylinders" val={cyl} set={setCyl} opts={[[1,'Single'],[2,'Twin'],[4,'Inline-4']]}/>
    <Chips label="View" val={view} set={setView} opts={[['assembled','Assembled'],['exploded','Exploded'],['cutaway','Cutaway'],['xray','X-ray']]}/>
    <details className="science-more"><summary>Camera and labels</summary><Chips label="Camera" val={cam} set={setCam} opts={[['orbit','Orbit'],['side','Side'],['end','End'],['top','Top'],['cyl','Cylinder'],['head','Head']]}/><Chips label="Part labels" val={labels} set={setLabels} opts={[['on','On'],['off','Off']]}/></details>
   </div>
   </div>
  </div>
  <div className="lesson-callout"><span>i</span><div><b>{t('engNote','Two full crank turns make one cycle; only one stroke in four produces power.')}</b><p>{t('engModel','Proportions and timing are simplified; real valves overlap and ignition happens slightly before the top.')}</p></div></div>
 </div>;
}
