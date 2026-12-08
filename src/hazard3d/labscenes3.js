import * as THREE from 'three';
import {lt as T} from '../lib/labtext';
import {buildBike,bikeFromGLB} from './vehicles';
import {buildPerson} from './life';
export function bikeWithRider(color='#b91c1c'){const v=buildBike(color);const r=buildPerson({id:'rd',kind:'adult',color});const rg=r.rig,g=r.group;g.position.set(0,.38,.32);g.rotation.y=0;rg.hips.position.y=rg.hipY*.62;rg.body.rotation.x=-.18;rg.legs.forEach((l,i)=>{l.th.rotation.x=1.15;l.kn.rotation.x=-1.2;l.th.position.x=(i?1:-1)*.12;});rg.arms.forEach(a=>{a.sh.rotation.x=1.05;a.el.rotation.x=-.2;});v.group.add(g);v.rider=r;v.length=2.0;v.body=v.group;const tl=v.brake&&v.brake[0];if(tl&&tl.emissive){v.brakeMat={set opacity(x){tl.emissiveIntensity=x*3.2;},get opacity(){return 0;}};}return v;}
const G=9.81,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=x=>x*x*(3-2*x);
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const std=(col,r=.5,m=.1)=>new THREE.MeshStandardMaterial({color:col,roughness:r,metalness:m});
function dummy(col=0xe8b04a,sc=1){const g=new THREE.Group();const m=std(col,.6,.05);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.42,6,12),m);torso.position.set(0,.72,0);g.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.12,18,14),std(0xf0d8b0,.5));head.position.set(0,1.18,0);g.add(head);
  const th=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.42,4,8),m);th.position.set(0,.45,-.24);th.rotation.x=Math.PI/2;g.add(th);const sh=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.38,4,8),m);sh.position.set(0,.2,-.42);g.add(sh);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.userData={torso,head};g.scale.setScalar(sc);return g;}
function textPanel(w=300,h=360){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.renderOrder=30;s.userData={c,t};return s;}
export const makers3={
async lean(c){const {world,setText,label,values,mkCar}=c;let b;try{b=await bikeFromGLB('taxi');}catch(e){b=bikeWithRider('#b91c1c');}const lean=new THREE.Group(),yaw=new THREE.Group();lean.add(b.group);yaw.add(lean);world.add(yaw);const gl=label('',{w:430,h:64,fs:26});world.add(gl);let S;const scen=new THREE.Group();world.add(scen);const parked=[];
  const cols=['#9aa3ad','#b4232a','#1d3557','#e5e7eb','#2f5d3a'];
  async function buildScenery(R){scen.traverse(o=>{if(o.geometry)o.geometry.dispose();});scen.clear();
    const mk=(g,m)=>{const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.rotation.x=-Math.PI/2;return o;};
    const asph=new THREE.MeshStandardMaterial({color:0x2b2f36,roughness:.93,metalness:0});
    const road=mk(new THREE.RingGeometry(R-3.4,R+3.4,160,1),asph);road.position.y=.02;scen.add(road);
    const kerbM=new THREE.MeshStandardMaterial({color:0xb9bcc0,roughness:.8});
    for(const rr of[R-3.6,R+3.6]){const k=mk(new THREE.RingGeometry(rr-.2,rr+.2,160,1),kerbM);k.position.y=.05;scen.add(k);}
    const walk=mk(new THREE.RingGeometry(R+3.8,R+6.2,160,1),new THREE.MeshStandardMaterial({color:0x8d9096,roughness:.9}));walk.position.y=.045;scen.add(walk);
    const edgeM=new THREE.MeshBasicMaterial({color:0xf4f0dc,transparent:true,opacity:.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    for(const rr of[R-3,R+3]){const e=mk(new THREE.RingGeometry(rr-.07,rr+.07,160,1),edgeM);e.position.y=.03;scen.add(e);}
    const dash=new THREE.MeshBasicMaterial({color:0xf2c230,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    const nd=Math.round(2*Math.PI*R/4.5);const dg=new THREE.PlaneGeometry(.14,2.2);dg.rotateX(-Math.PI/2);const di=new THREE.InstancedMesh(dg,dash,nd),mt=new THREE.Matrix4(),q=new THREE.Quaternion(),e3=new THREE.Euler();
    for(let i=0;i<nd;i++){const a=i/nd*Math.PI*2;e3.set(0,-a,0);q.setFromEuler(e3);mt.compose(V3(Math.cos(a)*R,.032,Math.sin(a)*R),q,V3(1,1,1));di.setMatrixAt(i,mt);}scen.add(di);
    // grass island + outside
    const isl=mk(new THREE.CircleGeometry(R-3.8,96),new THREE.MeshStandardMaterial({color:0x4d7a3a,roughness:1}));isl.position.y=.03;scen.add(isl);
    const trunk=new THREE.MeshStandardMaterial({color:0x5a4030,roughness:1}),leaf=[0x2f6b34,0x3d7d3a,0x24592b].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}));
    function tree(x,z,h){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(.14,.22,h*.45,8),trunk);t.position.y=h*.22;t.castShadow=true;g.add(t);for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.IcosahedronGeometry(h*(.34-k*.06),1),leaf[(k+Math.floor(Math.abs(x+z)))%3]);c.position.set((k-1)*.25,h*(.55+k*.2),(k%2-.5)*.3);c.castShadow=true;g.add(c);}g.position.set(x,0,z);scen.add(g);}
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.2,r=Math.max(0,R-9-(i%3)*2);if(R>14)tree(Math.cos(a)*r*.7,Math.sin(a)*r*.7,4+(i%4)*.6);}
    for(let i=0;i<34;i++){const a=i/34*Math.PI*2+(i%2)*.06,r=R+8.5+(i%3)*3.2;tree(Math.cos(a)*r,Math.sin(a)*r,5+(i*7%5)*.7);}
    // buildings far out
    const bm=[0xc9c1b4,0xaab4c0,0xb8a79a,0x9aa5ad].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.85})),wm=new THREE.MeshStandardMaterial({color:0x2a3946,roughness:.25,metalness:.5});
    for(let i=0;i<16;i++){const a=i/16*Math.PI*2+.1,r=R+27+(i%3)*5,w=9+(i*5%6),h=9+(i*11%8)*2.2,d=9;const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),bm[i%4]);b.position.y=h/2;b.castShadow=true;g.add(b);for(let f=1;f*3<h;f++){const wn=new THREE.Mesh(new THREE.BoxGeometry(w*.8,1.2,.1),wm);wn.position.set(0,f*3,d/2+.02);g.add(wn);}g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.rotation.y=-a+Math.PI/2;scen.add(g);}
    // lamp posts
    const pm=new THREE.MeshStandardMaterial({color:0x3a3f45,metalness:.6,roughness:.5});
    for(let i=0;i<14;i++){const a=i/14*Math.PI*2+.15,r=R+5.4;const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,6,8),pm);p.position.y=3;g.add(p);const arm=new THREE.Mesh(new THREE.BoxGeometry(1.4,.08,.08),pm);arm.position.set(-.7,6,0);g.add(arm);const lp=new THREE.Mesh(new THREE.BoxGeometry(.5,.1,.22),new THREE.MeshBasicMaterial({color:0xfff2c8}));lp.position.set(-1.35,5.95,0);g.add(lp);g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.rotation.y=-a;scen.add(g);}
    // parked cars on the outer verge
    const spots=[.5,1.9,2.6,3.9,5.2];
    for(let i=0;i<spots.length;i++){try{const k=await mkCar(cols[i%cols.length],i%2?'suv':'sedan');const a=spots[i],r=R+4.9;k.group.position.set(Math.cos(a)*r,0,Math.sin(a)*r);k.group.rotation.y=Math.atan2(Math.sin(a),-Math.cos(a))+(i%2?Math.PI:0);scen.add(k.group);}catch(e){}}
  }
  let built=0;
  return{start(){const sp=clamp(values.speed||50,10,120)/3.6,R=clamp(values.radius||35,12,38);if(built!==R){built=R;buildScenery(R);}S={t:0,v:sp,R,th:0,a:Math.atan(sp*sp/(G*R)),la:0,cr:null};},
  step(dt){const s=S;s.t+=dt;const LIM=Math.atan(1.05);let x,z,tx,tz,ox,oz,yw,done;
    if(!s.cr){s.th+=s.v/s.R*dt;ox=Math.cos(s.th);oz=Math.sin(s.th);x=ox*s.R;z=oz*s.R;tx=-oz;tz=ox;yw=Math.atan2(-tx,-tz)+Math.PI;s.la=s.a*sm(clamp(s.t/1.5,0,1));if(s.a>LIM&&s.la>=LIM){s.cr={t:0,x,z,tx,tz,ox,oz,yw,la:s.la,vs:s.v,spin:(Math.random()<.5?-1:1)*.9};}}
    if(s.cr){const c=s.cr;c.t+=dt;c.vs=Math.max(0,c.vs-6.2*dt);c.x+=c.tx*c.vs*dt;c.z+=c.tz*c.vs*dt;x=c.x;z=c.z;tx=c.tx;tz=c.tz;ox=c.ox;oz=c.oz;s.la=lerp(c.la,1.5,sm(clamp(c.t/.45,0,1)));yw=c.yw+c.spin*(1-Math.exp(-c.t*1.6));done=c.t>(c.vs<=0?3.2:9)||s.t>20;}
    yaw.position.set(x,0,z);yaw.rotation.y=yw;lean.rotation.z=s.la;if(s.cr)lean.position.y=0;
    if(!s.cr)done=s.t>14;
    const ca=.2+.6*(.5+.5*Math.sin(s.t*.35)),cd=4.6;return{follow:V3(x+ox*cd*Math.cos(ca)-tx*cd*Math.sin(ca),1.15+.35*Math.sin(s.t*.35+1),z+oz*cd*Math.cos(ca)-tz*cd*Math.sin(ca)),look:V3(x+tx*.8,.85,z+tz*.8),fov:40,speed:s.v,dist:s.th*s.R,info:done?(s.cr?T('sc.3.17.2',[(s.v*3.6).toFixed(0),s.R.toFixed(0),(s.a*57.3).toFixed(0)]):T('sc.3.17.1',[(s.v*3.6).toFixed(0),s.R.toFixed(0),(s.a*57.3).toFixed(0)])):null,done};}};},
async engine(c){const {world,setText,label,values}=c;const g=new THREE.Group();world.add(g);const metal=std(0x8a929c,.3,.9),gold=std(0xc9a14a,.35,.9),glass=new THREE.MeshPhysicalMaterial({color:0xbad4e8,transparent:true,opacity:.18,roughness:.05,metalness:0,side:2,depthWrite:false});const pist=[],rods=[],glows=[];
  const crank=new THREE.Group();crank.position.y=.9;g.add(crank);const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,3.6,24),metal);shaft.rotation.z=Math.PI/2;crank.add(shaft);
  const fly=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,.14,48),std(0x383d45,.4,.9));fly.rotation.z=Math.PI/2;fly.position.x=2;crank.add(fly);for(let i=0;i<24;i++){const t=new THREE.Mesh(new THREE.BoxGeometry(.16,.06,.05),metal);const a=i/24*Math.PI*2;t.position.set(2,Math.cos(a)*.72,Math.sin(a)*.72);t.rotation.x=a;crank.add(t);}
  const ph=[0,Math.PI,Math.PI,0];const R=.34,Lr=1.05;
  for(let i=0;i<4;i++){const x=-1.35+i*.9;const cyl=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,1.35,32,1,true),glass);cyl.position.set(x,.9+1.0,0);g.add(cyl);const hd=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.12,32),std(0x4a5260,.4,.8));hd.position.set(x,.9+1.74,0);g.add(hd);
    const pm=new THREE.Mesh(new THREE.CylinderGeometry(.285,.285,.3,32),gold);pm.castShadow=true;g.add(pm);pist.push(pm);const rm=new THREE.Mesh(new THREE.BoxGeometry(.07,1,.05),metal);g.add(rm);rods.push(rm);const gm=new THREE.Mesh(new THREE.SphereGeometry(.26,16,12),new THREE.MeshBasicMaterial({color:0xff7a1a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));gm.position.set(x,.9+1.45,0);g.add(gm);glows.push(gm);
    const web=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.18,20),metal);web.rotation.z=Math.PI/2;web.position.x=x;crank.add(web);}
  const gl=label('',{w:460,h:64,fs:25});gl.position.set(0,4,0);world.add(gl);let S;
  return{start(){S={t:0,ph:0,rpm:clamp(values.rpm||2000,700,6500),load:clamp(values.load||50,0,100)};},
  step(dt){const s=S;s.t+=dt;const rev=s.rpm/60/45;s.ph+=rev*Math.PI*2*dt;crank.rotation.x=s.ph;for(let i=0;i<4;i++){const x=-1.35+i*.9,a=s.ph+[0,Math.PI,Math.PI,0][i],cy=Math.cos(a)*R,cz=Math.sin(a)*R,pyy=cy+Math.sqrt(Lr*Lr-cz*cz);const py=.9+pyy;pist[i].position.set(x,py,0);const cpy=.9+cy;rods[i].position.set(x,(cpy+py)/2,cz/2);rods[i].scale.y=Math.hypot(py-cpy,cz);rods[i].rotation.x=Math.atan2(cz,py-cpy);
      const stroke=((a%(Math.PI*4))+Math.PI*4)%(Math.PI*4);const pw=Math.max(0,Math.sin((a%(Math.PI*2))));glows[i].material.opacity=(Math.cos(a)>.85?1:Math.max(0,Math.cos(a)))*.9*(.25+s.load/100*.75)*(Math.sin(a*.5+i)>0?1:.3);glows[i].scale.setScalar(.7+s.load/100*.6);}
    const P=(s.rpm*(s.load/100)*.04);setText(gl,`${s.rpm.toFixed(0)} rpm · load ${s.load.toFixed(0)}% · ≈${P.toFixed(0)} kW (slowed 45×)`,'rgba(10,14,22,.85)');const a2=s.t*.12;
    return{follow:V3(Math.sin(a2)*7.2,3.4,Math.cos(a2)*7.2),look:V3(0,1.9,0),fov:40,speed:0,dist:0,info:T('sc.3.30.1',[s.rpm.toFixed(0),(s.rpm/60).toFixed(0)]),done:false};}};},
async gears(c){const {world,setText,label,values}=c;const g=new THREE.Group();world.add(g);const mkGear=(r,n,col)=>{const gr=new THREE.Group();const d=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.38,48),std(col,.3,.9));d.rotation.x=Math.PI/2;gr.add(d);for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const t=new THREE.Mesh(new THREE.BoxGeometry(Math.PI*2*r/n*.45,.2,.38),std(col,.3,.9));t.position.set(Math.cos(a)*(r+.09),Math.sin(a)*(r+.09),0);t.rotation.z=a+Math.PI/2;gr.add(t);}gr.traverse(o=>o.castShadow=true);return gr;};
  const RAT=[0,3.6,2.2,1.5,1.1,.85,.7],gl=label('',{w:520,h:64,fs:24});gl.position.set(0,3.4,0);world.add(gl);const tire=new THREE.Mesh(new THREE.TorusGeometry(.7,.28,18,40),std(0x1a1a1d,.9,0));const rim=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.3,6),std(0xb0b8c0,.3,.9));rim.rotation.x=Math.PI/2;const wheel=new THREE.Group();wheel.add(tire,rim);wheel.position.set(4.4,.8,0);g.add(wheel);let gIn,gOut,S,r2=1;
  function rebuild(gear){if(gIn)g.remove(gIn);if(gOut)g.remove(gOut);const ratio=RAT[gear]||1;r2=ratio;gIn=mkGear(.9,18,0xc9a14a);gIn.position.set(-1.2,1.1,0);const n2=Math.round(18*ratio);gOut=mkGear(.9*ratio,n2,0x8aa0b8);gOut.position.set(-1.2+.9+.9*ratio+.1,1.1,0);g.add(gIn,gOut);S.n2=n2;wheel.position.x=gOut.position.x+2.6;const ax=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,2.6,12),std(0x666b72,.4,.9));ax.rotation.z=Math.PI/2;ax.position.set(gOut.position.x+1.3,1.1,0);g.add(ax);}
  return{start(){S={t:0,ph:0,gear:clamp(Math.round(values.gear||3),1,6),sp:clamp(values.speed||50,5,160)};rebuild(S.gear);},
  step(dt){const s=S;s.t+=dt;if(Math.round(values.gear||3)!==s.gear||(values.speed||50)!==s.sp){s.gear=clamp(Math.round(values.gear||3),1,6);s.sp=clamp(values.speed||50,5,160);rebuild(s.gear);}
    const ratio=RAT[s.gear],wr=s.sp/3.6/.31/(Math.PI*2)*60,erpm=wr*ratio*3.9;const spin=(erpm/60)/40*Math.PI*2;s.ph+=spin*dt;gIn.rotation.z=s.ph;gOut.rotation.z=-s.ph/ratio+Math.PI/18;wheel.rotation.z=-s.ph/ratio*.7;
    const torque=ratio*3.9;setText(gl,T('sc.3.37.1',[s.gear,ratio,erpm.toFixed(0),torque.toFixed(1)]),erpm>6200?'rgba(200,40,30,.92)':'rgba(10,14,22,.85)');const a=s.t*.1;
    return{follow:V3(1.6+Math.sin(a)*1.5,3.2,8.5),look:V3(1.8,1.2,0),fov:44,speed:s.sp/3.6,dist:0,info:T('sc.3.38.1',[s.gear,ratio]),done:false};}};},
};
