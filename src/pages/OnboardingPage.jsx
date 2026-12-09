import {useEffect,useMemo,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,HeartPulse,Camera,UserRound,Car,Target,PartyPopper} from 'lucide-react';
import {useApp} from '../context/AppContext';
import AvatarPicker from '../components/AvatarPicker';
import ProfileFields from '../components/ProfileFields';
import {EMPTY_PROFILE,profileCompletion} from '../lib/profile';
import {route} from '../lib/api';

const STEPS=[
 {id:'welcome',label:'Welcome',icon:PartyPopper},
 {id:'photo',label:'Photo',icon:Camera},
 {id:'basics',label:'About you',icon:UserRound},
 {id:'health',label:'Health',icon:HeartPulse},
 {id:'driving',label:'Driving',icon:Car},
 {id:'goals',label:'Goals',icon:Target},
 {id:'done',label:'Done',icon:Check}
];
export default function OnboardingPage(){
 const {state,saveProfile}=useApp();const user=state.user,profile=state.profile;
 const [i,setI]=useState(0);const [data,setData]=useState(()=>({...EMPTY_PROFILE,full_name:user?.name||'',...(profile?.data||{})}));
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{if(profile?.data)setData(d=>({...EMPTY_PROFILE,full_name:user?.name||'',...profile.data,...Object.fromEntries(Object.entries(d).filter(([,v])=>v))}));},[profile?.data]);
 const step=STEPS[i];const pct=useMemo(()=>profileCompletion(data),[data]);
 const save=async(extra={})=>{setBusy(true);setError('');try{await saveProfile({data,...extra});return true;}catch(e){setError(e.message||'Could not save. Check the details and try again.');return false;}finally{setBusy(false);}};
 const next=async()=>{if(['basics','health','driving','goals'].includes(step.id)){if(!await save())return;}setI(v=>Math.min(v+1,STEPS.length-1));};
 const finish=async()=>{if(await save({onboarding:'done'}))route('/');};
 const skipAll=async()=>{setBusy(true);try{await saveProfile({onboarding:'skipped'});}catch{}setBusy(false);route('/');};
 const setPhoto=async a=>{await saveProfile({avatar:a});};
 return <div className="content-page onboarding-page">
  <div className="ob-progress" aria-label={`Step ${i+1} of ${STEPS.length}`}><div className="ob-bar"><i style={{width:`${(i/(STEPS.length-1))*100}%`}}/></div>
   <ol>{STEPS.map((s,n)=><li key={s.id} className={n===i?'now':n<i?'past':''}><s.icon size={14}/><span>{s.label}</span></li>)}</ol></div>
  <section className="ob-card">
   {step.id==='welcome'&&<div className="ob-hero"><span className="eyebrow">WELCOME, {(user?.name||'').split(' ')[0].toUpperCase()||'DRIVER'}</span><h1>Let's set up your learner profile</h1>
    <p>It takes about two minutes. We'll add a photo, a few personal details, your blood group and an emergency contact, then tailor lessons to your licence goal. Every step is optional and you can change everything later in Account.</p>
    <ul className="ob-list"><li><Camera size={16}/> Profile photo</li><li><UserRound size={16}/> Personal details</li><li><HeartPulse size={16}/> Blood group and emergency contact</li><li><Car size={16}/> Driving background</li><li><Target size={16}/> Learning goals</li></ul></div>}
   {step.id==='photo'&&<div className="ob-hero"><span className="eyebrow">STEP 1 OF 5</span><h1>Add a profile photo</h1><p>A clear face photo helps if you ever sit mock tests with an instructor. It is shown only to you.</p><AvatarPicker user={user} profile={profile} onChange={setPhoto} size={132}/></div>}
   {['basics','health','driving','goals'].includes(step.id)&&<><span className="eyebrow">STEP {i} OF 5</span><ProfileFields group={step.id} data={data} setData={setData}/></>}
   {step.id==='done'&&<div className="ob-hero"><span className="eyebrow">ALL SET</span><h1>You're ready to drive</h1><p>Your profile is {pct}% complete. You can finish the rest any time from Account.</p>
    {data.blood_group&&data.blood_group!=='unknown'&&<p className="ob-chip">Blood group {data.blood_group}</p>}</div>}
   {error&&<p className="error-message">{error}</p>}
   <div className="ob-actions">
    {i>0&&step.id!=='done'?<button type="button" className="button-secondary" disabled={busy} onClick={()=>setI(v=>v-1)}><ArrowLeft size={15}/> Back</button>:<span/>}
    {step.id==='done'?<button type="button" className="button-primary" disabled={busy} onClick={finish}>Start learning <ArrowRight size={15}/></button>
     :<button type="button" className="button-primary" disabled={busy} onClick={next}>{step.id==='welcome'?"Let's go":busy?'Saving…':'Continue'} <ArrowRight size={15}/></button>}
   </div>
   {step.id!=='welcome'&&step.id!=='done'&&<button type="button" className="text-link ob-skip" disabled={busy} onClick={()=>setI(v=>v+1)}>Skip this step</button>}
   {step.id!=='done'&&<button type="button" className="text-link ob-skip" disabled={busy} onClick={skipAll}>Skip setup for now</button>}
  </section></div>;
}
