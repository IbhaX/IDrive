const inflight=new Map();
export class ApiError extends Error{constructor(message,status,data){super(message);this.status=status;this.data=data;}}
export async function api(path,{method='GET',body,signal,cache='default',headers={}}={}){
 const key=method==='GET'?path:null;
 if(key&&inflight.has(key))return inflight.get(key);
 const task=(async()=>{
  const token=localStorage.getItem('idrive-auth')||'';
  const response=await fetch(path,{method,cache,signal,credentials:'same-origin',headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`} : {}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
  if(response.status===204)return null;
  let data;try{data=await response.json();}catch{data=await response.text();}
  if(!response.ok)throw new ApiError(typeof data==='object'?(m=>typeof m==='string'?m:Array.isArray(m)?(m[0]?.msg||'Please check what you entered and try again.'):response.statusText)(data.detail?.detail||data.detail||data.message||response.statusText):response.statusText,response.status,data);
  return data;
 })();
 if(key)inflight.set(key,task);
 try{return await task;}finally{if(key)inflight.delete(key);}
}
export const get=(p,o)=>api(p,o);export const post=(p,b,o={})=>api(p,{...o,method:'POST',body:b});export const put=(p,b,o={})=>api(p,{...o,method:'PUT',body:b});export const patch=(p,b,o={})=>api(p,{...o,method:'PATCH',body:b});export const del=(p,o={})=>api(p,{...o,method:'DELETE'});
export const SUPPORTED_LANGUAGES=['en','ml','ta','both','ta-en','hi','hi-en','kn','kn-en','te','te-en'];
export const LANGUAGE_OPTIONS=[['en','English'],['ml','മലയാളം'],['ta','தமிழ்'],['both','English + മലയാളം'],['ta-en','English + தமிழ்'],['hi','हिन्दी'],['hi-en','English + हिन्दी'],['kn','ಕನ್ನಡ'],['kn-en','English + ಕನ್ನಡ'],['te','తెలుగు'],['te-en','English + తెలుగు']];
export function localized(value,lang='en'){
 if(value==null)return '';
 if(!Array.isArray(value))return String(value);
 const index={en:0,ml:1,both:1,ta:2,'ta-en':2,hi:3,'hi-en':3,kn:4,'kn-en':4,te:5,'te-en':5}[lang]??0;
 const local=value[index]||value[0]||'';
 return ['both','ta-en','hi-en','kn-en','te-en'].includes(lang)&&local!==value[0]?`${local}\n${value[0]}`:local;
}
export function route(path){const u=new URL(path,location.origin);history.pushState({},'',u);window.dispatchEvent(new PopStateEvent('popstate'));window.scrollTo({top:0,behavior:'instant'});}

/* Reference hrefs from the API are hash-style (#lesson/x); the SPA router uses real paths (/lesson/x). */
export const appHref=h=>typeof h==='string'&&h.startsWith('#')?'/'+h.slice(1):h;
