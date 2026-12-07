import { useState, useEffect } from 'react';
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const cx=(...a)=>a.filter(Boolean).join(' ');
export const polar=(x,y,r,deg)=>{const a=(deg-90)*Math.PI/180;return [x+r*Math.cos(a),y+r*Math.sin(a)];};
export const arc=(x,y,r,a0,a1)=>{const [x0,y0]=polar(x,y,r,a0),[x1,y1]=polar(x,y,r,a1);return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${Math.abs(a1-a0)>180?1:0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;};
/* local state seeded from a prop, re-seeded when the prop changes, reports changes */
export function useVal(init,onChange){const [v,setV]=useState(init);useEffect(()=>setV(init),[init]);return [v,(n)=>{setV(n);onChange&&onChange(n);}];}
/* signature descriptor: name, one-line description, attribute list, component, demo props */
export const sig=(name,blurb,attrs,Component,demo={})=>({name,blurb,attrs:attrs.split(',').map(s=>s.trim()).filter(Boolean),Component,demo});
