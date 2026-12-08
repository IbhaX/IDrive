import {useEffect,useRef,useState} from 'react';
import {CarFront,Eye,RotateCcw,Palette} from 'lucide-react';

let engineLoad;
function prepareLegacyGlobals(){
 if(!window.I18n)window.I18n={u:k=>({v3dXray:'X-ray view',v3dReset:'Reset view',v3dIntro:'Load the interactive mechanical vehicle model.',v3dLoad:'Load 3D model',v3dCredit:'Realistic modern vehicle · CC0' ,v3dFail:'The 3D vehicle could not be loaded.',v3dRetry:'Try again',v3dNoGl:'WebGL is not supported on this device.',v3dLoading:'Loading mechanical vehicle…',v3dWaiting:'Waiting for',v3dPreparing:'Preparing model'}[k]||k),one:v=>Array.isArray(v)?(v[0]||''):String(v??''),esc:v=>String(v??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]))};
 if(!window.Motion)window.Motion={gsap:null,reduced:()=>true};
 if(!window.S)window.S={param2:null};
 if(!window.Vehicle)window.Vehicle={group:'all'};
}
function loadLegacy(){
 prepareLegacyGlobals();
 if(window.Car3D)return Promise.resolve(window.Car3D);
 if(!engineLoad)engineLoad=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='/static/js/car3d.js';script.async=true;
  script.onload=()=>window.Car3D?resolve(window.Car3D):reject(new Error('Original vehicle viewer did not initialise'));
  script.onerror=()=>reject(new Error('Unable to load the original vehicle viewer'));
  document.head.appendChild(script);
 });
 return engineLoad;
}
const paints=[
 ['#e9edf2','Pearl white'],['#d51f35','Racing red'],['#17212d','Graphite'],['#1765a8','Ocean blue'],
 ['#18856b','Emerald'],['#a9aeb4','Silver'],['#d2a84d','Champagne'],['#6b4b88','Violet']
];
export default function LegacyVehicleExplorer({parts,selected,group,onSelect}){
 const slot=useRef(null),engine=useRef(null),[ready,setReady]=useState(false),[error,setError]=useState(''),[paint,setPaint]=useState('#e9edf2'),[xray,setXray]=useState(false);
 useEffect(()=>{
  let live=true;
  window.Vehicle={...(window.Vehicle||{}),group};
  window.S={...(window.S||{}),param2:selected};
  loadLegacy().then(C=>{
   if(!live)return;
   engine.current=C;
   C.mount(slot.current,parts,selected,onSelect);
   if(C.state==='idle')C.load();
   setReady(true);
  }).catch(e=>{if(live)setError(e.message||'Unable to load vehicle explorer');});
  return()=>{live=false;};
 },[]);
 useEffect(()=>{window.Vehicle={...(window.Vehicle||{}),group};const C=engine.current;if(C){C.parts=parts;C.select(selected,false);setXray(!!C.xray);}},[parts,selected,group]);
 const changePaint=color=>{setPaint(color);engine.current?.setPaint(color);};
 const toggleXray=()=>{const next=!xray;setXray(next);engine.current?.setXray(next);};
 const reset=()=>engine.current?.resetView();
 return <div className="legacy-vehicle-explorer">
  <div className="legacy-vehicle-toolbar">
   <div className="legacy-vehicle-tool-title"><CarFront size={15}/> Realistic 3D vehicle · interactive X-ray</div>
   <button type="button" onClick={toggleXray} className={xray?'active':''}><Eye size={14}/>{xray?'Hide internals':'X-ray view'}</button>
   <button type="button" onClick={reset}><RotateCcw size={14}/> Reset view</button>
  </div>
  <div ref={slot} className="legacy-vehicle-slot"/>
  <div className="legacy-paint-panel">
   <div className="legacy-paint-heading"><span><Palette size={15}/> Body paint</span><small>Choose a finish colour</small></div>
   <div className="legacy-paint-swatches">{paints.map(([color,label])=><button key={color} type="button" title={label} aria-label={label} aria-pressed={paint===color} className={paint===color?'selected':''} style={{'--paint':color}} onClick={()=>changePaint(color)}><i/></button>)}</div>
  </div>
  {error&&<p className="legacy-vehicle-error">{error}</p>}
  {!ready&&!error&&<p className="legacy-vehicle-loading">Loading realistic vehicle and interactive internal components…</p>}
 </div>;
}
