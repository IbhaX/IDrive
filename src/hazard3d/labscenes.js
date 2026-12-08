// Road-based lab scenes (each animated with simple but physically grounded models)
import * as THREE from 'three';
import {buildTruck,buildCycle,buildBike} from './vehicles';
const G=9.81,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=x=>x*x*(3-2*x);
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const SCENE_LABS={following:'follow',gap:'follow',overtaking:'overtake',trafficwave:'wave',traveltime:'trip',evrange:'trip',economy:'trip',drag:'trip',coasting:'trip',regen:'trip',idling:'trip',aquaplaning:'aqua',speedbump:'bump',hillstart:'hill',fog:'vis',headlights:'vis',glare:'vis',bendsight:'vis',reversezone:'rev',blindspot:'blind',truckzones:'truck',doorzone:'door',offtracking:'offtrack',lean:'lean',engine:'engine',gears:'gears',tyrepressure:'tyre',tyresize:'tyre',seatbelt:'occ',childseat:'occ',airbag:'occ',helmet:'helmet',hotcar:'hotcar',fourstroke:'fourstroke'};
export const STUDIO_SCENES=new Set(['lean','engine','gears','tyre','occ','helmet','hotcar','fourstroke']);
function person(color=0x1d3a5f){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color,roughness:.8});const b=new THREE.Mesh(new THREE.CapsuleGeometry(.2,.85,6,12),m);b.position.y=.95;b.castShadow=true;g.add(b);const h=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),new THREE.MeshStandardMaterial({color:0xd8a888,roughness:.7}));h.position.y=1.68;h.castShadow=true;g.add(h);
  for(const sx of[-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.55,4,8),new THREE.MeshStandardMaterial({color:0x222831}));l.position.set(sx*.1,.32,0);g.add(l);}return g;}
export const makers={
// ---------------------------------------------------------------- following distance
async follow(c){const {mkCar,world,rig,car,label,setText,fx,values,lab}=c;const lead=await mkCar('#2b6cb0','sedan');world.add(lead.group);const gl=label('',{w:340,h:64,fs:26});world.add(gl);let S;
  return{start(){const v0=clamp(values.speed||60,20,130)/3.6,g=clamp(values.gap||2,.5,5);S={t:0,v0,sE:0,vE:v0,sL:g*v0+4.6,vL:v0,hit:false,done:false,min:1e9,R:values.reaction||1.3,burst:false};car.body.rotation.x=0;rig.position.set(0,0,0);},
  step(dt){const s=S;s.t+=dt;const n=Math.ceil(dt/.01),h=dt/n;for(let i=0;i<n&&!s.done;i++){const lb=s.t>=2&&s.vL>0;if(lb)s.vL=Math.max(0,s.vL-7.5*h);const eb=s.t>=2+s.R&&s.vE>0;if(eb)s.vE=Math.max(0,s.vE-7.2*h);s.sE+=s.vE*h;s.sL+=s.vL*h;
      const gap=s.sL-s.sE-4.6;s.min=Math.min(s.min,gap);if(gap<=0&&!s.hit){s.hit=true;s.impV=Math.max(0,s.vE-s.vL);s.shake=1;fx.burst(V3(-0,.7,-s.sL+2.3),0,clamp(s.impV/18,.1,1),s.impV);s.vE=s.vL=Math.max(0,(s.vE+s.vL)/2*.3);s.sE=s.sL-4.6;}
      if(s.vE<=0&&s.vL<=0&&s.t>4)s.done=true;}
    lead.brakeMat&&(lead.brakeMat.opacity=s.t>=2&&s.vL>0?.95:0);car.brakeMat&&(car.brakeMat.opacity=s.t>=2+s.R&&s.vE>0?.95:0);
    car.body.rotation.x=lerp(car.body.rotation.x,s.t>=2+s.R&&s.vE>0?-.04:0,Math.min(1,dt*6));
    rig.position.set(0,0,-s.sE);lead.group.position.set(0,0,-s.sL);fx.update(dt);
    const gap=Math.max(0,s.sL-s.sE-4.6);gl.position.set(1.4,2.2,-(s.sE+s.sL)/2);setText(gl,s.hit?'COLLISION':`gap ${gap.toFixed(0)} m · ${s.vE>.3?(gap/Math.max(s.vE,.1)).toFixed(1)+' s':'stopped'}`,s.hit?'rgba(200,40,30,.92)':gap<8?'rgba(210,120,20,.9)':'rgba(10,14,22,.82)');
    const mid=(s.sE+s.sL)/2,span=Math.max(10,s.sL-s.sE);
    const info=s.done?(s.hit?`COLLISION at ${(s.impV*3.6).toFixed(0)} km/h — the gap was too short for a ${s.R.toFixed(1)} s reaction`:`Stopped safely, closest ${s.min.toFixed(1)} m (${(s.min/s.v0).toFixed(1)} s)`):null;
    return{follow:V3(7+span*.25,2.4+span*.05,-mid+6),look:V3(0,.9,-mid-2),fov:40,speed:s.vE,dist:s.sE,info,done:s.done,shake:s.shake};}};},
// ---------------------------------------------------------------- overtaking
async overtake(c){const {mkCar,world,rig,car,fx,values,setText,label}=c;const lead=await mkCar('#d9a21b','sedan'),onc=await mkCar('#2e3a8c','sedan');onc.group.rotation.y=Math.PI;world.add(lead.group,onc.group);const gl=label('',{w:360,h:64,fs:26});world.add(gl);let S;
  return{start(){const v0=clamp(values.speed||60,30,120)/3.6;S={t:0,v0,vL:Math.min(v0-3,v0*.62),sE:0,sL:26,sO:300,vO:clamp(values.oncoming||70,30,120)/3.6,x:-2.2,phase:0,gapM:Math.max(5,values.gap||5),hit:false,done:false};rig.position.set(-2.2,0,0);},
  step(dt){const s=S;s.t+=dt;if(!s.hit){s.sE+=s.v0*dt;s.sL+=s.vL*dt;s.sO-=s.vO*dt;
    if(s.phase===0&&s.t>2){s.phase=1;s.t1=s.t;}
    if(s.phase===1){s.x=lerp(-2.2,2.2,sm(clamp((s.t-s.t1)/1.3,0,1)));if(s.sE-4.6>s.sL+s.gapM+0)s.phase=2,s.t2=s.t;}
    if(s.phase===2){s.x=lerp(2.2,-2.2,sm(clamp((s.t-s.t2)/1.3,0,1)));if(s.t-s.t2>1.3)s.phase=3;}
    if(Math.abs(s.sO-s.sE)<4.8&&s.x>-.4)s.hit=true,s.hitAt=s.t,fx.burst(V3(1,.7,-s.sE-2),0,.9,s.v0+s.vO);
    if(s.phase===3&&s.t>s.t2+3)s.done=true;}
   else{s.vE=0;if(s.t>s.hitAt+4)s.done=true;}
   const e=s.hit?s.sE:s.sE;const dx=(s.x-(s.px??s.x))/Math.max(dt,1e-3);s.px=s.x;rig.position.set(s.x,0,-s.sE);rig.rotation.y=clamp(-dx/Math.max(s.v0,5),-.25,.25);lead.group.position.set(-2.2,0,-s.sL);onc.group.position.set(2.2,0,-s.sO);fx.update(dt);
   const closing=Math.max(0,s.sO-s.sE-5);gl.position.set(0,3,-s.sE-14);setText(gl,s.hit?'HEAD-ON COLLISION':s.phase>=1&&s.phase<3?`oncoming ${closing.toFixed(0)} m away`:'Check the road is clear first',s.hit?'rgba(200,40,30,.92)':s.phase===1&&closing<80?'rgba(210,120,20,.9)':'rgba(10,14,22,.82)');
   const info=s.done?(s.hit?'HEAD-ON: you needed more clear road before pulling out':`Overtake complete with ${Math.max(0,(s.sO-s.sE)).toFixed(0)} m to spare — oncoming car ${(s.vO*3.6).toFixed(0)} km/h`):null;
   return{follow:V3(s.x*.5+4.5,3.4,-s.sE+11),look:V3(s.x*.5,1,-s.sE-18),fov:44,speed:s.hit?0:s.v0,dist:s.sE,info,done:s.done,shake:s.hit?1:0};}};},
// ---------------------------------------------------------------- stop-and-go wave
async wave(c){const {mkCar,world,values,fx}=c;const N=clamp(Math.round(values.cars||12),4,14),cars=[];for(let i=0;i<N;i++){const k=await mkCar(['#b3121b','#2b6cb0','#e5e7eb','#222','#d9a21b','#2e7d32'][i%6],'sedan');world.add(k.group);cars.push(k);}let S;
  return{start(){const v0=clamp(values.speed||50,20,100)/3.6;S={t:0,v0,s:cars.map((_,i)=>-i*(v0*1.4+4.6+3)),v:cars.map(()=>v0),hist:cars.map(()=>[]),minV:cars.map(()=>v0),done:false};},
  step(dt){const s=S;s.t+=dt;const n=Math.ceil(dt/.02),h=dt/n;for(let k=0;k<n;k++){for(let i=0;i<N;i++){let a;if(i===0){const t=s.t;a=t>2&&t<4.2?-5:t>=4.2&&t<12?(s.v[0]<s.v0?2.2:0):0;}else{const lead=s.v[i-1],gap=s.s[i-1]-s.s[i]-4.6;const des=3+s.v[i]*1.3;a=clamp(.9*(lead-s.v[i])+.35*(gap-des)*.35,-7,3);}
      s.hist[i].push(a);if(s.hist[i].length>45)s.hist[i].shift();const ad=i===0?a:s.hist[i][Math.max(0,s.hist[i].length-1-Math.round(.7/h*.02*1))]||a;s.v[i]=clamp(s.v[i]+ad*h,0,s.v0*1.15);s.s[i]+=s.v[i]*h;if(i>0){const mx=s.s[i-1]-4.9;if(s.s[i]>mx){s.s[i]=mx;s.v[i]=Math.min(s.v[i],s.v[i-1]);}}s.minV[i]=Math.min(s.minV[i],s.v[i]);}}
   cars.forEach((k,i)=>{k.group.position.set(-2.2,0,-s.s[i]);const br=s.hist[i].length&&s.hist[i][s.hist[i].length-1]<-1;k.brakeMat&&(k.brakeMat.opacity=br?.95:0);});
   if(s.t>26)s.done=true;const mid=s.s.reduce((a,b)=>a+b,0)/N;
   return{follow:V3(26,22,-mid+8),look:V3(-2,0,-mid),fov:46,speed:s.v[0],dist:mid,info:s.done?`Leader slowed to ${(s.minV[0]*3.6).toFixed(0)} km/h; car ${N} stopped at ${(s.minV[N-1]*3.6).toFixed(0)} km/h — one tap on the brakes became a traffic jam`:null,done:s.done};}};},
// ---------------------------------------------------------------- trips / energy
async trip(c){const {world,rig,car,label,setText,fx,values,lab,scene,renderer}=c;const hud=label('',{w:420,h:76,fs:26});world.add(hud);let S;const streak=[];let flowM=null;
  if(lab==='drag'){flowM=new THREE.LineBasicMaterial({color:0xcfe6ff,transparent:true,opacity:.7});for(let i=0;i<46;i++){const g=new THREE.BufferGeometry().setFromPoints([V3(),V3(0,0,-1.4)]);const l=new THREE.Line(g,flowM);world.add(l);streak.push({l,y:.2+Math.random()*1.7,x:(Math.random()-.5)*3,z:Math.random()*14});}}
  const arrow=new THREE.ArrowHelper(V3(0,0,1),V3(0,1,0),2,0xff4d3d,.5,.3);arrow.visible=lab==='drag';world.add(arrow);
  return{start(){const sp=clamp(values.speed||60,0,160);S={t:0,sp,v:sp/3.6,s:0,done:false,e:0,dur:8};if(lab==='regen'){S.v=sp/3.6;}if(lab==='traveltime'||lab==='evrange'||lab==='economy'||lab==='idling'){S.v=20;}if(lab==='idling')S.v=0;car.body.rotation.x=0;rig.position.set(0,0,0);},
  step(dt){const s=S;s.t+=dt;let txt='',info=null,frac=clamp(s.t/s.dur,0,1),speed=s.v;
    if(lab==='traveltime'){const d=values.distance||100,sp=Math.max(10,values.speed||60),T=d/sp;txt=`${(d*frac).toFixed(0)} / ${d} km · ${(T*frac).toFixed(2)} h`;if(frac>=1){s.done=true;info=`${d} km at ${sp} km/h takes ${T.toFixed(2)} h (${Math.floor(T)} h ${Math.round((T%1)*60)} min). At ${sp+10} km/h it takes ${(d/(sp+10)).toFixed(2)} h — speeding saves little.`;}speed=sp/3.6;}
    else if(lab==='evrange'){const cap=values.capacity||50,cons=values.consumption||16,R=cap*100/cons;const bat=1-frac;txt=`battery ${'█'.repeat(Math.round(bat*14))}${'░'.repeat(14-Math.round(bat*14))} ${(bat*100).toFixed(0)}% · ${(R*frac).toFixed(0)} km`;if(frac>=1){s.done=true;speed=0;info=`${cap} kWh at ${cons} kWh/100 km = ${R.toFixed(0)} km range. Hills, cold and speed all cut it.`;}}
    else if(lab==='economy'){const sp=values.speed||80,l=6+Math.pow(sp/80,2)*2+(values.load||50)/100*1.2;txt=`${l.toFixed(1)} L/100 km · used ${(l*frac).toFixed(1)} L`;if(Math.random()<dt*(10+l*3))fx.puff(V3(.5,.3,2.3).add(rig.position),V3(0,.3,2),.35,1.4,0xaaaaaa,.3);if(frac>=1){s.done=true;info=`At ${sp} km/h with ${values.load||50}% load: ${l.toFixed(1)} L per 100 km. 100 km costs about ₹${(l*105).toFixed(0)} of fuel.`;}}
    else if(lab==='idling'){const m=values.minutes||10,L=m*.012;txt=`idling ${(m*frac).toFixed(1)} min · ${(L*frac).toFixed(2)} L burnt`;speed=0;if(Math.random()<dt*10)fx.puff(V3(.55,.3,2.35),V3(0,.35,.9),.4,2,0x9a9a9a,.35);if(frac>=1){s.done=true;info=`${m} min of idling burns ${L.toFixed(2)} L for zero distance. Switch off if you wait more than a minute.`;}}
    else if(lab==='coasting'){const v0=(values.speed||60)/3.6,D=values.distance||200,a=.35,vf=Math.sqrt(Math.max(0,v0*v0-2*a*D));const t=Math.min(s.t/s.dur,1);const dd=D*t;speed=Math.sqrt(Math.max(0,v0*v0-2*a*dd));txt=`engine off · fuel 0.0 L/h · ${(speed*3.6).toFixed(0)} km/h`;if(frac>=1){s.done=true;info=`Lifting off the accelerator early: ${(v0*3.6).toFixed(0)} → ${(vf*3.6).toFixed(0)} km/h over ${D} m using no fuel.`;}}
    else if(lab==='regen'){const m=1500,sp=values.speed||60,rg=(values.regen||60)/100,v0=sp/3.6;const tb=v0/2.5;const t=Math.min(s.t-.8,tb);speed=s.t<.8?v0:Math.max(0,v0-2.5*(s.t-.8));const vv=speed;const E=rg*.5*m*(v0*v0-vv*vv)/3600;txt=`recovered ${E.toFixed(1)} Wh · ${(vv*3.6).toFixed(0)} km/h`;car.brakeMat&&(car.brakeMat.opacity=s.t>.8&&speed>0?.95:0);if(speed>.5&&Math.random()<dt*40)fx.puff(V3(0,.45,-s.s+0).add(V3(0,0,0)),V3(0,1.1,-1),.2,.9,0x39ff88,.8);if(speed<=0&&s.t>.8+tb+1){s.done=true;info=`Braking from ${sp} km/h recovered about ${(rg*.5*m*v0*v0/3600).toFixed(1)} Wh at ${(rg*100).toFixed(0)}% regeneration — energy a normal car turns into heat.`;}}
    else if(lab==='drag'){const sp=values.speed||100,A=values.area||2.2,F=.5*1.225*.32*A*Math.pow(sp/3.6,2);txt=`drag ${F.toFixed(0)} N · ${(F*sp/3.6/1000).toFixed(1)} kW`;arrow.setLength(clamp(F/160,.6,5),.5,.3);arrow.position.set(0,1,2.3);const v=sp/3.6;streak.forEach(st=>{st.z-=0;st.z+=v*dt*1.2;if(st.z>12)st.z=-12-Math.random()*4;const rx=st.x,fy=st.y,dz=st.z;const carHere=Math.abs(rx)<1.1&&dz>-2.6&&dz<2.6&&fy<1.7;st.l.position.set(rx+(carHere?Math.sign(rx||1)*(1.1-Math.abs(rx)):0),fy+(Math.abs(rx)<1.4&&dz>-2.4&&dz<2.4?Math.max(0,1.55-fy)*.6*(1-Math.abs(dz)/2.6):0),-dz);st.l.position.add(rig.position);});flowM.opacity=clamp(sp/130,.3,.9);if(frac>=1){s.done=true;info=`At ${sp} km/h drag is ${F.toFixed(0)} N and eats ${(F*sp/3.6/1000).toFixed(1)} kW. Doubling speed makes drag four times bigger.`;}speed=v;}
    s.s+=speed*dt;rig.position.set(0,0,-s.s);setText(hud,txt,'rgba(10,14,22,.85)');hud.position.set(rig.position.x,3.1,rig.position.z);fx.update(dt);
    const fol=lab==='idling'?V3(5,1.8,rig.position.z+6):V3(5.8,1.7,rig.position.z+5.5);return{follow:fol,look:V3(0,.8,rig.position.z-3),fov:40,speed,dist:s.s,info,done:s.done};}};},
// ---------------------------------------------------------------- aquaplaning
async aqua(c){const {world,rig,car,fx,values,setText,label,scene}=c;
  const wm=new THREE.MeshPhysicalMaterial({color:0x4a6f8f,roughness:.04,metalness:.15,transparent:true,opacity:.6,envMapIntensity:2.2,clearcoat:1});const wp=new THREE.Mesh(new THREE.PlaneGeometry(8.4,90),wm);wp.rotation.x=-Math.PI/2;wp.position.set(0,.025,-110);world.add(wp);
  const rp=new THREE.Mesh(new THREE.RingGeometry(.3,.4,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,side:2}));const gl=label('',{w:420,h:64,fs:26});world.add(gl);let S;
  return{start(){const sp=clamp(values.speed||80,30,140),vc=9*Math.sqrt(34)*Math.sqrt(Math.max(.3,(values.tread||3)/5))*Math.sqrt(4/Math.max(1,values.water||5));S={t:0,sp,v:sp/3.6,vc,s:0,x:0,yaw:0,lat:0,slide:0,done:false,lost:false};rig.position.set(0,0,0);rig.rotation.set(0,0,0);},
  step(dt){const s=S;s.t+=dt;const inW=s.s+2>65&&s.s-2<155;const lost=s.sp>s.vc;if(inW&&lost&&!s.lost){s.lost=true;s.t0=s.t;}
    if(s.lost){const k=s.t-s.t0;s.yaw=Math.sin(k*1.7)*clamp(k*.35,0,.6)*1;s.lat+=Math.sin(k*1.7+.6)*s.v*.1*dt*Math.min(k,2);s.v=Math.max(0,s.v-(k>.8?1.6:.4)*dt);if(s.s>150&&Math.abs(s.yaw)>.5)s.v*=.985;}
    s.s+=s.v*dt;s.x=clamp(s.lat,-3.4,3.8);rig.position.set(s.x,0,-s.s);rig.rotation.y=s.yaw;car.body.rotation.z=-s.yaw*.1;
    if(inW&&s.v>3){const n=Math.round(clamp(s.v/2,2,16)*dt*30);for(let i=0;i<n;i++)for(const sx of[-.9,.9])fx.puff(V3(rig.position.x+sx,.15,rig.position.z+1.8),V3((Math.random()-.5)*2+sx*1.2,.8+Math.random()*.8,2+Math.random()*3),.35+s.v*.01,.9,0xdce8f2,.45);}
    fx.update(dt);gl.position.set(rig.position.x+1.5,2.6,rig.position.z);setText(gl,inW?(s.lost?`HYDROPLANING — tyres ride on water (limit ${s.vc.toFixed(0)} km/h)`:`grip holds · limit ${s.vc.toFixed(0)} km/h`):`water ahead · limit ${s.vc.toFixed(0)} km/h`,inW&&s.lost?'rgba(200,40,30,.92)':'rgba(10,14,22,.85)');
    if(s.s>175||(s.v<.2&&s.t>3))s.done=true;
    return{follow:V3(rig.position.x+5.4,2.1,rig.position.z+7),look:V3(rig.position.x,.7,rig.position.z-3),fov:40,speed:s.v,dist:s.s,info:s.done?(s.lost?`At ${s.sp.toFixed(0)} km/h you are above ${s.vc.toFixed(0)} km/h: the tyres lift off and steering/brakes do nothing. Slow down in rain, replace worn tyres.`:`${s.sp.toFixed(0)} km/h is under the ${s.vc.toFixed(0)} km/h limit for this tread/water depth — the tyre grooves clear the water.`):null,done:s.done};}};},
// ---------------------------------------------------------------- speed bump
async bump(c){const {world,rig,car,fx,values,setText,label}=c;const h=(values.bump||8)/100,Ln=1.4;const sh=new THREE.Shape();sh.moveTo(-Ln/2,0);sh.quadraticCurveTo(0,2*h,Ln/2,0);sh.lineTo(-Ln/2,0);const gm=new THREE.ExtrudeGeometry(sh,{depth:8.6,bevelEnabled:false});gm.rotateY(-Math.PI/2);gm.translate(4.3,0,0);
  const mat=new THREE.MeshStandardMaterial({color:0xe8c020,roughness:.7});const bp=new THREE.Mesh(gm,mat);bp.position.set(0,.012,-60);bp.castShadow=bp.receiveShadow=true;world.add(bp);const gl=label('',{w:380,h:64,fs:26});world.add(gl);let S;
  return{start(){S={t:0,sp:clamp(values.speed||30,5,100),s:0,y:0,vy:0,pit:0,vp:0,done:false,k1:false,k2:false,peak:0};rig.position.set(0,0,0);bp.geometry.dispose();const hh=(values.bump||8)/100;const sh2=new THREE.Shape();sh2.moveTo(-Ln/2,0);sh2.quadraticCurveTo(0,2*hh,Ln/2,0);sh2.lineTo(-Ln/2,0);const g2=new THREE.ExtrudeGeometry(sh2,{depth:8.6,bevelEnabled:false});g2.rotateY(-Math.PI/2);g2.translate(4.3,0,0);bp.geometry=g2;},
  step(dt){const s=S;s.t+=dt;const v=s.sp/3.6;s.s+=v*dt;const hh=(values.bump||8)/100;const imp=v*hh*7;const wb=2.7;
    if(!s.k1&&s.s+1.3>=60){s.k1=true;s.vy+=imp*.9;s.vp+=-imp*.9;}if(!s.k2&&s.s+1.3-wb>=60){s.k2=true;s.vy+=imp*.7;s.vp+=imp*.9;}
    const ky=90,cy=7,kp=140,cp=10;s.vy+=(-ky*s.y-cy*s.vy)*dt;s.y+=s.vy*dt;s.vp+=(-kp*s.pit-cp*s.vp)*dt;s.pit+=s.vp*dt;s.peak=Math.max(s.peak,Math.abs(s.y));
    car.body.position.y=s.y*.45;car.body.rotation.x=s.pit*.12;
    if(s.k1&&!s.sp1){s.sp1=true;}rig.position.set(0,0,-s.s);gl.position.set(1.8,2.4,-s.s);const g=Math.abs(s.vy)*8/G;setText(gl,`head jolt ${(Math.abs(s.vy)*3).toFixed(1)} m/s² · bounce ${(Math.abs(s.y)*100).toFixed(1)} cm`,'rgba(10,14,22,.85)');
    if(s.s>95&&Math.abs(s.y)<.002)s.done=true;
    return{follow:V3(5.5,1.2,-Math.min(s.s,70)+7),look:V3(0,.5,-Math.min(s.s+4,72)),fov:42,speed:v,dist:s.s,info:s.done?`${s.sp.toFixed(0)} km/h over a ${(hh*100).toFixed(0)} cm hump: peak body bounce ${(s.peak*100).toFixed(1)} cm. Jolt grows with speed squared — slow to 20 km/h or less.`:null,done:s.done};}};},
// ---------------------------------------------------------------- hill start / ghat climb
async hill(c){const {world,rig,car,values,lab,fx,mkCar,setText,label}=c;let tail=null;if(lab==='hillstart'){tail=await mkCar('#2b6cb0','sedan');world.add(tail.group);}const gl=label('',{w:400,h:64,fs:26});world.add(gl);let S;
  return{start(){const gr=clamp(values.grade||(lab==='ghat'?8:12),0,25),th=Math.atan(gr/100);S={t:0,gr,th,s:0,v:0,done:false,hold:clamp(values.hold||2,0,5),back:0,hit:false,sp:(values.speed||40)/3.6};world.rotation.x=th;rig.position.set(0,0,0);if(tail)tail.group.position.set(0,0,3.2+2.3);},
  step(dt){const s=S;s.t+=dt;let info=null;const gs=G*Math.sin(s.th);
   if(lab==='hillstart'){if(s.t<1){s.v=0;}else if(s.t<1+s.hold){s.v-=gs*dt*.9;}else{s.v=Math.min(s.v+2.4*dt,4);if(s.v<0)s.v+=3*dt;}
     s.s+=s.v*dt;if(s.s<0){s.back=-s.s;}
     const gap=3.2+2.3-4.6+0; if(s.back>3.2-.15&&!s.hit){s.hit=true;s.v=0;s.shake=.8;fx.burst(V3(0,.6,3.2),0,.3,3);}
     car.brakeMat&&(car.brakeMat.opacity=s.t<1+s.hold?.95:0);setText(gl,s.t<1?'handbrake holding':s.t<1+s.hold?`ROLLING BACK ${s.back.toFixed(1)} m`:s.hit?'hit the car behind':'pulled away',s.hit?'rgba(200,40,30,.92)':'rgba(10,14,22,.85)');
     if(s.t>1+s.hold+3.2)s.done=true;info=s.done?(s.hit?`Rolled back ${s.back.toFixed(1)} m into the car behind. At ${s.gr}% a car accelerates back at ${gs.toFixed(2)} m/s². Use the handbrake/hill-hold and clutch bite point.`:`Rolled back only ${s.back.toFixed(1)} m — safe. Release the handbrake only once the engine is pulling.`):null;}
   else{s.v=s.sp;s.s+=s.v*dt;const P=1400*G*Math.sin(s.th)*s.v/1000;if(Math.random()<dt*14)fx.puff(V3(.5,.3,rig.position.z+2.3),V3(0,.5,1),.3,1.2,0x777777,.3);setText(gl,`climb power ${P.toFixed(1)} kW · ${(s.v*3.6).toFixed(0)} km/h`,'rgba(10,14,22,.85)');if(s.t>8){s.done=true;info=`Climbing ${s.gr}% at ${(s.sp*3.6).toFixed(0)} km/h needs ${P.toFixed(1)} kW just to lift the car. Use a low gear and let the engine, not the brakes, control descents.`;}}
   rig.position.set(0,0,-s.s);gl.position.set(1.8,2.6,-s.s);fx.update(dt);
   return{follow:V3(6.5,2,-s.s+6),look:V3(0,.8,-s.s-2),fov:40,speed:Math.abs(s.v),dist:Math.abs(s.s),info,done:s.done,shake:s.shake,restore:()=>{world.rotation.x=0;}};},
  dispose(){world.rotation.x=0;}};},
};
