import * as THREE from 'three';
import {lt as T} from '../lib/labtext';
const G=9.81,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k;
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const std=(col,r=.5,m=.1)=>new THREE.MeshStandardMaterial({color:col,roughness:r,metalness:m});

// ---------------------------------------------------------------- tyre pressure: footprint, blast and puncture
export const makers5={
async tyrep(c){
  const {world,label,setText,values,camera,glowTex}=c;
  const R=.35;
  const wheel=new THREE.Group(),spin=new THREE.Group(),rubber=new THREE.Group();
  wheel.add(spin);spin.add(rubber);world.add(wheel);
  // tyre: torus + tread blocks + sidewall ribs
  const tireMat=std(0x121214,.9,0);
  const tire=new THREE.Mesh(new THREE.TorusGeometry(.285,.07,26,72),tireMat);tire.scale.z=1.55;rubber.add(tire);
  const treads=new THREE.InstancedMesh(new THREE.BoxGeometry(.034,.05,.2),std(0x0d0d0f,.95,0),56);
  for(let i=0;i<56;i++){const a=i/56*Math.PI*2;const rot=new THREE.Matrix4().makeRotationZ(a);rot.setPosition(Math.cos(a)*.352,Math.sin(a)*.352,0);treads.setMatrixAt(i,rot);}
  treads.instanceMatrix.needsUpdate=true;rubber.add(treads);
  const ribMat=std(0x1b1b1e,.9,0);for(const z of[-.055,.055]){const rib=new THREE.Mesh(new THREE.TorusGeometry(.352,.012,8,72),ribMat);rib.position.z=z;rubber.add(rib);}
  // alloy rim
  const rimMat=std(0xc7ccd3,.25,.95);rimMat.side=2;const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.215,.215,.17,40,1,true),rimMat);barrel.rotation.x=Math.PI/2;spin.add(barrel);
  for(const z of[-.088,.088]){const lip=new THREE.Mesh(new THREE.TorusGeometry(.216,.012,10,40),rimMat);lip.position.z=z;spin.add(lip);}
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.02,36),std(0x2a2d33,.5,.8));disc.rotation.x=Math.PI/2;disc.position.z=-.03;spin.add(disc);
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;const sp=new THREE.Mesh(new THREE.BoxGeometry(.2,.055,.035),rimMat);sp.position.set(Math.cos(a)*.11,Math.sin(a)*.11,.05);sp.rotation.z=a;spin.add(sp);}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.05,20),std(0x8d939b,.3,.9));hub.rotation.x=Math.PI/2;hub.position.z=.07;spin.add(hub);
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.3;const n=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.02,6),std(0x9aa0a8,.3,.9));n.rotation.x=Math.PI/2;n.position.set(Math.cos(a)*.065,Math.sin(a)*.065,.075);spin.add(n);}
  const valve=new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,.045,8),std(0xd8c070,.4,.8));valve.position.set(.2,0,.08);valve.rotation.z=Math.PI/2;spin.add(valve);
  // nail for the puncture
  const nail=new THREE.Group();const nb=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.1,8),std(0xaaaaaa,.3,.9));nb.position.y=.03;const nh=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.006,12),std(0xbbbbbb,.3,.9));nh.position.y=.083;nail.add(nb,nh);nail.visible=false;
  const nailA=-Math.PI/2+.5;nail.position.set(Math.cos(nailA)*.35,Math.sin(nailA)*.35,0);nail.rotation.z=nailA-Math.PI/2;spin.add(nail);
  wheel.traverse(o=>{if(o.isMesh||o.isInstancedMesh)o.castShadow=true;});
  // footprint decal (pressure map)
  const fc=document.createElement('canvas');fc.width=256;fc.height=128;const fx2=fc.getContext('2d');const ftex=new THREE.CanvasTexture(fc);ftex.colorSpace=THREE.SRGBColorSpace;
  const foot=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:ftex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));foot.rotation.x=-Math.PI/2;foot.position.y=.006;world.add(foot);
  let lastFoot=-1;
  const lerpC=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];
  const drawFoot=p=>{const q=Math.round(p);if(q===lastFoot)return;lastFoot=q;
    const W=256,H=128;const flex=clamp((32-p)/32,-1,1);
    const green=[70,225,150],amber=[255,170,40],red=[255,70,40];
    const img=fx2.createImageData(W,H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const u=(x/W)*2-1,v=(y/H)*2-1;const d=Math.pow(Math.abs(u),4)+Math.pow(Math.abs(v),3);const i=(y*W+x)*4;
      if(d<1){const edge=Math.abs(v),centre=1-edge;const h=clamp(.45+(flex>0?flex*edge-flex*.15:-flex*centre+flex*.1),0,1);
        const col=h<.5?lerpC(green,amber,h*2):lerpC(amber,red,(h-.5)*2);
        img.data[i]=col[0];img.data[i+1]=col[1];img.data[i+2]=col[2];img.data[i+3]=clamp(240*(1-Math.pow(d,6)),0,235);}
      else img.data[i+3]=0;}
    fx2.putImageData(img,0,0);ftex.needsUpdate=true;};
  // rolling road strips
  const strips=new THREE.Group();world.add(strips);const stripMat=std(0xe8e4d4,.7,0);const SPACING=.9,NS=18;
  for(let i=0;i<NS;i++){for(const z of[-.8,.8]){const b=new THREE.Mesh(new THREE.BoxGeometry(.45,.012,.07),stripMat);b.position.set(0,.006,z);b.userData.i=i;b.userData._x=i*SPACING-NS*SPACING/2;b.receiveShadow=true;strips.add(b);}}
  const gl=label('',{w:120,h:40,fs:22});gl.position.set(0,.74,0);world.add(gl);
  const gt=label('',{w:330,h:34,fs:14});gt.position.set(0,.93,0);world.add(gt);
  // particles
  const parts=[];const shardGeo=new THREE.BoxGeometry(1,1,1);const shardMat=std(0x111113,.95,0);const sphGeo=new THREE.SphereGeometry(1,8,6);
  const mkSmoke=()=>new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0x555a60,transparent:true,opacity:.6,depthWrite:false}));
  const add=(o,vel,spinV,life,grav,kind)=>{world.add(o);parts.push({o,vel,spinV,life,max:life,grav,kind});};
  const killPart=q=>{world.remove(q.o);if(q.kind==='hiss'||q.kind==='spark'||q.kind==='smoke')q.o.material.dispose();};
  const clearParts=()=>{parts.forEach(killPart);parts.length=0;};
  let flash=null,ring=null,light=null;
  let S;
  const tmpW=new THREE.Vector3();
  function setP(p,sagK){
    const flex=clamp((32-p)/32,-.8,1);const k=sagK??clamp(flex,0,1);
    const sx=1+k*.05+(flex<0?flex*.02:0),sy=1-k*.1;
    rubber.scale.set(sx,sy,1);tire.scale.z=1.55*(1+k*.22+(flex<0?flex*.06:0));
    wheel.position.y=R*sy+.004;
    tireMat.emissive.setRGB(k*.09*S.heat,k*.02*S.heat,0);
  }
  function burst(){
    S.blown=true;rubber.visible=false;
    const o=wheel.position.clone();o.y=.35;
    light=new THREE.PointLight(0xfff0c8,160,10,1.6);light.position.copy(o);world.add(light);
    flash=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xfff2c0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,opacity:1}));flash.position.copy(o);flash.scale.setScalar(2.4);flash.renderOrder=40;world.add(flash);
    ring=new THREE.Mesh(new THREE.RingGeometry(.16,.21,56),new THREE.MeshBasicMaterial({color:0xffe6b0,transparent:true,opacity:.9,side:2,depthWrite:false,blending:THREE.AdditiveBlending}));ring.position.copy(o);world.add(ring);
    for(let i=0;i<26;i++){const a=Math.random()*Math.PI*2,sp=3+Math.random()*7;const m=new THREE.Mesh(shardGeo,shardMat);m.scale.set(.1+Math.random()*.22,.025+Math.random()*.03,.05+Math.random()*.09);m.position.set(o.x+Math.cos(a)*.3,o.y+Math.sin(a)*.3,o.z+(Math.random()-.5)*.1);m.castShadow=true;
      add(m,V3(Math.cos(a)*sp,Math.sin(a)*sp*.9+2,(Math.random()-.5)*5),V3(Math.random()*14,Math.random()*14,Math.random()*14),9,G,'shard');}
    for(let i=0;i<2;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(.35,.03,6,24,Math.PI*(.5+Math.random()*.4)),shardMat);m.scale.z=2;m.position.copy(o);m.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);add(m,V3((i?-1:1)*(2+Math.random()*3),4+Math.random()*3,(Math.random()-.5)*4),V3(Math.random()*8,Math.random()*8,Math.random()*8),9,G,'shard');}
    for(let i=0;i<18;i++){const s=mkSmoke();s.position.set(o.x+(Math.random()-.5)*.5,o.y+(Math.random()-.5)*.4,o.z+(Math.random()-.5)*.3);s.scale.setScalar(.4+Math.random()*.4);add(s,V3((Math.random()-.5)*2.4,.6+Math.random()*1.6,(Math.random()-.5)*2),V3(),2.6+Math.random()*1.4,-.2,'smoke');}
    S.shake=1;
  }
  function hiss(dt,rate){
    S.em+=rate*dt;nail.getWorldPosition(tmpW);const out=tmpW.clone().sub(wheel.position).normalize();
    while(S.em>=1){S.em--;const m=new THREE.Mesh(sphGeo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}));m.scale.setScalar(.012+Math.random()*.014);m.position.copy(tmpW);
      add(m,out.clone().multiplyScalar(1.6+Math.random()*1.6).add(V3((Math.random()-.5)*.8,(Math.random()-.5)*.6,(Math.random()-.5)*.8)),V3(),.55,-.4,'hiss');}
  }
  function spark(dt){
    S.sp+=45*dt;while(S.sp>=1){S.sp--;const m=new THREE.Mesh(sphGeo,new THREE.MeshBasicMaterial({color:0xffb040}));m.scale.setScalar(.012);m.position.set((Math.random()-.5)*.1,.03,(Math.random()-.5)*.14);add(m,V3(-2-Math.random()*3,1+Math.random()*2,(Math.random()-.5)*2),V3(),.45,G*.6,'spark');}
  }
  return{
    start(){
      clearParts();if(light){world.remove(light);light=null;}if(flash){world.remove(flash);flash=null;}if(ring){world.remove(ring);ring=null;}
      const p0=clamp(values.pressure??30,0,50);
      S={t:0,p0,p:p0,mode:p0>=48?'blast':p0<=2?'puncture':'roll',ph:0,blown:false,em:0,sp:0,heat:0,done:false,shake:0,ld:clamp(values.load||100,25,200)/100};
      rubber.visible=true;nail.visible=S.mode==='puncture';wheel.rotation.set(0,0,0);wheel.position.set(0,R,0);spin.rotation.z=0;
      setP(S.mode==='puncture'?32:Math.min(p0,47));
    },
    step(dt){
      const s=S;s.t+=dt;const t=s.t;let info=null;const shake=s.shake;s.shake=Math.max(0,s.shake-dt*1.6);
      let p=s.p0,k=null;
      if(s.mode==='puncture'){const q=clamp((t-2.2)/4.2,0,1);p=32*Math.pow(1-q,1.6);k=clamp(1-p/32,0,1);if(t>2.2&&p>.4)hiss(dt,60*(p/32)+8);}
      else if(s.mode==='blast'){const q=clamp((t-.8)/3.2,0,1);p=lerp(s.p0,92,q*q);if(!s.blown&&t>=4.0)burst();}
      s.p=p;s.heat=Math.min(1,s.heat+dt*.12);
      if(s.mode==='blast'&&!s.blown){const q=clamp((t-.8)/3.2,0,1);rubber.scale.set(1+q*.1+Math.sin(t*38)*.006*q,1+q*.12+Math.sin(t*31)*.006*q,1);tire.scale.z=1.55*(1+q*.12);wheel.position.y=R*(1+q*.1)+.004;tireMat.emissive.setRGB(q*.28,q*.03,0);wheel.position.x=Math.sin(t*55)*.004*q;}
      else if(!s.blown){setP(p,k);}
      const omega=s.blown?Math.max(0,3.5-(t-4)*1.4):(s.mode==='puncture'?lerp(9,6,k||0):9);
      s.ph+=omega*dt;spin.rotation.z=-s.ph;
      if(s.blown){wheel.position.y=lerp(wheel.position.y,.218,Math.min(1,dt*5));wheel.position.x=0;wheel.rotation.x=lerp(wheel.rotation.x,.06,Math.min(1,dt*4));}
      const vroll=s.blown?omega*R*.6:omega*(R*(rubber.scale.y||1));
      strips.children.forEach(b=>{let x=b.userData._x-vroll*dt;if(x<-NS*SPACING/2)x+=NS*SPACING;b.userData._x=x;b.position.x=x;});
      const F=1400*G/4*s.ld,pEff=Math.max(p,.8);const area=F/(pEff*6895);
      const wC=clamp(.17+(p<28?(28-p)*.003:0)-(p>36?(p-36)*.002:0),.1,.24),lC=clamp(area/wC,.05,.5);
      foot.visible=!s.blown;foot.scale.set(lC,wC,1);drawFoot(clamp(p,0,60));
      const shown=Math.round(p);const bg=(p>=40||p<=18)?'rgba(210,50,40,.92)':(p>=36||p<=24)?'rgba(215,140,30,.92)':'rgba(24,130,90,.92)';
      setText(gl,`${shown} psi`,bg);
      let txt;
      if(s.mode==='blast')txt=s.blown?T('sc.tp.blast',[Math.round(clamp(p,0,200))]):T('sc.tp.over',[shown]);
      else if(s.mode==='puncture')txt=p<1?T('sc.tp.flat'):T('sc.tp.leak',[shown]);
      else txt=T('sc.4.142.1',[shown,(area*1e4).toFixed(0),(lC*100).toFixed(0),(wC*100).toFixed(0)]);
      setText(gt,String(txt).split('\n')[0],(s.blown||p<2)?'rgba(200,40,30,.9)':'rgba(10,14,22,.82)');
      for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.life-=dt;if(q.life<=0){killPart(q);parts.splice(i,1);continue;}
        q.vel.y-=q.grav*dt;q.o.position.addScaledVector(q.vel,dt);
        if(q.kind==='shard'){q.o.rotation.x+=q.spinV.x*dt;q.o.rotation.y+=q.spinV.y*dt;q.o.rotation.z+=q.spinV.z*dt;if(q.o.position.y<.02){q.o.position.y=.02;if(Math.abs(q.vel.y)>.6)q.vel.y*=-.35;else q.vel.y=0;q.vel.x*=.7;q.vel.z*=.7;q.spinV.multiplyScalar(.6);}}
        else if(q.kind==='smoke'){q.o.scale.multiplyScalar(1+dt*.9);q.o.material.opacity=.55*(q.life/q.max);}
        else if(q.kind==='hiss'){q.o.material.opacity=.7*(q.life/q.max);}
        else if(q.kind==='spark'){q.o.position.y=Math.max(.01,q.o.position.y);}}
      if(flash){const f=clamp(1-(t-4)/.35,0,1);flash.material.opacity=f;flash.scale.setScalar(2.4+(1-f)*3);if(f<=0){world.remove(flash);flash=null;}}
      if(light){light.intensity=clamp(160*(1-(t-4)/.3),0,160);if(light.intensity<=0){world.remove(light);light=null;}}
      if(ring){const f=clamp((t-4)/.55,0,1);ring.scale.setScalar(1+f*14);ring.material.opacity=.9*(1-f);ring.lookAt(camera.position);if(f>=1){world.remove(ring);ring=null;}}
      if(s.mode==='puncture'&&k>.6)spark(dt);
      const a=.55+Math.sin(t*.25)*.35;const dist=s.mode==='roll'?2.9:lerp(2.9,3.6,clamp((t-1.5)/2,0,1));
      const follow=V3(Math.sin(a)*dist,.55+.18*Math.sin(t*.3)+(s.blown?.25:0),Math.cos(a)*dist);
      const look=V3(0,.4,0);
      if(t>=(s.mode==='roll'?8:9.5)){s.done=true;info=s.mode==='blast'?T('sc.tp.i.blast'):s.mode==='puncture'?T('sc.tp.i.punct'):p<26?T('sc.4.142.2'):p>37?T('sc.4.142.3'):T('sc.4.142.4');}
      return{follow,look,fov:34,speed:0,dist:0,info,done:s.done,hud:null,shake};
    },
    dispose(){clearParts();}
  };
},

// ---------------------------------------------------------------- bend sight line: a real curved road, a hedge on the inside, a stopped car beyond
async bend(c){
  const {world,rig,car,mkCar,fx,values,setText,label,night,setFog,scene,lab}=c;
  const sm=t=>t*t*(3-2*t);
  // hide the stage's straight road furniture; keep the big grass plane
  world.children.slice().forEach(ch=>{const p=ch.geometry&&ch.geometry.parameters;if(ch!==rig&&ch.isMesh&&p&&((p.width&&p.width<20)||(p.depth&&p.depth>100)))ch.visible=false;});
  const stopped=await mkCar('#e8c32a','sedan');world.add(stopped.group);
  const root=new THREE.Group();world.add(root);const gl=label('',{w:460,h:64,fs:25});world.add(gl);
  const MS=4,HW=2.4,EYE=1.2,PRE=110;                 // hedge face 4 m from the lane centre, hedge 2.4 m thick, eye 1.2 m high, 110 m straight run-in
  const hedgeMat=std(0xffffff,1,0),hedgeMat2=std(0x3d7d36,1,0),roadM=std(0x2a2d33,.95,0),lineM=new THREE.MeshBasicMaterial({color:0xf2f2f2}),edgeM=new THREE.MeshBasicMaterial({color:0xe8e8e8});
  const spot=new THREE.SpotLight(0xfff0d0,0,0,.5,.5,1.1);rig.add(spot);spot.position.set(0,.9,-1.8);const tg=new THREE.Object3D();tg.position.set(0,.2,-30);rig.add(tg);spot.target=tg;
  const sight=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x35d07f,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide}));sight.rotation.x=-Math.PI/2;sight.renderOrder=3;world.add(sight);
  const cross=new THREE.Mesh(new THREE.RingGeometry(.35,.55,24),new THREE.MeshBasicMaterial({color:0xff3b30,side:THREE.DoubleSide,depthWrite:false}));cross.rotation.x=-Math.PI/2;cross.renderOrder=4;world.add(cross);
  let S,geo={R:80,Phi:2,Rh:76};
  const pathAt=(u)=>{if(u<0)return{x:0,z:-u,yaw:0};const f=u/geo.R;return{x:geo.R*(1-Math.cos(f)),z:-geo.R*Math.sin(f),yaw:-f};};
  const blocked=(ax,az,bx,bz)=>{const n=Math.max(8,Math.ceil(Math.hypot(bx-ax,bz-az)/.5));for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
      if(x>=MS-.1&&x<=MS+HW&&z>=0&&z<=PRE)return t;
      const dx=geo.R-x,r=Math.hypot(dx,z);if(r<=geo.R-MS+.05&&r>=geo.R-MS-HW){let f=Math.atan2(-z,dx);if(f<0)f+=Math.PI*2;if(f<=geo.Phi)return t;}}return -1;};
  function build(){
    while(root.children.length){const o=root.children.pop();o.geometry&&o.geometry.dispose();}
    const R=geo.R,Phi=geo.Phi;
    // road: straight run-in + arc, lane markings, edge lines
    const rw=7.4,half=rw/2;
    const road=new THREE.Mesh(new THREE.RingGeometry(R-half,R+half,Math.max(48,Math.ceil(Phi*40)),1,Math.PI-Phi,Phi),roadM);road.rotation.x=-Math.PI/2;road.position.set(R,.015,0);road.receiveShadow=true;root.add(road);
    const rs=new THREE.Mesh(new THREE.PlaneGeometry(rw,PRE+20),roadM);rs.rotation.x=-Math.PI/2;rs.position.set(0,.015,(PRE+20)/2-0);rs.receiveShadow=true;root.add(rs);
    const ed=(r0,w)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r0-w/2,r0+w/2,Math.max(48,Math.ceil(Phi*40)),1,Math.PI-Phi,Phi),edgeM);m.rotation.x=-Math.PI/2;m.position.set(R,.02,0);root.add(m);};
    ed(R-half+.25,.16);ed(R+half-.25,.16);
    for(const sx of[-1,1]){const l=new THREE.Mesh(new THREE.PlaneGeometry(.16,PRE+20),edgeM);l.rotation.x=-Math.PI/2;l.position.set(sx*(half-.25),.02,(PRE+20)/2);root.add(l);}
    const nd=Math.floor(Phi*R/6);for(let i=0;i<nd;i++){const f0=(i*6+1)/R,f1=(i*6+4)/R;const m=new THREE.Mesh(new THREE.RingGeometry(R-.07,R+.07,6,1,Math.PI-f1,f1-f0),lineM);m.rotation.x=-Math.PI/2;m.position.set(R,.022,0);root.add(m);}
    for(let z=2;z<PRE+20;z+=6){const m=new THREE.Mesh(new THREE.PlaneGeometry(.14,3),lineM);m.rotation.x=-Math.PI/2;m.position.set(0,.022,z+1.5);root.add(m);}
    // inside hedge (curved + straight), instanced boxes with colour jitter
    const hn=Math.ceil(Phi*(R-MS-HW/2)/2.6),sn=Math.ceil(PRE/2.6);
    const hg=new THREE.BoxGeometry(2.7,2.7,HW);const im=new THREE.InstancedMesh(hg,hedgeMat,hn+sn),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),col=new THREE.Color();
    let k=0;for(let i=0;i<hn;i++){const f=(i+.5)/hn*Phi,r=R-MS-HW/2;q.setFromEuler(new THREE.Euler(0,Math.PI/2-f,0));m4.compose(V3(R-r*Math.cos(f),1.35,-r*Math.sin(f)),q,V3(1,1+Math.random()*.08,1));
      // arc point: x = R - r cos f ; z = -r sin f
      m4.setPosition(R-r*Math.cos(f),1.35,-r*Math.sin(f));im.setMatrixAt(k,m4);col.setHSL(.29,.5,.27+Math.random()*.09);im.setColorAt(k++,col);}
    for(let i=0;i<sn;i++){q.identity();m4.compose(V3(MS+HW/2,1.35,(i+.5)*2.6),q,V3(1,1,1));im.setMatrixAt(k,m4);col.setHSL(.29,.5,.27+Math.random()*.09);im.setColorAt(k++,col);}
    im.castShadow=true;im.receiveShadow=true;root.add(im);
    // trees behind the hedge
    const trm=std(0x4a3320,1,0),lvm=std(0x2a6a30,1,0);const tn=Math.floor(Phi*R/14);
    for(let i=0;i<tn;i++){const f=(i+.3)/tn*Phi,r=R-MS-HW-4;const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(.25,.35,4,8),trm);t.position.y=2;const l=new THREE.Mesh(new THREE.IcosahedronGeometry(2.4,1),lvm);l.position.y=5.2;g.add(t,l);g.position.set(R-r*Math.cos(f),0,-r*Math.sin(f));t.castShadow=l.castShadow=true;root.add(g);}
    // distance markers that follow the road: metres still to go to the stopped car, on the outside edge
    for(let d=10;d<=PRE+geo.uo*.0+120;d+=10){const u=geo.uo-d;if(u<-PRE*.9)break;const pp=pathAt(u),cs=Math.cos(pp.yaw),sn=Math.sin(pp.yaw);const g=new THREE.Group();g.position.set(pp.x,0,pp.z);g.rotation.y=pp.yaw;
      const tk=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.14),new THREE.MeshBasicMaterial({color:0xf4f0dc,transparent:true,opacity:.85,depthWrite:false}));tk.rotation.x=-Math.PI/2;tk.position.set(-(half-.55),.03,0);g.add(tk);
      const lb=label(d+' m',{w:150,h:52,fs:26});lb.position.set(-(half+2.6),2.1,0);if(lb.material){lb.material.depthTest=true;}const pst=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.8,6),std(0x9aa0a6,.6,.4));pst.position.set(-(half+2.6),.9,0);g.add(pst);lb.scale.multiplyScalar(.8);g.add(lb);root.add(g);}
    // chevron sign at the outside of the bend
    const sg=new THREE.Group();const post=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.8,8),std(0x888888,.5,.5));post.position.y=.9;const pl=new THREE.Mesh(new THREE.BoxGeometry(1.1,.7,.05),new THREE.MeshStandardMaterial({color:0xffd400,roughness:.5}));pl.position.y=1.9;sg.add(post,pl);const f0=Math.min(Phi*.3,.5);sg.position.set(R-(R+half+.8)*Math.cos(f0),0,-(R+half+.8)*Math.sin(f0));sg.rotation.y=f0+Math.PI/2*0;root.add(sg);
  }
  return{
    start(){
      const R=clamp(values.radius||80,18,140);const S0=2*R*Math.acos(1-MS/R);              // geometric sight distance round the hedge
      const uo=S0+35;geo={R,Phi:Math.min(Math.PI*1.4,(uo+60)/R),S0,uo};
      build();
      const sp=clamp(values.speed||60,20,130);
      const nightOn=values.night!=null?values.night!==0:false;
      if(nightOn){night(true,S0);spot.intensity=480;spot.distance=S0*1.4;}else{night(false);spot.intensity=0;setFog(0xc3cad2,200,700);}
      S={t:0,u:-PRE*.8,v:sp/3.6,sp,uo,seen:false,tS:0,brake:false,hit:false,done:false,Rr:clamp(values.reaction||1.2,.5,3),flown:0,S0,prevYaw:0};
      const po=pathAt(uo);stopped.group.position.set(po.x,0,po.z);stopped.group.rotation.y=po.yaw;stopped.brakeMat&&(stopped.brakeMat.opacity=.95);
    },
    step(dt){
      const s=S;s.t+=dt;
      const pe=pathAt(s.u),po=pathAt(s.uo);
      const eyeX=pe.x-Math.sin(pe.yaw)*.0,eyeZ=pe.z;
      const bt=blocked(eyeX,eyeZ,po.x,po.z),clear=bt<0;
      const gapArc=s.uo-s.u-4.45;
      if(!s.seen&&clear){s.seen=true;s.tS=s.t;}
      if(s.seen&&!s.brake&&s.t>s.tS+s.Rr)s.brake=true;
      if(s.brake&&s.v>0)s.v=Math.max(0,s.v-7*dt);
      if(!s.hit)s.u+=s.v*dt;
      if(!s.hit&&gapArc<=0&&s.v>.1){s.hit=true;s.impV=s.v;fx.burst(V3(po.x,.7,po.z),0,clamp(s.v/20,.1,1),s.v);s.shake=1;}
      if(s.hit)s.v=0;
      const p2=pathAt(s.u);rig.position.set(p2.x,0,p2.z);rig.rotation.y=p2.yaw;
      // slight body roll in the bend
      const lat=(s.v*s.v)/geo.R;if(s.u>0)car.body.rotation.z+=((-clamp(lat/G*.1,0,.08))-car.body.rotation.z)*Math.min(1,dt*4);else car.body.rotation.z*=.9;
      car.brakeMat&&(car.brakeMat.opacity=s.brake&&s.v>0?.95:0);
      // sight-line ribbon: green when the stopped car is visible; red only as far as the hedge that cuts it, with a marker where it is blocked
      const full=Math.hypot(po.x-eyeX,po.z-eyeZ),tt=clear?1:bt,ex=eyeX+(po.x-eyeX)*tt,ez=eyeZ+(po.z-eyeZ)*tt,len=full*tt;sight.scale.set(.35,len,1);sight.position.set((eyeX+ex)/2,.06,(eyeZ+ez)/2);sight.rotation.z=-Math.atan2(ex-eyeX,-(ez-eyeZ));sight.material.color.set(clear?0x35d07f:0xff3b30);sight.material.opacity=clear?.5:.45;
      cross.visible=!clear;cross.position.set(ex,.08,ez);
      fx.update(dt);
      const need=(s.sp/3.6)*s.Rr+Math.pow(s.sp/3.6,2)/14;
      gl.position.set(p2.x+1.6,2.9,p2.z);setText(gl,s.hit?'IMPACT':clear?`line of sight clear · ${full.toFixed(0)} m`:`hedge blocks your line of sight · clear view only ${s.S0.toFixed(0)} m`,s.hit?'rgba(200,40,30,.92)':clear?'rgba(20,120,60,.9)':need>s.S0?'rgba(210,120,20,.9)':'rgba(10,14,22,.85)');
      if(s.v<=0&&s.t>2&&(s.hit||s.brake)&&s.t>s.tS+s.Rr+1.5)s.done=true;if(s.u>s.uo+40)s.done=true;
      const back=6.5,ca=pathAt(s.u-back),cb=pathAt(s.u+14);
            return{follow:V3(ca.x+3.4*Math.cos(p2.yaw),2.3,ca.z-3.4*Math.sin(p2.yaw)*-1*-1),look:V3(cb.x,1,cb.z),fov:50,speed:s.v,dist:Math.max(0,s.u),shake:s.shake,
        info:s.done?(s.hit?T('sc.2.30.1',[s.S0.toFixed(0),need.toFixed(0),(s.impV*3.6).toFixed(0)]):T('sc.2.30.2',[Math.max(0,gapArc).toFixed(1),need.toFixed(0),s.S0.toFixed(0)])):null,done:s.done};
    },
    dispose(){while(root.children.length){const o=root.children.pop();o.geometry&&o.geometry.dispose();}}
  };
},

// ---------------------------------------------------------------- indicator timing: a car ahead signals and turns off; how much warning do you get?
async indic(c){
  const {world,rig,car,mkCar,fx,values,setText,label,glowTex}=c;
  const lead=await mkCar('#e9ecef','sedan');world.add(lead.group);
  const gl=label('',{w:520,h:64,fs:24});world.add(gl);
  const asp=new THREE.MeshStandardMaterial({color:0x30343a,roughness:.95,metalness:0}),lineM=new THREE.MeshBasicMaterial({color:0xf2f2f2});
  const ZJ=210,Rt=8,SW=8;              // junction 210 m from the start, side road 8 m wide, turn radius 8 m
  // side road to the left, with edge lines and a give-way line
  const zS=-ZJ-Rt;const side=new THREE.Mesh(new THREE.PlaneGeometry(90,SW),asp);side.rotation.x=-Math.PI/2;side.position.set(-4.7-45,.014,zS);side.receiveShadow=true;world.add(side);
  for(const dz of[-1,1]){const e=new THREE.Mesh(new THREE.PlaneGeometry(90,.15),lineM);e.rotation.x=-Math.PI/2;e.position.set(-4.7-45,.02,zS+dz*(SW/2-.3));world.add(e);}
  const gw=new THREE.Mesh(new THREE.PlaneGeometry(.4,SW-1),lineM);gw.rotation.x=-Math.PI/2;gw.position.set(-14,.02,zS);world.add(gw);
  // corner fill so the turn mouth is smooth
  const fill=new THREE.Mesh(new THREE.PlaneGeometry(6,SW),asp);fill.rotation.x=-Math.PI/2;fill.position.set(-1.8,.014,zS);world.add(fill);
  // junction sign (turn ahead) beside the road
  const sg=new THREE.Group();const po=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,2.2,8),new THREE.MeshStandardMaterial({color:0x888888,metalness:.5,roughness:.5}));po.position.y=1.1;const pl=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.05),new THREE.MeshStandardMaterial({color:0x1d6fb8,roughness:.5}));pl.position.y=2.3;sg.add(po,pl);sg.position.set(5.6,0,-ZJ+12);world.add(sg);
  // indicator lamps (front + rear, left side) as additive glow sprites
  const mkLamp=(z)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffa31a,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.set(.9,.9,1);sp.position.set(-.82,.78,z);lead.group.add(sp);return sp;};
  const lamps=[mkLamp(2.25),mkLamp(-2.25)];
  const ego=[0,1].map(()=>null);
  let S;
  const leadPose=(p)=>{   // p = distance travelled along the lead's route from its start
    const Ls=S.Ls;if(p<=Ls)return{x:0,z:-p-S.g0*0-S.z0,yaw:0};
    const a=(p-Ls)/Rt;if(a<=Math.PI/2)return{x:-Rt+Rt*Math.cos(a),z:-S.z0-Ls-Rt*Math.sin(a),yaw:a};
    const q=p-Ls-Rt*Math.PI/2;return{x:-Rt-q,z:-S.z0-Ls-Rt,yaw:Math.PI/2};};
  return{
    start(){
      const v0=clamp(values.speed||50,20,100)/3.6,warn=clamp(values.warning??40,0,100),mu=clamp(values.grip||.7,.2,1);
      const vt=15/3.6,aL=2.5,db=(v0*v0-vt*vt)/(2*aL),g0=2*v0+4.6;                  // lead brakes comfortably; we start 2 s behind
      S={t:0,v0,warn,mu,vt,aL,db,g0,z0:g0,Ls:ZJ-g0,pL:0,vL:v0,uE:0,vE:v0,R:clamp(values.reaction||1.2,.5,3),phase:0,tInd:-1,tBrk:-1,trig:0,aPeak:0,minGap:1e9,hit:false,done:false,aE:0,doneAt:0};
      rig.position.set(0,0,0);rig.rotation.set(0,0,0);lead.group.position.set(0,0,-g0);lead.brakeMat&&(lead.brakeMat.opacity=0);lamps.forEach(l=>l.material.opacity=0);
    },
    step(dt){
      const s=S;s.t+=dt;
      // lead car: cruise, signal at `warn` m before the turn, brake comfortably for the turn
      const toTurn=s.Ls-s.pL;
      if(s.tInd<0&&toTurn<=s.warn){s.tInd=s.t;}
      const braking=toTurn<=s.db&&s.vL>s.vt;if(braking&&s.tBrk<0)s.tBrk=s.t;
      if(braking)s.vL=Math.max(s.vt,s.vL-s.aL*dt);
      else if(toTurn<=s.db+1&&s.vL<=s.vt)s.vL=s.vt;
      if(!s.hit||true)s.pL+=s.vL*dt;
      const lp=leadPose(s.pL);lead.group.position.set(lp.x,0,lp.z);lead.group.rotation.y=lp.yaw;
      lead.brakeMat&&(lead.brakeMat.opacity=braking||s.vL<s.v0-.3&&s.vL>s.vt+.05?.95:0);
      const blink=s.tInd>=0&&s.pL<s.Ls+Rt*Math.PI/2+8&&(Math.floor((s.t-s.tInd)*3)%2===0);lamps.forEach(l=>l.material.opacity=blink?1:0);
      // ego: notices the flashing indicator (after ~0.4 s), then reacts; brake lights give a later, harder cue
      const gap=(s.g0+s.pL)-s.uE-4.45,onStraight=s.pL<s.Ls+3;
      const seeInd=s.tInd>=0&&s.t>=s.tInd+.4+s.R,seeBrk=s.tBrk>=0&&s.t>=s.tBrk+s.R;
      let aE=0;
      if((seeInd||seeBrk)&&s.vE>s.vL+.15&&onStraight){
        const need=(s.vE-s.vL)*(s.vE-s.vL)/(2*Math.max(.6,gap-2));
        aE=seeBrk?clamp(need,1,s.mu*G):clamp(Math.min(need,2.2),.8,2.2);}
      else if(s.vE>s.vL+.15&&!onStraight){aE=0;}
      s.trig=seeBrk?(seeInd?3:2):seeInd?1:0;
      s.vE=Math.max(0,s.vE-aE*dt);if(!onStraight&&s.vE<s.vt)s.vE=s.vt;
      s.aE=aE;s.aPeak=Math.max(s.aPeak,aE);
      if(!s.hit)s.uE+=s.vE*dt;
      if(onStraight){s.minGap=Math.min(s.minGap,gap);if(gap<=0&&!s.hit){s.hit=true;s.impV=s.vE-s.vL;s.shake=1;fx.burst(V3(0,.7,-(s.g0+s.pL)+2.225),0,clamp(s.impV/6,.2,1),Math.max(1,s.impV)*3.6);s.vE=0;s.uE=s.g0+s.pL-4.45;}}
      rig.position.set(0,0,-s.uE);car.body.rotation.x=lerp(car.body.rotation.x,aE>.3?-.01-aE*.004:0,Math.min(1,dt*6));
      car.brakeMat&&(car.brakeMat.opacity=aE>.1?.95:0);
      fx.update(dt);
      const warnT=(s.warn-s.db)/s.v0;
      const msg=s.hit?'COLLISION':s.tInd<0?'cruising… indicator not on yet':s.trig===0?`indicator ON · ${s.warn.toFixed(0)} m before the turn${warnT>0?` · ${warnT.toFixed(1)} s before it slows`:' · after it started slowing'}`:s.aE>3?`EMERGENCY braking ${(s.aE/G).toFixed(2)} g`:s.aE>.3?`easing off · ${(s.aE/G).toFixed(2)} g`:(onStraight?`gap ${Math.max(0,gap).toFixed(0)} m`:'car ahead has turned off');
      if(onStraight)gl.position.set(1.8,3.0,-s.uE-clamp(gap*.5+2.2,6,16));else gl.position.set(lp.x+1.4,3.2,lp.z);setText(gl,msg,s.hit?'rgba(200,40,30,.92)':s.aE>3?'rgba(210,120,20,.92)':s.tInd>=0?'rgba(20,120,60,.9)':'rgba(10,14,22,.85)');
      if(!s.done&&((s.pL>s.Ls+Rt*Math.PI/2+6&&s.vE<=s.vt+.3&&s.t>s.tInd+2)||s.hit&&s.t>s.doneAt+1)){}
      if(!s.done&&(s.hit&&s.t>(s.hitT=s.hitT||s.t)+3||(!s.hit&&s.pL>s.Ls+Rt*Math.PI/2+10)))s.done=true;
      const mid=(lp.z-s.uE)*0;const midZ=(-s.uE+lp.z)/2,midX=lp.x*.5;
      const info=s.done?(s.hit?`You hit the car ahead at ${(s.impV*3.6).toFixed(0)} km/h. The indicator came ${s.warn.toFixed(0)} m before the turn — too late for you to react and stop.`:aPk(s)):null;
      const egoZ=-s.uE,span=Math.max(14,Math.hypot(lp.x,egoZ-lp.z)),cmX=lp.x*.5,cmZ=(egoZ+lp.z)/2;
      return{follow:V3(cmX+4.2+span*.08,2.9+span*.13,cmZ+span*.5+6),look:V3(cmX-.3,.8,cmZ-span*.12),fov:48,speed:s.vE,dist:s.uE,info,done:s.done,shake:s.shake};
    },
    dispose(){}
  };
  function aPk(s){const g=s.aPeak/G;return g>.3?`Emergency stop: you needed ${g.toFixed(2)} g because the warning was only ${Math.max(0,((s.warn-s.db)/s.v0)).toFixed(1)} s before the car slowed. Signal early — more than ${(s.db/s.v0+2).toFixed(0)} s (${(s.db+2*s.v0).toFixed(0)} m) before the turn.`:`Gentle slowing (${g.toFixed(2)} g): ${Math.max(0,((s.warn-s.db)/s.v0)).toFixed(1)} s of warning before the car slowed was enough to ease off smoothly.`;}
},
};
