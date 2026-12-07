import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,CheckCircle2,Clock3,GraduationCap,LockKeyhole,Trophy} from 'lucide-react';
import {get,post,localized} from '../lib/api';
import {useApp} from '../context/AppContext';
import SectionHeading from '../components/SectionHeading';

const LETTERS='ABCDE';
function formatClock(seconds) {
  const n=Math.max(0,seconds||0);
  return `${Math.floor(n/60).toString().padStart(2,'0')}:${(n%60).toString().padStart(2,'0')}`;
}
export default function ExamPage(){
  const {state,language,refresh}=useApp();
  const [mode,setMode]=useState('menu');
  const [topic,setTopic]=useState(()=>new URLSearchParams(location.search).get('topic')||'signs');
  const [exam,setExam]=useState(null);
  const examRef=useRef(null);
  const timedOut=useRef(false);
  const [attempts,setAttempts]=useState([]);
  const [history,setHistory]=useState(false);
  const [left,setLeft]=useState(0);
  const [error,setError]=useState('');
  const user=state.user;
  const categories=state.categories||[];

  useEffect(()=>{examRef.current=exam;},[exam]);
  useEffect(()=>{
    let live=true;
    get('/api/exam/attempts').then(d=>live&&setAttempts(d)).catch(()=>{});
    return()=>{live=false;};
  },[]);

  const startMock=async()=>{
    if(!user){setError('Sign in through iAuth to start a mock examination.');return;}
    setError('');
    try{
      const r=await post('/api/exam/mock',{});
      const deadline=Date.parse(r.deadline_at);
      const next={mode:'mock',examId:r.exam_id,questions:r.questions,index:0,answers:[],deadline,
        perQuestion:r.seconds_per_question||30,stage:'play'};
      timedOut.current=false;
      setExam(next);
      setLeft(Math.max(0,Math.ceil((deadline-Date.now())/1000)));
      setMode('play');
    }catch(e){setError(e.message||'Unable to start the mock examination.');}
  };

  const startPractice=async(value=topic)=>{
    if(!user){setError('Sign in through iAuth to start topic practice.');return;}
    setError('');
    try{
      const r=await post('/api/exam/practice',{topic:value});
      if(!r.questions?.length)throw new Error('No questions are available for this topic.');
      setExam({mode:'practice',topic:value,questions:r.questions,index:0,answers:[],stage:'play'});
      setMode('play');
    }catch(e){setError(e.message||'Unable to start practice.');}
  };

  const submitMock=async(current=examRef.current)=>{
    if(!current||current.mode!=='mock'||timedOut.current&&mode!=='play')return;
    timedOut.current=true;
    setMode('scoring');
    setError('');
    const answers=current.questions.map((_,i)=>current.answers[i]===undefined?null:current.answers[i]);
    try{
      const r=await post(`/api/exam/${encodeURIComponent(current.examId)}/submit`,{answers});
      const review=r.review||[];
      const completed={...current,score:r.score,late:r.late,passed:r.passed,
        questions:review.length?review:current.questions,answers:review.length?review.map(q=>q.picked):answers,stage:'done'};
      setExam(completed);
      setMode('done');
      const p={...(state.progress||{})};
      p.mock={...(p.mock||{}),taken:(p.mock?.taken||0)+1,passed:(p.mock?.passed||0)+(r.passed?1:0),best:Math.max(p.mock?.best||0,r.score)};
      p.tq={...(p.tq||{})};
      for(const q of review){const key=q.t||'all',old=p.tq[key]||[0,0];p.tq[key]=[old[0]+(q.correct?1:0),old[1]+1];}
      localStorage.setItem('idrive-v1',JSON.stringify(p));
      window.dispatchEvent(new CustomEvent('idrive:progress',{detail:p}));
      refresh();
      get('/api/exam/attempts').then(setAttempts).catch(()=>{});
    }catch(e){
      timedOut.current=false;
      setError(e.message||'The mock test could not be submitted.');
      setMode('play');
    }
  };

  useEffect(()=>{
    if(mode!=='play'||exam?.mode!=='mock'||!exam.deadline)return;
    const tick=()=>{
      const remain=Math.max(0,Math.ceil((examRef.current?.deadline-Date.now())/1000));
      setLeft(remain);
      if(remain===0&&!timedOut.current)submitMock(examRef.current);
    };
    tick();
    const timer=setInterval(tick,250);
    return()=>clearInterval(timer);
  },[mode,exam?.mode,exam?.deadline]);

  const choose=(index)=>{
    if(!exam)return;
    setExam(old=>{if(!old)return old;const answers=[...old.answers];answers[old.index]=index;return {...old,answers};});
  };
  const nextQuestion=()=>{
    const current=examRef.current;
    if(!current)return;
    if(current.index+1>=current.questions.length){
      if(current.mode==='mock'){submitMock(current);return;}
      const score=current.questions.reduce((sum,q,i)=>sum+(current.answers[i]===q.a?1:0),0);
      setExam({...current,score,stage:'done'});
      setMode('done');
      return;
    }
    const updated={...current,index:current.index+1};
    setExam(updated);
  };
  const exit=()=>{timedOut.current=true;setExam(null);setMode('menu');setError('');};
  const categoriesForPractice=[
    {id:'signs',name:'All road signs'},
    ...categories.map(c=>({id:`sg:${c.id}`,name:c.name})),
    ...(state.topics||[]).map(t=>({id:t.id,name:t.name}))
  ];
  const q=exam?.questions?.[exam.index];

  if(mode==='scoring')return <div className="content-page"><div className="module-loading">Scoring your answers securely…</div></div>;

  if(mode==='menu')return <div className="content-page exam-page">
    <SectionHeading eyebrow="TEST YOUR KNOWLEDGE" title="Learner licence practice" description="Prepare with topic-based practice or a timed mock examination. Review explanations after every attempt."/>
    <div className="exam-overview-grid">
      <article><span className="exam-icon"><GraduationCap/></span><span className="eyebrow">FULL MOCK TEST</span><h2>Simulate the exam</h2><p>Answer a server-generated paper under timed conditions. Your paper is scored and saved by the server.</p><ul><li>Randomised questions</li><li>Server-controlled answer key</li><li>Results and full answer review</li></ul><button className="button-primary" onClick={startMock}>{user?'Start mock test':'Sign in to start'} <ArrowRight size={16}/></button></article>
      <article><span className="exam-icon blue"><CheckCircle2/></span><span className="eyebrow">TOPIC PRACTICE</span><h2>Focus on one topic</h2><p>Practise road signs, traffic rules and driving knowledge one area at a time.</p><select value={topic} onChange={e=>setTopic(e.target.value)}>{categoriesForPractice.map(t=><option value={t.id} key={t.id}>{localized(t.name,language)}</option>)}</select><button className="button-primary" onClick={()=>startPractice(topic)}>{user?'Start topic practice':'Sign in to practise'} <ArrowRight size={16}/></button></article>
    </div>
    {error&&<p className="error-message">{error}</p>}
    {!user&&<p className="auth-note"><LockKeyhole size={15}/> Authentication is managed by iAuth. Sign in to create mock attempts and practise questions.</p>}
    <section className="attempt-history"><div className="attempt-heading"><div><span className="eyebrow">YOUR RECORD</span><h2>Recent attempts</h2></div><button className="button-secondary" onClick={()=>setHistory(v=>!v)}>{history?'Hide':'Show'} history</button></div>{history&&(attempts.length?<div className="attempt-list">{attempts.map(a=><div key={a.id}><span className="attempt-kind">{a.mode==='mock'?'Mock test':'Topic practice'}</span><b>{a.score}/{a.total}</b><span className={a.passed?'passed':'failed'}>{a.mode==='mock'?(a.passed?'Passed':'Not passed'):'Completed'}</span><small>{new Date(a.created_at).toLocaleString()}</small></div>)}</div>:<p>No completed attempts yet.</p>)}</section>
  </div>;

  if(mode==='play'&&exam&&q)return <div className="content-page exam-play">
    <div className="exam-play-head"><button className="button-secondary" onClick={exit}><ArrowLeft size={15}/> Exit</button><div><span className="eyebrow">{exam.mode==='mock'?'MOCK EXAM':'TOPIC PRACTICE'}</span><b>Question {exam.index+1} of {exam.questions.length}</b></div>{exam.mode==='mock'&&<div className={`exam-timer ${left<=60?'urgent':''}`}><Clock3 size={16}/>{formatClock(left)}</div>}</div>
    <div className="exam-progress"><i style={{width:`${(exam.index+1)/exam.questions.length*100}%`}}/></div>
    <section className="exam-question-card"><div className="question-topic">{q.t==='signs'?'Road signs':q.t||'Driving theory'}</div>{q.svg&&<div className="question-sign" dangerouslySetInnerHTML={{__html:q.svg}}/>}<h1>{localized(q.q,language)}</h1>
      <div className="exam-answer-list">{q.o.map((option,j)=><button className={exam.answers[exam.index]===j?'chosen':''} key={j} onClick={()=>choose(j)}><span>{LETTERS[j]}</span>{localized(option,language)}</button>)}</div>
      {exam.mode==='practice'&&exam.answers[exam.index]!==undefined&&<div className={`practice-feedback ${exam.answers[exam.index]===q.a?'correct':'incorrect'}`}><b>{exam.answers[exam.index]===q.a?'Correct answer':'Not quite'}</b><p>{localized(q.r,language)}</p><button className="button-primary" onClick={nextQuestion}>{exam.index===exam.questions.length-1?'See results':'Next question'} <ArrowRight size={15}/></button></div>}
      {exam.mode==='mock'&&<div className="exam-question-footer"><span>{exam.answers.filter(x=>x!==undefined).length} answered</span><div>{exam.index>0&&<button className="button-secondary" onClick={()=>setExam(old=>({...old,index:old.index-1}))}>Previous</button>}<button className="button-secondary" onClick={nextQuestion}>Skip</button><button className="button-primary" onClick={nextQuestion}>{exam.index===exam.questions.length-1?'Submit test':'Next question'} <ArrowRight size={15}/></button></div></div>}
    </section>
  </div>;

  if(mode==='done'&&exam){
    const wrong=exam.questions.map((question,i)=>({question,picked:exam.answers[i],index:i})).filter(x=>x.picked!==x.question.a);
    return <div className="content-page exam-results"><section className="exam-result-hero"><Trophy size={36}/><span className="eyebrow">EXAM RESULTS</span><h1>{exam.score} / {exam.questions.length}</h1><p>{exam.mode==='mock'?(exam.passed?'You passed the mock examination.':'Keep practising and try again.'):'Topic practice completed.'}</p><strong className={exam.passed?'passed':'failed'}>{exam.mode==='mock'?(exam.passed?'PASS':'NOT PASSED'):`${Math.round(exam.score/exam.questions.length*100)}%`}</strong></section>
      <div className="exam-result-summary"><span>{wrong.length} questions to review</span><button className="button-primary" onClick={()=>{setExam(null);setMode('menu');get('/api/exam/attempts').then(setAttempts).catch(()=>{});}}>Back to tests</button></div>
      <div className="exam-review-list">{exam.questions.map((question,i)=><details key={i} className={exam.answers[i]===question.a?'right':'wrong'}><summary><span>{exam.answers[i]===question.a?'✓':'×'}</span><b>{i+1}. {localized(question.q,language)}</b></summary><div><p><b>Your answer:</b> {exam.answers[i]==null?'Skipped':localized(question.o[exam.answers[i]],language)}</p><p><b>Correct answer:</b> {localized(question.o[question.a],language)}</p><p>{localized(question.r,language)}</p></div></details>)}</div>
    </div>;
  }
  return <div className="content-page"><div className="module-loading">Test session unavailable.</div></div>;
}
