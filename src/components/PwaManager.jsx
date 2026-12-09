import {useEffect,useState} from 'react';import {useApp} from '../context/AppContext';
import {Check,Download,Smartphone,Wifi,WifiOff,X} from 'lucide-react';

export default function PwaManager(){
 const {state,ready:appReady}=useApp();const signedIn=!!state.user;
 const [installEvent,setInstallEvent]=useState(null);
 const [help,setHelp]=useState(false);
 const [installed,setInstalled]=useState(false);
 const [offline,setOffline]=useState(!navigator.onLine);
 const [pack,setPack]=useState({saved:0,total:0,running:false,ready:false,models:false});
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
 useEffect(()=>{
  let live=true;
  const install=e=>{e.preventDefault();setInstallEvent(e);};
  const appInstalled=()=>{setInstalled(true);setInstallEvent(null);navigator.serviceWorker?.ready.then(r=>r.active?.postMessage('offline-sync')).catch(()=>{});};
  const online=()=>setOffline(false), off=()=>setOffline(true);
  window.addEventListener('beforeinstallprompt',install);
  window.addEventListener('appinstalled',appInstalled);
  window.addEventListener('online',online);window.addEventListener('offline',off);
  if('serviceWorker' in navigator){
   navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(async()=>{
    if(!live)return;
    const registration=await navigator.serviceWorker.ready;
    try{await navigator.storage?.persist?.();}catch{}
   }).catch(()=>{});
   const message=e=>{
    const d=e.data||{};
    if(d.type==='offline-progress')setPack(p=>({...p,saved:d.done,total:d.total,running:true}));
    if(d.type==='offline-ready')setPack({saved:d.saved,total:d.total,running:false,ready:true,models:!!d.models});
    if(d.type==='offline-state')setPack({saved:d.state?.saved||0,total:d.state?.total||0,running:!!d.running,ready:!!d.state?.saved,models:!!d.state?.models});
    if(d.type==='offline-failed')setPack(p=>({...p,running:false}));
   };
   navigator.serviceWorker.addEventListener('message',message);
   window.__idrivePwaCleanup=()=>navigator.serviceWorker.removeEventListener('message',message);
  }
  return()=>{live=false;window.removeEventListener('beforeinstallprompt',install);window.removeEventListener('appinstalled',appInstalled);window.removeEventListener('online',online);window.removeEventListener('offline',off);window.__idrivePwaCleanup?.();};
 },[]);
 useEffect(()=>{if(!appReady||!('serviceWorker' in navigator))return;const ask=()=>navigator.serviceWorker.ready.then(r=>r.active?.postMessage({type:'offline-state',models:signedIn})).catch(()=>{});ask();navigator.serviceWorker.addEventListener('controllerchange',ask);return()=>navigator.serviceWorker.removeEventListener('controllerchange',ask);},[appReady,signedIn]);
 const complete=pack.ready&&pack.models;
 const install=async()=>{
  if(installEvent){installEvent.prompt();try{await installEvent.userChoice;}catch{}setInstallEvent(null);}
  else setHelp(true);
 };
 if(installed)return <div className="pwa-status" aria-live="polite"><Smartphone size={14}/> Installed</div>;
 return <>
  {(installEvent||ios)&&<button className="pwa-install-fab" onClick={install}><Download size={15}/> Install iDrive</button>}
  <div className={`pwa-offline-status ${offline?'offline':pack.running||!complete?'saving':'ready'}`} role="status" aria-live="polite" title={complete?`${pack.saved} learning resources saved on this device`:offline?'No connection':'Saving iDrive to this device…'}><span>{offline?<WifiOff size={13}/>:pack.running||!complete?<Wifi size={13}/>:<Check size={13}/>}</span>{offline?(complete?'Offline · all saved':'Offline'):pack.running||!complete?`Saving for offline${pack.total?` ${Math.min(99,Math.round(pack.saved/pack.total*100))}%`:'…'}`:'Offline ready'}</div>
  {help&&<div className="pwa-help-overlay" onMouseDown={e=>e.target===e.currentTarget&&setHelp(false)}><section className="pwa-help-card"><button className="detail-close" onClick={()=>setHelp(false)} aria-label="Close"><X size={16}/></button><span className="pwa-help-icon"><Smartphone size={25}/></span><span className="eyebrow">INSTALL THE LEARNING APP</span><h2>Add iDrive to your home screen</h2>{ios?<ol><li>Tap the Share button in Safari.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Confirm by tapping <b>Add</b>.</li></ol>:<ol><li>Open your browser menu.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm the installation prompt.</li></ol>}<p>Lessons and reference material can be saved for offline study.</p><button className="button-primary" onClick={()=>setHelp(false)}>Got it</button></section></div>}
 </>;
}
