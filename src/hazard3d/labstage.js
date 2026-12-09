// Studio-grade 3D stage for the science labs: PBR road, HDRI lighting, real car model, physically driven animation.
import * as THREE from 'three';
import {lt as T} from '../lib/labtext';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {carFromGLB,buildCarFallback} from './vehicles';
import {makeDeformer,makeDebris} from './crashfx';
import {SCENE_LABS,STUDIO_SCENES,makers} from './labscenes';
import {makers2} from './labscenes2';
import {makers3,bikeWithRider} from './labscenes3';
import {makers4} from './labscenes4';
import {makers5} from './labscenes5';
import {makers6} from './labscenes6';
import {makers7} from './labscenes7';
import {makers8} from './carsim';
const MAKERS={...makers,...makers2,...makers3,...makers4,...makers5,...makers6,...makers7,...makers8};
const FAM={stopping:'brake',abs:'brake',slope:'brake',ghat:'brake',signal:'brake',bikebrake:'brake',reaction:'travel',eyesoff:'travel',microsleep:'travel',cornering:'corner',banking:'corner',rollover:'corner',weighttransfer:'corner',crosswind:'corner',energy:'crash',seatbelt:'crash',airbag:'crash',helmet:'crash'};
const G=9.81,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=x=>x*x*(3-2*x);
function label(text,{w=256,h=64,fg='#fff',bg='rgba(10,14,22,.78)',fs=30}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.beginPath();x.roundRect(2,2,w-4,h-4,14);x.fill();x.fillStyle=fg;x.font=`700 ${fs}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,h/2+2);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.renderOrder=30;s.scale.set(w/64*.55,h/64*.55,1);s.userData.tex=t;s.userData.dim={w,h,fs,fg};return s;
}
export async function mountLab(canvas,{lab='stopping',values={},onFrame}={}){
  const kind=SCENE_LABS[lab];const fam=kind?'scene':(FAM[lab]||'hero');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(38,16/9,.1,4000);
  const studio=fam==='hero'||(fam==='scene'&&STUDIO_SCENES.has(kind));let nightFlag=false,hdrTex=null;
  scene.background=new THREE.Color(studio?0x1b2433:0x9db4cc);scene.fog=studio?new THREE.Fog(0x1b2433,30,90):new THREE.Fog(0xb4c4d4,70,420);
  let fogLocked=false;
  new RGBELoader().load('/hdri/day.hdr',t=>{t.mapping=THREE.EquirectangularReflectionMapping;const p=new THREE.PMREMGenerator(renderer);const env=p.fromEquirectangular(t).texture;hdrTex=t;scene.environment=env;if(!studio&&!nightFlag&&!fogLocked){scene.background=t;scene.backgroundBlurriness=.02;scene.fog=new THREE.Fog(0xa9bccd,120,520);}scene.environmentIntensity=studio?1.1:1;p.dispose();});
  const sun=new THREE.DirectionalLight(0xfff1dd,studio?2.4:3.1);sun.position.set(-18,28,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-30;sc.right=30;sc.top=30;sc.bottom=-30;sc.near=1;sc.far=120;sun.shadow.bias=-.0002;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
  const rim=new THREE.DirectionalLight(0x8fb4ff,studio?1.6:.4);rim.position.set(20,10,-18);scene.add(rim);
  const hemi=new THREE.HemisphereLight(0xdfe9ff,0x40372b,.35);scene.add(hemi);
  const roadMats=[],groundMats=[];
  const TL=new THREE.TextureLoader();const tex=(n,rx,ry,srgb)=>{const t=TL.load('/tex/'+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
  const asphalt=(rx,ry)=>{const m=asphaltRaw(rx,ry);roadMats.push(m);return m;};const asphaltRaw=(rx,ry)=>new THREE.MeshStandardMaterial({map:tex('asphalt_02_diff',rx,ry,true),normalMap:tex('asphalt_02_nor_gl',rx,ry),color:0xb8b8b8,roughness:.95,metalness:0,envMapIntensity:.05});
  const world=new THREE.Group();scene.add(world);
  const addMesh=(g,m,x,y,z,rx=-Math.PI/2)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.x=rx;o.receiveShadow=true;world.add(o);return o;};
  let car;if(lab==='bikebrake'){car=bikeWithRider('#b91c1c');}else{try{car=await carFromGLB('suv','#b3121b');}catch(e){car=buildCarFallback('#b3121b');}}
  const rig=new THREE.Group();rig.add(car.group);world.add(rig);
  const state={t:0,phase:'idle',run:0,shake:0,hit:false,dist:0,v:0,skid:0,info:null,cam:{p:new THREE.Vector3(8,2.2,6),a:new THREE.Vector3(0,.8,-6),init:false}};
  // ---------- environments ----------
  let roadZ0=0,roadLen=(fam==='scene'?1100:360),skidInst=null,zones=null,marks=null,hazard=null,ring=null,P={};
  function buildBrake(){
    addMesh(new THREE.PlaneGeometry(9.4,roadLen),asphalt(2.4,roadLen/3.2),0,0,-roadLen/2+40);
    const gm=new THREE.MeshLambertMaterial({map:tex('leafy_grass_diff',1114,1114,true),color:0xa9cf93});groundMats.push(gm);
    addMesh(new THREE.PlaneGeometry(6000,6000),gm,0,-.02,-roadLen/2+40);
    const kb=new THREE.MeshStandardMaterial({map:tex('concrete_pavement_02_diff',1,roadLen/3,true),normalMap:tex('concrete_pavement_02_nor_gl',1,roadLen/3),roughness:.95,metalness:0,envMapIntensity:.05,color:0xd0d0d0});
    for(const sx of[-1,1]){const k=new THREE.Mesh(new THREE.BoxGeometry(.5,.16,roadLen),kb);k.position.set(sx*4.95,.08,-roadLen/2+40);k.receiveShadow=true;k.castShadow=true;world.add(k);}
    const c=document.createElement('canvas');c.width=64;c.height=1024;const x=c.getContext('2d');x.clearRect(0,0,64,1024);x.fillStyle='#f4f0dc';for(let y=0;y<1024;y+=128)x.fillRect(28,y,8,64);x.fillRect(2,0,5,1024);x.fillRect(57,0,5,1024);
    const mt=new THREE.CanvasTexture(c);mt.wrapS=mt.wrapT=THREE.RepeatWrapping;mt.repeat.set(1,roadLen/16);mt.colorSpace=THREE.SRGBColorSpace;mt.anisotropy=8;
    addMesh(new THREE.PlaneGeometry(9,roadLen),new THREE.MeshBasicMaterial({map:mt,transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),0,.012,-roadLen/2+40);
    // 10 m ticks
    marks=new THREE.Group();world.add(marks);
    for(let m=0;m<=200;m+=10){const s=label(m+' m',{w:160,h:56,fs:26});s.position.set(5.9,.5,-2.2-m);marks.add(s);const l=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.12),new THREE.MeshBasicMaterial({color:0xf4f0dc,transparent:true,opacity:.7}));l.rotation.x=-Math.PI/2;l.position.set(4.3,.02,-2.2-m);marks.add(l);}
    zones=new THREE.Group();world.add(zones);
    hazard=new THREE.Group();world.add(hazard);
    const cone=(x,z)=>{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.26,.04,18),new THREE.MeshStandardMaterial({color:0x111111,roughness:.7}));const c1=new THREE.Mesh(new THREE.ConeGeometry(.17,.62,20),new THREE.MeshStandardMaterial({color:0xff5a1a,roughness:.5}));c1.position.y=.34;const st=new THREE.Mesh(new THREE.CylinderGeometry(.095,.12,.11,20),new THREE.MeshStandardMaterial({color:0xf4f4f4,roughness:.4}));st.position.y=.36;[b,c1,st].forEach(o=>{o.castShadow=true;g.add(o);});g.position.set(x,.02,z);return g;};
    const bar=new THREE.Mesh(new THREE.BoxGeometry(3.2,.9,.5),new THREE.MeshStandardMaterial({color:0xcfcfcf,roughness:.8}));bar.position.set(0,.45,0);bar.castShadow=true;hazard.add(bar);
    const st=new THREE.Mesh(new THREE.BoxGeometry(3.22,.18,.52),new THREE.MeshStandardMaterial({color:0xe03a1a,roughness:.6}));st.position.set(0,.55,0);hazard.add(st);
    [-1.9,-1.3,1.3,1.9].forEach(x=>hazard.add(cone(x,.6)));
    const sg=label('STOP',{w:160,h:56,fg:'#fff',bg:'rgba(200,30,20,.9)',fs:30});sg.position.set(0,2.0,0);hazard.add(sg);
    const sk=new THREE.InstancedMesh(new THREE.PlaneGeometry(.2,.7),new THREE.MeshBasicMaterial({color:0x050505,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),900);sk.count=0;sk.frustumCulled=false;world.add(sk);skidInst=sk;
  }
  function buildCorner(){
    const R=clamp(values.radius||60,18,140);P.R=R;
    addMesh(new THREE.PlaneGeometry(6000,6000),(()=>{const gm2=new THREE.MeshLambertMaterial({map:tex('leafy_grass_diff',1080,1080,true),color:0xa9cf93});groundMats.push(gm2);return gm2;})(),0,-.02,0);
    const am=asphalt(R/2,1.2);[am.map,am.normalMap,am.roughnessMap].forEach(t=>t&&t.repeat.set(1,1));am.normalMap=null;am.roughnessMap=null;am.roughness=.95;am.metalness=0;const rg=new THREE.Mesh(new THREE.RingGeometry(R-4.6,R+4.6,160,1),am);rg.rotation.x=-Math.PI/2;rg.position.y=0;rg.receiveShadow=true;
    // remap ring UVs to run around the circumference
    const uv=rg.geometry.attributes.uv,pos=rg.geometry.attributes.position;for(let i=0;i<uv.count;i++){const a=Math.atan2(pos.getY(i),pos.getX(i));const r=Math.hypot(pos.getX(i),pos.getY(i));uv.setXY(i,(a+Math.PI)/(2*Math.PI)*(R/1.2),(r-(R-4.6))/9.2*2.4);}world.add(rg);
    const ln=new THREE.Mesh(new THREE.RingGeometry(R-.07,R+.07,160,1),new THREE.MeshBasicMaterial({color:0xf4f0dc,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));ln.rotation.x=-Math.PI/2;ln.position.y=.012;world.add(ln);
    for(const rr of[R-4.4,R+4.4]){const e=new THREE.Mesh(new THREE.RingGeometry(rr-.08,rr+.08,160,1),new THREE.MeshBasicMaterial({color:0xf4f0dc,transparent:true,opacity:.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));e.rotation.x=-Math.PI/2;e.position.y=.012;world.add(e);}
    const sk=new THREE.InstancedMesh(new THREE.PlaneGeometry(.22,.8),new THREE.MeshBasicMaterial({color:0x050505,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),900);sk.count=0;sk.frustumCulled=false;world.add(sk);skidInst=sk;
    ring=label('',{w:320,h:64,fs:26});ring.position.set(0,5,0);world.add(ring);
  }
  function buildHero(){
    const fl=new THREE.Mesh(new THREE.CircleGeometry(40,96),new THREE.MeshStandardMaterial({color:0x1a2230,roughness:.9,metalness:0,envMapIntensity:.2}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;world.add(fl);
    const ringM=new THREE.Mesh(new THREE.RingGeometry(3.6,3.68,128),new THREE.MeshBasicMaterial({color:0x4fb0ff,transparent:true,opacity:.7}));ringM.rotation.x=-Math.PI/2;ringM.position.y=.01;world.add(ringM);
  }
  const WALL=30;let wall=null,pole=null;
  function buildCrash(){
    buildBrake();if(hazard)hazard.visible=false;if(zones)zones.visible=false;
    wall=new THREE.Group();world.add(wall);
    const cm=new THREE.MeshStandardMaterial({map:tex('concrete_pavement_02_diff',3,1,true),normalMap:tex('concrete_pavement_02_nor_gl',3,1),roughness:.95,metalness:0,color:0xdadada});
    const w=new THREE.Mesh(new THREE.BoxGeometry(8,2.6,1.4),cm);w.position.set(0,1.3,-WALL-.7);w.castShadow=true;w.receiveShadow=true;wall.add(w);
    const st=new THREE.Mesh(new THREE.BoxGeometry(8.02,.25,1.42),new THREE.MeshStandardMaterial({color:0xe8b020,roughness:.6}));st.position.set(0,2.2,-WALL-.7);wall.add(st);
    const dm=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xcfe6ff,size:.09,transparent:true,opacity:.9,depthWrite:false}));dm.frustumCulled=false;world.add(dm);P.debris=dm;
  }
  (fam==='corner'?buildCorner:fam==='hero'?buildHero:fam==='crash'?buildCrash:fam==='scene'?(studio?buildHero:()=>{buildBrake();if(hazard)hazard.visible=false;if(zones)zones.visible=false;}):buildBrake)();
  if(fam==='scene'&&studio){rig.visible=false;}
  let scn=null,fx2=null;
  if(fam==='scene'){
    const setText=(sp,text,bg='rgba(10,14,22,.82)')=>{text=String(text).split('\n')[0];const d=sp.userData.dim||{w:256,h:64,fs:26,fg:'#fff'};const key=text+'|'+bg;if(sp.userData.k===key)return;sp.userData.k=key;const cv=sp.material.map.image,x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);x.fillStyle=bg;x.beginPath();x.roundRect(2,2,cv.width-4,cv.height-4,14);x.fill();let fs=d.fs;x.font=`700 ${fs}px sans-serif`;while(x.measureText(text).width>cv.width-24&&fs>10){fs-=1;x.font=`700 ${fs}px sans-serif`;}x.fillStyle=d.fg||'#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(text,cv.width/2,cv.height/2);sp.material.map.needsUpdate=true;};
    const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d'),gg=gx.createRadialGradient(64,64,0,64,64,64);gg.addColorStop(0,'rgba(255,255,255,1)');gg.addColorStop(.25,'rgba(255,246,220,.6)');gg.addColorStop(1,'rgba(255,240,200,0)');gx.fillStyle=gg;gx.fillRect(0,0,128,128);const glowTex=new THREE.CanvasTexture(gc);
    const night=(on,vis)=>{nightFlag=on;if(on){scene.background=new THREE.Color(0x03050a);scene.fog=new THREE.Fog(0x04060b,10,Math.max(120,(vis||50)*3.5));sun.intensity=.03;rim.intensity=.03;hemi.intensity=.05;scene.environmentIntensity=.03;}else{if(hdrTex&&!studio)scene.background=hdrTex;sun.intensity=studio?2.4:3.1;rim.intensity=studio?1.6:.4;hemi.intensity=.35;scene.environmentIntensity=studio?1.1:1;scene.fog=studio?new THREE.Fog(0x1b2433,30,90):new THREE.Fog(0xa9bccd,120,520);}};
    const setFog=(col,near,far)=>{fogLocked=true;scene.fog=new THREE.Fog(col,near,far);scene.background=new THREE.Color(col);};
    const mkCar=async(color,spec)=>{try{return await carFromGLB(spec||'sedan',color);}catch(e){return buildCarFallback(color);}};
    fx2=makeDebris(world);
    scn=await MAKERS[kind]({THREE,world,scene,camera,renderer,car,rig,lab,values,label,setText,fx:fx2,mkCar,night,setFog,glowTex,sun});
    if(['wave','truck','offtrack','door','rev'].includes(kind))rig.visible=false;
    if(kind==='bend'&&marks)marks.visible=false;
  }
  let defo=null,fx=null;if(fam==='crash'||((fam==='brake'||fam==='travel')&&lab!=='bikebrake')){defo=makeDeformer(car);fx=makeDebris(world);}
  const V3b=(x,y,z)=>new THREE.Vector3(x,y,z);
  // ---------- physics (analytic, same model as the lab calculation) ----------
  const FRONT=lab==='bikebrake'?1.05:2.2;
  function plan(v){
    const speed=v.speed||50,v0=speed/3.6;let react=v.reaction||v.seconds||1.5,grip=clamp((v.grip||(lab==='stopping'?.4:.7))*(1-.4*(v.wear||0)/100),.1,1);
    if(lab==='abs')react=v.reaction||1.0;
    let a=grip*G;if(lab==='slope')a=Math.max(.4*G,grip*G+G*(v.grade||8)/100);if(lab==='ghat')a=Math.max(.4*G,grip*G-G*(v.grade||8)/100);
    if(lab==='bikebrake')a=grip*G*.9;
    const absOn=!(['stopping','abs','slope','ghat','signal','bikebrake'].includes(lab)&&v.abs===0);if(!absOn)a*=.72;
    const rd=v0*react,bd=v0*v0/(2*a),tot=rd+bd;
    let H=v.hazard!=null?v.hazard:lab==='signal'?v0*(v.amber||3):fam==='travel'?60:45;
    return{v0,react,a,rd,bd,tot,H,grip,speed,absOn};
  }
  let plan0=null;
  function layoutBrake(){
    plan0=plan(values);const p=plan0;hazard.position.set(0,0,-(p.H+FRONT));
    while(zones.children.length)zones.remove(zones.children[0]);
    const mk=(z0,len,col,txt)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(3.7,Math.max(.01,len)),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));m.rotation.x=-Math.PI/2;m.position.set(0,.02,z0-len/2);zones.add(m);const s=label(txt,{w:300,h:60,fs:26,fg:'#111',bg:col===0xffb020?'rgba(255,190,50,.95)':'rgba(255,90,70,.95)'});s.position.set(0,1.6,z0-len/2);zones.add(s);};
    mk(-FRONT,p.rd,0xffb020,`Thinking ${p.rd.toFixed(1)} m`);mk(-FRONT-p.rd,p.bd,0xff3b30,`Braking ${p.bd.toFixed(1)} m`);
    marks.children.forEach(c=>{});
  }
  // ---------- road surface: dry / wet / gravel / snow ----------
  let surfKind='',weather=null,pebbles=null,pebKey='';
  const kindOf=g=>g==null?'dry':g>=.6?'dry':g>=.4?'wet':g>=.27?'gravel':'snow';
  function buildWeather(kind){
    if(weather){scene.remove(weather);weather.geometry.dispose();weather.material.dispose();weather=null;}
    if(kind==='wet'){const N=2400,a=new Float32Array(N*6);for(let i=0;i<N;i++){const x=(Math.random()-.5)*50,y=Math.random()*18,z=(Math.random()-.5)*70;a.set([x,y,z,x-.03,y+.5,z],i*6);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));weather=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xe4eeff,transparent:true,opacity:.75,depthWrite:false}));weather.userData.kind='wet';}
    else if(kind==='snow'){const N=3200,a=new Float32Array(N*3);for(let i=0;i<N;i++)a.set([(Math.random()-.5)*50,Math.random()*18,(Math.random()-.5)*70],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));weather=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.3,transparent:true,opacity:.95,depthWrite:false}));weather.userData.kind='snow';}
    if(weather){weather.frustumCulled=false;weather.renderOrder=20;scene.add(weather);}
  }
  function buildPebbles(on){
    const key=on?(fam==='corner'?'c'+Math.round(P.R||60):'b'):'';
    if(key===pebKey)return;pebKey=key;
    if(pebbles){world.remove(pebbles);pebbles.geometry.dispose();pebbles.material.dispose();pebbles=null;}
    if(!on)return;const N=fam==='corner'?4200:3600;
    pebbles=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07,0),new THREE.MeshStandardMaterial({roughness:1,metalness:0,color:0xffffff}),N);
    const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),col=new THREE.Color();
    for(let i=0;i<N;i++){let x,z;if(fam==='corner'){const a=Math.random()*Math.PI*2,r=(P.R||60)+(Math.random()-.5)*9.2;x=Math.cos(a)*r;z=Math.sin(a)*r;}else{x=(Math.random()-.5)*9.2;z=40-Math.random()*(roadLen-10);}
      const sc=.5+Math.random()*1.5;e.set(Math.random()*6,Math.random()*6,Math.random()*6);q.setFromEuler(e);m.compose(new THREE.Vector3(x,.025*sc,z),q,new THREE.Vector3(sc,sc*.7,sc));pebbles.setMatrixAt(i,m);
      const b=.35+Math.random()*.4;col.setRGB(b*1.0,b*.92,b*.8);pebbles.setColorAt(i,col);}
    pebbles.instanceMatrix.needsUpdate=true;pebbles.instanceColor.needsUpdate=true;pebbles.receiveShadow=true;world.add(pebbles);
  }
  function applySurface(){
    if(!(fam==='brake'||fam==='corner'||fam==='travel'))return;
    const usable=fam==='brake'||fam==='corner'||fam==='travel';
    const k=usable?kindOf(values.grip):'dry';
    const cfg={dry:{rc:0xb8b8b8,rr:.95,gc:0xa9cf93,sun:1,fog:null},wet:{rc:0x4d5258,rr:.07,gc:0x7fa06c,sun:.8,fog:[0x93a0ad,60,340]},gravel:{rc:0xb39f80,rr:1,gc:0xa9cf93,sun:1,fog:null},snow:{rc:0xdbe4ee,rr:.65,gc:0xf1f6fb,sun:.8,fog:[0xdfe6ee,30,230]}}[k];
    roadMats.forEach(m=>{m.color.setHex(cfg.rc);m.roughness=cfg.rr;if(m.normalMap)m.normalScale.set(k==='snow'?.25:1,k==='snow'?.25:1);m.needsUpdate=true;});
    groundMats.forEach(m=>{if(m.userData.map0===undefined)m.userData.map0=m.map;m.map=k==='snow'?null:m.userData.map0;m.color.setHex(k==='snow'?0xf3f7fb:k==='gravel'?0xc2a67c:k==='wet'?0x8fb283:0xa9cf93);m.needsUpdate=true;});
    if(!nightFlag){sun.intensity=(studio?2.4:3.1)*cfg.sun;scene.fog=cfg.fog?new THREE.Fog(cfg.fog[0],cfg.fog[1],cfg.fog[2]):(studio?new THREE.Fog(0x1b2433,30,90):new THREE.Fog(0xa9bccd,120,520));}
    if(k!==surfKind){surfKind=k;buildWeather(k);}
    buildPebbles(k==='gravel');
  }
  function weatherStep(dt){
    if(!weather)return;weather.position.copy(camera.position);
    const pos=weather.geometry.attributes.position,a=pos.array,t=performance.now()*.001;
    if(weather.userData.kind==='wet'){for(let i=0;i<a.length;i+=6){a[i+1]-=24*dt;a[i+4]-=24*dt;if(a[i+1]<-2){const y=16+Math.random()*3;a[i+1]=y;a[i+4]=y+.5;}}}
    else{for(let i=0;i<a.length;i+=3){a[i+1]-=1.7*dt;a[i]+=Math.sin(t*.9+i)*.35*dt;if(a[i+1]<-2)a[i+1]=16+Math.random()*3;}}
    pos.needsUpdate=true;
  }
  function readCorner(){P.R=clamp(values.radius||60,18,140);if(lab==='rollover')P.R=clamp(120*(1-(values.turn||.5)),18,140);P.v0=(values.speed||50)/3.6;P.mu=clamp((values.grip||.7)*(1-.4*(values.wear||0)/100),.15,1.1);P.bank=lab==='banking'?(values.bank??5)*Math.PI/180:0;P.wind=lab==='crosswind'?values.wind??50:0;}
  function start(){
    if(defo&&fam!=='crash'){defo.reset();fx.clear();state.fin=false;}
    if(fam==='brake'){const gr=Math.atan((values.grade||0)/100);world.rotation.x=lab==='slope'?gr:lab==='ghat'?-gr:0;world.updateMatrix();}
    if(state.rd){const r=car.rider,sv=state.rd.sv,g=r.group,rg=r.rig;g.removeFromParent();car.group.add(g);g.position.copy(sv.pos);g.rotation.copy(sv.rot);rg.hips.position.y=sv.hy;rg.body.rotation.x=sv.bx;rg.legs.forEach((l,i)=>{l.th.rotation.x=sv.l[i][0];l.kn.rotation.x=sv.l[i][1];});rg.arms.forEach((q,i)=>{q.sh.rotation.x=sv.a[i][0];q.el.rotation.x=sv.a[i][1];});car.body.rotation.set(0,car.body.rotation.y,0);state.rd=null;}
    state.t=0;state.phase='run';state.hit=false;state.shake=0;state.skid=0;state.dist=0;state.info=null;state.v=0;if(skidInst)skidInst.count=0;state.cam.init=false;
    if(fam==='scene'){if(!studio){rig.position.set(0,0,0);rig.rotation.set(0,0,0);car.body.position.set(0,0,0);(car.body.rotation.x=0,car.body.rotation.z=0);car.brakeMat&&(car.brakeMat.opacity=0);}fx2&&fx2.clear();scn&&(scn._ls=null);scn.start();return;}
    if(fam==='crash'){
      const v0=P.v0=clamp((values.speed||50),10,140)/3.6,m=P.m=clamp(values.mass||1400,500,4000);
      P.KE=.5*m*v0*v0;P.h=v0*v0/(2*G);P.d=clamp(P.KE/190000*clamp(values.crumple==null?100:values.crumple,0,800)/100,.02,2.6);P.a=v0*v0/(2*P.d);P.s0=WALL-(car.length||4.4)/2;P.burst=false;P.s=P.s0-26;P.contact=-1;P.us=0;P.fin=false;
      (car.body.rotation.x=0,car.body.rotation.z=0);rig.position.set(0,0,-P.s);if(defo)defo.reset();if(fx)fx.clear();
      if(P.debris){P.debris.geometry.dispose();P.debris.geometry=new THREE.BufferGeometry();P.dv=null;}
      if(pole){world.remove(pole);pole.traverse(o=>{if(o.material?.map)o.material.map.dispose();});pole=null;}
      const fl=P.h/3;pole=new THREE.Group();const H=Math.min(P.h,36);const pm=new THREE.Mesh(new THREE.BoxGeometry(.14,H,.14),new THREE.MeshStandardMaterial({color:0x4fb0ff,emissive:0x1a5fa0,emissiveIntensity:.6}));pm.position.set(0,H/2,0);pole.add(pm);
      for(let f=1;f*3<=H;f++){const t=new THREE.Mesh(new THREE.BoxGeometry(.9,.05,.05),new THREE.MeshBasicMaterial({color:0xcfe6ff}));t.position.set(.4,f*3,0);pole.add(t);}
      const lb=label(`${P.h.toFixed(1)} m drop = ${fl.toFixed(1)} floors`,{w:360,h:64,fs:26,bg:'rgba(20,70,120,.88)'});lb.position.set(0,H+.9,0);pole.add(lb);pole.position.set(-5.8,0,-WALL+3);world.add(pole);
      return;
    }
    if(fam==='corner'){state.th=0;readCorner();}
    else if(fam!=='hero'&&fam!=='scene'){layoutBrake();if(hazard){hazard.rotation.set(0,0,0);hazard.children.forEach(c=>{if(c.userData.p0){c.position.copy(c.userData.p0);c.rotation.set(0,0,0);}else c.userData.p0=c.position.clone();});}}
    applySurface();
  }
  // ---------- per-frame ----------
  const tmp=new THREE.Vector3();
  function bikeCrash(dt,u,sx){
    const r=car.rider,g=r.group,rg=r.rig;
    if(!state.rd){const sv={pos:g.position.clone(),rot:g.rotation.clone(),hy:rg.hips.position.y,bx:rg.body.rotation.x,l:rg.legs.map(l=>[l.th.rotation.x,l.kn.rotation.x]),a:rg.arms.map(q=>[q.sh.rotation.x,q.el.rotation.x])};
      world.attach(g);const vi=state.vimp,vy=2.4+vi*.12,h0=g.position.y+.9,tf=(vy+Math.sqrt(vy*vy+2*G*h0))/G;
      state.rd={sv,vy,tf,x0:g.position.x,y0:g.position.y,z0:g.position.z,vs:vi*.85,vz:-vi*.85,dir:Math.random()<.5?-1:1,landed:false,lastU:0};}
    const d=state.rd,vi=state.vimp;
    if(u<d.tf){const y=Math.max(0,d.y0+d.vy*u-.5*G*u*u);g.position.set(d.x0+d.dir*.25*u,y,d.z0+d.vz*u);g.rotation.set(-1.5*Math.PI*clamp(u/d.tf,0,1),d.dir*.3*u,d.dir*.5*clamp(u/d.tf,0,1));d.zl=g.position.z;d.xl=g.position.x;
      rg.legs.forEach((l,i)=>{l.th.rotation.x=.4+Math.sin(u*11+i*2.1)*.9;l.kn.rotation.x=-.6-Math.abs(Math.sin(u*9+i))*.8;});rg.arms.forEach((q,i)=>{q.sh.rotation.x=-1.1+Math.sin(u*10+i*1.7)*.7;q.el.rotation.x=-.4;});}
    else{d.landed=true;d.vs=Math.max(0,d.vs-6.9*dt);d.zl-=d.vs*dt;g.position.set(d.xl+d.dir*.35*Math.min(1,(u-d.tf)),0,d.zl);g.rotation.y+=d.dir*dt*d.vs*.12;g.rotation.z=d.dir*.5;
      rg.legs.forEach(l=>{l.th.rotation.x+=(.15-l.th.rotation.x)*Math.min(1,dt*4);l.kn.rotation.x+=(-.25-l.kn.rotation.x)*Math.min(1,dt*4);});rg.arms.forEach(q=>{q.sh.rotation.x+=(.3-q.sh.rotation.x)*Math.min(1,dt*4);});}
    const b=car.body,k1=sm(clamp(u/.3,0,1)),k2=sm(clamp((u-.4)/.4,0,1)),k3=sm(clamp((u-.5)/.5,0,1));
    b.rotation.x=-.95*k1*(1-k2);b.rotation.z=1.5*d.dir*k3;
    rig.position.z=-(sx+Math.min(1.6,vi*.14*(1-Math.exp(-u*3))));rig.position.x+=d.dir*.25*k3;
  }
  function stepBrake(dt){
    const p=plan0;state.t+=dt;const t=state.t;const tr=p.react;let s,v,braking=false,dec=0;
    if(t<tr){s=p.v0*t;v=p.v0;}
    else{const tb=t-tr,tstop=p.v0/p.a;if(tb<tstop){s=p.v0*tr+p.v0*tb-.5*p.a*tb*tb;v=p.v0-p.a*tb;braking=true;dec=p.a;}else{s=p.tot;v=0;}}
    // collision with the hazard
    if(!state.hit&&s>=p.H){state.hit=true;const vi=Math.max(0,Math.sqrt(Math.max(0,v*v)));state.vimp=vi;state.shake=Math.min(1,.25+vi/18);state.hitAt=t;state.sHit=p.H;if(fx){fx.burst(V3b(0,.7,-p.H-FRONT+.2),0,clamp(vi*vi*700/450000,.1,1),vi);}state.dmax=clamp(.5*1400*vi*vi/190000,.05,1.6);state.crushT=Math.max(.05,2*state.dmax/Math.max(vi,1));}
    if(state.hit){s=state.sHit;v=Math.max(0,v*(1-clamp((t-state.hitAt)*6,0,1)));braking=true;{const u=t-state.hitAt,T=state.crushT,x=u<T?state.vimp*u-.5*(state.vimp/T)*u*u:state.dmax;if(defo)defo.apply(x,u>=T&&!state.fin);if(u>=T)state.fin=true;if(fx&&x<state.dmax*.98)fx.steam(V3b((Math.random()-.5)*.5,.9,-p.H-FRONT+1.4),dt);}
      const hz=hazard;const k=clamp((t-state.hitAt)/1.4,0,1);hz.position.z=-(p.H+FRONT)-k*state.vimp*.09;hz.rotation.y=k*.35*(state.vimp/10);hz.children.forEach((c,i)=>{if(i>=3&&i<=6){c.position.x=c.userData.p0.x+Math.sign(c.userData.p0.x)*k*state.vimp*.25;c.position.z=c.userData.p0.z-k*state.vimp*.35;c.rotation.z=k*(i%2?1:-1)*1.2;}});}
    {const tb=Math.max(0,t-tr);const wob=(!p.absOn&&braking&&!state.hit)?Math.sin(tb*2.3)*.28*Math.min(1,tb*1.5)*Math.min(1,v/Math.max(3,p.v0*.5)):0;rig.position.set(wob,0,-s);rig.rotation.y=wob*-.12;}state.dist=s;state.v=v;if(fx&&fam!=='crash')fx.update(dt);
    if(lab==='bikebrake'&&state.hit&&car.rider&&(state.vimp>3||state.rd))bikeCrash(dt,t-state.hitAt,s);
    // body pitch, brake lights, skids
    const pitch=braking?-clamp(dec/G*.09,0,.07):0;if(!state.rd)car.body.rotation.x+=(pitch-car.body.rotation.x)*Math.min(1,dt*7);
    if(car.brakeMat)car.brakeMat.opacity=braking?.95:0;
    if(braking&&v>.5&&!p.absOn&&skidInst&&skidInst.count<880&&s-state.skid>.55){state.skid=s;const m=new THREE.Matrix4();for(const sx of[-.7,.7]){m.compose(new THREE.Vector3(sx,.016,-s+FRONT*.5),new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0)),new THREE.Vector3(1,1,1));skidInst.setMatrixAt(skidInst.count++,m);}skidInst.instanceMatrix.needsUpdate=true;}
    const done=v<=.02&&t>tr+.2&&(!state.rd||(t-state.hitAt)>state.rd.tf+(state.rd.vs<=0?1:9));
    if(done&&!state.info){state.info=state.hit?T('sc.st.151.1',[(state.vimp*3.6).toFixed(0)]):T('sc.st.151.2',[s.toFixed(1),(p.H-s).toFixed(1)]);state.phase='done';state.doneAt=t;}
    // camera
    const Tk=state.phase==='done'?clamp((t-state.doneAt)/2.2,0,1):0;const ck=sm(Tk);
    const follow=new THREE.Vector3(5.8-ck*8,lerp(1.5,10+p.tot*.07,ck),-s+5.2+Math.sin(t*.2)*.6+ck*Math.min(24,p.tot*.45));
    const look=new THREE.Vector3(0,lerp(.7,0,ck),-s-lerp(2.2,Math.min(p.tot*.5,40),ck));
    if(state.rd){const gz=car.rider.group.position.z;look.z=(-s+gz)/2-.5;look.y=.7;follow.z=Math.max(follow.z,(-s+gz)/2+7);}
    return{follow,look,fov:lerp(38,46,ck)};
  }
  function stepCrash(dt){
    const gap=P.s0-P.s;let ts=1;
    if(state.phase==='run'&&P.contact>=0)ts=.1;
    const sd=dt*ts;state.t+=dt;
    if(P.contact<0){P.s+=P.v0*sd;state.v=P.v0;if(P.s>=P.s0){P.s=P.s0;P.contact=0;P.us=0;state.shake=Math.min(1,.3+P.v0/22);if(fx&&!P.burst){P.burst=true;fx.burst(new THREE.Vector3(0,.7,-WALL+.4),WALL,clamp(P.KE/450000,0,1),P.v0);}}}
    let x=0,vel=0;
    if(P.contact>=0){P.us+=sd;const T=2*P.d/P.v0,u=P.us;
      if(u<T){const ap=Math.PI*P.v0/(2*T),k=T/Math.PI;x=P.v0*u-ap*k*(u-k*Math.sin(Math.PI*u/T));vel=P.v0-ap*k*(1-Math.cos(Math.PI*u/T));}else{const r=clamp((u-T)/(T*3),0,1);x=P.d*(1-.07*sm(r));vel=0;}
      state.v=vel;
      if(!P.dv){const n=70,pos=new Float32Array(n*3);P.dv=[];for(let i=0;i<n;i++){P.dv.push(new THREE.Vector3((Math.random()-.5)*5,Math.random()*3.5+.5,(Math.random())*5*P.v0/14+1));pos[i*3]=(Math.random()-.5)*1.6;pos[i*3+1]=.5+Math.random()*.6;pos[i*3+2]=-WALL+.1;}P.debris.geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));}
      const ar=P.debris.geometry.attributes.position.array;for(let i=0;i<P.dv.length;i++){const q=P.dv[i];q.y-=G*sd;ar[i*3]+=q.x*sd;ar[i*3+1]=Math.max(.02,ar[i*3+1]+q.y*sd);ar[i*3+2]+=q.z*sd;if(ar[i*3+1]<=.02){q.x*=.9;q.z*=.9;q.y=0;}}P.debris.geometry.attributes.position.needsUpdate=true;
      if(state.phase==='run'&&P.us>T*4){state.phase='done';state.doneAt=state.t;state.info=`${(P.v0*3.6).toFixed(0)} km/h · ${(P.KE/1000).toFixed(0)} kJ = a ${P.h.toFixed(1)} m fall (${(P.h/3).toFixed(1)} floors) · crush ${P.d.toFixed(2)} m · ${(P.a/G).toFixed(0)} g`;}
    }
    if(defo&&P.contact>=0){const fin=state.phase==='done'&&!P.fin;if(fin)P.fin=true;defo.apply(x,fin);}
    if(fx){fx.update(sd);if(P.contact>=0&&x<P.d*.98)fx.steam(new THREE.Vector3((Math.random()-.5)*.6,.9,-WALL+1.4),sd);}
    const nose=P.contact>=0?clamp(x/P.d,0,1):0;car.body.rotation.x=-.03*nose;
    if(car.brakeMat)car.brakeMat.opacity=0;
    rig.position.set(0,0,-(P.s+(P.contact>=0?x:0)));state.dist=P.s;
    const hit=P.contact>=0;
    let follow,look;
    if(state.phase==='done'){const k=clamp((state.t-state.doneAt)/4,0,1),b=.85+k*.5;follow=new THREE.Vector3(Math.sin(b)*7,1.7+k*.5,-WALL+2.4+Math.cos(b)*7);look=new THREE.Vector3(0,.7,-WALL+2.2);}
    else if(hit){follow=new THREE.Vector3(6.6,1.45,-P.s0+2.2);look=new THREE.Vector3(0,.75,-WALL+1.6);}
    else{follow=new THREE.Vector3(6.2,1.5,-P.s+1.5);look=new THREE.Vector3(0,.8,-P.s-3.5);}
    return{follow,look,fov:hit?34:40};
  }
  function stepScene(dt){state.t+=dt;const p=scn.step(dt);state.v=p.speed||0;state.dist=p.dist||0;if(p.shake&&scn._ls!==p.shake){state.shake=p.shake;scn._ls=p.shake;}
    if(p.done&&state.phase!=='done'){state.phase='done';state.doneAt=state.t;}state.info=p.info||p.hud||null;return p;}
  function stepCorner(dt){
    state.t+=dt;const R0=P.R;readCorner();if(Math.abs(P.R-R0)>.5&&!state.rr){state.rr=true;setTimeout(()=>{state.rr=false;start();},150);}P.R=R0;const R=P.R,v0=P.v0,mu=P.mu;const tb=Math.tan(P.bank||0);const aw=P.wind?(.5*1.2*.9*2.2*Math.pow(P.wind/3.6,2)/1400):0;const alat=v0*v0/R,lim=Math.max(.5,G*(mu+tb)/(1-Math.min(.8,mu*tb))-aw);const slip=alat>lim;
    const Rf=slip?v0*v0/lim:R; // path radius actually achievable at the grip limit
    const w=v0/Rf;state.th=((state.th||0)+w*dt)%(Math.PI*2);const th=state.th;const mid=R;
    // car follows the circle at the ideal radius if it can, otherwise drifts outward along a wider arc
    const rad=slip?lerp(R,Math.min(Rf,R+7),sm(clamp(state.t/3,0,1))):R;
    const x=Math.cos(th)*rad,z=Math.sin(th)*rad;rig.position.set(x,0,z);const hd=Math.atan2(-Math.sin(th),Math.cos(th));rig.rotation.y=-hd+Math.PI/2*0+Math.PI;rig.rotation.y=Math.atan2(-(-Math.sin(th)),-(Math.cos(th)))*0;
    // heading = tangent direction (anticlockwise): d/dth (cos,sin) = (-sin,cos); car forward is -Z, so yaw so that -Z maps to that tangent
    const tx=-Math.sin(th),tz=Math.cos(th);rig.rotation.y=Math.atan2(-tx,-tz)+(slip?-clamp((alat/lim-1)*.6,0,.45):0);
    const roll=clamp(alat/G*.12,0,.2)*(slip?1.1:1);car.body.rotation.z+=((-roll)-car.body.rotation.z)*Math.min(1,dt*5);
    if(lab==='rollover'){const thr=(values.track||1.6)/(2*(values.cg||.65));const r=alat/G/thr;const tip=r>=1?clamp((r-1)*2.2,0,1.2):0;car.body.rotation.z=-roll-tip;}
    if(lab==='weighttransfer'){car.body.rotation.x=-clamp((values.brake||.5)*.07*((values.cg||.65)/.65),0,.14);}
    if(car.brakeMat)car.brakeMat.opacity=0;
    if(slip&&skidInst&&skidInst.count<880&&(state.t*1000|0)%2===0){const m=new THREE.Matrix4();for(const sx of[-.7,.7]){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,-rig.rotation.y+Math.PI));const off=new THREE.Vector3(sx,.016,0).applyAxisAngle(new THREE.Vector3(0,1,0),rig.rotation.y);m.compose(new THREE.Vector3(x+off.x,.016,z+off.z),q,new THREE.Vector3(1,1,1));skidInst.setMatrixAt(skidInst.count++,m);}skidInst.instanceMatrix.needsUpdate=true;}
    const g=alat/G;state.v=v0;state.info=slip?T('sc.st.200.1',[g.toFixed(2),mu.toFixed(2)]):T('sc.st.200.2',[g.toFixed(2),mu.toFixed(2)]);
    if(ring){const lt=ring.userData.last;if(lt!==state.info){ring.userData.last=state.info;const c=ring.material.map.image,x2=c.getContext('2d');x2.clearRect(0,0,c.width,c.height);x2.fillStyle=slip?'rgba(200,40,30,.92)':'rgba(10,14,22,.82)';x2.beginPath();x2.roundRect(2,2,c.width-4,c.height-4,14);x2.fill();x2.fillStyle='#fff';x2.font='700 22px sans-serif';x2.textAlign='center';x2.textBaseline='middle';x2.fillText(state.info,c.width/2,c.height/2+2);ring.material.map.needsUpdate=true;}}
    const ang=state.t*.14;const follow=new THREE.Vector3(x*1.0+Math.cos(ang)*0+Math.cos(th+.9)*9,3.4,z*1.0+Math.sin(th+.9)*9);
    // outside-looking-in tracking camera ahead of the car on the outer side
    follow.set(x+Math.cos(th)*13+tx*-9,5.4,z+Math.sin(th)*13+tz*-9);
    const look=new THREE.Vector3(x+tx*6-Math.cos(th)*4.5,.3,z+tz*6-Math.sin(th)*4.5);return{follow,look,fov:46};
  }
  function stepHero(dt){state.t+=dt;rig.rotation.y=state.t*.22;const a=state.t*.1;car.body.rotation.x=0;return{follow:new THREE.Vector3(Math.sin(a)*7.5,1.7+Math.sin(a*1.3)*.25,Math.cos(a)*7.5),look:new THREE.Vector3(0,.7,0),fov:34};}
  // rebuild the run with the new values, then fast-forward to the same moment so motion carries on seamlessly
  function reseed(){const t0=state.t,ci=state.cam.init,was=state.phase;restartAt=0;start();
    if(fam==='crash'||t0<.05)return;
    const stepFn=fam==='scene'?stepScene:(fam==='brake'||fam==='travel')?stepBrake:null;if(!stepFn)return;
    const dt=1/30,tgt=Math.min(t0,16);let n=0;try{while(state.t<tgt&&n++<520&&state.phase==='run')stepFn(dt);}catch(e){}
    state.cam.init=ci;if(was==='done'&&state.phase==='run'){/* outcome changed: keep running */}}
  // ---------- loop ----------
  let alive=true,last=performance.now(),acc=0,restartAt=0,rt=0;
  const size={w:0,h:0};
  function resize(){const r=canvas.getBoundingClientRect();const w=Math.max(2,Math.round(r.width)),h=Math.max(2,Math.round(r.height));if(w===size.w&&h===size.h)return;size.w=w;size.h=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function frame(now){
    if(!alive)return;requestAnimationFrame(frame);if(!canvas.isConnected)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;resize();
    let pose;
    if(state.phase==='idle'){pose=fam==='hero'?stepHero(dt):{follow:new THREE.Vector3(6,2,5),look:new THREE.Vector3(0,.8,-6),fov:38};}
    else{pose=fam==='brake'||fam==='travel'?stepBrake(dt):fam==='crash'?stepCrash(dt):fam==='scene'?stepScene(dt):fam==='corner'?stepCorner(dt):stepHero(dt);}
    if(state.phase==='done'&&fam!=='corner'&&fam!=='hero'){if(!restartAt)restartAt=now+9000;else if(now>restartAt){restartAt=0;start();}}
    if(world.rotation.x){world.updateMatrix();pose.follow.applyMatrix4(world.matrix);pose.look.applyMatrix4(world.matrix);}
    const k=state.cam.init?1-Math.exp(-dt*(state.phase==='done'?2.2:6)):1;state.cam.init=true;state.cam.p.lerp(pose.follow,k);state.cam.a.lerp(pose.look,k);
    camera.position.copy(state.cam.p);if(state.shake>0){camera.position.x+=(Math.random()-.5)*state.shake*.5;camera.position.y+=(Math.random()-.5)*state.shake*.4;state.shake=Math.max(0,state.shake-dt*1.4);}
    camera.lookAt(state.cam.a);if(Math.abs(camera.fov-pose.fov)>.01){camera.fov+= (pose.fov-camera.fov)*.1;camera.updateProjectionMatrix();}
    sun.position.set(rig.position.x-18,28,rig.position.z+16);sun.target.position.copy(rig.position);
    weatherStep(dt);renderer.render(scene,camera);
    acc+=dt;if(acc>.1&&onFrame){acc=0;onFrame({speed:Math.round(state.v*3.6),dist:state.dist,phase:state.phase,info:state.info,plan:fam==='crash'||fam==='scene'?null:plan0});}
  }
  start();requestAnimationFrame(frame);
  return{
    run(v){Object.assign(values,v||{});restartAt=0;start();},
    setValues(v){Object.assign(values,v||{});const live=fam==='scene'&&scn&&scn.live;const running=state.phase==='run'||state.phase==='done';if(running&&((fam==='scene'&&!live)||fam==='crash'||fam==='brake'||fam==='travel')){clearTimeout(rt);rt=setTimeout(()=>{reseed();},90);}applySurface();if(state.phase==='idle'||state.phase==='done'){if(fam==='brake'||fam==='travel'){layoutBrake();}}},
    destroy(){alive=false;clearTimeout(rt);try{scn&&scn.dispose&&scn.dispose();}catch(e){}try{renderer.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});}catch(e){}}
  };
}
