export default function Avatar({user,profile,size=36,className=''}){
 const initial=(user?.name||user?.email||'U').slice(0,1).toUpperCase();
 const st={width:size,height:size,fontSize:Math.round(size*.44)};
 return profile?.avatar?<img className={`avatar-img ${className}`} src={profile.avatar} alt="" style={st}/>:<span className={`avatar-initial ${className}`} style={st}>{initial}</span>;
}
