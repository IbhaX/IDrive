import {useRef,useState} from 'react';
import {Camera,Trash2} from 'lucide-react';
import Avatar from './Avatar';
import {imageToAvatar} from '../lib/profile';
export default function AvatarPicker({user,profile,onChange,size=96}){
 const ref=useRef(null);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);
 const pick=async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;setErr('');setBusy(true);try{await onChange(await imageToAvatar(f));}catch(x){setErr(x.message||'Could not use that picture.');}finally{setBusy(false);}};
 return <div className="avatar-picker"><Avatar user={user} profile={profile} size={size}/>
  <div className="avatar-actions"><input ref={ref} type="file" accept="image/*" hidden onChange={pick}/>
   <button type="button" className="button-secondary" disabled={busy} onClick={()=>ref.current?.click()}><Camera size={15}/> {profile?.avatar?'Change photo':'Add photo'}</button>
   {profile?.avatar&&<button type="button" className="text-link" disabled={busy} onClick={()=>onChange('')}><Trash2 size={13}/> Remove</button>}
   {err&&<small className="error-message">{err}</small>}</div></div>;
}
