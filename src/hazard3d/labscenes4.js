import * as THREE from 'three';
import {lt as T} from '../lib/labtext';
import {loadProp,bikeFromGLB} from './vehicles';
import {seatedDummy,beltRibbon} from './occassets';
import {makeDeformer} from './crashfx';
const G=9.81,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=x=>x*x*(3-2*x);
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const std=(col,r=.5,m=.1)=>new THREE.MeshStandardMaterial({color:col,roughness:r,metalness:m});
function dummy(col=0xe8b04a,sc=1){const g=new THREE.Group();const m=std(col,.6,.05);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.42,6,12),m);torso.position.set(0,.74,0);g.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.12,18,14),std(0xf0d8b0,.5));head.position.set(0,1.24,0);g.add(head);
  const th=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.4,4,8),m);th.position.set(0,.44,-.26);th.rotation.x=Math.PI/2;g.add(th);const sh=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.36,4,8),m);sh.position.set(0,.2,-.46);g.add(sh);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.userData={m,head};g.scale.setScalar(sc);return g;}
function sled(){const g=new THREE.Group();const fl=new THREE.Mesh(new THREE.BoxGeometry(1.5,.12,3),std(0x2a2f38,.5,.7));fl.position.set(0,.06,-.2);g.add(fl);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(.8,.12,.7),std(0x30343c,.9,0));seat.position.set(0,.45,.45);g.add(seat);const back=new THREE.Mesh(new THREE.BoxGeometry(.8,.8,.12),std(0x30343c,.9,0));back.position.set(0,.85,.85);g.add(back);
  const dash=new THREE.Mesh(new THREE.BoxGeometry(1.4,.5,.4),std(0x1b1d22,.7,.1));dash.position.set(0,.8,-1.1);g.add(dash);
  const ws=new THREE.Mesh(new THREE.PlaneGeometry(1.4,.8),new THREE.MeshPhysicalMaterial({color:0xaed4ea,transparent:true,opacity:.3,roughness:.05,side:2}));ws.position.set(0,1.45,-1.25);ws.rotation.x=-.45;g.add(ws);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.2,.025,10,32),std(0x111111,.6));wheel.position.set(0,.95,-.78);wheel.rotation.x=1.1;g.add(wheel);g.userData.wheel=wheel;
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return g;}
export const makers4={
async occ(c){const {world,scene,camera,label,setText,fx,values,lab,mkCar}=c;
  const two=lab!=='airbag';const sleds=[];const defs=lab==='airbag'?[{x:0,belt:true,name:''}]:lab==='seatbelt'?[{x:-2,belt:true,name:'BELTED'},{x:2,belt:false,name:'NO BELT'}]:[{x:-2,belt:true,name:'CHILD SEAT'},{x:2,belt:false,name:'HELD IN ARMS'}];
  const ghost=o=>{o.traverse(m=>{if(!m.isMesh)return;const mats=(Array.isArray(m.material)?m.material:[m.material]).map(x=>{const y=x.clone();y.transparent=true;y.opacity=.2;y.depthWrite=false;y.side=THREE.DoubleSide;return y;});m.material=Array.isArray(m.material)?mats:mats[0];m.castShadow=false;});};
  const FL=.3,HIP=FL+.45;                            // cabin floor height, seat-hip height
  for(const d of defs){const sg=new THREE.Group();
    const carO=await mkCar('#b9c0c9','sedan');const defo=makeDeformer(carO);ghost(carO.group);sg.add(carO.group);
    const cab=await loadProp('/models/car-interior-dashboard.glb',1.5,'x');cab.position.set(0,FL,-.3);sg.add(cab);
    let dm,fl=null;
    if(lab==='childseat'){dm=new THREE.Group();const bb=await loadProp('/models/baby-sitting-up.glb',.5,'y');bb.rotation.y=Math.PI;bb.position.y=-.3;dm.add(bb);dm.userData.meshes=[];bb.traverse(o=>{if(o.isMesh){o.material=o.material.clone();dm.userData.meshes.push(o);}});dm.position.set(.38,HIP+.12,.1);
      if(d.belt){const st=await loadProp('/models/racing-bucket-seat.glb',.8,'x');st.rotation.y=Math.PI;st.position.set(.38,FL,.12);sg.add(st);}
      else{const adult=await seatedDummy();adult.position.set(.38,HIP,.2);adult.userData.meshes.forEach(o=>{o.material=o.material.clone();});sg.add(adult);dm.userData.adult=adult;dm.position.set(.38,HIP+.28,-.12);}}
    else{dm=await seatedDummy();dm.userData.meshes.forEach(o=>{o.material=o.material.clone();});dm.position.set(-.38,HIP,.27);
      if(d.belt){const bm=[beltRibbon([[.2,.58,.06],[.12,.45,-.16],[0,.28,-.24],[-.14,.08,-.22]],.085,0xff7a00),beltRibbon([[.24,.06,-.2],[.0,.04,-.26],[-.24,.06,-.2]],.085,0xff7a00)];bm.forEach(b=>dm.add(b));}}
    dm.userData.base=dm.position.clone();sg.add(dm);sg.position.x=d.x;world.add(sg);
    {sg.updateMatrixWorld(true);const rc=new THREE.Raycaster(),bx=dm.userData.base,meshes=[];cab.traverse(o=>{if(o.isMesh)meshes.push(o);});let dist=1.2;
      for(const [dx,hy,dz] of [[0,.42,-.2],[0,.62,-.16],[-.12,.32,-.2],[.12,.32,-.2],[0,.2,-.25]]){const o=new THREE.Vector3(bx.x+dx,bx.y+hy,bx.z+dz).applyMatrix4(sg.matrixWorld);rc.set(o,new THREE.Vector3(0,0,-1).transformDirection(sg.matrixWorld));rc.far=1.2;const h=rc.intersectObjects(meshes,false)[0];if(h){dist=Math.min(dist,h.distance);if(dx===0&&hy===.42)dm.userData.hitPt=sg.worldToLocal(h.point.clone());}}
      let lo=.05,hi=1;for(let k=0;k<24;k++){const m=(lo+hi)/2;if(m+.42*Math.sin(clamp(m*1.4,0,1.05))<dist-.02)lo=m;else hi=m;}
      dm.userData.lim=lo;}
    // steering wheel / dash target for the airbag lab
    let bag=null;if(lab==='airbag'){bag=new THREE.Mesh(new THREE.SphereGeometry(.3,24,18),new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:.9,transparent:true,opacity:.92}));bag.position.set(-.38,FL+.85,-.62);bag.scale.setScalar(.01);sg.add(bag);}
    let meter=null;if(lab!=='airbag'){const cv=document.createElement('canvas');cv.width=360;cv.height=96;const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false}));sp.scale.set(1.45,.39,1);sp.position.set(d.belt?-.45:1.1,-.82,-3);sp.renderOrder=40;if(!camera.parent)scene.add(camera);camera.add(sp);meter={sp,cv,tx,k:-1,name:d.name};}
    const lb=label(d.name||'',{w:300,h:56,fs:24});lb.position.set(d.x,2.8,0);world.add(lb);sleds.push({g:sg,dm,bag,lb,d,defo,carO,meter});}
  const flash=(dm,on)=>{const ms=[];dm.traverse(o=>{if(o.isMesh)ms.push(o);});if(dm.userData.adult)dm.userData.adult.traverse(o=>{if(o.isMesh)ms.push(o);});for(const o of ms){const m=o.material;if(m&&m.emissive){m.emissive.setHex(on?0xff2a1a:0);m.emissiveIntensity=on?.7:0;}}};
  // Survival odds: logistic fatality-risk curves vs impact speed (educational model; belted ~45% fewer deaths at typical speeds)
  const pFatal=(kmh,belt)=>{const v50=lab==='childseat'?(belt?110:42):(belt?105:70),k=lab==='childseat'?(belt?11:7):(belt?11:10);return 1/(1+Math.exp(-(kmh-v50)/k));};
  const drawMeter=(m,pct,belt,tag)=>{const k=Math.round(pct);if(m.k===k)return;m.k=k;const x=m.cv.getContext('2d'),W=m.cv.width,H=m.cv.height;x.clearRect(0,0,W,H);
    x.fillStyle='rgba(10,14,22,.88)';x.beginPath();x.roundRect(0,0,W,H,16);x.fill();
    const col=k>=90?'#2ee59d':k>=60?'#e8c04a':k>=30?'#f08a3a':'#e5483a';
    x.fillStyle='#9fb0c4';x.font='600 20px system-ui,sans-serif';x.textAlign='left';x.fillText((m.name?m.name+' · ':'')+'SURVIVAL',16,28);
    x.fillStyle=col;x.font='800 34px system-ui,sans-serif';x.textAlign='right';x.fillText(k+'%',W-16,34);
    x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.roundRect(16,48,W-32,30,10);x.fill();
    x.fillStyle=col;x.beginPath();x.roundRect(16,48,Math.max(12,(W-32)*k/100),30,10);x.fill();
    m.tx.needsUpdate=true;};
  // wall the cars hit
  {const w=new THREE.Mesh(new THREE.BoxGeometry(9,2.6,.8),new THREE.MeshStandardMaterial({color:0x8c8c88,roughness:.95}));w.position.set(0,1.3,-9.15);w.receiveShadow=w.castShadow=true;world.add(w);const st=new THREE.Mesh(new THREE.BoxGeometry(9.02,.22,.82),new THREE.MeshStandardMaterial({color:0xe0b020,roughness:.7}));st.position.set(0,2.1,-9.15);world.add(st);}
  const gl=label('',{w:520,h:64,fs:24});world.add(gl);let S;
  return{start(){const v0=clamp(values.speed||50,10,120)/3.6;S={t:0,v0,u:-1,sz:0,sp:7,T:lab==='childseat'?.1:.08,done:false,hit:[null,null],hitV:[0,0],ts:.3,peak:0};sleds.forEach(s=>{if(lab==='airbag'){const hp=s.dm.userData.hitPt;if(hp)s.dm.userData.base.z=hp.z+.17+clamp(values.distance||20,5,50)/100;}s.g.position.z=0;s.dm.position.copy(s.dm.userData.base);s.dm.rotation.set(0,0,0);flash(s.dm,false);s.defo.reset();if(s.bag)s.bag.scale.setScalar(.01);s.g.rotation.set(0,0,0);});},
  step(dt){const s=S;const wallZ=-9;let ts=s.u<0?(s.sz>wallZ+4?1:1):.13;const sd=dt*ts;if(s.u<0){s.sz-=s.v0*sd*1;if(s.sz<=-6.5){s.u=0;s.sz=-6.5;s.shake=.6;fx&&0;}}else{s.u+=sd;}
    const Tw=s.T,a=s.v0/Tw;let sledZ=s.sz;if(s.u>=0){const u=Math.min(s.u,Tw);sledZ=-6.5-(s.v0*u-.5*a*u*u);}
    const results=[];sleds.forEach((sl,i)=>{sl.g.position.z=sledZ;let rel=0,pit=0,hit=false;if(s.u>=0){const u=s.u;const d=sl.d;const d0=sl.dm.userData;
        if(lab==='airbag'){const gap=clamp((values.distance||20),5,50)/100;const r=Math.min(.22*sm(clamp(u/(Tw*1.2),0,1)),.5,Math.max(.01,gap-.14));rel=r;const bagR=.3*sm(clamp((u-.01)/.045,0,1));if(sl.bag)sl.bag.scale.setScalar(Math.max(.01,bagR/.3));const bagFront=.55-bagR*.8;const chest=gap;hit=rel>=chest-.02&&bagR<.28;s.peak=Math.max(s.peak,rel);}
        else if(d.belt){rel=.07*sm(clamp(u/(Tw*1.2),0,1));pit=.1*sm(clamp(u/(Tw*1.2),0,1));}
        else{const free=.5*a*u*u;const lim=lab==='childseat'?Math.min(.85,d0.lim):d0.lim;rel=Math.min(free,lim);pit=clamp(rel*1.4,0,1.05);if(free>=lim){hit=true;s.hitV[i]=a*Math.sqrt(2*lim/a);const uh=Math.sqrt(2*lim/a),k=sm(clamp((u-uh)/.09,0,1));rel=lim-.14*k;pit=clamp(lim*1.4,0,1.05)-.25*k;}}
      }
      sl.dm.position.z=sl.dm.userData.base.z-rel;sl.dm.rotation.x=-(lab==='airbag'?clamp(rel*1.5,0,.7)*.6:(lab==='childseat'?clamp(rel*1.5,0,.7):pit));if(hit&&!s.hit[i]){s.hit[i]=true;s.shake=.8;}
      if(s.u>=0){const cr=Math.max(0,-(sledZ+6.5));if(Math.abs(cr-(sl.cr||0))>.004){sl.cr=cr;sl.defo.apply(cr,s.u>=Tw);}}
      if(sl.bag){const hp=sl.dm.userData.hitPt||V3(-.38,1.06,-.5),r=0;const cz=sl.dm.position.z-.17-.35*Math.sin(-sl.dm.rotation.x),room=Math.max(.03,cz-hp.z-.005),want=sl.bag.scale.x*.3*1.6,dep=Math.min(want,room);sl.bag.scale.z=Math.max(.01,dep/.6);sl.bag.position.set(hp.x,hp.y-.15,hp.z+dep/2);}
      flash(sl.dm,hit);results.push(hit);});
    sleds.forEach((sl,i)=>{if(!sl.meter)return;const kmh=s.v0*3.6,fin=100*(1-pFatal(kmh,sl.d.belt)),pr=s.u>=0?sm(clamp(s.u/(Tw*1.6),0,1)):0;drawMeter(sl.meter,100-(100-fin)*pr,sl.d.belt);});
    const m=values.mass||values.weight||75;let txt='',info=null;const kg=lab==='childseat'?(values.weight||15):(lab==='seatbelt'?75:75);
    if(s.u>=0){const gPeak=s.v0/Tw/G;if(lab==='seatbelt')txt=T('sc.4.34.1',[s.hit[1]?'unbelted: hits dash at '+(s.hitV[1]*3.6).toFixed(0)+' km/h':'decelerating '+gPeak.toFixed(0)+' g']);else if(lab==='childseat')txt=T('sc.4.34.2',[(kg*s.v0/.1/1000).toFixed(1)]);else txt=T('sc.4.34.3',[(Math.max(0,(values.distance||20)-s.peak*100)).toFixed(0)]);}
    else txt=T('sc.4.35.1',[(s.v0*3.6).toFixed(0)]);setText(gl,txt,'rgba(10,14,22,.88)');gl.position.set(0,3.6,sledZ);
    if(s.u>.55||(s.u>=0&&s.u>.5))s.done=true;
    if(s.done){if(lab==='seatbelt')info=T('sc.4.37.1',[(s.v0*3.6).toFixed(0),(s.v0/Tw/G).toFixed(0),(s.v0*3.6).toFixed(0)]);else if(lab==='childseat')info=T('sc.4.37.2',[kg,(kg*s.v0/.1/1000).toFixed(1)]);else info=(values.distance||20)<25?T('sc.4.37.3',[(values.distance||20).toFixed(0)]):T('sc.4.37.4',[(values.distance||20).toFixed(0)]);}
    const side=lab==='airbag';return{follow:(lab==='airbag'?V3(2.7,1.45,sledZ-.1):V3(6.8,2.7,Math.max(sledZ-1.4,-8.3))),look:(lab==='airbag'?V3(-.35,1.05,sledZ-.45):V3(0,.8,sledZ+.3)),fov:lab==='airbag'?44:38,speed:s.u<0?s.v0:0,dist:-sledZ,info,done:s.done,shake:s.shake};}};},
async helmet(c){const {world,scene,camera,label,setText,values,mkCar}=c;
  // ---- barrier (Poly Haven, CC0) tiled across the road ----
  const bar0=await loadProp('/models/props/concrete_road_barrier/concrete_road_barrier_1k.gltf',1.8,'y');
  let bb=new THREE.Box3().setFromObject(bar0),bs=bb.getSize(new THREE.Vector3());const turn=bs.x<bs.z;if(turn){bar0.rotation.y=Math.PI/2;}
  bb=new THREE.Box3().setFromObject(bar0);bs=bb.getSize(new THREE.Vector3());
  const FZ=-6,WALL=new THREE.Group();world.add(WALL);const nB=Math.ceil(11/bs.x);
  for(let i=0;i<nB;i++){const b=bar0.clone(true);b.position.set((i-(nB-1)/2)*bs.x*.995,0,FZ-bs.z/2);WALL.add(b);}
  const faceZ=FZ;                                    // front face of the barrier
  // ---- riders: crash-test dummies on the CC0 sport bike; one with a real helmet ----
  const lanes=[{x:-1.7,helm:false,name:'BARE HEAD'},{x:1.7,helm:true,name:'WITH HELMET'}];
  const HELM_Y=.56,HIP_Y=.9,BIKE_L=2.05;
  const rid=[];
  for(const L of lanes){
    const bike=await bikeFromGLB('sport',{flip:true});world.add(bike.group);
    const rg=new THREE.Group();world.add(rg);const dm=await seatedDummy();dm.userData.meshes.forEach(o=>{o.material=o.material.clone();});rg.add(dm);
    let hm=null;if(L.helm){hm=await loadProp('/models/black-motorcycle-helmet.glb',.3,'y');hm.rotation.y=Math.PI;hm.position.set(0,HELM_Y,-.03);hm.traverse(o=>{if(o.isMesh){o.material=o.material.clone();}});dm.add(hm);}
    rid.push({L,bike,rg,dm,hm});}
  const gl=label('',{w:640,h:64,fs:24});world.add(gl);
  // ---- survival HUD (fixed on screen, one per rider) ----
  const mkMeter=(x,name)=>{const cv=document.createElement('canvas');cv.width=360;cv.height=96;const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false}));sp.scale.set(1.45,.39,1);sp.position.set(x,-.82,-3);sp.renderOrder=40;if(!camera.parent)scene.add(camera);camera.add(sp);return{cv,tx,k:-1,name};};
  const draw=(m,pct,sub)=>{const k=Math.round(pct);const key=k+sub;if(m.k===key)return;m.k=key;const x=m.cv.getContext('2d'),W=m.cv.width,H=m.cv.height;x.clearRect(0,0,W,H);x.fillStyle='rgba(10,14,22,.88)';x.beginPath();x.roundRect(0,0,W,H,16);x.fill();
    const col=k>=90?'#2ee59d':k>=60?'#e8c04a':k>=30?'#f08a3a':'#e5483a';x.fillStyle='#9fb0c4';x.font='600 20px system-ui,sans-serif';x.textAlign='left';x.fillText(m.name+' · SURVIVAL',16,28);
    x.fillStyle=col;x.font='800 34px system-ui,sans-serif';x.textAlign='right';x.fillText(k+'%',W-16,34);x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.roundRect(16,48,W-32,30,10);x.fill();x.fillStyle=col;x.beginPath();x.roundRect(16,48,Math.max(12,(W-32)*k/100),30,10);x.fill();m.tx.needsUpdate=true;};
  const meters=lanes.map((L,i)=>mkMeter(i?1.1:-.45,L.name));
  const flash=(dm,v,col)=>{dm.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive){o.material.emissive.setHex(v?col:0);o.material.emissiveIntensity=v?.8:0;}});};
  const surv=g=>100/(1+Math.exp((g-300)/80));
  let S;const HD=.7,LEAN0=.5;
  return{start(){const v=clamp(values.speed||40,10,100)/3.6;S={t:0,v,tau:0,hitT:[null,null],done:false,shake:0};flash(rid[0].dm,false);flash(rid[1].dm,false);rid.forEach(r=>{r.bike.group.rotation.set(0,0,0);r.dm.rotation.set(-LEAN0,0,0);});meters.forEach(m=>{m.k=-1;});},
  step(dt){const s=S;s.t+=dt;const VIS=8,d0=15;
    const contactBike=faceZ+BIKE_L/2+.02;                    // bike centre z when its nose touches the barrier
    const approach=Math.max(0,d0-VIS*s.t);                    // metres still to go
    const impact=approach<=0;let ts=1;if(impact){ts=.035;} const sd=dt*ts;if(impact)s.tau+=sd;
    const vn=s.v*.6,gb=vn*vn/(2*.004)/G,gh=vn*vn/(2*.03)/G;
    rid.forEach((r,i)=>{const L=r.L;
      let bz=contactBike+approach;const hz0=bz+.12;let hipZ=hz0,hipY=HIP_Y,th=LEAN0,bikeRot=0,bikeLift=0;
      if(impact){const tau=s.tau,tr=sm(clamp(tau/.06,0,1));
        bz=contactBike;bikeRot=-.38*tr;bikeLift=.22*tr;
        const trav=s.v*tau;hipZ=hz0-trav;th=LEAN0+.65*clamp(trav/.8,0,1);hipY=HIP_Y+.38*Math.sin(clamp(trav/1.1,0,1)*Math.PI/2);
        const hZ=hipZ-HD*Math.sin(th),hR=L.helm?.17:.115;
        if(s.hitT[i]===null&&hZ-hR<=faceZ){s.hitT[i]=tau;s.shake=.8;}
        if(s.hitT[i]!==null){const th0=s.hitT[i],ta=tau-th0;
          // head is stopped by the barrier; hips keep going, then the rider slumps down the face
          const k=sm(clamp(ta/.07,0,1)),slump=sm(clamp((ta-.05)/.16,0,1));
          th=Math.min(1.3,th+.2*k+.25*slump);hipZ=faceZ+hR+HD*Math.sin(th)+.02;hipY=HIP_Y-.16*slump-.03*Math.sin(Math.min(1,ta/.04)*Math.PI);}}
      r.bike.group.position.set(L.x,bikeLift,bz);r.bike.group.rotation.x=bikeRot;
      r.rg.position.set(L.x-.0,hipY+(i?0:0),hipZ);r.dm.rotation.x=-th;
      if(r.hm&&s.hitT[i]!==null){const ta=s.tau-s.hitT[i];const c=Math.sin(clamp(ta/.05,0,1)*Math.PI);r.hm.scale.set(1,1,1-.1*c);}
      flash(r.dm,s.hitT[i]!==null&&s.tau-s.hitT[i]<.06,L.helm?0xff9a20:0xff2a1a);
      const g=L.helm?gh:gb;const pr=s.hitT[i]===null?0:sm(clamp((s.tau-s.hitT[i])/.04,0,1));draw(meters[i],100-(100-surv(g))*pr,String(pr>0));});
    const hitAny=s.hitT[0]!==null;
    setText(gl,hitAny?`head impact: bare ${gb.toFixed(0)} g  vs  helmet ${gh.toFixed(0)} g`:`riding at ${(s.v*3.6).toFixed(0)} km/h towards a concrete barrier`,hitAny&&gb>250?'rgba(200,40,30,.92)':'rgba(10,14,22,.88)');gl.position.set(0,3.1,faceZ+3);
    if(hitAny&&s.tau-Math.max(s.hitT[0],s.hitT[1]??0)>.26)s.done=true;if(s.t>16)s.done=true;
    const bz=impact?contactBike:contactBike+approach;
    return{follow:V3(4.0,3.0,faceZ+(impact?3.2:3.2+Math.min(approach,8)*.5)),look:V3(0,1.0,faceZ+.4),fov:44,speed:impact?0:VIS,dist:0,shake:s.shake,info:s.done?T('sc.4.48.1',[(s.v*3.6).toFixed(0),gb.toFixed(0),gh.toFixed(0)]):null,done:s.done};}};},
async hotcar(c){const {world,scene,camera,mkCar,label,setText,values,glowTex}=c;const car=await mkCar('#dfe3e8','sedan');
  car.group.traverse(m=>{if(!m.isMesh)return;const mats=(Array.isArray(m.material)?m.material:[m.material]).map(x=>{const y=x.clone();y.transparent=true;y.opacity=.22;y.depthWrite=false;y.side=THREE.DoubleSide;return y;});m.material=Array.isArray(m.material)?mats:mats[0];m.castShadow=false;});world.add(car.group);
  const cab=await loadProp('/models/car-interior-dashboard.glb',1.2,'x');cab.position.set(0,.3,-.45);world.add(cab);
  const seatM=await loadProp('/models/racing-bucket-seat.glb',.58,'x');seatM.rotation.y=Math.PI;seatM.position.set(.38,.3,.12);world.add(seatM);
  const baby=await loadProp('/models/baby-sitting-up.glb',.5,'y');baby.rotation.y=Math.PI;baby.position.set(.38,.62,.05);world.add(baby);const bm=[];baby.traverse(o=>{if(o.isMesh){o.material=o.material.clone();bm.push(o.material);}});
  const hot=[];[cab,seatM].forEach(g=>g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(o.material.emissive)hot.push(o.material);}}));
  const hsp=[[0,1.0,-.9],[-.4,1.0,.1],[.4,1.0,.1],[0,1.15,.9],[0,.8,-.2]].map(q=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff8a2a,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));sp.scale.set(1.7,1.2,1);sp.position.set(...q);sp.renderOrder=5;world.add(sp);return sp;});
  const hl=new THREE.PointLight(0xff7a2a,0,3.6);hl.position.set(0,1.1,-.2);world.add(hl);
  // temperature-vs-time chart (fixed HUD, bottom-left)
  const cv2=document.createElement('canvas');cv2.width=380;cv2.height=230;const tx2=new THREE.CanvasTexture(cv2);tx2.colorSpace=THREE.SRGBColorSpace;const chart=new THREE.Sprite(new THREE.SpriteMaterial({map:tx2,transparent:true,depthTest:false}));chart.scale.set(1.25,.76,1);chart.position.set(-1.28,-.3,-3.2);chart.renderOrder=30;if(!camera.parent)scene.add(camera);camera.add(chart);let hist=[];
  const drawChart=(mins,T0,Tn)=>{const x=cv2.getContext('2d'),W=380,H=230,L=46,R=14,Tp=34,Bt=34;x.clearRect(0,0,W,H);x.fillStyle='rgba(10,14,22,.86)';x.beginPath();x.roundRect(0,0,W,H,16);x.fill();
    const tMax=60,tMin=15,X=m=>L+(W-L-R)*m/Math.max(1,mins),Y=t=>H-Bt-(H-Bt-Tp)*(t-tMin)/(tMax-tMin);
    x.fillStyle='rgba(229,72,58,.16)';x.fillRect(L,Y(60),W-L-R,Y(40)-Y(60));x.fillStyle='rgba(240,138,58,.12)';x.fillRect(L,Y(40),W-L-R,Y(32)-Y(40));
    x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=1;x.fillStyle='#8fa0b4';x.font='600 15px system-ui,sans-serif';x.textAlign='right';for(const t of [20,30,40,50,60]){x.beginPath();x.moveTo(L,Y(t));x.lineTo(W-R,Y(t));x.stroke();x.fillText(t+'°',L-6,Y(t)+5);}
    for(const m of [0,Math.round(mins/2),mins]){x.textAlign=m===mins?'right':m===0?'left':'center';x.fillText(m+' min',m===0?L-2:X(m),H-12);}
    x.fillStyle='#cfd8e3';x.font='700 15px system-ui,sans-serif';x.textAlign='left';x.fillText('CABIN TEMPERATURE',L,22);
    if(hist.length>1){const g=x.createLinearGradient(0,Y(55),0,Y(20));g.addColorStop(0,'#ff4a3a');g.addColorStop(.5,'#ffb02e');g.addColorStop(1,'#39d98a');x.strokeStyle=g;x.lineWidth=4;x.lineJoin='round';x.beginPath();hist.forEach((q,i)=>{const px=X(q[0]),py=Y(q[1]);i?x.lineTo(px,py):x.moveTo(px,py);});x.stroke();const q=hist[hist.length-1];x.fillStyle='#fff';x.beginPath();x.arc(X(q[0]),Y(q[1]),5,0,7);x.fill();}
    x.setLineDash([5,4]);x.strokeStyle='rgba(143,160,180,.8)';x.lineWidth=1.5;x.beginPath();x.moveTo(L,Y(T0));x.lineTo(W-R,Y(T0));x.stroke();x.setLineDash([]);x.fillStyle='#8fa0b4';x.font='600 13px system-ui,sans-serif';x.textAlign='right';x.fillText('outside '+Math.round(T0)+'°',W-R,Y(T0)-5);tx2.needsUpdate=true;};
  const NP=220,pp=new Float32Array(NP*3),pv=new Float32Array(NP);for(let i=0;i<NP;i++){pp[i*3]=(Math.random()-.5)*1.4;pp[i*3+1]=.4+Math.random()*1.9;pp[i*3+2]=-1.3+Math.random()*2.4;pv[i]=.4+Math.random()*.8;}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffa040,size:.07,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,map:glowTex}));pts.renderOrder=6;world.add(pts);
  const sunS=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xfff0b0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sunS.scale.set(5,5,1);sunS.position.set(-3.6,5.8,-2.6);world.add(sunS);
const tp=document.createElement('canvas');tp.width=200;tp.height=420;const tx=new THREE.CanvasTexture(tp);tx.colorSpace=THREE.SRGBColorSpace;const th=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false}));th.scale.set(.6,1.26,1);th.position.set(1.62,-.12,-3.2);th.renderOrder=30;if(!camera.parent)scene.add(camera);camera.add(th);
  const sun=new THREE.Group();for(let i=0;i<10;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,7,6),new THREE.MeshBasicMaterial({color:0xffd070,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));l.position.set(-2.8+i*.4,4.2,-1.5+(i%3)*1.2);l.rotation.z=.5;sun.add(l);}world.add(sun);const gl=label('',{w:520,h:64,fs:24});gl.position.set(0,3.9,0);world.add(gl);let S;
  const draw=(T)=>{const x=tp.getContext('2d');x.clearRect(0,0,200,420);x.fillStyle='rgba(10,14,22,.85)';x.beginPath();x.roundRect(60,8,80,330,38);x.fill();x.beginPath();x.arc(100,370,40,0,7);x.fill();const f=clamp((T-10)/55,0,1);const col=T>40?'#ff4a3a':T>32?'#ffb02e':'#39d98a';x.fillStyle=col;x.beginPath();x.roundRect(80,330-(1-0)*0-f*290-0,40,f*290+20,18);x.fill();x.beginPath();x.arc(100,370,32,0,7);x.fill();x.fillStyle='#fff';x.font='700 30px sans-serif';x.textAlign='center';x.fillText(Math.round(T)+'°C',100,415);tx.needsUpdate=true;};
  return{start(){S={t:0,T0:clamp(values.temperature||34,15,45),mins:clamp(values.minutes||20,1,60),done:false};hist=[];},
  step(dt){const s=S;s.t+=dt;const fr=clamp(s.t/9,0,1),minNow=s.mins*fr;const Tx=s.T0+Math.min(25,minNow*.55)*(minNow>=s.mins?1:1)*1+(s.mins*.55>25?0:0);const Tin=s.T0+Math.min(25,minNow*.55);draw(Tin);const a=s.t*.12;
    car.group.rotation.y=0;sun.position.y=Math.sin(s.t*.3)*.1;
    const hf=clamp((Tin-28)/25,0,1),pul=.5+.5*Math.sin(s.t*4);hsp.forEach((q,i)=>{q.material.opacity=hf*(.22+.1*Math.sin(s.t*3+i));q.material.color.setHex(hf<.6?0xff9a30:0xff4a20);});hl.intensity=hf*5;hot.forEach(m=>{m.emissive.setHex(0xff5a18);m.emissiveIntensity=hf*.5;});
    if(!hist.length||minNow-hist[hist.length-1][0]>=s.mins/60)hist.push([minNow,Tin]);drawChart(s.mins,s.T0,Tin);
    pts.material.opacity=.15+.7*hf;const a2=pg.attributes.position.array;for(let i=0;i<NP;i++){a2[i*3+1]+=dt*pv[i]*(.25+hf*1.4);if(a2[i*3+1]>2.4)a2[i*3+1]=.4;a2[i*3]+=Math.sin(s.t*2+i)*dt*.04;}pg.attributes.position.needsUpdate=true;
    bm.forEach(m=>{if(m.emissive){m.emissive.setHex(0xff2a10);m.emissiveIntensity=hf*(.35+.35*pul);}});sunS.material.opacity=.8+.2*Math.sin(s.t*1.3);sunS.scale.setScalar(5+.3*Math.sin(s.t*1.3));
setText(gl,T('sc.4.54.1',[minNow.toFixed(0),Tin.toFixed(0),s.T0]),Tin>40?'rgba(200,40,30,.92)':'rgba(10,14,22,.88)');if(fr>=1&&s.t>11)s.done=true;
    return{follow:V3(Math.sin(a)*6.4+.6,2.3,Math.cos(a)*6.4),look:V3(.3,1.0,-.1),fov:40,speed:0,dist:0,info:s.done?T('sc.4.55.1',[s.T0,(s.T0+Math.min(25,s.mins*.55)).toFixed(0),s.mins]):null,done:s.done};}};},
async fourstroke(c){const {world,scene,label,setText,values}=c;
  const mt=(col,r=.35,m=.9)=>new THREE.MeshStandardMaterial({color:col,roughness:r,metalness:m,envMapIntensity:1.3});
  const steel=mt(0x9aa3ad),dark=mt(0x30353d,.5,.8),gold=mt(0xd0a640,.3,.95),glass=new THREE.MeshPhysicalMaterial({color:0xcfe6f5,transparent:true,opacity:.16,roughness:.04,metalness:0,side:2,depthWrite:false,envMapIntensity:1.6});
  const g=new THREE.Group();world.add(g);const YC=.9,R=.42,Lr=1.25,BR=.6,HEAD=3.05;
  // block: back half-shell, rear plate, crankcase
  const shell=new THREE.Mesh(new THREE.CylinderGeometry(.8,.8,1.5,56,1,false,Math.PI/2,Math.PI),mt(0x59616c,.45,.8));shell.position.set(0,2.35,0);shell.material.side=2;g.add(shell);
  const back=new THREE.Mesh(new THREE.BoxGeometry(2.4,5.1,.2),mt(0x2a2e35,.6,.6));back.position.set(0,2.3,-.95);g.add(back);
  const liner=new THREE.Mesh(new THREE.CylinderGeometry(BR+.02,BR+.02,1.5,48,1,true),glass);liner.position.set(0,2.35,0);g.add(liner);
  const cc=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,1.15,48,1,false,Math.PI/2,Math.PI),mt(0x4a525c,.5,.8));cc.position.set(0,.85,0);cc.material.side=2;g.add(cc);
  const headB=new THREE.Mesh(new THREE.BoxGeometry(1.7,.6,1.35),mt(0x6a727d,.4,.85));headB.position.set(0,HEAD+.3,-.1);g.add(headB);
  const hs=new THREE.Mesh(new THREE.BoxGeometry(1.7,.04,1.4),new THREE.MeshStandardMaterial({color:0x222,roughness:.8}));hs.position.set(0,HEAD-.02,-.1);g.add(hs);
  // crank assembly
  const crank=new THREE.Group();crank.position.set(0,YC,0);g.add(crank);
  const web=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.16,48),dark);web.rotation.x=Math.PI/2;web.position.z=-.12;crank.add(web);
  const cw=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.18,32,1,false,Math.PI*.55,Math.PI*.9),mt(0x8a8f96,.35,.9));cw.rotation.x=Math.PI/2;cw.position.z=-.12;cw.rotation.z=0;crank.add(cw);
  const pin=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,.34,24),steel);pin.rotation.x=Math.PI/2;pin.position.set(0,R,0);crank.add(pin);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.9,24),steel);shaft.rotation.x=Math.PI/2;shaft.position.z=-.5;crank.add(shaft);
  const fw=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.0,.16,64),mt(0x3b4048,.35,.9));fw.rotation.x=Math.PI/2;fw.position.z=-.6;crank.add(fw);
  for(let i=0;i<42;i++){const a=i/42*Math.PI*2;const t=new THREE.Mesh(new THREE.BoxGeometry(.1,.08,.16),mt(0x4a5059));t.position.set(Math.cos(a)*1.02,Math.sin(a)*1.02,-.6);t.rotation.z=a;crank.add(t);}
  const dot=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.18,16),new THREE.MeshBasicMaterial({color:0xff5a3a}));dot.rotation.x=Math.PI/2;dot.position.set(0,.88,-.6);crank.add(dot);
  // piston + rod
  const piston=new THREE.Group();g.add(piston);const pb=new THREE.Mesh(new THREE.CylinderGeometry(BR-.02,BR-.02,.55,48),gold);pb.position.y=0;piston.add(pb);for(const dy of[.2,.1]){const rg=new THREE.Mesh(new THREE.TorusGeometry(BR-.02,.018,8,48),dark);rg.rotation.x=Math.PI/2;rg.position.y=dy;piston.add(rg);}
  const crown=new THREE.Mesh(new THREE.SphereGeometry(BR-.02,32,10,0,Math.PI*2,0,.3),gold);crown.scale.y=.45;crown.position.y=.275;piston.add(crown);const wp=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,1.0,16),steel);wp.rotation.x=Math.PI/2;wp.position.y=-.05;piston.add(wp);
  const rod=new THREE.Mesh(new THREE.BoxGeometry(.13,1,.1),mt(0xb4bcc6,.3,.95));g.add(rod);
  // gas + flame + spark + light
  const gas=new THREE.Mesh(new THREE.CylinderGeometry(BR-.03,BR-.03,1,40),new THREE.MeshBasicMaterial({color:0x7fc8ff,transparent:true,opacity:.2,depthWrite:false}));g.add(gas);
  const flame=new THREE.Mesh(new THREE.SphereGeometry(.5,24,18),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));g.add(flame);
  const plug=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.5,16),mt(0xe6e6e0,.3,.1));plug.position.set(0,HEAD+.85,0);g.add(plug);const plugTip=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.25,10),steel);plugTip.position.set(0,HEAD-.1,0);g.add(plugTip);
  const spark=new THREE.Mesh(new THREE.SphereGeometry(.1,12,10),new THREE.MeshBasicMaterial({color:0xaee0ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));spark.position.set(0,HEAD-.22,0);g.add(spark);
  const fl=new THREE.PointLight(0xff8a2a,0,9,1.6);fl.position.set(0,HEAD-.5,.2);g.add(fl);
  // valves, springs and cams
  const mkValve=(x,col)=>{const v=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.5,12),steel);st.position.y=.75;v.add(st);const ds=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.05,32),mt(col,.3,.9));ds.position.y=0;v.add(ds);const cone=new THREE.Mesh(new THREE.CylinderGeometry(.03,.2,.07,32),mt(col,.3,.9));cone.position.y=.05;v.add(cone);v.position.set(x,HEAD-.02,0);g.add(v);
    const pts=[];for(let i=0;i<=60;i++){const a=i/60*Math.PI*2*6;pts.push(V3(Math.cos(a)*.11,i/60*.55,Math.sin(a)*.11));}const sp=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,.012,6),mt(0xcfd4da,.3,.9));sp.position.set(x,HEAD+.58,0);g.add(sp);v.userData.sp=sp;return v;};
  const vI=mkValve(-.3,0x5ab0ff),vE=mkValve(.3,0xff8a3a);
  const mkCam=(x)=>{const sh=new THREE.Shape();for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,r=.17+.13*Math.pow(Math.max(0,Math.cos(a)),6);const px=Math.cos(a)*r,py=Math.sin(a)*r;i?sh.lineTo(px,py):sh.moveTo(px,py);}const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.22,bevelEnabled:false}),mt(0xb0b8c2,.3,.95));m.position.set(x,HEAD+1.55,-.1);g.add(m);return m;};
  const camI=mkCam(-.3),camE=mkCam(.3);const camShaft=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.6,12),steel);camShaft.rotation.z=Math.PI/2;camShaft.position.set(0,HEAD+1.55,0);g.add(camShaft);
  const rockers=[0,1].map(i=>{const r=new THREE.Mesh(new THREE.BoxGeometry(.5,.07,.12),mt(0x9aa3ad,.4,.9));r.position.set((i?.3:-.3),HEAD+1.3,0);g.add(r);return r;});
  // intake / exhaust runners
  const inC=new THREE.CatmullRomCurve3([V3(-3,3.8,0),V3(-1.9,3.95,0),V3(-.9,3.8,0),V3(-.42,3.5,0),V3(-.3,3.05,0),V3(-.28,2.5,0),V3(-.1,2.2,0)]);
  const exC=new THREE.CatmullRomCurve3([V3(.1,2.2,0),V3(.28,2.5,0),V3(.3,3.05,0),V3(.42,3.5,0),V3(.9,3.8,0),V3(1.9,3.95,0),V3(3,3.8,0)]);
  const tubeI=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(inC.points.slice(0,5)),60,.2,20),new THREE.MeshPhysicalMaterial({color:0x7fc8ff,transparent:true,opacity:.22,roughness:.05,side:2,depthWrite:false}));g.add(tubeI);
  const tubeE=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(exC.points.slice(2)),60,.2,20),new THREE.MeshPhysicalMaterial({color:0xffa060,transparent:true,opacity:.22,roughness:.05,side:2,depthWrite:false}));g.add(tubeE);
  // particles along the flow paths
  const NP=90;const mkPts=(col)=>{const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NP*3),3));const p=new THREE.Points(gm,new THREE.PointsMaterial({color:col,size:.07,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));p.frustumCulled=false;g.add(p);return p;};
  const pI=mkPts(0x9fd8ff),pE=mkPts(0xb8a898);const uI=new Float32Array(NP).map(()=>Math.random()),uE=new Float32Array(NP).map(()=>Math.random()),jI=[...Array(NP)].map(()=>V3((Math.random()-.5)*.25,(Math.random()-.5)*.1,(Math.random()-.5)*.25)),jE=[...Array(NP)].map(()=>V3((Math.random()-.5)*.25,(Math.random()-.5)*.1,(Math.random()-.5)*.25));
  // pedestal + labels
  const ped=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.8,.18,64),mt(0x1a1e26,.4,.8));ped.position.y=-.1;ped.receiveShadow=true;g.add(ped);
  const nameL=label('',{w:520,h:72,fs:30});nameL.position.set(0,5.3,.5);g.add(nameL);
  const sub=label('',{w:640,h:56,fs:22});sub.position.set(0,-.7,1.8);g.add(sub);
  g.traverse(o=>{if(o.isMesh&&o.material&&o.material.opacity===undefined||o.isMesh&&!o.material.transparent){o.castShadow=true;}});
  const NAMES=['1 · INTAKE','2 · COMPRESSION','3 · POWER','4 · EXHAUST'],DESC=['Piston moves down · intake valve open · fuel-air mix is drawn in','Both valves shut · piston rises · mixture is squeezed and heats up','Spark ignites the mixture · expanding gas pushes the piston down','Piston rises · exhaust valve open · burnt gas is pushed out'];
  let S;const TAU=Math.PI*2;
  return{live:true,start(){S={t:0,th:Math.PI*.25,last:-1,free:false,ph:0};},
  step(dt){const s=S;s.t+=dt;const run=!!values.running,spd=clamp(values.speed||1,.5,2),tgt=clamp(Math.round(values.stroke||0),0,3);
    if(run){s.th=(s.th+TAU/ (5/spd) *dt)%(4*Math.PI);s.free=true;}
    else{const k=s.free?(()=>{s.free=false;return 0;})():0;const want=tgt*Math.PI+Math.PI*(.5+.45*Math.sin(s.t*1.6*spd));const cur=s.th;let d=want-cur;d=((d+2*Math.PI*2)%(4*Math.PI))-2*Math.PI;if(s.th>want+Math.PI*2)d=want-cur;s.th+=clamp(d,-dt*9,dt*9);s.th=(s.th+4*Math.PI)%(4*Math.PI);}
    const th=s.th,stroke=Math.floor(th/Math.PI)%4;if(run&&stroke!==s.last&&typeof values.onStroke==='function'){values.onStroke(stroke);}s.last=stroke;
    const ang=th%TAU;crank.rotation.z=-ang;const cx=Math.sin(ang)*R,cy=YC+Math.cos(ang)*R;const py=cy+Math.sqrt(Lr*Lr-cx*cx);piston.position.set(0,py,0);
    rod.position.set(cx/2,(cy+py)/2,.14);rod.scale.y=Math.hypot(cx,py-cy);rod.rotation.z=Math.atan2(cx,py-cy)*-1;
    // valves
    const bump=(a0,a1)=>{let x=((th-a0)+4*Math.PI)%(4*Math.PI);const w=a1-a0;return x<w?Math.pow(Math.sin(x/w*Math.PI),.6):0;};
    const liftI=bump(-.25+4*Math.PI,Math.PI+.35+4*Math.PI),liftE=bump(3*Math.PI-.35,4*Math.PI+.25);
    vI.position.y=HEAD-.02-liftI*.2;vE.position.y=HEAD-.02-liftE*.2;vI.userData.sp.scale.y=1-liftI*.25;vE.userData.sp.scale.y=1-liftE*.25;camI.rotation.z=-th/2;camE.rotation.z=-th/2+ (Math.PI*1.5);
    rockers[0].rotation.z=liftI*.12;rockers[1].rotation.z=-liftE*.12;
    // gas
    const crownY=py+.32,gap=Math.max(.05,HEAD-crownY);gas.scale.set(1,gap,1);gas.position.y=crownY+gap/2;
    const pw=th-2*Math.PI;const burn=(stroke===2)?clamp(pw/(Math.PI*.55),0,1):0;
    const sparkOn=(th>2*Math.PI-.22&&th<2*Math.PI+.12);spark.material.opacity=sparkOn?(.6+.4*Math.random()):0;spark.scale.setScalar(.8+Math.random()*.5);
    let col=0x7fc8ff,op=.18;if(stroke===0){col=0x9fd8ff;op=.16+.1*(th/Math.PI);}else if(stroke===1){const k=(th-Math.PI)/Math.PI;col=new THREE.Color(0x7fc8ff).lerp(new THREE.Color(0x5b7cff),k).getHex();op=.28+.3*k;}else if(stroke===2){const k=clamp((th-2*Math.PI)/Math.PI,0,1);col=new THREE.Color(0xffc878).lerp(new THREE.Color(0xc06030),k).getHex();op=.35*(1-k*.6);}else{const k=(th-3*Math.PI)/Math.PI;col=0xb0a49a;op=.3*(1-k*.7);}
    gas.material.color.set(col);gas.material.opacity=op;
    const fk=stroke===2?Math.sin(clamp(burn,0,1)*Math.PI*.5):0,fade=stroke===2?1-clamp((th-2.6*Math.PI)/(.4*Math.PI),0,1):(stroke===1&&th>2*Math.PI-.3?0:0);flame.visible=stroke===2||(stroke===1&&false);
    flame.scale.set(1.2*fk+.05,Math.max(.05,gap*1.1)*fk+.02,1.2*fk+.05);flame.position.set(0,crownY+Math.max(.05,gap)/2,0);flame.material.opacity=stroke===2?.85*(1-clamp((th-2.55*Math.PI)/(.45*Math.PI),0,1))*(.5+.5*Math.min(1,burn*2)):0;flame.material.color.set(new THREE.Color(0xfff0b0).lerp(new THREE.Color(0xff5a1a),clamp((th-2*Math.PI)/(Math.PI*.9),0,1)));
    fl.intensity=stroke===2?60*(1-clamp((th-2.2*Math.PI)/(.8*Math.PI),0,1))*(.3+.7*Math.min(1,burn*3)):0;
    // particles
    const pos=(pts,u,jt,cur,flow)=>{const a=pts.geometry.attributes.position.array;for(let i=0;i<NP;i++){u[i]+=dt*(.25+flow*1.6);if(u[i]>1)u[i]-=1;const q=cur.getPoint(u[i]);a[i*3]=q.x+jt[i].x;a[i*3+1]=q.y+jt[i].y;a[i*3+2]=q.z+jt[i].z;}pts.geometry.attributes.position.needsUpdate=true;pts.material.opacity=clamp(flow*1.6,0,.9);};
    pos(pI,uI,jI,inC,liftI);pos(pE,uE,jE,exC,liftE);
    setText(nameL,NAMES[stroke],stroke===2?'rgba(190,70,20,.92)':'rgba(10,14,22,.88)');setText(sub,DESC[stroke],'rgba(10,14,22,.82)');
    const a2=Math.sin(s.t*.18)*.55;return{follow:V3(Math.sin(a2)*7.6,3.2+Math.sin(s.t*.12)*.3,Math.cos(a2)*7.6),look:V3(0,2.5,0),fov:38,speed:0,dist:0,info:null,done:false};}};},
async tyre(c){const {world,label,setText,values,lab,car}=c;if(car&&car.group)car.group.visible=false;const gl=label('',{w:540,h:64,fs:24});world.add(gl);
  const wheelProp=await loadProp('/models/car-wheel-and-tire.glb',.68,'y');wheelProp.position.y=-.34;wheelProp.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.envMapIntensity=2.4;if('roughness' in o.material)o.material.roughness=.55;}});const wheelPivot=new THREE.Group();wheelPivot.rotation.y=Math.PI/2;wheelPivot.add(wheelProp);
  const mkT=(r,wd,col)=>{const g=new THREE.Group();const w=wheelPivot.clone(true);w.scale.setScalar(r/.34);g.add(w);g.userData={tire:w};return g;};
  const A=mkT(.34,.3,0xc0c5cc),B=mkT(.34,.3,0xc0c5cc);const wA=new THREE.Group(),wB=new THREE.Group();wA.add(A);wB.add(B);world.add(wA,wB);
  const dimG=new THREE.Group();world.add(dimG);const dimMat=new THREE.MeshBasicMaterial({color:0xffd24a,depthTest:false,transparent:true,opacity:.95});
  const bar=(w,h)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.01),dimMat);m.renderOrder=29;dimG.add(m);return m;};
  const mkDim=()=>{const lb=label('',{w:210,h:56,fs:26});lb.scale.multiplyScalar(.5);dimG.add(lb);return{v:bar(.018,1),t:bar(.16,.018),b:bar(.16,.018),lb};};
  const dA=mkDim(),dB=mkDim(),refL=bar(1,.01);refL.material=dimMat.clone();refL.material.opacity=.5;
  const placeDim=(d,x,r,txt)=>{d.v.position.set(x,r,.2);d.v.scale.y=2*r;d.t.position.set(x,2*r,.2);d.b.position.set(x,0,.2);d.lb.position.set(x,2*r+.17,.2);setText(d.lb,txt,'rgba(60,45,0,.92)');};
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x2ee59d,transparent:true,opacity:.8}));patch.rotation.x=-Math.PI/2;patch.position.y=.012;world.add(patch);
  const mk=(n)=>{const m=new THREE.Group();const f=new THREE.Mesh(new THREE.BoxGeometry(.04,.02,.3),std(0xf4f0dc));f.position.y=.01;m.add(f);return m;};let S;
  return{start(){S={t:0,ph:0,done:false};},
  step(dt){const s=S;s.t+=dt;let txt='',info=null;const sp=2.4;
    if(lab==='tyrepressure'){dimG.visible=false;const p=clamp(values.pressure||30,18,42),ld=clamp(values.load||100,25,200)/100,F=1400*G/4*ld,area=F/(p*6895)*1e4,sq=clamp(1-(p-18)/24,0,1)*.9+.1;wB.visible=false;wA.position.set(0,.34-sq*.04,0);A.scale.set(1,1-sq*.1,1);s.ph+=sp/.34*dt;A.rotation.z=-s.ph;const len=Math.sqrt(area*1.6),wid=area/len;patch.visible=true;patch.scale.set(.3,clamp(len/100,.06,.4),1);patch.position.set(0,.012,0);patch.material.color.set(p<24?0xff5a3a:p>37?0xffc02e:0x2ee59d);
      txt=T('sc.4.142.1',[p,area.toFixed(0),len.toFixed(0),wid.toFixed(0)]);if(s.t>9){s.done=true;info=p<26?T('sc.4.142.2'):p>37?T('sc.4.142.3'):T('sc.4.142.4');}
      return{follow:V3(2.2,.6,2.6),look:V3(0,.3,0),fov:34,speed:0,dist:0,info,done:s.done,hud:txt};}
    const ch=clamp(values.change||5,-10,15)/100;wA.visible=wB.visible=true;patch.visible=false;const mmA=clamp(values.diameter||600,300,900),rA=mmA/2000,rB=rA*(1+ch);A.scale.setScalar(rA/.34);B.scale.setScalar(rB/.34);wA.position.set(-.62,rA,0);wB.position.set(.62,rB,0);dimG.visible=true;placeDim(dA,-.62-rA-.12,rA,'Ø '+mmA.toFixed(0)+' mm');placeDim(dB,.62+rB+.12,rB,'Ø '+(mmA*(1+ch)).toFixed(0)+' mm');refL.position.set(0,2*rA,.2);refL.scale.x=1.6+rA+rB;s.ph+=7*dt;A.rotation.z=-s.ph;B.rotation.z=-s.ph;
    txt=`speedo 100 km/h · actual ${(100*(1+ch)).toFixed(1)} km/h · after 8 s B is ${(s.ph*(rB-rA)).toFixed(1)} m ahead`;if(s.t>9){s.done=true;info=T('sc.4.145.1',[(ch*100).toFixed(0),(ch*100).toFixed(0)]);}
    return{follow:V3(.12,.5,3.5),look:V3(0,.36,0),fov:36,speed:0,dist:0,info,done:s.done,hud:txt};}};},
};
