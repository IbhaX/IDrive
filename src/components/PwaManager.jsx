import {useEffect,useState} from 'react';
import {Download,Smartphone,Wifi,WifiOff,X} from 'lucide-react';

export default function PwaManager(){
 const [installEvent,setInstallEvent]=useState(null);
 const [help,setHelp]=useState(false);
 const [installed,setInstalled]=useState(false);
 const [offline,setOffline]=useState(!navigator.onLine);
 const [pack,setPack]=useState({saved:0,total:0,running:false,ready:false});
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
 useEffect(()=>{
  let live=true;
  const install=e=>{e.preventDefault();setInstallEvent(e);};
  const appInstalled=()=>{setInstalled(true);setInstallEvent(null);};
  const online=()=>setOffline(false), off=()=>setOffline(true);
  window.addEventListener('beforeinstallprompt',install);
  window.addEventListener('appinstalled',appInstalled);
  window.addEventListener('online',online);window.addEventListener('offline',off);
  if('serviceWorker' in navigator){
   navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(async()=>{
    if(!live)return;
    const registration=await navigator.serviceWorker.ready;
    registration.active?.postMessage('offline-state');
   }).catch(()=>{});
   const message=e=>{
    const d=e.data||{};
    if(d.type==='offline-progress')setPack(p=>({...p,saved:d.done,total:d.total,running:true}));
    if(d.type==='offline-ready')setPack({saved:d.saved,total:d.total,running:false,ready:true});
    if(d.type==='offline-state')setPack({saved:d.state?.saved||0,total:d.state?.total||0,running:!!d.running,ready:!!d.state?.saved});
    if(d.type==='offline-failed')setPack(p=>({...p,running:false}));
   };
   navigator.serviceWorker.addEventListener('message',message);
   window.__idrivePwaCleanup=()=>navigator.serviceWorker.removeEventListener('message',message);
  }
  return()=>{live=false;window.removeEventListener('beforeinstallprompt',install);window.removeEventListener('appinstalled',appInstalled);window.removeEventListener('online',online);window.removeEventListener('offline',off);window.__idrivePwaCleanup?.();};
 },[]);
 const install=async()=>{
  if(installEvent){installEvent.prompt();try{await installEvent.userChoice;}catch{}setInstallEvent(null);}
  else setHelp(true);
 };
 if(installed)return <div className="pwa-status" aria-live="polite"><Smartphone size={14}/> Installed</div>;
 return <>
  {(installEvent||ios)&&<button className="pwa-install-fab" onClick={install}><Download size={15}/> Install iDrive</button>}
  <div className={`pwa-offline-status ${offline?'offline':''}`} title={pack.ready?`${pack.saved} learning resources saved offline`:offline?'Offline mode':'Online'}><span>{offline?<WifiOff size={13}/>:<Wifi size={13}/>}</span>{offline?'Offline':pack.running?'Saving offline content…':pack.ready?'Offline ready':'Online'}</div>
  {help&&<div className="pwa-help-overlay" onMouseDown={e=>e.target===e.currentTarget&&setHelp(false)}><section className="pwa-help-card"><button className="detail-close" onClick={()=>setHelp(false)} aria-label="Close"><X size={16}/></button><span className="pwa-help-icon"><Smartphone size={25}/></span><span className="eyebrow">INSTALL THE LEARNING APP</span><h2>Add iDrive to your home screen</h2>{ios?<ol><li>Tap the Share button in Safari.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Confirm by tapping <b>Add</b>.</li></ol>:<ol><li>Open your browser menu.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm the installation prompt.</li></ol>}<p>Lessons and reference material can be saved for offline study.</p><button className="button-primary" onClick={()=>setHelp(false)}>Got it</button></section></div>}
 </>;
}
