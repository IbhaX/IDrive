import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CarFront, CheckCircle2, CircleHelp, ClipboardCheck, Eye, Gauge, GraduationCap, Play, ShieldCheck, Trophy, Zap, Wifi } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ProgressRing from '../components/ProgressRing';
import {InstrumentCluster} from '../automotive';
import NightRoad from '../automotive/NightRoad';
import SectionHeading from '../components/SectionHeading';
import {localized} from '../lib/api';
import {uiText,interpolate} from '../lib/i18n';

const features=[
 {href:'/course',titleKey:'curriculum',title:'Driving curriculum',desc:'Structured lessons from the fundamentals to confident road use.',icon:BookOpen,meta:'12 learning modules'},
 {href:'/learn',titleKey:'tSigns',title:'Road sign library',desc:'Explore Indian road signs and understand what each one asks you to do.',descKey:'signsLede',icon:ShieldCheck,meta:'Illustrated sign collection'},
 {href:'/vehicle/explore',titleKey:'fVehicle',title:'Interactive vehicle',desc:'Explore vehicle systems, components, controls and how they work.',descKey:'fVehicleSub',icon:CarFront,meta:'Hands-on explorer'},
 {href:'/vehicle/lights',titleKey:'fLights',title:'Warning lights',desc:'Know what dashboard warnings mean and how urgently to act.',descKey:'fLightsSub',icon:Gauge,meta:'Vehicle reference'},
 {href:'/science/stopping',titleKey:'fLab',title:'Driving science labs',desc:'Experiment with speed, reaction time, braking distance and grip.',descKey:'fLabSub',icon:Zap,meta:'Interactive simulations'},
 {href:'/hazard',titleKey:'fHazard',title:'Hazard perception',desc:'Spot developing risks and choose a safer response.',descKey:'fHazardSub',icon:Eye,meta:'Scenario-based practice'},
 {href:'/exam',titleKey:'fExam',title:'Mock tests',desc:'Practice under timed conditions and review your answers.',descKey:'fExamSub',icon:ClipboardCheck,meta:'Learner licence preparation'},
 {href:'/ask',titleKey:'fAsk',title:'AI driving instructor',desc:'Ask driving and road-safety questions with grounded references.',descKey:'fAskSub',icon:CircleHelp,meta:'Learn with explanations'},
];

function RoadIllustration(){return <div className="road-art" aria-hidden="true"><div className="road-sun"/><div className="road-hill road-hill-a"/><div className="road-hill road-hill-b"/><div className="road-line"/><div className="road-car"><span/><i/></div><div className="road-caption">LEARN · PRACTISE · DRIVE SAFELY</div></div>}

export default function HomePage(){
 const {state,language}=useApp();const tr=(key,fallback,vars={})=>interpolate(uiText(state.ui,key,language,fallback),vars);const [outline,setOutline]=useState(state.outline);const [status,setStatus]=useState('loading');
 useEffect(()=>{let active=true;fetch('/api/curriculum').then(r=>{if(!r.ok)throw new Error('Curriculum unavailable');return r.json();}).then(d=>{if(active){setOutline(d);setStatus('ready');}}).catch(()=>{if(active)setStatus('error');});return()=>{active=false;};},[]);
 const modules=outline?.modules||[];const lessons=outline?.lessonOrder||[];const progress=state.progress||{};const done=lessons.filter(id=>progress.les?.[id]?.d).length;const pct=lessons.length?Math.round(done/lessons.length*100):0;const streak=(()=>{const days=progress.days||{};let n=0;const d=new Date();if(!days[d.toISOString().slice(0,10)])d.setDate(d.getDate()-1);while(days[d.toISOString().slice(0,10)]){n++;d.setDate(d.getDate()-1);}return n;})();const next=lessons.find(id=>!progress.les?.[id]?.d)||lessons[0];const user=state.user;
 return <div className="home-page">
  <section className="welcome-hero">
   <div className="welcome-copy"><div className="eyebrow"><span className="eyebrow-dot"/>{tr('heroEyebrow','DRIVING THEORY, PROPERLY EXPLAINED')}</div><h1>{tr('heroTitle','Understand the road before you drive on it.')}</h1><p>{tr('heroLede','A practical driving school for India. Learn how vehicles work, understand road signs and traffic rules, and build safer instincts through interactive lessons and realistic practice.',{m:modules.length,l:lessons.length})}</p><div className="hero-actions"><a className="button-primary" href={next?`/lesson/${next}`:'/course'}><Play size={17} fill="currentColor"/> {tr(done?'continue':'startLearning',done?'Continue learning':'Start learning')} <ArrowRight size={17}/></a><a className="button-secondary" href="/course">{tr('seeCurriculum','Explore curriculum')}</a></div><div className="hero-footnote"><span><CheckCircle2 size={15}/> Free learning resources</span><span><Wifi size={15}/> Offline-ready lessons</span></div></div>
   <NightRoad/>
  </section>

  <section className="home-cluster"><InstrumentCluster left={pct} right={Math.min(streak,30)} gear={done?'D':'P'} mode={pct===100?'MASTER':'LEARN'} fuel={pct} mid={`${done}/${lessons.length||0}`} midUnit=" lessons"/></section>

  <section className="learning-overview">
   <div className="overview-heading"><div><p className="eyebrow">YOUR LEARNING JOURNEY</p><h2>{user?.name?`Welcome back, ${user.name.split(' ')[0]}`:tr('pTitle','Your learning dashboard')}</h2><p>{tr('levelHow','Pick up where you left off and build your driving knowledge.')}</p></div><a href="/progress" className="text-link">{tr('tProg','View progress')} <ArrowRight size={15}/></a></div>
   <div className="overview-grid">
    <article className="overview-card progress-overview"><div className="overview-card-top"><span className="card-icon"><GraduationCap size={19}/></span><span className="card-label">{tr('curriculumDone','CURRICULUM PROGRESS')}</span></div><div className="progress-card-content"><ProgressRing value={pct} size={82}/><div><strong>{done}<span> / {lessons.length||'—'}</span></strong><p>{tr('lessonsDone','lessons completed')}</p><small>{pct===100?tr('allDone','Curriculum complete'):`${Math.max(0,(lessons.length||0)-done)} ${tr('lessonsLeft','lessons left to explore')}`}</small></div></div></article>
    <article className="overview-card"><div className="overview-card-top"><span className="card-icon amber"><Zap size={19}/></span><span className="card-label">{tr('dayStreak','LEARNING STREAK')}</span></div><div className="overview-metric"><strong>{streak}</strong><span>{tr('days','days')}</span></div><p className="overview-hint">{streak?tr('streakSub','You are building a daily habit. Keep going.'):tr('streakStart','Start a learning streak with one short lesson today.')}</p></article>
    <article className="overview-card"><div className="overview-card-top"><span className="card-icon blue"><Trophy size={19}/></span><span className="card-label">{tr('levelSub','CURRENT LEVEL')}</span></div><div className="level-metric"><strong>{tr(done>=lessons.length&&lessons.length?'lvAdvanced':done>=Math.ceil(lessons.length*.5)?'lvIntermediate':done>=Math.ceil(lessons.length*.2)?'lvFoundation':'lvBeginner',done>=lessons.length&&lessons.length?'Advanced':done>=Math.ceil(lessons.length*.5)?'Intermediate':done>=Math.ceil(lessons.length*.2)?'Foundation':'Beginner')}</strong><span>{done>=lessons.length&&lessons.length?'05':done>=Math.ceil(lessons.length*.5)?'03':done>=Math.ceil(lessons.length*.2)?'02':'01'} / 05</span></div><div className="level-track"><i style={{width:`${Math.max(20,Math.ceil(done/Math.max(lessons.length,1)*100))}%`}}/></div><p className="overview-hint">{tr('levelHow','Your level grows as you complete lessons and practice.')}</p></article>
   </div>
  </section>

  <section className="next-lesson-section">
   <div className="next-lesson-copy"><span className="eyebrow">{done?tr('upNext','PICK UP WHERE YOU LEFT OFF'):tr('startHere','A GOOD PLACE TO START')}</span><h2>{next?tr('upNextTitle','Your next lesson is ready'):tr('curriculum','Explore the complete curriculum')}</h2><p>{next?tr('upNextSub','Continue your structured journey through driving theory, one useful lesson at a time.'):tr('allDone','All learning modules are ready whenever you are.')}</p></div><a href={next?`/lesson/${next}`:'/course'} className="button-primary">{next?tr('continue','Continue lesson'):tr('seeCurriculum','Browse modules')} <ArrowRight size={17}/></a>
  </section>

  <section className="explore-section"><SectionHeading eyebrow={tr('explore','THE DRIVING SCHOOL')} title={tr('exploreTitle','Explore and build real understanding')} description={tr('exploreSub','Learn the theory, interact with vehicle systems, and practise decisions in a safe environment.')} action={<a href="/course" className="text-link">{tr('tCourse','All learning')} <ArrowRight size={15}/></a>}/>
   <div className="feature-grid">{features.map(({href,title,titleKey,desc,descKey,icon:Icon,meta},i)=><a className="feature-card" href={href} key={href}><div className={`feature-icon feature-tone-${i%4}`}><Icon size={21}/></div><div className="feature-meta">{meta}</div><h3>{tr(titleKey,title)}</h3><p>{descKey?tr(descKey,desc):desc}</p><span className="feature-link">{tr('openModule','Open module')} <ArrowRight size={15}/></span></a>)}</div>
  </section>

  <section className="module-section"><SectionHeading eyebrow={tr('curriculum','STRUCTURED LEARNING')} title={tr('curriculum','The curriculum')} description={tr('courseLede','A progressive course covering the knowledge and judgement needed for safer driving.')} action={<a href="/course" className="text-link">{tr('viewAll','View all 12 modules')} <ArrowRight size={15}/></a>}/>
   {status==='loading'?<div className="module-loading">Loading the curriculum…</div>:status==='error'?<div className="module-loading">Curriculum is temporarily unavailable. Your lessons are still available from the navigation.</div>:<div className="module-grid">{modules.slice(0,6).map((m,i)=>{const ids=m.chapters?.flatMap(c=>c.items||[]).filter(item=>item.type==='lesson').map(item=>item.id)||[];const complete=ids.filter(id=>progress.les?.[id]?.d).length;const percent=ids.length?Math.round(complete/ids.length*100):0;return <a href={`/course/${m.id}`} className="module-card" key={m.id}><div className="module-number">{String(m.n||i+1).padStart(2,'0')}</div><div className="module-card-body"><div className="module-level">{localized(m.level,language)||'FOUNDATION'} <span>{complete}/{ids.length} {tr('lessonsL','lessons')}</span></div><h3>{localized(m.title,language)}</h3><p>{localized(m.summary,language)}</p><div className="module-progress"><i style={{width:`${percent}%`}}/></div></div><ArrowRight size={17}/></a>})}</div>}
  </section>
  <div className="home-footer"><span>iDrive · Safer decisions start with understanding.</span><div><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/install">Install app</a></div></div>
 </div>;
}
