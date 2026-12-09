export const BLOOD_GROUPS=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
export const STATES=['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'];
export const EMPTY_PROFILE={full_name:'',dob:'',gender:'',phone:'',city:'',state:'',blood_group:'',emergency_name:'',emergency_phone:'',learner_status:'',licence_goal:'',llr_number:'',experience:'',exam_date:'',study_minutes:0};
const opt=(...pairs)=>pairs.map(([v,l])=>({v,l}));
export const GROUPS={
 basics:{title:'About you',blurb:'Basic details so your learner profile and certificates carry the right name.',fields:[
  {k:'full_name',label:'Full name',type:'text',ph:'As on your ID',auto:'name'},
  {k:'dob',label:'Date of birth',type:'date',hint:'You must be 16 for a gearless two-wheeler and 18 for a car licence in India.'},
  {k:'gender',label:'Gender',type:'chips',options:opt(['female','Female'],['male','Male'],['other','Other'],['undisclosed','Prefer not to say'])},
  {k:'phone',label:'Mobile number',type:'tel',ph:'+91 98765 43210',auto:'tel'},
  {k:'city',label:'City or town',type:'text',auto:'address-level2'},
  {k:'state',label:'State',type:'select',options:STATES.map(s=>({v:s,l:s}))}]},
 health:{title:'Blood group and emergency contact',blurb:'Useful in a real emergency. Only you can see this; it is never shown to other learners.',fields:[
  {k:'blood_group',label:'Blood group',type:'chips',options:[...BLOOD_GROUPS.map(b=>({v:b,l:b})),{v:'unknown',l:"Don't know"}]},
  {k:'emergency_name',label:'Emergency contact name',type:'text',auto:'off'},
  {k:'emergency_phone',label:'Emergency contact phone',type:'tel',ph:'+91 98765 43210',auto:'off'}]},
 driving:{title:'Your driving background',blurb:'So lessons and test practice can start at the right level.',fields:[
  {k:'learner_status',label:'Where are you now?',type:'chips',options:opt(['not_started','Just starting'],['learning','Preparing for LLR'],['has_llr','Have an LLR'],['has_dl','Have a driving licence'])},
  {k:'licence_goal',label:'Licence you want',type:'chips',options:opt(['two_wheeler','Two-wheeler'],['car','Car'],['two_wheeler_car','Both'],['commercial','Commercial'])},
  {k:'experience',label:'Driving experience',type:'chips',options:opt(['none','None yet'],['under_1y','Under 1 year'],['1_3y','1 to 3 years'],['over_3y','Over 3 years'])},
  {k:'llr_number',label:'LLR number (optional)',type:'text',ph:'e.g. KL/0420260001234',auto:'off'}]},
 goals:{title:'Your learning goals',blurb:'We use this to pace your lessons and reminders.',fields:[
  {k:'exam_date',label:'Target test date (optional)',type:'date'},
  {k:'study_minutes',label:'Daily study time',type:'chips',num:true,options:[{v:15,l:'15 min'},{v:30,l:'30 min'},{v:60,l:'1 hour'},{v:120,l:'2 hours'}]}]}
};
/* Centre-crop to a square and shrink so the stored picture stays a few tens of KB. */
export function imageToAvatar(file,size=256){
 return new Promise((resolve,reject)=>{
  if(!file||!/^image\//.test(file.type))return reject(new Error('Choose an image file.'));
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{try{const s=Math.min(img.naturalWidth,img.naturalHeight),c=document.createElement('canvas');c.width=c.height=size;
   c.getContext('2d').drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,size,size);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',.85));}catch(e){reject(e);}};
  img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('That image could not be read.'));};img.src=url;});
}
export function profileCompletion(d){const keys=['full_name','dob','gender','phone','city','state','blood_group','emergency_name','emergency_phone','learner_status','licence_goal','experience','study_minutes'];const n=keys.filter(k=>d?.[k]).length;return Math.round(n/keys.length*100);}
