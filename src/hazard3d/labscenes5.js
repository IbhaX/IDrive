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
}
};
