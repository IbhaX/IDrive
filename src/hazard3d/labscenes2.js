import * as THREE from 'three';
import {lt as T} from '../lib/labtext';
import {buildTruck,buildCycle,bikeFromGLB,loadProp} from './vehicles';
import {bikeWithRider} from './labscenes3';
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
  return{start(){const sp=clamp(values.speed||60,20,130),vis=lab==='bendsight'?clamp(Math.sqrt(8*(values.radius||80)*4),12,120):clamp(values.visibility||40,10,150);S={t:0,v:sp/3.6,sp,vis,s:0,D:190,seen:false,tS:0,brake:false,hit:false,done:false,R:clamp(values.reaction||1.2,.5,3),sO:260,flown:0};const nightOn=(values.night!=null?values.night!==0:(lab==='headlights'||lab==='glare'));
    if(nightOn){night(true,vis);spot.intensity=lab==='glare'?260:480;spot.distance=vis*1.25;} else {night(false);spot.intensity=0;}
    if(lab==='fog'||lab==='bendsight'){setFog(nightOn?0x10151c:0xc3cad2,lab==='fog'?vis*.04:400,lab==='fog'?vis*1.1:900);}
    obs.group.position.set(isCar?0:-.9,0,-S.D);rig.position.set(0,0,0);rig.rotation.set(0,0,0);obs.group.rotation.set(0,0,0);if(onc)onc.group.position.set(2.2,0,-S.sO);},
  step(dt){const s=S;s.t+=dt;const dist=s.D-s.s-(isCar?2.3+2.2:.6+2.2);
    if(!s.seen&&dist<=s.vis){s.seen=true;s.tS=s.t;}if(s.seen&&!s.brake&&s.t>s.tS+s.R)s.brake=true;
    if(s.brake&&s.v>0)s.v=Math.max(0,s.v-(lab==='fog'?6.5:7)*dt);
    if(!s.hit)s.s+=s.v*dt;if(!s.hit&&dist<=0&&s.v>.1){s.hit=true;s.impV=s.v;fx.burst(V3(0,.7,-s.D+(isCar?2.3:0)),0,clamp(s.v/20,.1,1),s.v);s.shake=1;}
    if(s.hit){if(!isCar){s.flown+=s.impV*dt*.9;obs.group.position.z=-s.D-s.flown;obs.group.rotation.x=-Math.min(1.5,s.flown*.4);obs.group.position.y=Math.max(0,Math.sin(Math.min(s.flown*.25,3.1))*1.2);s.impV*=Math.pow(.2,dt);}s.v=0;}
    if(onc){s.sO-=14*dt;onc.group.position.z=-s.sO+s.s*0;}
    car.brakeMat&&(car.brakeMat.opacity=s.brake&&s.v>0?.95:0);rig.position.set(0,0,-s.s);
    if(onc){const dd=Math.max(8,(-onc.group.position.z)-(-rig.position.z));const rel=-onc.group.position.z+rig.position.z;glare.forEach((g,i)=>{g.position.set(onc.group.position.x+(i?.6:-.6),.8,onc.group.position.z+2.2);g.scale.setScalar(clamp(900/Math.max(10,Math.abs(rel))*.12,1.2,9));g.material.opacity=clamp(1.2-Math.abs(rel)/200,.15,1);});onc.group.position.z+=0;}
    const need=s.v>0||!s.hit?(s.sp/3.6)*s.R+Math.pow(s.sp/3.6,2)/(2*7):0;fx.update(dt);gl.position.set(1.6,2.7,rig.position.z);setText(gl,s.hit?'IMPACT':T('sc.2.27.1',[s.vis.toFixed(0),((s.sp/3.6)*s.R+Math.pow(s.sp/3.6,2)/14).toFixed(0)]),s.hit?'rgba(200,40,30,.92)':((s.sp/3.6)*s.R+Math.pow(s.sp/3.6,2)/14)>s.vis?'rgba(210,120,20,.9)':'rgba(10,14,22,.85)');
    if(s.v<=0&&s.t>2&&(s.hit||s.brake)&&s.t>s.tS+s.R+1.5)s.done=true;if(s.s>s.D+30)s.done=true;
    const need2=(s.sp/3.6)*s.R+Math.pow(s.sp/3.6,2)/14;
    return{follow:V3(4.9,1.8,rig.position.z+6.5),look:V3(0,1,rig.position.z-10),fov:42,speed:s.v,dist:s.s,shake:s.shake,info:s.done?(s.hit?T('sc.2.30.1',[s.vis.toFixed(0),need2.toFixed(0),(s.impV*3.6).toFixed(0)]):T('sc.2.30.2',[Math.max(0,dist).toFixed(1),need2.toFixed(0),s.vis.toFixed(0)])):null,done:s.done};},
  dispose(){night(false);setFog(0xb4c4d4,70,420);}};},
// ---------------------------------------------------------------- reversing blind zone
async rev(c){const {mkCar,world,rig,fx,values,setText,label,glowTex}=c;const car=await mkCar('#cfd4da','suv');world.add(car.group);const rl=[-.7,.7].map(x=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.set(.7,.7,1);sp.position.set(x,.95,2.45);car.group.add(sp);return sp;});const child=person(0xd9541e,.62);world.add(child);const zone=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1),zoneMat(0xff3030,.32));zone.rotation.x=-Math.PI/2;zone.position.y=.04;world.add(zone);const gl=label('',{w:430,h:64,fs:25});world.add(gl);let S;
  return{start(){const sp=clamp(values.speed||8,3,20),vis=clamp(values.visibility||5,1,12);S={t:0,v:sp/3.6,sp,vis,s:0,seen:false,tS:0,brake:false,hit:false,done:false};child.position.set(.15,0,2.4+3.6);child.rotation.set(0,0,0);zone.geometry.dispose();zone.geometry=new THREE.PlaneGeometry(2.2,vis);zone.position.z=2.4+vis/2;car.group.rotation.set(0,0,0);car.group.position.set(0,0,0);},
  step(dt){const s=S;s.t+=dt;const d=3.6-s.s;if(s.t<1.5){s.v=0;}else if(!s.brake){s.v=s.sp/3.6;}
    /* eye 1.2 m high, 1.8 m ahead of the boot edge: a child of height hc at distance D behind the bumper is visible only if D > L - hc*(a+L)/he */const HE=1.2,AA=1.8,HC=1.05,Dc=3.6-s.s,Dvis=s.vis-HC*(AA+s.vis)/HE;const seen=Dc>Dvis;if(seen&&!s.seen&&s.t>=1.5){s.seen=true;s.tS=s.t;}
    if(s.t>=1.5&&!s.hit){if(s.seen&&s.t>s.tS+.8&&!s.brake){s.brake=true;}if(s.brake)s.v=Math.max(0,s.v-3.5*dt);s.s+=s.v*dt;}
    if(!s.hit&&d<=0.05&&s.v>.05){s.hit=true;s.shake=.5;fx.burst(V3(0,.5,2.4+3.6),0,.15,s.v);child.rotation.x=-1.4;child.position.y=.1;}
    car.brakeMat&&(car.brakeMat.opacity=s.brake?.95:0);car.group.position.set(0,0,s.s);car.group.rotation.x=lerp(car.group.rotation.x,s.brake?-.012:0,Math.min(1,dt*6));rl.forEach(m=>m.material.opacity=s.t>=1.5&&!s.hit?(.55+.25*Math.sin(s.t*20)*0):0);zone.position.z=s.s+2.4+s.vis/2;fx.update(dt);gl.position.set(0,2.6,s.s+3);
    setText(gl,s.hit?'CHILD STRUCK':s.seen?T('sc.2.40.1'):T('sc.2.40.2',[s.vis.toFixed(0)]),s.hit?'rgba(200,40,30,.92)':s.seen?'rgba(20,120,60,.9)':'rgba(210,120,20,.9)');
    if((s.hit||(s.brake&&s.v<=0))&&s.t>3.5+(s.tS||0))s.done=true;if(s.t>9)s.done=true;
    return{follow:V3(4.2,4.2,s.s+10),look:V3(0,.5,s.s+3),fov:44,speed:s.v,dist:s.s,shake:s.shake,info:s.done?(s.hit?T('sc.2.42.1',[s.vis.toFixed(0)]):T('sc.2.42.2')):null,done:s.done};}};},
// ---------------------------------------------------------------- mirror blind spot
async blind(c){const {world,rig,car,values,setText,label}=c;
  const bike=bikeWithRider('#1d4ed8');world.add(bike.group);
  const EX=-1.75,BX=1.75,MX=1.0,MZ=.6,PERI=1,INT=14;
  const tri=(col,op)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));const m=new THREE.Mesh(g,zoneMat(col,op));m.frustumCulled=false;world.add(m);return m;};
  const sideW=tri(0x39d98a,.3),intW=tri(0x4aa8ff,.22);
  const slabs=[0,1].map(()=>{const m=slab(2.6,1,0xff3030,BX,0,.05,.4);m.visible=false;world.add(m);return m;});
  const gl=label('',{w:380,h:40,fs:20});world.add(gl);
  const segs=(ang,fov)=>{const th=ang*Math.PI/180,h=fov*Math.PI/360;const near=2.5/Math.tan(Math.min(1.5,th+h))-MZ;const far=(th-h)<=.02?1e9:2.5/Math.tan(th-h)-MZ;const out=[];
    const a=Math.max(PERI,near),b2=Math.min(INT,far);
    if(b2<=a){out.push([PERI,INT]);}else{if(a>PERI)out.push([PERI,a]);if(b2<INT)out.push([b2,INT]);}
    return{near,far,out};};
  let S;
  const setTri=(m,pts)=>{const a=m.geometry.attributes.position.array;pts.forEach((p,i)=>{a[i*3]=p[0];a[i*3+1]=.04;a[i*3+2]=p[1];});m.geometry.attributes.position.needsUpdate=true;};
  return{start(){const ang=clamp(values.angle??8,0,45),fov=clamp(values.fov??22,10,45),rel=clamp(values.bikeRel??15,10,50)/3.6;
      S={t:0,v:20,ang,fov,rel,d:32,hid:0,done:false,seg:segs(ang,fov),fin:0};rig.position.set(EX,0,0);rig.rotation.set(0,0,0);},
  live:true,
  step(dt){const s=S;s.t+=dt;s.ang=clamp(values.angle??8,0,45);s.fov=clamp(values.fov??22,10,45);s.rel=clamp(values.bikeRel??15,10,50)/3.6;s.seg=segs(s.ang,s.fov);const sE=s.v*s.t;s.d-=s.rel*dt;const d=s.d;const eyeZ=-sE-.3;
    rig.position.set(EX,0,-sE);bike.group.position.set(BX,0,eyeZ+d);
    const sg=s.seg;const inSide=d>=Math.max(PERI,sg.near)&&d<=Math.min(INT,sg.far);const inInt=d>=INT;const ahead=d<PERI;const hidden=!inSide&&!inInt&&!ahead;if(hidden)s.hid+=dt;
    const th=s.ang*Math.PI/180,h=s.fov*Math.PI/360,Mx=EX+MX,Mz=eyeZ-MZ,Lw=40;
    const a1=th+h,a2=Math.max(th-h,-.03);setTri(sideW,[[Mx,Mz],[Mx+Lw*Math.sin(a1),Mz+Lw*Math.cos(a1)],[Mx+Lw*Math.sin(a2),Mz+Lw*Math.cos(a2)]]);
    setTri(intW,[[EX+.1,eyeZ],[EX+.1+Lw*Math.sin(.21),eyeZ+Lw*Math.cos(.21)],[EX+.1-Lw*Math.sin(.21),eyeZ+Lw*Math.cos(.21)]]);
    slabs.forEach((m,i)=>{const g=sg.out[i];if(!g){m.visible=false;return;}m.visible=true;const L=Math.max(.05,g[1]-g[0]);m.scale.set(1,L,1);m.position.set(BX,.05,eyeZ+(g[0]+g[1])/2);});
    const txt=hidden?T('sc.2.48.1'):inInt?T('sc.bs.int',[d.toFixed(0)]):inSide?T('sc.bs.mirror',[d.toFixed(0)]):T('sc.bs.ahead');
    gl.position.set(EX+1,3.2,eyeZ+4);setText(gl,txt,hidden?'rgba(200,40,30,.92)':'rgba(10,14,22,.85)');
    if(d<-14)s.fin+=dt;if(s.fin>.6)s.done=true;
    const bl=sg.out.reduce((q,g)=>q+(g[1]-g[0]),0);
    return{follow:V3(EX+7.5,5.2,eyeZ+13.5),look:V3(EX+1.2,.3,eyeZ+4.5),fov:52,speed:s.v,dist:sE,info:s.done?T('sc.bs.end',[s.hid.toFixed(1),bl.toFixed(1)]):null,done:s.done};}};},
// ---------------------------------------------------------------- truck blind zones
async truck(c){const {mkCar,world,values,setText,label}=c;const t=buildTruck('#2b6cb0');world.add(t.group);const bb=new THREE.Box3().setFromObject(t.group),L=bb.max.z-bb.min.z,Wd=bb.max.x-bb.min.x,zc=(bb.max.z+bb.min.z)/2;const k=await mkCar('#e5e7eb','sedan');world.add(k.group);k.group.updateMatrixWorld(true);const kb=new THREE.Box3().setFromObject(k.group),KL=kb.max.z-kb.min.z+.15,KW=kb.max.x-kb.min.x+.1,kcz=(kb.max.z+kb.min.z)/2,kcx=(kb.max.x+kb.min.x)/2;
  const rear=Math.max(8,(values.distance||10)*1.6);const zs=[slab(Wd+.4,4,0xff3030,0,-L/2-2.1,.04,.3),slab(3,L*.9,0xff9a30,-Wd/2-1.5,0,.04,.3),slab(1.4,L*.5,0xffd030,Wd/2+.7,-L*.1,.04,.26),slab(Wd+.4,rear,0xff3030,0,L/2+rear/2,.04,.3)];zs.forEach(z=>world.add(z));const gl=label('',{w:460,h:64,fs:25});world.add(gl);
  // driver's eye, mirror position and the visible sight-lines (green = seen, fades where the body blocks the view)
  const cabZ=-3.2,eye=V3(-.6,2.7,cabZ-.2),mir=V3(-Wd/2-.35,2.3,cabZ-.9);
  const cone=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x35d07f,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));cone.rotation.x=-Math.PI/2;cone.renderOrder=3;world.add(cone);
  // flashing indicator on the driver's side
  const ind=new THREE.Mesh(new THREE.BoxGeometry(.08,.16,.3),new THREE.MeshBasicMaterial({color:0xffa31a}));ind.position.set(-Wd/2-.02,1.1,-4.0);t.group.add(ind);
  const il=new THREE.PointLight(0xffa31a,0,5);il.position.set(-Wd/2-.3,1.1,-4.0);t.group.add(il);
  // exhaust smoke
  const NS=60,sg=new THREE.BufferGeometry(),sp=new Float32Array(NS*3),sa=[];for(let i=0;i<NS;i++){sa.push({age:Math.random()*2,x:0,y:0,z:0});sp[i*3+1]=-50;}sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const cv=document.createElement('canvas');cv.width=cv.height=64;{const x=cv.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);}const sm2=new THREE.Points(sg,new THREE.PointsMaterial({color:0x9a9fa5,size:.9,map:new THREE.CanvasTexture(cv),alphaTest:.01,transparent:true,opacity:.22,depthWrite:false,sizeAttenuation:true}));sm2.frustumCulled=false;world.add(sm2);
  let S;
  return{start(){S={t:0,done:false,sT:0,pitch:0,prevV:0,ph:0};k.group.userData.px=null;},
  step(dt){const s=S;if(s.done)dt=0;else s.t+=dt;const Tt=Math.min(s.t,17);if(s.t>=17&&!s.done){s.done=true;}
    // truck speed: pulls away, eases to a steady 11 m/s, small throttle surges
    const v=11*Math.min(1,.25+Tt*.4);const acc=(v-s.prevV)/Math.max(dt,1e-3);s.prevV=v;s.pitch+=((-clamp(acc*.004,-.02,.02))-s.pitch)*Math.min(1,dt*4);
    const ds=v*dt;s.sT+=ds;
    t.group.position.set(0,Math.sin(Tt*9)*.004,-s.sT);t.group.rotation.x=s.pitch+Math.sin(Tt*2.1)*.002;t.group.rotation.z=Math.sin(Tt*1.3)*.003;
    t.wheels.forEach(w=>{w.mesh.rotation.x-=ds/(w.r||.5);});
    const blink=(Math.floor(Tt*2.6)%2===0)&&Tt>3.4&&Tt<14;ind.visible=blink;il.intensity=blink?1.8:0;
    zs.forEach((z,i)=>{const b=[[0,-L/2-2.1],[-Wd/2-1.5,0],[Wd/2+.7,-L*.1],[0,L/2+rear/2]][i];z.position.set(b[0],.04,-s.sT+b[1]);z.material.opacity=.26+Math.sin(Tt*3+i)*.05;});
    const rd=Math.max(6,values.distance||10),beh=L/2+KL/2+1;let rel,x;
    if(Tt<4){rel=lerp(beh+rd,beh+1.2,sm(Tt/4));x=0;}
    else if(Tt<6){const u=sm((Tt-4)/2);rel=beh+1.2;x=lerp(0,-(Wd/2+KW/2+1.1),u);}
    else if(Tt<13){const u=sm((Tt-6)/7);rel=lerp(beh+1.2,-(beh+1.2),u);x=-(Wd/2+KW/2+1.1);}
    else if(Tt<15){const u=sm((Tt-13)/2);rel=-(beh+1.2);x=lerp(-(Wd/2+KW/2+1.1),0,u);}else{rel=-(beh+1.2);x=0;}
    const px=k.group.userData.px??x;const dxs=(x-px)/Math.max(dt,1e-3);k.group.userData.px=x;
    const crel=(rel-(s.prel??rel))/Math.max(dt,1e-3);s.prel=rel;
    k.group.rotation.y=clamp(-dxs*.06,-.3,.3);k.group.rotation.x=clamp(-crel*.0008,-.03,.03);k.group.rotation.z=clamp(dxs*.01,-.04,.04);
    // solid-body collision: the car can never overlap the truck's footprint (resolve along the axis of least penetration)
    {const hx=Wd/2+KW/2+.25,hz=L/2+KL/2+.25;const px2=hx-Math.abs(x),pz=hz-Math.abs(rel);if(px2>0&&pz>0){if(px2<pz)x=(x>=0?1:-1)*hx;else rel=(rel>=0?1:-1)*hz;}}
    k.group.position.set(x-kcx,0,-s.sT+zc+rel-kcz);
    const inRear=Math.abs(x)<.9&&rel>0,inSide=x<-1&&Math.abs(rel)<L*.55,inFront=Math.abs(x)<.9&&rel<0,hidden=(inRear&&rel-KL/2<L/2+rear)||inSide||(inFront&&-rel-KL/2<L/2+4);
    // sight-line from the driver's mirror to the car
    const tx=x,tz=-s.sT+zc+rel;const mx=t.group.position.x+mir.x,mz=-s.sT+mir.z;const dx=tx-mx,dz=tz-mz,len=Math.hypot(dx,dz);cone.visible=true;cone.scale.set(.35,len,1);cone.position.set((mx+tx)/2,.06,(mz+tz)/2);cone.rotation.z=-Math.atan2(dx,-dz)*-1;cone.rotation.z=Math.atan2(dx,-dz)*-1;cone.material.color.set(hidden?0xff3b30:0x35d07f);cone.material.opacity=hidden?.1:.3;
    // exhaust
    const ex=t.group.position;sa.forEach((p,i)=>{p.age+=dt;if(p.age>2){p.age=0;p.x=Wd/2-.4+(Math.random()-.5)*.1;p.y=2.7;p.z=-s.sT-2.2;p.vx=(Math.random()-.5)*.4;p.vy=.5+Math.random()*.4;p.vz=0;}p.x+=(p.vx||0)*dt;p.y+=(p.vy||0)*dt;p.z+=(p.vz||0)*dt+0;sp[i*3]=p.x;sp[i*3+1]=p.y;sp[i*3+2]=p.z+(p.age*v*.02);});sg.attributes.position.needsUpdate=true;
    gl.position.set(x+1.5,3.6,-s.sT+zc+rel);setText(gl,hidden?T('sc.2.62.3'):T('sc.2.62.4'),hidden?'rgba(200,40,30,.92)':'rgba(20,120,60,.9)');
    // cinematic camera: high overview -> low side -> driver-eye view
    let cf,lk,fv=50;const zc2=-s.sT;
    if(Tt<5){const u=Tt/5;cf=V3(lerp(11,8,u),lerp(10,6,u),zc2+lerp(12,10,u));lk=V3(-1,.8,zc2+2);}
    else if(Tt<13){const u=sm((Tt-5)/8);cf=V3(lerp(8,-8,u),lerp(6,4.2,u),zc2+lerp(10,6,u));lk=V3(-1.4,1,tz+ -0);fv=48;}
    else{const u=sm((Tt-13)/4);cf=V3(lerp(-8,8,u),lerp(4.2,5.5,u),zc2+lerp(6,10,u));lk=V3(0,.9,zc2-2);}
    return{follow:cf,look:lk,fov:fv,speed:v,dist:s.sT,info:s.done?T('sc.2.63.1',[rear.toFixed(0)]):null,done:s.done};}};},
// ---------------------------------------------------------------- door zone
async door(c){const {mkCar,world,fx,values,setText,label}=c;
  const PX=-3.3,PZ=-44,CR=PX+.92,body='#2e7d32';
  const pk=await mkCar(body,'sedan');pk.group.position.set(PX,0,PZ);world.add(pk.group);
  let cy;try{cy=await bikeFromGLB('cyclist',{flip:true});}catch(e){cy=buildCycle('#e0a010');}
  const cg=new THREE.Group();cg.add(cy.group);world.add(cg);
  // ---- street furniture: kerb, pavement, neighbours, trees, lamps, buildings
  const sc=new THREE.Group();world.add(sc);
  const bx=(w,h,d,col,x,y,z,rough=.9)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:col,roughness:rough}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;sc.add(m);return m;};
  {const pv=bx(5.5,.24,120,0x9a9ca1,-7.25,.12,PZ),kb=bx(.3,.3,120,0xc2c4c8,-4.38,.15,PZ);for(const m of[pv,kb]){m.receiveShadow=false;m.castShadow=false;m.material.polygonOffset=true;m.material.polygonOffsetFactor=1;m.material.polygonOffsetUnits=1;}}
  const nb=[['#9aa3ad',-52.5,'suv'],['#b4232a',-36.2,'sedan'],['#1d3557',-58.5,'sedan']];
  for(const [col,z,kind] of nb){try{const k=await mkCar(col,kind);k.group.position.set(PX,0,z);sc.add(k.group);}catch(e){}}
  const trunk=new THREE.MeshStandardMaterial({color:0x5a4030,roughness:1}),leaf=[0x2f6b34,0x3d7d3a,0x24592b].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}));
  for(let i=0;i<9;i++){const z=PZ-48+i*12,h=5+(i*3%4)*.6;const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(.14,.22,h*.45,8),trunk);t.position.y=h*.22;t.castShadow=true;g.add(t);for(let k=0;k<3;k++){const l=new THREE.Mesh(new THREE.IcosahedronGeometry(h*(.34-k*.06),1),leaf[(i+k)%3]);l.position.set((k-1)*.25,h*(.55+k*.2),(k%2-.5)*.3);l.castShadow=true;g.add(l);}g.position.set(-5.6,.24,z+3);sc.add(g);}
  const pm=new THREE.MeshStandardMaterial({color:0x3a3f45,metalness:.6,roughness:.5});
  for(let i=0;i<8;i++){const z=PZ-45+i*13,g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,6,8),pm);p.position.y=3;g.add(p);const a=new THREE.Mesh(new THREE.BoxGeometry(1.4,.08,.08),pm);a.position.set(.7,6,0);g.add(a);const l=new THREE.Mesh(new THREE.BoxGeometry(.5,.1,.22),new THREE.MeshBasicMaterial({color:0xfff2c8}));l.position.set(1.35,5.95,0);g.add(l);g.position.set(-4.9,.24,z);sc.add(g);}
  const bcol=[0xc9c1b4,0xaab4c0,0xb8a79a,0x9aa5ad],wm=new THREE.MeshStandardMaterial({color:0x2a3946,roughness:.25,metalness:.5});
  for(let i=0;i<6;i++){const w=14,h=11+(i*5%4)*3,z=PZ-42+i*17;const b=bx(9,h,w,bcol[i%4],-14,h/2+.24,z);for(let f=1;f*3<h;f++){const wn=new THREE.Mesh(new THREE.BoxGeometry(.1,1.2,w*.8),wm);wn.position.set(4.52,f*3-h/2,0);b.add(wn);}}
  // ---- the door: the car's own door skin is cut out with an exact door outline (straight seams), hinged at the front edge
  const DP=[[-.56,.36],[.66,.36],[.64,.95],[.40,1.30],[-.38,1.30],[-.52,.95]]; // (z,y), counter-clockwise
  const HX=.9,HZ=.64;
  const hin=new THREE.Group();hin.position.set(HX,0,HZ);pk.group.add(hin);
  {const grp=pk.group;grp.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(grp.matrixWorld).invert(),holder=new THREE.Group();holder.position.set(-HX,0,-HZ);hin.add(holder);
    const meshes=[];grp.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position)meshes.push(o);});
    const keys=g=>Object.keys(g.attributes).filter(k=>g.attributes[k].array&&g.attributes[k].array.constructor!==undefined);
    const lerpV=(P,Q,t)=>{const a={};for(const k in P.a){a[k]=P.a[k].map((v,n)=>v+(Q.a[k][n]-v)*t);}return{g:P.g.clone().lerp(Q.g,t),a};};
    const half=(poly,A,B,C)=>{const out=[];for(let i=0;i<poly.length;i++){const P=poly[i],Q=poly[(i+1)%poly.length],dp=A*P.g.z+B*P.g.y+C,dq=A*Q.g.z+B*Q.g.y+C;if(dp>=0)out.push(P);if((dp>=0)!==(dq>=0))out.push(lerpV(P,Q,dp/(dp-dq)));}return out;};
    let minX=9;const tmp=new THREE.Vector3();
    for(const o of meshes){const g=o.geometry,pos=g.attributes.position,ks=keys(g),idx=g.index?g.index.array:null,n=idx?idx.length:pos.count,M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);
      const gp=[];for(let v=0;v<pos.count;v++)gp.push(new THREE.Vector3().fromBufferAttribute(pos,v).applyMatrix4(M));
      const mk=v=>{const a={};for(const k of ks){const at=g.attributes[k],arr=[];for(let c=0;c<at.itemSize;c++)arr.push(c===0?at.getX(v):c===1?at.getY(v):c===2?at.getZ(v):at.getW(v));a[k]=arr;}return{g:gp[v].clone(),a};};
      const keepIdx=[],dOut={},bOut={};ks.forEach(k=>{dOut[k]=[];bOut[k]=[];});let dN=0,bN=0,touched=false;
      const emit=(poly,out,isDoor)=>{for(let q=1;q<poly.length-1;q++)for(const V of[poly[0],poly[q],poly[q+1]]){for(const k of ks)out[k].push(...V.a[k]);if(isDoor){dN++;tmp.copy(V.g);if(tmp.x<minX)minX=tmp.x;}else bN++;}};
      for(let k=0;k<n;k+=3){const i0=idx?idx[k]:k,i1=idx?idx[k+1]:k+1,i2=idx?idx[k+2]:k+2,A=gp[i0],B=gp[i1],C=gp[i2];
        const far=A.x>.4&&B.x>.4&&C.x>.4,zmin=Math.min(A.z,B.z,C.z),zmax=Math.max(A.z,B.z,C.z),ymin=Math.min(A.y,B.y,C.y),ymax=Math.max(A.y,B.y,C.y);
        if(!far||zmax<-.56||zmin>.66||ymax<.36||ymin>1.30){keepIdx.push(i0,i1,i2);continue;}
        let ins=[mk(i0),mk(i1),mk(i2)];const outs=[];
        for(let e=0;e<DP.length&&ins.length>=3;e++){const p=DP[e],q=DP[(e+1)%DP.length],dz=q[0]-p[0],dy=q[1]-p[1],a=-dy,b=dz,c=dy*p[0]-dz*p[1];const dr=half(ins,-a,-b,-c);if(dr.length>=3)outs.push(dr);ins=half(ins,a,b,c);}
        if(ins.length<3){keepIdx.push(i0,i1,i2);continue;}
        touched=true;outs.forEach(pl=>emit(pl,bOut,false));emit(ins,dOut,true);}
      if(!touched||!dN)continue;
      const bg=new THREE.BufferGeometry();
      for(const k of ks){const at=g.attributes[k],sz=at.itemSize,base=new Float32Array(at.count*sz);for(let v=0;v<at.count;v++){base[v*sz]=at.getX(v);if(sz>1)base[v*sz+1]=at.getY(v);if(sz>2)base[v*sz+2]=at.getZ(v);if(sz>3)base[v*sz+3]=at.getW(v);}
        const all=new Float32Array(base.length+bOut[k].length);all.set(base);all.set(bOut[k],base.length);bg.setAttribute(k,new THREE.BufferAttribute(all,sz));}
      const ni=keepIdx.slice();for(let v=0;v<bN;v++)ni.push(pos.count+v);bg.setIndex(ni);o.geometry=bg;
      const dg=new THREE.BufferGeometry();for(const k of ks)dg.setAttribute(k,new THREE.BufferAttribute(new Float32Array(dOut[k]),g.attributes[k].itemSize));
      const dm=new THREE.Mesh(dg,(()=>{const m=o.material.clone();m.side=THREE.DoubleSide;return m;})());dm.matrixAutoUpdate=false;dm.matrix.copy(M);dm.castShadow=true;holder.add(dm);}
    // inner door card (dark trim) just inside the skin, same outline, slightly smaller
    const sh=new THREE.Shape();const cx0=DP.reduce((a,p)=>a+p[0],0)/DP.length,cy0=DP.reduce((a,p)=>a+p[1],0)/DP.length;DP.forEach((p,n)=>{const u=cx0+(p[0]-cx0)*.93,v=cy0+(p[1]-cy0)*.93;n?sh.lineTo(u,v):sh.moveTo(u,v);});sh.closePath();
    const cg=new THREE.ExtrudeGeometry(sh,{depth:.035,bevelEnabled:false});cg.rotateY(-Math.PI/2);
    const card=new THREE.Mesh(cg,new THREE.MeshStandardMaterial({color:0x2a2d33,roughness:.85}));card.position.set(minX-.012-HX,0,-HZ);hin.add(card);
    // a seat and a floor so the open doorway shows a cabin
    const dk=new THREE.MeshStandardMaterial({color:0x1b1d21,roughness:.95});const bx2=(w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),dk);m.position.set(x,y,z);grp.add(m);};
    bx2(.62,.08,1.2,.35,.42,.05);bx2(.5,.2,.5,.34,.58,.2);bx2(.46,.55,.14,.34,.98,-.12);bx2(.12,.1,1.2,.82,.38,.05);}
  const dz=slab(1.1,2.4,0xff3030,PX+1.5,PZ,.045,.3);world.add(dz);const gl=label('',{w:430,h:64,fs:25});world.add(gl);let S;
  return{start(){const gp=clamp(values.gap||1.5,.3,3);S={t:0,sp:clamp(values.speed||25,10,45)/3.6,gap:gp,s:0,opened:false,hit:false,done:false,fl:0,tO:0,hx:0,hz:0,sx:0,shake:0};hin.rotation.y=0;cg.rotation.set(0,0,0);cy.group.rotation.set(0,0,0);},
  step(dt){const s=S;s.t+=dt;const cx=CR+s.gap+.28+s.sx;if(!s.hit)s.s+=s.sp*dt;const ridePos=-s.s+8,gapZ=ridePos-PZ;let vx=0;
    if(!s.opened&&gapZ<10){s.opened=true;s.tO=s.t;}
    const ang=s.opened?sm(clamp((s.t-s.tO)/.9,0,1))*1.3:0;hin.rotation.y=-(ang+(s.hit?Math.min(.2,s.fl*.1):0));
    const sweep=Math.sin(ang)*1.12;
    if(!s.hit&&s.opened&&s.t-s.tO>.8){const want=Math.max(1.0,1.08+.95-s.gap)-s.sx;if(want>0&&gapZ>-1.5){vx=Math.min(1.5,want/dt);s.sx+=vx*dt;}if(gapZ>-1.5)s.sp=Math.max(s.sp*.6,s.sp-2.6*dt);}
    if(!s.hit&&s.opened&&ang>.5&&Math.abs(gapZ-.2)<1.0&&s.gap+s.sx<sweep+.25){s.hit=true;s.shake=.9;s.hv=s.sp;fx.burst(V3(cx,.9,PZ),0,.3,s.sp);}
    if(!s.hit){cg.position.set(cx,0,ridePos);const rr=Math.sin(s.t*7)*.02;cg.rotation.z=rr-vx*.12;cg.rotation.x=Math.sin(s.t*3.5)*.012;cg.rotation.y=-Math.atan2(vx,Math.max(2,s.sp));
      // swerve a little to dodge when there is room
    }else{s.fl+=dt;const u=s.fl,k=sm(clamp(u/.55,0,1)),sl=Math.max(0,s.hv-s.hv*.9*clamp(u/.9,0,1));s.hz-=sl*dt;
      cg.position.set(cx+1.0*k,Math.max(0,Math.sin(Math.min(u*3.6,3.14))*.5),ridePos+s.hz);cg.rotation.set(-.3*Math.sin(Math.min(u*3,3.14)),.5*k,-1.5*k);}
    fx.update(dt);s.shake=Math.max(0,s.shake-dt*1.5);
    gl.position.set(-1.0,2.7,PZ);setText(gl,s.hit?'DOORED':T('sc.2.75.1',[(sweep+.2).toFixed(1),s.gap.toFixed(1)]),s.hit?'rgba(200,40,30,.92)':s.opened&&s.gap<sweep+.25?'rgba(210,120,20,.9)':'rgba(10,14,22,.85)');
    if(!s.hit&&ridePos<PZ-13)s.done=true;if(s.hit&&s.fl>2.8)s.done=true;
    // camera: behind the rider, then a wide street-side view of the door
    const rp=ridePos,bx0=CR+s.gap+.28;let follow,look,fv;
    if(s.hit){follow=V3(5.2,1.8,PZ+8.5);look=V3(-2.1,.8,PZ-.5);fv=40;}
    else{follow=V3(bx0+1.3,2.1,Math.max(rp+6.5,PZ+3.5));look=V3(CR+.1,.9,Math.max(rp-7,PZ-4));fv=50;}
    return{follow,look,fov:fv,speed:s.hit?0:s.sp,dist:s.s,shake:s.shake,info:s.done?(s.hit?T('sc.2.77.1',[(sweep).toFixed(1),s.gap.toFixed(1)]):T('sc.2.77.2',[s.gap.toFixed(1)])):null,done:s.done};}};},
// ---------------------------------------------------------------- off-tracking of a long vehicle
async offtrack(c){const {world,values,setText,label,fx}=c;
  const Lw=clamp(values.wheelbase||6,3,12),Ang=clamp(values.turn||90,30,180)*Math.PI/180,R=clamp(values.radius||10,6,22);
  const vt=values.vtype||'auto',useBus=vt==='bus'||(vt==='auto'&&Lw>4.6),camMode=values.cam||'follow',Lv=Lw*1.95,fo=Lw*.27,ro=Lv-fo-Lw;
  const prop=await loadProp(useBus?'/models/indian-bus.glb':'/models/cargo-lorry.glb',Lv,'z');
  const bb=new THREE.Box3().setFromObject(prop).getSize(new THREE.Vector3());const W=clamp(bb.x,2.2,3);
  const truck=new THREE.Group();const pv=new THREE.Group();pv.add(prop);pv.rotation.y=Math.PI;truck.add(pv);world.add(truck);
  const ds=.06,Dstr=14,Dend=12,mgn=clamp(values.gap??.9,.3,2),Cx=R,Cz=-Dstr;
  // ---- paths
  const F=[],Rr=[];for(let s=0;s<=Dstr;s+=ds)F.push([0,-s]);const nStr=F.length;
  for(let a=ds/R;a<=Ang;a+=ds/R)F.push([R*(1-Math.cos(a)),-Dstr-R*Math.sin(a)]);const nArc=F.length-nStr;
  {const l=F[F.length-1];for(let s=ds;s<=Dend;s+=ds)F.push([l[0]+Math.sin(Ang)*s,l[1]-Math.cos(Ang)*s]);}
  let rx=0,rz=Lw;F.forEach(p=>{const dx=p[0]-rx,dz=p[1]-rz,d=Math.hypot(dx,dz)||1,mv=d-Lw;rx+=dx/d*mv;rz+=dz/d*mv;Rr.push([rx,rz]);});
  const pre=[];for(let s=45;s>ds;s-=ds)pre.push([0,s]);const Pf=pre.concat(F);
  const off=(P,d)=>P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;return[p[0]+(-tz)*d,p[1]+tx*d];});
  const dm=(m)=>{m.side=2;m.polygonOffset=true;m.polygonOffsetFactor=-2;return m;};
  const strip=(A,yA,B,yB,mat,keep)=>{const n=A.length,pos=new Float32Array(n*6),idx=[];for(let i=0;i<n;i++)pos.set([A[i][0],yA,A[i][1],B[i][0],yB,B[i][1]],i*6);for(let i=0;i<n-1;i++){if(keep&&!keep(i))continue;const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.receiveShadow=true;world.add(m);return m;};
  // ---- ground: asphalt, pavement with kerb, lane marks
  const road=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshStandardMaterial({color:0x2a2e35,roughness:.95}));road.rotation.x=-Math.PI/2;road.position.set(0,.012,-20);road.receiveShadow=true;world.add(road);
  const K=off(Pf,W/2+mgn);
  {const nrm=i=>{const a=Pf[Math.max(0,i-1)],b=Pf[Math.min(Pf.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;return[-tz/l,tx/l];};
   const sh=new THREE.Shape();K.forEach((p,i)=>{i?sh.lineTo(p[0],-p[1]):sh.moveTo(p[0],-p[1]);});
   const nl=nrm(K.length-1),n0=nrm(0),kl=K[K.length-1],k0=K[0],D=60;
   sh.lineTo(kl[0]+nl[0]*D,-(kl[1]+nl[1]*D));sh.lineTo(Cx+D*.5,-(Cz-D*.5+0));sh.lineTo(k0[0]+n0[0]*D,-(k0[1]+n0[1]*D));
   const pv=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshStandardMaterial({color:0x5d636c,roughness:.95,side:2}));pv.rotation.x=-Math.PI/2;pv.position.y=.14;pv.receiveShadow=true;world.add(pv);}

  strip(K,.0,K,.14,new THREE.MeshStandardMaterial({color:0x8d939b,roughness:.8,side:2}));
  strip(off(Pf,W/2+mgn-.12+.07),.02,off(Pf,W/2+mgn-.12-.07),.02,dm(new THREE.MeshBasicMaterial({color:0xf2f0e4})));
  strip(off(Pf,-4.0+.07),.02,off(Pf,-4.0-.07),.02,dm(new THREE.MeshBasicMaterial({color:0xf2f0e4})),i=>Math.floor(i*ds/3)%2===0);
  // ---- live path ribbons revealed as the vehicle moves
  const frontR=strip(off(F,.12),.2,off(F,-.12),.2,dm(new THREE.MeshBasicMaterial({color:0x4fb0ff})));
  const rearR=strip(off(Rr,.12),.2,off(Rr,-.12),.2,dm(new THREE.MeshBasicMaterial({color:0xff5a3a})));
  const sweep=strip(off(F,-W/2),.17,off(Rr,W/2),.17,dm(new THREE.MeshBasicMaterial({color:0xffb02e,transparent:true,opacity:.32,depthWrite:false})));
  const reveal=n=>{[frontR,rearR,sweep].forEach(m=>m.geometry.setDrawRange(0,Math.max(0,Math.min(n,F.length-1))*6));};reveal(0);
  // ---- turning-radius geometry
  const spokeM=(col)=>new THREE.LineBasicMaterial({color:col,depthTest:false,transparent:true,opacity:.9});
  const mkSpoke=col=>{const g=new THREE.BufferGeometry().setFromPoints([V3(),V3()]);const l=new THREE.Line(g,spokeM(col));l.renderOrder=28;l.frustumCulled=false;world.add(l);return l;};
  const spF=mkSpoke(0x4fb0ff),spR=mkSpoke(0xff5a3a);
  const cdot=new THREE.Mesh(new THREE.CircleGeometry(.35,20),new THREE.MeshBasicMaterial({color:0xffd24a,depthTest:false}));cdot.rotation.x=-Math.PI/2;cdot.position.set(Cx,.3,Cz);cdot.renderOrder=29;world.add(cdot);
  const lblF=label('',{w:300,h:56,fs:24}),lblR=label('',{w:300,h:56,fs:24}),lblC=label('',{w:260,h:56,fs:24});[lblF,lblR,lblC].forEach(l=>{l.scale.multiplyScalar(1.5);world.add(l);});lblC.position.set(Cx,2.4,Cz+2.5);setText(lblC,'turn centre','rgba(60,45,0,.9)');
  // ---- obstacles on the pavement edge (where people wait)
  const ob=[];const at=f=>{const i=pre.length+nStr+Math.round(f*(nArc-1));const a=Pf[Math.max(0,i-1)],b=Pf[Math.min(Pf.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;return{k:K[i],tx,tz,nx:-tz,nz:tx};};
  const place=async(name,f,inw,mk,r)=>{const q=at(f);const g=await mk();g.position.set(q.k[0]+q.nx*inw,.14,q.k[1]+q.nz*inw);world.add(g);ob.push({name,g,x:g.position.x,z:g.position.z,r,q});return g;};
  const cyc=await bikeFromGLB('cyclist');
  await place('cyclist',clamp(values.cyclist||42,15,85)/100,.6,async()=>{const g=cyc.group;g.rotation.y=-Math.atan2(-0,1)+Math.PI;return g;},.5);
  const prp=(u,s,ax)=>async()=>loadProp(u,s,ax);
  await place('bollard',.12,.5,prp('/models/steel-bollard.glb',1,'y'),.3);
  await place('traffic cone',.68,.45,prp('/models/traffic-cone.glb',.7,'y'),.25);
  await place('traffic cone',.71,.45,prp('/models/traffic-cone.glb',.7,'y'),.25);
  await place('fire hydrant',.9,.5,prp('/models/fire-hydrant.glb',.95,'y'),.35);
  await place('lamp post',.55,1.1,prp('/models/street-lamp.glb',6,'y'),.25);
  ob.forEach(o=>{const a=Math.atan2(o.q.tx,-o.q.tz);if(o.name==='cyclist')o.g.rotation.y=-a+Math.PI;});
  const gl=label('',{w:460,h:64,fs:25});gl.scale.multiplyScalar(2);world.add(gl);
  let S;const V=clamp(values.speed||22,5,30)/3.6;
  return{start(){S={t:0,i:0,hit:null,done:false,maxOff:0,hold:0};reveal(0);ob.forEach(o=>o.g.traverse(m=>{if(m.isMesh&&m.material&&m.material.emissive)m.material.emissive.setHex(0x000000);}));
      let mo=0;for(let i=0;i<Rr.length;i+=8){let md=1e9;for(let j=0;j<Pf.length;j+=4){const d=Math.hypot(Rr[i][0]-Pf[j][0],Rr[i][1]-Pf[j][1]);if(d<md)md=d;}mo=Math.max(mo,md);}S.maxOffTotal=mo;},
  step(dt){const s=S;s.t+=dt;if(!s.hit&&s.t>1&&s.i<F.length-1)s.i=Math.min(F.length-1,s.i+V*dt/ds);const i=Math.floor(s.i);const f=F[i],r=Rr[i];
    const dx=f[0]-r[0],dz=f[1]-r[1],dl=Math.hypot(dx,dz)||1,ux=dx/dl,uz=dz/dl;
    const bf=[f[0]+ux*fo,f[1]+uz*fo],br=[r[0]-ux*ro,r[1]-uz*ro];truck.position.set((bf[0]+br[0])/2,0,(bf[1]+br[1])/2);truck.rotation.y=-Math.atan2(ux,-uz);
    reveal(i);
    // inside-corner collision: body rectangle vs obstacle circles
    if(!s.hit){for(const o of ob){const px=o.x-r[0],pz=o.z-r[1],fw=px*ux+pz*uz,lat=px*(-uz)+pz*ux;if(fw>-ro-o.r&&fw<Lw+fo+o.r&&Math.abs(lat)<W/2+o.r){s.hit=o;s.t0=s.t;break;}}}
    if(s.hit){const o=s.hit;o.g.traverse(m=>{if(m.isMesh&&m.material&&m.material.emissive){m.material.emissive.setHex(0xff2a10);m.material.emissiveIntensity=.8+.6*Math.sin(s.t*14);}});if(Math.random()<dt*50)fx.puff(V3(o.x,.8,o.z),V3((Math.random()-.5)*3,2,(Math.random()-.5)*3),.5,1.1,0xd9d9d9,.55);}
    fx.update&&fx.update(dt);
    const cF=Math.hypot(f[0]-Cx,f[1]-Cz),cR=Math.hypot(r[0]-Cx,r[1]-Cz),inArc=f[1]<-Dstr+.5&&i<nStr+nArc;
    const setSp=(sp,p)=>{const a=sp.geometry.attributes.position;a.setXYZ(0,Cx,.3,Cz);a.setXYZ(1,p[0],.3,p[1]);a.needsUpdate=true;sp.visible=inArc;};setSp(spF,f);setSp(spR,r);lblF.visible=lblR.visible=lblC.visible=inArc;
    if(inArc){setText(lblF,`front wheels R = ${cF.toFixed(1)} m`,'rgba(10,50,90,.92)');lblF.position.set((Cx+f[0])/2,2.2,(Cz+f[1])/2);setText(lblR,`rear wheels r = ${cR.toFixed(1)} m`,'rgba(90,30,15,.92)');lblR.position.set((Cx+r[0])/2,3.4,(Cz+r[1])/2);}
    let md=1e9;for(let j=0;j<Pf.length;j+=5){const d=Math.hypot(r[0]-Pf[j][0],r[1]-Pf[j][1]);if(d<md)md=d;}s.maxOff=Math.max(s.maxOff,md);
    gl.position.set(truck.position.x+4,5.5,truck.position.z);setText(gl,s.hit?`HIT: ${s.hit.name}`:`rear wheels cut the corner by ${s.maxOff.toFixed(1)} m`,s.hit?'rgba(200,40,30,.95)':'rgba(10,14,22,.85)');
    if(s.hit&&s.t-s.t0>3.5)s.done=true;if(!s.hit&&s.i>=F.length-1)s.hold=(s.hold||0)+dt;if(s.hold>1.5)s.done=true;
    const cam=Math.max(17,R*1.5+Lw*1.2);let follow,look,fov=44;
    if(camMode==='overview'){follow=V3(Cx*.8+cam*.12,cam*1.55,Cz+cam*.42);look=V3(Cx*.75,0,Cz-R*.05);}
    else if(s.hit){const o=s.hit;follow=V3(o.x+8,9,o.z+8);look=V3(o.x-.5,.8,o.z-.5);fov=40;}
    else{const k=clamp((i-nStr+60)/Math.max(nArc,1),0,1);const tc=V3(truck.position.x,0,truck.position.z),cc=V3(Cx*.85,0,Cz-R*.1);look=tc.clone().lerp(cc,k*.55);const h=(15+Lw*1)+k*(R*.7+Lw*.5),back=11+Lw*.8;follow=V3(look.x+back*.35,h,look.z+back*.85);if(s.i>=F.length-1){follow=V3(Cx*.8+cam*.12,cam*1.55,Cz+cam*.42);look=V3(Cx*.75,0,Cz-R*.05);}}
    return{follow,look,fov,speed:s.hit?0:V,dist:i*ds,info:s.done?(s.hit?`The rear wheels cut ${s.maxOff.toFixed(1)} m inside the front wheels' path and hit the ${s.hit.name}. Never wait between the kerb and a turning heavy vehicle.`:T('sc.2.90.1',[Lw.toFixed(0),(Ang*57.3).toFixed(0),s.maxOff.toFixed(1)])):null,done:s.done};}};},
};
