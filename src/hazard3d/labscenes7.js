import * as THREE from 'three';
// New vehicle labs: hydraulic disc brakes, differential, suspension (quarter-car).
const sat1=x=>Math.max(0,Math.min(1,x));const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sat=x=>clamp(x,0,1),sm=x=>{x=sat(x);return x*x*(3-2*x);};
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
class Helix extends THREE.Curve{constructor(rc,len,turns){super();this.rc=rc;this.len=len;this.turns=turns;}
  getPoint(t,out=new THREE.Vector3()){const a=t*this.turns*TAU;return out.set(Math.cos(a)*this.rc,Math.sin(a)*this.rc,(t-.5)*this.len);}}
const rrect=(p,w,h,r)=>{const x=-w/2,y=-h/2;p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);};
const rbox=(w,h,d,r=.08,b=.03)=>{const sh=new THREE.Shape();rrect(sh,Math.max(.02,w-2*b),Math.max(.02,h-2*b),Math.min(r,w/2-b-.001,h/2-b-.001));const g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.02,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:6});g.translate(0,0,-(d-2*b)/2);return g;};
const cylX=(r,len,seg=32)=>{const g=new THREE.CylinderGeometry(r,r,len,seg);g.rotateZ(-Math.PI/2);return g;};
const cylZ=(r,len,seg=32)=>{const g=new THREE.CylinderGeometry(r,r,len,seg);g.rotateX(Math.PI/2);return g;};

const bevel=(rT,rB,h,Z)=>{const g=new THREE.CylinderGeometry(rT,rB,h,Z*4,3);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(z,x),t=Math.cos(Z*a),k=1+.11*Math.sign(t)*Math.pow(Math.abs(t),.35);p.setXYZ(i,x*k,y,z*k);}g.computeVertexNormals();return g;};
const toothRingGeo=(ro,ri,Z,d)=>{const sh=new THREE.Shape(),pp=TAU/Z;let f=true;const pt=(a,r)=>{const x=Math.cos(a)*r,y=Math.sin(a)*r;if(f){sh.moveTo(x,y);f=false;}else sh.lineTo(x,y);};for(let k=0;k<Z;k++){const a=k*pp;pt(a-.5*pp,ro-.1);pt(a-.28*pp,ro-.1);pt(a-.14*pp,ro+.08);pt(a+.14*pp,ro+.08);pt(a+.28*pp,ro-.1);}sh.closePath();const h=new THREE.Path();h.absarc(0,0,ri,0,TAU,true);sh.holes.push(h);const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:1,curveSegments:8});g.translate(0,0,-d/2);g.rotateY(Math.PI/2);return g;};
function kit(c,PH,ry){
  const {world,label,values,renderer}=c;
  if(renderer)renderer.localClippingEnabled=true;
  const clip=new THREE.Plane(new THREE.Vector3(0,0,-1),0),mats=[],casing=[];
  const M=(m,cl=true)=>{m.userData.side=m.side;if(cl)mats.push(m);return m;};
  const P=o=>M(new THREE.MeshPhysicalMaterial(o));
  const mt={steel:P({color:0xa4abb4,metalness:1,roughness:.3,envMapIntensity:1.4}),dark:P({color:0x5f6772,metalness:.95,roughness:.36,envMapIntensity:1.2}),brass:P({color:0xc9a14a,metalness:1,roughness:.25,clearcoat:.4,envMapIntensity:1.5}),
    rubber:M(new THREE.MeshStandardMaterial({color:0x15171a,roughness:.85})),red:P({color:0xd8402a,metalness:.6,roughness:.35,clearcoat:.5}),blue:P({color:0x3a7bd5,metalness:.7,roughness:.35,clearcoat:.4}),
    fric:M(new THREE.MeshStandardMaterial({color:0x2c2622,roughness:.95}))};
  const caseM=col=>{const m=P({color:col,metalness:.88,roughness:.46,clearcoat:.15,envMapIntensity:1.25,side:THREE.DoubleSide});casing.push(m);return m;};
  const setOp=(m,o)=>{const tr=o<.99;if(m.transparent!==tr){m.transparent=tr;m.depthWrite=!tr;m.needsUpdate=true;}m.opacity=o;};
  const glass=(col,op=.25)=>new THREE.MeshPhysicalMaterial({color:col,transparent:true,opacity:op,roughness:.05,side:THREE.DoubleSide,depthWrite:false});
  const root=new THREE.Group();root.position.y=ry;world.add(root);
  const grp=(x=0,y=0,z=0,par=root)=>{const g=new THREE.Group();g.position.set(x,y,z);par.add(g);return g;};
  const add=(g,geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
  const shell=(g,geo,mat,x=0,y=0,z=0)=>{const m=add(g,geo,mat,x,y,z);m.castShadow=false;return m;};
  const labels=[];
  const Lg=(txt,part,x,y,z=.3,w=210)=>{const sp=label(txt,{w,h:44,fs:22});sp.scale.multiplyScalar(.62);sp.material.depthTest=true;sp.renderOrder=5;sp.position.set(x,y,z);part.add(sp);labels.push(sp);return sp;};
  const SW=1024,cv=document.createElement('canvas');cv.width=SW;cv.height=PH;const g=cv.getContext('2d');window.__clutchSchem=cv;
  const TX=(t,x,y,f,col,al='center')=>{g.font=f;g.fillStyle=col;g.textAlign=al;g.fillText(t,x,y);};
  const rr=(x,y,w,h,r,fill,stroke,lw=2)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke();}};
  const bar=(x,y,w,name,val,max,col,txt)=>{TX(name,x,y,'700 13px system-ui,sans-serif','#9fb0cc','left');TX(txt,x+w,y,'800 14px system-ui,sans-serif','#fff','right');rr(x,y+6,w,12,6,'rgba(255,255,255,.1)');rr(x,y+6,Math.max(8,w*sat(val/max)),12,6,col);};
  const frame=()=>{g.clearRect(0,0,SW,PH);rr(4,4,SW-8,PH-8,26,'rgba(8,12,20,.92)','rgba(130,160,210,.35)');};
  const dom=renderer&&renderer.domElement,drag={on:false,yaw:0,pitch:0,x:0,y:0,rel:0};
  if(dom){if(dom.__l7Drag)dom.__l7Drag();
    const dn=e=>{drag.on=true;drag.x=e.clientX;drag.y=e.clientY;try{dom.setPointerCapture(e.pointerId);}catch(_){}};
    const mv=e=>{if(!drag.on)return;drag.yaw-=(e.clientX-drag.x)*.008;if(e.pointerType==='mouse'||e.pointerType==='pen')drag.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.006,-.6,1.0);drag.x=e.clientX;drag.y=e.clientY;};
    const up=()=>{drag.on=false;drag.rel=0;};
    dom.style.touchAction='pan-y';dom.style.cursor='grab';
    dom.addEventListener('pointerdown',dn);dom.addEventListener('pointermove',mv);dom.addEventListener('pointerup',up);dom.addEventListener('pointercancel',up);
    dom.__l7Drag=()=>{dom.removeEventListener('pointerdown',dn);dom.removeEventListener('pointermove',mv);dom.removeEventListener('pointerup',up);dom.removeEventListener('pointercancel',up);dom.style.cursor='';dom.__l7Drag=null;};}
  const st={cut:undefined,E:0,ct:0};
  const views=dt=>{const view=values.view||'cutaway';st.E+=((view==='exploded'?1:0)-st.E)*Math.min(1,dt*3.2);const cut=view==='cutaway'&&!st.noClip;
    if(st.cut!==cut){st.cut=cut;mats.forEach(m=>{m.clippingPlanes=cut?[clip]:null;m.side=cut?THREE.DoubleSide:(m.userData.side??m.side);m.needsUpdate=true;});}
    casing.forEach(m=>setOp(m,view==='xray'?.13:1));labels.forEach(sp=>{sp.visible=(values.labels||'on')!=='off';});return sm(st.E);};
  // pre[cam]=[az0,azAmp,el,R0,R1,lx,ly0,ly1]
  const camera=(dt,X,pre)=>{const cam=values.cam||'orbit',p=pre[cam]||pre.orbit,cs=clamp((values.camspeed??100)/100,0,2.5);st.ct+=dt*cs;
    if(!drag.on){drag.rel+=dt;if(drag.rel>.8){const k=Math.min(1,dt*2.2);drag.yaw*=1-k;drag.pitch*=1-k;}}
    const az=p[0]+p[1]*Math.sin(st.ct*.12)+drag.yaw,el=clamp(p[2]+drag.pitch,-.2,1.4),R=lerp(p[3],p[4],X),lx=p[5],ly=lerp(p[6],p[7],X);
    return{follow:V3(lx+Math.sin(az)*Math.cos(el)*R,ly+Math.sin(el)*R,Math.cos(az)*Math.cos(el)*R),look:V3(lx,ly,0),fov:42,speed:0,dist:0,info:'',done:false};};
  return{st,labels,g,THREE,root,mt,M,P,caseM,glass,setOp,grp,add,shell,Lg,TX,rr,bar,frame,SW,PH,views,camera,values,casing};
}
const mkTube=(K,pts,r,mat,par)=>{const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(...p))),48,r,12,false),mat);par.add(m);return m;};
const pillRow=(K,labels,x0,y,w,h,act)=>{labels.forEach((t,i)=>{const on=act===i;K.rr(x0+i*(w+8),y,w,h,12,on?'#ffb347':'rgba(255,255,255,.08)',on?'#fff':null);K.TX(t,x0+i*(w+8)+w/2,y+h/2+5,'700 13px system-ui,sans-serif',on?'#1a1306':'#cfd8ec');});};

export const makers7={
brakes:async c=>{const K=kit(c,300,2.0),{mt,add,shell,Lg,grp,caseM,glass,setOp,TX,rr,bar,frame,values}=K,root=K.root;
  const fluidM=new THREE.MeshPhysicalMaterial({color:0xd23b2a,transparent:true,opacity:.35,roughness:.1,emissive:0xff2a10,emissiveIntensity:.1,side:THREE.DoubleSide,depthWrite:false});
  const discM=K.P({color:0xb9bfc7,metalness:1,roughness:.35,envMapIntensity:1.4,emissive:0xff4a10,emissiveIntensity:0});
  const calM=K.P({color:0xd2342b,metalness:.5,roughness:.35,clearcoat:.7,side:THREE.DoubleSide});K.casing.push(calM);
  const mcM=caseM(0x6e7680),boosterM=caseM(0x2b3139);
  // ---- pedal ----
  const PX=-10,PY=3.8,pedal=grp(PX,PY,0);
  add(pedal,new THREE.BoxGeometry(.28,3.4,.4),mt.dark,0,-1.6,0);add(pedal,new THREE.BoxGeometry(1.0,.2,.9),mt.rubber,.3,-3.3,0);add(pedal,cylZ(.2,.7),mt.steel,0,0,0);
  const rodM=new THREE.Mesh(cylX(.08,1,14),mt.steel);root.add(rodM);
  // ---- booster ----
  const BX=-7.6,BY=1.8;shell(root,cylX(1.55,1.4,48),boosterM,BX,BY,0);add(root,cylX(1.2,.2,40),mt.dark,BX+.8,BY,0);
  // ---- master cylinder ----
  const MX=-4.6;shell(root,cylX(.58,3.0,32),mcM,MX,BY,0);
  const mcPist=add(root,cylX(.5,.5,28),mt.steel,MX-1.1,BY,0);
  const mcFluid=new THREE.Mesh(cylX(.5,1,28),fluidM);root.add(mcFluid);
  const res=new THREE.Mesh(new THREE.BoxGeometry(1.3,.9,1.0),glass(0xd23b2a,.4));res.position.set(MX-.2,BY+1.15,0);root.add(res);add(root,new THREE.CylinderGeometry(.18,.18,.5,16),mt.dark,MX-.2,BY+1.7,0);
  add(root,new THREE.CylinderGeometry(.14,.14,.7,12),mt.steel,MX-.2,BY+.65,0);
  // ---- brake line ----
  const linePts=[[-3.1,BY,0],[-2.2,BY+.1,0],[-1.4,4.2,.2],[1.2,5.2,.4],[3.0,4.9,.2],[3.45,4.1,.2]];
  const lineM=new THREE.MeshPhysicalMaterial({color:0xd9a441,metalness:.6,roughness:.3,transparent:true,opacity:.55,emissive:0xff2a10,emissiveIntensity:0,depthWrite:false});
  mkTube(K,linePts,.11,lineM,root);
  const lineC=new THREE.CatmullRomCurve3(linePts.map(p=>V3(...p))),ND=26;
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(ND*3),3));const dots=new THREE.Points(dg,new THREE.PointsMaterial({color:0xffd0a0,size:.16,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));dots.frustumCulled=false;root.add(dots);const du=new Float32Array(ND).map((_,i)=>i/ND);
  // ---- wheel end ----
  const WX=4.2,WY=1.8,hub=grp(WX,WY,0),disc=grp(0,0,0,hub);
  const ringShape=(ro,ri,holes)=>{const sh=new THREE.Shape();sh.absarc(0,0,ro,0,TAU,false);const h=new THREE.Path();h.absarc(0,0,ri,0,TAU,true);sh.holes.push(h);if(holes)for(let k=0;k<18;k++){const a=k/18*TAU,hp=new THREE.Path();hp.absarc(Math.cos(a)*1.72,Math.sin(a)*1.72,.07,0,TAU,true);sh.holes.push(hp);}return sh;};
  for(const z of[-.2,.2]){const e=new THREE.ExtrudeGeometry(ringShape(2.25,1.2,true),{depth:.1,bevelEnabled:false,curveSegments:32});e.translate(0,0,-.05);add(disc,e,discM,0,0,z);}
  for(let k=0;k<24;k++){const a=k/24*TAU;const v=add(disc,new THREE.BoxGeometry(.12,1.0,.3),discM,Math.cos(a)*1.72,Math.sin(a)*1.72,0);v.rotation.z=a-Math.PI/2;}
  add(disc,cylZ(1.25,.5,48),discM,0,0,-.55);add(disc,cylZ(.8,1.3,32),mt.dark,0,0,-.2);
  for(let k=0;k<5;k++){const a=k/5*TAU;add(disc,cylZ(.1,.5,6),mt.steel,Math.cos(a)*.95,Math.sin(a)*.95,-.55);}
  disc.userData.mk=add(disc,new THREE.BoxGeometry(.18,.5,.6),mt.red,0,2.0,0);
  // caliper
  const cal=grp(WX,WY,0);const CY=1.75;
  const halfM=[-1,1].map(s=>{shell(cal,new THREE.BoxGeometry(1.9,1.2,.6),calM,0,CY,s*1.0);return s;});
  shell(cal,new THREE.BoxGeometry(1.9,.35,2.6),calM,0,CY+.7,0);
  const pads=[],pist=[],fl=[];
  for(const s of[-1,1]){const pad=new THREE.Group();cal.add(pad);add(pad,new THREE.BoxGeometry(1.5,.9,.14),mt.fric,0,0,0);add(pad,new THREE.BoxGeometry(1.5,.95,.07),mt.dark,0,0,s*.1);pads.push({g:pad,s});
    const pp=[-1,1].map(xx=>{const p=add(cal,cylZ(.34,.5,28),mt.steel,xx*.45,CY,0);return{m:p,x:xx};});pist.push({s,pp});
    const f=new THREE.Mesh(cylZ(.38,.5,24),fluidM);f.position.set(0,CY,s*1.15);f.scale.set(1,1,1);cal.add(f);fl.push(f);
    for(const xx of[-.45,.45]){const f2=new THREE.Mesh(cylZ(.34,.45,24),fluidM);f2.position.set(xx,CY,s*1.12);cal.add(f2);fl.push(f2);}}
  const gp=add(cal,new THREE.BoxGeometry(1.9,.22,2.7),calM,0,CY+.95,0);gp.castShadow=false;
  // labels
  Lg('Brake pedal',pedal,.9,-1.2,.5,190);Lg('Booster (force x3)',root,BX,BY+1.9,.2,290);Lg('Master cylinder',root,MX,BY-1.15,.3,270);Lg('Fluid reservoir',root,MX-.2,BY+2.2,.2,250);Lg('Hydraulic line',root,.8,5.8,.4,240);
  Lg('Caliper',cal,2.0,CY+1.3,.8,170);Lg('Pistons',cal,-2.0,CY-.85,1.3,170);Lg('Brake pads',cal,-2.1,CY+.15,-1.3,200);Lg('Disc (rotor)',hub,-2.6,-1.3,.8,200);Lg('Hub',hub,.9,-.1,-.95,120);
  K.labels.forEach(l=>l.scale.multiplyScalar(1.35));
  let S;
  const ST=['Press pedal','Pressure','Squeeze pads','Friction heats','Release'];
  return{live:true,start(){S={t:0,p:0,pp:0,v:60,heat:0,ang:0,en:0,ph:0};},
  step(dt){const s=S;dt=Math.min(dt>0?dt:.016,.05);s.t+=dt;const X=K.views(dt);
    const manual=(values.bmode||'demo')==='manual';let pt;
    if(manual)pt=sat((values.pedal??0)/100);else{const t=s.t%11;pt=t<2?0:t<3?sm(t-2)*.85:t<6.5?.85:t<7.5?.85*(1-sm(t-6.5)):0;}
    s.pp=s.p;s.p+=(pt-s.p)*Math.min(1,dt*8);const p=s.p;
    const tgt=values.speed||60;if(p>.02)s.v=Math.max(0,s.v-p*52*dt);else s.v=Math.min(tgt,s.v+22*dt);
    const w=s.v/3.6/.33;s.ang+=w*dt*.14;disc.rotation.z=-s.ang;
    s.heat=clamp(s.heat+p*(s.v/100)*dt*.2-s.heat*dt*(.06+s.v*.0025),0,1);
    const Fp=p*350,Fr=Fp*12,A=7,bar_=Fr/A/10*1,Pb=Fr/A/10,clamp_k=Pb*10*19/1000,Tq=2*.4*clamp_k*1000*.14;s.en+=Tq*w*dt/1000;if(s.v<=0&&p<.02&&false)s.en=0;
    // pedal + pushrod
    const th=p*.32;pedal.rotation.z=th;const ax=PX+Math.sin(th)*.8,ay=PY-Math.cos(th)*.8;rodM.position.set((ax+BX-.7)/2,BY,0);rodM.scale.x=Math.max(.1,BX-.7-ax);
    mcPist.position.x=MX-1.1+.55*p;mcFluid.scale.x=Math.max(.05,1.4-.55*p);mcFluid.position.x=MX-.8+.55*p+(1.4-.55*p)/2+.05;
    fluidM.emissiveIntensity=.1+p*1.2;fluidM.opacity=.3+p*.35;lineM.emissiveIntensity=p*1.4;
    // caliper
    const gap=.14*(1-p);pads.forEach(o=>{o.g.position.set(0,CY,o.s*(.25+gap+.07));});
    pist.forEach(o=>o.pp.forEach(q=>{q.m.position.z=o.s*(.25+gap+.14+.25);}));
    fl.forEach((f,i)=>{f.scale.set(1,1,1);});
    // hose dots
    const sp=.25+Math.abs(p-s.pp)/dt*.9;for(let k=0;k<ND;k++){du[k]=((du[k]+dt*sp)%1+1)%1;const q=lineC.getPoint(du[k]);dg.attributes.position.setXYZ(k,q.x,q.y,q.z);}dg.attributes.position.needsUpdate=true;dots.material.opacity=.25+p*.75;
    discM.emissiveIntensity=s.heat*2.0;
    // explode
    pedal.position.x=PX-1.2*X;root.children.forEach(()=>{});cal.position.y=WY+2.2*X;hub.position.x=WX+1.6*X;cal.position.x=WX;
    pads.forEach(o=>{o.g.position.y+=1.0*X*0;});
    const act=p<.03?(s.v>1&&s.pp>p?4:-1):p<.2?0:p<.5?1:s.heat>.35||p>.6?3:2;
    // panel
    K.frame();TX('HOW A HYDRAULIC DISC BRAKE WORKS',512,32,'800 18px system-ui,sans-serif','#9fc0ff');
    const bx=[[ 'Pedal',Fp.toFixed(0)+' N' ],['Lever x4, booster x3',Fr.toFixed(0)+' N'],['Master cylinder',Pb.toFixed(0)+' bar'],['Caliper clamps pads',clamp_k.toFixed(1)+' kN'],['Friction torque',(Tq/1000).toFixed(2)+' kN·m']];
    bx.forEach(([n,v],i)=>{const x=24+i*198,on=p>.03;rr(x,48,184,70,14,on?'rgba(255,179,71,.18)':'rgba(255,255,255,.06)',on?'#ffb347':'rgba(255,255,255,.2)');TX(n,x+92,72,'700 13px system-ui,sans-serif','#cfd8ec');TX(v,x+92,102,'800 22px system-ui,sans-serif',on?'#ffd7a0':'#8b97b0');if(i<4)TX('➜',x+191,88,'800 20px system-ui,sans-serif','#7f8fb2');});
    bar(24,152,300,'Vehicle speed',s.v,120,'#5ab0ff',s.v.toFixed(0)+' km/h');bar(24,200,300,'Disc temperature',s.heat,1,'#ff8a3a',(30+s.heat*570).toFixed(0)+' °C');bar(24,248,300,'Heat absorbed so far',s.en,400,'#ff5a3a',s.en.toFixed(0)+' kJ');
    bar(360,152,300,'Line pressure',Pb,100,'#ff6a50',Pb.toFixed(0)+' bar');bar(360,200,300,'Clamp force on pads',clamp_k,20,'#ffb347',clamp_k.toFixed(1)+' kN');bar(360,248,300,'Disc spin (real)',w,100,'#6ee7b7',(w*60/TAU).toFixed(0)+' rpm');
    pillRow(K,ST,690,150,128,34,act);rr(690,196,320,92,14,'rgba(255,255,255,.06)');
    const exp=['Pressing the pedal pushes fluid through the line.','Fluid cannot be squeezed, so pressure reaches every piston at once.','Pistons push the pads onto the spinning disc.','Friction turns the car’s motion into heat in the disc.','Release: springs and seals pull the pads back.'];
    const lines=(act>=0?exp[act]:'Release the pedal and the pads clear the disc.').match(/.{1,38}(\s|$)/g)||[''];lines.slice(0,3).forEach((l,i)=>TX(l.trim(),700,224+i*22,'600 14px system-ui,sans-serif','#e8eefc','left'));
    return K.camera(dt,X,{orbit:[.55,.45,.2,21,29,-3.0,3.0,3.6],side:[.05,.05,.1,21,29,-3.0,3.0,3.6],top:[.1,.1,1.25,21,29,-3.0,3.0,3.6],caliper:[.6,.5,.18,7.5,10,4.2,3.2,3.8],master:[.45,.4,.2,9,12,-5.6,2.4,2.8],pedal:[.5,.4,.15,8,11,-8.8,2.8,3.2]});}};},

diff:async c=>{const K=kit(c,330,2.4);K.st.noClip=true;const {mt,add,shell,Lg,grp,caseM,glass,TX,rr,bar,values,g:G}=K,root=K.root,setText=c.setText;
  const houseM=caseM(0x59616b),HS=[];const hs=m=>{HS.push(m);return m;};
  const mkM=(col,em)=>K.P({color:col,metalness:.9,roughness:.3,clearcoat:.5,envMapIntensity:1.5,emissive:em,emissiveIntensity:0});
  const blueM=mkM(0x2f7bff,0x2a6aff),orgM=mkM(0xff8a2a,0xff6a10),goldM=mkM(0xf2c23c,0xffc040),steelM=mkM(0xc8ced6,0xff9a30),darkM=K.P({color:0x3a4048,metalness:.9,roughness:.4,envMapIntensity:1.2}),bronzeM=K.P({color:0xb0763a,metalness:1,roughness:.3,emissive:0xff4a00,emissiveIntensity:0});
  const cageGlass=new THREE.MeshPhysicalMaterial({color:0x9fd0ff,transparent:true,opacity:.12,roughness:.05,side:THREE.DoubleSide,depthWrite:false});
  // housing (only in "With housing" / X-ray views)
  hs(shell(root,cylX(2.3,3.0,64),houseM,.3,0,0));hs(shell(root,cylZ(.85,2.4,32),houseM,1.4,0,-2.4));hs(shell(root,cylX(.45,2.6,28),houseM,-3.2,0,0));hs(shell(root,cylX(.45,2.6,28),houseM,3.4,0,0));
  // ---- carrier cage (spins with crown wheel) ----
  const car=grp(0,0,0);shell(car,cylX(1.45,2.6,48),cageGlass);
  for(const x of[-1.3,1.3]){const t=new THREE.TorusGeometry(1.45,.07,10,64);t.rotateY(Math.PI/2);add(car,t,darkM,x,0,0);}
  for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2;add(car,new THREE.CylinderGeometry(.07,.07,2.6,10).rotateZ(Math.PI/2),darkM,0,Math.cos(a)*1.45,Math.sin(a)*1.45);}
  // crown wheel (ring gear, face teeth)
  const crown=grp(0,0,0,car);{const sh=new THREE.Shape();sh.absarc(0,0,2.0,0,TAU,false);const h=new THREE.Path();h.absarc(0,0,1.45,0,TAU,true);sh.holes.push(h);const e=new THREE.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:2,curveSegments:48});e.translate(0,0,-.1);e.rotateY(Math.PI/2);add(crown,e,steelM,1.1,0,0);
    const NT=60,im=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,.5,.2),steelM,NT),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e3=new THREE.Euler();
    for(let k=0;k<NT;k++){const a=k/NT*TAU;e3.set(a,0,0);q.setFromEuler(e3);m4.compose(V3(1.32,Math.cos(a)*1.73,Math.sin(a)*1.73),q,V3(1,1,1));im.setMatrixAt(k,m4);}im.castShadow=true;crown.add(im);
    add(crown,cylX(1.5,.1,48),mt.dark,1.0,0,0);}
  // cross pin + spider gears
  const pin=grp(0,0,0,car);add(pin,new THREE.CylinderGeometry(.11,.11,2.4,16),goldM,0,0,0);
  const spiders=[1,-1].map(s=>{const sp=grp(0,s*.82,0,pin);add(sp,bevel(s>0?.3:.62,s>0?.62:.3,.66,14),goldM);const dm=new THREE.Mesh(new THREE.BoxGeometry(.5,.08,.08),mt.red);dm.position.set(0,s*.28,0.0);sp.add(dm);sp.userData.s=s;return sp;});
  // LSD clutch packs + lock sleeve
  const packs=[-1,1].map(sd=>{const gp=grp(sd*1.1,0,0,car);for(let k=0;k<7;k++)add(gp,new THREE.CylinderGeometry(.85,.85,.035,40).rotateZ(Math.PI/2),k%2?bronzeM:K.mt.steel,sd*(k-3)*.06,0,0);gp.visible=false;return gp;});
  const lockS=new THREE.Mesh(cylX(.36,1.4,24),goldM);lockS.castShadow=true;car.add(lockS);lockS.visible=false;
  // side gears + axle + wheel
  const mkSide=s=>{const col=s<0?blueM:orgM,gp=grp(s*.55,0,0);add(gp,bevel(s<0?.98:.45,s<0?.45:.98,.8,24).rotateZ(-Math.PI/2),col);add(gp,cylX(.3,1.1),col,s*.5,0,0);const mk=add(gp,new THREE.BoxGeometry(.1,.1,.5),mt.red,0,.7,0);
    add(gp,cylX(.2,4.2),col,s*2.7,0,0);const wh=grp(s*4.9,0,0,gp);const tyre=new THREE.Mesh(new THREE.TorusGeometry(.72,.36,22,64).rotateY(Math.PI/2),mt.rubber);tyre.castShadow=true;wh.add(tyre);
    add(wh,cylX(.74,.5,40),mt.dark,0,0,0);add(wh,new THREE.TorusGeometry(.74,.04,8,48).rotateY(Math.PI/2),col,s*.26,0,0);for(let k=0;k<6;k++){const a=k/6*TAU,b=add(wh,new THREE.BoxGeometry(.1,.55,.18),col,s*.26,Math.cos(a)*.38,Math.sin(a)*.38);b.rotation.x=-a;}
    add(wh,cylX(.16,.6,18),mt.steel,s*.26,0,0);add(wh,new THREE.BoxGeometry(.04,.26,.1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5}),s*.38,.92,0);
    const ar=grp(s*3.3,0,0,gp);const am=new THREE.MeshBasicMaterial({color:s<0?0x7ab8ff:0xffb070,transparent:true,opacity:.9,depthWrite:false});
    ar.add(new THREE.Mesh(new THREE.TorusGeometry(.8,.04,8,48,Math.PI*1.5).rotateY(Math.PI/2),am));const hd=new THREE.Mesh(new THREE.ConeGeometry(.13,.32,12),am);hd.position.set(0,0,-.8);ar.add(hd);
    return{gp,wh,ar,am};};
  const SL=mkSide(-1),SR=mkSide(1);
  // pinion + propeller shaft
  const pn=grp(1.45,0,-1.55);add(pn,bevel(.6,.3,1.0,11).rotateX(-Math.PI/2),steelM,0,0,.05);add(pn,cylZ(.22,3.4,18),mt.steel,0,0,-2.2);add(pn,cylZ(.36,.3,18),mt.dark,0,0,-3.8);add(pn,new THREE.SphereGeometry(.09,10,8),mt.red,0,.55,-.1);
  // speed arrows (absolute speed of each end of the spider, and of the cage) in the carrier frame
  const AR=(col)=>{const a=new THREE.ArrowHelper(V3(0,0,-1),V3(0,0,0),1,col,.28,.2);a.line.material.linewidth=3;car.add(a);return a;};
  const aL=AR(0x7ab8ff),aR=AR(0xffb070),aC=AR(0xffffff);const seesaw=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(-.5,1.5,0),V3(.5,1.5,0)]),new THREE.LineBasicMaterial({color:0xffe27a}));car.add(seesaw);
  const AY=1.62;
  Lg('Crown wheel (driven by pinion)',root,1.0,2.75,.3,390);Lg('Carrier cage (spins with crown wheel)',root,-.6,-2.3,.3,470);Lg('Spider gears (the see-saw)',root,1.4,1.7,.4,380);Lg('Left side gear',root,-2.4,-1.5,.4,210);Lg('Right side gear',root,2.4,-1.5,.4,230);
  Lg('Pinion',root,2.7,.95,-1.3,120);Lg('Propeller shaft (from gearbox)',root,1.45,-.9,-4.3,430);const hl=Lg('Housing',root,2.9,2.9,.2,140);
  const lsdLab=Lg('Clutch packs resist slip',root,0,-1.9,.3,360),lockLab=Lg('Lock sleeve joins both axles',root,0,-1.9,.3,420);
  const rdL=Lg('LEFT 0 rpm',root,-4.7,1.9,.5,230),rdR=Lg('RIGHT 0 rpm',root,4.7,1.9,.5,230),rdC=Lg('CARRIER 0 rpm',root,0,3.6,.5,270),rdS=Lg('SPIDERS 0 rpm',root,0,-3.1,.5,270);
  K.labels.forEach(l=>l.scale.multiplyScalar(1.25));
  let S;const R_=.33,SC=.2,r5=v=>Math.round(v/5)*5;
  return{live:true,start(){S={t:0,phi:0,tl:0,tr:0,psi:0,pn:0,wl:0,wr:0,w0:0,TL:0,TR:0,lastK:'',rt:0};},
  step(dt){const s=S;dt=Math.min(dt>0?dt:.016,.05);s.t+=dt;const X=K.views(dt);
    const sp=values.speed??40,scn=values.scn||'straight',steer=scn==='turn'?(values.steer??70)/100:0,road=scn==='ice_l'?'ice_l':scn==='ice_r'?'ice_r':'dry',mode=values.dmode||'open';
    const w0=sp/3.6/R_,kk=mode==='locked'?1:mode==='lsd'?.55:0,Rt=6.5/Math.max(.04,steer),tr=1.6;
    let free=steer>.02?w0*tr/Rt:0;if(road==='ice_l')free=-2*w0;if(road==='ice_r')free=2*w0;
    const dw=(1-kk)*free,wl=w0-dw/2,wr=w0+dw/2,lim=60,T=800;let TLn=T/2,TRn=T/2;
    if(road!=='dry'){const iceL=road==='ice_l',oth=mode==='open'?lim:mode==='lsd'?lim*2.5:Math.min(T-lim,740);TLn=iceL?lim:oth;TRn=iceL?oth:lim;}
    const kf=Math.min(1,dt*6);s.w0+=(w0-s.w0)*kf;s.wl+=(wl-s.wl)*kf;s.wr+=(wr-s.wr)*kf;s.TL+=(TLn-s.TL)*kf;s.TR+=(TRn-s.TR)*kf;
    s.phi+=s.w0*dt*SC;s.tl+=s.wl*dt*SC;s.tr+=s.wr*dt*SC;const spin=(s.wr-s.wl)/2;s.psi+=spin*dt*SC;s.pn+=s.w0*3.7*dt*SC;
    car.rotation.x=-s.phi;SL.gp.rotation.x=-s.tl;SR.gp.rotation.x=-s.tr;spiders.forEach(q=>{q.rotation.y=-s.psi*q.userData.s;});pn.rotation.z=-s.pn;
    [SL,SR].forEach((o,i)=>{const w=i?s.wr:s.wl;o.ar.rotation.x=-(s.t*Math.min(6,Math.abs(w)/60)*Math.sign(w||1));o.am.opacity=.2+.8*sat1(Math.abs(w)/Math.max(100,w0*2));o.ar.scale.set(1,1,Math.sign(w||1)||1);});
    // speed arrows
    const sc=1.6/Math.max(1,w0*2);const place=(a,x,w)=>{const L=Math.max(.04,Math.abs(w)*sc);a.position.set(x,AY,0);a.setDirection(V3(0,0,w>=0?-1:1));a.setLength(L,Math.min(.3,L*.6),.2);};
    place(aL,-.5,s.wl);place(aR,.5,s.wr);place(aC,0,s.w0);aC.position.y=AY+.12;seesaw.geometry.setFromPoints([V3(-.5,AY-Math.abs(s.wl)*sc,0),V3(.5,AY-Math.abs(s.wr)*sc,0)]);
    packs.forEach(p=>{p.visible=mode==='lsd';});lockS.visible=mode==='locked';const labOn=(values.labels||'on')!=='off';lsdLab.visible=mode==='lsd'&&labOn;lockLab.visible=mode==='locked'&&labOn;
    bronzeM.emissiveIntensity=mode==='lsd'?Math.min(1.6,Math.abs(free)/Math.max(50,w0)*1.1*kk):0;
    const pw=sat1((s.TL+s.TR)/800);steelM.emissiveIntensity=pw*.3;goldM.emissiveIntensity=mode==='locked'?.5+.3*Math.sin(s.t*6):Math.min(.6,Math.abs(spin)/Math.max(60,w0)*.7);blueM.emissiveIntensity=sat1(s.TL/800)*.45;orgM.emissiveIntensity=sat1(s.TR/800)*.45;
    const view=values.view||'cutaway',showH=view==='assembled'||view==='xray';HS.forEach(m=>{m.visible=showH;});hl.visible=showH&&labOn;
    const rpm=w=>w*60/TAU,key=[r5(rpm(s.wl)),r5(rpm(s.wr)),r5(rpm(s.w0)),r5(Math.abs(rpm(spin)))].join('|');
    if(key!==s.lastK&&s.t-s.rt>.15){s.lastK=key;s.rt=s.t;setText(rdL,'LEFT '+r5(rpm(s.wl))+' rpm','#1c4fae');setText(rdR,'RIGHT '+r5(rpm(s.wr))+' rpm','#b3541a');setText(rdC,'CARRIER '+r5(rpm(s.w0))+' rpm','#26323f');setText(rdS,'SPIDERS '+r5(Math.abs(rpm(spin)))+' rpm','#8a6a14');}
    SL.gp.position.x=-.55-2.2*X;SR.gp.position.x=.55+2.2*X;pin.position.y=2.8*X;crown.position.x=.9*X;pn.position.set(1.45+1.2*X,0,-1.55-1.8*X);packs.forEach((p,i)=>{p.position.x=(i?1:-1)*(1.1+.6*X);});
    // ---- panel ----
    K.frame();TX('DIFFERENTIAL: ONE ENGINE, TWO WHEELS THAT MAY NEED DIFFERENT SPEEDS',512,30,'800 16px system-ui,sans-serif','#9fc0ff');
    rr(18,44,318,276,16,'rgba(40,64,112,.35)','rgba(120,160,255,.5)');TX(scn==='turn'?'THE CORNER (top view)':scn==='straight'?'STRAIGHT ROAD (top view)':'SLIPPERY ROAD (top view)',177,66,'800 13px system-ui,sans-serif','#9fc0ff');
    {const cx=186,cy=196,Rpx=Math.min(120,Math.max(48,Rt*14)),tp=26,len=62;G.save();G.beginPath();G.rect(24,76,306,238);G.clip();
      const dash=(fn,col)=>{G.strokeStyle=col;G.lineWidth=4;G.setLineDash([9,7]);G.lineDashOffset=-s.t*60;G.beginPath();fn();G.stroke();G.setLineDash([]);};
      if(steer>.02){dash(()=>G.arc(cx-Rpx,cy,Rpx-tp/2,-Math.PI*.1,Math.PI*.55,false),'#7ab8ff');dash(()=>G.arc(cx-Rpx,cy,Rpx+tp/2,-Math.PI*.1,Math.PI*.55,false),'#ffb070');}
      else{dash(()=>{G.moveTo(cx-tp/2,cy-100);G.lineTo(cx-tp/2,cy+100);},'#7ab8ff');dash(()=>{G.moveTo(cx+tp/2,cy-100);G.lineTo(cx+tp/2,cy+100);},'#ffb070');}
      if(road!=='dry'){G.fillStyle='rgba(170,220,255,.55)';G.beginPath();G.ellipse(road==='ice_l'?cx-tp/2:cx+tp/2,cy+38,22,44,0,0,TAU);G.fill();TX('ICE',road==='ice_l'?cx-tp/2:cx+tp/2,cy+43,'800 13px system-ui,sans-serif','#0b2a44');}
      G.translate(cx,cy);rr(-tp/2-6,-len/2,tp+12,len,8,'rgba(255,255,255,.22)','#fff',2);rr(-tp/2-9,-len/2+4,8,16,2,'#5ab0ff');rr(tp/2+1,-len/2+4,8,16,2,'#ff8a3a');rr(-tp/2-9,len/2-20,8,16,2,'#5ab0ff');rr(tp/2+1,len/2-20,8,16,2,'#ff8a3a');G.restore();}
    TX('Left wheel',72,306,'700 12px system-ui,sans-serif','#7ab8ff');TX('Right wheel',282,306,'700 12px system-ui,sans-serif','#ffb070');
    TX(steer>.02?'Outer path is longer: '+(Math.PI/2*(Rt+.8)-Math.PI/2*(Rt-.8)).toFixed(1)+' m more per quarter turn':road==='dry'?'Both wheels cover the same distance':'One wheel has almost no grip',177,86,'600 12px system-ui,sans-serif','#cfd8ec');
    rr(348,44,336,276,16,'rgba(70,40,24,.35)','rgba(240,160,90,.5)');TX('POWER FLOW (live)',516,66,'800 13px system-ui,sans-serif','#f0b880');
    [['Pinion',rpm(s.w0)*3.7,'#c8ced6'],['Crown + cage',rpm(s.w0),'#c8ced6'],['Spiders',Math.abs(rpm(spin)),'#f2c23c'],['Wheels L / R',0,'#8fb8ff']].forEach(([n,v,col],i)=>{const x=358+i*80,act=(i<2)||(i===2&&Math.abs(spin)>20)||i===3;rr(x,78,74,56,10,act?'rgba(255,255,255,.14)':'rgba(255,255,255,.05)',i===2&&Math.abs(spin)>20?'#ffd24a':null);TX(n,x+37,95,'700 11px system-ui,sans-serif','#cfd8ec');TX(i<3?r5(v)+' rpm':r5(rpm(s.wl))+'/'+r5(rpm(s.wr)),x+37,120,'800 12px system-ui,sans-serif',col);if(i<3)TX('➜',x+78,112,'800 14px system-ui,sans-serif','#7f8fb2');});
    const mx=Math.max(400,w0*2.1);bar(362,160,308,'Left wheel speed',s.wl,mx,'#5ab0ff',r5(rpm(s.wl))+' rpm');bar(362,200,308,'Right wheel speed',s.wr,mx,'#ff8a3a',r5(rpm(s.wr))+' rpm');
    bar(362,246,308,'Left wheel torque',s.TL,900,'#5ab0ff',s.TL.toFixed(0)+' N·m');bar(362,286,308,'Right wheel torque',s.TR,900,'#ff8a3a',s.TR.toFixed(0)+' N·m');
    rr(696,44,312,276,16,'rgba(24,84,70,.35)','rgba(110,220,180,.5)');TX(mode==='open'?'OPEN DIFFERENTIAL':mode==='lsd'?'LIMITED-SLIP DIFFERENTIAL':'LOCKED DIFFERENTIAL',852,68,'800 14px system-ui,sans-serif','#9fe8cc');
    const msg=road!=='dry'?(mode==='open'?'One wheel is on ice. The spider gears let it spin freely, and because torque is shared equally, the wheel with grip gets almost nothing. The car barely moves.':mode==='lsd'?'The clutch packs resist the speed difference and send extra torque to the wheel that has grip, so the car pulls out.':'The sleeve locks both axles together. The wheel with grip gets the torque and pulls the car forward.'):steer>.05?(mode==='locked'?'Locked in a corner: both wheels are forced to turn at the same speed, but the outer wheel needs to go farther. One tyre must scrub or skip.':mode==='lsd'?'The spiders turn to let the outer wheel run faster, but the clutch packs add some resistance.':'The two arrows on the see-saw are different lengths: the outer wheel is faster. The spider gears spin on their pin to allow exactly that difference.'):'Driving straight: both arrows are the same length, so the spider gears do not spin. Everything rotates as one block.';
    (msg.match(/.{1,36}(\s|$)/g)||[]).slice(0,9).forEach((l,i)=>TX(l.trim(),712,100+i*24,'600 14px system-ui,sans-serif','#e8eefc','left'));
    TX('Spider speed = (right − left) ÷ 2',852,306,'700 12px system-ui,sans-serif','#ffd7a0');
    return K.camera(dt,X,{orbit:[.18,.28,.2,10,14,.2,2.5,2.8],side:[.03,.04,.08,10,14,.2,2.5,2.8],top:[.1,.1,1.3,10,14,.2,2.5,2.8],gears:[.25,.25,.2,7.5,10.5,0,2.5,2.9],wheel:[.6,.3,.2,6,9,-4.9,2.4,2.5],pinion:[.9,.3,.2,5.5,8,1.4,2.4,2.5]});}};},

suspension:async c=>{const K=kit(c,310,0),{mt,add,shell,Lg,grp,caseM,glass,TX,rr,bar,frame,values}=K,root=K.root;
  const S5=5,HY=1.2,BB=4.0,UP=.275;
  const roadM=new THREE.MeshStandardMaterial({color:0x3b4048,roughness:.9});const NS=240;
  const roadGeo=new THREE.PlaneGeometry(48,3.2,NS-1,1);roadGeo.rotateX(-Math.PI/2);const road=new THREE.Mesh(roadGeo,roadM);road.receiveShadow=true;root.add(road);
  const baseG=new THREE.Mesh(new THREE.BoxGeometry(48,.6,3.2),new THREE.MeshStandardMaterial({color:0x22262c,roughness:1}));baseG.position.y=-.35;root.add(baseG);
  const stripes=[];for(let k=0;k<12;k++){const m=new THREE.Mesh(new THREE.BoxGeometry(1.2,.03,.14),new THREE.MeshBasicMaterial({color:0xe8e8e8}));m.position.set(0,0,1.45);root.add(m);stripes.push(m);}
  const hubG=grp(0,HY,0);
  const tyre=new THREE.Mesh(new THREE.TorusGeometry(.78,.42,18,56),mt.rubber);tyre.castShadow=true;hubG.add(tyre);
  const rim=grp(0,0,0,hubG);add(rim,cylZ(.78,.5,40),mt.dark,0,0,0);for(let k=0;k<5;k++){const a=k/5*TAU,b=add(rim,new THREE.BoxGeometry(.14,.7,.1),mt.steel,Math.sin(a)*.4,Math.cos(a)*.4,.22);b.rotation.z=-a;}add(rim,cylZ(.22,.7,20),mt.steel,0,0,0);add(rim,new THREE.BoxGeometry(.14,.3,.14),mt.red,0,.72,.26);
  // knuckle + arms
  const arm=new THREE.Mesh(new THREE.BoxGeometry(1,.14,.14),mt.dark);root.add(arm);arm.castShadow=true;
  const arm2=new THREE.Mesh(new THREE.BoxGeometry(1,.12,.12),mt.dark);root.add(arm2);
  add(hubG,new THREE.BoxGeometry(.4,1.1,.3),mt.dark,.0,.55,.55);
  // spring + damper
  const spG=new THREE.TubeGeometry(new Helix(.52,1,10),240,.05,8,false);spG.rotateX(Math.PI/2);const spring=new THREE.Mesh(spG,K.P({color:0xe4c24c,metalness:1,roughness:.22,envMapIntensity:1.6,emissive:0xff6a00,emissiveIntensity:0}));spring.castShadow=true;root.add(spring);
  const tubeLen=1.7;const tubeM=caseM(0x39404a);const tubeMesh=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,tubeLen,28,1,true),tubeM);root.add(tubeMesh);
  const oil=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,tubeLen,24),new THREE.MeshPhysicalMaterial({color:0xd9a441,transparent:true,opacity:.55,emissive:0x5a3500,emissiveIntensity:.4,roughness:.1,depthWrite:false}));root.add(oil);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,2.2,16),mt.steel);root.add(rod);const piston=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.18,24),mt.brass);root.add(piston);
  const bumpStop=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.3,16),mt.rubber);root.add(bumpStop);
  // body (quarter-car slab with mass)
  const body=grp(0,BB+.2,0);add(body,new THREE.BoxGeometry(6.2,.35,3.0),mt.blue,-.8,0,0);add(body,new THREE.BoxGeometry(2.2,1.2,2.4),new THREE.MeshPhysicalMaterial({color:0x2a5aa5,metalness:.6,roughness:.4,transparent:true,opacity:.55}),-1.4,.8,0);
  const cup=grp(-1.0,.18,.4,body);add(cup,new THREE.CylinderGeometry(.2,.16,.4,16),new THREE.MeshStandardMaterial({color:0xf2f2f2,roughness:.6}),0,.2,0);const cof=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.28,16),new THREE.MeshStandardMaterial({color:0x5a3516,roughness:.5}));cof.position.y=.18;cup.add(cof);
  Lg('Body mass (1/4 car)',body,-.8,1.7,.3,280);Lg('Coil spring',root,1.4,3.3,.3,190);Lg('Shock absorber (damper)',root,1.9,2.4,.3,340);Lg('Piston + oil valves',root,1.9,1.5,.3,300);Lg('Wheel + tyre',hubG,1.5,-.5,.6,180);Lg('Control arm',root,-1.9,1.4,.3,190);Lg('Bump stop',root,-1.2,2.8,.3,170);Lg('Coffee: ride comfort',body,-1.0,.95,1.2,300);
  K.labels.forEach(l=>l.scale.multiplyScalar(1.35));
  let S;const ms=300,mu=40,kt=190000;
  const roadAt=(x,kind,h)=>{const D=22,xx=((x%D)+D)%D;if(kind==='washboard')return h*.35*Math.sin(x*TAU/.9);if(kind==='curb')return xx>2&&xx<12?h:0;if(kind==='pothole')return xx>2&&xx<3.4?-h*1.2*Math.sin(Math.PI*(xx-2)/1.4):0;return xx>2&&xx<3.6?h*Math.sin(Math.PI*(xx-2)/1.6):0;};
  return{live:true,start(){S={t:0,x:0,zb:0,vb:0,zw:0,vw:0,hist:[],hacc:0,peak:0,trav:0,minF:1,pk:[],acc:0};},
  step(dt){const s=S;dt=Math.min(dt>0?dt:.016,.05);s.t+=dt;const X=K.views(dt);
    const kind=values.road||'bump',h=(values.bump??8)/100,sp=values.speed??30,v=sp/3.6,k=(values.kspring??22)*1000,zeta=values.damp??.3,cc=2*zeta*Math.sqrt(k*ms);
    s.x+=v*dt;const n=Math.ceil(dt/.002);const hh=dt/n;let ab=0;
    for(let i=0;i<n;i++){const xx=s.x-v*(dt-i*hh);const zr=(roadAt(xx-.2,kind,h)+roadAt(xx,kind,h)+roadAt(xx+.2,kind,h))/3;let d=s.zb-s.zw,dv=s.vb-s.vw;let F=k*d+cc*dv;if(Math.abs(d)>.12){F+=Math.sign(d)*k*8*(Math.abs(d)-.12);}
      ab=-F/ms;const aw=(F+kt*(zr-s.zw))/mu;s.vb+=ab*hh;s.vw+=aw*hh;s.zb+=s.vb*hh;s.zw+=s.vw*hh;s.zr=zr;}
    s.hist.push([s.zr||0,s.zw,s.zb]);if(s.hist.length>320)s.hist.shift();s.acc=s.acc*.97+Math.abs(ab)/9.81*.03;s.peak=Math.max(s.peak*.995,Math.abs(ab)/9.81);const trv=Math.abs(s.zb-s.zw);s.trav=Math.max(s.trav*.995,trv);
    const Fz=sat(1+kt*((s.zr||0)-s.zw)/(ms+mu)/9.81*1,0,2);s.minF=Math.min(s.minF+dt*.3,Math.max(0,1-Math.abs(kt*((s.zr||0)-s.zw))/((ms+mu)*9.81)*0+Fz));
    // visuals
    const wy=HY+s.zw*S5,by=BB+.2+s.zb*S5;hubG.position.y=wy;rim.rotation.z=-(s.x/UP/.78*.275);body.position.y=by;
    const rel=by-.2-(wy+.25);const sl=Math.max(.3,rel);spring.scale.y=sl;spring.position.set(0,wy+.25+sl/2,0);
    const spC=clamp(s.zb-s.zw,-.12,.12)/.12;spring.material.emissiveIntensity=Math.max(0,Math.abs(spC)-.6)*1.6;
    tubeMesh.position.set(0,wy+.25+tubeLen/2+.2,0);oil.position.copy(tubeMesh.position);const tTop=wy+.45+tubeLen;
    const rb=clamp(by-.2-2.2,wy+.6,tTop-.1);rod.position.set(0,by-.2-1.1,0);piston.position.set(0,rb,0);bumpStop.position.set(0,by-.55,0);
    const sx=-3.2;arm.position.set(sx/2,(wy-.2+by-1.7)/2,.0);const dx=sx,dy=(by-1.7)-(wy-.2),len=Math.hypot(dx,dy);arm.scale.x=len;arm.rotation.z=Math.atan2(dy,dx);
    arm2.position.set(sx/2,(wy+.4+by-.7)/2,0);const dy2=(by-.7)-(wy+.4),len2=Math.hypot(sx,dy2);arm2.scale.x=len2;arm2.rotation.z=Math.atan2(dy2,sx);
    // road mesh
    const pa=roadGeo.attributes.position;for(let i=0;i<NS;i++){const xu=pa.getX(i);const xm=xu*UP+s.x;const y=roadAt(xm,kind,h)*S5;pa.setY(i,y);pa.setY(NS+i,y);}pa.needsUpdate=true;roadGeo.computeVertexNormals();
    stripes.forEach((m,i)=>{m.position.x=(((i*4-s.x/UP)%48)+48)%48-24;m.position.y=.02;});
    cup.position.y=.18+s.zb*S5*.2;cof.rotation.z=clamp(ab/9.81*.7,-.5,.5);
    // explode
    body.position.y=by+1.8*X;hubG.position.y=wy-.2*X;
    // panel
    K.frame();TX('QUARTER-CAR SUSPENSION: SPRING + DAMPER FILTER THE ROAD',512,32,'800 18px system-ui,sans-serif','#9fc0ff');
    rr(20,48,640,246,14,'rgba(255,255,255,.05)','rgba(120,160,255,.35)');
    const K_g=K.g;
    const y0=170,amp=70/ Math.max(.05,h*1.2);const plot=(idx,col,w)=>{K_g.strokeStyle=col;K_g.lineWidth=w;K_g.beginPath();s.hist.forEach((q,i)=>{const x=34+i/320*612,y=y0-q[idx]*amp;i?K_g.lineTo(x,y):K_g.moveTo(x,y);});K_g.stroke();};
    K_g.strokeStyle='rgba(255,255,255,.2)';K_g.lineWidth=1;K_g.beginPath();K_g.moveTo(34,y0);K_g.lineTo(646,y0);K_g.stroke();plot(0,'#9aa3b2',3);plot(1,'#5ab0ff',3);plot(2,'#ffb347',4);
    TX('Road',60,266,'700 13px system-ui,sans-serif','#9aa3b2','left');TX('Wheel',130,266,'700 13px system-ui,sans-serif','#5ab0ff','left');TX('Car body (what you feel)',210,266,'700 13px system-ui,sans-serif','#ffb347','left');TX('last 5 seconds',640,266,'600 12px system-ui,sans-serif','#7f8fb2','right');
    const tune=zeta<.2?'Underdamped: the car keeps bouncing':zeta<.45?'Soft and comfortable':zeta<.8?'Firm and controlled':'Overdamped: harsh, passes every bump up';
    rr(676,48,334,246,14,'rgba(255,255,255,.06)');TX('RIDE REPORT',843,74,'800 15px system-ui,sans-serif','#9fe8cc');
    bar(694,92,298,'Body shaking (g)',s.peak,1,'#ffb347',s.peak.toFixed(2)+' g');bar(694,138,298,'Suspension travel',s.trav,.12,'#5ab0ff',(s.trav*100).toFixed(1)+' cm');bar(694,184,298,'Damping ratio',zeta,1.2,'#6ee7b7',zeta.toFixed(2));
    TX(tune,843,236,'800 14px system-ui,sans-serif','#ffd7a0');TX('Spring '+(k/1000).toFixed(0)+' kN/m · natural freq '+(Math.sqrt(k/ms)/TAU).toFixed(1)+' Hz',843,262,'600 13px system-ui,sans-serif','#cfd8ec');
    return K.camera(dt,X,{orbit:[.45,.4,.14,10,14,-.8,2.6,3.2],side:[.04,.05,.06,10,14,-.8,2.6,3.2],top:[.1,.1,1.2,10,14,-.8,2.6,3.2],damper:[.5,.4,.12,5.5,8,.4,2.5,3.0],wheel:[.55,.4,.1,6,9,0,1.5,1.8]});}};}
};
