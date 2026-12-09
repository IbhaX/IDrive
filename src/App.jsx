import { Component,lazy,Suspense,useEffect,useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import Topbar from './components/Topbar';
import BottomNav from './components/BottomNav';
import HomePage from './pages/HomePage';
import CurriculumPage from './pages/CurriculumPage';
const ModulePage=lazy(()=>import('./pages/ModulePage'));
const LessonPage=lazy(()=>import('./pages/LessonPage'));
const SignsPage=lazy(()=>import('./pages/SignsPage'));
const VehiclePage=lazy(()=>import('./pages/VehiclePage'));
const HazardPage=lazy(()=>import('./pages/HazardPage'));
const SciencePage=lazy(()=>import('./pages/SciencePage'));
const GamesPage=lazy(()=>import('./pages/GamesPage'));
const ExamPage=lazy(()=>import('./pages/ExamPage'));
const QuizPage=lazy(()=>import('./pages/QuizPage'));
const TheoryPage=lazy(()=>import('./pages/TheoryPage'));
const InstructorPage=lazy(()=>import('./pages/InstructorPage'));
const ProgressPage=lazy(()=>import('./pages/ProgressPage'));
const AdminPage=lazy(()=>import('./pages/AdminPage'));
const AccountPage=lazy(()=>import('./pages/AccountPage'));
const OnboardingPage=lazy(()=>import('./pages/OnboardingPage'));
const StaticPage=lazy(()=>import('./pages/StaticPage'));
const SearchPage=lazy(()=>import('./pages/SearchPage'));
const SpeedLimitsPage=lazy(()=>import('./pages/SpeedLimitsPage'));
import PwaManager from './components/PwaManager';
import {useApp} from './context/AppContext';

const staticPages = new Set(['about','privacy','terms','install','acceptable-use','cookies','refunds','security','data-rights']);
function resolve(path) {
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  if (!parts.length || parts[0]==='home') return {name:'home'};
  const [first,second,third] = parts;
  if (first==='course') return second?{name:'module',id:second}:{name:'course'};
  if (first==='lesson'&&second) return {name:'lesson',id:second};
  if (first==='learn') return {name:'signs',category:second||'all'};
  if (first==='sign'&&second) return {name:'signs',id:second};
  if (first==='vehicle') return {name:'vehicle',tab:second==='lights'?'lights':'explore',id:third||null};
  if (first==='hazard') return {name:'hazard',id:second||null};
  if (first==='science') return {name:'science',id:second||null};
  if (first==='games') return {name:'games',id:second||null};
  if (first==='exam') return {name:'exam'};
  if (first==='quiz') return {name:'quiz'};
  if (first==='cards') return {name:'cards'};
  if (first==='theory') return {name:'theory',id:second||null};
  if (first==='glossary') return {name:'glossary',id:second||null};
  if (first==='ask') return {name:'instructor'};
  if (first==='progress') return {name:'progress'};
  if (first==='admin') return {name:'admin'};
  if (first==='account') return {name:'account'};
  if (first==='welcome') return {name:'welcome'};
  if (first==='search') return {name:'search'};
  if (first==='limits') return {name:'limits'};
  if (staticPages.has(first)) return {name:'static',id:first};
  return {name:'notfound'};
}
const titles = {
  home:'iDrive — Learn to drive, properly',
  course:'Driving curriculum | iDrive',
  module:'Module | iDrive',
  lesson:'Driving lesson | iDrive',
  signs:'Indian road signs | iDrive',
  vehicle:'Vehicle knowledge | iDrive',
  hazard:'Hazard perception | iDrive',
  science:'Driving science labs | iDrive',
  games:'Driving brain games | iDrive',
  exam:'Learner licence tests | iDrive',
  quiz:'Road sign quiz | iDrive',
  cards:'Road sign flashcards | iDrive',
  theory:'Driving theory | iDrive',
  glossary:'Driving glossary | iDrive',
  instructor:'AI driving instructor | iDrive',
  progress:'Learning progress | iDrive',
  admin:'Administration | iDrive',
  account:'Account settings | iDrive',
  welcome:'Welcome to iDrive',
  search:'Search iDrive',
  limits:'Speed limits in India | iDrive'
};
const GATED={welcome:['Welcome to iDrive','Set up your learner profile'],vehicle:['Vehicle explorer','See how cars and bikes work, part by part'],hazard:['Hazard perception','Spot and react to hazards in realistic road scenarios'],science:['Driving science labs','Interactive simulations of braking, grip, turning and traffic flow'],games:['Driving games','Play road-sense and sign games'],exam:['Mock tests','Practise with mock examinations and topic tests'],quiz:['Sign quiz','Test yourself on road signs'],cards:['Flashcards','Revise signs with flashcards'],instructor:['AI driving instructor','Ask questions and get explained answers'],progress:['Learning progress','Track your lessons, scores and streaks']};
function AuthGate({route}) {
  const {signIn}=useApp();const [title,line]=GATED[route.name];
  return <div className="content-page"><div className="auth-gate" style={{maxWidth:520,margin:'8vh auto',textAlign:'center',display:'grid',gap:14,justifyItems:'center'}}>
    <LockKeyhole size={34}/><h1 style={{margin:0}}>{title}</h1><p style={{margin:0,opacity:.8}}>{line}. Sign in to your IbhaX account to open this section.</p>
    <button className="button-primary" onClick={signIn}>Sign in to continue</button></div></div>;
}
function Page({route}) {
  const {state}=useApp();
  if(GATED[route.name]&&!state.user)return <AuthGate route={route}/>;
  switch(route.name) {
    case 'home': return <HomePage/>;
    case 'course': return <CurriculumPage/>;
    case 'module': return <ModulePage id={route.id}/>;
    case 'lesson': return <LessonPage id={route.id}/>;
    case 'signs': return <SignsPage initialId={route.id||null} initialCategory={route.category||'all'}/>;
    case 'vehicle': return <VehiclePage tab={route.tab} partId={route.id}/>;
    case 'hazard': return <HazardPage id={route.id}/>;
    case 'science': return <SciencePage id={route.id}/>;
    case 'games': return <GamesPage id={route.id}/>;
    case 'exam': return <ExamPage/>;
    case 'quiz': return <QuizPage/>;
    case 'cards': return <QuizPage flashcards/>;
    case 'theory': return route.id==='gloss'?<TheoryPage glossary/>:<TheoryPage articleId={route.id}/>;
    case 'glossary': return <TheoryPage glossary termSlug={route.id||null}/>;
    case 'instructor': return <InstructorPage/>;
    case 'progress': return <ProgressPage/>;
    case 'admin': return <AdminPage/>;
    case 'account': return <AccountPage/>;
    case 'welcome': return state.user?<OnboardingPage/>:<AuthGate route={{name:'welcome'}}/>;
    case 'search': return <SearchPage/>;
    case 'limits': return <SpeedLimitsPage/>;
    case 'static': return <StaticPage name={route.id}/>;
    default: return <div className="content-page not-found-page"><span className="eyebrow">404 · PAGE NOT FOUND</span><h1>We couldn't find that page.</h1><p>The address may have changed or the page may no longer exist.</p><a className="button-primary" href="/">Back to iDrive</a></div>;
  }
}
class PageBoundary extends Component{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidUpdate(prev){if(prev.resetKey!==this.props.resetKey&&this.state.failed)this.setState({failed:false});}
  render(){return this.state.failed?<div className="content-page not-found-page"><span className="eyebrow">{navigator.onLine?'SOMETHING WENT WRONG':'NOT AVAILABLE OFFLINE YET'}</span><h1>{navigator.onLine?'This page could not load.':'This page is not saved on your device yet.'}</h1><p>{navigator.onLine?'Please try again.':'Reconnect once and iDrive will save it for offline use.'}</p><a className="button-primary" href="/">Back to home</a></div>:this.props.children;}
}
export default function App(){
  const {ready,error,state}=useApp();
  const [path,setPath]=useState(()=>location.pathname.replace(/\/$/,'')+location.search||'/');
  useEffect(()=>{
    const update=()=>{setPath((location.pathname.replace(/\/$/,'')||'/')+location.search);window.scrollTo({top:0,behavior:'instant'});};
    window.addEventListener('popstate',update);
    const onClick=(event)=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const anchor=event.target?.closest?.('a[href]');
      if(!anchor||anchor.target||anchor.hasAttribute('download')||anchor.getAttribute('rel')?.includes('external'))return;
      let url;try{url=new URL(anchor.href,location.href);}catch{return;}
      if(url.origin!==location.origin||url.pathname.startsWith('/api/')||url.pathname.startsWith('/static/')||url.pathname.startsWith('/assets/')||url.pathname.startsWith('/models/')||url.pathname==='/sw.js'||url.pathname==='/manifest.webmanifest')return;
      event.preventDefault();
      const next=(url.pathname.replace(/\/$/,'')||'/')+url.search+url.hash;
      if(next===location.pathname+location.search+location.hash)return;
      history.pushState({},'',next);setPath((url.pathname.replace(/\/$/,'')||'/')+url.search);window.scrollTo({top:0,behavior:'instant'});
    };
    document.addEventListener('click',onClick);
    return()=>{window.removeEventListener('popstate',update);document.removeEventListener('click',onClick);};
  },[]);
  const route=resolve(path.split('?')[0]);
  useEffect(()=>{
    if(!ready||!state.user||!state.profile||state.profile.onboarding!=='pending'||route.name==='welcome')return;
    try{if(sessionStorage.getItem('idrive-ob-shown'))return;sessionStorage.setItem('idrive-ob-shown','1');}catch{}
    history.pushState({},'','/welcome');setPath('/welcome');
  },[ready,state.user,state.profile,route.name]);
  useEffect(()=>{
    document.title=route.name==='static'?(route.id.replaceAll('-',' ')+' | iDrive'):titles[route.name]||'iDrive';
  },[path]);
  return <div className="app-shell">
    <Topbar/>
    <main className="app-main">
      {!ready&&!error?<div className="app-loading"><div className="loading-mark"/><span>Preparing your driving school</span></div>
      :error?<div className="boot-error"><h2>iDrive could not start</h2><p>{error}</p><button onClick={()=>location.reload()}>Try again</button></div>
      :<Suspense fallback={<div className="app-loading"><div className="loading-mark"/><span>Loading this part of the driving school…</span></div>}><PageBoundary resetKey={path}><Page route={route}/></PageBoundary></Suspense>}
      <footer className="react-footer"><span>iDrive · Understand the road before you drive on it.</span><nav><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/install">Install</a><a href="/account">Account</a></nav></footer>
    </main>
    <BottomNav/>
    <PwaManager/>
  </div>;
}
