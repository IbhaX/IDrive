import {useEffect,useState} from 'react';
export const PHYS_DEFAULTS={speed:0,grip:1,brake:1,mass:1500,react:0,steer:1};
export function loadPhys(){try{return {...PHYS_DEFAULTS,...JSON.parse(localStorage.getItem('idrive-phys')||'{}')};}catch{return {...PHYS_DEFAULTS};}}
export default function PhysicsSettings(){const [phys,setPhys]=useState(loadPhys);useEffect(()=>{try{localStorage.setItem('idrive-phys',JSON.stringify(phys));}catch{}},[phys]);return <PhysicsPanel phys={phys} setPhys={setPhys} baseKmh={0}/>;}
const GRIP=[['Dry',1],['Damp',.75],['Wet',.55],['Gravel',.45],['Icy',.18]];
function StopLine({phys,baseKmh}){
  const kmh=phys.speed||baseKmh||40,v=kmh/3.6;const think=v*phys.react;const brake=v*v/(2*Math.max(.5,phys.grip*9.81*phys.brake*.92));
  return <p className="phys-stop"><b>Stopping distance at {kmh} km/h:</b> thinking {think.toFixed(1)} m + braking {brake.toFixed(1)} m = <b>{(think+brake).toFixed(1)} m</b> (about {Math.max(1,Math.round((think+brake)/4.5))} car lengths). Double the speed and the braking distance quadruples.</p>;
}
export function PhysicsPanel({phys,setPhys,baseKmh}){
  const set=(k,v)=>setPhys(p=>({...p,[k]:v}));
  const Row=({k,label,min,max,step,unit,fmt})=><label className="phys-row"><span>{label}</span><input type="range" min={min} max={max} step={step} value={phys[k]} onChange={e=>set(k,Number(e.target.value))}/><b>{fmt?fmt(phys[k]):phys[k]}{unit}</b></label>;
  return <details className="phys-panel" open><summary>Physics settings <small>(applies to the next outcome - press Try again)</small></summary>
    <Row k="speed" label="Impact approach speed" min={0} max={130} step={5} unit=" km/h" fmt={v=>v?v:`${baseKmh||40} (scenario)`}/>
    <div className="phys-row"><span>Road surface</span><div className="phys-chips">{GRIP.map(([n,g])=><button key={n} type="button" className={Math.abs(phys.grip-g)<.01?'on':''} onClick={()=>set('grip',g)}>{n}</button>)}</div><b>grip {phys.grip}</b></div>
    <Row k="brake" label="Brake strength" min={.4} max={1.2} step={.05} unit="x"/>
    <Row k="react" label="Reaction delay" min={0} max={1.5} step={.1} unit=" s"/>
    <Row k="steer" label="Steering response" min={.4} max={1.6} step={.1} unit="x"/>
    <StopLine phys={phys} baseKmh={baseKmh}/>
    <Row k="mass" label="Your vehicle mass" min={800} max={3500} step={100} unit=" kg"/>
    <button type="button" className="phys-reset" onClick={()=>setPhys({...PHYS_DEFAULTS})}>Reset</button>
  </details>;
}

