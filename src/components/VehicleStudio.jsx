import {useEffect,useMemo,useRef,useState} from 'react';
import {Film,SkipForward,Square,Power,Play,Car,ParkingSquare,Zap,Layers,Scissors,ScanLine,Box,Eye,RotateCcw,ChevronRight,Gauge,AlertTriangle,Fuel,Thermometer,BatteryCharging,Keyboard} from 'lucide-react';
import LabStage3D from './LabStage3D';
import {SUBS,SYSGROUP} from '../hazard3d/carsim_data';
import {localized} from '../lib/api';
const VIEWS=[['assembled','Assembled',Box],['exploded','Exploded',Layers],['cutaway','Cutaway',Scissors],['xray','X-ray',ScanLine]];
const CAMS=[['orbit','Orbit'],['front','Front'],['side','Side'],['rear','Rear'],['top','Top'],['cabin','Cabin']];
const MODES=[['park','Park',ParkingSquare,'Engine and parts work, car stays still. Rev with the throttle.'],['demo','Demo drive',Play,'A guided drive: start, accelerate, corners, bumps and an emergency stop.'],['drive','Drive',Car,'You drive. Use W A S D or arrow keys, Space to brake.']];
const ORDER=['engine','radiator','exhaust','fuel','clutch','gearbox','driveshaft','differential','brakes','suspension','steering','tyres','battery','abs','airbags'];
const GROUPS={powertrain:'Powertrain',transmission:'Transmission',chassis:'Chassis',electrical:'Electrical',safety:'Safety'};
function Dial({v,max,label,unit,ticks=10,red=.85,size=150}){const a0=-215,a1=35,f=Math.max(0,Math.min(1,v/max)),ang=a0+(a1-a0)*f,R=62,c=75,p=a=>[c+Math.cos(a*Math.PI/180)*R,c+Math.sin(a*Math.PI/180)*R];
  const arc=(s,e,col,w)=>{const [x1,y1]=p(s),[x2,y2]=p(e);return <path d={`M${x1} ${y1} A${R} ${R} 0 ${e-s>180?1:0} 1 ${x2} ${y2}`} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round"/>;};
  const [nx,ny]=[c+Math.cos(ang*Math.PI/180)*(R-8),c+Math.sin(ang*Math.PI/180)*(R-8)];
  return <svg viewBox="0 0 150 150" width={size} height={size} className="vs-dial">{arc(a0,a1,'rgba(255,255,255,.1)',9)}{arc(a0+(a1-a0)*red,a1,'rgba(255,70,60,.55)',9)}{arc(a0,ang,f>red?'#ff5a4a':'#5ab0ff',9)}
    {Array.from({length:ticks+1}).map((_,i)=>{const a=(a0+(a1-a0)*i/ticks)*Math.PI/180,r1=R-13,r2=R-19;return <g key={i}><line x1={c+Math.cos(a)*r1} y1={c+Math.sin(a)*r1} x2={c+Math.cos(a)*r2} y2={c+Math.sin(a)*r2} stroke="rgba(255,255,255,.35)"/>{(i%2===0)&&<text x={c+Math.cos(a)*(R-30)} y={c+Math.sin(a)*(R-30)+3} fill="#9fb0cc" fontSize="9" textAnchor="middle">{label==='rpm'?i*max/ticks/1000:Math.round(i*max/ticks)}</text>}</g>;})}
    <line x1={c} y1={c} x2={nx} y2={ny} stroke="#ffb347" strokeWidth="3" strokeLinecap="round"/><circle cx={c} cy={c} r="6" fill="#1a2132" stroke="#ffb347" strokeWidth="2"/>
    <text x={c} y={c+34} textAnchor="middle" fill="#fff" fontSize="22" fontWeight="800">{label==='rpm'?Math.round(v/10)*10:Math.round(v)}</text><text x={c} y={c+48} textAnchor="middle" fill="#9fb0cc" fontSize="10">{unit}</text></svg>;}
function Bar({icon:I,label,v,min=0,max=1,txt,warn}){const f=Math.max(0,Math.min(1,(v-min)/(max-min)));return <div className={'vs-bar'+(warn?' warn':'')}><I size={14}/><div><span>{label}<b>{txt}</b></span><i><u style={{width:f*100+'%'}}/></i></div></div>;}
export default function VehicleStudio({parts,selected,onSelect,language,lessonTitle}){
  const [view,setView]=useState('assembled'),[cam,setCam]=useState('orbit'),[labels,setLabels]=useState(true),[mode,setMode]=useState('park'),[ign,setIgn]=useState(false),[thr,setThr]=useState(0),[brk,setBrk]=useState(0),[steer,setSteer]=useState(0),[zoom,setZoom]=useState(100),[sub,setSub]=useState(''),[crash,setCrash]=useState(0),[cine,setCine]=useState(true),[tour,setTour]=useState(false),[tourSkip,setTourSkip]=useState(0),[expl,setExpl]=useState(100),[bumps,setBumps]=useState(true),[world,setWorld]=useState(true);
  const [st,setSt]=useState(null),[hud,setHud]=useState(true);
  const sel=selected&&ORDER.includes(selected)?selected:'all';
  useEffect(()=>{setSub('');},[sel]);
  useEffect(()=>{const t=setInterval(()=>setSt(window.__carState?{...window.__carState}:null),110);return()=>clearInterval(t);},[]);
  useEffect(()=>{const h=e=>onSelect(e.detail);window.addEventListener('carpick',h);return()=>window.removeEventListener('carpick',h);},[onSelect]);
  useEffect(()=>{if(mode==='demo')setIgn(true);},[mode]);
  useEffect(()=>{const h=()=>setTour(false);window.addEventListener('cartourend',h);return()=>window.removeEventListener('cartourend',h);},[]);
  const values=useMemo(()=>({sel,view,cam,labels:labels?'on':'off',mode,ign:ign?'on':'off',thr,brk,steer,zoom,sub,crash,bumps:bumps?'on':'off',world:world?'on':'off',cine:cine?'on':'off',expl,tour:tour?'on':'off',tourSkip}),[tour,tourSkip,cine,expl,sel,view,cam,labels,mode,ign,thr,brk,steer,zoom,sub,crash,bumps,world]);
  const tl=tour?st?.tour:null,psel=tl&&tl.phase==='sys'?tl.id:sel,subCur=tl?tl.subId:sub;const part=parts.find(p=>p.id===psel),subs=SUBS[psel]||[],subSel=subs.find(s=>s.id===subCur);
  const byGroup=useMemo(()=>{const o={};ORDER.forEach(id=>{const g=SYSGROUP[id];(o[g]=o[g]||[]).push(id);});return o;},[]);
  const nameOf=id=>{const p=parts.find(x=>x.id===id);return p?localized(p.name,language):id;};
  const drive=mode!=='park';
  return <div className="vs-wrap">
    <section className="vs-main">
      <div className="vs-stage">
        <LabStage3D lab="carsim" nohud values={values}/>
        <div className="vs-top">
          <div className="vs-seg" role="group" aria-label="View">{VIEWS.map(([k,n,I])=><button key={k} className={view===k?'on':''} onClick={()=>setView(k)} title={n}><I size={14}/><span>{n}</span></button>)}</div>
          <div className="vs-seg" role="group" aria-label="Camera">{CAMS.map(([k,n])=><button key={k} className={cam===k?'on':''} onClick={()=>setCam(k)}>{n}</button>)}</div>
          <button className={'vs-chip'+(labels?' on':'')} onClick={()=>setLabels(v=>!v)}><Eye size={14}/> Labels</button>
          <button className={'vs-chip'+(world?' on':'')} onClick={()=>setWorld(v=>!v)}>🌄 World</button>
        </div>
        {tl&&<div className="vs-tour"><div className="vs-tourbar"><u style={{width:(tl.p*100)+'%'}}/></div><div className="vs-tourrow"><div><small>{tl.phase==='sys'?`SYSTEM ${tl.i} OF ${tl.n}`:'CINEMATIC TOUR'}</small><b>{tl.title}</b>{tl.sub&&<span>{tl.sub}</span>}</div><div className="vs-tourbtn"><button onClick={()=>setTourSkip(n=>n+1)}><SkipForward size={14}/> Next</button><button onClick={()=>setTour(false)}><Square size={14}/> Stop</button></div></div></div>}
        {!tour&&sel!=='all'&&<button className="vs-back" onClick={()=>onSelect(null)}><RotateCcw size={14}/> Whole car</button>}
        {sel==='all'&&<div className="vs-hint">Drag to orbit · scroll to zoom · click any part to inspect it</div>}
        {hud&&st&&<div className="vs-hud">
          <Dial v={st.kmh} max={200} label="kmh" unit="km/h" ticks={10} red={.9} size={132}/>
          <div className="vs-mid"><div className="vs-gear">{st.gear===0?'N':st.gear}</div><small>{st.eng===2?'RUNNING':st.eng===1?'CRANKING':'ENGINE OFF'}</small>
            <div className="vs-lights"><span className={st.abs?'on amber':''}>ABS</span><span className={st.oil<.5&&st.eng!==2&&st.eng!==0?'on red':''}>OIL</span><span className={st.volt<12.8&&st.eng!==0?'on red':''}>BAT</span><span className={st.temp>100?'on red':''}>TEMP</span><span className={st.fuel<.12?'on amber':''}>FUEL</span><span className={st.deploy?'on red':''}>SRS</span></div></div>
          <Dial v={st.rpm} max={7000} label="rpm" unit="rpm ×1000" ticks={7} red={.82} size={132}/>
          <div className="vs-bars"><Bar icon={Fuel} label="Fuel" v={st.fuel} txt={Math.round(st.fuel*100)+'%'} warn={st.fuel<.12}/><Bar icon={Thermometer} label="Coolant" v={st.temp} min={20} max={120} txt={Math.round(st.temp)+'°C'} warn={st.temp>100}/><Bar icon={BatteryCharging} label="Battery" v={st.volt} min={9} max={15} txt={st.volt.toFixed(1)+' V'}/></div>
        </div>}
        <button className="vs-hudtoggle" onClick={()=>setHud(h=>!h)} title="Toggle dashboard"><Gauge size={14}/></button>
      </div>
      <div className="vs-controls">
        <div className="vs-modes">{MODES.map(([k,n,I,d])=><button key={k} className={mode===k?'on':''} onClick={()=>setMode(k)} title={d}><I size={15}/> {n}</button>)}</div>
        <button className={'vs-ign'+(tour?' on':'')} onClick={()=>{setTour(t=>!t);setView('assembled');}}><Film size={15}/> {tour?'Tour running':'Cinematic tour'}</button>
        <button className={'vs-ign'+(ign?' on':'')} onClick={()=>setIgn(v=>!v)} disabled={mode==='demo'}><Power size={15}/> {ign?'Engine on':'Start engine'}</button>
        <label className="vs-slide"><span>Accelerator <b>{thr}%</b></span><input type="range" min="0" max="100" value={thr} disabled={mode==='demo'} onChange={e=>setThr(+e.target.value)}/></label>
        <label className="vs-slide"><span>Brake <b>{brk}%</b></span><input type="range" min="0" max="100" value={brk} disabled={mode==='demo'} onChange={e=>setBrk(+e.target.value)}/></label>
        <label className="vs-slide"><span>Steering <b>{steer<-3?'Right '+(-steer):steer>3?'Left '+steer:'Straight'}</b></span><input type="range" min="-100" max="100" value={steer} disabled={mode==='demo'} onChange={e=>setSteer(+e.target.value)} onPointerUp={()=>setSteer(0)}/></label>
        <label className="vs-slide"><span>Zoom <b>{zoom}%</b></span><input type="range" min="50" max="200" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label>
        {view==='exploded'&&<><button className={'vs-ign'+(cine?' on':'')} onClick={()=>setCine(c=>!c)}><Layers size={15}/> Cinematic {cine?'loop on':'loop off'}</button>{(!cine||sel!=='all')&&<label className="vs-slide"><span>Explode amount <b>{expl}%</b></span><input type="range" min="0" max="100" value={expl} onChange={e=>setExpl(+e.target.value)}/></label>}</>}
        <div className="vs-btns"><button onClick={()=>setCrash(c=>c+1)}><Zap size={14}/> Crash test</button><button className={bumps?'on':''} onClick={()=>setBumps(v=>!v)}>Road bumps {bumps?'on':'off'}</button></div>
        {mode==='drive'&&<small className="vs-keys"><Keyboard size={13}/> W / ↑ accelerate · S / ↓ / Space brake · A D / ← → steer</small>}
      </div>
    </section>
    <aside className="vs-side" aria-live="polite">
      {psel==='all'?<>
        <span className="eyebrow">COMPLETE CAR</span><h2>15 systems, one working car</h2><p className="vs-lead">Start the engine, press Demo drive or Drive, then pick a system. Everything you see moves because of the physics behind it: pistons, gears, brakes, springs and more.</p>
        {Object.keys(GROUPS).map(g=>byGroup[g]&&<div key={g} className="vs-group"><b>{GROUPS[g]}</b><div>{byGroup[g].map(id=><button key={id} onClick={()=>onSelect(id)}>{nameOf(id)}<ChevronRight size={14}/></button>)}</div></div>)}
      </>:<>
        <span className="eyebrow">{(part?.group||SYSGROUP[psel]).toUpperCase()}</span><h2>{nameOf(psel)}</h2>
        {st?.notes?.length>0&&<div className="vs-live"><b><i/> Live right now</b>{st.notes.map((n,i)=><p key={i}>{n}</p>)}</div>}
        {subs.length>0&&<div className="vs-subs"><b>Zoom into a part</b><div>{subs.map(s=><button key={s.id} className={subCur===s.id?'on':''} onClick={()=>!tour&&setSub(sub===s.id?'':s.id)}>{s.name}</button>)}</div>{subSel&&<p className="vs-subdesc"><b>{subSel.name}.</b> {subSel.desc}</p>}</div>}
        {part&&<><div className="vehicle-info-row"><b>What it does</b><p>{localized(part.what,language)}</p></div><div className="vehicle-info-row"><b>How it works</b><p>{localized(part.how,language)}</p></div><div className="vehicle-info-row"><b>When it matters</b><p>{localized(part.when,language)}</p></div><div className="vehicle-info-row warning"><b>What can fail</b><p>{localized(part.fails,language)}</p></div>
        {(part.related||[]).length>0&&<div><b>Related systems</b><div className="related-chips">{part.related.filter(id=>ORDER.includes(id)).map(id=><button key={id} onClick={()=>onSelect(id)}>{nameOf(id)}</button>)}</div></div>}
        {part.lessons?.length>0&&<div><b>Related lessons</b>{part.lessons.map(id=><a className="related-lesson" href={`/lesson/${id}`} key={id}>{lessonTitle?lessonTitle(id):id}<ChevronRight size={14}/></a>)}</div>}</>}
      </>}
    </aside>
  </div>;
}
