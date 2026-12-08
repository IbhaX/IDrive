import * as THREE from 'three';
import {buildTruck,buildCycle} from './vehicles';
const G=9.81,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=x=>x*x*(3-2*x);
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function person(color=0x1d3a5f,sc=1){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color,roughness:.8});const b=new THREE.Mesh(new THREE.CapsuleGeometry(.2,.85,6,12),m);b.position.y=.95;b.castShadow=true;g.add(b);const h=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),new THREE.MeshStandardMaterial({color:0xd8a888,roughness:.7}));h.position.y=1.68;h.castShadow=true;g.add(h);for(const sx of[-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.55,4,8),new THREE.MeshStandardMaterial({color:0x222831}));l.position.set(sx*.1,.32,0);g.add(l);}g.scale.setScalar(sc);return g;}
const zoneMat=(col,op=.28)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,side:2});
const slab=(w,l,col,x,z,y=.03,op=.28)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),zoneMat(col,op));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);return m;};
export const makers2={
async vis(c){const {mkCar,world,scene,rig,car,fx,values,lab,setText,label,night,setFog,lights}=c;const isCar=lab==='fog'||lab==='bendsight';
  let obs;if(isCar){obs=await mkCar('#aeb4bd','sedan');}else{obs={group:person(0x2a2f3a)};}world.add(obs.group);
  let onc=null,glare=[];if(lab==='glare'){onc=await mkCar('#555','sedan');onc.group.rotation.y=Math.PI;world.add(onc.group);}
  const spot=new THREE.SpotLight(0xfff0d0,0,0,.55,.55,1.1);rig.add(spot);spot.position.set(0,.9,-1.8);const tg=new THREE.Object3D();tg.position.set(0,.2,-30);rig.add(tg);spot.target=tg;
  const gl=label('',{w:460,h:64,fs:25});world.add(gl);const hedge=new THREE.Group();world.add(hedge);let S;
  if(lab==='bendsight'){const hm=new THREE.MeshStandardMaterial({color:0x2d6a2f,roughness:1});for(const sx of[-1,1]){const h=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.6,90),hm);h.position.set(sx*6.5,1.3,-110);h.castShadow=true;hedge.add(h);}}
  if(lab==='glare'){for(let i=0;i<2;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:c.glowTex,color:0xfff6dc,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,opacity:.0}));sp.renderOrder=40;world.add(sp);glare.push(sp);}}
  return{start(){const sp=clamp(values.speed||60,20,130),vis=lab==='bendsight'?clamp(Math.sqrt(8*(values.radius||80)*4),12,120):clamp(values.visibility||40,10,150);S={t:0,v:sp/3.6,sp,vis,s:0,D:190,seen:false,tS:0,brake:false,hit:false,done:false,R:1.2,sO:260,flown:0};
    if(lab==='fog'||lab==='bendsight'){setFog(0xb7bfc8,lab==='fog'?vis*.1:400,lab==='fog'?vis*1.5:900);} if(lab==='headlights'||lab==='glare'){night(true,vis);spot.intensity=lab==='glare'?260:480;spot.distance=vis*1.25;} else {night(false);spot.intensity=0;}
    obs.group.position.set(isCar?0:-.9,0,-S.D);rig.position.set(0,0,0);rig.rotation.set(0,0,0);obs.group.rotation.set(0,0,0);if(onc)onc.group.position.set(2.2,0,-S.sO);},
  step(dt){const s=S;s.t+=dt;const dist=s.D-s.s-(isCar?2.3+2.2:.6+2.2);
    if(!s.seen&&dist<=s.vis){s.seen=true;s.tS=s.t;}if(s.seen&&!s.brake&&s.t>s.tS+s.R)s.brake=true;
    if(s.brake&&s.v>0)s.v=Math.max(0,s.v-(lab==='fog'?6.5:7)*dt);
    if(!s.hit)s.s+=s.v*dt;if(!s.hit&&dist<=0&&s.v>.1){s.hit=true;s.impV=s.v;fx.burst(V3(0,.7,-s.D+(isCar?2.3:0)),0,clamp(s.v/20,.1,1),s.v);s.shake=1;}
    if(s.hit){if(!isCar){s.flown+=s.impV*dt*.9;obs.group.position.z=-s.D-s.flown;obs.group.rotation.x=-Math.min(1.5,s.flown*.4);obs.group.position.y=Math.max(0,Math.sin(Math.min(s.flown*.25,3.1))*1.2);s.impV*=Math.pow(.2,dt);}s.v=0;}
    if(onc){s.sO-=14*dt;onc.group.position.z=-s.sO+s.s*0;}
    car.brakeMat&&(car.brakeMat.opacity=s.brake&&s.v>0?.95:0);rig.position.set(0,0,-s.s);
    if(onc){const dd=Math.max(8,(-onc.group.position.z)-(-rig.position.z));const rel=-onc.group.position.z+rig.position.z;glare.forEach((g,i)=>{g.position.set(onc.group.position.x+(i?.6:-.6),.8,onc.group.position.z+2.2);g.scale.setScalar(clamp(900/Math.max(10,Math.abs(rel))*.12,1.2,9));g.material.opacity=clamp(1.2-Math.abs(rel)/200,.15,1);});onc.group.position.z+=0;}
    const need=s.v>0||!s.hit?(s.sp/3.6)*s.R+Math.pow(s.sp/3.6,2)/(2*7):0;fx.update(dt);gl.position.set(1.6,2.7,rig.position.z);setText(gl,s.hit?'IMPACT':`see it at ${s.vis.toFixed(0)} m · need ${((s.sp/3.6)*s.R+Math.pow(s.sp/3.6,2)/14).toFixed(0)} m to stop`,s.hit?'rgba(200,40,30,.92)':((s.sp/3.6)*s.R+Math.pow(s.sp/3.6,2)/14)>s.vis?'rgba(210,120,20,.9)':'rgba(10,14,22,.85)');
    if(s.v<=0&&s.t>2&&(s.hit||s.brake)&&s.t>s.tS+s.R+1.5)s.done=true;if(s.s>s.D+30)s.done=true;
    const need2=(s.sp/3.6)*s.R+Math.pow(s.sp/3.6,2)/14;
    return{follow:V3(4.9,1.8,rig.position.z+6.5),look:V3(0,1,rig.position.z-10),fov:42,speed:s.v,dist:s.s,shake:s.shake,info:s.done?(s.hit?`You only saw it at ${s.vis.toFixed(0)} m but needed ${need2.toFixed(0)} m — impact at ${(s.impV*3.6).toFixed(0)} km/h. Slow down so stopping distance is shorter than what you can see.`:`Stopped ${Math.max(0,dist).toFixed(1)} m short: ${need2.toFixed(0)} m needed vs ${s.vis.toFixed(0)} m visible.`):null,done:s.done};},
  dispose(){night(false);setFog(0xb4c4d4,70,420);}};},
// ---------------------------------------------------------------- reversing blind zone
async rev(c){const {mkCar,world,rig,car,fx,values,setText,label}=c;const child=person(0xd9541e,.62);world.add(child);const zone=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1),zoneMat(0xff3030,.32));zone.rotation.x=-Math.PI/2;zone.position.y=.04;world.add(zone);const gl=label('',{w:430,h:64,fs:25});world.add(gl);let S;
  return{start(){const sp=clamp(values.speed||8,3,20),vis=clamp(values.visibility||5,1,12);S={t:0,v:sp/3.6,sp,vis,s:0,seen:false,tS:0,brake:false,hit:false,done:false};rig.rotation.set(0,Math.PI,0);rig.position.set(0,0,0);child.position.set(.15,0,3.6+2.2);child.rotation.set(0,0,0);zone.geometry.dispose();zone.geometry=new THREE.PlaneGeometry(2.2,vis);zone.position.z=2.2+vis/2;},
  step(dt){const s=S;s.t+=dt;const d=3.6-s.s;if(s.t<1.5){s.v=0;}else if(!s.brake){s.v=s.sp/3.6;}
    const seen=s.vis<3.6;if(seen&&!s.seen){s.seen=true;s.tS=s.t;}
    if(s.t>=1.5&&!s.hit){if(s.seen&&s.t>s.tS+.2&&!s.brake){s.brake=true;}if(s.brake)s.v=Math.max(0,s.v-4*dt);s.s+=s.v*dt;}
    if(!s.hit&&d<=0.05&&s.v>.05){s.hit=true;s.shake=.5;fx.burst(V3(0,.5,3.6+2.2),0,.15,s.v);child.rotation.x=-1.4;child.position.y=.1;}
    car.brakeMat&&(car.brakeMat.opacity=s.brake?.95:0);rig.position.set(0,0,s.s);zone.position.z=s.s+2.2+s.vis/2;fx.update(dt);gl.position.set(0,2.6,s.s+3);
    setText(gl,s.hit?'CHILD STRUCK':s.seen?'camera/mirror sees the child':`blind zone ${s.vis.toFixed(0)} m — child at 3.6 m is hidden`,s.hit?'rgba(200,40,30,.92)':s.seen?'rgba(20,120,60,.9)':'rgba(210,120,20,.9)');
    if((s.hit||(s.brake&&s.v<=0))&&s.t>3.5+(s.tS||0))s.done=true;if(s.t>9)s.done=true;
    return{follow:V3(4.2,4.2,s.s+10),look:V3(0,.5,s.s+3),fov:44,speed:s.v,dist:s.s,shake:s.shake,info:s.done?(s.hit?`With a ${s.vis.toFixed(0)} m rear blind zone a child 3.6 m back is invisible. Walk around the vehicle first, use a spotter or camera, and reverse slowly.`:'You saw the child before moving and stopped. Always check behind before reversing.'):null,done:s.done};}};},
// ---------------------------------------------------------------- mirror blind spot
async blind(c){const {mkCar,world,rig,car,values,setText,label}=c;const o=await mkCar('#b3121b','sedan');world.add(o.group);const mirror=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(.5,24),new THREE.Vector2(5,24)])),zoneMat(0x39d98a,.22));mirror.rotation.x=-Math.PI/2;mirror.position.set(-1.35,.04,.8);world.add(mirror);
  const B=3+(((values.mirror||60)*Math.sin((values.angle||45)*Math.PI/180))/14);const bz=slab(2.6,B+2.2,0xff3030,1.5-2.2+.0,0,.045,.36);world.add(bz);const gl=label('',{w:440,h:64,fs:25});world.add(gl);let S;
  return{start(){const B2=3+(((values.mirror||60)*Math.sin((values.angle||45)*Math.PI/180))/14);S={t:0,B:B2,v:20,sE:0,sO:-34,done:false,inside:0};rig.position.set(-2.2,0,0);bz.geometry.dispose();bz.geometry=new THREE.PlaneGeometry(2.6,B2+2.2);},
  step(dt){const s=S;s.t+=dt;s.sE+=s.v*dt;s.sO+=(s.v+4.2)*dt;const rel=s.sO-s.sE;const hidden=rel>-s.B-1&&rel<1.2;if(hidden)s.inside+=dt;rig.position.set(-2.2,0,-s.sE);o.group.position.set(2.2-2.2+2.2,0,-s.sO);mirror.position.set(-2.2+.95,.04,-s.sE+.8);bz.position.set(-2.2+2.4,.045,-s.sE+(.3+s.B/2));
    gl.position.set(0,3,-s.sE-6);setText(gl,hidden?'HIDDEN — not in mirror or windscreen':rel<-s.B-1?'visible in the mirror':'visible ahead',hidden?'rgba(200,40,30,.92)':'rgba(10,14,22,.85)');if(rel>14)s.done=true;
    return{follow:V3(-2.2+5.4,3.8,-s.sE+10),look:V3(0,.8,-s.sE-4),fov:48,speed:s.v,dist:s.sE,info:s.done?`The overtaking car sat in the blind spot for ${s.inside.toFixed(1)} s. Check mirrors, then glance over your shoulder before every lane change.`:null,done:s.done};}};},
// ---------------------------------------------------------------- truck blind zones
async truck(c){const {mkCar,world,values,setText,label}=c;const t=buildTruck('#2b6cb0');world.add(t.group);const bb=new THREE.Box3().setFromObject(t.group),L=bb.max.z-bb.min.z,Wd=bb.max.x-bb.min.x,zc=(bb.max.z+bb.min.z)/2;const k=await mkCar('#e5e7eb','sedan');world.add(k.group);const KL=4.45,KW=1.85;
  const rear=Math.max(8,(values.distance||10)*1.6);const zs=[slab(Wd+.4,4,0xff3030,0,-L/2-2.1,.04,.3),slab(3,L*.9,0xff9a30,-Wd/2-1.5,0,.04,.3),slab(1.4,L*.5,0xffd030,Wd/2+.7,-L*.1,.04,.26),slab(Wd+.4,rear,0xff3030,0,L/2+rear/2,.04,.3)];zs.forEach(z=>world.add(z));const gl=label('',{w:460,h:64,fs:25});world.add(gl);let S;
  return{start(){S={t:0,done:false,sT:0};},
  step(dt){const s=S;s.t+=dt;s.sT+=11*dt;t.group.position.set(0,0,-s.sT);zs.forEach((z,i)=>{const b=[[0,-L/2-2.1],[-Wd/2-1.5,0],[Wd/2+.7,-L*.1],[0,L/2+rear/2]][i];z.position.set(b[0],.04,-s.sT+b[1]);});
    const T=s.t,rd=Math.max(6,values.distance||10),beh=L/2+KL/2+.8;let rel,x;
    if(T<4){rel=lerp(beh+rd,beh+1.2,sm(T/4));x=0;}
    else if(T<6){const u=sm((T-4)/2);rel=beh+1.2;x=lerp(0,-(Wd/2+KW/2+1.1),u);}
    else if(T<13){const u=sm((T-6)/7);rel=lerp(beh+1.2,-(beh+1.2),u);x=-(Wd/2+KW/2+1.1);}
    else if(T<15){const u=sm((T-13)/2);rel=-(beh+1.2);x=lerp(-(Wd/2+KW/2+1.1),0,u);}else{rel=-(beh+1.2);x=0;}
    const px=k.group.userData.px??x;const dxs=(x-px)/Math.max(dt,1e-3);k.group.userData.px=x;k.group.rotation.y=clamp(-dxs*.06,-.3,.3);
    k.group.position.set(x,0,-s.sT+rel);const inRear=Math.abs(x)<.9&&rel>0,inSide=x<-1&&Math.abs(rel)<L*.55,inFront=Math.abs(x)<.9&&rel<0,hidden=(inRear&&rel-KL/2<L/2+rear)||inSide||(inFront&&-rel-KL/2<L/2+4);
    gl.position.set(x+1.5,3.6,-s.sT+rel);setText(gl,hidden?'IN THE TRUCK DRIVER’S BLIND ZONE':'visible in the truck mirrors','rgba(0,0,0,.0)');setText(gl,hidden?'IN THE TRUCK DRIVER’S BLIND ZONE':'visible in the truck mirrors',hidden?'rgba(200,40,30,.92)':'rgba(20,120,60,.9)');if(T>17)s.done=true;
    return{follow:V3(9,9,-s.sT+8),look:V3(-1,0,-s.sT),fov:50,speed:11,dist:s.sT,info:s.done?`Trucks have blind zones in front, along both sides (the left is worst) and ${rear.toFixed(0)} m behind. If you can't see the driver's mirrors, he can't see you — don't linger.`:null,done:s.done};}};},
// ---------------------------------------------------------------- door zone
async door(c){const {mkCar,world,fx,values,setText,label}=c;const pk=await mkCar('#2e7d32','sedan');pk.group.position.set(-3.3,0,-44);world.add(pk.group);const cy=buildCycle('#e0a010');world.add(cy.group);
  const hin=new THREE.Group();hin.position.set(-3.3+.92,.55,-44+.2);const dm=new THREE.Mesh(new THREE.BoxGeometry(.06,.9,1.1),new THREE.MeshPhysicalMaterial({color:'#2e7d32',roughness:.3,metalness:.4,clearcoat:.8}));dm.position.set(.03,.0,-.55);dm.castShadow=true;hin.add(dm);world.add(hin);
  const dz=slab(1.1,2.4,0xff3030,-3.3+1.5,-44,.045,.3);world.add(dz);const gl=label('',{w:430,h:64,fs:25});world.add(gl);let S;
  return{start(){const gp=clamp(values.gap||1.5,.3,3);S={t:0,sp:clamp(values.speed||25,10,45)/3.6,gap:gp,s:0,opened:false,hit:false,done:false,vy:0,fl:0,tO:0};hin.rotation.y=0;cy.group.rotation.set(0,0,0);},
  step(dt){const s=S;s.t+=dt;const cx=-3.3+.92+s.gap+.28;if(!s.hit)s.s+=s.sp*dt;const cz=8-s.s-0;const dist=cz-(-44);const czw=-s.s+ -0;if(!s.hit)cy.group.position.set(cx,0,-s.s+8);
    // door opens when the rider is 9 m away
    const ridePos=-s.s+8,gapZ=ridePos-(-44);if(!s.opened&&gapZ<10){s.opened=true;s.tO=s.t;}
    const ang=s.opened?sm(clamp((s.t-s.tO)/.9,0,1))*1.35:0;hin.rotation.y=-ang;
    const sweep=Math.sin(ang)*1.1;if(!s.hit&&s.opened&&ang>.6&&Math.abs(gapZ)<1.1&&s.gap<sweep+.25){s.hit=true;s.shake=.8;fx.burst(V3(cx,.8,-44),0,.35,s.sp);s.fl=0;cy.group.rotation.z=1.3;}
    if(s.hit){s.fl+=dt*3;cy.group.position.x=cx+s.fl*.5;cy.group.position.z=-44-.2-s.fl*.2;cy.group.position.y=Math.max(0,Math.sin(Math.min(s.fl*.9,3.1))*.6);}
    fx.update(dt);gl.position.set(-1.2,2.6,hin.position.z);setText(gl,s.hit?'DOORED':`door zone ${(sweep+.2).toFixed(1)} m · you ride at ${s.gap.toFixed(1)} m`,s.hit?'rgba(200,40,30,.92)':s.opened&&s.gap<sweep+.25?'rgba(210,120,20,.9)':'rgba(10,14,22,.85)');
    if(!s.hit&&ridePos<-52)s.done=true;if(s.hit&&s.fl>3)s.done=true;
    return{follow:V3(-.5,3.6,-44+9),look:V3(-2.2,.6,-44),fov:46,speed:s.hit?0:s.sp,dist:s.s,shake:s.shake,info:s.done?(s.hit?`A door swings ${(sweep).toFixed(1)} m out in under a second. You rode ${s.gap.toFixed(1)} m from parked cars — stay at least 1 m clear.`:`Passed ${s.gap.toFixed(1)} m clear of the door. Ride outside the door zone and watch for occupants.`):null,done:s.done};}};},
// ---------------------------------------------------------------- off-tracking of a long vehicle
async offtrack(c){const {world,values,setText,label}=c;const t=buildTruck('#c0392b');world.add(t.group);const trailF=new THREE.Group(),trailR=new THREE.Group();world.add(trailF,trailR);const gl=label('',{w:460,h:64,fs:25});world.add(gl);const dm=new THREE.SphereGeometry(.13,8,6),mf=new THREE.MeshBasicMaterial({color:0x4fb0ff}),mr=new THREE.MeshBasicMaterial({color:0xff5a3a});let S;
  return{start(){[trailF,trailR].forEach(g=>{while(g.children.length)g.remove(g.children[0]);});const Lw=clamp(values.wheelbase||6,3,12),Ang=clamp(values.turn||90,20,180);S={t:0,L:Lw,turn:Ang*Math.PI/180,x:0,z:0,th:0,R:10,done:false,maxOff:0,u:0};},
  step(dt){const s=S;s.t+=dt;const v=5,Rf=s.R,n=Math.ceil(dt/.02);for(let i=0;i<n;i++){const h=dt/n;if(s.t<3){s.z-=v*h;s.fz=s.z;}else if(s.th<s.turn){const dth=v/Rf*h*1;s.th+=dth;s.x+=Math.sin(s.th)*v*h*1;s.z-=Math.cos(s.th)*v*h;}else{s.x+=Math.sin(s.th)*v*h;s.z-=Math.cos(s.th)*v*h;}}
    // s.x,s.z = front axle; rear axle trails at the wheelbase
    t.group.position.set(s.x,0,s.z+s.L/2);t.group.rotation.y=-s.th;const fx=s.x,fz=s.z;
    // rear axle via simple pursuit: keep a distance L behind the front, along its own path
    s.path=s.path||[];s.path.push([fx,fz]);if(!s.rear)s.rear=[fx,fz+s.L];let rx=s.rear[0],rz=s.rear[1];const dx=fx-rx,dz=fz-rz,d=Math.hypot(dx,dz)||1;const mv=d-s.L;rx+=dx/d*mv;rz+=dz/d*mv;s.rear=[rx,rz];
    const hx=(fx+rx)/2,hz=(fz+rz)/2,hd=Math.atan2(dx,-dz);t.group.position.set(hx,0,hz);t.group.rotation.y=-hd+0;
    if(Math.floor(s.t*8)!==s.lastTick){s.lastTick=Math.floor(s.t*8);let m=new THREE.Mesh(dm,mf);m.position.set(fx,.06,fz);trailF.add(m);m=new THREE.Mesh(dm,mr);m.position.set(rx,.06,rz);trailR.add(m);}
    const off=Math.hypot(fx-rx,fz-rz);const lat=s.L-Math.abs(fz-rz);s.maxOff=Math.max(s.maxOff,Math.abs(s.L*(1-Math.cos(s.th))));
    gl.position.set(hx+2,3.2,hz);setText(gl,`rear axle cuts in ${s.maxOff.toFixed(1)} m (blue front · orange rear)`,'rgba(10,14,22,.85)');if(s.th>=s.turn&&s.t>10)s.done=true;
    return{follow:V3(hx+16,32,hz+8),look:V3(hx+4,0,hz-4),fov:46,speed:5,dist:-s.z,info:s.done?`A ${s.L.toFixed(0)} m wheelbase turning ${(s.turn*57.3).toFixed(0)}° tracks ${s.maxOff.toFixed(1)} m inside the front wheels. Swing wide before turning and never overtake a turning truck on the inside.`:null,done:s.done};}};},
};
