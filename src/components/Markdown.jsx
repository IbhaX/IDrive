import {Fragment} from 'react';import {appHref} from '../lib/api';
/* Small safe Markdown renderer for tutor answers: headings, bold/italic/code, lists, tables, [n] citation chips. No raw HTML is ever injected. */
function inline(text,cite,key){
 const out=[];const re=/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[\d{1,2}\])/g;let last=0,m,i=0;
 while((m=re.exec(text))){
  if(m.index>last)out.push(text.slice(last,m.index));
  const t=m[0];
  if(t.startsWith('**'))out.push(<b key={key+'b'+i}>{inline(t.slice(2,-2),cite,key+'b'+i)}</b>);
  else if(t.startsWith('`'))out.push(<code key={key+'c'+i}>{t.slice(1,-1)}</code>);
  else if(t.startsWith('['))out.push(cite(+t.slice(1,-1),key+'r'+i));
  else out.push(<i key={key+'i'+i}>{t.slice(1,-1)}</i>);
  last=m.index+t.length;i++;
 }
 if(last<text.length)out.push(text.slice(last));
 return out;
}
const isRow=l=>/^\s*\|.*\|\s*$/.test(l);const isSep=l=>/^\s*\|[\s:|-]+\|\s*$/.test(l);
const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
export default function Markdown({value,sources=[]}){
 const cite=(n,k)=>{const s=sources.find(x=>x.n===n);return s?<a key={k} className="cite" href={appHref(s.href)} title={typeof s.title==='string'?s.title:undefined}>{n}</a>:<span key={k}>[{n}]</span>;};
 const lines=String(value||'').replace(/\r/g,'').split('\n');const blocks=[];let i=0;
 while(i<lines.length){
  const l=lines[i],t=l.trim();
  if(!t){i++;continue;}
  let m;
  if((m=/^(#{1,4})\s+(.*)$/.exec(t))){blocks.push(<h4 key={i} className={'md-h'+m[1].length}>{inline(m[2],cite,'h'+i)}</h4>);i++;continue;}
  if(isRow(l)&&i+1<lines.length&&isSep(lines[i+1])){
   const head=cells(l);const rows=[];i+=2;while(i<lines.length&&isRow(lines[i])){rows.push(cells(lines[i]));i++;}
   blocks.push(<div className="md-table" key={'t'+i}><table><thead><tr>{head.map((c,j)=><th key={j}>{inline(c,cite,'th'+i+j)}</th>)}</tr></thead><tbody>{rows.map((r,a)=><tr key={a}>{r.map((c,j)=><td key={j}>{inline(c,cite,'td'+a+j)}</td>)}</tr>)}</tbody></table></div>);continue;}
  if(/^[-*•]\s+/.test(t)){const items=[];while(i<lines.length&&/^\s*[-*•]\s+/.test(lines[i])){items.push(lines[i].trim().replace(/^[-*•]\s+/,''));i++;}
   blocks.push(<ul key={'u'+i}>{items.map((x,j)=><li key={j}>{inline(x,cite,'li'+i+j)}</li>)}</ul>);continue;}
  if(/^\d+[.)]\s+/.test(t)){const items=[];while(i<lines.length&&/^\s*\d+[.)]\s+/.test(lines[i])){items.push(lines[i].trim().replace(/^\d+[.)]\s+/,''));i++;}
   blocks.push(<ol key={'o'+i}>{items.map((x,j)=><li key={j}>{inline(x,cite,'ol'+i+j)}</li>)}</ol>);continue;}
  const para=[t];i++;while(i<lines.length&&lines[i].trim()&&!/^(#{1,4}\s|[-*•]\s|\d+[.)]\s|\s*\|)/.test(lines[i].trim())){para.push(lines[i].trim());i++;}
  blocks.push(<p key={'p'+i}>{para.map((x,j)=><Fragment key={j}>{j>0&&<br/>}{inline(x,cite,'p'+i+j)}</Fragment>)}</p>);
 }
 return <div className="instructor-markdown">{blocks}</div>;
}
