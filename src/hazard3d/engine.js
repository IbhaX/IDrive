import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildWorld,WX,WZ,SX,SZ} from './world';
import {carFromGLB,buildBus,buildTruck,buildAuto,buildBike,buildCycle,buildBall,buildCarFallback,paintMat,lamp} from './vehicles';
import {buildPerson,buildCow,buildDog} from './life';
import {Puffs,Shards,Sound} from './fx';

export const supported=()=>{try{const c=document.createElement('canvas');return !!(window.WebGL2RenderingContext&&c.getContext('webgl2'));}catch(e){return false;}};

const BASE_MS=12.4;                    // scenery speed at timeScale 1 (~45 km/h)
const EGO={x:WX(150),z:WZ(500)};
const hash=s=>[...String(s)].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,7);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const smooth=t=>t*t*(3-2*t);

const MOODS={
  day:{el:44,az:150,turb:6,ray:1.4,mie:.004,g:.82,sunI:3.0,sun:0xfff0da,hemi:[0xcfe4ff,0x7b8a5e,.55],fog:0xbfd3e6,den:.0046,exp:.48,bloom:.10,env:1},
  night:{el:-5,az:200,turb:2,ray:.25,mie:.002,g:.8,sunI:.0,sun:0x8fb0ff,moon:.55,hemi:[0x253a63,0x05070b,.55],fog:0x070b15,den:.0105,exp:.95,bloom:.55,env:.2},
  rain:{el:26,az:150,turb:18,ray:.35,mie:.05,g:.7,sunI:.9,sun:0xc9d4e0,hemi:[0xaab6c4,0x59605a,1.0],fog:0x8c97a3,den:.0125,exp:.62,bloom:.28,env:.8},
  fog:{el:22,az:150,turb:20,ray:.25,mie:.08,g:.6,sunI:.7,sun:0xe4e6e6,hemi:[0xc8cdd0,0x7d8278,1.0],fog:0xc3c9cd,den:.030,exp:.62,bloom:.15,env:.7},
};
const FOOT={car:[2.2,.92],bus:[5.3,1.28],truck:[4.1,1.24],auto:[1.4,.7],bike:[1.0,.38],cycle:[.92,.3],ped:[.22,.24],cow:[1.0,.36],dog:[.45,.16],ball:[.11,.11],ego:[2.2,.92]};
const VUL={ped:[22,6],cow:[30,7],dog:[18,6],bike:[24,6],cycle:[20,6]};
const NAME={ped:'Pedestrian',cow:'Cow',dog:'Dog',bike:'Motorcyclist',cycle:'Cyclist',car:'Car driver',bus:'Bus driver',truck:'Truck driver',auto:'Auto driver'};
const PH0={speed:0,grip:1,brake:1,mass:1500,react:0,steer:1};const PH={...PH0};
const MASS={car:1400,ego:1500,bus:11000,truck:9000,auto:450,bike:260,cycle:100,ped:70,cow:420,dog:20,ball:.4};
const CLEAR=.03;
/* Rapier rigid-body solver (lazy; engine falls back to the scripted impulse model until it is ready) */
let RP=null;
import('@dimforge/rapier3d-compat').then(async m=>{const R=m.default||m;await R.init();RP=R;}).catch(()=>{});
const qy=a=>({x:0,y:Math.sin(-a/2),z:0,w:Math.cos(a/2)});
const obb=o=>{const f=FOOT[o.kind]||FOOT.car,s=o.sc||1;return{x:o.X,z:o.Z,y:o.Y,hl:f[0]*s*(o.ls||1)+CLEAR,hw:f[1]*s+CLEAR};};
function overlap(a,b){
  const ax=[[Math.sin(a.y),-Math.cos(a.y)],[Math.cos(a.y),Math.sin(a.y)]],bx=[[Math.sin(b.y),-Math.cos(b.y)],[Math.cos(b.y),Math.sin(b.y)]];
  const dx=b.x-a.x,dz=b.z-a.z;
  for(const n of ax.concat(bx)){const d=Math.abs(dx*n[0]+dz*n[1]);
    const ra=a.hl*Math.abs(ax[0][0]*n[0]+ax[0][1]*n[1])+a.hw*Math.abs(ax[1][0]*n[0]+ax[1][1]*n[1]);
    const rb=b.hl*Math.abs(bx[0][0]*n[0]+bx[0][1]*n[1])+b.hw*Math.abs(bx[1][0]*n[0]+bx[1][1]*n[1]);
    if(d>ra+rb)return false;}
  return true;
}
function resolveContacts(bodies){
  for(let pass=0;pass<3;pass++){let any=false;
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
      const A=bodies[i],B=bodies[j];if((A.kind==='ball'&&B.kind==='ped')||(B.kind==='ball'&&A.kind==='ped'))continue;
      if(A.free||B.free)continue;
      if(!overlap(obb(A),obb(B)))continue;any=true;
      const sa=A.fixed?-1:Math.hypot(A.vx||0,A.vz||0),sb=B.fixed?-1:Math.hypot(B.vx||0,B.vz||0);
      const m=sb>sa||(sb===sa&&!B.fixed)?B:A,other=m===A?B:A;if(m.fixed)continue;
      const sp=Math.hypot(m.vx||0,m.vz||0);const u=sp>1e-4?[-m.vx/sp,-m.vz/sp]:[-Math.sin(m.Y),Math.cos(m.Y)];
      const x0=m.X,z0=m.Z,oo=obb(other);let lo=0,hi=2*(FOOT[m.kind]||FOOT.car)[0]+2*(FOOT[other.kind]||FOOT.car)[0]+3;
      for(let k=0;k<18;k++){const mid=(lo+hi)/2;m.X=x0+u[0]*mid;m.Z=z0+u[1]*mid;if(overlap(obb(m),oo))lo=mid;else hi=mid;}
      m.X=x0+u[0]*hi;m.Z=z0+u[1]*hi;m.contact=true;other.contact=true;}
    if(!any)break;}
}
function pickTier(opt){
  let q=opt&&opt.quality;try{q=q||localStorage.getItem('idrive-hz-quality');}catch(e){}
  if(q==='low'||q==='mid'||q==='high')return q;
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&Math.min(innerWidth,innerHeight)<820);
  const cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||4;
  if(mobile)return cores>=8&&mem>=6?'mid':'low';
  return cores>=6?'high':'mid';
}
const TIERS={
  high:{pr:2,shadow:2048,post:true,samples:4,mirror:1,rain:1800,bloom:true,decorShadow:true},
  mid:{pr:1.5,shadow:1024,post:true,samples:2,mirror:2,rain:1100,bloom:true,decorShadow:true},
  low:{pr:1,shadow:0,post:false,samples:0,mirror:0,rain:600,bloom:false,decorShadow:false},
};

export async function mount(canvas,scen,state,opts={}){
  if(!supported())return null;
  Object.assign(PH,PH0,opts.physics||{});
  let tier=pickTier(opts);let T={...TIERS[tier]};
  const moodKey=MOODS[scen.mood]?scen.mood:'day';const mood=MOODS[moodKey];
  const night=moodKey==='night',rainy=moodKey==='rain',foggy=moodKey==='fog';
  const lit=night||rainy||foggy;

  /* ---------- renderer ---------- */
  const renderer=new THREE.WebGLRenderer({canvas,antialias:!T.post,alpha:false,powerPreference:'high-performance',stencil:false});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=mood.exp;
  renderer.shadowMap.enabled=T.shadow>0;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(T.pr,window.devicePixelRatio||1));
  const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(mood.fog,mood.den);

  /* ---------- sky + image based lighting ---------- */
  const sky=new Sky();sky.scale.setScalar(4500);
  const sunDir=new THREE.Vector3();const phi=THREE.MathUtils.degToRad(90-mood.el),theta=THREE.MathUtils.degToRad(mood.az);sunDir.setFromSphericalCoords(1,phi,theta);
  const su=sky.material.uniforms;su.turbidity.value=mood.turb;su.rayleigh.value=mood.ray;su.mieCoefficient.value=mood.mie;su.mieDirectionalG.value=mood.g;su.sunPosition.value.copy(sunDir);
  scene.add(sky);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const envScene=new THREE.Scene();const sky2=new Sky();sky2.scale.setScalar(4500);Object.keys(su).forEach(k=>{if(sky2.material.uniforms[k]&&su[k].value!==undefined){const v=su[k].value;sky2.material.uniforms[k].value=v.clone?v.clone():v;}});envScene.add(sky2);
  const envRT=pmrem.fromScene(envScene,.02);scene.environment=envRT.texture;scene.environmentIntensity=mood.env;
  sky2.geometry.dispose();sky2.material.dispose();
  // real HDRI image-based lighting (Poly Haven CC0) replaces the procedural env once loaded
  let hdrRT=null,hdrDead=false;
  new RGBELoader().load(night?'/hdri/night.hdr':(moodKey==='rain'||moodKey==='fog')?'/hdri/overcast.hdr':'/hdri/day.hdr',tx=>{if(hdrDead){tx.dispose();return;}tx.mapping=THREE.EquirectangularReflectionMapping;hdrRT=pmrem.fromEquirectangular(tx);tx.dispose();scene.environment=hdrRT.texture;},undefined,()=>{});
  // stars at night
  let stars=null;if(night){const g=new THREE.BufferGeometry();const n=900,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,e=Math.random()*1.2+.15,r=2000;p[i*3]=Math.cos(a)*Math.cos(e)*r;p[i*3+1]=Math.sin(e)*r;p[i*3+2]=Math.sin(a)*Math.cos(e)*r;}g.setAttribute('position',new THREE.BufferAttribute(p,3));stars=new THREE.Points(g,new THREE.PointsMaterial({color:0xdde6ff,size:2.2,sizeAttenuation:false,fog:false,transparent:true,opacity:.8}));scene.add(stars);}

  /* ---------- lights ---------- */
  const hemi=new THREE.HemisphereLight(mood.hemi[0],mood.hemi[1],mood.hemi[2]);scene.add(hemi);
  const sun=new THREE.DirectionalLight(mood.sun,night?(mood.moon||.5):mood.sunI);
  const sunOff=night?new THREE.Vector3(-30,50,-20):sunDir.clone().multiplyScalar(80);
  sun.castShadow=T.shadow>0;if(T.shadow){sun.shadow.mapSize.set(T.shadow,T.shadow);const s=sun.shadow.camera;s.left=-34;s.right=34;s.top=34;s.bottom=-34;s.near=1;s.far=200;sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;sun.shadow.radius=3;}
  scene.add(sun,sun.target);

  /* ---------- world ---------- */
  const world=buildWorld(scen,{tier,mood:moodKey});scene.add(world.root);
  world.root.traverse(o=>{if(o.isMesh&&!T.decorShadow&&world.decor.children.includes(o))o.castShadow=false;});

  /* ---------- FX ---------- */
  const smoke=new Puffs(scene,380,false),glow=new Puffs(scene,200,true);
  const glassFx=new Shards(scene,170,{glass:true}),debrisFx=new Shards(scene,110,{glass:false});
  const sound=new Sound();sound.on=opts.audio!==false;

  /* ---------- actors ---------- */
  const actorRoot=new THREE.Group();scene.add(actorRoot);
  const hash7=hash(scen.id);
  const tailSprite=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
  const mkGlow=(col,size)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tailSprite,color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(size);return s;};
  const personKind=a=>{const id=scen.id,k=a.id;
    if(/school/.test(id)||(/ball|child/.test(id)&&k==='kid')||/^kid|child/.test(k))return{kind:'child'};
    if(/elderly/.test(id))return{kind:'elder'};
    if(/worker/.test(id))return{kind:'worker'};
    if(/umbrella/.test(id))return{kind:'adult',umbrella:true};
    if(/phone/.test(id))return{kind:'adult',phone:true};
    if(/festival/.test(id))return{kind:k==='p2'?'mundu':'adult'};
    if(/cattle|herd/.test(id)&&k==='herd')return{kind:'mundu',stick:true};
    if(/bus-stop/.test(id))return{kind:(hash(k)%3===0)?'woman':'adult'};
    return{kind:'adult'};};
  async function makeActor(a){
    const o={a,id:a.id,kind:a.kind,yaw:null,phase:0,last:null,X:0,Z:0,Y:0,vx:0,vz:0,sc:1,ls:1,moving:false,contact:false,spd:0,tilt:0,pitch:0,heads:[],tails:[],lights:[],wheelAng:0};
    const g=new THREE.Group();o.group=g;
    const VIV=['#c1121f','#1d5fd1','#e8a317','#0f8f5f','#8a2be2','#e4572e'];let col=a.color||'#64748b';{const cc=new THREE.Color(col),hs={};cc.getHSL(hs);if(hs.s<.35&&hs.l<.8)col=VIV[hash(scen.id+a.id)%VIV.length];}
    const seed=hash(scen.id+a.id);
    switch(a.kind){
      case'car':{let v;const emergency=scen.id==='ambulance';try{v=await carFromGLB(emergency?'sedan':(seed%2?'suv':'sedan'),emergency?'#d9dee3':col,{emergency});}catch(e){console.warn('carFromGLB failed',e);v=buildCarFallback(col);}o.v=v;break;}
      case'bus':o.v=buildBus(col);o.ls=.73;break;
      case'truck':o.v=buildTruck(col,a.id);o.ls=/trac/.test(a.id)?1:.86;break;
      case'auto':o.v=buildAuto(col);break;
      case'bike':{const v=buildBike(col,a.id);const r=buildPerson({id:a.id+'r',kind:'adult',color:col});seatRider(r,v,.14);v.group.add(r.group);o.rider=r;o.v=v;break;}
      case'cycle':{const v=buildCycle(col);const r=buildPerson({id:a.id+'c',kind:'adult'});seatRider(r,v,.1,true);v.group.add(r.group);o.rider=r;o.v=v;break;}
      case'ball':o.v=buildBall();break;
      case'ped':{const pk=personKind(a);o.p=buildPerson({id:a.id,scen:scen.id,color:a.color,...pk});o.sc=o.p.height/1.7;break;}
      case'cow':o.p=buildCow(a.id);break;
      case'dog':o.p=buildDog();break;
      default:o.v=buildAuto(col);
    }
    if(o.v){g.add(o.v.group);o.h=o.v.height;o.r=Math.max(o.v.length,o.v.width)*.5*o.ls;o.v.group.scale.setScalar(o.ls);
      if(o.ls!==1){o.v.group.scale.setScalar(o.ls);}
      // light glows
      (o.v.head||[]).forEach(p=>{const s=mkGlow(0xfff0d0,1.0);s.position.set(p[0],p[1],p[2]);o.v.group.add(s);o.heads.push(s);});
      (o.v.tail||[]).forEach(p=>{const s=mkGlow(0xff1a10,.8);s.position.set(p[0],p[1],p[2]);o.v.group.add(s);o.tails.push(s);});
    }else{g.add(o.p.group);o.h=o.p.height;o.r=o.p.r;}
    actorRoot.add(g);return o;
  }
  function seatRider(r,v,zoff,cycle=false){
    const rg=r.rig;const g=r.group;g.position.set(0,cycle?.33:.38,.18+zoff);g.rotation.y=0;
    rg.hips.position.y=rg.hipY*.62;rg.body.rotation.x=cycle?-.28:-.18;
    rg.legs.forEach((l,i)=>{l.th.rotation.x=cycle?1.0:1.15;l.kn.rotation.x=cycle?-1.5:-1.2;l.th.position.x=(i?1:-1)*.12;});
    rg.arms.forEach(a=>{a.sh.rotation.x=cycle?1.25:1.05;a.el.rotation.x=-.2;});
    r.seated=true;r.pedal=cycle;
    if(!cycle){const helm=new THREE.Mesh(new THREE.SphereGeometry(.125,16,12),new THREE.MeshPhysicalMaterial({color:0x111,roughness:.2,metalness:.2,clearcoat:1}));helm.scale.set(1,.95,1.08);helm.position.set(0,.1,0);r.rig.head.add(helm);}
  }
  const actors=[];
  for(const a of scen.actors)actors.push(await makeActor(a));
  const health=new Map();{const cnt={};actors.forEach(o=>{if(o.kind==='ball')return;cnt[o.kind]=(cnt[o.kind]||0)+1;});const seen={};health.set('ego',{id:'ego',kind:'ego',name:'You (driver)',surv:1,hit:false,kmh:0});actors.forEach(o=>{if(o.kind==='ball')return;seen[o.kind]=(seen[o.kind]||0)+1;health.set(o.id,{id:o.id,kind:o.kind,name:(NAME[o.kind]||o.kind)+(cnt[o.kind]>1?' '+seen[o.kind]:''),surv:1,hit:false,kmh:0});});}
  if(opts.onHealth)opts.onHealth([...health.values()].map(h=>({...h})));
  const hazardActor=()=>actors.find(o=>o.id===(state.hazard||scen.hazard))||actors.find(o=>o.id===scen.hazard)||actors[0];

  /* ego car */
  let ego;
  {const v=await carFromGLB('suv','#b3121b').catch(e=>{console.warn('ego car failed',e);return buildCarFallback('#d7dbe0');});ego={id:'ego',v,kind:'ego',group:new THREE.Group(),X:EGO.x,Z:EGO.z,Y:0,vx:0,vz:0,sc:1,ls:1,tilt:0,pitch:0,heads:[],tails:[],fixed:false,h:v.height,r:2.3};ego.group.add(v.group);
    v.head.forEach(p=>{const s=mkGlow(0xfff0d0,1.1);s.position.set(p[0],p[1],p[2]);v.group.add(s);ego.heads.push(s);});
    v.tail.forEach(p=>{const s=mkGlow(0xff1a10,.9);s.position.set(p[0],p[1],p[2]);v.group.add(s);ego.tails.push(s);});
    actorRoot.add(ego.group);
    // cockpit: dashboard, wheel, pillars and a live instrument cluster, only shown in the driver's-eye view
    {const cab=new THREE.Group();cab.visible=false;const M=(c,r=.75,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
      const dk=M(0x14161a),tr=M(0x0d0f12,.6);
      const bx=(w,h,d,mat,x,y,z,rx=0,rz=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.x=rx;m.rotation.z=rz;cab.add(m);return m;};
      bx(1.9,.16,.6,dk,0,.7,-.55,-.1);bx(1.9,.4,.1,dk,0,.5,-.3);
      bx(.06,.7,.07,dk,-.84,1.2,-.5,-.62,.1);bx(.06,.7,.07,dk,.84,1.2,-.5,-.62,-.1);
      bx(1.9,.05,1.0,dk,0,1.62,-.05);bx(.5,.08,.04,tr,0,1.5,-.62);
      const wheel=new THREE.Mesh(new THREE.TorusGeometry(.19,.021,10,28),M(0x0a0a0c,.55));wheel.position.set(.38,.84,-.38);wheel.rotation.x=-1.15;cab.add(wheel);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.03,14),M(0x222428,.5,.4));hub.rotation.x=Math.PI/2-1.05;hub.position.copy(wheel.position);cab.add(hub);
      for(const a of[0,2.1,4.2]){const sp=new THREE.Mesh(new THREE.BoxGeometry(.17,.018,.02),dk);sp.position.copy(wheel.position);sp.rotation.set(-1.05,0,a);cab.add(sp);}
      const cv=document.createElement('canvas');cv.width=256;cv.height=128;const cx=cv.getContext('2d');const ct=new THREE.CanvasTexture(cv);ct.colorSpace=THREE.SRGBColorSpace;
      const cl=new THREE.Mesh(new THREE.PlaneGeometry(.32,.16),new THREE.MeshBasicMaterial({map:ct}));cl.position.set(.38,.9,-.62);cl.rotation.x=-.55;cab.add(cl);
      ego.group.add(cab);ego.cabin={cab,wheel,cx,ct,last:-1};}
  }

  /* spot lights from headlamps (pooled) */
  const spots=[];const nSpots=night?4:(rainy||foggy)?2:0;
  for(let i=0;i<nSpots;i++){const s=new THREE.SpotLight(0xfff0d8,0,70,.5,.7,2);s.castShadow=false;scene.add(s,s.target);spots.push(s);}

  /* hazard / hint rings */
  const ringGeo=new THREE.RingGeometry(.86,1,48);ringGeo.rotateX(-Math.PI/2);
  const ringMat=(c)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide});
  const hintRings=actors.map(o=>{const m=new THREE.Mesh(ringGeo,ringMat(0x6fd0ff));m.visible=false;m.renderOrder=7;scene.add(m);return m;});
  const hazardRing=new THREE.Mesh(ringGeo,ringMat(0xff7a1a));hazardRing.visible=false;hazardRing.renderOrder=8;scene.add(hazardRing);

  /* skid marks */
  const SK=90;const skidMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(.2,.9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x08080a,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),SK);skidMesh.count=0;skidMesh.frustumCulled=false;
  const skidGroup=new THREE.Group();skidGroup.add(skidMesh);scene.add(skidGroup);let skidN=0,skidAcc=0;const skidM=new THREE.Matrix4(),skidP=new THREE.Vector3(),skidQ=new THREE.Quaternion(),skidS=new THREE.Vector3(1,1,1);

  /* rain */
  let rain=null;const RN=rainy?T.rain:0;let rainPts=null;
  if(RN){rainPts=new Float32Array(RN*3);for(let i=0;i<RN;i++){rainPts[i*3]=(Math.random()-.5)*28;rainPts[i*3+1]=Math.random()*13;rainPts[i*3+2]=-Math.random()*36+8;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(RN*6),3));rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xcfd8e4,transparent:true,opacity:.38,depthWrite:false,fog:false}));rain.frustumCulled=false;scene.add(rain);}

  /* ---------- camera + post ---------- */
  const camera=new THREE.PerspectiveCamera(40,1,.1,900);
  const mirrorCam=new THREE.PerspectiveCamera(17,3.3,.3,400);
  let composer=null,bloom=null;let hdPR=0;
  const size={w:1,h:1};
  function buildComposer(){
    if(composer){composer.dispose();composer=null;}
    if(!T.post)return;
    const rt=new THREE.WebGLRenderTarget(size.w,size.h,{type:THREE.HalfFloatType,samples:T.samples,colorSpace:THREE.LinearSRGBColorSpace});
    composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,camera));
    if(T.bloom){bloom=new UnrealBloomPass(new THREE.Vector2(size.w,size.h),mood.bloom,.55,night?.55:.9);composer.addPass(bloom);}
    composer.addPass(new OutputPass());
  }
  /* mirror */
  const mirrorRT=T.mirror?new THREE.WebGLRenderTarget(512,160,{samples:T.samples?2:0}):null;
  const overlay=new THREE.Scene(),ortho=new THREE.OrthographicCamera(0,1,1,0,-1,1);
  const mirrorMat=mirrorRT?new THREE.MeshBasicMaterial({map:mirrorRT.texture}):null;
  const mirrorQuad=mirrorRT?new THREE.Mesh(new THREE.PlaneGeometry(1,1),mirrorMat):null;const mirrorFrame=mirrorRT?new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x0a0b0d})):null;
  if(mirrorRT){overlay.add(mirrorFrame,mirrorQuad);}
  let mirrorRect=null;
  const resize=()=>{const p=canvas.parentElement||canvas;const w=Math.max(2,p.clientWidth||canvas.clientWidth||640),h=Math.max(2,p.clientHeight||canvas.clientHeight||480);if(w===size.w&&h===size.h)return;size.w=w;size.h=h;renderer.setPixelRatio(hdPR||Math.min(T.pr,window.devicePixelRatio||1));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(composer){composer.setPixelRatio?.(renderer.getPixelRatio());composer.setSize(w,h);}ortho.right=w;ortho.top=h;ortho.updateProjectionMatrix();};
  const ro=new ResizeObserver(resize);ro.observe(canvas.parentElement||canvas);resize();buildComposer();

  /* ---------- runtime state ---------- */
  let alive=true,raf=0,last=performance.now(),time=0,realTime=0;
  let spd=0,spdTo=0,spdRate=6,scroll=0,timeScale=1;
  const crossing3=(scen.layout||'straight')==='crossing';const junc3=(scen.layout||'straight')==='junction';let czShift=0;const CZ_MAX=junc3?32:5.5;try{if(junc3)world.setJ(-CZ_MAX);}catch(e){}
  const isAnch=o=>o.kind==='ped'||o.kind==='cow'||o.kind==='dog'||o.kind==='ball'||(o.a.tx===o.a.x&&o.a.ty===o.a.y);
  const hasAnch=actors.some(isAnch);
  let camKey=opts.view==='top'?'top':'drive',phase='intro';
  let trauma=0,flash=0;
  const crash={active:false,done:false,t:0,tImpact:-1,target:null,hit:false,v0:0,decel:0,heading:0,rearEnd:false,power:1,bodies:[],events:0,settledSince:0,callback:false};
  let egoBraking=false,lastBrakeSpd=0;
  const dyn=new Map();                    // dynamic bodies after impact: id -> {vx,vz,w,vy,rag,...}
  let frameCount=0,dtAvg=16,downgraded=false;

  const actorPose=o=>{const p=(state.pos||{})[o.id];const x=p?p[0]:o.a.x,y=p?p[1]:o.a.y,rot=p?p[2]:(o.a.rot||0);return{X:WX(x),Z:WZ(y),rot};};
  const yawOf=rot=>{const r=rot*Math.PI/180;return Math.atan2(Math.sin(r)*SX,Math.cos(r)*SZ);};

  /* ---------- crash handling ---------- */
  function worldVel(o){return{x:o.vx||0,z:o.vz||0};}
  /* ---- Rapier: bodies are created when two things first touch; the solver then owns their motion ---- */
  let pw=null;const pb=new Map();
  function rpBody(o){
    let r=pb.get(o.id);if(r)return r;
    const f=FOOT[o.kind]||FOOT.car,s=o.sc||1,hl=f[0]*s*(o.ls||1),hw=f[1]*s;
    const hh=o.kind==='ped'?.85:(o.kind==='bus'||o.kind==='truck')?1.4:(o.kind==='cow')?.7:(o.kind==='dog')?.3:.7;
    const body=pw.createRigidBody(RP.RigidBodyDesc.kinematicPositionBased().setTranslation(o.X,hh,o.Z).setRotation(qy(o.Y||0)).setAngularDamping((o.kind==='ped'||o.kind==='cow'||o.kind==='dog')?4:2.4).setCanSleep(false));
    pw.createCollider(RP.ColliderDesc.cuboid(hw,hh,hl).setMass(MASS[o.kind]||1000).setFriction(.55).setRestitution(o.kind==='ped'||o.kind==='cow'?.05:.22),body);
    r={body,dyn:false,px:o.X,pz:o.Z,hh};pb.set(o.id,r);return r;
  }
  function rpConvert(o,dt){
    if(!pw)return;const r=rpBody(o);if(r.dyn)return;
    if(!o.free&&Math.hypot(o.vx||0,o.vz||0)<.05){o.vx=(o.X-r.px)/Math.max(dt,1e-3);o.vz=(o.Z-r.pz)/Math.max(dt,1e-3);}
    r.body.setBodyType(RP.RigidBodyType.Dynamic,true);
    r.body.setEnabledTranslations(true,false,true,true);r.body.setEnabledRotations(false,true,false,true);
    r.body.setTranslation({x:o.X,y:r.hh,z:o.Z},true);r.body.setRotation(qy(o.Y||0),true);
    r.body.setLinvel({x:o.vx||0,y:0,z:o.vz||0},true);r.body.setAngvel({x:0,y:-(o.w||0),z:0},true);r.dyn=true;
  }
  function rpStep(dt,all){
    if(!pw)return;
    for(const [id,r] of pb){const o=all.find(a=>a.id===id);if(!o)continue;
      if(r.dyn){let v=r.body.linvel();const veh=!(o.kind==='ped'||o.kind==='cow'||o.kind==='dog'||o.kind==='ball');
        // tyres grip the road: sideways slip is killed quickly, the body keeps rolling along its heading (a car is not a puck on ice)
        if(veh){const q=r.body.rotation();const yw=-2*Math.atan2(q.y,q.w);const fx=Math.sin(yw),fz=-Math.cos(yw),rx=Math.cos(yw),rz=Math.sin(yw);const lf=v.x*fx+v.z*fz,lt=v.x*rx+v.z*rz;const g=Math.exp(-5.5*Math.max(.25,PH.grip)*dt);v={x:fx*lf+rx*lt*g,y:0,z:fz*lf+rz*lt*g};r.body.setLinvel(v,true);}
        const sp=Math.hypot(v.x,v.z);if(sp>1e-4){const ns=Math.max(0,sp-(o.rag?3:o.fall?4:veh?6.5*Math.max(.25,PH.grip):7)*dt);r.body.setLinvel({x:v.x*ns/sp,y:0,z:v.z*ns/sp},true);}}
      else{r.px=o.X;r.pz=o.Z;r.body.setNextKinematicTranslation({x:o.X,y:r.hh,z:o.Z});r.body.setNextKinematicRotation(qy(o.Y||0));}}
    {const tot=Math.min(dt,1/30),n=Math.max(1,Math.ceil(tot*90));pw.timestep=tot/n;for(let k=0;k<n;k++)pw.step();}
    for(const [id,r] of pb){if(!r.dyn)continue;const o=all.find(a=>a.id===id);if(!o)continue;
      const t=r.body.translation(),q=r.body.rotation(),v=r.body.linvel(),w=r.body.angvel();
      o.X=t.x;o.Z=t.z;o.Y=-2*Math.atan2(q.y,q.w);o.vx=v.x;o.vz=v.z;o.w=-w.y;}
  }

  /* ---------- outcome simulation: ego is driven by the chosen manoeuvre, Rapier resolves any contact, the camera stays overhead ---------- */
  const outViz=new THREE.Group();outViz.visible=false;scene.add(outViz);
  const arrowM=new THREE.MeshBasicMaterial({color:0x35e0a1,transparent:true,opacity:.95,depthTest:false});
  const arrow=new THREE.Mesh(new THREE.ConeGeometry(.5,1.5,3),arrowM);arrow.rotation.x=-Math.PI/2;arrow.renderOrder=20;
  const arrowG=new THREE.Group();arrowG.add(arrow);outViz.add(arrowG);
  const TRAIL_N=700;const trailPos=new Float32Array(TRAIL_N*3);const trailGeo=new THREE.BufferGeometry();trailGeo.setAttribute('position',new THREE.BufferAttribute(trailPos,3));trailGeo.setDrawRange(0,0);
  const trail=new THREE.Line(trailGeo,new THREE.LineBasicMaterial({color:0x35e0a1,transparent:true,opacity:.9,depthTest:false}));trail.frustumCulled=false;trail.renderOrder=19;outViz.add(trail);
  let trailN=0,trailAcc=0;
  let oc={x:0,z:0,h:16,init:false},lastRT2=0;
  function boostHD(){
    const dpr=window.devicePixelRatio||1;const px=Math.max(1,size.w*size.h);
    hdPR=Math.min(Math.max(dpr,tier==='low'?1.5:2),3,Math.sqrt(9e6/px));
    if(T.shadow&&sun.shadow.mapSize.x<4096){sun.shadow.mapSize.set(4096,4096);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
    size.w=0;resize();buildComposer();
  }
  function startOutcome(m){
    if(crash.active||crash.done)return;
    crash.power=clamp(m.power||1,.6,1.6);crash.active=true;crash.t=0;crash.hit=false;crash.rearEnd=false;crash.horned=false;
    const v0=PH.speed>0?PH.speed/3.6:scen.egoKmh!=null?scen.egoKmh/3.6:Math.max(9,spd*BASE_MS,Math.max(8,(opts.baseKmh||40)/3.6));
    const ahead=actors.filter(o=>o.kind!=='ball'&&o.Z<ego.Z-.5&&Math.abs(o.X-ego.X)<2.4).sort((a,b)=>b.Z-a.Z)[0]||null;
    const out={latMax:m.nudge?1.1:2.9,react:PH.react,age:0,steer:(m.steer||0)*PH.steer,brake:clamp(m.brake==null?.2:m.brake,0,1),safe:!!m.safe,v:v0,psi:0,lat0:ego.X,still:0,dec:0};
    if(out.safe){
      // nearest thing the driver must stop for: anything already in the lane ahead, or about to enter it
      let gap=70;const cands=[];
      actors.forEach(o=>{if(o.kind==='ball')return;const pts=[[o.X,o.Z]];if(o.a&&o.a.then&&o.a.then.length===2)pts.push([WX(o.a.then[0]),WZ(o.a.then[1])]);if(o.a&&o.a.tx!=null)pts.push([WX(o.a.tx),WZ(o.a.ty)]);
        pts.forEach(([x,z])=>{if(Math.abs(x-ego.X)<2.6&&z<ego.Z-.5)cands.push({o,z});});});
      if(cands.length){const c=cands.sort((a,b)=>b.z-a.z)[0];gap=Math.max(3,ego.Z-c.z-FOOT.ego[0]-(FOOT[c.o.kind]||FOOT.car)[0]*(c.o.ls||1)*(c.o.sc||1)-2);}
      const dmax=9.81*PH.grip*PH.brake*.92;
      // a competent driver was following at a speed they could stop from; user-edited physics is honoured as set
      if(PH.speed===0&&PH.grip===1&&PH.react===0&&PH.brake===1){out.v=Math.max(6,Math.min(out.v,Math.sqrt(2*dmax*Math.max(gap-1.5,2))));}
      out.dec=clamp(out.v*out.v/(2*gap),3,dmax);}
    else out.dec=out.brake*8.5;
    out.dec=Math.min(out.dec*PH.brake,PH.grip*9.81*PH.brake*.92);
    crash.out=out;crash.target=ahead||hazardActor();
    if(RP&&!pw){try{pw=new RP.World({x:0,y:0,z:0});}catch(err){pw=null;}}
    ego.free=true;ego.vx=0;ego.vz=-v0;ego.Y=0;spdTo=0;spd=0;
    trailN=0;trailAcc=0;outViz.visible=true;oc.init=false;
    sound.horn();if(out.dec>3)sound.skid(true);
    setShot('outcome',1.0);boostHD();
  }
  function outcomeFocus(){
    // everything involved in the outcome: ego, actors that are moving freely or close by
    let sx=ego.X,sz=ego.Z,n=1;const pts=[[ego.X,ego.Z]];
    for(const o of actors){if(o.kind==='ball')continue;const d=Math.hypot(o.X-ego.X,o.Z-ego.Z);if(o.free||d<16||o===crash.target){sx+=o.X;sz+=o.Z;n++;pts.push([o.X,o.Z]);}}
    const cx=sx/n,cz=sz/n;let r=0;pts.forEach(p=>{r=Math.max(r,Math.hypot(p[0]-cx,p[1]-cz));});
    return{cx,cz,r};
  }
  function stepOutcome(dt){
    const out=crash.out;if(!out)return;
    const rbe=pw&&pb.get(ego.id);const dynEgo=!!(rbe&&rbe.dyn);
    if(!crash.hit&&!dynEgo){
      // longitudinal: friction-limited braking
      out.age+=dt;out.v=Math.max(0,out.v-(out.age<out.react?0:out.dec)*dt);
      // lateral: lane change towards the chosen side, then straighten (yaw rate limited by tyre grip)
      const lat=ego.X-out.lat0;const want=out.steer?(Math.abs(lat)<out.latMax?out.steer*.24:0):0;
      const maxRate=Math.min(1.2,5.5/Math.max(4,out.v))*Math.max(.25,PH.grip);out.psi+=clamp(want-out.psi,-maxRate*dt,maxRate*dt);
      ego.Y=out.psi;ego.vx=Math.sin(out.psi)*out.v;ego.vz=-Math.cos(out.psi)*out.v;
      ego.pitch=lerp(ego.pitch,-.02-out.dec*.0045,Math.min(1,dt*6));
      const gap=nearestAheadGap();const ttc=gap/Math.max(2,out.v);
      timeScale=ttc<1?lerp(1,.3,smooth(clamp(1-ttc,0,1))):1;
      if(out.v<.15){out.still+=dt;if(out.still>1.2&&!crash.done){crash.done=true;timeScale=1;sound.skid(false);if(opts.onCrashSettled)opts.onCrashSettled();}}
      if(Math.random()<.45&&out.dec>3)smoke.emit({x:ego.X+(Math.random()-.5)*1.4,y:.15,z:ego.Z+1.6,vx:(Math.random()-.5)*.4,vy:.5,vz:.8,life:1,size:.5,grow:1.4,r:.85,g:.85,b:.88,a:.3,drag:.95});
    }
    // direction arrow + path trail
    const vx=ego.vx||0,vz=ego.vz||0,sp=Math.hypot(vx,vz);const hd=sp>.4?Math.atan2(vx,-vz):ego.Y;
    arrowG.position.set(ego.X+Math.sin(hd)*3.6,.18,ego.Z-Math.cos(hd)*3.6);arrowG.rotation.y=-hd;arrowM.opacity=sp>.4?.95:.35;
    trailAcc+=dt*sp;if(trailAcc>.35&&trailN<TRAIL_N){trailAcc=0;trailPos[trailN*3]=ego.X;trailPos[trailN*3+1]=.1;trailPos[trailN*3+2]=ego.Z;trailN++;trailGeo.setDrawRange(0,trailN);trailGeo.attributes.position.needsUpdate=true;}
  }
  function nearestAheadGap(){
    const hx=Math.sin(ego.Y),hz=-Math.cos(ego.Y);let best=80;
    for(const o of actors){if(o.kind==='ball')continue;const dx=o.X-ego.X,dz=o.Z-ego.Z;const along=dx*hx+dz*hz;if(along<=0)continue;const side=Math.abs(dx*hz*-1+dz*hx*1);
      const f=FOOT[o.kind]||FOOT.car;if(side<(f[1]*(o.sc||1)+FOOT.ego[1]+.4)){best=Math.min(best,along-FOOT.ego[0]-f[0]*(o.ls||1)*(o.sc||1));}}
    return Math.max(.1,best);
  }
  function startCrash(power=1){
    if(crash.active||crash.done)return;
    const hz=hazardActor();crash.power=clamp(power,.6,1.6);
    const ahead=actors.filter(o=>o.kind!=='ball'&&o.Z<ego.Z-.5);
    let T=hz&&hz.Z<ego.Z-.5?hz:null;
    if(!T){T=ahead.sort((a,b)=>Math.hypot(a.X-ego.X,a.Z-ego.Z)-Math.hypot(b.X-ego.X,b.Z-ego.Z))[0]||null;}
    crash.active=true;crash.t=0;crash.hit=false;crash.rearEnd=false;
    const v0=PH.speed>0?PH.speed/3.6:scen.egoKmh!=null?scen.egoKmh/3.6:Math.max(9,spd*BASE_MS,Math.max(8,(opts.baseKmh||40)/3.6));
    crash.v0=v0;
    if(T){crash.target=T;const D=Math.hypot(T.X-ego.X,T.Z-ego.Z)-(FOOT.ego[0]+(FOOT[T.kind]||FOOT.car)[0]*(T.ls||1)*(T.sc||1));
      const vmin=4.5+3.5*crash.power;crash.decel=clamp((v0*v0-vmin*vmin)/(2*Math.max(4,D)),1,8);crash.heading=0;
    }else{ // something behind: it drives into us
      const beh=actors.filter(o=>o.Z>ego.Z)[0]||hz;crash.target=beh;crash.rearEnd=true;crash.decel=3;if(beh)dyn.set(beh.id,{vx:0,vz:-14,w:0,vy:0,hard:true});
    }
    ego.free=true;ego.vz=crash.rearEnd?-3:-v0;ego.vx=0;
    if(RP&&!pw){try{pw=new RP.World({x:0,y:0,z:0});}catch(err){pw=null;}}
    spdTo=0;spd=0;           // world scroll stops: the ego car now really moves through the scene
    setShot(crash.rearEnd?'rear':'hood',.9);
    sound.horn();sound.skid(true);
  }
  function dentVehicle(o,worldPt,normal,depth){
    const v=o.v||ego.v;if(!v)return;
    if(v.glb){
      const mesh=[];v.body.traverse(m=>{if(m.isMesh)mesh.push(m);});
      mesh.forEach(m=>{if(!m.userData.own){m.geometry=m.geometry.clone();m.userData.own=true;}
        const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();const lp=worldPt.clone().applyMatrix4(inv);
        const ln=normal.clone().transformDirection(inv).normalize();const sc=new THREE.Vector3().setFromMatrixScale(m.matrixWorld);const s=1/Math.max(1e-4,sc.x);
        const pos=m.geometry.attributes.position;const R=1.15*s,D=depth*s;const t=new THREE.Vector3();
        for(let i=0;i<pos.count;i++){t.fromBufferAttribute(pos,i);const d=t.distanceTo(lp);if(d<R){const f=Math.pow(1-d/R,1.4);const n=(Math.sin(t.x*91+t.y*57)+Math.cos(t.z*77))*.12;t.addScaledVector(ln,D*f*(1+n));pos.setXYZ(i,t.x,t.y,t.z);}}
        pos.needsUpdate=true;m.geometry.computeVertexNormals();});
      v.crumple=(v.crumple||0)+depth;
    }else{v.crumple=(v.crumple||0)+depth;const g=v.body||v.group;g.scale.z=Math.max(.8,1-v.crumple*.16);g.rotation.z+=normal.x*depth*.12;}
  }
  function impact(A,B,rel,P,n){
    // A, B: bodies with mass; rel: closing speed m/s; P: contact point (world); n: unit vector A->B on the ground plane
    const power=crash.power;const ma=MASS[A.kind]||1000,mb=MASS[B.kind]||1000;const e=.25;
    const va={x:A.vx||0,z:A.vz||0},vb={x:B.vx||0,z:B.vz||0};
    const vrel=(va.x-vb.x)*n.x+(va.z-vb.z)*n.z;if(vrel<=.2)return false;
    const j=(1+e)*vrel/(1/ma+1/mb);
    if(!pw){A.vx=va.x-(j/ma)*n.x;A.vz=va.z-(j/ma)*n.z;B.vx=vb.x+(j/mb)*n.x;B.vz=vb.z+(j/mb)*n.z;}
    // spin from the lever arm (off-centre hits yaw the vehicles)
    const rA={x:P.x-A.X,z:P.z-A.Z},rB={x:P.x-B.X,z:P.z-B.Z};
    const IA=ma*((FOOT[A.kind]?FOOT[A.kind][0]*2:2)**2+(FOOT[A.kind]?FOOT[A.kind][1]*2:1)**2)/12,IB=mb*((FOOT[B.kind]?FOOT[B.kind][0]*2:2)**2+(FOOT[B.kind]?FOOT[B.kind][1]*2:1)**2)/12;
    if(!pw){A.w=(A.w||0)-((rA.x*(-j*n.z)-rA.z*(-j*n.x))/IA)*.8;B.w=(B.w||0)+((rB.x*(j*n.z)-rB.z*(j*n.x))/IB)*.8;
    A.w=clamp(A.w,-2.6,2.6);B.w=clamp(B.w,-3.5,3.5);}
    A.free=B.free=true;
    const severity=clamp(rel/12,.2,1.6)*power;
    // deformation on vehicles
    [[A,1],[B,-1]].forEach(([o,sg])=>{const vv=o===ego?ego.v:o.v;if(vv)dentVehicle(o,new THREE.Vector3(P.x,.7,P.z),new THREE.Vector3(n.x*sg,0,n.z*sg),clamp(severity*.28,.05,.5));});
    for(const o of [A,B]){if(o.p&&o.kind==='ped'||o.kind==='cow'||o.kind==='dog'){const m=dyn.get(o.id)||{};dyn.set(o.id,{...m,vx:o.vx,vz:o.vz,w:0,vy:Math.min(4,1.6+rel*.22),rag:true,t:0,spin:(Math.random()<.5?-1:1)*(2+rel*.3)});o.rag=true;}
      if(o.rider){const m=dyn.get(o.id+'_rider')||{};dyn.set(o.id+'_rider',{vx:o.vx*1.15,vz:o.vz*1.15,vy:2.2+rel*.2,t:0,spin:(Math.random()<.5?-1:1)*3,rag:true,rider:true,src:o});o.fallen=true;}
      if(o.kind==='bike'||o.kind==='cycle'){o.fall=1;}}
    // effects
    const nSp=Math.round(40*severity),nGl=Math.round(55*severity),nDb=Math.round(16*severity);
    for(let i=0;i<nSp;i++){const a=Math.random()*Math.PI*2,sp=3+Math.random()*9*severity;glow.emit({x:P.x,y:.5+Math.random()*.6,z:P.z,vx:Math.cos(a)*sp,vy:1+Math.random()*4,vz:Math.sin(a)*sp,life:.35+Math.random()*.45,size:.09,r:1,g:.7+Math.random()*.25,b:.25,a:1,gravity:9,drag:.97,ground:true});}
    if(rel>3.5)for(let i=0;i<nGl;i++){const a=Math.random()*Math.PI*2,sp=1.5+Math.random()*6*severity;glassFx.emit({x:P.x+(Math.random()-.5)*.8,y:.8+Math.random()*.6,z:P.z+(Math.random()-.5)*.8,vx:Math.cos(a)*sp+n.x*3,vy:1.5+Math.random()*4,vz:Math.sin(a)*sp+n.z*3,sx:.025+Math.random()*.05,sy:.004,sz:.025+Math.random()*.05,life:6});}
    const tint=(A.a&&A.a.color)||'#555';for(let i=0;i<nDb;i++){const a=Math.random()*Math.PI*2,sp=2+Math.random()*6*severity;debrisFx.emit({x:P.x,y:.6+Math.random()*.5,z:P.z,vx:Math.cos(a)*sp+n.x*2,vy:2+Math.random()*3,vz:Math.sin(a)*sp+n.z*2,sx:.05+Math.random()*.12,sy:.03+Math.random()*.06,sz:.05+Math.random()*.2,life:8,color:Math.random()<.5?0x1a1a1c:new THREE.Color(tint).getHex()});}
    for(let i=0;i<16;i++){smoke.emit({x:P.x+(Math.random()-.5),y:.3+Math.random()*.6,z:P.z+(Math.random()-.5),vx:(Math.random()-.5)*3,vy:.6+Math.random()*1.4,vz:(Math.random()-.5)*3,life:1.8+Math.random()*1.6,size:.9+Math.random()*.6,grow:2.8,r:.62,g:.6,b:.56,a:.55,drag:.96});}
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2;smoke.emit({x:P.x,y:.1,z:P.z,vx:Math.cos(a)*2.2,vy:.2,vz:Math.sin(a)*2.2,life:1.4,size:.7,grow:2,r:.7,g:.64,b:.55,a:.4,drag:.93,ground:true});}
    trauma=Math.min(1,trauma+.6+severity*.5);flash=1;crash.hit=true;crash.tImpact=realTime;crash.events++;
    sound.skid(false);sound.crash(severity);{
      // per-body injury from the physics: unprotected people/animals use an impact-speed fatality curve, vehicle occupants use delta-V
      const kmh=rel*3.6;
      const hit=(o,other)=>{const h=health.get(o.id);if(!h||o.kind==='ball')return;const mo=MASS[other.kind]||1000,me=MASS[o.kind]||1000;let p;
        if(VUL[o.kind]){const c=VUL[o.kind];p=1/(1+Math.exp(-(kmh-c[0])/c[1]));}
        else{const dv=kmh*(mo/(me+mo))*1.25;p=1/(1+Math.exp(-(dv-28)/8));}
        h.surv=Math.max(0,h.surv*(1-p));h.hit=true;h.kmh=Math.max(h.kmh,kmh);};
      hit(A,B);hit(B,A);
      if(opts.onHealth)opts.onHealth([...health.values()].map(h=>({...h})));
      if(opts.onImpact)opts.onImpact({severity,target:B.id,egoInv:(A===ego||B===ego),relKmh:kmh});}
    if(!crash.shot2){crash.shot2=true;if(!crash.out)setShot('impact',.35);}
    return true;
  }
  function stepCrash(dt){
    // dt in world seconds
    crash.t+=dt;const T=crash.target;
    if(crash.out)stepOutcome(dt);
    if(!crash.hit&&T&&!crash.out){
      if(!crash.rearEnd){
        // steer toward the target and brake hard; skid marks and tyre smoke come from this
        const want=Math.atan2(T.X-ego.X,-(T.Z-ego.Z));let dh=want-crash.heading;dh=Math.atan2(Math.sin(dh),Math.cos(dh));crash.heading+=clamp(dh,-.6*dt,.6*dt);
        const v=Math.max(0,Math.hypot(ego.vx,ego.vz)-crash.decel*dt);ego.vx=Math.sin(crash.heading)*v;ego.vz=-Math.cos(crash.heading)*v;ego.Y=crash.heading;
        ego.pitch=lerp(ego.pitch,-.035-crash.decel*.004,Math.min(1,dt*6));
        // slow motion builds as the gap closes
        const gap=Math.hypot(T.X-ego.X,T.Z-ego.Z)-(FOOT.ego[0]+(FOOT[T.kind]||FOOT.car)[0]*(T.ls||1)*(T.sc||1));const ttc=gap/Math.max(2,v);
        timeScale=ttc<.9?lerp(1,.32,smooth(clamp(1-ttc/.9,0,1))):1;
        if(Math.random()<.5)smoke.emit({x:ego.X+(Math.random()-.5)*1.4,y:.15,z:ego.Z+1.6,vx:(Math.random()-.5)*.4,vy:.5,vz:.8,life:1.1,size:.5,grow:1.4,r:.85,g:.85,b:.88,a:.35,drag:.95});
        if(ttc<.5&&!crash.horned){crash.horned=true;}
      }
    }
    // collisions: ego vs everything, dynamic vs everything
    const bodies=[ego,...actors.filter(o=>o.kind!=='ball')];
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
      const A=bodies[i],B=bodies[j];if(!(A.free||B.free))continue;
      const key=A.id+'|'+B.id;A.cool=A.cool||{};if(A.cool[key]>realTime)continue;
      if(!overlap(obb(A),obb(B)))continue;
      A.cool[key]=realTime+.5;
      const n={x:B.X-A.X,z:B.Z-A.Z};const L=Math.hypot(n.x,n.z)||1;n.x/=L;n.z/=L;
      const P={x:(A.X+B.X)/2,z:(A.Z+B.Z)/2};
      // contact point: on A's boundary nearest B
      const fA=FOOT[A.kind]||FOOT.car;const sa=A.sc||1;P.x=A.X+n.x*Math.min(fA[0]*sa,L*.55);P.z=A.Z+n.z*Math.min(fA[0]*sa,L*.55);
      if(pw){try{rpConvert(A,dt);rpConvert(B,dt);}catch(err){console.warn('rapier convert failed',err);pw=null;}}
      const rel=Math.hypot((A.vx||0)-(B.vx||0),(A.vz||0)-(B.vz||0));
      impact(A,B,rel,P,n);
    }
    // integrate dynamics
    for(const o of [ego,...actors]){
      if(!o.free&&!dyn.has(o.id))continue;
      const d=dyn.get(o.id);
      if(d&&d.hard&&!crash.hit){/* rear-end aggressor keeps driving */o.vx=d.vx;o.vz=d.vz;}
      else if(o!==ego||crash.hit||crash.rearEnd){const sp=Math.hypot(o.vx||0,o.vz||0);const fr=(o.rag?3:o.fall?4:7)*dt;const ns=Math.max(0,sp-fr);if(sp>1e-4){o.vx*=ns/sp;o.vz*=ns/sp;}}
      o.X+=(o.vx||0)*dt;o.Z+=(o.vz||0)*dt;
      if(o.w){o.Y+=o.w*dt;o.w*=Math.pow(.35,dt);if(Math.abs(o.w)<.01)o.w=0;}
      if(o===ego&&crash.hit)o.pitch=lerp(o.pitch,.0,Math.min(1,dt*3));
      if(o.rag){const dd=dyn.get(o.id);if(dd){dd.t+=dt;dd.vy-=9.8*dt;dd.y=Math.max(0,(dd.y||0)+dd.vy*dt);if(dd.y<=0&&dd.vy<0){dd.vy=Math.abs(dd.vy)>2?-dd.vy*.25:0;dd.y=0;}o.ragY=dd.y;o.ragT=dd.t;o.ragSpin=dd.spin;}}
    }
    for(const o of [ego,...actors]){if(!o.v||!(o.free||o===ego&&crash.active))continue;
      if(o.pvx==null){o.pvx=o.vx||0;o.pvz=o.vz||0;o.sp=o.sp||0;o.spv=o.spv||0;o.sr=o.sr||0;o.srv=o.srv||0;}
      const ax=((o.vx||0)-o.pvx)/Math.max(dt,1e-3),az=((o.vz||0)-o.pvz)/Math.max(dt,1e-3);o.pvx=o.vx||0;o.pvz=o.vz||0;
      const fx=Math.sin(o.Y||0),fz=-Math.cos(o.Y||0);const al=clamp(ax*fx+az*fz,-60,60),at=clamp(ax*Math.cos(o.Y||0)+az*Math.sin(o.Y||0),-60,60);
      const pT=clamp(al*.0055,-.09,.06),rT=clamp(-at*.005,-.09,.09);const h=Math.min(dt,1/30);
      o.spv+=(95*(pT-o.sp)-13*o.spv)*h;o.sp+=o.spv*h;o.srv+=(95*(rT-o.sr)-13*o.srv)*h;o.sr+=o.srv*h;o.physP=o.sp;o.physR=o.sr;}
    try{rpStep(dt,[ego,...actors]);}catch(err){console.warn('rapier step failed, scripted fallback',err);try{pw.free();}catch(x){}pw=null;}
    for(const [k,d] of dyn){if(!k.endsWith('_rider'))continue;d.t+=dt;d.vy-=9.8*dt;d.y=Math.max(0,(d.y||0)+d.vy*dt);if(d.y<=0&&d.vy<0)d.vy=0;d.x=(d.x||0)+d.vx*dt;d.z=(d.z||0)+d.vz*dt;const dec=Math.pow(.2,dt);d.vx*=dec;d.vz*=dec;}
    // post-crash: steam, hazard lights, camera crane, settle
    if(crash.hit){
      const since=realTime-crash.tImpact;
      timeScale=since<.55?.14:lerp(.14,1,smooth(clamp((since-.55)/1.5,0,1)));
      if(since>2.3&&!crash.shot3){crash.shot3=true;if(!crash.out)setShot('crane',1.6);}
      if(Math.random()<dt*14&&since<9){smoke.emit({x:ego.X+Math.sin(ego.Y)*-1.9,y:.9,z:ego.Z-Math.cos(ego.Y)*1.9,vx:(Math.random()-.5)*.5,vy:1.1+Math.random()*.6,vz:(Math.random()-.5)*.5,life:3.2,size:.6,grow:2.6,r:.9,g:.9,b:.92,a:.32,drag:.98});}
      const mv=Math.max(Math.hypot(ego.vx||0,ego.vz||0),...actors.map(a=>Math.hypot(a.vx||0,a.vz||0)));
      if(mv<.15)crash.settledSince+=dt;else crash.settledSince=0;
      if(since>3.2&&crash.settledSince>.6&&!crash.done){crash.done=true;timeScale=1;if(opts.onCrashSettled)opts.onCrashSettled();}
    }
  }

  /* ---------- camera director ---------- */
  const v3=()=>new THREE.Vector3();
  let shot={name:'establish',t:0,dur:.0},prevPose=null,curPose={eye:new THREE.Vector3(0,3,20),at:new THREE.Vector3(0,1,0),fov:40,roll:0};
  function setShot(name,dur=.9){if(shot.name===name&&shot.t<shot.dur)return;prevPose={eye:curPose.eye.clone(),at:curPose.at.clone(),fov:curPose.fov,roll:curPose.roll};shot={name,t:0,dur};}
  let intro=0;
  function evalShot(name,t,out){
    const e={x:ego.X,z:ego.Z};const hz=hazardActor();const H=hz?{x:hz.X,z:hz.Z}:{x:e.x,z:e.z-20};
    const sway=Math.sin(realTime*.5)*.12,sway2=Math.sin(realTime*.37+1)*.06;
    const asp=size.w/size.h,port=Math.max(0,Math.min(1,(1.2-asp)/.45));
    if(camKey==='cabin'){const fy=ego.Y||0,fx=Math.sin(fy),fz=-Math.cos(fy),rx=Math.cos(fy),rz=Math.sin(fy);const sh=crash.active?trauma*.05:0;
      out.eye.set(ego.X+rx*.22+fx*.12+(Math.random()-.5)*sh,1.24+(ego.physP||0)*-.4+(Math.random()-.5)*sh,ego.Z+rz*.22+fz*.12);
      out.at.set(out.eye.x+fx*30,1.0+(ego.physP||0)*-6,out.eye.z+fz*30);out.fov=64+(asp<1?10:0);out.roll=(ego.physR||0)*-.8;return;}
    if(shot.name==='outcome'){const f=outcomeFocus();const k2=oc.init?1-Math.exp(-Math.min(.1,Math.max(.001,realTime-lastRT2))*3.2):1;lastRT2=realTime;oc.init=true;
      const tx=f.cx,tz=f.cz,th=clamp(15+f.r*1.25,15,34);oc.x+=(tx-oc.x)*k2;oc.z+=(tz-oc.z)*k2;oc.h+=(th-oc.h)*k2;
      out.eye.set(oc.x*.92,oc.h,oc.z+oc.h*.38);out.at.set(oc.x,0,oc.z-oc.h*.1);out.fov=46+(asp<1?12:0);out.roll=0;return;}
    if(camKey==='top'){out.eye.set(.4+Math.sin(realTime*.2)*.8,20+Math.sin(realTime*.3)*.6,e.z+17);out.at.set(.4,0,e.z-20);out.fov=50+(asp<1?14:0);out.roll=0;return;}
    let ex,ey,ez,ax,ay,az,fov=40;
    switch(name){
      case'establish':{const u=ease(clamp(intro/3.6,0,1));const ang=lerp(1.05,.06,u),R=lerp(12.5,7.6,u);ex=e.x+Math.sin(ang)*R;ez=e.z+Math.cos(ang)*R;ey=lerp(1.25,3.05,u);ax=e.x*.4+lerp(.4,0,u);ay=lerp(1.1,.9,u);az=e.z-lerp(3,20,u);fov=lerp(34,40,u);break;}
      case'chase':{const s=clamp(spd,0,1.4);ex=e.x*.6+sway*(.5+s);ey=3.05+sway2;ez=e.z+7.6-s*.5;const look=H.z>e.z-70&&H.z<e.z-4?.28:0;ax=lerp(e.x*.55,H.x,look);ay=.9;az=lerp(e.z-20,H.z,look);fov=40+s*3.5;break;}
      case'spot':{const k=smooth(clamp(t/1.4,0,1));ex=e.x*.5+(H.x-e.x)*.14*k;ey=lerp(3.05,2.5,k);ez=e.z+lerp(7.6,5.8,k);ax=lerp(e.x*.55,H.x,.45*k);ay=.9;az=lerp(e.z-20,(H.z+e.z-16)/2,k);fov=lerp(40,33,k);break;}
      case'choose':{const a=t*.18;ex=e.x+Math.sin(a)*2.6+1.2;ey=2.1+Math.sin(a*.7)*.15;ez=e.z+6.4;ax=lerp(e.x,H.x,.7);ay=1.0;az=lerp(e.z-6,H.z,.7);fov=34;break;}
      case'hero':{const a=t*.12;ex=e.x+4.8+Math.sin(a)*.8;ey=1.45+Math.sin(a*.8)*.1;ez=e.z-1.8+Math.cos(a)*.6;ax=lerp(e.x,H.x,.55);ay=1.0;az=lerp(e.z-1,H.z,.55);fov=38;break;}
      case'hood':{const fwd={x:Math.sin(ego.Y),z:-Math.cos(ego.Y)};ex=ego.X-fwd.x*1.0+.3;ey=1.05;ez=ego.Z-fwd.z*1.0+(crash.rearEnd?0:0)+0;ax=ego.X+fwd.x*12;ay=.9;az=ego.Z+fwd.z*12;if(crash.target&&!crash.rearEnd){ax=lerp(ax,crash.target.X,.5);az=lerp(az,crash.target.Z,.5);}fov=lerp(62,48,clamp(t/1.6,0,1));ex=ego.X+fwd.x*2.0-.45;ez=ego.Z+fwd.z*2.0;ey=.72;break;}
      case'rear':{ex=ego.X+3;ey=1.8;ez=ego.Z-5;ax=ego.X;ay=1;az=ego.Z+6;fov=44;break;}
      case'impact':{const P=crash.target?{x:(ego.X+crash.target.X)/2,z:(ego.Z+crash.target.Z)/2}:{x:ego.X,z:ego.Z};const tt=realTime-(crash.tImpact<0?realTime:crash.tImpact);const a=-.8+tt*.55;const R=7.2-clamp(tt,0,2)*.4;ex=P.x+Math.sin(a+2.4)*R;ez=P.z+Math.cos(a+2.4)*R;ey=1.5+tt*.35;ax=P.x;ay=.9;az=P.z;fov=lerp(34,46,clamp(tt/2,0,1));break;}
      case'crane':{const P={x:(ego.X+(crash.target?crash.target.X:ego.X))/2,z:(ego.Z+(crash.target?crash.target.Z:ego.Z))/2};const k=smooth(clamp(t/2.2,0,1));ex=P.x+lerp(5,3,k);ey=lerp(2.2,11,k);ez=P.z+lerp(7,10,k);ax=P.x;ay=.4;az=P.z;fov=lerp(40,46,k);break;}
      default:ex=e.x;ey=3;ez=e.z+7.6;ax=e.x;ay=1;az=e.z-20;
    }
    ey+=port*1.1*(name==='chase'||name==='spot'?1:.5);ez+=port*3.2*(name==='chase'||name==='spot'?1:.4);fov+=port*(name==='hood'?4:10);
    out.eye.set(ex,ey,ez);out.at.set(ax,ay,az);out.fov=fov;out.roll=name==='impact'?Math.sin((realTime-crash.tImpact)*6)*.03*Math.max(0,1-(realTime-crash.tImpact)):0;
  }
  const tmpPose={eye:v3(),at:v3(),fov:40,roll:0};
  function updateCamera(dtReal){
    if(shot.name==='establish'&&camKey==='drive'){intro+=dtReal;}
    shot.t+=dtReal;evalShot(shot.name,shot.t,tmpPose);
    let k=shot.dur>0?clamp(shot.t/shot.dur,0,1):1;
    if(prevPose&&k<1){const s=ease(k);curPose.eye.lerpVectors(prevPose.eye,tmpPose.eye,s);curPose.at.lerpVectors(prevPose.at,tmpPose.at,s);curPose.fov=lerp(prevPose.fov,tmpPose.fov,s);curPose.roll=lerp(prevPose.roll,tmpPose.roll,s);}
    else{curPose.eye.copy(tmpPose.eye);curPose.at.copy(tmpPose.at);curPose.fov=tmpPose.fov;curPose.roll=tmpPose.roll;}
    // handheld breathing + impact trauma
    const tr=trauma*trauma;const tt=realTime*28;
    const sx=(Math.sin(tt*1.3)+Math.sin(tt*2.7+1))*.5*tr*.55,sy=(Math.sin(tt*1.9+2)+Math.sin(tt*3.1))*.5*tr*.4,sz=Math.sin(tt*1.1+4)*tr*.4;
    camera.position.set(curPose.eye.x+sx+Math.sin(realTime*.9)*.015,curPose.eye.y+sy+Math.sin(realTime*1.3)*.012,curPose.eye.z+sz);
    camera.lookAt(curPose.at);camera.rotateZ(curPose.roll+Math.sin(tt*.9)*tr*.05);
    if(Math.abs(camera.fov-curPose.fov)>.01){camera.fov=curPose.fov;camera.updateProjectionMatrix();}
    trauma=Math.max(0,trauma-dtReal*.55);flash=Math.max(0,flash-dtReal*2.2);
  }

  /* ---------- per-frame scene update ---------- */
  const tmpV=new THREE.Vector3(),tmpQ=new THREE.Quaternion();
  const tail=o=>(state.brake||{})[o.id];
  function updateActors(dt){
    const walk=state.walk||{};
    actors.forEach(o=>{
      const p=actorPose(o);const fresh=!o.last;if(isAnch(o))p.Z+=czShift;else if(junc3)p.Z+=czShift-CZ_MAX;
      if(!(o.free&&crash.active)){o.X=p.X;o.Z=p.Z;}
      const dx=(o.free?0:p.X-(o.last?o.last.X:p.X)),dz=(o.free?0:p.Z-(o.last?o.last.Z:p.Z));
      const d=Math.hypot(dx,dz);
      if(!o.free){
        let yaw=o.yaw==null?yawOf(p.rot):o.yaw;
        if(d>.003){let want=Math.atan2(dx,-dz);if(!o.p){const base=yawOf(p.rot);if(Math.abs(Math.cos(base))>.7){const lat=Math.atan2(dx,Math.abs(dz)+.02);want=Math.cos(base)>0?lat:Math.PI-lat;}}o.yaw=o.yaw==null?want:o.yaw+Math.atan2(Math.sin(want-o.yaw),Math.cos(want-o.yaw))*(o.p?.25:.14);yaw=o.yaw;}
        else if(o.yaw==null)o.yaw=yaw;
        o.Y=o.yaw;o.moving=d>.003||!!walk[o.id];o.vx=dt>0?dx/Math.max(dt,1e-3):0;o.vz=dt>0?dz/Math.max(dt,1e-3):0;o.phase+=d/(o.p?(o.kind==='ped'?.33*o.sc:.45):1);
        o.last={X:p.X,Z:p.Z};o.spd=d/Math.max(dt,1e-3);
      }else{o.yaw=o.Y;o.moving=Math.hypot(o.vx,o.vz)>.2;o.last={X:o.X,Z:o.Z};}
    });
    // contacts (before impact): bodies never pass through each other
    const egoRaw=EGO.z+((state.ego&&state.ego.y)||0)*SZ;
    if(!crash.active){ego.X=EGO.x;ego.Z=egoRaw;ego.Y=0;ego.vx=0;ego.vz=ego.lastZ==null?0:(egoRaw-ego.lastZ)/Math.max(dt,1e-3);ego.lastZ=egoRaw;ego.fixed=Math.abs(ego.vz)<1e-3;resolveContacts(actors.filter(o=>!o.free).concat([ego]));}
  }
  function applyActors(dt){
    const t=realTime;
    actors.forEach(o=>{
      const g=o.group;g.position.set(o.X,0,o.Z);g.rotation.set(0,-o.Y,0);
      if(o.p){
        const rag=o.rag&&crash.active;
        if(rag){const d=dyn.get(o.id);const lay=smooth(clamp((o.ragT||0)/.5,0,1));g.position.y=(o.ragY||0)+(o.kind==='ped'?.15*lay:0);
          g.rotation.set(0,-o.Y,0);g.rotateX(-lay*Math.PI/2*(o.kind==='ped'?1:.0));if(o.kind!=='ped'){g.rotateZ(lay*1.4);}g.rotateY((o.ragSpin||0)*(o.ragT||0)*.2*(1-lay));
          o.p.anim((o.ragT||0)*14,(o.ragT||0)<.5,t);}
        else o.p.anim(o.phase,o.moving,t);
      }else if(o.v){
        const v=o.v;
        const braking=!!tail(o);
        v.brake&&v.brake.forEach(m=>{m.emissiveIntensity=braking?4:(lit?.9:.3);});
        if(v.brakeMat)v.brakeMat.opacity=braking?.95:(lit?.35:0);
        if(v.headMat){if(v.headMat.emissiveIntensity!==undefined)v.headMat.emissiveIntensity=lit?3:0;else v.headMat.opacity=lit?.85:0;}
        o.tails.forEach(s=>{s.material.opacity=braking?.95:(lit?.45:0);s.scale.setScalar(braking?.9:.55);});
        o.heads.forEach(s=>{s.material.opacity=lit?.8:0;});
        const targetPitch=braking?-.03:0;o.pitch=lerp(o.pitch||0,targetPitch,Math.min(1,dt*6));
        if(o.physP!=null)o.pitch=o.physP;
        if(v.body&&o.kind!=='bus'&&o.kind!=='truck'){v.body.rotation.x=o.pitch;v.body.rotation.z=o.physR||0;}
        // wheel spin
        const dist=Math.hypot(o.vx,o.vz)*dt;o.wheelAng+=dist;v.wheels.forEach(w=>{const a=o.wheelAng/w.r;if(w.axis==='z')w.mesh.rotation.z=-a;else w.mesh.rotation.x=-a;});
        if(o.rider){const r=o.rider;if(r.pedal&&v.pedal){v.pedal.rotation.x=o.wheelAng*2.4;r.rig.legs.forEach((l,i)=>{l.th.rotation.x=1.0+Math.sin(o.wheelAng*2.4+(i?Math.PI:0))*.45;l.kn.rotation.x=-1.5+Math.cos(o.wheelAng*2.4+(i?Math.PI:0))*.4;});}
          const fallen=o.fallen&&crash.active;if(fallen){const d=dyn.get(o.id+'_rider');if(d){r.group.removeFromParent();if(!r.detached){r.detached=true;actorRoot.add(r.group);r.group.position.set(o.X,.8,o.Z);}r.group.position.set(d.x!==undefined?o.X+d.x:o.X,d.y+.15,d.z!==undefined?o.Z+d.z:o.Z);r.group.rotation.set(-d.t*2.2,-o.Y,d.t*d.spin*.3);r.group.scale.setScalar(1);}}}
        if(o.fall&&crash.active){o.fallT=Math.min(1,(o.fallT||0)+dt*2.4);v.group.rotation.z=o.fallT*1.45;v.group.position.y=-o.fallT*.1;}
        if(v.ball)v.ball.rotation.x+=dist/.11;
        if(v.beacon){const ph=Math.floor(t*4)%2;v.beacon.red.material.emissiveIntensity=ph?5:.3;v.beacon.blue.material.emissiveIntensity=ph?.3:5;}
        // crumple for non-GLB hulls handled in dent()
      }
    });
    // ego
    {const g=ego.group;g.position.set(ego.X,0,ego.Z);g.rotation.set(0,-ego.Y,0);
      const v=ego.v;const braking=!!state.egoBrake||(crash.active&&!crash.hit);v.brakeMat&&(v.brakeMat.opacity=braking?.95:(lit?.35:0));if(v.headMat)v.headMat.opacity=lit?.85:0;
      ego.tails.forEach(s=>{s.material.opacity=braking?.95:(lit?.45:0);s.scale.setScalar(braking?1:.6);});ego.heads.forEach(s=>{s.material.opacity=lit?.9:0;});
      const hz=crash.done&&Math.floor(realTime*2.4)%2===0;if(hz){ego.tails.forEach(s=>{s.material.opacity=.95;s.scale.setScalar(1);});}
      ego.pitch=lerp(ego.pitch||0,braking?-.04:(spd>0.2?.012:0),Math.min(1,dt*4));if(ego.physP!=null)ego.pitch=ego.physP;v.body.rotation.x=ego.pitch;v.body.rotation.z=ego.physR||0;
      const dist=(ego.vz||0)*dt;
      const cb=ego.cabin;if(cb&&cb.cab.visible){const kmh=Math.round((crash.active?Math.hypot(ego.vx||0,ego.vz||0):spd*BASE_MS)*3.6);cb.wheel.rotation.z=-(crash.out?crash.out.psi*4:0);
        if(kmh!==cb.last){cb.last=kmh;const c=cb.cx;c.fillStyle='#05080c';c.fillRect(0,0,256,128);c.fillStyle='#7fe8ff';c.font='bold 64px sans-serif';c.textAlign='center';c.fillText(String(kmh),128,78);c.font='20px sans-serif';c.fillStyle='#8aa';c.fillText('km/h',128,104);c.strokeStyle='#27c4a0';c.lineWidth=5;c.beginPath();c.arc(128,64,58,Math.PI*.75,Math.PI*.75+Math.min(1,kmh/140)*Math.PI*1.5);c.stroke();cb.ct.needsUpdate=true;}}
    }
    // detached riders keep following their bike until impact
  }
  function updateLights(){
    if(!spots.length)return;
    const cand=[];[ego,...actors].forEach(o=>{if(!o.v||!o.v.head||!o.v.head.length||(o.kind==='cycle'))return;const dz=o.Z-ego.Z;if(dz<-70||dz>10)return;cand.push({o,w:Math.abs(dz)+(o===ego?-100:0)});});
    cand.sort((a,b)=>a.w-b.w);
    spots.forEach((s,i)=>{const c=cand[i];if(!c){s.intensity=0;return;}const o=c.o;const yaw=o.Y;const fx=Math.sin(yaw),fz=-Math.cos(yaw);const hl=(o.v.length||4)/2;
      s.position.set(o.X+fx*hl*.9,.75,o.Z+fz*hl*.9);s.target.position.set(o.X+fx*22,0,o.Z+fz*22);s.target.updateMatrixWorld();s.intensity=(o===ego?(night?900:380):(night?420:200))*(o.free&&o!==ego?.5:1);s.angle=o===ego?.55:.42;s.penumbra=.75;});
  }
  function updateRings(){
    const picking=!!state.pickHint;
    actors.forEach((o,i)=>{const m=hintRings[i];m.visible=picking&&o.kind!=='ball'&&!(crash.active);if(!m.visible)return;const f=FOOT[o.kind]||FOOT.car;const R=Math.max(.7,Math.max(f[0]*(o.ls||1),f[1])*(o.sc||1)*1.25);const pulse=1+Math.sin(realTime*5+i)*.06;m.position.set(o.X,.05,o.Z);m.scale.setScalar(R*pulse);m.material.opacity=.45+Math.sin(realTime*5+i)*.2;});
    const hz=state.hazard&&state.ring!==false?actors.find(o=>o.id===state.hazard):null;hazardRing.visible=!!hz&&!crash.hit;
    if(hz){const f=FOOT[hz.kind]||FOOT.car;const R=Math.max(.9,Math.max(f[0]*(hz.ls||1),f[1])*(hz.sc||1)*1.35);hazardRing.position.set(hz.X,.06,hz.Z);hazardRing.scale.setScalar(R*(1+Math.sin(realTime*7)*.07));}
  }
  function updateRain(dt){
    if(!rain)return;const pos=rain.geometry.attributes.position.array;const fall=20*dt,drift=(crash.active?0:spd*BASE_MS)*dt*.6;
    for(let i=0;i<RN;i++){let x=rainPts[i*3],y=rainPts[i*3+1],z=rainPts[i*3+2];y-=fall;z+=drift;if(y<0||z>12){x=(Math.random()-.5)*28;y=9+Math.random()*5;z=8-Math.random()*40;}rainPts[i*3]=x;rainPts[i*3+1]=y;rainPts[i*3+2]=z;
      const wx=camera.position.x*0+ego.X+x,wz=ego.Z+z-8;pos[i*6]=wx;pos[i*6+1]=y;pos[i*6+2]=wz;pos[i*6+3]=wx-.03;pos[i*6+4]=y+.55;pos[i*6+5]=wz-(crash.active?0:spd*.22);}
    rain.geometry.attributes.position.needsUpdate=true;
  }
  function updateSkids(dt){
    const braking=(state.egoBrake&&spd>.15)||(crash.active&&!crash.hit&&crash.v0>6);
    if(!crash.active){skidGroup.position.z+=spd*BASE_MS*dt;}
    if(braking){const v=crash.active?Math.hypot(ego.vx,ego.vz):spd*BASE_MS;skidAcc+=Math.max(v,2)*dt;
      if(skidAcc>.85){skidAcc=0;[-.72,.72].forEach(dx=>{const i=skidN%SK;skidN++;skidP.set(ego.X+Math.cos(ego.Y)*dx+Math.sin(ego.Y)*1.4,.012,ego.Z+Math.sin(ego.Y)*dx*.0+(-Math.cos(ego.Y))*-1.4-skidGroup.position.z);skidQ.setFromAxisAngle(new THREE.Vector3(0,1,0),-ego.Y);skidM.compose(skidP,skidQ,skidS);skidMesh.setMatrixAt(i,skidM);skidMesh.count=Math.min(SK,skidN);skidMesh.instanceMatrix.needsUpdate=true;});}
      if(Math.random()<.4&&(spd>.4||crash.active))smoke.emit({x:ego.X+(Math.random()-.5)*1.6,y:.12,z:ego.Z+1.5,vx:(Math.random()-.5)*.4,vy:.5,vz:.6,life:1.2,size:.45,grow:1.3,r:.86,g:.86,b:.9,a:.3,drag:.95});}
    if(!crash.active&&egoBraking!==!!state.egoBrake){egoBraking=!!state.egoBrake;if(egoBraking&&spd>.5)sound.skid(true);else sound.skid(false);}
  }
  function mirrorRender(){
    if(!mirrorRT||camKey!=='drive'||shot.name==='establish'&&intro<3.6||crash.active&&shot.name!=='hood'&&false){mirrorRect=null;return;}
    if(T.mirror===2&&(frameCount&1)){return;}
    const asp=size.w/size.h,mw=Math.round(size.w*(asp<1?.62:.38)),mh=Math.round(mw*.32),mx=Math.round((size.w-mw)/2),my=Math.round(size.h-mh-size.h*.035);
    mirrorRect={x:mx,y:my,w:mw,h:mh};
    mirrorCam.aspect=mw/mh;mirrorCam.updateProjectionMatrix();mirrorCam.position.set(ego.X+.15,1.3,ego.Z+2.3);mirrorCam.lookAt(ego.X*.7,.5,ego.Z+40);
    ego.group.visible=false;actors.forEach(o=>o.group.visible=true);hintRings.forEach(r=>r.visible=false);hazardRing.visible=false;
    const so=renderer.shadowMap.enabled;renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(mirrorRT);renderer.clear();renderer.render(scene,mirrorCam);renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate=true;ego.group.visible=true;
    mirrorFrame.scale.set(mw+8,mh+8,1);mirrorFrame.position.set(mx+mw/2,my+mh/2,0);mirrorQuad.scale.set(-mw,mh,1);mirrorQuad.position.set(mx+mw/2,my+mh/2,.1);
  }
  let lastCull=null;
  function render(){
    const cull=camKey==='drive'?ego.Z+2.2:null;lastCull=cull;
    actors.forEach(o=>{o.group.visible=cull==null||!(o.Z-o.r*.55>cull);if(o.rider&&o.rider.detached)o.rider.group.visible=true;});
    renderer.toneMappingExposure=mood.exp*(1+flash*.9);
    if(composer){if(bloom)bloom.strength=mood.bloom+flash*.5;composer.render();}else renderer.render(scene,camera);
    // mirror (drawn over the final image)
    if(mirrorRT&&camKey==='drive'){mirrorRender();if(mirrorRect){renderer.autoClear=false;renderer.clearDepth();renderer.render(overlay,ortho);renderer.autoClear=true;}}
    actors.forEach(o=>o.group.visible=true);
  }

  function frame(now){
    if(!alive)return;
    if(!canvas.isConnected){api.destroy();return;}
    const dtReal=Math.min(.05,(now-last)/1000);last=now;realTime+=dtReal;frameCount++;
    // adaptive quality: step down once if the device cannot keep up
    dtAvg=lerp(dtAvg,dtReal*1000,.05);
    if(hdPR&&frameCount%45===0&&dtAvg>28&&hdPR>1.25){hdPR=Math.max(1.25,hdPR*.85);size.w=0;resize();buildComposer();}
    if(frameCount===150&&dtAvg>32&&!downgraded&&tier!=='low'){downgraded=true;tier=tier==='high'?'mid':'low';T={...TIERS[tier]};renderer.shadowMap.enabled=T.shadow>0;sun.castShadow=T.shadow>0;renderer.setPixelRatio(Math.min(T.pr,devicePixelRatio||1));size.w=0;resize();if(!T.post)composer=null;else buildComposer();}
    const dt=dtReal*timeScale;time+=dt;state.ts=timeScale;
    if(spd!==spdTo){const k=Math.min(1,dtReal*spdRate);spd+=(spdTo-spd)*k;if(Math.abs(spd-spdTo)<.004)spd=spdTo;}
    if((crossing3||junc3||hasAnch)&&!crash.active){const cap=Math.sqrt(2*4.5*Math.max(0,CZ_MAX-czShift))/BASE_MS;if(spd>cap)spd=cap;czShift=Math.min(CZ_MAX,czShift+spd*BASE_MS*dt);if(crossing3)world.cross.position.z=czShift;if(junc3)world.setJ(czShift-CZ_MAX);}
    if(!crash.active){scroll+=spd*BASE_MS*dt;world.update(scroll);}
    if(opts.onSpeed)opts.onSpeed(crash.active?Math.hypot(ego.vx||0,ego.vz||0)/BASE_MS:spd);
    updateActors(dt);
    if(crash.active)stepCrash(dt);
    applyActors(dt);
    if(crash.active&&opts.onGap){let mg=1e9;for(const o of actors){if(o.kind==='ball')continue;const d=Math.hypot(o.X-ego.X,o.Z-ego.Z)-(FOOT.ego[1]+(FOOT[o.kind]||FOOT.car)[1]*(o.sc||1))*.9;if(d<mg)mg=d;}if(!(crash.minGap<=mg)){crash.minGap=Math.max(0,mg);opts.onGap(crash.minGap);}}
    if(opts.audit){const T=tel;tel.frames++;if(frameCount>40)tel.maxDt=Math.max(tel.maxDt,dtReal*1000);
      const all=actors.concat([ego]);
      for(const o of all){if(!isFinite(o.X)||!isFinite(o.Z)||!isFinite(o.Y)){tel.nan=true;continue;}
        const gy=o.group?o.group.position.y:0;tel.maxY=Math.max(tel.maxY,gy);
        const sp=Math.hypot(o.vx||0,o.vz||0);if(o!==ego||crash.active)tel.maxV=Math.max(tel.maxV,sp);
        if(Math.abs(o.X-EGO.x)>16)tel.off.add(o.id);}
      if(crash.active){const sp=Math.hypot(ego.vx||0,ego.vz||0);if(tel.lastEv!=null){const a=Math.abs(sp-tel.lastEv)/Math.max(dt,1e-3);if(a>tel.maxAcc&&!crash.hit)tel.maxAcc=a;}tel.lastEv=sp;tel.egoV=sp;tel.egoXmin=Math.min(tel.egoXmin,ego.X);tel.egoXmax=Math.max(tel.egoXmax,ego.X);}
      if(crash.done||crash.hit){for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j];if(a.kind==='ball'||b.kind==='ball')continue;const ra=((FOOT[a.kind]||FOOT.car)[1]*(a.sc||1)),rb=((FOOT[b.kind]||FOOT.car)[1]*(b.sc||1));const d=Math.hypot(a.X-b.X,a.Z-b.Z);if(d<(ra+rb)*.55)tel.pen++;}}
      tel.impacts=crash.events;tel.done=crash.done;tel.hit=crash.hit;tel.t=crash.t;}
    // sun/shadow follows the action
    sun.position.set(ego.X+sunOff.x,sunOff.y,ego.Z+sunOff.z);sun.target.position.set(ego.X,0,ego.Z-8);sun.target.updateMatrixWorld();
    if(night&&stars)stars.position.set(camera.position.x,0,camera.position.z);
    sky.position.copy(camera.position);
    updateCamera(dtReal);
    updateLights();updateRings();updateRain(dt);updateSkids(dt);
    const scale=size.h*renderer.getPixelRatio()*.5/Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
    smoke.update(dt,scale);glow.update(dt,scale);glassFx.update(dt);debrisFx.update(dt);
    camera.updateMatrixWorld();
    render();
    raf=requestAnimationFrame(frame);
  }

  /* ---------- picking ---------- */
  const proj=(p,cam)=>{const v=p.clone().project(cam);return v.z>1||v.z<-1?null:v;};
  function pickAt(cx,cy){
    const r=canvas.getBoundingClientRect();const px=cx-r.left,py=cy-r.top;let best=null,bd=1e9;
    const consider=(cam,rect,cull,mirrored)=>actors.forEach(o=>{
      if(o.kind==='ball'&&false)return;if(cull!=null&&o.Z-o.r*.55>cull)return;
      const c=proj(new THREE.Vector3(o.X,(o.h||1)*.55,o.Z),cam);if(!c)return;let sx=(c.x*.5+.5);if(mirrored)sx=sx;const X=rect.x+sx*rect.w,Y=rect.y+(1-(c.y*.5+.5))*rect.h;
      if(X<rect.x||X>rect.x+rect.w||Y<rect.y||Y>rect.y+rect.h)return;
      const q=proj(new THREE.Vector3(o.X+Math.max(.6,o.r),(o.h||1)*.55,o.Z),cam);const rad=Math.max(34,q?Math.hypot((q.x-c.x)*.5*rect.w,(q.y-c.y)*.5*rect.h)*1.25:0);
      const d=Math.hypot(px-X,py-Y);if(d<rad&&d/rad<bd){bd=d/rad;best=o.id;}});
    const scale=1;
    if(mirrorRect&&camKey==='drive'&&px>=mirrorRect.x/1&&px<=mirrorRect.x+mirrorRect.w&&py>=(size.h-mirrorRect.y-mirrorRect.h)&&py<=(size.h-mirrorRect.y)){
      // inside the mirror: the picture is flipped horizontally
      const mx=(px-mirrorRect.x)/mirrorRect.w;actors.forEach(o=>{const c=proj(new THREE.Vector3(o.X,(o.h||1)*.5,o.Z),mirrorCam);if(!c)return;const sx=1-(c.x*.5+.5),sy=1-(c.y*.5+.5);const my=(py-(size.h-mirrorRect.y-mirrorRect.h))/mirrorRect.h;const d=Math.hypot(mx-sx,(my-sy)*.3);if(d<.16&&d<bd){bd=d;best=o.id;}});
      return best;}
    consider(camera,{x:0,y:0,w:size.w,h:size.h},lastCull,false);
    return best;
  }

  /* ---------- API ---------- */
  setShot('establish',0);
  raf=requestAnimationFrame(frame);
  const tel={frames:0,maxDt:0,maxY:0,maxV:0,nan:false,off:new Set(),maxAcc:0,lastEv:null,egoV:0,egoXmin:1e9,egoXmax:-1e9,pen:0,impacts:0,done:false,hit:false,t:0};
  const api={
    get tel(){return {...tel,gap:crash.minGap,off:[...tel.off],health:[...health.values()].map(h=>({name:h.name,surv:+h.surv.toFixed(2),kmh:Math.round(h.kmh)}))};},
    view(k){if(k===camKey)return;camKey=k==='top'?'top':k==='cabin'?'cabin':'drive';setShot(camKey==='top'?'top':(phaseShot(phase)),1.0);},
    get viewKey(){return camKey;},
    speed(v,secs=.5){if(crash.active)return;spdTo=v;spdRate=secs>0?3/secs:1000;if(secs<=0)spd=v;},
    shake(){trauma=Math.min(1,trauma+.5);},
    crash(power=1){startCrash(power);},
    outcome(m){startOutcome(m||{});},
    physics(p){Object.assign(PH,p);MASS.ego=PH.mass;},
    phase(p){phase=p;if(camKey==='top'||camKey==='cabin')return;if(crash.active)return;
      if(p==='intro'){intro=3.6;setShot('establish',1.2);resetCrash();}
      else setShot(phaseShot(p),p==='watch'?1.8:1.1);},
    pick:pickAt,
    where(id){const o=actors.find(x=>x.id===id);if(!o)return null;const c=proj(new THREE.Vector3(o.X,(o.h||1)*.55,o.Z),camera);if(!c)return null;const r=canvas.getBoundingClientRect();return[r.left+(c.x*.5+.5)*r.width,r.top+(1-(c.y*.5+.5))*r.height];},
    contacts(){return actors.filter(o=>o.contact).map(o=>o.id);},
    audio(on){sound.on=on;if(!on)sound.skid(false);},
    quality(q){if(TIERS[q]){tier=q;T={...TIERS[q]};renderer.shadowMap.enabled=T.shadow>0;sun.castShadow=T.shadow>0;size.w=0;resize();buildComposer();}},
    get tier(){return tier;},
    get crashed(){return crash.hit;},
    destroy(){try{pw&&pw.free();}catch(err){}pw=null;
      if(!alive)return;alive=false;cancelAnimationFrame(raf);ro.disconnect();sound.dispose();
      scene.traverse(o=>{if(o.geometry)o.geometry.dispose();const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(m=>{['map','bumpMap','roughnessMap','emissiveMap'].forEach(k=>m[k]&&m[k].dispose&&m[k].dispose());m.dispose&&m.dispose();});});
      world.dispose();smoke.dispose();glow.dispose();glassFx.dispose();debrisFx.dispose();hdrDead=true;hdrRT&&hdrRT.dispose();envRT.dispose();pmrem.dispose();mirrorRT&&mirrorRT.dispose();composer&&composer.dispose();
      renderer.dispose();const lc=renderer.getContext().getExtension('WEBGL_lose_context');if(lc)lc.loseContext();
    },
  };
  function phaseShot(p){return p==='watch'?'chase':p==='spot'?'spot':p==='choose'?'choose':p==='result'?'hero':p==='intro'?'establish':'chase';}
  function resetCrash(){
    if(!crash.active&&!crash.done&&!crash.hit)return;
    crash.active=false;crash.done=false;crash.hit=false;crash.t=0;crash.tImpact=-1;crash.target=null;crash.shot2=crash.shot3=false;crash.settledSince=0;crash.horned=false;crash.minGap=1e9;
    crash.out=null;outViz.visible=false;trailN=0;trailGeo.setDrawRange(0,0);if(hdPR){hdPR=0;size.w=0;resize();buildComposer();}
    dyn.clear();timeScale=1;spd=spdTo=0;sound.skid(false);
    smoke.clear();glow.clear();glassFx.clear();debrisFx.clear();skidMesh.count=0;skidN=0;
    [ego,...actors].forEach(o=>{o.physP=o.physR=null;o.pvx=null;o.sp=o.spv=o.sr=o.srv=0;if(o.v&&o.v.body){o.v.body.rotation.z=0;}});
    ego.free=false;ego.X=EGO.x;ego.Z=EGO.z;ego.Y=0;ego.vx=ego.vz=0;ego.pitch=0;ego.lastZ=null;
    actors.forEach(o=>{o.free=false;o.rag=false;o.fall=0;o.fallT=0;o.fallen=false;o.vx=o.vz=0;o.w=0;o.yaw=null;o.last=null;o.cool=null;o.ragY=0;o.ragT=0;
      if(o.group)o.group.position.y=0;if(o.v){o.v.group.rotation.z=0;o.v.group.position.y=0;}
      if(o.rider&&o.rider.detached){o.rider.group.removeFromParent();o.v.group.add(o.rider.group);o.rider.group.position.set(0,.38,.32);o.rider.group.rotation.set(0,0,0);o.rider.detached=false;}});
    if(ego.cool)ego.cool=null;
    // dents persist in cloned geometry; reload is cheapest via a remount, so the host remounts when replaying after a crash
    skidGroup.position.z=0;
  }
  return api;
}
