import {useEffect,useRef,useState} from 'react';
import {Camera,Eye,Volume2,VolumeX,Film} from 'lucide-react';

let enginePromise;
let cinemaPromise;
function loadCinema(){return cinemaPromise||(cinemaPromise=import('../hazard3d/engine'));}
function loadEngine(){
 if(window.Hz3D)return Promise.resolve(window.Hz3D);
 if(!enginePromise)enginePromise=new Promise((resolve,reject)=>{
  const existing=document.querySelector('script[data-hz3d-engine]');
  if(existing){existing.addEventListener('load',()=>resolve(window.Hz3D),{once:true});existing.addEventListener('error',reject,{once:true});return;}
  const script=document.createElement('script');script.src='/static/js/hz3d.js';script.async=true;script.dataset.hz3dEngine='true';
  script.onload=()=>window.Hz3D?resolve(window.Hz3D):reject(new Error('Hazard engine did not initialise'));
  script.onerror=()=>reject(new Error('Could not load the legacy 3D hazard engine'));
  document.head.appendChild(script);
 });
 return enginePromise;
}


/* Turn the text of the chosen response into what the driver physically does, so the simulation (not a script) decides the outcome. */
function maneuverFor(text,ok){
  const t=String(text).toLowerCase();
  if(ok)return{steer:0,brake:1,safe:true,power:1};
  let steer=0;
  if(/swerve right|steer right|move right|pull (out )?right|overtake|go past|pull out|cut (in|across)|cross the (line|centre|center)/.test(t))steer=1;
  else if(/swerve left|steer left|move left|veer left|pull left/.test(t))steer=-1;
  let brake=.15;
  if(/parking brake|handbrake|hand brake/.test(t))brake=.3;
  else if(/(brake|stop|slow|ease off|reduce|yield|halt)/.test(t)&&!/(don'?t|do not|without|no need|never)/.test(t))brake=.6;
  if(/horn|flash|keep (your )?speed|maintain|accelerate|speed up|carry on|continue|rush|race|beat|squeeze/.test(t))brake=0;
  if(steer!==0&&brake>.3)brake=.3;
  return{steer,brake,safe:false,power:1.05};
}

const zoneColor=r=>{const t=Math.max(0,Math.min(1,r));const h=120-120*t;return `hsl(${h} 85% ${48-8*t}%)`;};
function SurvivalHud({injury}){
  const worst=Math.min(injury.occ,injury.vic==null?1:injury.vic);const target=Math.round(worst*100);
  const [shown,setShown]=useState(100);
  useEffect(()=>{let raf=0;const from=shown,t0=performance.now();const tick=n=>{const k=Math.min(1,(n-t0)/1400);const e=1-Math.pow(1-k,3);setShown(Math.round(from+(target-from)*e));if(k<1)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[target]);
  const label=shown>=95?'No serious injury':shown>=75?'Minor injuries':shown>=50?'Serious injuries':shown>=25?'Critical condition':shown>=5?'Life-threatening':'Not survivable';
  const risk=1-shown/100;const person=injury.vic!=null;
  // front impact on a pedestrian hits the legs first, then pelvis, chest and head; an occupant takes the load through chest and head
  const z=person?{head:risk*.8,chest:risk*.95,abd:risk*.85,legs:Math.min(1,risk*1.25)}:{head:risk*.85,chest:risk*1.0,abd:risk*.7,legs:risk*.55};
  return <div className="survival-hud" role="status" aria-live="polite">
    <svg viewBox="0 0 80 190" className="survival-dummy" aria-label="Injury map of the human dummy">
      <circle cx="40" cy="14" r="11" fill={zoneColor(z.head)} stroke="#0b0d10" strokeWidth="1.2"/>
      <rect x="35" y="25" width="10" height="7" fill="#9aa1a8"/>
      <path d="M16 36 Q40 28 64 36 L60 86 L20 86 Z" fill={zoneColor(z.chest)} stroke="#0b0d10" strokeWidth="1.2"/>
      <rect x="20" y="86" width="40" height="24" rx="4" fill={zoneColor(z.abd)} stroke="#0b0d10" strokeWidth="1.2"/>
      <rect x="4" y="38" width="12" height="62" rx="6" fill={zoneColor(z.chest*.7)} stroke="#0b0d10" strokeWidth="1.2"/>
      <rect x="64" y="38" width="12" height="62" rx="6" fill={zoneColor(z.chest*.7)} stroke="#0b0d10" strokeWidth="1.2"/>
      <rect x="21" y="110" width="17" height="74" rx="7" fill={zoneColor(z.legs)} stroke="#0b0d10" strokeWidth="1.2"/>
      <rect x="42" y="110" width="17" height="74" rx="7" fill={zoneColor(z.legs)} stroke="#0b0d10" strokeWidth="1.2"/>
    </svg>
    <div className="survival-read">
      <span className="survival-title">{person?'Pedestrian survival':'Survival chance'}</span>
      <strong className="survival-num" style={{color:zoneColor(risk)}}>{shown}%</strong>
      <div className="survival-bar"><i style={{width:`${shown}%`,background:zoneColor(risk)}}/></div>
      <span className="survival-label">{label}</span>
      {injury.hit&&<span className="survival-meta">Impact {Math.round(injury.kmh)} km/h{person&&injury.occ<.97?` · Occupant ${Math.round(injury.occ*100)}%`:''}</span>}
    </div>
  </div>;
}
export default function HazardScene3D({scenario,phase,onPhaseChange,onHazard,choice}){
 const canvasRef=useRef(null),engineRef=useRef(null),stateRef=useRef(null),phaseRef=useRef(phase),callbackRef=useRef({onPhaseChange,onHazard});
 const [ready,setReady]=useState(false),[error,setError]=useState(''),[view,setView]=useState('drive'),[speed,setSpeed]=useState(0),[nonce,setNonce]=useState(0),[sound,setSound]=useState(()=>{try{return localStorage.getItem('idrive-hz-sound')!=='off';}catch(e){return true;}}),[engineName,setEngineName]=useState('cinema'),[crashed,setCrashed]=useState(false),[injury,setInjury]=useState({occ:1,vic:null,vicKind:null,kmh:0,hit:false});
 const brief=Array.isArray(scenario.brief)?scenario.brief[0]:(scenario.brief||'');const baseSpeed=Number(brief.match(/[0-9]+/)?.[0]||40);
 callbackRef.current={onPhaseChange,onHazard};phaseRef.current=phase;
 useEffect(()=>{
  let cancelled=false,animation=0,api=null;setReady(false);setError('');setSpeed(0);
  const state={pos:{},walk:{},brake:{},ego:{y:0},hazard:null,pickHint:false,egoBrake:false,ring:true};
  scenario.actors.forEach(a=>{state.pos[a.id]=[a.x,a.y,a.rot||0];});
  stateRef.current=state;
  const useLegacy=()=>loadEngine().then(H=>{
   if(cancelled)return;
   if(!H?.supported?.())throw new Error('WebGL2 is not available on this device');
   api=H.mount(canvasRef.current,scenario,state,{view:'drive',onSpeed:v=>setSpeed(Math.round(v*baseSpeed))});
   if(!api)throw new Error('Unable to initialise the 3D hazard scene');
   if(cancelled){api.destroy();return;}
   engineRef.current=api;setEngineName('legacy');setReady(true);
  });
  loadCinema().then(async H=>{
   if(cancelled)return;
   if(!H.supported())throw new Error('WebGL2 is not available on this device');
   const a=await H.mount(canvasRef.current,scenario,state,{view:'drive',baseKmh:baseSpeed,audio:sound,onSpeed:v=>setSpeed(Math.round(v*baseSpeed)),onImpact:i=>{setCrashed(true);setInjury(prev=>({occ:Math.min(prev.occ,i.occSurv==null?1:i.occSurv),vic:i.vicSurv==null?prev.vic:(prev.vic==null?i.vicSurv:Math.min(prev.vic,i.vicSurv)),vicKind:i.vicKind||prev.vicKind,kmh:Math.max(prev.kmh,i.relKmh||0),hit:true}));}});
   if(cancelled){a?.destroy();return;}
   if(!a)throw new Error('Cinematic engine unavailable');
   api=a;engineRef.current=a;setEngineName('cinema');setReady(true);
  }).catch(e=>{console.warn('hazard3d',e);if(cancelled)return;api?.destroy();api=null;return useLegacy();}).catch(e=>{if(!cancelled)setError(e.message||'3D scene unavailable');});
  return()=>{cancelled=true;cancelAnimationFrame(animation);api?.destroy();engineRef.current=null;stateRef.current=null;};
 },[scenario.id,nonce]);
 useEffect(()=>{
  let animation=0;const api=engineRef.current,state=stateRef.current;if(!api||!state)return;
  if(phase==='intro'){setInjury({occ:1,vic:null,vicKind:null,kmh:0,hit:false});}
  if(phase==='intro'&&api.crashed){setCrashed(false);setNonce(n=>n+1);return;}
  api.phase?.(phase);
  if(phase==='intro'){scenario.actors.forEach(a=>{state.pos[a.id]=[a.x,a.y,a.rot||0];state.walk[a.id]=false;state.brake[a.id]=false;});state.hazard=null;state.pickHint=false;state.egoBrake=false;api.speed(0,0);}
  if(phase==='watch'){
   const start=performance.now(),duration=Math.max(1,scenario.duration)*1000;api.speed(1,.5);
   const tick=now=>{
    const t=Math.min(1,(now-start)/duration),e=t*t*(3-2*t);
    scenario.actors.forEach(a=>{const x=a.x+(a.tx-a.x)*e,y=a.y+(a.ty-a.y)*e;state.pos[a.id]=[x,y,a.rot||0];if(a.kind==='ped'&&Math.hypot(a.tx-a.x,a.ty-a.y)>2)state.walk[a.id]=t<1;});
    if(t<1)animation=requestAnimationFrame(tick);
    else{scenario.actors.forEach(a=>{state.pos[a.id]=[a.tx,a.ty,a.rot||0];state.walk[a.id]=false;if(a.brake)state.brake[a.id]=true;});api.speed(0,.3);state.pickHint=true;callbackRef.current.onPhaseChange?.('spot');}
   };
   let animation=requestAnimationFrame(tick);
   return()=>cancelAnimationFrame(animation);
  }
  if(phase==='spot'){state.pickHint=true;state.hazard=null;api.speed(0,.25);}
  if(phase==='choose'){state.pickHint=false;state.hazard=scenario.hazard;}
  if(phase==='result'){
   const hazard=scenario.actors.find(a=>a.id===scenario.hazard);if(hazard){state.hazard=hazard.id;state.pos[hazard.id]=[hazard.tx,hazard.ty,hazard.rot||0];}
   state.egoBrake=!!scenario.choices[choice]?.ok;
   {const ch=scenario.choices[choice];const man=maneuverFor(ch?.t||'',!!ch?.ok);api.outcome?api.outcome(man):(ch?.ok?api.speed(0,.2):api.crash(1.05));
    // the other road users carry on with their next leg of movement while the physics plays out
    const t0=performance.now();const legs=scenario.actors.filter(a=>a.then&&a.then.length===2).map(a=>{const d1=Math.hypot(a.tx-a.x,a.ty-a.y),sp=Math.max(25,d1/Math.max(1,scenario.duration)),d2=Math.hypot(a.then[0]-a.tx,a.then[1]-a.ty);return{a,sp,T:Math.min(9,Math.max(.5,d2/sp))};});
    const run=now=>{if(engineRef.current!==api)return;const dt=(now-t0)/1000;let live=false;legs.forEach(({a,T})=>{const k=Math.min(1,dt/T);state.pos[a.id]=[a.tx+(a.then[0]-a.tx)*k,a.ty+(a.then[1]-a.ty)*k,a.rot||0];if(a.kind==='ped')state.walk[a.id]=k<1;if(k<1)live=true;});if(live)legAnim=requestAnimationFrame(run);};
    let legAnim=requestAnimationFrame(run);}
  }
 },[phase,scenario,choice,ready]);
 const chooseView=k=>{engineRef.current?.view(k);setView(k);};
 const toggleSound=()=>{const v=!sound;setSound(v);engineRef.current?.audio?.(v);try{localStorage.setItem('idrive-hz-sound',v?'on':'off');}catch(e){}};
 const pick=e=>{if(phaseRef.current!=='spot')return;const id=engineRef.current?.pick(e.clientX,e.clientY);if(id)callbackRef.current.onHazard?.(id);};
 return <div className="hazard-3d-wrap">
  <div className="hazard-3d-stage"><canvas key={`${scenario.id}-${nonce}`} ref={canvasRef} onClick={pick} aria-label="Interactive 3D road hazard scene"/>
   {!ready&&!error&&<div className="hazard-3d-overlay"><span className="three-spinner"/><b>Rendering cinematic 3D scene…</b></div>}
   {error&&<div className="hazard-3d-fallback"><svg viewBox="0 0 400 560" role="img" aria-label="2D road hazard scene"><rect width="400" height="560" fill={scenario.cat==='rural'?'#456b3d':'#253b35'}/><rect x="74" width="252" height="560" fill="#343b42"/><path d="M200 0V560" stroke="#e9ddad" strokeWidth="4" strokeDasharray="32 23"/>{scenario.layout==='crossing'&&Array.from({length:8},(_,i)=><rect key={i} x={88+i*28} y="220" width="18" height="32" fill="#eee"/>)}{scenario.actors.map(a=>{const p=stateRef.current?.pos?.[a.id]||[phase==='intro'?a.x:a.tx,phase==='intro'?a.y:a.ty,a.rot||0];return <g key={a.id} transform={`translate(${p[0]},${p[1]}) rotate(${p[2]||0})`} onClick={()=>phase==='spot'&&onHazard?.(a.id)}><rect x="-13" y="-24" width="26" height="48" rx="7" fill={a.color||'#b7c6d7'} stroke="#101820" strokeWidth="2"/><rect x="-9" y="-15" width="18" height="12" rx="3" fill="#172a38"/><rect x="-9" y="7" width="18" height="9" rx="2" fill="#172a38"/><text y="39" textAnchor="middle" fill="#fff" fontSize="9">{a.kind}</text></g>})}<g transform="translate(200 490)"><rect x="-18" y="-35" width="36" height="58" rx="10" fill="#7da7d0" stroke="#d5e5f4" strokeWidth="2"/><rect x="-13" y="-25" width="26" height="13" rx="3" fill="#25465d"/></g></svg><div className="hazard-3d-fallback-note"><b>2D fallback</b><small>{error}</small></div></div>}
   {ready&&phase==='result'&&<SurvivalHud injury={injury}/>}{ready&&<><div className="hazard-3d-camera"><button className={view==='drive'?'selected':''} onClick={()=>chooseView('drive')}><Eye size={13}/> Driver</button><button className={view==='top'?'selected':''} onClick={()=>chooseView('top')}><Camera size={13}/> Top view</button>{engineName==='cinema'&&<button onClick={toggleSound} aria-label={sound?'Mute sound':'Unmute sound'} aria-pressed={!sound}>{sound?<Volume2 size={13}/>:<VolumeX size={13}/>}</button>}</div><div className="hazard-3d-speed"><b>{speed}</b><small>km/h</small></div>{phase==='spot'&&<div className="hazard-3d-hint">Tap the developing hazard</div>}</>}
  </div>
  <div className="hazard-3d-caption"><span><Film size={12}/> {engineName==='cinema'?'Cinematic 3D engine · physically based lighting':'Original iDrive 3D engine'} · {scenario.mood||'day'} scene · {scenario.layout||'road'} layout</span><span>{ready?(engineName==='cinema'?'Interactive WebGL2 · '+(engineRef.current?.tier||'auto')+' quality':'Interactive WebGL2'):'Preparing scene'}</span></div>
 </div>;
}
