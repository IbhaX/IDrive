import {GROUPS} from '../lib/profile';
import DateField from './DateField';
export function Field({f,value,onChange}){
 const id='pf-'+f.k;
 return <div className="pf-field"><label htmlFor={id} className="pf-label">{f.label}</label>
  {f.type==='chips'?<div className="pf-chips" role="group" aria-label={f.label}>{f.options.map(o=><button type="button" key={String(o.v)} className={value===o.v?'on':''} aria-pressed={value===o.v} onClick={()=>onChange(value===o.v?(f.num?0:''):o.v)}>{o.l}</button>)}</div>
  :f.type==='select'?<select id={id} value={value||''} onChange={e=>onChange(e.target.value)}><option value="">Select…</option>{f.options.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}</select>
  :f.type==='date'?<DateField id={id} value={value} onChange={onChange} mode={f.k==='dob'?'past':'future'} label={f.label}/>
  :<input id={id} type={f.type} value={value||''} placeholder={f.ph||''} autoComplete={f.auto||'off'} inputMode={f.type==='tel'?'tel':undefined} onChange={e=>onChange(e.target.value)}/>}
  {f.hint&&<small className="pf-hint">{f.hint}</small>}</div>;
}
export default function ProfileFields({group,data,setData}){
 const g=GROUPS[group];
 return <div className="pf-group"><div className="pf-head"><h3>{g.title}</h3><p>{g.blurb}</p></div>{g.fields.map(f=><Field key={f.k} f={f} value={data[f.k]} onChange={v=>setData(d=>({...d,[f.k]:v}))}/>)}</div>;
}
