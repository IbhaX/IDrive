import cat from './labtext.json';
const IDX={en:0,ml:1,both:1,ta:2,'ta-en':2,hi:3,'hi-en':3,kn:4,'kn-en':4,te:5,'te-en':5};
const BI=['both','ta-en','hi-en','kn-en','te-en'];
let LANG='en';
export const setLang=l=>{LANG=l||'en';};
export function lt(key,args=[]){
  const e=cat[key];if(!e)return key;
  const i=IDX[LANG]??0;const loc=e[i]||e[0];
  const fill=s=>s.replace(/\{(\d+)\}/g,(_,n)=>String(args[+n]??''));
  const t=fill(loc);
  return BI.includes(LANG)&&loc!==e[0]?t+'\n'+fill(e[0]):t;
}
