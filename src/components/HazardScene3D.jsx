import {useEffect,useRef,useState} from 'react';
import {Camera,Eye,Gauge,Volume2,VolumeX,Film} from 'lucide-react';
import {localized} from '../lib/api';
const HZ3D={cabin:['Cockpit','കോക്ക്പിറ്റ്','காக்பிட்','कॉकपिट','ಕಾಕ್‌ಪಿಟ್','కాక్‌పిట్'],driver:['Driver','ഡ്രൈവർ','ஓட்டுநர்','ड्राइवर','ಚಾಲಕ','డ్రైవర్'],top:['Top view','മുകളിൽ നിന്നുള്ള കാഴ്ച','மேல்நோக்குக் காட்சி','ऊपर का दृश्य','ಮೇಲಿನ ನೋಟ','పై దృశ్యం'],tap:['Tap the developing hazard','രൂപപ്പെടുന്ന അപകടസാധ്യത തൊടുക','உருவாகும் ஆபத்தைத் தட்டவும்','उभरते खतरे को टैप करें','ರೂಪುಗೊಳ್ಳುತ್ತಿರುವ ಅಪಾಯವನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ','అభివృద్ధి చెందుతున్న ప్రమాదాన్ని నొక్కండి'],cinema:['Cinematic 3D engine · physically based lighting','സിനിമാറ്റിക് 3D എഞ്ചിൻ · യാഥാർഥ്യസമീപമായ പ്രകാശം','சினிமாட்டிக் 3D இயந்திரம் · இயற்பியல் அடிப்படையிலான ஒளியமைப்பு','सिनेमैटिक 3D इंजन · भौतिक-आधारित प्रकाश','ಸಿನಿಮ್ಯಾಟಿಕ್ 3D ಎಂಜಿನ್ · ಭೌತಿಕ ಬೆಳಕು','సినిమాటిక్ 3D ఇంజిన్ · భౌతిక ఆధారిత లైటింగ్'],legacy:['Original iDrive 3D engine','യഥാർത്ഥ iDrive 3D എഞ്ചിൻ','அசல் iDrive 3D இயந்திரம்','मूल iDrive 3D इंजन','ಮೂಲ iDrive 3D ಎಂಜಿನ್','అసలు iDrive 3D ఇంజిన్'],preparing:['Preparing scene','ദൃശ്യം തയ്യാറാക്കുന്നു','காட்சியைத் தயாரிக்கிறது','दृश्य तैयार हो रहा है','ದೃಶ್ಯವನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ','దృశ్యాన్ని సిద్ధం చేస్తోంది'],loading:['Rendering cinematic 3D scene…','സിനിമാറ്റിക് 3D ദൃശ്യം റെൻഡർ ചെയ്യുന്നു…','சினிமாட்டிக் 3D காட்சி உருவாக்கப்படுகிறது…','सिनेमैटिक 3D दृश्य रेंडर हो रहा है…','ಸಿನಿಮ್ಯಾಟಿಕ್ 3D ದೃಶ್ಯ ರೆಂಡರ್ ಆಗುತ್ತಿದೆ…','సినిమాటిక్ 3D దృశ్యం రెండర్ అవుతోంది…'],survival:['Survival chance','അതിജീവന സാധ്യത','உயிர் பிழைக்கும் வாய்ப்பு','जीवित रहने की संभावना','ಬದುಕುಳಿಯುವ ಸಾಧ್ಯತೆ','మనుగడ అవకాశం'],pedSurvival:['Pedestrian survival','കാൽനടയാത്രക്കാരന്റെ അതിജീവനം','பாதசாரியின் உயிர் பிழைப்பு','पैदल यात्री का जीवित रहना','ಪಾದಚಾರಿಯ ಬದುಕುಳಿಯುವಿಕೆ','పాదచారి మనుగడ'],noInjury:['No serious injury','ഗുരുതര പരിക്കില്ല','கடுமையான காயம் இல்லை','कोई गंभीर चोट नहीं','ಗಂಭೀರ ಗಾಯವಿಲ್ಲ','తీవ్రమైన గాయం లేదు'],minor:['Minor injuries','ചെറിയ പരിക്കുകൾ','சிறிய காயங்கள்','मामूली चोटें','ಸಣ್ಣ ಗಾಯಗಳು','చిన్న గాయాలు'],serious:['Serious injuries','ഗുരുതര പരിക്കുകൾ','கடுமையான காயங்கள்','गंभीर चोटें','ಗಂಭೀರ ಗಾಯಗಳು','తీవ్రమైన గాయాలు'],critical:['Critical condition','ഗുരുതരാവസ്ഥ','ஆபத்தான நிலை','गंभीर स्थिति','ಗಂಭೀರ ಸ್ಥಿತಿ','క్లిష్ట పరిస్థితి'],life:['Life-threatening','ജീവന് ഭീഷണിയായ','உயிருக்கு ஆபத்தான','जानलेवा','ಜೀವಕ್ಕೆ ಅಪಾಯಕಾರಿ','ప్రాణాపాయం'],unsurvivable:['Not survivable','അതിജീവിക്കാനാവാത്ത','உயிர் பிழைக்க முடியாது','जीवित रहना संभव नहीं','ಬದುಕುಳಿಯಲು ಸಾಧ್ಯವಿಲ್ಲ','మనుగడ సాధ్యం కాదు'],day:['day','പകൽ','பகல்','दिन','ಹಗಲು','పగలు'],night:['night','രാത്രി','இரவு','रात','ರಾತ್ರಿ','రాత్రి'],rain:['rain','മഴ','மழை','बारिश','ಮಳೆ','వర్షం'],fog:['fog','മൂടൽമഞ്ഞ്','மூடுபனி','कोहरा','ಮಂಜು','పొగమంచు'],road:['road','റോഡ്','சாலை','सड़क','ರಸ್ತೆ','రహదారి'],crossing:['crossing','ക്രോസിങ്','கடப்பு','क्रॉसिंग','ಕ್ರಾಸಿಂಗ್','క్రాసింగ్'],interactive:['Interactive WebGL2','ഇന്ററാക്ടീവ് WebGL2','ஊடாடும் WebGL2','इंटरैक्टिव WebGL2','ಸಂವಾದಾತ್ಮಕ WebGL2','ఇంటరాక్టివ్ WebGL2'],quality:['quality','ഗുണനിലവാരം','தரம்','गुणवत्ता','ಗುಣಮಟ್ಟ','నాణ్యత'],mute:['Mute sound','ശബ്ദം നിശ്ശബ്ദമാക്കുക','ஒலியை முடக்கு','आवाज़ बंद करें','ಧ್ವನಿಯನ್ನು ಮ್ಯೂಟ್ ಮಾಡಿ','ధ్వనిని మ్యూట్ చేయండి'],unmute:['Unmute sound','ശബ്ദം വീണ്ടും ഓണാക്കുക','ஒலியை இயக்கு','आवाज़ चालू करें','ಧ್ವನಿಯನ್ನು ಅನ್‌మ್ಯೂಟ್ ಮಾಡಿ','ధ్వనిని అన్‌మ్యూట్ చేయండి']};
const hzText=(key,lang)=>localized(HZ3D[key],lang)||HZ3D[key][0];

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

const VMAX={car:30,bus:22,truck:22,auto:15,bike:22,cycle:8,ped:2.4,cow:3,dog:7,ball:6};
export function legsFor(scenario){return scenario.actors.filter(a=>a.then&&a.then.length===2).map(a=>{const d1=Math.hypot(a.tx-a.x,a.ty-a.y),sp=Math.max(25,d1/Math.max(1,scenario.duration)),d2=Math.hypot(a.then[0]-a.tx,a.then[1]-a.ty);const dm=Math.hypot((a.then[0]-a.tx)*.035,(a.then[1]-a.ty)*.07);return{a,sp,T:Math.min(14,Math.max(.5,d2/sp,dm/(VMAX[a.kind]||20)))};});}
export function maneuverFor(text,ok){
  const t=String(text).toLowerCase();
  if(ok)return{steer:/keep left|move left|stay left|give (it|them|him|her) (room|space)|move over/.test(t)?-1:0,nudge:true,brake:1,safe:true,power:1};
  let steer=0;
  if(/(swerve|steer|move|pull|drive|veer|cut|turn)[a-z ]{0,18}(left|shoulder|footpath|kerb|curb|pavement)/.test(t)||/overtake[a-z ]*on the left/.test(t))steer=-1;
  else if(/(swerve|steer|move|pull|drive|veer|cut|turn)[a-z ]{0,18}(right|centre|center|oncoming|opposite)|overtake|go past|pull out|cut (in|across)|cross the (line|centre|center)/.test(t))steer=1;
  let brake=.15;
  if(/parking brake|handbrake|hand brake/.test(t))brake=.3;
  else if(/(brake|stop|slow|ease off|reduce|yield|halt)/.test(t)&&!/(don'?t|do not|without|no need|never)/.test(t))brake=.6;
  if(/horn|flash|keep (your )?speed|maintain|accelerate|speed up|carry on|continue|rush|race|beat|squeeze/.test(t))brake=0;
  if(steer!==0&&brake>.3)brake=.3;
  return{steer,brake,safe:false,power:1.05};
}

const zoneColor=r=>{const t=Math.max(0,Math.min(1,r));const h=120-120*t;return `hsl(${h} 85% ${48-8*t}%)`;};
function SurvivalHud({injury,language}){
  const worst=Math.min(injury.occ,injury.vic==null?1:injury.vic);const target=Math.round(worst*100);
  const [shown,setShown]=useState(100);
  useEffect(()=>{let raf=0;const from=shown,t0=performance.now();const tick=n=>{const k=Math.min(1,(n-t0)/1400);const e=1-Math.pow(1-k,3);setShown(Math.round(from+(target-from)*e));if(k<1)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[target]);
  const label=hzText(shown>=95?'noInjury':shown>=75?'minor':shown>=50?'serious':shown>=25?'critical':shown>=5?'life':'unsurvivable',language);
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
      <span className="survival-title">{hzText(person?'pedSurvival':'survival',language)}</span>
      <strong className="survival-num" style={{color:zoneColor(risk)}}>{shown}%</strong>
      <div className="survival-bar"><i style={{width:`${shown}%`,background:zoneColor(risk)}}/></div>
      <span className="survival-label">{label}</span>
      {injury.hit&&<span className="survival-meta">Impact {Math.round(injury.kmh)} km/h{person&&injury.occ<.97?` · Occupant ${Math.round(injury.occ*100)}%`:''}</span>}
    </div>
  </div>;
}


function Avatar({z,dead}){
  const st={stroke:'#0b0d10',strokeWidth:1,strokeLinejoin:'round'};
  const arm=<path d="M26 40 Q17 44 15 60 L11 92 Q10 101 14 103 Q19 103 20 95 L25 68 L29 50 Z"/>;
  const leg=<path d="M34 124 L49 126 L48 160 L46 196 L49 207 Q39 211 31 207 L35 196 L33 160 Z"/>;
  return <svg viewBox="0 0 100 215" className="health-dummy" aria-hidden="true" style={dead?{filter:'grayscale(.7) brightness(.8)'}:undefined}>
    <defs><linearGradient id="av-sh" x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity=".28"/><stop offset=".45" stopColor="#fff" stopOpacity=".12"/><stop offset="1" stopColor="#000" stopOpacity=".3"/></linearGradient></defs>
    <g {...st}><ellipse cx="50" cy="16" rx="10.5" ry="13.5" fill={zoneColor(z.head)}/><path d="M43 28 L43 37 L57 37 L57 28 Z" fill={zoneColor(z.head*.8)}/>
    <g fill={zoneColor(z.chest*.7)}>{arm}<g transform="translate(100,0) scale(-1,1)">{arm}</g></g>
    <path d="M30 38 Q50 31 70 38 L74 58 Q73 74 68 90 L66 104 L34 104 L32 90 Q27 74 26 58 Z" fill={zoneColor(z.chest)}/>
    <path d="M34 90 L66 90 L66 104 L34 104 Z" fill={zoneColor(z.abd)}/>
    <path d="M34 104 L66 104 L70 124 Q50 133 30 124 Z" fill={zoneColor(z.abd)}/>
    <g fill={zoneColor(z.legs)}>{leg}<g transform="translate(100,0) scale(-1,1)">{leg}</g></g></g>
    <g fill="url(#av-sh)" opacity=".9"><ellipse cx="50" cy="16" rx="10.5" ry="13.5"/><path d="M30 38 Q50 31 70 38 L74 58 Q73 74 68 90 L66 104 L34 104 L32 90 Q27 74 26 58 Z"/><path d="M34 104 L66 104 L70 124 Q50 133 30 124 Z"/></g>
    {dead&&<g stroke="#e8edf5" strokeWidth="1.6" strokeLinecap="round"><path d="M44 12 l4 4 M48 12 l-4 4 M52 12 l4 4 M56 12 l-4 4"/></g>}
  </svg>;
}
const HEALTH_ICON={cow:'🐄',dog:'🐕'};
function HealthRow({h,show}){
  const target=show?Math.round(h.surv*100):100;const [shown,setShown]=useState(100);
  useEffect(()=>{let raf=0;const from=shown,t0=performance.now();const tick=n=>{const k=Math.min(1,(n-t0)/1400);const e=1-Math.pow(1-k,3);setShown(Math.round(from+(target-from)*e));if(k<1)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[target]);
  const risk=1-shown/100;const dead=shown<5;
  const label=dead?'Not survivable':shown>=95?'No serious injury':shown>=75?'Minor injury':shown>=50?'Serious injury':shown>=25?'Critical':'Life-threatening';
  const z={head:risk*.85,chest:risk,abd:risk*.8,legs:Math.min(1,risk*1.1)};
  return <div className={`health-row${dead?' dead':''}`}>
    {HEALTH_ICON[h.kind]?<span className="health-emoji">{HEALTH_ICON[h.kind]}</span>:<Avatar z={z} dead={dead}/>}
    <div className="health-main"><div className="health-top"><b>{h.name}</b><strong style={{color:zoneColor(risk)}}>{shown}%</strong></div>
      <div className="survival-bar"><i style={{width:`${shown}%`,background:zoneColor(risk)}}/></div>
      <span className="health-label">{show?label:'Healthy'}{show&&h.hit?` · hit at ${Math.round(h.kmh)} km/h`:''}</span></div>
  </div>;
}
function HealthPanel({list,show,gap}){const anyHit=list.some(h=>h.hit);return <div className="health-panel" role="status" aria-live="polite"><span className="health-title">Survival · 100% healthy, 0% no chance</span>{list.map(h=><HealthRow key={h.id} h={h} show={show}/>)}{show&&!anyHit&&gap!=null&&gap<1e8&&<p className="phys-stop" style={{margin:0}}><b>No collision.</b> Closest approach to another road user: <b>{gap.toFixed(1)} m</b>{gap<1.5?' - a near miss; you lost your safety margin.':gap<3?' - a thin margin; leave more room.':' - a safe margin.'}</p>}</div>;}

const GRIP=[['Dry',1],['Damp',.75],['Wet',.55],['Gravel',.45],['Icy',.18]];
function StopLine({phys,baseKmh}){
  const kmh=phys.speed||baseKmh||40,v=kmh/3.6;const think=v*phys.react;const brake=v*v/(2*Math.max(.5,phys.grip*9.81*phys.brake*.92));
  return <p className="phys-stop"><b>Stopping distance at {kmh} km/h:</b> thinking {think.toFixed(1)} m + braking {brake.toFixed(1)} m = <b>{(think+brake).toFixed(1)} m</b> (about {Math.max(1,Math.round((think+brake)/4.5))} car lengths). Double the speed and the braking distance quadruples.</p>;
}
function PhysicsPanel({phys,setPhys,baseKmh}){
  const set=(k,v)=>setPhys(p=>({...p,[k]:v}));
  const Row=({k,label,min,max,step,unit,fmt})=><label className="phys-row"><span>{label}</span><input type="range" min={min} max={max} step={step} value={phys[k]} onChange={e=>set(k,Number(e.target.value))}/><b>{fmt?fmt(phys[k]):phys[k]}{unit}</b></label>;
  return <details className="phys-panel"><summary>Physics settings <small>(applies to the next outcome - press Try again)</small></summary>
    <Row k="speed" label="Impact approach speed" min={0} max={130} step={5} unit=" km/h" fmt={v=>v?v:`${baseKmh||40} (scenario)`}/>
    <div className="phys-row"><span>Road surface</span><div className="phys-chips">{GRIP.map(([n,g])=><button key={n} type="button" className={Math.abs(phys.grip-g)<.01?'on':''} onClick={()=>set('grip',g)}>{n}</button>)}</div><b>grip {phys.grip}</b></div>
    <Row k="brake" label="Brake strength" min={.4} max={1.2} step={.05} unit="x"/>
    <Row k="react" label="Reaction delay" min={0} max={1.5} step={.1} unit=" s"/>
    <Row k="steer" label="Steering response" min={.4} max={1.6} step={.1} unit="x"/>
    <StopLine phys={phys} baseKmh={baseKmh}/>
    <Row k="mass" label="Your vehicle mass" min={800} max={3500} step={100} unit=" kg"/>
    <button type="button" className="phys-reset" onClick={()=>setPhys({speed:0,grip:1,brake:1,mass:1500,react:0,steer:1})}>Reset</button>
  </details>;
}

function Dial({max,val,step,label,sub,red,div=1}){
  const A0=-125,A1=125,ang=A0+(A1-A0)*Math.min(1,Math.max(0,val/max));
  const pt=(a,r)=>{const t=(a-90)*Math.PI/180;return [100+r*Math.cos(t),100+r*Math.sin(t)];};
  const ticks=[];const n=Math.round(max/step);
  for(let i=0;i<=n;i++){const a=A0+(A1-A0)*i/n;const [x1,y1]=pt(a,84),[x2,y2]=pt(a,74);const [tx,ty]=pt(a,60);ticks.push(<g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={red&&i*step>=red?'#ff3b30':'#e8f1ff'} strokeWidth="2.2"/><text x={tx} y={ty+4} textAnchor="middle" fontSize="12" fontStyle="italic" fill="#f4f8ff">{Math.round(i*step/div)}</text></g>);
    if(i<n){for(let k=1;k<5;k++){const a2=a+(A1-A0)/n*k/5;const [mx1,my1]=pt(a2,84),[mx2,my2]=pt(a2,79);ticks.push(<line key={i+'-'+k} x1={mx1} y1={my1} x2={mx2} y2={my2} stroke="#9fb4d0" strokeWidth="1"/>);}}}
  const [nx,ny]=pt(ang,78),[bx,by]=pt(ang+180,14);
  const arc=(a0,a1,r)=>{const [x0,y0]=pt(a0,r),[x1,y1]=pt(a1,r);return `M${x0} ${y0} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1} ${y1}`;};
  return <svg viewBox="0 0 200 200" className="cockpit-gauge" aria-label={label}>
    <defs><radialGradient id={'gg'+label} cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#0f1c34"/><stop offset=".75" stopColor="#060a12"/><stop offset="1" stopColor="#02040a"/></radialGradient><linearGradient id={'gr'+label} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6aa8ff"/><stop offset="1" stopColor="#223a66"/></linearGradient></defs>
    <circle cx="100" cy="100" r="97" fill="#05070b" stroke={`url(#gr${label})`} strokeWidth="3"/><circle cx="100" cy="100" r="90" fill={`url(#gg${label})`}/>
    {red&&<path d={arc(A0+(A1-A0)*red/max,A1,88)} stroke="#ff3b30" strokeWidth="4" fill="none"/>}
    {ticks}
    <text x="100" y="116" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{label}</text><text x="100" y="130" textAnchor="middle" fontSize="9" fill="#a9bbd6">{sub}</text>
    <line x1={bx} y1={by} x2={nx} y2={ny} stroke="#ff3b30" strokeWidth="3" strokeLinecap="round" style={{transition:'all .12s linear'}}/><circle cx="100" cy="100" r="11" fill="#14171d" stroke="#2a3140" strokeWidth="2"/>
  </svg>;
}
function CockpitDash({speed}){
  const rpm=speed<2?850:Math.min(7800,900+speed*36+(speed%38)*18);
  return <div className="cockpit-dash" aria-hidden="true"><div className="cockpit-hood"/><div className="cockpit-panel"><Dial max={8000} step={1000} div={1000} val={rpm} label="RPM" sub="x1000" red={7000}/><div className="cockpit-mid"><i/><i/><i/></div><Dial max={220} step={20} val={speed} label="km/h" sub={Math.round(speed)+''}/></div></div>;
}
export default function HazardScene3D({scenario,phase,onPhaseChange,onHazard,choice,language='en',ui={}}){
 const canvasRef=useRef(null),engineRef=useRef(null),stateRef=useRef(null),phaseRef=useRef(phase),callbackRef=useRef({onPhaseChange,onHazard});
 const [health,setHealth]=useState([]);const [gap,setGap]=useState(null);
 const [phys,setPhys]=useState(()=>{try{return {speed:0,grip:1,brake:1,mass:1500,react:0,steer:1,...JSON.parse(localStorage.getItem('idrive-phys')||'{}')};}catch{return {speed:0,grip:1,brake:1,mass:1500,react:0,steer:1};}});
 const physRef=useRef(phys);
 useEffect(()=>{physRef.current=phys;try{localStorage.setItem('idrive-phys',JSON.stringify(phys));}catch{}engineRef.current?.physics?.(phys);},[phys]);const [ready,setReady]=useState(false),[error,setError]=useState(''),[view,setView]=useState('drive'),[speed,setSpeed]=useState(0),[nonce,setNonce]=useState(0),[sound,setSound]=useState(()=>{try{return localStorage.getItem('idrive-hz-sound')!=='off';}catch(e){return true;}}),[engineName,setEngineName]=useState('cinema'),[crashed,setCrashed]=useState(false),[injury,setInjury]=useState({occ:1,vic:null,vicKind:null,kmh:0,hit:false});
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
   const a=await H.mount(canvasRef.current,scenario,state,{view:'drive',baseKmh:baseSpeed,physics:physRef.current,audio:sound,onSpeed:v=>setSpeed(Math.round(v*baseSpeed)),onHealth:h=>setHealth(h),onGap:g=>setGap(g),onImpact:i=>{setCrashed(true);setInjury(prev=>({occ:Math.min(prev.occ,i.occSurv==null?1:i.occSurv),vic:i.vicSurv==null?prev.vic:(prev.vic==null?i.vicSurv:Math.min(prev.vic,i.vicSurv)),vicKind:i.vicKind||prev.vicKind,kmh:Math.max(prev.kmh,i.relKmh||0),hit:true}));}});
   if(cancelled){a?.destroy();return;}
   if(!a)throw new Error('Cinematic engine unavailable');
   api=a;engineRef.current=a;setEngineName('cinema');setReady(true);
  }).catch(e=>{console.warn('hazard3d',e);if(cancelled)return;api?.destroy();api=null;return useLegacy();}).catch(e=>{if(!cancelled)setError(e.message||'3D scene unavailable');});
  return()=>{cancelled=true;cancelAnimationFrame(animation);api?.destroy();engineRef.current=null;stateRef.current=null;};
 },[scenario.id,nonce]);
 useEffect(()=>{
  let animation=0;const api=engineRef.current,state=stateRef.current;if(!api||!state)return;
  if(phase==='intro'){setGap(null);setHealth(h=>h.map(x=>({...x,surv:1,hit:false,kmh:0})));setInjury({occ:1,vic:null,vicKind:null,kmh:0,hit:false});}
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
    const t0=performance.now();const legs=legsFor(scenario);
    let sim=0,lastN=performance.now();const run=now=>{if(engineRef.current!==api)return;const dtr=Math.max(0,(now-lastN)/1000);lastN=now;sim+=dtr*(state.ts||1);const dt=sim;let live=false;legs.forEach(({a,T})=>{const k=Math.min(1,dt/T);state.pos[a.id]=[a.tx+(a.then[0]-a.tx)*k,a.ty+(a.then[1]-a.ty)*k,a.rot||0];if(a.kind==='ped')state.walk[a.id]=k<1;if(k<1)live=true;});if(live)legAnim=requestAnimationFrame(run);};
    let legAnim=requestAnimationFrame(run);}
  }
 },[phase,scenario,choice,ready]);
 const chooseView=k=>{engineRef.current?.view(k);setView(k);};
 const toggleSound=()=>{const v=!sound;setSound(v);engineRef.current?.audio?.(v);try{localStorage.setItem('idrive-hz-sound',v?'on':'off');}catch(e){}};
 const pick=e=>{if(phaseRef.current!=='spot')return;const id=engineRef.current?.pick(e.clientX,e.clientY);if(id)callbackRef.current.onHazard?.(id);};
 return <div className="hazard-3d-wrap">
  <div className="hazard-3d-stage"><canvas key={`${scenario.id}-${nonce}`} ref={canvasRef} onClick={pick} aria-label="Interactive 3D road hazard scene"/>
   {!ready&&!error&&<div className="hazard-3d-overlay"><span className="three-spinner"/><b>{hzText('loading',language)}</b></div>}
   {error&&<div className="hazard-3d-fallback"><svg viewBox="0 0 400 560" role="img" aria-label="2D road hazard scene"><rect width="400" height="560" fill={scenario.cat==='rural'?'#456b3d':'#253b35'}/><rect x="74" width="252" height="560" fill="#343b42"/><path d="M200 0V560" stroke="#e9ddad" strokeWidth="4" strokeDasharray="32 23"/>{scenario.layout==='crossing'&&Array.from({length:8},(_,i)=><rect key={i} x={88+i*28} y="220" width="18" height="32" fill="#eee"/>)}{scenario.actors.map(a=>{const p=stateRef.current?.pos?.[a.id]||[phase==='intro'?a.x:a.tx,phase==='intro'?a.y:a.ty,a.rot||0];return <g key={a.id} transform={`translate(${p[0]},${p[1]}) rotate(${p[2]||0})`} onClick={()=>phase==='spot'&&onHazard?.(a.id)}><rect x="-13" y="-24" width="26" height="48" rx="7" fill={a.color||'#b7c6d7'} stroke="#101820" strokeWidth="2"/><rect x="-9" y="-15" width="18" height="12" rx="3" fill="#172a38"/><rect x="-9" y="7" width="18" height="9" rx="2" fill="#172a38"/><text y="39" textAnchor="middle" fill="#fff" fontSize="9">{a.kind}</text></g>})}<g transform="translate(200 490)"><rect x="-18" y="-35" width="36" height="58" rx="10" fill="#7da7d0" stroke="#d5e5f4" strokeWidth="2"/><rect x="-13" y="-25" width="26" height="13" rx="3" fill="#25465d"/></g></svg><div className="hazard-3d-fallback-note"><b>2D fallback</b><small>{error}</small></div></div>}
   {ready&&<><div className="hazard-3d-camera"><button className={view==='drive'?'selected':''} onClick={()=>chooseView('drive')}><Eye size={13}/> {hzText('driver',language)}</button><button className={view==='cabin'?'selected':''} onClick={()=>chooseView('cabin')}><Gauge size={13}/> {hzText('cabin',language)}</button><button className={view==='top'?'selected':''} onClick={()=>chooseView('top')}><Camera size={13}/> {hzText('top',language)}</button>{engineName==='cinema'&&<button onClick={toggleSound} aria-label={hzText(sound?'mute':'unmute',language)} aria-pressed={!sound}>{sound?<Volume2 size={13}/>:<VolumeX size={13}/>}</button>}</div>{view==='cabin'?<CockpitDash speed={speed}/>:<div className="hazard-3d-speed"><b>{speed}</b><small>km/h</small></div>}{phase==='spot'&&<div className="hazard-3d-hint">{hzText('tap',language)}</div>}</>}
  </div>
  
  {ready&&health.length>0&&<HealthPanel list={health} show={phase==='result'} gap={gap}/>}
  {ready&&<PhysicsPanel phys={phys} setPhys={setPhys} baseKmh={baseSpeed}/>}
  <div className="hazard-3d-caption"><span><Film size={12}/> {hzText(engineName==='cinema'?'cinema':'legacy',language)} · {hzText(scenario.mood==='night'?'night':scenario.mood==='rain'?'rain':scenario.mood==='fog'?'fog':'day',language)} {hzText('day',language)} · {hzText(scenario.layout==='crossing'?'crossing':'road',language)}</span><span>{ready?(engineName==='cinema'?hzText('interactive',language)+' · '+(engineRef.current?.tier||'auto')+' '+hzText('quality',language):hzText('interactive',language)):hzText('preparing',language)}</span></div>
 </div>;
}
