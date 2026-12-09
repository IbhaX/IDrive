import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import Brand from './Brand';
import Avatar from './Avatar';
import { useApp } from '../context/AppContext';
import {uiText} from '../lib/i18n';
import {LANGUAGE_OPTIONS} from '../lib/api';

const nav=[['home','Home','Home','tHome'],['course','Learn','BookOpen','tCourse'],['learn','Signs','ShieldCheck','tSigns'],['vehicle','Vehicle','CarFront','tVehicle'],['science','Science','Activity','tScience'],['hazard','Hazards','Target','tHazard'],['games','Games','Play','tGames'],['exam','Tests','ClipboardCheck','tTests'],['ask','Instructor','CircleHelp','tAsk'],['progress','Progress','Trophy','tProg']];
export default function Topbar(){
 const {language,setLanguage,theme,setTheme,state,signIn,signOut}=useApp();
 const t=(key,fallback)=>uiText(state.ui,key,language,fallback);const [menu,setMenu]=useState(false);const [more,setMore]=useState(false);
 const [fs,setFs]=useState(()=>!!document.fullscreenElement);const canFs=typeof document!=='undefined'&&!!document.fullscreenEnabled;
 useEffect(()=>{const h=()=>setFs(!!document.fullscreenElement);document.addEventListener('fullscreenchange',h);return()=>document.removeEventListener('fullscreenchange',h);},[]);
 const toggleFs=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'});}catch{}};
 const navRef=useRef(null);const widths=useRef([]);const [fit,setFit]=useState(nav.length);const bucket=useRef(-1);
 useLayoutEffect(()=>{widths.current=[];setFit(nav.length);},[language]);
 useLayoutEffect(()=>{
  const el=navRef.current;if(!el)return;
  const calc=()=>{
   const b=[1260,980,900,700].filter(x=>window.innerWidth>x).length;
   if(b!==bucket.current){bucket.current=b;if(widths.current.length){widths.current=[];if(fit!==nav.length){setFit(nav.length);return;}}}
   const links=[...el.querySelectorAll('a[data-nav]')];
   if(links.length===nav.length&&!widths.current.length)widths.current=links.map(a=>a.offsetWidth);
   const w=widths.current;if(w.length!==nav.length)return;
   const gap=parseFloat(getComputedStyle(el).columnGap)||0,avail=el.clientWidth;
   let total=0,all=0;for(let i=0;i<w.length;i++){total+=w[i]+(i?gap:0);if(total<=avail)all=i+1;else break;}
   if(all===nav.length){setFit(nav.length);return;}
   let t=0,c=0;for(let i=0;i<w.length;i++){t+=w[i]+(i?gap:0);if(t<=avail)c=i+1;else break;}
   setFit(Math.max(2,c));
  };
  calc();const ro=new ResizeObserver(calc);ro.observe(el);window.addEventListener('resize',calc);
  return()=>{ro.disconnect();window.removeEventListener('resize',calc);};
 },[language,fit]);
 const hidden=nav.slice(fit);
 const active=location.pathname.split('/').filter(Boolean)[0]||'home';
 const current=nav.some(n=>n[0]===active)?active:(['lesson','theory','quiz','cards','glossary'].includes(active)?'course':(['limits','sign'].includes(active)?'learn':'home'));
 return <header className="topbar">
  <div className="topbar-main"><Brand/>
   <nav className="desktop-nav" aria-label="Main navigation" ref={navRef}>{nav.slice(0,fit).map(([id,label,ico,key])=><a data-nav key={id} href={id==='home'?'/':`/${id}`} className={current===id?'active':''}><Icon name={ico}/><span>{t(key,label)}</span></a>)}</nav>
   <div className="top-controls">
    <a href="/search" className="icon-button top-search" aria-label={t('searchAll','Search everything')} title={t('searchAll','Search everything')}><Icon name="Search"/></a>
    <label className="language-picker"><Icon name="Globe2"/><select aria-label="Select language" value={language} onChange={e=>setLanguage(e.target.value)}>{LANGUAGE_OPTIONS.map(([code,name])=><option value={code} key={code}>{name}</option>)}</select><Icon name="ChevronDown" className="select-chevron"/></label>
    {canFs&&<button className="icon-button fs-toggle" onClick={toggleFs} aria-label={fs?'Exit full screen':'Full screen'} title={fs?'Exit full screen':'Full screen'}><Icon name={fs?'Minimize2':'Maximize2'}/></button>}
    <button id="themeBtn" className="icon-button" onClick={setTheme} aria-label="Appearance: theme and background" title="Appearance"><Icon name={theme==='light'?'Moon':'Sun'}/></button>
    {state.user?<a className="user-pill" href="/account" title="Account"><Avatar user={state.user} profile={state.profile} size={23}/><b>{state.user.name||state.user.email}</b></a>:<button className="signin-button" onClick={signIn}><Icon name="LogIn"/> {t('signIn','Sign in')}</button>}
    <button className="icon-button mobile-menu" onClick={()=>setMenu(v=>!v)} aria-label="Toggle navigation">{menu?<Icon name="X"/>:<Icon name="Menu"/>}</button>
   </div>
    <div className="more-anchor"><button className={`icon-button more-toggle ${more?'active':''}`} onClick={()=>setMore(v=>!v)} aria-label="More sections" aria-expanded={more} title="More"><Icon name="MoreHorizontal"/></button>{more&&<div className="more-popover">{[...hidden.map(([id,label,ico,key])=>[id==='home'?'/':`/${id}`,ico,t(key,label)]),['/theory','BookOpenText','Driving theory'],['/limits','Gauge','Speed limits'],['/cards','BookMarked','Sign flashcards'],['/search','Search','Search library'],['/install','Download','Install iDrive'],['/account','UserRound','Account'],...(state.isAdmin?[['/admin','ShieldCheck','Administration']]:[])].map(([href,icon,label])=><a href={href} key={href} onClick={()=>setMore(false)}><Icon name={icon}/>{label}<Icon name="ChevronRight" className="more-arrow"/></a>)}</div>}</div>
  </div>
  {menu&&<nav className="mobile-menu-panel">{state.user?<a className="menu-profile" href="/account" onClick={()=>setMenu(false)}><Avatar className="menu-avatar" user={state.user} profile={state.profile} size={36}/><span className="menu-profile-text"><b>{state.user.name||state.user.email}</b><small>{state.user.email&&state.user.name?state.user.email:'Account settings'}</small></span><Icon name="ChevronRight"/></a>:<button className="signin-button menu-signin" onClick={()=>{setMenu(false);signIn();}}><Icon name="LogIn"/> {t('signIn','Sign in')}</button>}{nav.map(([id,label,ico,key])=><a key={id} href={id==='home'?'/':`/${id}`} onClick={()=>setMenu(false)}><Icon name={ico}/>{t(key,label)}</a>)}{[['/theory','BookOpenText','Driving theory'],['/limits','Gauge','Speed limits'],['/cards','BookMarked','Sign flashcards'],['/install','Download','Install iDrive'],...(state.isAdmin?[['/admin','ShieldCheck','Administration']]:[])].map(([href,icon,label])=><a href={href} key={href} onClick={()=>setMenu(false)}><Icon name={icon}/>{label}</a>)}<a href="/search" onClick={()=>setMenu(false)}><Icon name="Search"/>{t('search','Search')}</a></nav>}
 </header>
}
