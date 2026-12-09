import * as THREE from 'three';
import {SUBS,FOCUS} from './carsim_data';
// Full-car explorer: procedural car, 15 systems, views, focus/sub-part zoom and a running driving simulation.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sat=x=>clamp(x,0,1),sm=x=>{x=sat(x);return x*x*(3-2*x);};
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,PI=Math.PI;
const SYS=['engine','radiator','battery','clutch','gearbox','driveshaft','differential','brakes','abs','suspension','steering','airbags','exhaust','fuel','tyres'];
const EXP={engine:[1.6,4,0],radiator:[4.2,.8,0],battery:[1.2,4.2,-3],clutch:[.6,3.6,0],gearbox:[-.8,3.3,0],driveshaft:[-1.6,2.6,0],differential:[-3.6,1.9,0],brakes:[0,1.6,0],abs:[1.2,4.6,-2.2],suspension:[0,0,0],steering:[1.4,2.6,2.8],airbags:[1.2,3.8,1.6],exhaust:[0,-1.7,-3.6],fuel:[-2.6,-1.5,0],tyres:[0,0,0]};
const EXS=1.35;Object.keys(EXP).forEach(k=>{EXP[k]=EXP[k].map(v=>v*EXS);});
const EXZ={brakes:1.2,suspension:.5,abs:1.7,tyres:2.6};
const WH=[{x:2.7,z:-1.6,f:1,s:-1},{x:2.7,z:1.6,f:1,s:1},{x:-2.7,z:-1.6,f:0,s:-1},{x:-2.7,z:1.6,f:0,s:1}];
const GEARS=[3.5,2.25,1.5,1.0,.75],FINAL=3.7,RW=.325;
const comp=(w,k=.12)=>{const a=Math.abs(w);return Math.sign(w)*(Math.min(a,8)+Math.max(0,a-8)*k);};
const gearGeo=(r,Z,w,axis='x',th=.05)=>{const sh=new THREE.Shape(),p=TAU/Z;let f=true;const pt=(a,q)=>{const x=Math.cos(a)*q,y=Math.sin(a)*q;if(f){sh.moveTo(x,y);f=false;}else sh.lineTo(x,y);};
  for(let k=0;k<Z;k++){const a=k*p;pt(a-.5*p,r-th);pt(a-.3*p,r-th);pt(a-.16*p,r+.01);pt(a+.16*p,r+.01);pt(a+.3*p,r-th);}sh.closePath();
  const g=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:false,curveSegments:4});g.translate(0,0,-w/2);if(axis==='x')g.rotateY(PI/2);return g;};
const cylX=(r,l,s=28)=>{const g=new THREE.CylinderGeometry(r,r,l,s);g.rotateZ(-PI/2);return g;};
const cylZ=(r,l,s=28)=>{const g=new THREE.CylinderGeometry(r,r,l,s);g.rotateX(PI/2);return g;};
const hull=pts=>{pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
  for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}
  for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}lo.pop();up.pop();return lo.concat(up);};

export const makers8={
carsim:async c=>{
  const {world,scene,renderer,values,label}=c;
  if(renderer)renderer.localClippingEnabled=true;
  const clip=new THREE.Plane(new THREE.Vector3(0,0,1),0);
  const reg={},ups=[];let cutOn=null;
  const mat=(sys,o={})=>{const tr=o.op!==undefined&&o.op<1;const m=new THREE.MeshPhysicalMaterial({color:o.c??0x9aa3ad,metalness:o.m??.85,roughness:o.r??.4,clearcoat:o.cc??0,clearcoatRoughness:.15,envMapIntensity:1.25,side:o.ds?THREE.DoubleSide:THREE.FrontSide,transparent:tr,opacity:o.op??1,emissive:o.e??0,emissiveIntensity:o.ei??0,depthWrite:!tr});
    (reg[sys]=reg[sys]||[]).push({m,b:o.op??1,e:o.e??0,ei:o.ei??0,ds:!!o.ds});return m;};
  const pals={};const P=sys=>pals[sys]||(pals[sys]={steel:mat(sys,{c:0xaab1ba,r:.3}),dark:mat(sys,{c:0x4c535c,r:.4}),black:mat(sys,{c:0x14161a,m:.4,r:.6}),rubber:mat(sys,{c:0x111214,m:0,r:.9}),
    red:mat(sys,{c:0xd8352a,m:.5,r:.35,cc:.6}),blue:mat(sys,{c:0x2f6fd0,m:.6,r:.35,cc:.5}),brass:mat(sys,{c:0xc9a14a,m:1,r:.25}),alu:mat(sys,{c:0xc9ced4,m:.9,r:.28}),
    case:mat(sys,{c:0x77808a,m:.85,r:.45,ds:true}),orange:mat(sys,{c:0xff9a2e,m:.4,r:.4,e:0x331800,ei:.3}),green:mat(sys,{c:0x39b36a,m:.4,r:.4}),white:mat(sys,{c:0xe8ecf2,m:.1,r:.6}),
    fluid:mat(sys,{c:0xd9a441,m:0,r:.15,op:.55}),glass:mat(sys,{c:0x9fc4e8,m:0,r:.05,op:.3,ds:true})});
  world.children.forEach(o=>{if(o.geometry&&o.geometry.type==='RingGeometry'&&o.geometry.parameters.innerRadius<4.5)o.visible=false;});
  const root=new THREE.Group();world.add(root);
  const sprung=new THREE.Group();root.add(sprung);
  const G={};SYS.forEach(id=>{const g=new THREE.Group();g.userData.sys=id;sprung.add(g);G[id]=g;});
  const tag=(g,id)=>g.traverse(o=>{if(o.isMesh)o.userData.sys=id;});
  const add=(par,geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o;};
  const sub=(par,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);par.add(g);return g;};
  const seg=(par,m,r=.03,s=10)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,s),m);o.castShadow=true;par.add(o);o.set=(A,B)=>{const d=V3(B[0]-A[0],B[1]-A[1],B[2]-A[2]),L=Math.max(1e-4,d.length());o.position.set((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2);o.scale.set(1,L,1);o.quaternion.setFromUnitVectors(V3(0,1,0),d.multiplyScalar(1/L));};return o;};
  const tube=(par,pts,r,m,seg_=48)=>{const cv=new THREE.CatmullRomCurve3(pts.map(p=>V3(...p)));const o=new THREE.Mesh(new THREE.TubeGeometry(cv,seg_,r,8,false),m);par.add(o);o.curve=cv;return o;};
  // flowing particles along a curve
  const flows=[];
  const flow=(sys,par,curve,n,col,size=.07)=>{const pos=new Float32Array(n*3),u=new Float32Array(n).map((_,i)=>i/n);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const m=new THREE.PointsMaterial({color:col,size,transparent:true,opacity:.9,depthWrite:false,sizeAttenuation:true,blending:THREE.AdditiveBlending});(reg[sys]=reg[sys]||[]).push({m,b:.9,e:0,ei:0,pts:true});
    const pt=new THREE.Points(g,m);pt.frustumCulled=false;par.add(pt);const f={pt,u,curve,pos,n,m,speed:0};flows.push(f);return f;};
  const tmp=V3();
  const stepFlows=dt=>flows.forEach(f=>{const vis=f.speed>.001;f.pt.visible=vis;if(!vis)return;for(let i=0;i<f.n;i++){f.u[i]=(f.u[i]+f.speed*dt)%1;f.curve.getPoint(f.u[i],tmp);f.pos[i*3]=tmp.x;f.pos[i*3+1]=tmp.y;f.pos[i*3+2]=tmp.z;}f.pt.geometry.attributes.position.needsUpdate=true;});
  // ---------------------------------------------------------------- state
  const S={v:0,rpm:0,gear:1,thr:0,brk:0,str:0,eng:0,crank:0,fuel:.72,temp:25,volt:12.5,abs:false,fan:false,dist:0,shiftT:0,clutch:1,heat:[0,0,0,0],th:0,lat:0,acc:0,zb:[0,0,0,0],zv:[0,0,0,0],zr:[0,0,0,0],oil:0,
    wsp:[0,0,0,0],sA:0,deploy:-1,crashK:values.crash||0,crashT:0,t:0,demoT:0,pitch:0,roll:0,heave:0,pumpS:0,inj:0,ign:0,thv:0};
  const V=new Proxy(values,{get:(t,k)=>(S.ov&&Object.prototype.hasOwnProperty.call(S.ov,k))?S.ov[k]:t[k]});
  const keys={};const kd=e=>{keys[e.code]=1;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&e.target===document.body)e.preventDefault();},ku=e=>{keys[e.code]=0;};
  window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);
  let bumps=[{x:30,h:.22,w:1.3},{x:75,h:-.2,w:1.1}];
  const roadH=x=>{let h=0;bumps.forEach(b=>{const d=(x-b.x)/b.w;if(Math.abs(d)<1)h+=b.h*.5*(1+Math.cos(PI*d));});return h;};
  // ---------------------------------------------------------------- cinematic tour
  const TOURSYS=['engine','radiator','exhaust','fuel','clutch','gearbox','driveshaft','differential','brakes','abs','suspension','steering','tyres','battery','airbags'];
  const TN={engine:'Engine',radiator:'Cooling',battery:'Battery and charging',clutch:'Clutch',gearbox:'Gearbox',driveshaft:'Propeller shaft',differential:'Differential',brakes:'Brakes',abs:'ABS and ESC',suspension:'Suspension',steering:'Steering',airbags:'Airbags and belts',exhaust:'Exhaust',fuel:'Fuel system',tyres:'Wheels and tyres'};
  const T={on:false,t:0,skip:values.tourSkip||0,segs:[],starts:[],total:0,seg:-1,fired:false};
  const buildTour=()=>{T.segs=[{p:'drive',d:9},{p:'explode',d:3.5},...TOURSYS.map(id=>({p:'sys',id,d:7})),{p:'rebuild',d:4.5},{p:'hero',d:8}];let a=0;T.starts=T.segs.map(g=>{const x=a;a+=g.d;return x;});T.total=a;};
  const tourStep=dt=>{const want=(values.tour||'off')==='on';
    if(want&&!T.on){T.on=true;T.t=0;T.seg=-1;T.skip=values.tourSkip||0;buildTour();S.v=0;S.eng=0;S.rpm=0;S.gear=1;S.deploy=-1;S.crashT=0;S.temp=25;S.fuel=Math.max(S.fuel,.6);}
    if(!want&&T.on){T.on=false;}
    if(!T.on){S.ov=null;S.tour=null;return;}
    const idx=()=>{let k=0;for(let j=0;j<T.starts.length;j++)if(T.t>=T.starts[j])k=j;return k;};
    if((values.tourSkip||0)!==T.skip){T.skip=values.tourSkip||0;const k=idx();if(k<T.segs.length-1)T.t=T.starts[k+1]+.001;}
    T.t+=dt;
    if(T.t>=T.total){T.on=false;S.ov=null;S.tour=null;window.dispatchEvent(new CustomEvent('cartourend'));return;}
    let k=idx();const sg=T.segs[k];let lt=T.t-T.starts[k];
    if(sg.p==='drive'&&lt>3&&S.v>2.5){T.t=T.starts[1]+.001;k=1;lt=.001;}
    const g2=T.segs[k];if(k!==T.seg){T.seg=k;T.fired=false;}
    const o={view:'exploded',sel:'all',sub:'',cam:'orbit',mode:'drive',thr:0,brk:0,steer:0,ign:'on',cine:'off',expl:100,labels:'on',zoom:100,bumps:'on'};let title='',subName='';
    if(g2.p==='drive'){o.view='assembled';o.ign=lt>.5?'on':'off';o.thr=lt>1.8?65:0;title='A normal car starts and drives away';}
    else if(g2.p==='explode'){o.thr=50;title='Taking the car apart while it runs';}
    else if(g2.p==='sys'){const id=g2.id,subs=SUBS[id]||[];o.thr=45;title=TN[id];
      if(lt>1.0){o.sel=id;}
      if(lt>2.6&&subs[0]){o.sub=subs[0].id;}if(lt>4.8&&subs[1]){o.sub=subs[1].id;}
      const sb=subs.find(x=>x.id===o.sub);subName=sb?sb.name:'';
      if(id==='engine'||id==='gearbox'||id==='clutch')o.thr=Math.round(clamp(55+38*Math.sin(lt*1.5),20,95));
      if(id==='steering'||id==='differential'||id==='tyres')o.steer=Math.round(70*Math.sin(lt*1.1));
      if(id==='brakes'||id==='abs'){if(lt>3.2&&lt<5)o.brk=100;if(lt>3.2&&lt<5)o.thr=0;}
      if(id==='suspension'&&lt>.8&&!T.fired){T.fired=true;bumps[0].x=18;bumps[1].x=42;}
      if(id==='airbags'&&lt>3&&!T.fired){T.fired=true;S.deploy=0;}}
    else if(g2.p==='rebuild'){o.view='assembled';o.brk=30;title='Putting it all back together';}
    else{o.view='assembled';o.cam='hero';o.brk=60;title='The finished car';}
    S.ov=o;S.tour={phase:g2.p,id:g2.id||'',title,sub:subName,subId:o.sub,i:g2.p==='sys'?TOURSYS.indexOf(g2.id)+1:0,n:TOURSYS.length,p:T.t/T.total,lt,d:g2.d};};
  // ---------------------------------------------------------------- shell (body, glass, interior)
  const shell=new THREE.Group();sprung.add(shell);
  const paint=mat('shell',{c:0x123f86,m:.7,r:.22,cc:1,ds:true}),trim=mat('shell',{c:0x101214,m:.3,r:.5,ds:true}),gl=mat('shell',{c:0x0c1824,m:.6,r:.02,op:.7,ds:true}),chrome=mat('shell',{c:0xdfe3e8,m:1,r:.15}),
    seatM=mat('shell',{c:0x2a2623,m:0,r:.85}),dashM=mat('shell',{c:0x23262b,m:.2,r:.6}),lamp=mat('shell',{c:0xfff6d8,m:0,r:.1,e:0xfff2c0,ei:.6}),tail=mat('shell',{c:0xaa1111,m:0,r:.2,e:0xff1010,ei:.5});
  // ---- body: lofted cross-sections (smooth surface, real wheel arches, tumblehome greenhouse)
  const acx=[2.7,-2.7],AR=.8,SILL=.55;
  const interp=(pts,x)=>{if(x>=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++){if(x>=pts[i][0]){const t=(x-pts[i][0])/(pts[i-1][0]-pts[i][0]);return pts[i][1]+(pts[i-1][1]-pts[i][1])*t;}}return pts[pts.length-1][1];};
  const YT=[[4.64,1.15],[4.55,1.4],[4.3,1.66],[3.4,1.9],[2.4,2.03],[1.7,2.06],[-2.9,2.04],[-3.5,2.06],[-4.2,2.02],[-4.55,1.85],[-4.64,1.5]];
  const sm3=(arr,n=4)=>{for(let k=0;k<n;k++)for(let i=1;i<arr.length-1;i++)arr[i]=(arr[i-1]+arr[i]*2+arr[i+1])/4;return arr;};
  const HW=x=>{let b=0;acx.forEach(c=>{b=Math.max(b,sm(1-Math.abs(x-c)/1.35));});let h=1.76+.07*b;if(x>4.0)h*=1-.3*Math.pow(sat((x-4.0)/.64),2);if(x<-4.0)h*=1-.26*Math.pow(sat((-4.0-x)/.64),2);return h;};
  const secRing=(hw,yb,yt,rb,rt,n=6)=>{const pts=[],R=(cz,cy,r,a0,a1)=>{for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;pts.push([cz+Math.cos(a)*r,cy+Math.sin(a)*r]);}};rb=Math.min(rb,(yt-yb)/2-.01,hw-.05);rt=Math.min(rt,(yt-yb)/2-.01,hw-.05);
    R(hw-rb,yb+rb,rb,-PI/2,0);R(hw-rt,yt-rt,rt,0,PI/2);R(-hw+rt,yt-rt,rt,PI/2,PI);R(-hw+rb,yb+rb,rb,PI,PI*1.5);return pts;};
  const loft=(sts,fn,mm)=>{const pos=[],idx=[];let N=0;sts.forEach(st=>{const r=fn(st);N=r.length;r.forEach(p=>pos.push(st.x,p[1],p[0]));});
    for(let i=0;i<sts.length-1;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N,c=(i+1)*N+j,d=(i+1)*N+(j+1)%N;idx.push(a,c,b,b,c,d);}
    [0,sts.length-1].forEach(si=>{let cy=0,cz=0;for(let j=0;j<N;j++){cy+=pos[(si*N+j)*3+1];cz+=pos[(si*N+j)*3+2];}const ci=pos.length/3;pos.push(sts[si].x,cy/N,cz/N);for(let j=0;j<N;j++)idx.push(ci,si*N+j,si*N+(j+1)%N);});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mm);m.castShadow=true;shell.add(m);return m;};
  const XS=[];for(let x=-4.64;x<=4.641;x+=.05)XS.push(+x.toFixed(3));
  const ytA=sm3(XS.map(x=>interp(YT,x)),3);const STB=XS.map((x,i)=>{let yb=SILL;if(x>4.0)yb=.5;if(x<-4.0)yb=.52;acx.forEach(c=>{const d=x-c;if(Math.abs(d)<AR)yb=Math.max(yb,.65+Math.sqrt(AR*AR-d*d));});return{x,yb,yt:ytA[i],hw:HW(x)};});
  loft(STB,s=>secRing(s.hw,s.yb,s.yt,.2,.42),paint);
  const yG=[[1.7,2.02],[1.35,2.4],[.8,2.86],[.35,2.95],[-1.55,2.95],[-2.0,2.82],[-2.6,2.42],[-2.95,2.06]],GX=[];for(let x=-2.95;x<=1.701;x+=.05)GX.push(+x.toFixed(3));
  const GH=x=>{const t=sat((interp(yG,x)-2.02)/.93);return 1.64+(1.24-1.64)*Math.pow(t,.7);};
  loft(GX.map(x=>({x,yt:interp(yG,x)})),s=>{const hb=1.64,y0=2.0,h=GH(s.x),yt=Math.max(s.yt,2.03);return[[h,yt-.1],[h-.1,yt-.02],[h-.3,yt],[-h+.3,yt],[-h+.1,yt-.02],[-h,yt-.1],[-hb,y0],[hb,y0]];},gl);
  add(shell,new THREE.BoxGeometry(2.0,.09,2.3),paint,-.6,2.915,0);
  [-1,1].forEach(z=>{const pm=(A,B,r=.065,m=trim)=>{const o=seg(shell,m,r);o.set([A[0],A[1],z*A[2]],[B[0],B[1],z*B[2]]);};
    pm([1.7,2.03,GH(1.7)],[.8,interp(yG,.8)-.04,GH(.8)-.02]);pm([-.22,2.03,GH(-.22)],[-.22,interp(yG,-.22)-.04,GH(-.22)-.02],.05);pm([-1.85,interp(yG,-1.85)-.04,GH(-1.85)-.02],[-2.9,2.06,GH(-2.9)],.11,paint);pm([1.7,2.04,GH(1.7)+.01],[-2.9,2.05,GH(-2.9)+.01],.03,chrome);
    [1.45,-.55,-2.45].forEach(x=>add(shell,new THREE.BoxGeometry(.025,.95,.025),trim,x,1.5,z*(HW(x)+.004)));add(shell,new THREE.BoxGeometry(7.6,.025,.025),trim,-.4,1.02,z*1.775);
    [-.05,-1.95].forEach(x=>add(shell,new THREE.BoxGeometry(.34,.045,.03),chrome,x,1.82,z*(HW(x)+.012)));add(shell,new THREE.BoxGeometry(8.4,.035,.03),chrome,0,.6,z*1.84);
    add(shell,new THREE.BoxGeometry(.9,.03,.05),trim,0,.58,z*1.83);
    const mir=sub(shell,1.5,2.12,z*1.8);add(mir,new THREE.BoxGeometry(.3,.15,.2),paint,0,0,z*.1);add(mir,new THREE.BoxGeometry(.04,.12,.18),trim,-.14,0,z*.1);{const st=seg(shell,trim,.03);st.set([1.66,2.04,z*(GH(1.66)+.02)],[1.52,2.1,z*1.8]);}
    acx.forEach(cx=>{const lp=add(shell,new THREE.TorusGeometry(AR+.025,.035,6,28,PI),trim,cx,.65,z*(HW(cx)-.01));const wl=add(shell,new THREE.CircleGeometry(AR,28,0,PI),mat('shell',{c:0x050607,m:0,r:1,ds:true}),cx,.65,z*(HW(cx)-.5));});
    // headlight and tail lamp (on the front/rear faces)
    add(shell,new THREE.BoxGeometry(.06,.2,.62),mat('shell',{c:0x0a0c10,m:.8,r:.1,cc:1}),4.62,1.0,z*.95);add(shell,new THREE.BoxGeometry(.07,.05,.55),lamp,4.65,1.04,z*.95);add(shell,new THREE.BoxGeometry(.07,.04,.3),mat('shell',{c:0xffc24a,m:.2,r:.3,e:0xff9a00,ei:.5}),4.65,.93,z*1.12);
    add(shell,new THREE.BoxGeometry(.07,.2,.7),mat('shell',{c:0x8a1010,m:.2,r:.15,e:0xff1010,ei:.45,cc:1}),-4.64,1.45,z*.98);
    add(shell,new THREE.CylinderGeometry(.09,.1,.28,16),chrome,-4.62,.56,z*.95).rotation.z=PI/2;add(shell,new THREE.CylinderGeometry(.045,.045,.02,12),mat('shell',{c:0x050505,m:0,r:1}),-4.76,.56,z*.95).rotation.z=PI/2;
    add(shell,new THREE.BoxGeometry(.12,.1,.3),mat('shell',{c:0xffc24a,m:.2,r:.3,e:0xff9a00,ei:.5}),4.52,.86,z*1.45);});
  add(shell,new THREE.BoxGeometry(.06,.07,1.1),tail,-4.65,1.45,0);add(shell,new THREE.BoxGeometry(.5,.14,2.4),trim,-4.4,.5,0);
  add(shell,new THREE.BoxGeometry(.08,.4,1.0),mat('shell',{c:0x07080a,m:.5,r:.4}),4.6,.93,0);add(shell,new THREE.BoxGeometry(.04,.46,1.1),chrome,4.58,.93,0);
  for(let i=0;i<5;i++)add(shell,new THREE.BoxGeometry(.05,.015,1.0),chrome,4.64,.8+i*.08,0);
  add(shell,new THREE.BoxGeometry(.08,.2,1.7),mat('shell',{c:0x07080a,m:.5,r:.4}),4.6,.64,0);add(shell,new THREE.BoxGeometry(.2,.04,2.2),trim,4.56,.5,0);
  const pl=document.createElement('canvas');pl.width=256;pl.height=64;{const g=pl.getContext('2d');g.fillStyle='#f4f1e6';g.fillRect(0,0,256,64);g.strokeStyle='#222';g.lineWidth=4;g.strokeRect(2,2,252,60);g.fillStyle='#111';g.font='800 34px system-ui';g.textAlign='center';g.fillText('KL 01 iD 2026',128,45);}
  const plm=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(pl),roughness:.5});add(shell,new THREE.BoxGeometry(.02,.24,.9),plm,-4.66,.95,0);
  // interior
  const seat=(x,z)=>{add(shell,new THREE.BoxGeometry(.9,.22,.85),seatM,x,1.0,z);const b=add(shell,new THREE.BoxGeometry(.2,1.0,.85),seatM,x-.5,1.5,z);b.rotation.z=.18;add(shell,new THREE.BoxGeometry(.18,.3,.5),seatM,x-.68,2.1,z).rotation.z=.18;};
  seat(.0,.78);seat(.0,-.78);add(shell,new THREE.BoxGeometry(.8,.22,2.4),seatM,-1.7,1.0,0);add(shell,new THREE.BoxGeometry(.2,.9,2.4),seatM,-2.2,1.45,0).rotation.z=.15;
  add(shell,new THREE.BoxGeometry(.9,.55,3.0),dashM,1.3,1.7,0);add(shell,new THREE.BoxGeometry(2.2,.12,.22),dashM,.2,.9,0);add(shell,new THREE.BoxGeometry(2.2,.04,2.8),dashM,0,.7,0);
  add(shell,new THREE.BoxGeometry(.9,.35,.5),dashM,-.2,1.05,0);
  tag(shell,'shell');
  // --- road
  const road=new THREE.Mesh(new THREE.PlaneGeometry(260,18),new THREE.MeshStandardMaterial({color:0x2b2e35,roughness:.95,metalness:0}));road.rotation.x=-PI/2;road.position.y=.01;road.receiveShadow=true;world.add(road);
  const dm=new THREE.MeshStandardMaterial({color:0xe9e3cf,roughness:.8}),dashes=[];for(let i=0;i<24;i++)for(const z of[-6,6]){const d=new THREE.Mesh(new THREE.BoxGeometry(3,.02,.22),dm);d.position.set(0,.03,z);world.add(d);dashes.push(d);}
  const edge=new THREE.MeshStandardMaterial({color:0xe9e3cf,roughness:.8});[-8.7,8.7].forEach(z=>{const e=new THREE.Mesh(new THREE.BoxGeometry(260,.02,.2),edge);e.position.set(0,.03,z);world.add(e);});
  // --- world scenery (sky, hills, meadow, trees, clouds)
  const WLD=new THREE.Group();world.add(WLD);
  const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
  const skyT=cv(8,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2f6fb8');g.addColorStop(.45,'#6fb0e6');g.addColorStop(.72,'#bfe0f4');g.addColorStop(.86,'#f6e6c8');g.addColorStop(1,'#d9ecd0');x.fillStyle=g;x.fillRect(0,0,w,h);});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1500,32,24),new THREE.MeshBasicMaterial({map:skyT,side:THREE.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-10;WLD.add(dome);
  const sunT=cv(256,256,(x,w,h)=>{const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,250,225,1)');g.addColorStop(.12,'rgba(255,244,200,.95)');g.addColorStop(.3,'rgba(255,230,170,.35)');g.addColorStop(1,'rgba(255,230,170,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
  const sunS=new THREE.Sprite(new THREE.SpriteMaterial({map:sunT,transparent:true,depthWrite:false,fog:false}));sunS.scale.set(380,380,1);sunS.position.set(-900,430,-700);WLD.add(sunS);
  const cloudT=cv(256,128,(x,w,h)=>{for(let i=0;i<14;i++){const cx=40+Math.random()*176,cy=50+Math.random()*30,r=18+Math.random()*26;const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);}});
  const clouds=[];for(let i=0;i<16;i++){const c=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudT,transparent:true,opacity:.85,depthWrite:false,fog:false}));const a=Math.random()*TAU,d=500+Math.random()*500;c.position.set(Math.cos(a)*d,150+Math.random()*160,Math.sin(a)*d);c.scale.set(260+Math.random()*240,130+Math.random()*90,1);WLD.add(c);clouds.push(c);}
  const gT=cv(256,256,(x,w,h)=>{x.fillStyle='#5f8f45';x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){x.fillStyle=`hsla(${85+Math.random()*30},${35+Math.random()*25}%,${28+Math.random()*22}%,.55)`;x.fillRect(Math.random()*w,Math.random()*h,2,2+Math.random()*3);}});gT.wrapS=gT.wrapT=THREE.RepeatWrapping;gT.repeat.set(120,120);gT.anisotropy=8;
  const grass=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.MeshStandardMaterial({map:gT,roughness:1,metalness:0,envMapIntensity:.2,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2}));grass.rotation.x=-PI/2;grass.position.y=-.012;grass.receiveShadow=true;WLD.add(grass);
  const shoulder=new THREE.Mesh(new THREE.PlaneGeometry(260,23),new THREE.MeshStandardMaterial({color:0x8a8576,roughness:1}));shoulder.rotation.x=-PI/2;shoulder.position.y=.004;shoulder.receiveShadow=true;WLD.add(shoulder);
  const hillM=[0x5d7f9c,0x6f8fa8,0x4f7a5a].map(c=>new THREE.MeshLambertMaterial({color:c,flatShading:true}));
  for(let i=0;i<30;i++){const a=(i/30)*TAU+Math.random()*.2,d=420+Math.random()*260,h=60+Math.random()*130,r=90+Math.random()*120;const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7+((Math.random()*3)|0)),hillM[i%3]);m.position.set(Math.cos(a)*d,h/2-4,Math.sin(a)*d);m.rotation.y=Math.random()*3;WLD.add(m);
    if(h>120){const sn=new THREE.Mesh(new THREE.ConeGeometry(r*.32,h*.28,8),new THREE.MeshLambertMaterial({color:0xf3f6fa,flatShading:true}));sn.position.set(m.position.x,h*.86-4,m.position.z);sn.scale.copy(new THREE.Vector3(1,1,1));WLD.add(sn);}}
  const NT=44,trunkI=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.26,2.2,6),new THREE.MeshStandardMaterial({color:0x5a3d28,roughness:1}),NT*2),leafI=new THREE.InstancedMesh(new THREE.ConeGeometry(1.5,4.2,8),new THREE.MeshStandardMaterial({color:0x2f7a3e,roughness:.9}),NT*2),leaf2=new THREE.InstancedMesh(new THREE.ConeGeometry(1.1,3.2,8),new THREE.MeshStandardMaterial({color:0x3b9150,roughness:.9}),NT*2);
  [trunkI,leafI,leaf2].forEach(o=>{o.castShadow=false;WLD.add(o);});
  const trees=[];for(let i=0;i<NT*2;i++){const side=i%2?1:-1;trees.push({x:(i>>1)*(240/NT),z:side*(13+Math.random()*26),sc:.8+Math.random()*.9});}
  const tm=new THREE.Matrix4(),tq=new THREE.Quaternion(),tp=new THREE.Vector3(),ts=new THREE.Vector3();
  const placeTrees=(off)=>{trees.forEach((t,i)=>{const x=((((t.x-off)%240)+240)%240)-120;ts.set(t.sc,t.sc,t.sc);tp.set(x,1.1*t.sc,t.z);tm.compose(tp,tq,ts);trunkI.setMatrixAt(i,tm);tp.set(x,(2.2+2.1)*t.sc,t.z);tm.compose(tp,tq,ts);leafI.setMatrixAt(i,tm);tp.set(x,(2.2+4.2)*t.sc,t.z);tm.compose(tp,tq,ts);leaf2.setMatrixAt(i,tm);});[trunkI,leafI,leaf2].forEach(o=>o.instanceMatrix.needsUpdate=true);};
  placeTrees(0);
  const flowers=new THREE.InstancedMesh(new THREE.SphereGeometry(.12,6,5),new THREE.MeshBasicMaterial({color:0xffffff}),160);const fc=new THREE.Color();for(let i=0;i<160;i++){tp.set((Math.random()-.5)*240,.12,(Math.random()<.5?-1:1)*(10+Math.random()*10));tm.compose(tp,tq,ts.set(1,1,1));flowers.setMatrixAt(i,tm);flowers.setColorAt(i,fc.setHSL([.0,.14,.62,.9][i%4],.8,.6));}WLD.add(flowers);
  let worldOn=null;const setWorld=on=>{if(on===worldOn)return;worldOn=on;WLD.visible=on;if(on){scene.background=new THREE.Color(0xbfe0f4);scene.fog=new THREE.Fog(0xcfe3ef,90,900);}else{scene.background=new THREE.Color(0x1b2433);scene.fog=new THREE.Fog(0x1b2433,30,90);}};
  const bumpMat=new THREE.MeshStandardMaterial({color:0xf2b705,roughness:.6}),potMat=new THREE.MeshStandardMaterial({color:0x07080a,roughness:1});
  const bm=bumps.map(b=>{let m;if(b.h>0){const g=new THREE.CylinderGeometry(1,1,16,28);g.rotateX(PI/2);m=new THREE.Mesh(g,bumpMat);m.scale.set(b.w,b.h*1.0,1);m.position.y=0;}
    else{m=new THREE.Mesh(new THREE.BoxGeometry(b.w*2,.03,8),potMat);m.position.y=.035;}world.add(m);return m;});
  c.ctxCleanup=()=>{window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);};
  // ================================================================ ENGINE
  const EV={};
  {const g=G.engine,p=P('engine'),CY=.7,CX=2.6,cxs=[0,1,2,3].map(i=>CX+(i-1.5)*.6),PH=[0,PI,PI,0],FIRE=[0,3*PI,PI,2*PI];
    const cm=mat('engine',{c:0x707880,m:.8,r:.5,ds:true}),cover=mat('engine',{c:0xc43a2c,m:.5,r:.35,cc:.5,ds:true}),flameM=mat('engine',{c:0xff8a2a,m:0,r:.4,e:0xff6a10,ei:0,op:.9});
    add(g,new THREE.BoxGeometry(2.55,.9,1.0),cm,CX,.95,0);add(g,new THREE.BoxGeometry(2.55,.3,1.04),cm,CX,1.55,0);add(g,new THREE.BoxGeometry(2.2,.1,.8),cover,CX,1.73,0);
    add(g,new THREE.BoxGeometry(1.5,.24,.9),p.dark,2.35,.4,0);add(g,cylZ(.2,.9),p.dark,1.8,.4,0);
    const pist=[],rods=[],flames=[],ivs=[],evs=[];
    for(let i=0;i<4;i++){const x=cxs[i];const pi=add(g,new THREE.CylinderGeometry(.2,.2,.2,20),p.alu,x,1.2,0);pist.push(pi);add(g,new THREE.TorusGeometry(.2,.01,6,20),p.dark,x,0,0).rotation.x=PI/2;
      rods.push(add(g,new THREE.BoxGeometry(.06,1,.1),p.steel,x,1,0));flames.push(add(g,new THREE.SphereGeometry(.17,14,10),flameM,x,1.5,0));
      add(g,cylX(.03,.1),p.dark,x,1.5,0);add(g,new THREE.CylinderGeometry(.035,.035,.22,8),p.alu,x,1.62,0);add(g,new THREE.BoxGeometry(.12,.1,.12),p.blue,x,1.72,0);
      [-1,1].forEach((sv,k)=>{const vv=add(g,new THREE.CylinderGeometry(.018,.018,.3,6),p.steel,x+sv*.13,1.5,k?.22:-.22);(k?ivs:evs).push(vv);add(g,new THREE.CylinderGeometry(.08,.08,.02,12),p.steel,x+sv*.13,1.36,k?.22:-.22);});}
    // crankshaft (rotating group)
    const cr=sub(g,0,CY,0);add(cr,cylX(.07,2.8),p.steel,CX,0,0);
    for(let i=0;i<4;i++){const th=sub(cr,cxs[i],0,0);th.rotation.x=PH[i];add(th,new THREE.BoxGeometry(.05,.42,.18),p.dark,-.1,.08,0);add(th,new THREE.BoxGeometry(.05,.42,.18),p.dark,.1,.08,0);add(th,cylX(.06,.2),p.steel,0,.15,0);}
    add(cr,cylX(.5,.12),p.dark,1.35,0,0);add(cr,cylX(.52,.05),p.steel,1.26,0,0);add(cr,new THREE.BoxGeometry(.16,.12,.1),p.orange,1.35,.46,0);
    add(cr,cylX(.27,.1),p.dark,3.78,0,0);add(cr,new THREE.BoxGeometry(.12,.1,.08),p.orange,3.78,.25,0);
    const cam=sub(g,0,1.62,0);add(cam,cylX(.04,2.4),p.steel,CX,0,0);for(let i=0;i<4;i++){const l=add(cam,new THREE.BoxGeometry(.1,.17,.07),p.red,cxs[i],.05,.0);}
    // intake and throttle
    const intake=mat('engine',{c:0x2a2f36,m:.5,r:.5});add(g,cylX(.14,2.2),intake,CX,1.62,.72);
    for(let i=0;i<4;i++)tube(g,[[cxs[i],1.62,.72],[cxs[i],1.7,.5],[cxs[i],1.55,.3]],.06,intake,12);
    add(g,cylX(.16,.35),intake,1.55,1.62,.72);const bf=add(g,new THREE.CylinderGeometry(.14,.14,.02,14),p.steel,1.55,1.62,.72);bf.rotation.z=PI/2;
    add(g,new THREE.BoxGeometry(.55,.3,.4),p.blue,2.4,1.55,1.12);tube(g,[[2.15,1.6,1.1],[1.8,1.64,1.0],[1.55,1.64,.88]],.09,intake,16);
    // fuel rail & injectors are in the fuel group; accelerator pedal
    const acc=sub(g,1.7,.62,1.12);add(acc,new THREE.BoxGeometry(.06,.5,.2),p.dark,0,.22,0);add(acc,new THREE.BoxGeometry(.1,.04,.18),p.rubber,0,.05,0);
    // belt
    const belt=mat('engine',{c:0x111111,m:0,r:.9});const cs=[[0,.7,.27],[-.72,1.0,.14],[.6,1.1,.19]],pts=[];cs.forEach(q=>{for(let a=0;a<TAU;a+=TAU/20)pts.push([q[0]+Math.cos(a)*(q[2]+.015),q[1]+Math.sin(a)*(q[2]+.015)]);});
    const h=hull(pts),bc=new THREE.CatmullRomCurve3(h.map(q=>V3(3.82,q[1],q[0])),true);g.add(new THREE.Mesh(new THREE.TubeGeometry(bc,80,.022,6,true),belt));
    add(g,cylX(.07,.4),p.dark,3.7,1.1,-.72);
    tag(g,'engine');
    EV.upd=(dt)=>{const th=S.th,run=S.eng===2;cr.rotation.x=-th;cam.rotation.x=-th*.5;
      for(let i=0;i<4;i++){const ph=th+PH[i],r=.15,l=.45,yp=r*Math.cos(ph)+Math.sqrt(l*l-r*r*Math.sin(ph)**2),pin=[CX,CY+r*Math.cos(ph),-r*Math.sin(ph)];
        // note crank rotates with -th about x so pin z = r*sin(-(th+ph)) ; use matching sign
        const ang=PH[i]-th;const py=r*Math.cos(ang),pz=r*Math.sin(ang);const yy=Math.sqrt(l*l-pz*pz)+py;
        pist[i].position.y=CY+yy+.0;const d=[0,yy-py,-pz];const L=Math.hypot(d[1],d[2]);rods[i].scale.y=L;rods[i].position.set(cxs[i],CY+py+d[1]/2,pz+d[2]/2);rods[i].rotation.x=Math.atan2(-d[2],d[1])*0+Math.atan2(d[2],d[1]);
        const psi=(((th-FIRE[i])%(4*PI))+4*PI)%(4*PI);const fl=run&&psi<.6*PI?Math.sin(psi/(.6*PI)*PI):0;flames[i].material.emissiveIntensity=fl*2.2;flames[i].scale.setScalar(.3+fl*.9);flames[i].visible=run&&fl>.02;
        const ex=psi>PI&&psi<2*PI?Math.sin(psi-PI):0,iv=psi>2*PI&&psi<3*PI?Math.sin(psi-2*PI):0;evs[i].position.y=1.5-ex*.07;ivs[i].position.y=1.5-iv*.07;}
      bf.rotation.x=(1-sat(S.thv))*PI/2;acc.rotation.z=-S.thv*.45;};
    ups.push(EV.upd);
  }
  // ================================================================ RADIATOR / COOLING
  {const g=G.radiator,p=P('radiator');const fin=document.createElement('canvas');fin.width=64;fin.height=64;const fc=fin.getContext('2d');fc.fillStyle='#2a2d32';fc.fillRect(0,0,64,64);fc.strokeStyle='#8b9199';fc.lineWidth=2;for(let i=0;i<64;i+=4){fc.beginPath();fc.moveTo(0,i);fc.lineTo(64,i);fc.stroke();}
    const ft=new THREE.CanvasTexture(fin);ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(3,3);const rm=mat('radiator',{c:0xffffff,m:.5,r:.5});rm.map=ft;
    add(g,new THREE.BoxGeometry(.2,1.0,1.7),rm,4.15,1.12,0);add(g,new THREE.BoxGeometry(.28,.16,1.76),p.dark,4.15,1.68,0);add(g,new THREE.BoxGeometry(.28,.16,1.76),p.dark,4.15,.56,0);
    const shr=add(g,new THREE.TorusGeometry(.46,.04,8,28),p.dark,3.95,1.1,0);shr.rotation.y=PI/2;add(g,new THREE.BoxGeometry(.06,.94,.96),mat('radiator',{c:0x181a1e,m:.2,r:.7,op:.35,ds:true}),3.98,1.1,0);
    const fan=sub(g,3.95,1.1,0);add(fan,cylX(.1,.1),p.dark,0,0,0);for(let k=0;k<7;k++){const b=sub(fan,0,0,0);b.rotation.x=k*TAU/7;const bl=add(b,new THREE.BoxGeometry(.03,.38,.14),p.black,0,.3,0);bl.rotation.y=.5;}
    const cool=mat('radiator',{c:0x57b9ff,m:0,r:.2,op:.55});
    const up=tube(g,[[4.1,1.6,.7],[3.9,1.75,.5],[3.6,1.72,.2],[3.5,1.62,0]],.075,p.rubber,24),lo=tube(g,[[4.1,.62,-.7],[3.9,.5,-.3],[3.75,.7,.35],[3.7,.95,.55]],.075,p.rubber,24);
    add(g,cylX(.2,.12),p.steel,3.7,1.1,.55);add(g,new THREE.CylinderGeometry(.2,.2,.16,16),mat('radiator',{c:0xeeeeee,m:.2,r:.4,op:.5}),3.8,1.62,-.9);
    const f1=flow('radiator',g,up.curve,10,0xff6a3a,.08),f2=flow('radiator',g,lo.curve,10,0x57b9ff,.08);
    const imp=sub(g,3.68,1.1,.55);for(let k=0;k<6;k++){const b=sub(imp,0,0,0);b.rotation.x=k*TAU/6;add(b,new THREE.BoxGeometry(.03,.14,.05),p.alu,0,.1,0);}
    const pul=add(g,cylX(.18,.1),p.dark,3.78,1.1,.55);const stripe=add(pul,new THREE.BoxGeometry(.11,.07,.06),p.orange,0,.15,0);
    tag(g,'radiator');
    const grille=null;
    G.radiator.userData.upd=(dt)=>{const run=S.eng===2;fan.rotation.x-=comp((S.fan?60:S.v*3.2)+(0),.5)*dt*1.0;imp.rotation.x-=comp(S.rpm*TAU/60*.4,.06)*dt;pul.rotation.x=-S.th*.6;
      const open=S.temp>82?1:.0;f1.speed=run?(.1+.5*open*Math.min(1,S.rpm/2500)):0;f2.speed=run?(.1+.5*open*Math.min(1,S.rpm/2500)):0;f1.m.color.setHSL(.04,.9,.55);f2.m.color.setHSL(.55,.8,.6);};
    ups.push(G.radiator.userData.upd);
  }
  // ================================================================ BATTERY / ELECTRICAL
  {const g=G.battery,p=P('battery');add(g,new THREE.BoxGeometry(.5,.45,.7),mat('battery',{c:0x1d2228,m:.3,r:.6}),3.1,1.25,-1.1);add(g,cylX(.04,.08),p.red,3.1,1.5,-.93);add(g,cylX(.04,.08),p.dark,3.1,1.5,-1.27);
    const alt=add(g,cylX(.24,.5),mat('battery',{c:0x8b929a,m:.85,r:.4,ds:true}),3.5,1.0,-.72);const rot=sub(g,3.5,1.0,-.72);add(rot,cylX(.15,.4),p.copper||p.brass,0,0,0);for(let k=0;k<6;k++){const b=add(rot,new THREE.BoxGeometry(.4,.06,.08),p.steel,0,.12,0);b.rotation.x=k*TAU/6;b.position.set(0,Math.cos(k*TAU/6)*.12,Math.sin(k*TAU/6)*.12);}
    const ap=add(g,cylX(.13,.1),p.dark,3.78,1.0,-.72);const ast=add(ap,new THREE.BoxGeometry(.11,.07,.05),p.orange,0,.1,0);
    const st=add(g,cylX(.17,.6),mat('battery',{c:0x5a6068,m:.8,r:.5}),1.55,.55,.55);add(g,cylX(.05,.2),p.steel,1.1,.55,.55);add(g,new THREE.CylinderGeometry(.1,.1,.2,12),p.dark,1.4,.8,.55);
    tube(g,[[3.1,1.5,-.93],[3.0,1.3,-.2],[2.4,.9,.4],[1.65,.75,.55]],.035,p.red,40);tube(g,[[3.1,1.5,-1.27],[3.2,1.2,-1.3],[3.5,1.0,-1.0]],.025,p.black,20);add(g,new THREE.BoxGeometry(.4,.2,.28),p.dark,2.7,1.55,-1.25);
    [0,1,2,3,4].forEach(i=>add(g,new THREE.BoxGeometry(.04,.12,.04),i%2?p.red:p.orange,2.58+i*.07,1.67,-1.25));
    tag(g,'battery');ups.push(dt=>{rot.rotation.x=-S.th*.6*2.9*.2;ap.rotation.x=-S.th*.6;});}
  // ================================================================ CLUTCH
  const CL={};
  {const g=G.clutch,p=P('clutch');const bell=mat('clutch',{c:0x7a828c,m:.85,r:.45,ds:true}),fric=mat('clutch',{c:0x6a4b2c,m:0,r:.9});
    add(g,cylX(.56,.8),bell,.95,.7,0);
    const disc=sub(g,1.2,.7,0);add(disc,cylX(.42,.04),fric,0,0,0);add(disc,cylX(.1,.12),p.steel,0,0,0);for(let k=0;k<6;k++){const s=add(disc,new THREE.BoxGeometry(.03,.07,.05),p.orange,0,.33,0);s.position.set(0,Math.cos(k*1.047)*.33,Math.sin(k*1.047)*.33);}
    const plate=sub(g,1.1,.7,0);add(plate,cylX(.44,.05),p.steel,0,0,0);const dia=add(g,new THREE.CylinderGeometry(.43,.18,.12,24,1,true),mat('clutch',{c:0xb9bfc7,m:.9,r:.4,ds:true}),.99,.7,0);dia.rotation.z=-PI/2;
    const rel=sub(g,.86,.7,0);add(rel,cylX(.15,.1),p.dark,0,0,0);add(rel,cylX(.1,.12),p.steel,0,0,0);
    const fork=seg(g,p.red,.025);fork.set([.9,.4,.2],[.78,.5,.02]);const slave=add(g,cylX(.06,.35),p.blue,.75,.48,.35);
    const ped=sub(g,1.7,.65,.52);add(ped,new THREE.BoxGeometry(.06,.5,.18),p.dark,0,.22,0);add(ped,new THREE.BoxGeometry(.1,.04,.2),p.rubber,0,.05,0);
    tube(g,[[1.85,.8,.52],[1.4,.95,.7],[.95,.55,.4],[.75,.5,.35]],.02,p.black,24);
    tag(g,'clutch');
    ups.push(dt=>{const c=S.clutch,po=1-c;disc.rotation.x=-S.aIn;plate.position.x=1.1-po*.12;rel.position.x=.86+po*.1;ped.rotation.z=-po*.5;fork.set([.9,.4,.2],[.78-po*.08,.5,.02]);});}
  // ================================================================ GEARBOX
  {const g=G.gearbox,p=P('gearbox'),MY=.7,CYC=1.0;const cs=mat('gearbox',{c:0x808890,m:.85,r:.5,ds:true});
    add(g,new THREE.BoxGeometry(1.4,.95,.78),cs,-.12,.88,0);add(g,cylX(.2,.55),cs,-1.12,.7,0);add(g,new THREE.BoxGeometry(.4,.2,.5),cs,-.2,.35,0);
    add(g,new THREE.BoxGeometry(1.2,.12,.7),mat('gearbox',{c:0xc8962e,m:0,r:.2,op:.5}),-.15,.5,0);
    const gdat=[{x:.2,rC:.15,rM:.15,Z:18},{x:.02,rC:.18,rM:.12,Z:22},{x:-.16,rC:.21,rM:.09,Z:26},{x:-.34,rC:.1,rM:.2,Z:14}];// 3rd,2nd,1st,5th
    const gidx=[2,1,0,4];// gear number-1 for each
    const inShaft=sub(g,0,MY,0);add(inShaft,cylX(.06,.7),p.steel,.62,0,0);const inG=add(inShaft,gearGeo(.12,12,.1),p.orange,.42,0,0);
    const cnt=sub(g,0,CYC,0);add(cnt,cylX(.04,1.0),p.steel,.0,0,0);const cin=add(cnt,gearGeo(.18,18,.1),p.orange,.42,0,0);
    const main=sub(g,0,MY,0);add(main,cylX(.05,1.5),p.steel,-.2,0,0);
    const cg=[],mg=[];gdat.forEach((d,i)=>{const mc=mat('gearbox',{c:0x9aa1ab,m:.9,r:.35,e:0xff7a10,ei:0}),mm=mat('gearbox',{c:0x9aa1ab,m:.9,r:.35,e:0xff7a10,ei:0});mc.userData.glow=mm.userData.glow=true;
      const a=sub(cnt,d.x,0,0);add(a,gearGeo(d.rC,d.Z,.1),mc,0,0,0);cg.push({a,mc});const b=sub(main,d.x,0,0);add(b,gearGeo(d.rM,Math.round(d.Z*d.rM/d.rC),.1),mm,0,0,0);add(b,cylX(.07,.1),p.dark,0,0,0);mg.push({a:b,mm});});
    const mkS=x=>{const s=add(g,new THREE.TorusGeometry(.14,.03,8,24),p.brass,x,MY,0);s.rotation.y=PI/2;return s;};const s34=mkS(.31),s12=mkS(-.07),s5=mkS(-.44);
    const lever=sub(g,.32,1.3,0);add(lever,new THREE.CylinderGeometry(.025,.025,.5,8),p.dark,0,.25,0);add(lever,new THREE.SphereGeometry(.075,14,10),p.black,0,.52,0);add(g,new THREE.SphereGeometry(.05,10,8),p.steel,.32,1.3,0);
    const fk=add(g,new THREE.BoxGeometry(.04,.2,.1),p.red,0,MY+.2,.0);
    tag(g,'gearbox');
    CL.gb=dt=>{const gi=S.gear-1,ng=S.mode==='park';S.aC=-S.aIn/1.5;const tm=ng?0:1;
      inShaft.rotation.x=-S.aIn;cnt.rotation.x=-S.aC*1;main.rotation.x=-S.aMain;
      gdat.forEach((d,i)=>{const sel=!ng&&gi===gidx[i];cg[i].a.rotation.x=-S.aC;mg[i].a.rotation.x=sel?-S.aMain:S.aC*(d.rC/d.rM)*1;const ei=sel&&S.win>.5?.85:0;cg[i].mc.emissiveIntensity=ei;mg[i].mm.emissiveIntensity=ei;});
      const d4=!ng&&gi===3;inG.material.emissiveIntensity=cin.material.emissiveIntensity=S.win>.5&&!ng?.5:0;
      s34.position.x=.31+(gi===2?-.07:gi===3?.07:0);s12.position.x=-.07+(gi===0?-.07:gi===1?.07:0);s5.position.x=-.44+(gi===4?.07:0);
      const lx=[-.2,-.2,0,0,.2][gi],lf=[-.18,.18,-.18,.18,-.18][gi];lever.rotation.x=lx*(-1);lever.rotation.z=lf*(S.mode==='park'?0:1);fk.position.x=s34.position.x;};
    ups.push(CL.gb);}
  // ================================================================ DRIVESHAFT
  const spinBar=(par,A,B,r,m,mk)=>{const d=V3(B[0]-A[0],B[1]-A[1],B[2]-A[2]),L=d.length(),gp=new THREE.Group();gp.position.set(...A);gp.quaternion.setFromUnitVectors(V3(1,0,0),d.clone().normalize());par.add(gp);const inner=new THREE.Group();gp.add(inner);
    add(inner,cylX(r,L),m,L/2,0,0);add(inner,new THREE.BoxGeometry(.25,r*2.3,.1),mk,L*.3,0,0);return{gp,inner,L};};
  const DS={};
  {const g=G.driveshaft,p=P('driveshaft');const A=[-.95,.7,0],B=[-2.05,.65,0];const sh=spinBar(g,A,B,.085,p.steel,p.orange);DS.inner=sh.inner;
    const uj=(pt)=>{const u=sub(g,...pt);add(u,cylZ(.035,.3),p.dark,0,0,0);add(u,new THREE.CylinderGeometry(.035,.035,.3,10),p.dark,0,0,0);add(u,new THREE.BoxGeometry(.16,.16,.16),p.brass,0,0,0);return u;};DS.u1=uj(A);DS.u2=uj(B);
    add(g,new THREE.BoxGeometry(.14,.28,.3),p.rubber,-1.5,.69,0);add(g,new THREE.TorusGeometry(.11,.02,6,16),p.dark,-1.5,.69,0).rotation.y=PI/2;
    tag(g,'driveshaft');ups.push(dt=>{DS.inner.rotation.x=-S.sh;DS.u1.rotation.x=-S.sh;DS.u2.rotation.x=-S.sh;});}
  // ================================================================ DIFFERENTIAL (rear axle)
  const DF={};
  {const g=G.differential,p=P('differential');const hs=mat('differential',{c:0x6c747e,m:.85,r:.5,ds:true});
    const dx=-2.7,dy=.65;const hsm=add(g,new THREE.SphereGeometry(.5,24,18),hs,dx,dy,0);hsm.scale.set(.95,1,1.1);add(g,cylZ(.13,1.1),hs,dx,dy,.8);add(g,cylZ(.13,1.1),hs,dx,dy,-.8);
    const mkAx=sgn=>{const a=sub(g,dx,dy,0);const sh=add(a,cylZ(.06,1.25),p.steel,0,0,sgn*.8);add(a,new THREE.BoxGeometry(.08,.06,.25),p.orange,0,.06,sgn*.9);const sg=add(a,gearGeo(.2,16,.07,'z'),p.brass,0,0,sgn*.12);add(a,cylZ(.14,.06),p.dark,0,0,sgn*1.28);return a;};DF.aL=mkAx(-1);DF.aR=mkAx(1);
    const cage=sub(g,dx,dy,0);add(cage,gearGeo(.42,34,.08,'z'),p.steel,0,0,.3);add(cage,cylZ(.22,.24),p.dark,0,0,.18);add(cage,cylX(.03,.5),p.dark,0,0,0);
    DF.sp=[-1,1].map(sx=>{const s=sub(cage,sx*.2,0,0);add(s,gearGeo(.09,10,.1,'x'),p.brass,0,0,0);return s;});
    const pin=sub(g,dx+.5,dy,.3);DF.pin=pin;add(pin,gearGeo(.12,12,.3,'x'),p.orange,0,0,0);add(pin,cylX(.05,.3),p.steel,.2,0,0);
    tag(g,'differential');DF.cage=cage;
    ups.push(dt=>{DF.aL.rotation.z=-S.wsp[2];DF.aR.rotation.z=-S.wsp[3];cage.rotation.z=-(S.wsp[2]+S.wsp[3])/2;const dd=(S.wsp[3]-S.wsp[2])/2;DF.sp.forEach((s,i)=>s.rotation.x=(i?1:-1)*dd*.9);pin.rotation.x=-S.sh;});}
  // ---------------------------------------------------------------- per-corner helper
  const CG={};
  const corners=(sys)=>{CG[sys]=WH.map((w,i)=>{const cg=sub(G[sys],0,0,0),sg=sub(cg,0,0,0),sp=sub(sg,0,0,0);return{c:cg,s:sg,w:sp,i,sg:w.s,f:w.f,x:w.x,z:w.z};});return CG[sys];};
  // ================================================================ TYRES & WHEELS
  {const p=P('tyres'),k=corners('tyres');const tt=document.createElement('canvas');tt.width=8;tt.height=256;const tc=tt.getContext('2d');tc.fillStyle='#16171a';tc.fillRect(0,0,8,256);tc.fillStyle='#050506';[[84,94],[112,122],[134,144],[162,172]].forEach(a=>tc.fillRect(0,a[0],8,a[1]-a[0]));
    const tex=new THREE.CanvasTexture(tt);tex.anisotropy=4;const tm=mat('tyres',{c:0xffffff,m:0,r:.9});tm.map=tex;
    const prof=[[.46,-.2],[.475,-.265],[.55,-.29],[.62,-.275],[.655,-.2],[.665,-.1],[.665,.1],[.655,.2],[.62,.275],[.55,.29],[.475,.265],[.46,.2]].map(q=>new THREE.Vector2(q[0],q[1]));
    const tg=new THREE.LatheGeometry(prof,56);tg.rotateX(PI/2);const rimM=mat('tyres',{c:0xcfd4da,m:1,r:.2,cc:.5});
    k.forEach(q=>{add(q.w,tg,tm,0,0,0);const o=q.sg*.2;add(q.w,new THREE.TorusGeometry(.47,.03,8,40),rimM,0,0,o);add(q.w,cylZ(.13,.14),rimM,0,0,o);
      for(let j=0;j<5;j++){const sp=add(q.w,new THREE.BoxGeometry(.34,.07,.05),rimM,0,0,o);sp.position.set(Math.cos(j*TAU/5)*.2,Math.sin(j*TAU/5)*.2,o);sp.rotation.z=j*TAU/5;add(q.w,cylZ(.025,.07),p.dark,Math.cos(j*TAU/5+.3)*.09,Math.sin(j*TAU/5+.3)*.09,o+q.sg*.04);}
      add(q.w,new THREE.CylinderGeometry(.012,.012,.1,6),p.red,0,.43,o).rotation.x=PI/2;add(q.w,new THREE.BoxGeometry(.12,.012,.02),mat('tyres',{c:0xffffff,m:0,r:.8}),.0,.6,q.sg*.27);
      add(q.w,cylZ(.07,.03),p.dark,0,0,o+q.sg*.07);});
    tag(G.tyres,'tyres');}
  // ================================================================ BRAKES
  const BK={};
  {const g=G.brakes,p=P('brakes'),k=CG.brakes||corners('brakes');BK.disc=[];BK.cal=[];BK.hose=[];
    const calM=mat('brakes',{c:0xd8352a,m:.5,r:.3,cc:.8,ds:true}),discBase=()=>{const m=mat('brakes',{c:0xb9bfc7,m:1,r:.35,e:0xff3a08,ei:0});m.userData.glow=true;return m;};
    k.forEach(q=>{const dm=discBase();const dsp=add(q.w,cylZ(.4,.05),dm,0,0,-q.sg*.18);add(q.w,cylZ(.17,.1),p.dark,0,0,-q.sg*.2);for(let j=0;j<16;j++){const sl=add(q.w,new THREE.BoxGeometry(.18,.025,.052),p.black,0,0,-q.sg*.18);sl.position.set(Math.cos(j*TAU/16)*.3,Math.sin(j*TAU/16)*.3,-q.sg*.18);sl.rotation.z=j*TAU/16;}
      BK.disc.push(dm);const cal=add(q.s,new THREE.BoxGeometry(.3,.2,.2),calM,.0,.34,-q.sg*.18);add(q.s,new THREE.BoxGeometry(.26,.16,.03),p.black,0,.34,-q.sg*.18+.07);add(q.s,new THREE.BoxGeometry(.26,.16,.03),p.black,0,.34,-q.sg*.18-.07);
      const pst=add(q.s,cylZ(.05,.05),p.steel,.0,.34,-q.sg*.18);BK.cal.push({cal,pst});const hs=seg(G.brakes,p.rubber,.022);BK.hose.push(hs);});
    // pedal, booster, master cylinder, reservoir
    const ped=sub(g,1.7,.65,.82);add(ped,new THREE.BoxGeometry(.06,.5,.2),p.dark,0,.22,0);add(ped,new THREE.BoxGeometry(.1,.04,.22),p.rubber,0,.05,0);BK.ped=ped;
    const bst=add(g,cylX(.38,.3),mat('brakes',{c:0x2c3138,m:.6,r:.5,ds:true}),2.0,1.55,.4);add(g,new THREE.CylinderGeometry(.3,.3,.04,24),p.dark,1.83,1.55,.4).rotation.z=PI/2;
    const mc=add(g,cylX(.13,.5),mat('brakes',{c:0x6e7680,m:.85,r:.45,ds:true}),2.43,1.55,.4);add(g,new THREE.CylinderGeometry(.08,.08,.18,14),mat('brakes',{c:0xe8d9a0,m:0,r:.3,op:.6}),2.4,1.75,.4);add(g,new THREE.CylinderGeometry(.08,.08,.18,14),mat('brakes',{c:0xe8d9a0,m:0,r:.3,op:.6}),2.55,1.75,.4);
    const rod=seg(g,p.steel,.025);BK.rod=rod;
    const pr=[[[2.5,1.55,.4],[2.45,1.2,.95],[2.45,.55,.95],[2.65,.55,1.15]],[[2.5,1.55,.4],[2.05,1.5,.2],[1.95,1.4,-.95],[2.45,.55,-.95],[2.65,.55,-1.15]],
      [[2.5,1.55,.4],[2.5,1.2,.95],[2.4,.5,.95],[-1.5,.45,.95],[-2.5,.5,1.0],[-2.65,.55,1.15]],[[2.5,1.55,.4],[2.05,1.5,.2],[1.95,1.4,-.95],[1.5,.5,-.95],[-1.5,.45,-.95],[-2.5,.5,-1.0],[-2.65,.55,-1.15]]];
    BK.fl=pr.map(pts=>{const t=tube(g,pts,.022,mat('brakes',{c:0xb88a3a,m:.9,r:.3}),70);return flow('brakes',g,t.curve,8,0xff4a3a,.06);});
    tag(g,'brakes');
    BK.hoseFix=[[2.9,1.0,-.65],[2.9,1.0,.65],[-2.9,.9,-.65],[-2.9,.9,.65]];
    BK.upd=dt=>{const b=S.brk;BK.hose.forEach((h,i)=>{const w=WH[i];h.set(BK.hoseFix[i],[w.x,S.wy[i]+.3,w.z-w.s*.18]);});BK.ped.rotation.z=-b*.5;rod.set([1.72,.95,.82],[1.95,1.55,.45+0*b]);BK.fl.forEach(f=>f.speed=b>.02?b*.8:0);
      BK.disc.forEach((m,i)=>{m.emissiveIntensity=sat((S.heat[i]-.35)*1.8);});BK.cal.forEach((q,i)=>{q.pst.position.z=(-WH[i].s*.18)+WH[i].s*.0+(b*.02*(WH[i].s));q.cal.material.emissiveIntensity=0;});};
    ups.push(BK.upd);}
  // ================================================================ ABS
  const AB={};
  {const g=G.abs,p=P('abs'),k=corners('abs');const ecuM=mat('abs',{c:0x2f6fd0,m:.4,r:.4,e:0x1550a0,ei:.2});AB.ecu=ecuM;ecuM.userData.glow=true;
    add(g,new THREE.BoxGeometry(.45,.35,.4),p.dark,2.25,1.35,-.55);add(g,new THREE.BoxGeometry(.32,.18,.34),ecuM,2.25,1.62,-.55);[0,1,2,3].forEach(i=>add(g,cylX(.04,.18),p.brass,2.5,1.28+(i%2)*.1,-.7+(i>>1)*.15));
    AB.sens=[];AB.wire=[];k.forEach(q=>{add(q.w,gearGeo(.22,28,.04,'z'),p.steel,0,0,-q.sg*.28);const sm_=mat('abs',{c:0xff9a2e,m:.4,r:.4,e:0xff6a00,ei:.2});sm_.userData.glow=true;add(q.s,new THREE.BoxGeometry(.06,.1,.08),sm_,0,.27,-q.sg*.28);AB.sens.push(sm_);AB.wire.push(seg(g,p.black,.012));});
    tag(g,'abs');
    AB.upd=dt=>{const a=S.abs?(.4+.6*Math.abs(Math.sin(S.t*28))):0;ecuM.emissiveIntensity=.2+a*1.8;AB.sens.forEach(m=>m.emissiveIntensity=.2+a*1.2);
      AB.wire.forEach((w,i)=>{const q=k[i];w.set([2.4,1.3,-.7],[q.x,S.wy[i]+.27,q.z-q.sg*.28]);});};
    ups.push(AB.upd);}
  // ================================================================ SUSPENSION
  const SU={};
  {const g=G.suspension,p=P('suspension'),k=corners('suspension');
    class Hx extends THREE.Curve{constructor(r,t){super();this.r=r;this.t=t;}getPoint(u,o=new THREE.Vector3()){const a=u*this.t*TAU;return o.set(Math.cos(a)*this.r,u-.5,Math.sin(a)*this.r);}}
    const spM=mat('suspension',{c:0x3aa0e0,m:.7,r:.3,cc:.4}),hg=new THREE.TubeGeometry(new Hx(.14,7),90,.02,6,false),armM=mat('suspension',{c:0x2c3138,m:.8,r:.4}),sprs=[],tbs=[],rds=[],lw=[],lw2=[],up_=[],lk=[];
    k.forEach(q=>{const sp=new THREE.Mesh(hg,spM);g.add(sp);sprs.push(sp);tbs.push(seg(g,p.black,.07));rds.push(seg(g,p.alu,.035));lw.push([seg(g,armM,.035),seg(g,armM,.035)]);up_.push(seg(g,armM,.03));lk.push(seg(g,p.dark,.012));
      add(g,new THREE.BoxGeometry(.24,.1,.24),p.dark,q.x,1.6,q.sg*.8);});
    // sub-frames, anti roll bars
    [[2.65,.5],[-2.75,.45]].forEach(([x,y],j)=>{[-1,1].forEach(s=>add(g,new THREE.BoxGeometry(1.5,.1,.1),p.dark,x+(j?-.1:.0),y,s*.68));[x-.7,x+.7].forEach(xx=>add(g,new THREE.BoxGeometry(.1,.1,1.45),p.dark,xx+(j?-.1:0),y+.02,0));});
    SU.arb=[tube(g,[[3.55,.4,1.05],[3.9,.4,.8],[3.9,.4,-.8],[3.55,.4,-1.05]],.035,spM,30),tube(g,[[-2.0,.42,1.05],[-1.85,.42,.8],[-1.85,.42,-.8],[-2.0,.42,-1.05]],.035,spM,30)];
    tag(g,'suspension');
    SU.upd=dt=>{k.forEach((q,i)=>{const wy=S.wy[i],sg=q.sg,inx=q.x,ez=sg*EXZ.suspension*S.Ei.suspension;
      const kn=[q.x,wy-.2,q.z-sg*.33+ez],ku_=[q.x,wy+.3,q.z-sg*.32+ez];
      lw[i][0].set([q.x-.35,.5,sg*.62],kn);lw[i][1].set([q.x+.35,.5,sg*.62],kn);up_[i].set([q.x,1.08,sg*.72],ku_);
      const A=[q.x,wy-.12+0,sg*.95+ez*.3],T=[q.x,1.55,sg*.8];const d=V3(T[0]-A[0],T[1]-A[1],T[2]-A[2]),L=d.length();
      sprs[i].position.set((A[0]+T[0])/2,(A[1]+T[1])/2,(A[2]+T[2])/2);sprs[i].scale.set(1,L,1);sprs[i].quaternion.setFromUnitVectors(V3(0,1,0),d.clone().normalize());
      const M=[A[0]+d.x*.55,A[1]+d.y*.55,A[2]+d.z*.55];tbs[i].set(A,M);rds[i].set(M,T);
      lk[i].set([q.x<0?-2.0:3.55,.4,sg*1.05],[q.x,wy-.1,sg*.62]);});};
    ups.push(SU.upd);}
  // ================================================================ STEERING
  const ST={};
  {const g=G.steering,p=P('steering');const tilt=sub(g,.8,1.85,.78);tilt.rotation.z=-.45;const yw=sub(tilt,0,0,0);yw.rotation.y=PI/2;const wh=sub(yw,0,0,0);
    add(wh,new THREE.TorusGeometry(.34,.035,10,40),mat('steering',{c:0x1b1b1e,m:.2,r:.6}),0,0,0);add(wh,new THREE.CylinderGeometry(.1,.12,.12,18),mat('steering',{c:0x2a2a30,m:.3,r:.5}),0,0,0).rotation.x=PI/2;
    [0,PI/2*3,PI*1.5].forEach((a,i)=>{const s=add(wh,new THREE.BoxGeometry(.3,.05,.04),mat('steering',{c:0x1b1b1e,m:.2,r:.6}),Math.cos([PI,0,PI*1.5][i])*.18,Math.sin([PI,0,PI*1.5][i])*.18,0);s.rotation.z=[PI,0,PI*1.5][i];});add(wh,new THREE.BoxGeometry(.04,.07,.03),p.orange,0,.33,0);
    ST.wh=wh;
    seg(g,p.steel,.04).set([.85,1.8,.78],[1.95,1.35,.85]);seg(g,p.steel,.03).set([1.95,1.35,.85],[2.5,.95,.85]);seg(g,p.steel,.03).set([2.5,.95,.85],[3.2,.62,.55]);const ujm=p.brass;[[1.95,1.35,.85],[2.5,.95,.85]].forEach(a=>add(g,new THREE.SphereGeometry(.06,10,8),ujm,...a));
    add(g,cylZ(.1,1.2),mat('steering',{c:0x6c747e,m:.85,r:.45,ds:true}),3.35,.45,0);const rack=add(g,cylZ(.045,1.9),p.steel,3.35,.45,0);ST.rack=rack;add(g,new THREE.BoxGeometry(.22,.2,.22),p.dark,3.35,.55,.45);add(g,new THREE.BoxGeometry(.2,.22,.3),p.blue,3.35,.45,.62);
    ST.pin=add(g,new THREE.CylinderGeometry(.04,.04,.3,10),p.orange,3.35,.45,.45);ST.tie=[0,1,2,3].slice(0,2).map(()=>seg(g,p.steel,.028));
    [-1,1].forEach(s=>add(g,new THREE.CylinderGeometry(.13,.1,.4,12,1,true),p.rubber,3.35,.45,s*.85).rotation.x=PI/2);
    tag(g,'steering');
    ST.upd=dt=>{const a=S.str*PI*1.3;ST.wh.rotation.z=a;const sh=-S.str*.28;ST.rack.position.z=sh;
      [0,1].forEach(i=>{const w=WH[i],sg=w.s,wy=S.wy[i],ez=sg*EXZ.suspension*0;ST.tie[i].set([3.35,.45,sg*.78+sh],[w.x+.32,wy-.18,w.z-sg*.33]);});};
    ups.push(ST.upd);}
  // ================================================================ AIRBAGS & SEAT BELTS
  const AI={};
  {const g=G.airbags,p=P('airbags');const bagM=mat('airbags',{c:0xf4f4f2,m:0,r:.8,op:.88,ds:true});
    add(g,new THREE.BoxGeometry(.12,.2,.2),p.dark,.8,1.85,.78);add(g,new THREE.BoxGeometry(.28,.1,.5),p.dark,1.2,2.0,-.78);
    const mkBag=(x,y,z,r)=>{const b=sub(g,x,y,z);const m=add(b,new THREE.SphereGeometry(r,22,16),bagM,0,0,0);m.scale.set(.55,1,1);b.visible=false;b.scale.setScalar(.01);return{b,r,x};};AI.bd=mkBag(.75,1.85,.78,.34);AI.bp=mkBag(1.15,1.95,-.78,.45);
    [1,-1].forEach(s=>{tube(g,[[-.65,2.45,s*1.35],[-.45,2.1,s*1.1],[-.25,1.5,s*.7],[.05,1.05,s*.5]],.035,mat('airbags',{c:0x2b2b30,m:0,r:.8}),30);tube(g,[[.05,1.05,s*.5],[-.2,1.0,s*.95]],.035,mat('airbags',{c:0x2b2b30,m:0,r:.8}),10);add(g,new THREE.CylinderGeometry(.06,.06,.2,10),p.red,-.6,1.3,s*1.4);add(g,new THREE.BoxGeometry(.1,.05,.1),p.steel,.05,1.08,s*.5);});
    const sn=mat('airbags',{c:0xffd23a,m:.2,r:.4,e:0xffa000,ei:.2});sn.userData.glow=true;AI.sn=sn;[[4.35,.9,0],[.9,.75,0],[0,1.4,1.55],[0,1.4,-1.55]].forEach(a=>add(g,new THREE.BoxGeometry(.18,.14,.18),sn,...a));
    tag(g,'airbags');
    AI.upd=dt=>{if(S.deploy>=0){S.deploy+=dt;const t=S.deploy,k=t<.15?sm(t/.15):t<1.8?1:1-sm((t-1.8)/.7);[AI.bd,AI.bp].forEach(q=>{q.b.visible=k>.02;q.b.scale.setScalar(Math.max(.01,k));q.b.position.x=q.x-.45*k*q.r*1.2;});if(t>2.5){S.deploy=-1;[AI.bd,AI.bp].forEach(q=>q.b.visible=false);}}
      AI.sn.emissiveIntensity=.2+(S.deploy>=0&&S.deploy<.3?3:0);};ups.push(AI.upd);}
  // ================================================================ EXHAUST
  const EX={};
  {const g=G.exhaust,p=P('exhaust'),CX=2.6,cxs=[0,1,2,3].map(i=>CX+(i-1.5)*.6);const mm=mat('exhaust',{c:0x6a5a4e,m:.9,r:.5,e:0xff5a10,ei:0});mm.userData.glow=true;EX.man=mm;
    cxs.forEach(x=>tube(g,[[x,1.45,-.52],[x,1.2,-.72],[1.9,.95,-.85],[1.55,.85,-.85]],.055,mm,20));
    const pm=mat('exhaust',{c:0x9097a0,m:1,r:.35}),big=[[1.55,.85,-.85],[1.0,.6,-.95],[.6,.45,-1.0]],mid=[[-.3,.45,-1.0],[-1.5,.4,-1.0],[-2.2,.42,-.98],[-2.9,.5,-.95]],tailp=[[-4.1,.5,-.95],[-4.75,.45,-.95]];
    tube(g,big,.1,pm,20);tube(g,mid,.1,pm,40);tube(g,tailp,.11,pm,6);
    const cat=mat('exhaust',{c:0xb08a5a,m:.9,r:.4,ds:true,e:0xff4a00,ei:0});cat.userData.glow=true;EX.cat=cat;add(g,cylX(.28,.95),cat,.15,.45,-1.0);
    const hon=mat('exhaust',{c:0x3a3026,m:.2,r:.8,e:0xff5a00,ei:0});hon.userData.glow=true;EX.hon=hon;add(g,cylX(.2,.7),hon,.15,.45,-1.0);
    add(g,cylX(.3,1.2),mat('exhaust',{c:0x7e868f,m:.95,r:.35,ds:true}),-3.5,.55,-.95);[-.35,0,.35].forEach(o=>add(g,new THREE.CylinderGeometry(.27,.27,.03,20),p.dark,-3.5+o,.55,-.95).rotation.z=PI/2);
    [[1.2,.7,-.9],[-.6,.45,-1.12]].forEach(a=>add(g,new THREE.CylinderGeometry(.03,.03,.14,8),p.green,...a));
    const full=tube(new THREE.Group(),[[1.55,.85,-.85],[1.0,.6,-.95],[.15,.45,-1.0],[-.3,.45,-1.0],[-1.5,.4,-1.0],[-2.2,.42,-.98],[-2.9,.5,-.95],[-3.5,.55,-.95],[-4.1,.5,-.95],[-4.9,.45,-.95]],.01,pm,80);
    EX.f=flow('exhaust',g,full.curve,34,0xcfd3d8,.13);
    tag(g,'exhaust');ups.push(dt=>{const run=S.eng===2,gl=run?sat(.25+S.thr*.8+S.rpm/9000):0;EX.man.emissiveIntensity=gl*1.2;EX.cat.emissiveIntensity=gl*.5;EX.hon.emissiveIntensity=gl*1.6;EX.f.speed=run?(.12+S.rpm/6500*.5):0;EX.f.m.color.setHSL(.07,.15+gl*.5,.55+(.2*(1-gl)));});}
  // ================================================================ FUEL
  const FU={};
  {const g=G.fuel,p=P('fuel');const tk=mat('fuel',{c:0x4b525a,m:.85,r:.5,ds:true}),fm=mat('fuel',{c:0xe6b53a,m:0,r:.1,op:.7});
    const lobes=[-1,1].map(s=>add(g,new THREE.BoxGeometry(1.4,.5,.7),tk,-1.3,.6,s*.65)),fl=[-1,1].map(s=>add(g,new THREE.BoxGeometry(1.3,.4,.6),fm,-1.3,.6,s*.65));FU.fl=fl;
    add(g,cylZ(.16,.6),tk,-1.3,.6,0);add(g,cylZ(.14,.3),p.dark,-.7,.85,.65);
    const pump=add(g,new THREE.CylinderGeometry(.11,.11,.3,14),p.blue,-1.2,.9,.65),fa=seg(g,p.steel,.01);FU.fa=fa;
    tube(g,[[-1.7,.88,1.0],[-2.5,1.45,1.15],[-3.3,1.55,1.6],[-3.5,1.55,1.78]],.045,p.rubber,30);add(g,cylX(.12,.08),p.dark,-3.62,1.55,1.8);
    const fline=tube(g,[[-1.2,.85,.7],[-1.2,.5,.75],[1.5,.5,.75],[2.4,.6,.75],[2.5,1.4,.55],[2.6,1.62,.4]],.03,mat('fuel',{c:0x7a828a,m:.9,r:.35}),60);FU.flow=flow('fuel',g,fline.curve,18,0xffd34a,.07);
    add(g,cylX(.05,2.0),p.brass,2.6,1.62,.4);add(g,new THREE.BoxGeometry(.1,.2,.3),p.dark,1.2,.52,.75);
    FU.inj=[0,1,2,3].map(i=>{const x=2.6+(i-1.5)*.6;add(g,cylZ(.0,.01),p.dark,0,0,0);const ij=add(g,new THREE.CylinderGeometry(.04,.04,.18,10),p.brass,x,1.55,.32);ij.rotation.x=.9;const cone=add(g,new THREE.ConeGeometry(.1,.25,12),mat('fuel',{c:0xffc83a,m:0,r:.4,e:0xff9a00,ei:1.2,op:.5}),x,1.5,.2);cone.rotation.x=-1.0;cone.scale.set(.01,.01,.01);return cone;});
    tag(g,'fuel');
    const FIRE=[0,3*PI,PI,2*PI];
    ups.push(dt=>{fl.forEach(f=>{const l=Math.max(.03,S.fuel);f.scale.y=l;f.position.y=.4+.2*l;});fa.set([-1.2,.95,.65],[-1.3,.45+.4*S.fuel,.4]);FU.flow.speed=S.eng===2?.1+S.rpm/9000*.5:0;
      FU.inj.forEach((c,i)=>{const psi=(((S.th-FIRE[i])%(4*PI))+4*PI)%(4*PI);const on=S.eng===2&&psi>2*PI&&psi<2.3*PI+S.thr*.5*PI?1:0;c.scale.setScalar(on?.4+S.thr*.8:.01);});});}
  // ================================================================ labels, camera, picking, views
  const SYSNAME={engine:'Engine',radiator:'Cooling',battery:'Battery and charging',clutch:'Clutch',gearbox:'Gearbox',driveshaft:'Propeller shaft',differential:'Differential',brakes:'Brakes',abs:'ABS and ESC',suspension:'Suspension',steering:'Steering',airbags:'Airbags and belts',exhaust:'Exhaust',fuel:'Fuel system',tyres:'Wheels and tyres'};
  const mkLab=(txt,w=260)=>{const sp=label(txt,{w,h:44,fs:22});sp.scale.multiplyScalar(.6);sp.material.depthTest=false;sp.material.opacity=.92;sp.renderOrder=20;sp.userData.s0=sp.scale.clone();world.add(sp);return sp;};
  const labs={};SYS.forEach(id=>{labs[id]=mkLab(SYSNAME[id]);labs[id].visible=false;});
  let subLab=null,subKey='';const marker=new THREE.Mesh(new THREE.SphereGeometry(.09,14,10),new THREE.MeshBasicMaterial({color:0xffb347,depthTest:false,transparent:true,opacity:.95}));marker.renderOrder=19;marker.visible=false;world.add(marker);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.16,.19,40),new THREE.MeshBasicMaterial({color:0xffb347,depthTest:false,transparent:true,opacity:.8,side:THREE.DoubleSide}));ring.renderOrder=19;ring.visible=false;world.add(ring);
  const dom=renderer&&renderer.domElement,drag={on:false,yaw:0,pitch:0,x:0,y:0,moved:0,zoom:1};
  if(dom){if(dom.__csOff)dom.__csOff();
    const dn=e=>{drag.on=true;drag.x=e.clientX;drag.y=e.clientY;drag.moved=0;try{dom.setPointerCapture(e.pointerId);}catch(_){}};
    const mv=e=>{if(!drag.on)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);drag.yaw-=dx*.008;drag.pitch=clamp(drag.pitch+dy*.006,-.5,1.1);drag.x=e.clientX;drag.y=e.clientY;};
    const ray=new THREE.Raycaster();
    const up=e=>{const was=drag.on&&drag.moved<6;drag.on=false;if(!was||!c.camera)return;const r=dom.getBoundingClientRect(),nd=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(nd,c.camera);
      const hit=ray.intersectObjects(sprung.children.filter(o=>o!==shell),true).find(h=>h.object.userData.sys&&h.object.visible!==false&&(S.opac[h.object.userData.sys]??1)>.3);if(hit)window.dispatchEvent(new CustomEvent('carpick',{detail:hit.object.userData.sys}));};
    const wh=e=>{e.preventDefault();drag.zoom=clamp(drag.zoom*Math.exp(e.deltaY*.001),.3,2.2);};
    dom.style.touchAction='none';dom.style.cursor='grab';dom.addEventListener('pointerdown',dn);dom.addEventListener('pointermove',mv);dom.addEventListener('pointerup',up);dom.addEventListener('pointercancel',()=>{drag.on=false;});dom.addEventListener('wheel',wh,{passive:false});
    dom.__csOff=()=>{dom.removeEventListener('pointerdown',dn);dom.removeEventListener('pointermove',mv);dom.removeEventListener('pointerup',up);dom.removeEventListener('wheel',wh);dom.__csOff=null;};}
  S.opac={};S.E=0;S.Ei={shell:0};SYS.forEach(id=>S.Ei[id]=0);S.wy=[.65,.65,.65,.65];S.steerA=0;S.sh=0;S.aIn=0;S.aMain=0;S.aC=0;S.win=0;S.mode='park';S.zrp=[0,0,0,0];
  const CAMP={orbit:{az:PI-.6,el:.28,R:19,p:[.2,1.2,0]},front:{az:PI/2,el:.12,R:17,p:[0,1.2,0]},side:{az:PI,el:.06,R:21,p:[0,1.2,0]},rear:{az:-PI/2,el:.14,R:17,p:[0,1.2,0]},top:{az:PI,el:1.25,R:22,p:[0,.8,0]}};
  const cs={az:CAMP.orbit.az,el:.28,R:19,tx:.2,ty:1.2,tz:0,key:''};
  const shortest=(a,b)=>((b-a+PI)%TAU+TAU)%TAU-PI;
  // ---------------------------------------------------------------- simulation
  const demo=t=>{t%=48;let thr=0,brk=0,str=0;const ign=t>.6&&t<47;if(t>2&&t<12)thr=.7;if(t>14&&t<22)thr=.25;if(t>14&&t<18)str=.6*Math.sin((t-14)/4*PI);if(t>18&&t<22)str=-.6*Math.sin((t-18)/4*PI);if(t>22&&t<27)thr=1;if(t>29&&t<36)brk=1;return{thr,brk,str,ign};};
  const inputs=dt=>{const mode=V.mode||'park';S.mode=mode;let thr=(V.thr||0)/100,brk=(V.brk||0)/100,str=(V.steer||0)/100,ign=(V.ign||'off')==='on';
    if(mode==='demo'){S.demoT+=dt;const d=demo(S.demoT);thr=d.thr;brk=d.brk;str=d.str;ign=d.ign;}
    if(mode==='drive'){if(keys.ArrowUp||keys.KeyW)thr=1;if(keys.ArrowDown||keys.KeyS||keys.Space)brk=1;if(keys.ArrowLeft||keys.KeyA)str=1;if(keys.ArrowRight||keys.KeyD)str=-1;}
    S.inThr=thr;S.inBrk=brk;S.inStr=str;S.ign=ign;return S;};
  const simStep=dt=>{inputs(dt);const mode=S.mode,k=Math.min(1,dt*8);S.thr+=(S.inThr-S.thr)*k;S.brk+=(S.inBrk-S.brk)*Math.min(1,dt*10);S.str+=(S.inStr-S.str)*Math.min(1,dt*5);S.thv=S.thr;
    if(S.ign&&S.eng===0&&S.fuel>0){S.eng=1;S.crank=0;}if(!S.ign&&S.eng!==0)S.eng=0;if(S.eng===1){S.crank+=dt;if(S.crank>1.0)S.eng=2;}if(S.eng===2&&S.fuel<=0)S.eng=0;
    const drive=mode!=='park',gr=GEARS[S.gear-1],wR=S.v/RW*gr*FINAL*60/TAU;let tgt=0;
    if(S.eng===1)tgt=250;else if(S.eng===2){tgt=!drive?850+S.thr*5300:Math.max(850+S.thr*300,wR);if(drive&&S.v<4&&S.thr>.05)tgt=Math.max(tgt,1100+S.thr*2600);}else tgt=drive?0:0;
    S.rpm+=(tgt-S.rpm)*Math.min(1,dt*(S.eng===2?7:10));if(S.rpm<5)S.rpm=0;
    // shifting
    if(S.shiftT>0)S.shiftT-=dt;
    if(drive&&S.eng===2&&S.shiftT<=0){if(S.gear<5&&S.rpm>4700+S.thr*900&&S.thr>.05){S.gear++;S.shiftT=.45;}else if(S.gear<5&&S.rpm>3000&&S.thr<.3&&S.thr>0.02&&S.gear<5&&S.v>4*S.gear&&S.rpm>2800){S.gear++;S.shiftT=.45;}else if(S.gear>1&&S.rpm<1400&&S.v>.5){S.gear--;S.shiftT=.45;}}
    if(S.v<.6&&S.gear!==1)S.gear=1;
    const slip=S.gear===1&&S.v<3.5?sat(.35+S.v/3.5*.65):1,dip=S.shiftT>0?(1-Math.sin(PI*sat(S.shiftT/.45))):1;S.clutch=!drive?1:(S.eng===2?Math.min(slip,dip):0);if(S.eng===1)S.clutch=1;
    // forces
    let a=0;if(drive){const curve=clamp(1-Math.pow((S.rpm-4000)/5000,2)*.55,.35,1),Te=S.eng===2?210*curve*S.thr:0,F=Te*gr*FINAL*.88/RW*(S.shiftT>0?0:1)*Math.min(1,S.clutch+.0);
      const drag=.86*S.v*S.v+130*(S.v>.1?1:0)+(S.eng===2&&S.thr<.05?60*S.rpm/3000:0);let bf=S.brk*11500;S.abs=S.brk>.85&&S.v>2.5;if(S.abs)bf=9.2*1300*(.9+.1*Math.sin(S.t*28));
      a=(F-drag)/1300-(S.v>.05?bf/1300:0);if(S.v<=.05&&a<0)a=0;if(S.v<.05&&S.brk>.1)S.v=0;}else S.abs=false;
    if(S.crashT>0){S.crashT-=dt;S.v=Math.max(0,S.v-dt*60);a=-14;}
    S.v=Math.max(0,S.v+a*dt);S.acc+=(a-S.acc)*Math.min(1,dt*5);S.dist+=S.v*dt;
    const dl=Math.min(1,S.str*.45);const R=Math.abs(S.str)>.02?2.7/Math.tan(S.str*.45):1e9;S.lat=S.v*S.v*Math.tan(S.str*.45)/2.7;S.lat=clamp(S.lat,-8,8);S.steerA=S.str*.45;
    // wheel speeds
    const w=S.v/RW,tr=.75;const wL=w*(1-tr/R),wR2=w*(1+tr/R);const ws=[wL,wR2,wL,wR2];for(let i=0;i<4;i++){S.wsp[i]+=comp(ws[i])*dt;}
    S.win=drive?w*FINAL*gr:0;S.aIn+=comp(S.win,.06)*dt;S.aMain+=comp(w*FINAL,.06)*dt;S.sh+=comp(w*FINAL,.06)*dt;S.th+=comp(S.rpm*TAU/60,.06)*dt*(S.eng===1?1:1);
    // thermal / electrical
    const run=S.eng===2;const tT=run?(84+S.rpm/650+S.thr*12-Math.min(S.v,30)*.3-(S.fan?10:0)):25;S.temp+=(tT-S.temp)*dt*(run?.05:.012);S.fan=S.temp>(S.fan?88:94);
    S.volt=S.eng===0?12.4:S.eng===1?10.2+.25*Math.sin(S.t*45):13.7+Math.min(.6,S.rpm/9000);S.oil=run?clamp(1+S.rpm/1500,0,5.5):0;
    if(run)S.fuel=Math.max(0,S.fuel-(.0002+.0022*S.thr*(S.rpm/6000))*dt);
    for(let i=0;i<4;i++){const fr=i<2?1.4:.7;S.heat[i]=clamp(S.heat[i]+(S.brk*S.v*.0045*fr*(S.v>.3?1:0)-S.heat[i]*.12)*dt,0,1);}
    // road + quarter-car body motion
    bumps.forEach((b,j)=>{b.x-=S.v*2*dt;if(b.x<-60){b.x=95+Math.random()*60;}});
    const bOn=(V.bumps||'on')!=='off'&&mode!=='park'&&S.v>.5;const ms=68,cd=5.5;
    for(let i=0;i<4;i++){const zr=bOn?roadH(WH[i].x):0,zd=(zr-S.zrp[i])/Math.max(dt,.001);S.zrp[i]=zr;S.zr[i]=zr;const ac=ms*(zr-S.zb[i])+cd*(zd-S.zv[i]);S.zv[i]+=ac*dt;S.zb[i]+=S.zv[i]*dt;S.zb[i]=clamp(S.zb[i],-.4,.4);}
    const h=(S.zb[0]+S.zb[1]+S.zb[2]+S.zb[3])/4,pz=((S.zb[0]+S.zb[1])/2-(S.zb[2]+S.zb[3])/2)/5.4+S.acc*.004,rl=((S.zb[0]+S.zb[2])/2-(S.zb[1]+S.zb[3])/2)/3.2+S.lat*.006;
    sprung.position.y=h;sprung.rotation.set(rl,0,pz);S.heave=h;S.pitch=pz;S.roll=rl;
    for(let i=0;i<4;i++)S.wy[i]=.65+S.zr[i]-(h+pz*WH[i].x-rl*WH[i].z);
    bumps.forEach((b,j)=>{bm[j].position.x=b.x;});setWorld(V.world!=='off');if(worldOn){placeTrees(S.dist*2);clouds.forEach((c,i)=>{c.position.x+=dt*(2+i%3);});};dashes.forEach((d,i)=>{d.position.x=((((i>>1)*10-S.dist*2)%120)+120)%120-60;});
    const wrap=x=>x;};
  const noteFor=sel=>{const f=(x,d=0)=>x.toFixed(d),kmh=S.v*3.6,gr=GEARS[S.gear-1],st=['Power','Exhaust','Intake','Compression'],FIRE=[0,3*PI,PI,2*PI];
    const cyl=[0,1,2,3].map(i=>{const psi=(((S.th-FIRE[i])%(4*PI))+4*PI)%(4*PI);return st[Math.floor(psi/PI)%4];});
    const L={engine:[`Crankshaft ${f(S.rpm)} rpm. Four cylinders fire in the order 1-3-4-2.`,`Cylinders now: ${cyl.map((s,i)=>(i+1)+' '+s.toLowerCase()).join(', ')}.`,`Throttle ${f(S.thr*100)}%. Engine is ${S.eng===2?'running':S.eng===1?'cranking on the starter':'off'}.`],
      radiator:[`Coolant ${f(S.temp)} °C. The thermostat is ${S.temp>82?'open, so coolant flows through the radiator':'closed, so the engine warms up faster'}.`,`Cooling fan ${S.fan?'ON (cooling the radiator)':'off'}. Airflow at ${f(kmh)} km/h helps cooling.`],
      battery:[`Battery ${f(S.volt,1)} V. ${S.eng===1?'Starter motor is drawing a very high current.':S.eng===2?'Alternator is charging the battery and powering the car.':'Battery alone supplies the car.'}`],
      clutch:[`Clutch engagement ${f(S.clutch*100)}%. ${S.shiftT>0?'Opened for the gear change.':S.clutch<.98?'Slipping to get the car moving smoothly.':'Fully clamped: engine and gearbox turn together.'}`,`Flywheel ${f(S.rpm)} rpm, gearbox input ${f(S.win*60/TAU)} rpm.`],
      gearbox:[`Gear ${S.mode==='park'?'neutral':S.gear} (ratio ${S.mode==='park'?'-':f(gr,2)}:1). Gearbox input ${f(S.win*60/TAU)} rpm.`,`Output to the propeller shaft ${f(S.v/RW*FINAL*60/TAU)} rpm.`],
      driveshaft:[`Propeller shaft ${f(S.v/RW*FINAL*60/TAU)} rpm, carrying about ${f(S.eng===2?210*S.thr*gr:0)} N·m of torque to the differential.`],
      differential:[`Left wheel ${f(S.wsp&&S.v/RW*60/TAU*(1-.75/(Math.abs(S.str)>.02?2.7/Math.tan(S.str*.45):1e9)))} rpm, right wheel ${f(S.v/RW*60/TAU*(1+.75/(Math.abs(S.str)>.02?2.7/Math.tan(S.str*.45):1e9)))} rpm.`,`In a turn the outer wheel travels farther, so the spider gears let the two wheels turn at different speeds. Final drive ${FINAL}:1.`],
      brakes:[`Pedal ${f(S.brk*100)}%, brake line pressure about ${f(S.brk*110)} bar.`,`Front disc heat ${f(S.heat[0]*100)}%, rear ${f(S.heat[2]*100)}%. Braking force turns motion into heat.`],
      abs:[`ABS ${S.abs?'IS ACTIVE: pulsing brake pressure so wheels do not lock':'is ready'}.`,`Wheel speed sensors: ${f(kmh)} km/h on each wheel.`],
      suspension:[`Spring compression: FL ${f((S.zr[0]-S.zb[0])*-50,1)} cm, FR ${f((S.zr[1]-S.zb[1])*-50,1)} cm.`,`Body pitch ${f(S.pitch*57.3,1)}°, roll ${f(S.roll*57.3,1)}°. Dampers settle the bounce after each bump.`],
      steering:[`Steering wheel ${f(S.str*234)}°, front wheels ${f(S.steerA*57.3,1)}°.`,`Electric assist is ${kmh<20?'strong (parking)':'light (high speed)'}.`],
      airbags:[`System armed. Crash sensors read ${f(Math.abs(S.acc)/9.8,1)} g now. Airbags fire above about 8 g.`,S.deploy>=0?'DEPLOYED: belts pretensioned and bags inflated.':'Press Crash test to see the sequence.'],
      exhaust:[`Exhaust gas ${f(S.eng===2?250+S.rpm/12+S.thr*300:25)} °C, flowing manifold → catalyst → muffler.`,`Catalyst converts harmful gases once hot (above about 300 °C).`],
      fuel:[`Tank ${f(S.fuel*100)}% full. Pump ${S.eng>0?'running':'off'}.`,`Injectors fire during the intake stroke of each cylinder.`],
      tyres:[`Wheel speed ${f(kmh)} km/h = ${f(S.v/RW*60/TAU)} rpm. Tyre pressure 2.3 bar.`,`Load shifts forward when braking and backward when accelerating (now ${f(S.acc/9.8,2)} g).`]};
    return L[sel]||[`Speed ${f(kmh)} km/h, ${f(S.rpm)} rpm, gear ${S.mode==='park'?'N':S.gear}.`];};
  const lastCrash={v:V.crash||0};
  const aim=V3(),cpos=V3();
  return{live:true,start(){},dispose(){window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);if(dom&&dom.__csOff)dom.__csOff();},
  step(dt){dt=Math.min(dt>0?dt:.016,.05);S.t+=dt;tourStep(dt);
    if((V.crash||0)!==lastCrash.v){lastCrash.v=V.crash||0;S.deploy=0;S.crashT=.45;}
    simStep(dt);
    // ---- views
    const view=V.view||'assembled',sel=V.sel&&SYS.includes(V.sel)?V.sel:'all',cine=view==='exploded'&&sel==='all'&&(V.cine||'on')!=='off',U=(S.t%20)/20,man=(V.expl??100)/100;
    const tl=d=>clamp(sm((U-.08-d*.17)/.2)-sm((U-.70-(1-d)*.17)/.2),0,1);
    ['shell',...SYS].forEach(id=>{let t=0;if(view==='exploded')t=cine?tl(id==='shell'?0:(SYS.indexOf(id)+1)/(SYS.length+1)):man;S.Ei[id]+=(t-S.Ei[id])*Math.min(1,dt*(cine?14:5));});
    let E=0;SYS.forEach(id=>E+=S.Ei[id]/SYS.length);S.Es=E;const Ei=S.Ei;
    const cut=view==='cutaway';if(cut!==cutOn){cutOn=cut;Object.values(reg).forEach(a=>a.forEach(e=>{e.m.clippingPlanes=cut?[clip]:null;e.m.side=cut?THREE.DoubleSide:(e.ds?THREE.DoubleSide:THREE.FrontSide);e.m.needsUpdate=true;}));}
    const tgtO={shell:view==='xray'?.07:view==='exploded'?(sel==='all'?.3:.05):sel==='all'?1:.1};SYS.forEach(id=>{tgtO[id]=sel==='all'||sel===id?1:(view==='exploded'?.32:.13);});
    Object.keys(reg).forEach(id=>{const o=S.opac[id]??1,t=tgtO[id]??1,n=o+(t-o)*Math.min(1,dt*6);S.opac[id]=n;const caseK=(view==='xray'&&id!=='shell')||sel===id?.3:1,sw=sel===id,pul=.08+.07*Math.sin(S.t*4);
      reg[id].forEach(e=>{const m=e.m,ow=(e.ds&&id!=='shell'?Math.min(1,caseK+(1-caseK)*(1-sat(n)*0)):1);const eo=n*e.b*(e.ds&&id!=='shell'?caseK:1),tr=eo<.99||e.b<1;if(m.transparent!==tr){m.transparent=tr;m.depthWrite=!tr;m.needsUpdate=true;}m.opacity=eo;if(e.pts)return;
        if(!m.userData.glow){if(sw){m.emissive.setHex(0x1b4fd8);m.emissiveIntensity=pul;}else{m.emissive.setHex(e.e);m.emissiveIntensity=e.ei;}}});});
    shell.position.y=5.8*Ei.shell;
    SYS.forEach((id,n)=>{const o=EXP[id],e=Ei[id],fl=Math.sin(S.t*1.4+n)*.1*e;G[id].position.set(o[0]*e,o[1]*e+fl,o[2]*e);});
    ['brakes','abs','suspension','tyres'].forEach(sys=>CG[sys]&&CG[sys].forEach(q=>{q.c.position.set(q.x,S.wy[q.i],q.z+q.sg*(EXZ[sys]||0)*Ei[sys]);q.s.rotation.y=q.f?S.steerA:0;q.w.rotation.z=-S.wsp[q.i];}));
    ups.forEach(f=>f(dt));stepFlows(dt);
    // ---- labels / markers
    const labOn=(V.labels||'on')!=='off';SYS.forEach(id=>{const sp=labs[id],f=FOCUS[id],e=EXP[id];sp.visible=labOn&&(view==='exploded'&&sel==='all'&&Ei[id]>.7||sel===id);sp.position.set(f.p[0]+e[0]*Ei[id],f.p[1]+e[1]*Ei[id]+1.0,f.p[2]+e[2]*Ei[id]);});
    const subs=SUBS[sel]||[],sb=subs.find(s=>s.id===V.sub);
    if(sb){const e=EXP[sel],ee=Ei[sel],pz=(EXZ[sel]||0)*ee*Math.sign(sb.pos[2]||0);marker.visible=ring.visible=true;marker.position.set(sb.pos[0]+e[0]*ee,sb.pos[1]+e[1]*ee,sb.pos[2]+e[2]*ee+pz);ring.position.copy(marker.position);const pu=1+.5*Math.sin(S.t*5);marker.scale.setScalar(pu*.8+.3);ring.scale.setScalar(pu*1.4);ring.quaternion.copy(c.camera?c.camera.quaternion:ring.quaternion);
      if(subKey!==sel+sb.id){if(subLab){world.remove(subLab);}subKey=sel+sb.id;subLab=mkLab(sb.name,320);}subLab.visible=labOn;subLab.position.copy(marker.position);subLab.position.y+=.55;}else{marker.visible=ring.visible=false;if(subLab)subLab.visible=false;subKey='';}
    // ---- camera
    const cam=V.cam||'orbit',key=cam+'|'+sel+'|'+(V.sub||'')+'|'+view;if(cs.key!==key){cs.key=key;drag.yaw=0;drag.pitch=0;drag.zoom=1;}
    const zoomK=(100/clamp(V.zoom||100,40,220))*drag.zoom;let az,el,R,tp,fov=42;
    if(cam==='hero'){az=PI-.95+.55*Math.sin(S.tour?S.tour.lt*.35:0);el=.1;R=12.5;tp=[.3,1.1,0];fov=36;}
    else if(cam==='cabin'&&sel==='all'){az=PI/2;el=0;R=.01;tp=[0,0,0];}
    else if(sel!=='all'){const f=FOCUS[sel],e=EXP[sel],ee=Ei[sel];az=f.az+Math.sin(S.t*.15)*.08;el=f.el;R=f.R*(sb?sb.R/f.R*1.15:1)*(1+.12*ee);tp=[f.p[0]+e[0]*ee,f.p[1]+e[1]*ee,f.p[2]+e[2]*ee];if(sb){const pz=(EXZ[sel]||0)*ee*Math.sign(sb.pos[2]||0);tp=[sb.pos[0]+e[0]*ee,sb.pos[1]+e[1]*ee,sb.pos[2]+e[2]*ee+pz];R=sb.R;}}
    else{const p=CAMP[cam]||CAMP.orbit;az=p.az+(cam==='orbit'?.3*Math.sin(S.t*.12):0)+(cine?1.1*Math.sin(U*TAU)-.3:0);el=p.el+(cine?.16*E:0);R=p.R*(1+(cine?.75:.45)*E);tp=[p.p[0],p.p[1]+(cine?2.6:1.6)*E,p.p[2]];}
    const k=1-Math.exp(-dt*3.2);cs.az+=shortest(cs.az,az+drag.yaw)*k;cs.el+=(clamp(el+drag.pitch,-.3,1.45)-cs.el)*k;cs.R+=(R*zoomK-cs.R)*k;cs.tx+=(tp[0]-cs.tx)*k;cs.ty+=(tp[1]-cs.ty)*k;cs.tz+=(tp[2]-cs.tz)*k;
    if(cam==='cabin'&&sel==='all'){cpos.set(.55,2.45+S.heave,.78);aim.set(8,2.2,.78+S.str*-1.2*0+0);fov=72;}
    else{cpos.set(cs.tx+Math.sin(cs.az)*Math.cos(cs.el)*cs.R,cs.ty+Math.sin(cs.el)*cs.R,cs.tz+Math.cos(cs.az)*Math.cos(cs.el)*cs.R);aim.set(cs.tx,cs.ty,cs.tz);}
    SYS.forEach(id=>{const sp=labs[id];if(sp.visible)sp.scale.copy(sp.userData.s0).multiplyScalar(clamp(sp.position.distanceTo(cpos)/19,.16,.75));});if(subLab&&subLab.visible)subLab.scale.copy(subLab.userData.s0).multiplyScalar(clamp(subLab.position.distanceTo(cpos)/19,.16,.75));
    // ---- exported live state for the UI
    window.__carState={kmh:S.v*3.6,rpm:S.rpm,gear:S.mode==='park'?0:S.gear,thr:S.thr,brk:S.brk,str:S.str,fuel:S.fuel,temp:S.temp,volt:S.volt,oil:S.oil,abs:S.abs,fan:S.fan,eng:S.eng,lat:S.lat,acc:S.acc,clutch:S.clutch,heat:S.heat.slice(),deploy:S.deploy>=0,dist:S.dist*.5,notes:noteFor(sel),mode:S.mode,sel,tour:S.tour||null};
    return{follow:cpos.clone(),look:aim.clone(),fov,speed:0,dist:0,info:'',done:false};}};
}};
