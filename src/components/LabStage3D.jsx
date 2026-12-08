import {useEffect,useRef,useState} from 'react';
export default function LabStage3D({lab,values,runKey,fallback,nohud}){
  const ref=useRef(null),api=useRef(null),vals=useRef(values);const [info,setInfo]=useState(null);const [err,setErr]=useState(false);const [ready,setReady]=useState(false);const [open,setOpen]=useState(false);
  vals.current=values;
  useEffect(()=>{let dead=false,a=null;setReady(false);setErr(false);
    import('../hazard3d/labstage').then(async m=>{if(dead)return;a=await m.mountLab(ref.current,{lab,values:{...vals.current},onFrame:setInfo});if(dead){a.destroy();return;}api.current=a;setReady(true);}).catch(e=>{console.warn('lab stage',e);if(!dead)setErr(true);});
    return()=>{dead=true;api.current=null;a?.destroy();};
  },[lab]);
  useEffect(()=>{api.current?.setValues({...values});},[values]);
  useEffect(()=>{if(runKey)api.current?.run({...vals.current});},[runKey]);
  if(err)return fallback||null;
  const brake=info&&info.plan;
  return <div className="lab-stage" aria-label="3D simulation">
    <canvas ref={ref}/>
    {!ready&&<div className="lab-stage-loading"><span className="three-spinner"/>Preparing studio…</div>}
    {ready&&info&&!nohud&&lab!=='hotcar'&&lab!=='economy'&&<div className="lab-stage-hud"><div><b>{info.speed}</b><small>km/h</small></div>{brake&&info.phase!=='idle'&&<div><b>{info.dist.toFixed(1)}</b><small>m travelled</small></div>}</div>}
    {ready&&info?.info&&<div className={'lab-stage-banner'+(open?' open':'')} onClick={()=>setOpen(o=>!o)} style={{whiteSpace:'pre-line'}}>{info.info}</div>}
  </div>;
}
