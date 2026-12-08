// Dev-only: runs every hazard scenario x answer through the real engine and reports physics/render telemetry.
import {maneuverFor,legsFor} from '../components/HazardScene3D';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function runAudit(scenarios,{maxWrong=99,secs=7,onRow}={}){
  const H=await import('./engine');const rows=[];
  const box=document.createElement('div');box.style.cssText='position:fixed;right:8px;bottom:8px;width:320px;height:180px;z-index:99999;border:2px solid #0f0;background:#000';document.body.appendChild(box);
  for(const sc of scenarios){
    const chs=sc.choices.map((c,i)=>({c,i}));const okc=chs.filter(x=>x.c.ok),wr=chs.filter(x=>!x.c.ok).slice(0,maxWrong);
    for(const {c,i} of [...okc,...wr]){
      const cv=document.createElement('canvas');cv.width=640;cv.height=360;cv.style.cssText='width:100%;height:100%';box.innerHTML='';box.appendChild(cv);
      const state={pos:{},walk:{},brake:{},ego:{y:0},hazard:null,pickHint:false,egoBrake:false,ring:true};
      sc.actors.forEach(a=>{state.pos[a.id]=[a.tx,a.ty,a.rot||0];});
      const brief=Array.isArray(sc.brief)?sc.brief[0]:(sc.brief||'');const base=Number(brief.match(/[0-9]+/)?.[0]||40);
      let api=null,err=null;
      try{api=await H.mount(cv,sc,state,{view:'drive',baseKmh:base,audio:false,audit:true,physics:{speed:0,grip:1,brake:1,mass:1500,react:0,steer:1}});}catch(e){err=String(e);}
      if(!api){rows.push({id:sc.id,choice:i,ok:c.ok,err:err||'mount failed'});onRow&&onRow(rows[rows.length-1]);continue;}
      await sleep(900);
      api.phase('result');state.egoBrake=!!c.ok;state.hazard=sc.hazard;
      const man=maneuverFor(c.t,!!c.ok);api.outcome(man);
      const t0=performance.now();
      const legs=legsFor(sc);
      let go=true,sim=0,lastN=performance.now();const run=now=>{if(!go)return;const dtr=Math.max(0,(now-lastN)/1000);lastN=now;sim+=dtr*(state.ts||1);const dt=sim;legs.forEach(({a,T})=>{const k=Math.min(1,dt/T);state.pos[a.id]=[a.tx+(a.then[0]-a.tx)*k,a.ty+(a.then[1]-a.ty)*k,a.rot||0];});requestAnimationFrame(run);};requestAnimationFrame(run);
      const t1=performance.now();while(performance.now()-t1<secs*1000){await sleep(250);if(api.tel.done)break;}
      await sleep(400);const T=api.tel;go=false;
      const row={id:sc.id,choice:i,ok:!!c.ok,man:man.safe?'safe':`st${man.steer} b${man.brake}`,hit:T.hit,impacts:T.impacts,done:T.done,egoV:+T.egoV.toFixed(1),maxY:+T.maxY.toFixed(2),maxV:+T.maxV.toFixed(1),maxAcc:+T.maxAcc.toFixed(1),pen:T.pen,gap:+(T.gap<1e8?T.gap:99).toFixed(1),nan:T.nan,off:T.off,maxDt:Math.round(T.maxDt),frames:T.frames,health:T.health.filter(h=>h.surv<1||h.kmh).map(h=>`${h.name}:${h.surv}`).join(' ')};
      rows.push(row);onRow&&onRow(row);
      try{api.destroy();}catch(e){}
    }
  }
  box.remove();return rows;
}
