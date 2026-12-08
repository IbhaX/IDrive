import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Clock3, GraduationCap, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localized } from '../lib/api';
import SectionHeading from '../components/SectionHeading';
import ProgressRing from '../components/ProgressRing';

export default function CurriculumPage(){
 const {state,language}=useApp();const [filter,setFilter]=useState('All');const [query,setQuery]=useState('');const modules=state.outline?.modules||[];const progress=state.progress||{};
 const rows=useMemo(()=>modules.filter(m=>(filter==='All'||m.level===filter)&&(`${[].concat(m.title||'').join(' ')} ${[].concat(m.summary||'').join(' ')} ${m.level}`.toLowerCase().includes(query.toLowerCase()))),[modules,filter,query]);
 const total=state.outline?.lessonOrder?.length||0;const done=(state.outline?.lessonOrder||[]).filter(id=>progress.les?.[id]?.d).length;
 return <div className="content-page"><SectionHeading eyebrow="YOUR LEARNING PATH" title="Driving curriculum" description="A structured learning path from road basics to vehicle knowledge, safe driving judgement and learner-licence preparation."/>
  <div className="curriculum-summary"><div className="curriculum-summary-ring"><ProgressRing value={total?Math.round(done/total*100):0} size={76}/></div><div><span className="card-label">OVERALL PROGRESS</span><strong>{done} of {total} lessons completed</strong><p>Each module builds on the knowledge from the one before it.</p></div><div className="curriculum-summary-stat"><b>{modules.length}</b><span>modules</span></div></div>
  <div className="curriculum-tools"><label className="curriculum-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a module…"/></label><div className="filter-pills">{['All','beginner','foundation','intermediate','advanced'].map(f=><button key={f} className={filter===f?'selected':''} onClick={()=>setFilter(f)}>{f==='All'?'All levels':f[0].toUpperCase()+f.slice(1)}</button>)}</div></div>
  <div className="curriculum-module-list">{rows.map((m,i)=>{const ids=m.chapters?.flatMap(c=>c.items||[]).filter(x=>x.type==='lesson').map(x=>x.id)||[];const completed=ids.filter(id=>progress.les?.[id]?.d).length;const pct=ids.length?Math.round(completed/ids.length*100):0;return <a href={`/course/${m.id}`} className="curriculum-module" key={m.id}><div className="curriculum-module-index">{String(m.n||i+1).padStart(2,'0')}</div><div className="curriculum-module-main"><div className="module-level">{m.level||'FOUNDATION'} <span>{m.chapters?.length||0} chapters</span></div><h3>{localized(m.title,language)}</h3><p>{localized(m.summary,language)}</p><div className="curriculum-module-bottom"><span><BookOpen size={14}/>{ids.length} lessons</span><span><Clock3 size={14}/>{m.minutes||0} min</span><span><CheckCircle2 size={14}/>{completed} completed</span></div></div><div className="curriculum-module-progress"><ProgressRing value={pct} size={56}/><span>{pct}%</span></div><ChevronRight size={19}/></a>})}{!rows.length&&<div className="module-loading">No modules match that search.</div>}</div>
 </div>;
}
