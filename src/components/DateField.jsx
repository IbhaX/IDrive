import {useEffect,useRef,useState} from 'react';
import {CalendarDays,X} from 'lucide-react';
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const pad=n=>String(n).padStart(2,'0');
const dim=(y,m)=>new Date(y||2000,m,0).getDate();
const parse=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?{y:+m[1],m:+m[2],d:+m[3]}:{y:0,m:0,d:0};};
function Col({title,items,sel,onPick}){
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current?.querySelector('.on');if(el&&ref.current)ref.current.scrollTop=el.offsetTop-ref.current.clientHeight/2+el.clientHeight/2;},[]);
 return <div className="df-col"><span className="df-col-title">{title}</span><div className="df-list" ref={ref} role="listbox" aria-label={title}>{items.map(it=><button type="button" key={it.v} role="option" aria-selected={sel===it.v} className={sel===it.v?'on':''} onClick={()=>onPick(it.v)}>{it.l}</button>)}</div></div>;
}
/* Fully custom date picker (day / month / year lists) - no native browser calendar. mode: 'past' for birth dates, 'future' for target dates. */
export default function DateField({id,value,onChange,mode='past',label}){
 const [open,setOpen]=useState(false);const [p,setP]=useState(parse(value));const root=useRef(null);
 const now=new Date().getFullYear();
 const years=mode==='past'?Array.from({length:86},(_,i)=>now-14-i):Array.from({length:4},(_,i)=>now+i);
 useEffect(()=>{setP(parse(value));},[value]);
 useEffect(()=>{if(!open)return;const h=e=>{if(root.current&&!root.current.contains(e.target))setOpen(false);};const k=e=>{if(e.key==='Escape')setOpen(false);};document.addEventListener('mousedown',h);document.addEventListener('keydown',k);return()=>{document.removeEventListener('mousedown',h);document.removeEventListener('keydown',k);};},[open]);
 const commit=n=>{setP(n);if(n.y&&n.m&&n.d){const d=Math.min(n.d,dim(n.y,n.m));onChange(`${n.y}-${pad(n.m)}-${pad(d)}`);}};
 const pick=(k,v)=>commit({...p,[k]:v});
 const shown=p.y&&p.m&&p.d?`${p.d} ${MONTHS[p.m-1]} ${p.y}`:'';
 const days=Array.from({length:dim(p.y,p.m||1)},(_,i)=>({v:i+1,l:String(i+1)}));
 return <div className="df" ref={root}>
  <button type="button" id={id} className="df-btn" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(o=>!o)}><CalendarDays size={16}/><span className={shown?'':'ph'}>{shown||'Select date'}</span>{shown&&<i role="button" tabIndex={0} aria-label="Clear date" className="df-clear" onClick={e=>{e.stopPropagation();setP({y:0,m:0,d:0});onChange('');}} onKeyDown={e=>{if(e.key==='Enter'){e.stopPropagation();setP({y:0,m:0,d:0});onChange('');}}}><X size={14}/></i>}</button>
  {open&&<div className="df-pop" role="dialog" aria-label={label||'Choose date'}>
   <div className="df-cols"><Col title="Day" items={days} sel={p.d} onPick={v=>pick('d',v)}/><Col title="Month" items={MONTHS.map((l,i)=>({v:i+1,l}))} sel={p.m} onPick={v=>pick('m',v)}/><Col title="Year" items={years.map(y=>({v:y,l:String(y)}))} sel={p.y} onPick={v=>pick('y',v)}/></div>
   <div className="df-foot"><small>{shown||'Pick day, month and year'}</small><button type="button" className="button-primary" onClick={()=>setOpen(false)}>Done</button></div></div>}
 </div>;
}
