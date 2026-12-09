import * as THREE from 'three';
// Clutch system lab: flywheel, friction disc with torsion damper, pressure plate, diaphragm spring,
// release bearing, fork and the hydraulic pedal circuit, driven by a small torque / inertia model.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sat=x=>clamp(x,0,1),sm=x=>{x=sat(x);return x*x*(3-2*x);};
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
function grayTex(size,fn,rep=1){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');const im=g.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const v=clamp(fn(x/size,y/size),0,255),i=(y*size+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;return t;}
const lathe=(pts,seg=96)=>{const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);g.rotateZ(-Math.PI/2);return g;};   // profile = [radius, axial x]
const ann=(ro,ri,d,o={})=>{const {slots=0,sa=.06,sr0=0,sr1=0,bevel=.01}=o;const sh=new THREE.Shape();sh.absarc(0,0,ro,0,Math.PI*2,false);
  const h=new THREE.Path();h.absarc(0,0,ri,0,Math.PI*2,true);sh.holes.push(h);
  for(let i=0;i<slots;i++){const a=i/slots*Math.PI*2,c=Math.cos(a),s=Math.sin(a),w=sa/2,p=new THREE.Path();
    const q=[[sr0,-w],[sr1,-w],[sr1,w],[sr0,w]].map(([r,t])=>[c*r-s*t,s*r+c*t]);p.moveTo(q[0][0],q[0][1]);for(let k=1;k<4;k++)p.lineTo(q[k][0],q[k][1]);p.closePath();sh.holes.push(p);}
  const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:72});g.translate(0,0,-d/2);g.rotateY(Math.PI/2);return g;};   // axis = x
const toothRing=(Z,Ro,Rr,Rh,w)=>{const p=Math.PI*2/Z,sh=new THREE.Shape();let first=true;const pt=(a,r)=>{const x=Math.cos(a)*r,y=Math.sin(a)*r;if(first){sh.moveTo(x,y);first=false;}else sh.lineTo(x,y);};
  for(let k=0;k<Z;k++){const a=k*p;pt(a-.5*p,Rr);pt(a-.3*p,Rr);pt(a-.15*p,Ro);pt(a+.15*p,Ro);pt(a+.3*p,Rr);}sh.closePath();
  const h=new THREE.Path();h.absarc(0,0,Rh,0,Math.PI*2,true);sh.holes.push(h);
  const g=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:true,bevelThickness:.012,bevelSize:.01,bevelSegments:1,curveSegments:6});g.translate(0,0,-w/2);g.rotateY(Math.PI/2);return g;};
const cylX=(r,len,seg=32)=>{const g=new THREE.CylinderGeometry(r,r,len,seg);g.rotateZ(-Math.PI/2);return g;};
class Helix extends THREE.Curve{constructor(rc,len,turns){super();this.rc=rc;this.len=len;this.turns=turns;}
  getPoint(t,out=new THREE.Vector3()){const a=t*this.turns*Math.PI*2;return out.set(Math.cos(a)*this.rc,Math.sin(a)*this.rc,(t-.5)*this.len);}}

const rrect=(p,w,h,r)=>{const x=-w/2,y=-h/2;p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);};
const rbox=(w,h,d,r=.08,b=.03)=>{const sh=new THREE.Shape();rrect(sh,Math.max(.02,w-2*b),Math.max(.02,h-2*b),Math.min(r,w/2-b-.001,h/2-b-.001));const g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.02,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:6});g.translate(0,0,-(d-2*b)/2);return g;};
const shellGeo=(w,d,wall,h)=>{const sh=new THREE.Shape();rrect(sh,w,d,.2);const hole=new THREE.Path();rrect(hole,w-2*wall,d-2*wall,.1);sh.holes.push(hole);const g=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:6});g.rotateX(-Math.PI/2);return g;};
const gearGeo=(r,w,hub=.2)=>{const Z=Math.max(8,Math.round(Math.PI*2*r/.2)),p=Math.PI*2/Z,Ro=r+.045,Rr=r-.045,sh=new THREE.Shape();let f=true;
  const pt=(a,rad)=>{const x=Math.cos(a)*rad,y=Math.sin(a)*rad;if(f){sh.moveTo(x,y);f=false;}else sh.lineTo(x,y);};
  for(let k=0;k<Z;k++){const a=k*p;pt(a-.5*p,Rr);pt(a-.3*p,Rr);pt(a-.15*p,Ro);pt(a+.15*p,Ro);pt(a+.3*p,Rr);}sh.closePath();
  const h=new THREE.Path();h.absarc(0,0,hub,0,Math.PI*2,true);sh.holes.push(h);
  if(r>.45){const n=r>.6?6:5,hr=r*.55,hs=r*.15;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,hp=new THREE.Path();hp.absarc(Math.cos(a)*hr,Math.sin(a)*hr,hs,0,Math.PI*2,true);sh.holes.push(hp);}}
  const g=new THREE.ExtrudeGeometry(sh,{depth:w-.02,bevelEnabled:true,bevelThickness:.01,bevelSize:.008,bevelSegments:1,curveSegments:8});g.translate(0,0,-(w-.02)/2);g.rotateY(Math.PI/2);return g;};

export const makers6={
async fourstroke(c){const {world,label,values,glowTex,renderer}=c;
  if(renderer)renderer.localClippingEnabled=true;
  const clipPlane=new THREE.Plane(new THREE.Vector3(0,0,-1),0),mats=[],casing=[];
  const M=(m,clip=true)=>{m.userData.side=m.side;if(clip)mats.push(m);return m;};
  const mott=grayTex(256,(u,v)=>150+70*(hash(Math.floor(u*96),Math.floor(v*96))-.5)+40*(hash(Math.floor(u*24),Math.floor(v*24))-.5),3);
  const steel=M(new THREE.MeshPhysicalMaterial({color:0xa4abb4,metalness:1,roughness:.3,envMapIntensity:1.4}));
  const darkSteel=M(new THREE.MeshPhysicalMaterial({color:0x5f6772,metalness:.95,roughness:.36,envMapIntensity:1.2}));
  const gold=M(new THREE.MeshPhysicalMaterial({color:0xc9a14a,metalness:1,roughness:.25,clearcoat:.4,envMapIntensity:1.5}));
  const pistM=M(new THREE.MeshPhysicalMaterial({color:0xc4c9d0,metalness:1,roughness:.3,envMapIntensity:1.5}));
  const rodM=M(new THREE.MeshPhysicalMaterial({color:0xb4bcc6,metalness:1,roughness:.25,envMapIntensity:1.4}));
  const ceramic=M(new THREE.MeshStandardMaterial({color:0xe9e6dc,roughness:.35,metalness:.05}));
  const valveIn=M(new THREE.MeshPhysicalMaterial({color:0x5ab0ff,metalness:.9,roughness:.3}));
  const valveEx=M(new THREE.MeshPhysicalMaterial({color:0xff8a3a,metalness:.9,roughness:.3}));
  const springM=M(new THREE.MeshPhysicalMaterial({color:0xcfd3d9,metalness:1,roughness:.22,envMapIntensity:1.6}));
  const oilM=M(new THREE.MeshPhysicalMaterial({color:0xd9a441,transparent:true,opacity:.7,roughness:.1,emissive:0x5a3500,emissiveIntensity:.4}),false);
  const caseMat=col=>{const m=M(new THREE.MeshPhysicalMaterial({color:col,metalness:.88,roughness:.48,roughnessMap:mott,bumpMap:mott,bumpScale:.3,clearcoat:.15,envMapIntensity:1.25,side:THREE.DoubleSide}));casing.push(m);return m;};
  const blockM=caseMat(0x4a5058),headM=caseMat(0xaab1ba),coverM=caseMat(0x23282f),ccM=caseMat(0x7a828c);
  const setOp=(m,o)=>{const tr=o<.99;if(m.transparent!==tr){m.transparent=tr;m.depthWrite=!tr;m.needsUpdate=true;}m.opacity=o;};
  const lin=M(new THREE.MeshPhysicalMaterial({color:0x8a949f,metalness:1,roughness:.25,side:THREE.DoubleSide}));
  const ductM=(col)=>new THREE.MeshPhysicalMaterial({color:col,transparent:true,opacity:.2,roughness:.05,side:THREE.DoubleSide,depthWrite:false});
  const root=new THREE.Group();root.position.y=2.2;world.add(root);
  const SP=1.9,BR=.6,CR=.6,LR=1.6,HEADY=2.55,PO=.25,TAU=Math.PI*2,F4=4*Math.PI;
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  const add=(g,geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
  const shell=(g,geo,mat,x=0,y=0,z=0)=>{const m=add(g,geo,mat,x,y,z);m.castShadow=false;return m;};
  const cwCache={};const cw=b=>{const key=Math.round(b*100);if(cwCache[key])return cwCache[key];const sh=new THREE.Shape(),a0=b-1.0,a1=b+1.0,P=(rad,a)=>[-rad*Math.sin(a),rad*Math.cos(a)];
    sh.moveTo(...P(.15,a0));for(let t=0;t<=16;t++)sh.lineTo(...P(.88,a0+(a1-a0)*t/16));sh.lineTo(...P(.15,a1));sh.closePath();
    const g=new THREE.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:1});g.translate(0,0,-.1);g.rotateY(Math.PI/2);return cwCache[key]=g;};
  const tube=(pts,r,mat,g)=>add(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],p[1],p[2]))),40,r,14,false),mat);
  let E=null,builtKey='',labels=[];
  const NP=34;
  function dispose(){if(E){root.remove(E.g);E.g.traverse(o=>{if(o.geometry)o.geometry.dispose();});}E=null;}
  function build(type,n){dispose();const two=type==='two';const g=new THREE.Group();root.add(g);
    const xs=[...Array(n)].map((_,i)=>(i-(n-1)/2)*SP),W=(n-1)*SP+2.2;
    const PH=two?(n===1?[0]:n===2?[0,Math.PI]:[0,Math.PI,Math.PI/2,Math.PI*1.5]):(n===1?[0]:n===2?[0,0]:[0,Math.PI,Math.PI,0]);
    const FI=n===1?[0]:n===2?[0,TAU]:[0,3*Math.PI,Math.PI,TAU];
    const mkG=()=>{const q=new THREE.Group();g.add(q);return q;};
    const ENG=mkG(),HD=mkG(),VC=mkG(),CC=mkG(),CK=mkG(),DRV=mkG(),PS=mkG();
    // block + liners
    { const sh=new THREE.Shape();const rrect=(p,w,h,r)=>{const x=-w/2,y=-h/2;p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);};
      rrect(sh,W,2.3,.2);const hole=new THREE.Path();rrect(hole,W-.5,1.85,.12);sh.holes.push(hole);const bg=new THREE.ExtrudeGeometry(sh,{depth:1.85,bevelEnabled:false});bg.rotateX(-Math.PI/2);bg.translate(0,.7,0);shell(ENG,bg,blockM); }
    xs.forEach(x=>{add(ENG,new THREE.CylinderGeometry(BR,BR,1.85,48,1,true),lin,x,1.625,0);});
    // crankcase
    { const sh=new THREE.Shape();const rr2=(p,w,h,r)=>{const x=-w/2,y=-h/2;p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);};
      const ex=new THREE.ExtrudeGeometry((()=>{const s=new THREE.Shape();rr2(s,W,2.4,.35);return s;})(),{depth:1.9,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:2});ex.translate(0,0,-.95);ex.rotateX(0);
      // box: x = W, y = 1.9 high, z = 2.4 deep
      const cg=new THREE.BoxGeometry(W,1.9,2.4);shell(CC,cg,ccM,0,-.25,0); }
    if(!two){const oil=add(CC,new THREE.BoxGeometry(W-.4,.12,2.0),oilM,0,-1.0,0);E_oil=oil;}
    // crankshaft
    const ctr=new THREE.Group();CK.add(ctr);
    add(ctr,new THREE.CylinderGeometry(.2,.2,W+2.6,32).rotateZ(Math.PI/2),steel,0,0,0);
    xs.forEach((x,i)=>{const [py,pz]=polar(CR,PH[i]);add(ctr,new THREE.CylinderGeometry(.22,.22,.5,28).rotateZ(Math.PI/2),steel,x,py,pz);
      for(const sx of[-.36,.36]){add(ctr,new THREE.CylinderGeometry(.46,.46,.18,32).rotateZ(Math.PI/2),steel,x+sx,0,0);add(ctr,cw(PH[i]+Math.PI),darkSteel,x+sx,0,0);}});
    const fx=W/2+1.3;add(ctr,new THREE.CylinderGeometry(1.0,1.0,.26,64).rotateZ(Math.PI/2),darkSteel,fx,0,0);
    { const t=new THREE.TorusGeometry(1.0,.05,8,64);t.rotateY(Math.PI/2);add(ctr,t,steel,fx);const dot=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),new THREE.MeshBasicMaterial({color:0xff5a3a}));dot.position.set(fx+.15,.82,0);ctr.add(dot);}
    // pistons + rods
    const pis=[],rods=[];
    xs.forEach(x=>{const p=new THREE.Group();p.position.x=x;PS.add(p);pis.push(p);add(p,new THREE.CylinderGeometry(BR-.03,BR-.03,.7,48),pistM,0,.05,0);
      const crown=add(p,new THREE.SphereGeometry(BR-.03,32,8,0,TAU,0,.3),pistM,0,.3,0);crown.scale.y=two?.9:.35;
      for(const y of[.22,.12]){const t=new THREE.TorusGeometry(BR-.03,.02,6,48);t.rotateX(Math.PI/2);add(p,t,darkSteel,0,y,0);}
      add(p,new THREE.CylinderGeometry(.1,.1,1.0,16).rotateZ(Math.PI/2).rotateY(Math.PI/2),steel,0,-.05,0);
      const r=new THREE.Group();r.position.x=x;PS.add(r);const beam=add(r,new THREE.BoxGeometry(.2,1,.12),rodM);
      const big=add(r,new THREE.CylinderGeometry(.3,.3,.26,28).rotateZ(Math.PI/2),rodM);const small=add(r,new THREE.CylinderGeometry(.15,.15,.2,20).rotateZ(Math.PI/2),rodM);rods.push({beam,big,small}); });
    // head
    shell(HD,new THREE.BoxGeometry(W,.95,2.1),headM,0,HEADY+.475,0);
    const plugs=[];xs.forEach(x=>{add(HD,new THREE.CylinderGeometry(.09,.09,1.2,16),ceramic,x,HEADY+1.0,0);add(HD,new THREE.CylinderGeometry(.13,.13,.2,6),steel,x,HEADY+.4,0);add(HD,new THREE.CylinderGeometry(.03,.03,.3,10),steel,x,HEADY-.12,0);
      const sp=new THREE.Mesh(new THREE.SphereGeometry(.11,12,10),new THREE.MeshBasicMaterial({color:0xaee0ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));sp.position.set(x,HEADY-.25,0);g.add(sp);plugs.push(sp);});
    // valve train (4-stroke) / ports (2-stroke)
    const vI=[],vE=[],camG=[],decals=[],flows=[],rest={};
    const ductI=ductM(0x7fc8ff),ductE=ductM(0xffa060),ductX=ductM(0xb0b0b8);
    const mkFlow=(curve,col)=>{const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NP*3),3));const p=new THREE.Points(gm,new THREE.PointsMaterial({color:col,size:.09,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));p.frustumCulled=false;g.add(p);
      const f={curve,p,u:new Float32Array(NP).map(()=>Math.random()),j:[...Array(NP)].map(()=>V3((Math.random()-.5)*.22,(Math.random()-.5)*.1,(Math.random()-.5)*.22)),amt:0};flows.push(f);return f;};
    const CV=(pts)=>new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],p[1],p[2])));
    if(!two){
      // overhead camshaft, valves, springs
      const camY=HEADY+1.65;add(HD,new THREE.CylinderGeometry(.09,.09,W+.6,16).rotateZ(Math.PI/2),steel,0,camY,0);
      shell(VC,new THREE.BoxGeometry(W-.1,.8,1.9),coverM,0,HEADY+1.45,0);
      xs.forEach((x,i)=>{
        for(const k of[0,1]){const vx=x+(k?.32:-.32),v=new THREE.Group();v.position.set(vx,0,0);HD.add(v);
          add(v,new THREE.CylinderGeometry(.035,.035,1.25,12),steel,0,HEADY+.6,0);add(v,new THREE.CylinderGeometry(.22,.06,.07,28),k?valveEx:valveIn,0,HEADY-.03,0);add(v,new THREE.CylinderGeometry(.12,.12,.1,20),darkSteel,0,HEADY+1.18,0);
          const spg=new THREE.TubeGeometry(new Helix(.12,.6,7),140,.014,6,false);spg.rotateX(Math.PI/2);const sp=add(HD,spg,springM,vx,HEADY+.75,0);(k?vE:vI).push({v,sp});}
        for(const k of[0,1]){const vx=x+(k?.32:-.32);const lg=new THREE.Group();lg.position.set(vx,camY,0);g.add(lg);HD.add(lg);const lobe=add(lg,new THREE.CylinderGeometry(.18,.18,.2,28).rotateZ(Math.PI/2),k?valveEx:valveIn,0,.07,0);camG.push({lg,k,i});}
      });
      // intake and exhaust runners
      xs.forEach(x=>{const ci=[[x-.3,3.95+HEADY-2.55,.75],[x-.32,HEADY+.95,.35],[x-.3,HEADY+.35,0],[x-.3,HEADY-.15,0],[x-.12,HEADY-.45,0]],ce=[[x+.12,HEADY-.45,0],[x+.3,HEADY-.15,0],[x+.3,HEADY+.35,0],[x+.32,HEADY+.95,-.35],[x+.3,3.95+HEADY-2.55,-.75]];
        tube(ci.slice(0,4),.2,ductI,HD);tube(ce.slice(1),.2,ductE,HD);mkFlow(CV(ci),0x9fd8ff).cyl=x;mkFlow(CV(ce),0xc8b8a8).cyl=x;});
      add(HD,new THREE.CylinderGeometry(.34,.34,W+.2,28).rotateZ(Math.PI/2),headM,0,HEADY+1.4,.78);                // intake plenum
      add(HD,new THREE.CylinderGeometry(.28,.28,W+.2,28).rotateZ(Math.PI/2),darkSteel,0,HEADY+1.4,-.78);           // exhaust header
      // timing drive: crank sprocket, cam sprocket, chain
      { const sx=-W/2-.95,mkSp=(r,Z)=>{const sh=new THREE.Shape();for(let k=0;k<Z;k++){const a=k/Z*TAU,w=TAU/Z*.5;[[a-w,r*.9],[a-w*.55,r],[a+w*.55,r],[a+w,r*.9]].forEach(([aa,rr],j)=>{const px=Math.cos(aa)*rr,py=Math.sin(aa)*rr;(k===0&&j===0)?sh.moveTo(px,py):sh.lineTo(px,py);});}
          const h=new THREE.Path();h.absarc(0,0,r*.25,0,TAU,true);sh.holes.push(h);const gg=new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:false});gg.translate(0,0,-.08);gg.rotateY(Math.PI/2);return gg;};
        const cs=new THREE.Group();cs.position.set(sx,0,0);DRV.add(cs);add(cs,mkSp(.45,18),darkSteel);rest.cs=cs;
        const as=new THREE.Group();as.position.set(sx,camY,0);DRV.add(as);add(as,mkSp(.9,36),steel);rest.as=as;
        const dm=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xff5a3a}));dm.position.set(.1,.7,0);as.add(dm);const dm2=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xff5a3a}));dm2.position.set(.1,.32,0);cs.add(dm2);
        const lk=new THREE.BoxGeometry(.08,.1,.07),links=[];for(let s2=0;s2<2;s2++)for(let k=0;k<14;k++){const m=add(DRV,lk,darkSteel,sx,0,0);links.push({m,s:s2===0?1:-1,u:k/14});}rest.links=links;rest.sx=sx;rest.camY=camY; }
    }else{
      // 2-stroke: port windows, transfer passages, exhaust pipe, reed valve + inlet in the crankcase
      xs.forEach(x=>{
        const exW=new THREE.Mesh(new THREE.PlaneGeometry(.75,.34),new THREE.MeshBasicMaterial({color:0xff7a30,transparent:true,opacity:.55,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));exW.position.set(x,1.445,-(BR-.012));g.add(exW);
        const trs=[-1,1].map(sx=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.5,.2),new THREE.MeshBasicMaterial({color:0x5fb8ff,transparent:true,opacity:.55,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(x+sx*(BR-.012),1.34,0);m.rotation.y=Math.PI/2;g.add(m);
          const ct=[[x+sx*(BR+.55),.45,0],[x+sx*(BR+.62),.95,0],[x+sx*(BR+.35),1.25,0],[x+sx*(BR-.02),1.34,0]];tube(ct,.16,ductI,ENG);const f=mkFlow(CV(ct),0x9fd8ff);f.cyl=x;f.kind='tr';return m;});
        const ce=[[x,1.45,-BR],[x,1.5,-1.3],[x,1.7,-2.0],[x+.3,1.9,-2.5]];tube(ce.slice(0,3),.25,ductX,ENG);const fe=mkFlow(CV(ce),0xc8a888);fe.cyl=x;fe.kind='ex';
        const ci=[[x,-.1,-2.6],[x,-.1,-1.7],[x,-.05,-1.2],[x,0,-.7]];tube(ci.slice(0,3),.28,ductI,CC);const fi=mkFlow(CV(ci),0x9fd8ff);fi.cyl=x;fi.kind='in';
        const reed=add(CC,new THREE.BoxGeometry(.5,.02,.4),gold,x,-.05,-1.15);reed.rotation.x=0;decals.push({exW,trs,reed,x});
        add(CC,new THREE.CylinderGeometry(.42,.42,.5,28).rotateX(Math.PI/2),steel,x,-.1,-2.8);
        add(ENG,new THREE.CylinderGeometry(.36,.36,.16,6).rotateX(Math.PI/2),darkSteel,x,1.7,-2.0);
        const cg=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1.4,36).rotateZ(Math.PI/2),new THREE.MeshBasicMaterial({color:0x7fc8ff,transparent:true,opacity:.2,depthWrite:false}));cg.position.set(x,0,0);g.add(cg);decals[decals.length-1].cc=cg; });
      add(ENG,new THREE.CylinderGeometry(.3,.3,W+.4,24).rotateZ(Math.PI/2),darkSteel,0,1.95,-2.5);
    }
    // cylinder gas + flame glow
    const gasM=()=>new THREE.MeshBasicMaterial({color:0x7fc8ff,transparent:true,opacity:.2,depthWrite:false});
    const gas=xs.map(x=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(BR-.04,BR-.04,1,40),gasM());g.add(m);m.userData.x=x;return m;});
    const glow=xs.map(x=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffb050,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));sp.position.set(x,HEADY-.45,0);sp.scale.set(1.8,1.8,1);g.add(sp);return sp;});
    // base plate
    add(g,new THREE.BoxGeometry(W+3.4,.2,3.4),darkSteel,0,-1.75,0).castShadow=false;
    // labels
    const Lg=(txt,part,x,y,z=.3,w=210)=>{const sp=label(txt,{w,h:44,fs:22});sp.scale.multiplyScalar(.6);sp.material.depthTest=true;sp.renderOrder=5;sp.position.set(x,y,z);part.add(sp);return sp;};
    labels=[Lg('Piston',PS,xs[0]+.9,1.3,.3),Lg('Connecting rod',PS,xs[0]+1.0,.45,.3,260),Lg('Crankshaft',CK,xs[0]-.9,-.95,.5),Lg('Flywheel',CK,fx,1.5,.4),Lg('Cylinder',ENG,xs[0]-1.1,2.1,1.2),Lg('Spark plug',HD,xs[0]+.5,HEADY+1.9,.4),Lg('Cylinder head',HD,xs[n-1]+1.5,HEADY+.5,1.1,260),Lg('Crankcase',CC,xs[n-1]+1.5,-.9,1.2)];
    if(!two)labels.push(Lg('Intake valve',HD,xs[0]-.7,HEADY+.9,.5),Lg('Exhaust valve',HD,xs[0]+.85,HEADY+.9,.5),Lg('Camshaft',HD,xs[0],HEADY+2.15,.5),Lg('Cam drive (2:1)',DRV,-W/2-.95,1.7,.8,260),Lg('Engine oil',CC,xs[0],-1.35,.8),Lg('Intake manifold',HD,0,HEADY+2.05,1.2,260),Lg('Exhaust header',HD,0,HEADY+2.05,-1.3,260));
    else labels.push(Lg('Exhaust port',ENG,xs[0]+.1,1.9,-.8),Lg('Transfer port',ENG,xs[0]-1.1,1.0,.6),Lg('Reed valve',CC,xs[0]+.9,.1,-1.1),Lg('Crankcase (pumps mixture)',CC,xs[0]-.4,-.85,.9,360),Lg('Exhaust pipe',ENG,xs[0]+.3,2.3,-2.4,260));
    E={g,two,n,xs,W,PH,FI,ENG,HD,VC,CC,CK,DRV,PS,ctr,pis,rods,plugs,vI,vE,camG,decals,flows,gas,glow,rest,fx};builtKey=type+n;}
  let E_oil=null;
  // ---- panel (timing diagram, pressure curve, stroke list) ----
  const SW=1024,SH=330,scv=document.createElement('canvas');scv.width=SW;scv.height=SH;const sg=scv.getContext('2d');window.__clutchSchem=scv;
  const TX=(t,x,y,f,col,al='center')=>{sg.font=f;sg.fillStyle=col;sg.textAlign=al;sg.fillText(t,x,y);};
  const rr=(x,y,w,h,r,fill,stroke,lw=2)=>{sg.beginPath();sg.moveTo(x+r,y);sg.arcTo(x+w,y,x+w,y+h,r);sg.arcTo(x+w,y+h,x,y+h,r);sg.arcTo(x,y+h,x,y,r);sg.arcTo(x,y,x+w,y,r);sg.closePath();if(fill){sg.fillStyle=fill;sg.fill();}if(stroke){sg.strokeStyle=stroke;sg.lineWidth=lw;sg.stroke();}};
  const volOf=a=>{const py=CR*Math.cos(a)+Math.sqrt(LR*LR-CR*CR*Math.sin(a)*Math.sin(a));return HEADY-(py+PO)+.1;};
  const VMAX=volOf(Math.PI),VMIN=volOf(0);
  const pres=(two,cc)=>{ // normalised cylinder pressure over the cycle
    if(!two){const a=cc%TAU,V=volOf(a),pt=.85*Math.pow(VMAX/VMIN,1.35);
      if(cc<Math.PI)return .85/ (pt*3)*.9;if(cc<TAU)return .85*Math.pow(VMAX/V,1.35)/(pt*3);
      if(cc<3*Math.PI)return pt*3*Math.pow(VMIN/V,1.3)/(pt*3);const pe=pt*3*Math.pow(VMIN/VMAX,1.3);return (1.1+(pe-1.1)*Math.exp(-(cc-3*Math.PI)*7))/(pt*3);}
    const a=cc%TAU,V=volOf(a),pt=1.2*Math.pow(VMAX/VMIN,1.2);
    if(a<1.85)return pt*2.6*Math.pow(VMIN/V,1.3)/(pt*2.6);if(a<TAU-1.85){if(a<2.18||a>TAU-2.18)return 1.2/(pt*2.6)*1.1;return 1.2/(pt*2.6);}
    return 1.2*Math.pow(volOf(TAU-1.85)/V,1.25)/(pt*2.6);};
  const drawPanel=q=>{sg.clearRect(0,0,SW,SH);rr(4,4,SW-8,SH-8,26,'rgba(8,12,20,.92)','rgba(130,160,210,.35)');const two=q.two,CY=two?TAU:F4,tc=a=>a/CY*TAU-Math.PI/2;
    // timing diagram
    rr(20,20,320,290,16,'rgba(40,64,112,.4)','rgba(120,160,255,.55)');TX(two?'PORT TIMING (1 turn)':'VALVE TIMING (2 turns)',180,46,'800 17px system-ui,sans-serif','#9fc0ff');
    const cx=180,cy=182,r0=96,arc=(a0,a1,r,w,col)=>{sg.strokeStyle=col;sg.lineWidth=w;sg.lineCap='butt';sg.beginPath();sg.arc(cx,cy,r,tc(a0),tc(a1));sg.stroke();};
    sg.strokeStyle='rgba(255,255,255,.15)';sg.lineWidth=2;sg.beginPath();sg.arc(cx,cy,r0,0,7);sg.stroke();
    if(!two){arc(-.25,Math.PI+.35,r0+14,14,'#5ab0ff');arc(3*Math.PI-.35,F4+.25,r0+14,14,'#ff8a3a');[['INTAKE',.5*Math.PI],['COMPRESSION',1.5*Math.PI],['POWER',2.5*Math.PI],['EXHAUST',3.5*Math.PI]].forEach(([n,a])=>{const an=tc(a);TX(n,cx+Math.cos(an)*(r0-34),cy+Math.sin(an)*(r0-34)+5,'700 12px system-ui,sans-serif','#cfd8ec');});
      [0,Math.PI,TAU,3*Math.PI].forEach(a=>{const an=tc(a);sg.strokeStyle='rgba(255,255,255,.3)';sg.lineWidth=2;sg.beginPath();sg.moveTo(cx+Math.cos(an)*(r0-10),cy+Math.sin(an)*(r0-10));sg.lineTo(cx+Math.cos(an)*(r0+30),cy+Math.sin(an)*(r0+30));sg.stroke();});
      TX('intake open',180,284,'700 14px system-ui,sans-serif','#7fc4ff');TX('exhaust open',270,284,'700 14px system-ui,sans-serif','#ffa060');}
    else{arc(1.85,TAU-1.85,r0+14,14,'#ff8a3a');arc(2.18,TAU-2.18,r0+30,14,'#5ab0ff');arc(Math.PI,TAU,r0-6,10,'#6ee7b7');
      [['DOWN: power',.5*Math.PI],['UP: compress',1.5*Math.PI]].forEach(([n,a])=>{const an=tc(a);TX(n,cx+Math.cos(an)*(r0-44),cy+Math.sin(an)*(r0-44)+5,'700 12px system-ui,sans-serif','#cfd8ec');});
      TX('exhaust',90,284,'700 14px system-ui,sans-serif','#ffa060');TX('transfer',180,284,'700 14px system-ui,sans-serif','#7fc4ff');TX('inlet',262,284,'700 14px system-ui,sans-serif','#6ee7b7');}
    { const sa=tc(CY-.2);sg.fillStyle='#fff';sg.beginPath();sg.arc(cx+Math.cos(sa)*(r0+54),cy+Math.sin(sa)*(r0+54),6,0,7);sg.fill(); }
    const ha=tc(q.c);sg.strokeStyle='#fff';sg.lineWidth=5;sg.lineCap='round';sg.beginPath();sg.moveTo(cx,cy);sg.lineTo(cx+Math.cos(ha)*(r0+36),cy+Math.sin(ha)*(r0+36));sg.stroke();sg.fillStyle='#ffb347';sg.beginPath();sg.arc(cx,cy,9,0,7);sg.fill();
    // pressure curve
    rr(352,20,330,290,16,'rgba(70,40,24,.4)','rgba(240,160,90,.55)');TX('CYLINDER PRESSURE',517,46,'800 17px system-ui,sans-serif','#f0b880');
    const px0=372,py0=268,pw=290,ph=190;sg.strokeStyle='rgba(255,255,255,.25)';sg.lineWidth=2;sg.beginPath();sg.moveTo(px0,py0-ph);sg.lineTo(px0,py0);sg.lineTo(px0+pw,py0);sg.stroke();
    sg.strokeStyle='#ffb347';sg.lineWidth=3;sg.beginPath();for(let i=0;i<=120;i++){const cc=i/120*CY*.9999,y=py0-pres(two,cc)*ph;(i?sg.lineTo(px0+i/120*pw,y):sg.moveTo(px0,y));}sg.stroke();
    const dx=px0+q.c/CY*pw,dy=py0-pres(two,q.c)*ph;sg.strokeStyle='rgba(255,255,255,.35)';sg.lineWidth=1.5;sg.beginPath();sg.moveTo(dx,py0);sg.lineTo(dx,py0-ph);sg.stroke();sg.fillStyle='#fff';sg.beginPath();sg.arc(dx,dy,7,0,7);sg.fill();
    TX('crank angle  0° → '+(two?'360':'720')+'°',517,296,'600 14px system-ui,sans-serif','#cfa27a');TX('peak = power stroke',px0+pw*(two?.08:.55),py0-ph-6,'600 13px system-ui,sans-serif','#cfa27a','left');
    // strokes
    rr(694,20,310,290,16,'rgba(24,84,70,.4)','rgba(110,220,180,.55)');TX('WHAT IS HAPPENING',849,46,'800 17px system-ui,sans-serif','#9fe8cc');
    const items=two?[['DOWN','Power + exhaust + transfer'],['UP','Compression + inlet']]:[['1','Intake: piston down, valve open'],['2','Compression: valves shut'],['3','Power: spark, gas expands'],['4','Exhaust: piston up, valve open']];
    items.forEach(([k,t],i)=>{const act=q.stroke===i,h=two?64:50,y=62+i*(h+8);rr(710,y,278,h,12,act?'#ffb347':'rgba(255,255,255,.08)',act?'#fff':null);TX(k,two?752:742,y+h/2+7,'800 20px system-ui,sans-serif',act?'#1a1306':'#9aa7bf');TX(t,two?800:766,y+h/2+6,'700 14px system-ui,sans-serif',act?'#1a1306':'#cfd8ec','left');});
    TX((two?'2-stroke':'4-stroke')+' · '+q.n+' cylinder'+(q.n>1?'s':'')+' · power stroke every '+(two?'turn':'2 turns')+' per cylinder',849,296,'600 13px system-ui,sans-serif','#9fe8cc');};
  // ---- camera drag ----
  const dom=renderer&&renderer.domElement,drag={on:false,yaw:0,pitch:0,x:0,y:0,rel:0};
  if(dom){if(dom.__engDrag)dom.__engDrag();
    const dn=e=>{drag.on=true;drag.x=e.clientX;drag.y=e.clientY;try{dom.setPointerCapture(e.pointerId);}catch(_){}};
    const mv=e=>{if(!drag.on)return;drag.yaw-=(e.clientX-drag.x)*.008;if(e.pointerType==='mouse'||e.pointerType==='pen')drag.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.006,-.6,1.0);drag.x=e.clientX;drag.y=e.clientY;};
    const up=()=>{drag.on=false;drag.rel=0;};
    dom.style.touchAction='pan-y';dom.style.cursor='grab';
    dom.addEventListener('pointerdown',dn);dom.addEventListener('pointermove',mv);dom.addEventListener('pointerup',up);dom.addEventListener('pointercancel',up);
    dom.__engDrag=()=>{dom.removeEventListener('pointerdown',dn);dom.removeEventListener('pointermove',mv);dom.removeEventListener('pointerup',up);dom.removeEventListener('pointercancel',up);dom.style.cursor='';dom.__engDrag=null;};}
  let S;
  return{live:true,start(){S={t:0,th:Math.PI*.25,last:-1,E:0,ct:0,cut:undefined};},
  step(dt){const s=S;dt=Math.min(dt>0?dt:.016,.05);s.t+=dt;
    const type=values.type==='two'?'two':'four',n=[1,2,4].includes(values.cyl)?values.cyl:1,two=type==='two';
    if(builtKey!==type+n){build(type,n);s.th=0;s.cut=undefined;}
    const CYC=two?TAU:F4,run=!!values.running,spd=clamp(values.speed||1,.5,2),view=values.view||'cutaway';
    const nStr=two?2:4,tgt=clamp(Math.round(values.stroke||0),0,nStr-1);
    if(run){s.th=(s.th+TAU/((two?2.6:5)/spd)*dt)%CYC;}
    else{const want=tgt*Math.PI+Math.PI*(.5+.42*Math.sin(s.t*1.6*spd));let d=want-s.th;d=((d+CYC*1.5)%CYC)-CYC/2;s.th+=clamp(d,-dt*9,dt*9);s.th=(s.th+CYC)%CYC;}
    const th=s.th,stroke=Math.floor(th/Math.PI)%nStr;if(run&&stroke!==s.last&&typeof values.onStroke==='function')values.onStroke(stroke);s.last=stroke;
    const e=E;e.ctr.rotation.x=-th;   // crank turns the way the old lab did (clockwise from the flywheel end)
    // per cylinder
    e.xs.forEach((x,i)=>{const a=th+e.PH[i],ca=Math.cos(a),sa=Math.sin(a),py=CR*ca+Math.sqrt(LR*LR-CR*CR*sa*sa),Ay=CR*ca,Az=-CR*sa;   // z flipped because the crank turns opposite
      e.pis[i].position.y=py;const R=e.rods[i],dy=py-Ay,dz=-Az,len=Math.hypot(dy,dz);R.beam.position.set(0,(py+Ay)/2,Az/2);R.beam.scale.y=len;R.beam.rotation.x=Math.atan2(dz,dy);R.big.position.set(0,Ay,Az);R.small.position.set(0,py,0);
      const cc=two?((a%TAU)+TAU)%TAU:(((th-e.FI[i])%F4)+F4)%F4;
      const crownY=py+PO,gap=Math.max(.05,HEADY-crownY);e.gas[i].scale.set(1,gap,1);e.gas[i].position.set(x,crownY+gap/2,0);
      let col=0x7fc8ff,op=.2,burn=0,sparkOn=false;
      if(!two){const stk=Math.floor(cc/Math.PI);
        if(stk===0){col=0x9fd8ff;op=.16+.1*(cc/Math.PI);}else if(stk===1){const k=(cc-Math.PI)/Math.PI;col=new THREE.Color(0x7fc8ff).lerp(new THREE.Color(0x6b4cff),k).getHex();op=.28+.32*k;}
        else if(stk===2){const k=clamp((cc-TAU)/Math.PI,0,1);col=new THREE.Color(0xffc878).lerp(new THREE.Color(0xb05a2a),k).getHex();op=.55*(1-.45*k);burn=clamp(1-(cc-TAU)/(Math.PI*.55),0,1);}
        else{col=0x9a8f86;op=.3;}
        sparkOn=cc>TAU-.22&&cc<TAU+.12||(cc>F4-.22);
      }else{if(cc<1.85){const k=cc/1.85;col=new THREE.Color(0xffc878).lerp(new THREE.Color(0xb05a2a),k).getHex();op=.55*(1-.4*k);burn=clamp(1-cc/1.0,0,1);}
        else if(cc<2.18||cc>TAU-2.18&&cc<TAU-1.85){col=0x9a8f86;op=.34;}
        else if(cc<TAU-2.18){const k=clamp((cc-2.18)/.6,0,1);col=new THREE.Color(0x9a8f86).lerp(new THREE.Color(0x7fc8ff),k).getHex();op=.3;if(cc>Math.PI)col=0x7fc8ff;}
        else{const k=clamp((cc-(TAU-1.85))/1.85,0,1);col=new THREE.Color(0x7fc8ff).lerp(new THREE.Color(0x6b4cff),k).getHex();op=.28+.32*k;}
        sparkOn=cc>TAU-.22||cc<.1;}
      e.gas[i].material.color.set(col);e.gas[i].material.opacity=op;e.plugs[i].material.opacity=sparkOn?.7+.3*Math.random():0;e.plugs[i].scale.setScalar(.8+Math.random()*.6);
      e.glow[i].material.opacity=burn*.95;e.glow[i].scale.setScalar(1.2+burn*1.5);
      if(!two){const lI=(()=>{let x2=((cc+.25)%F4+F4)%F4;const w=Math.PI+.6;return x2<w?Math.pow(Math.sin(x2/w*Math.PI),.6):0;})(),lE=(()=>{let x2=((cc-(3*Math.PI-.35))%F4+F4)%F4;const w=Math.PI+.6;return x2<w?Math.pow(Math.sin(x2/w*Math.PI),.6):0;})();
        // valve groups for cylinder i are stored in cylinder order
        const IN=e.vI[i],EX=e.vE[i];IN.v.position.y=-lI*.2;EX.v.position.y=-lE*.2;IN.sp.scale.y=1-lI*.25;EX.sp.scale.y=1-lE*.25;e.flows.filter(f=>f.cyl===x).forEach((f,k)=>{f.amt=k===0?lI:lE;});
        e.camG.filter(o=>o.i===i).forEach(o=>{o.lg.rotation.x=-(th/2)*1+(o.k?Math.PI*1.5:Math.PI*.5)-((e.FI[i])/2);});
      }else{const exA=cc>1.85&&cc<TAU-1.85?Math.sin((cc-1.85)/(TAU-3.7)*Math.PI):0,trA=cc>2.18&&cc<TAU-2.18?Math.sin((cc-2.18)/(TAU-4.36)*Math.PI):0,inA=cc>Math.PI?Math.sin((cc-Math.PI)):0;
        const d=e.decals[i];d.exW.material.opacity=.15+.6*exA;d.trs.forEach(m=>{m.material.opacity=.15+.6*trA;});d.reed.rotation.x=-.9*Math.max(0,inA);
        const Vcc=.45+ (py-1.0)*1.0,pcc=clamp(1.7/Vcc-.9,0,1);d.cc.material.opacity=.12+.5*(inA>0?0:pcc);d.cc.material.color.set(inA>0?0x6ea8d8:0xbfe8ff);
        e.flows.filter(f=>f.cyl===x).forEach(f=>{f.amt=f.kind==='ex'?exA:f.kind==='tr'?trA*.9:inA;});}
    });
    if(!two){e.rest.cs.rotation.x=-th;e.rest.as.rotation.x=-th/2;
      const sx=e.rest.sx,ay=e.rest.camY;e.rest.links.forEach(L=>{L.u=((L.u+L.s*dt*.25)%1+1)%1;const z=L.s*.68,y=lerp(.05,ay-.05,L.u);L.m.position.set(sx,y,z);L.m.rotation.x=0;});
      if(E_oil)E_oil.position.y=-1.0;}
    // particles
    e.flows.forEach(f=>{const pos=f.p.geometry.attributes.position;const vis=f.amt>.03;f.p.visible=vis;if(!vis)return;f.p.material.opacity=.35+.6*Math.min(1,f.amt);
      for(let k=0;k<NP;k++){f.u[k]=((f.u[k]+dt*(.2+.9*(f.amt||0)))%1+1)%1||0;const pt=f.curve.getPoint(f.u[k]);pos.setXYZ(k,pt.x+f.j[k].x,pt.y+f.j[k].y,pt.z+f.j[k].z);}pos.needsUpdate=true;});
    // views
    const tE=view==='exploded'?1:0;s.E+=(tE-s.E)*Math.min(1,dt*3.2);const X=sm(s.E);
    e.HD.position.y=2.8*X;e.VC.position.y=4.3*X;e.CC.position.y=-1.8*X;e.CK.position.y=-1.1*X;e.DRV.position.x=-1.5*X;
    const cut=view==='cutaway';if(s.cut!==cut){s.cut=cut;mats.forEach(m=>{m.clippingPlanes=cut?[clipPlane]:null;m.side=cut?THREE.DoubleSide:(m.userData.side??m.side);m.needsUpdate=true;});}
    casing.forEach(m=>setOp(m,view==='xray'?.13:1));
    labels.forEach(sp=>{sp.visible=(values.labels||'on')!=='off';});
    drawPanel({two,n,c:two?((th%TAU)+TAU)%TAU:th,stroke});
    const cam=values.cam||'orbit',cs=clamp((values.camspeed??100)/100,0,2.5);s.ct+=dt*cs;
    if(!drag.on){drag.rel+=dt;if(drag.rel>.8){const k=Math.min(1,dt*2.2);drag.yaw*=1-k;drag.pitch*=1-k;}}
    const Wd=e.W,base=Math.max(8,Wd*1.35);let az=.45+.5*Math.sin(s.ct*.12),el=.22,R=lerp(base+11,base+17,X),lx=0,ly=2.2+lerp(.7,1.6,X);
    if(cam==='side'){az=.04*Math.sin(s.ct*.3);el=.08;R+=2;}else if(cam==='end'){az=Math.PI/2-.1+.12*Math.sin(s.ct*.2);el=.2;R=lerp(15,21,X);}
    else if(cam==='top'){az=.15*Math.sin(s.ct*.2);el=1.25;R=lerp(base+9,base+14,X);}else if(cam==='cyl'){az=.4+.4*Math.sin(s.ct*.25);el=.18;R=lerp(9.5,13,X);lx=e.xs[0];ly=2.2+lerp(.9,1.8,X);}
    else if(cam==='head'){az=.45+.45*Math.sin(s.ct*.25);el=.2;R=lerp(8,12,X);lx=e.xs[0];ly=2.2+lerp(2.5,4,X);}
    az+=drag.yaw;el=clamp(el+drag.pitch,-.2,1.4);
    return{follow:V3(lx+Math.sin(az)*Math.cos(el)*R,ly+Math.sin(el)*R,Math.cos(az)*Math.cos(el)*R),look:V3(lx,ly,0),fov:42,speed:0,dist:0,info:'',done:false};}};},

async gears(c){const {world,label,setText,values,glowTex,renderer}=c;
  if(renderer)renderer.localClippingEnabled=true;
  const clipPlane=new THREE.Plane(new THREE.Vector3(0,0,-1),0),mats=[],casing=[];
  const M=(m,clip=true)=>{m.userData.side=m.side;if(clip)mats.push(m);return m;};
  const mott=grayTex(256,(u,v)=>150+70*(hash(Math.floor(u*96),Math.floor(v*96))-.5)+40*(hash(Math.floor(u*24),Math.floor(v*24))-.5),3);
  const steel=M(new THREE.MeshPhysicalMaterial({color:0xa4abb4,metalness:1,roughness:.3,envMapIntensity:1.4}));
  const darkSteel=M(new THREE.MeshPhysicalMaterial({color:0x5f6772,metalness:.95,roughness:.36,envMapIntensity:1.2}));
  const brass=M(new THREE.MeshPhysicalMaterial({color:0xc9a14a,metalness:1,roughness:.25,clearcoat:.4,envMapIntensity:1.5}));
  const rubber=M(new THREE.MeshStandardMaterial({color:0x15171a,roughness:.85}));
  const knobM=M(new THREE.MeshPhysicalMaterial({color:0x202328,roughness:.35,metalness:.2,clearcoat:.6}));
  const caseMat=(color)=>{const m=M(new THREE.MeshPhysicalMaterial({color,metalness:.9,roughness:.46,roughnessMap:mott,bumpMap:mott,bumpScale:.3,clearcoat:.15,envMapIntensity:1.25,side:THREE.DoubleSide}));casing.push(m);return m;};
  const alM=caseMat(0xa3abb5);
  const setOp=(m,o)=>{const tr=o<.99;if(m.transparent!==tr){m.transparent=tr;m.depthWrite=!tr;m.needsUpdate=true;}m.opacity=o;};
  const gearM=()=>M(new THREE.MeshPhysicalMaterial({color:0xc2c8d0,metalness:1,roughness:.28,envMapIntensity:1.5,emissive:0x00e08a,emissiveIntensity:0}));
  const blockM=()=>M(new THREE.MeshPhysicalMaterial({color:0xc9a14a,metalness:1,roughness:.25,emissive:0xff6a00,emissiveIntensity:0}));
  const root=new THREE.Group();root.position.y=3.2;world.add(root);
  const SHX=-3.1,parts={};
  const mk=n=>{const pos=new THREE.Group();pos.position.x=SHX;root.add(pos);const spin=new THREE.Group();pos.add(spin);return(parts[n]={pos,spin});};
  const add=(g,geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
  const shell=(g,geo,mat,x=0,y=0,z=0)=>{const m=add(g,geo,mat,x,y,z);m.castShadow=false;return m;};
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  const hexBolt=(g,r,h,mat,x,y,z)=>{const gg=new THREE.CylinderGeometry(r,r,h,6);gg.rotateZ(-Math.PI/2);return add(g,gg,mat,x,y,z);};
  // ---- tooth counts (module fixed, so every pair is 36 teeth apart-in-sum) ----
  const Rz=z=>z*.2/(Math.PI*2);
  const ZI=14,ZD=22,ZP={1:[11,25],2:[15,21],3:[19,17],5:[24,12]};
  const CSY=-(Rz(ZI)+Rz(ZD));
  const ratio=n=>n===0?0:n===4?1:(ZD/ZI)*(ZP[n][1]/ZP[n][0]);
  const GX={sa:1.95,g3:2.4,g2:2.85,sb:3.3,g1:3.75,g5:4.2,sc:4.6},GXn={1:GX.g1,2:GX.g2,3:GX.g3,5:GX.g5},HUB=[GX.sa,GX.sb,GX.sc];
  const RAIL={1:0,2:0,3:1,4:1,5:2},SGN={1:1,2:-1,3:1,4:-1,5:-1},LEV={1:1,2:-1,3:1,4:-1,5:1},RZ=[-.45,0,.45];
  const GI=mk('in'),GO=mk('out'),GC=mk('cs'),FR=mk('rails'),GU=mk('upper'),GL=mk('lower');
  const gm=[];const g1=gearM();gm.push(g1);
  // input shaft with splines (from the clutch) + constant-mesh gear
  add(GI.spin,cylX(.16,3.0,32),steel,.05);
  { const sp=new THREE.BoxGeometry(.9,.03,.036);for(let i=0;i<24;i++){const a=i/24*Math.PI*2,m=add(GI.spin,sp,steel,-1.1,Math.cos(a)*.17,Math.sin(a)*.17);m.rotation.x=a;} }
  add(GI.spin,gearGeo(Rz(ZI),.34,.16),g1,1.45);add(GI.spin,toothRing(16,.38,.33,.16,.12),steel,1.7);
  add(GI.spin,lathe([[.3,-.08],[.3,.08],[.2,.08],[.2,-.08]],40),darkSteel,.95);
  // output shaft, synchro hubs, blocker rings, sleeves
  const BK={};
  add(GO.spin,cylX(.2,4.95,32),steel,3.825);
  const slv=HUB.map((hx,i)=>{add(GO.spin,cylX(.33,.3,32),darkSteel,hx);
    for(const sx of[-1,1]){const n=i===0?(sx<0?4:3):i===1?(sx<0?2:1):(sx<0?5:0);if(!n)continue;const bm=blockM();BK[n]=bm;add(GO.spin,lathe([[.36,-.045],[.36,.045],[.3,.045],[.3,-.045]],48),bm,hx+sx*.2);}
    const g=new THREE.Group();g.position.x=hx;GO.spin.add(g);add(g,lathe([[.49,-.13],[.49,.13],[.42,.13],[.42,-.13]],48),steel);const t=new THREE.TorusGeometry(.49,.035,8,48);t.rotateY(Math.PI/2);add(g,t,brass);return g;});
  add(GO.spin,cylX(.62,.16,40),darkSteel,6.35);for(let k=0;k<6;k++){const [y,z]=polar(.45,k/6*Math.PI*2);hexBolt(GO.spin,.05,.08,steel,6.46,y,z);}add(GO.spin,cylX(.2,.95,24),steel,6.95);
  add(GO.spin,lathe([[.3,-.08],[.3,.08],[.2,.08],[.2,-.08]],40),darkSteel,5.05);
  // gears free on the output shaft
  const FG={};[1,2,3,5].forEach(n=>{const p=mk('g'+n),m=gearM(),x=GXn[n];gm.push(m);add(p.spin,gearGeo(Rz(ZP[n][1]),.28,.2),m,x);const d=n===1?-1:n===2?1:n===3?-1:1;
    add(p.spin,toothRing(16,.38,.33,.2,.1),steel,x+d*.17);add(p.spin,lathe([[.3,-.06],[.37,.06],[.3,.06]],40),darkSteel,x+d*.26);FG[n]={p,m};});
  // 4th gear: direct-drive dog ring on the input gear side already; countershaft and its gears
  GC.pos.position.y=CSY;add(GC.spin,cylX(.2,3.6,28),steel,3.2,0,0);
  const CG={0:gearM()};add(GC.spin,gearGeo(Rz(ZD),.34,.2),CG[0],1.45);[1,2,3,5].forEach(n=>{CG[n]=gearM();add(GC.spin,gearGeo(Rz(ZP[n][0]),.3,.2),CG[n],GXn[n]);});
  // selector rails + forks + finger
  RZ.forEach(z=>add(FR.pos,cylX(.06,3.2,12),steel,3.25,1.0,z));
  const forkG=HUB.map((hx,i)=>{const z=RZ[i],g=new THREE.Group();g.position.x=hx;FR.pos.add(g);const t=new THREE.TorusGeometry(.56,.05,8,28,Math.PI);t.rotateY(Math.PI/2);add(g,t,brass);
    const L=Math.hypot(.46,z),cy=add(g,new THREE.CylinderGeometry(.045,.045,L,10),steel,0,.56+.23,z/2);cy.rotation.x=Math.atan2(z,.46);add(g,new THREE.BoxGeometry(.2,.16,.2),darkSteel,0,1.02,z);return g;});
  const finger=add(FR.pos,new THREE.BoxGeometry(.12,.3,.12),brass,0,1.2,0);
  // case halves + turret + gear lever
  shell(GL.pos,rbox(4.15,1.8,2.6,.14),alM,3.0,-1.4,0);shell(GL.pos,rbox(4.3,.1,2.75,.03),alM,3.0,-.52,0);
  shell(GU.pos,rbox(4.15,1.95,2.6,.14),alM,3.0,.4,0);
  for(let k=0;k<4;k++)for(const z of[-1.36,1.36]){shell(GL.pos,rbox(.14,1.3,.12,.03),alM,1.7+k*.95,-1.4,z);shell(GU.pos,rbox(.14,1.4,.12,.03),alM,1.7+k*.95,.45,z);}
  shell(GU.pos,lathe([[.5,1.3],[.34,1.7],[.3,1.95]],40).rotateZ(Math.PI/2),alM,3.3,0,0).rotation.z=0;
  const LV=new THREE.Group();LV.position.set(3.3,1.95,0);GU.pos.add(LV);
  add(LV,new THREE.SphereGeometry(.2,24,18),darkSteel);add(LV,new THREE.CylinderGeometry(.06,.07,1.75,16),steel,0,.9,0);add(LV,new THREE.SphereGeometry(.22,28,20),knobM,0,1.85,0);
  { const bt=new THREE.LatheGeometry([[.5,0],[.38,.2],[.2,.5],[.075,.7]].map(p=>new THREE.Vector2(p[0],p[1])),32);add(GU.pos,bt,rubber,3.3,1.5,0); }
  shell(GL.pos,lathe([[.7,5.05],[.62,5.25],[.56,5.6],[.54,6.1]],60),alM);
  shell(GL.pos,lathe([[.95,.9],[.95,1.0],[.6,1.0],[.6,.9]],60),alM);
  // ---- labels ----
  const Lg=(txt,part,x,y,z=.3,w=210)=>{const sp=label(txt,{w,h:44,fs:22});sp.scale.multiplyScalar(.6);sp.material.depthTest=true;sp.renderOrder=5;sp.position.set(x,y,z);part.pos.add(sp);return sp;};
  const labels=[Lg('Input shaft (from clutch)',GI,-.2,.55,.3,300),Lg('Constant-mesh gear',GI,1.45,.9,.4,260),Lg('Countershaft',GC,3.1,-1.15,.5),Lg('Output shaft',GO,5.6,.5,.4),Lg('Synchro sleeve',GO,3.3,.85,.45),Lg('Blocker ring',GO,GX.sb-.2,-.62,.45),
    Lg('Selector fork',FR,2.7,1.45,.7),Lg('Gear lever',GU,3.9,2.7,.1),Lg('Gearbox case',GU,2.2,1.9,1.5),Lg('To the wheels',GO,7.0,.75,.4)];
  [1,2,3,5].forEach(n=>labels.push(Lg(String(n),FG[n].p,GXn[n],Rz(ZP[n][1])+.3,.45,70)));
  const rdIn=label('',{w:380,h:84,fs:26}),rdOut=label('',{w:380,h:84,fs:26});[rdIn,rdOut].forEach(r=>{r.scale.multiplyScalar(.75);r.renderOrder=6;});rdIn.position.set(-1.4,2.0,.6);rdOut.position.set(5.9,2.0,.6);GI.pos.add(rdIn);GO.pos.add(rdOut);let lastTxt='';
  // ---- schematic panel (drawn on a canvas, shown below the 3D view) ----
  const SW=1024,SH=450,scv=document.createElement('canvas');scv.width=SW;scv.height=SH;const sg=scv.getContext('2d');window.__clutchSchem=scv;
  const rr=(x,y,w,h,r,fill,stroke,lw=2)=>{sg.beginPath();sg.moveTo(x+r,y);sg.arcTo(x+w,y,x+w,y+h,r);sg.arcTo(x+w,y+h,x,y+h,r);sg.arcTo(x,y+h,x,y,r);sg.arcTo(x,y,x+w,y,r);sg.closePath();if(fill){sg.fillStyle=fill;sg.fill();}if(stroke){sg.strokeStyle=stroke;sg.lineWidth=lw;sg.stroke();}};
  const TX=(t,x,y,f,col,al='center')=>{sg.font=f;sg.fillStyle=col;sg.textAlign=al;sg.fillText(t,x,y);};
  const gear2D=(x,y,Z,ph,col,hi)=>{const r=Z*3.2;sg.save();sg.translate(x,y);sg.rotate(ph);sg.fillStyle=col;sg.strokeStyle=hi?'#fff':'rgba(255,255,255,.35)';sg.lineWidth=hi?3:1.5;sg.beginPath();for(let k=0;k<Z;k++){const a=k/Z*Math.PI*2,w=Math.PI/Z*.5;sg.lineTo(Math.cos(a-w)*r,Math.sin(a-w)*r);sg.lineTo(Math.cos(a-w*.6)*(r+8),Math.sin(a-w*.6)*(r+8));sg.lineTo(Math.cos(a+w*.6)*(r+8),Math.sin(a+w*.6)*(r+8));sg.lineTo(Math.cos(a+w)*r,Math.sin(a+w)*r);}sg.closePath();sg.fill();sg.stroke();
    sg.fillStyle='rgba(0,0,0,.45)';sg.beginPath();sg.arc(0,0,r*.3,0,7);sg.fill();sg.strokeStyle='#fff';sg.lineWidth=3;sg.beginPath();sg.moveTo(0,0);sg.lineTo(r*.85,0);sg.stroke();sg.restore();return r;};
  const STEPS=['Clutch pedal down','Lever to neutral','Lever to new gear','Synchro matches speeds','Dogs lock - pedal up'];
  const drawPanel=q=>{sg.clearRect(0,0,SW,SH);rr(4,4,SW-8,SH-8,26,'rgba(8,12,20,.92)','rgba(130,160,210,.35)');
    const g=q.gear,on=g>0;
    // stage 1
    rr(20,20,320,236,16,'rgba(40,64,112,.45)','rgba(120,160,255,.6)');TX('STAGE 1  -  always meshed',180,48,'800 18px system-ui,sans-serif','#9fc0ff');
    const ra=gear2D(88,150,ZI,q.phIn*.8,'#4a78c9',true),rb=gear2D(88+(ZI+ZD)*3.2+8,150,ZD,-q.phIn*.8*ZI/ZD,'#3a5d99',true);
    TX(ZI+' teeth',88,226,'700 17px system-ui,sans-serif','#fff');TX(ZD+' teeth',88+(ZI+ZD)*3.2+8,236,'700 17px system-ui,sans-serif','#fff');
    TX(Math.round(q.rpmIn)+' rpm',88,246,'600 15px system-ui,sans-serif','#9fc0ff');TX(Math.round(q.rpmIn*ZI/ZD)+' rpm',88+(ZI+ZD)*3.2+8,254,'600 15px system-ui,sans-serif','#9fc0ff');
    // stage 2
    rr(352,20,320,236,16,on?'rgba(24,84,70,.5)':'rgba(60,60,70,.35)',on?'rgba(110,220,180,.7)':'rgba(150,150,160,.4)');TX(on?'STAGE 2  -  gear '+g+' pair':'STAGE 2  -  no gear (neutral)',512,48,'800 18px system-ui,sans-serif',on?'#9fe8cc':'#b4bac6');
    if(on&&g!==4){const [zc,zm]=ZP[g];gear2D(412,150,zc,q.phCs,'#2f8f7a',true);gear2D(412+(zc+zm)*3.2+8,150,zm,q.phG,'#4fc9a8',true);
      TX(zc+' teeth',412,236,'700 17px system-ui,sans-serif','#fff');TX(zm+' teeth',412+(zc+zm)*3.2+8,236,'700 17px system-ui,sans-serif','#fff');}
    else if(g===4)TX('direct drive: input shaft locked to output',512,150,'700 18px system-ui,sans-serif','#9fe8cc');
    else TX('gears spin freely, nothing is locked',512,150,'600 18px system-ui,sans-serif','#b4bac6');
    // H gate + pedal
    rr(684,20,320,236,16,'rgba(70,56,24,.4)','rgba(240,190,90,.6)');TX('GEAR LEVER GATE',844,48,'800 18px system-ui,sans-serif','#f0c880');
    const gx=[760,844,928],gy0=100,gy1=190,gym=145;sg.strokeStyle='rgba(255,255,255,.35)';sg.lineWidth=5;sg.lineCap='round';sg.beginPath();sg.moveTo(gx[0],gym);sg.lineTo(gx[2],gym);for(const x of gx){sg.moveTo(x,gy0);sg.lineTo(x,gy1);}sg.stroke();
    [[1,0,gy0],[2,0,gy1],[3,1,gy0],[4,1,gy1],[5,2,gy0]].forEach(([n,k,y])=>{TX(String(n),gx[k],y+(y<gym?-12:26),'800 18px system-ui,sans-serif',n===g?'#fff':'#a89a78');});
    const lx=gx[0]+(gx[2]-gx[0])*(q.lvR/2)*1,ly=gym-(gym-gy0)*q.lvO*(q.lvR<2?1:1);sg.fillStyle='#ffb347';sg.beginPath();sg.arc(lx,ly,13,0,7);sg.fill();sg.strokeStyle='#fff';sg.lineWidth=3;sg.stroke();
    rr(700,214,288,22,10,'rgba(255,255,255,.12)');rr(700,214,Math.max(8,288*q.pedal),22,10,'#ffb347');TX('CLUTCH PEDAL '+Math.round(q.pedal*100)+'%',844,230,'700 14px system-ui,sans-serif','#10131a');
    // steps
    const sw=(SW-40-4*10)/5;for(let i=0;i<5;i++){const act=q.step===i+1,done=q.step>i+1;rr(20+i*(sw+10),272,sw,46,12,act?'#ffb347':done?'rgba(60,160,110,.55)':'rgba(255,255,255,.08)',act?'#fff':null);TX((i+1)+'  '+STEPS[i],20+i*(sw+10)+sw/2,301,'700 16px system-ui,sans-serif',act?'#1a1306':done?'#dfffe9':'#9aa7bf');}
    // speed + torque gauges
    const gauge=(x,title,rpm,tq,tqMax,col)=>{rr(x,330,480,92,14,'rgba(255,255,255,.06)',col,2);TX(title,x+16,354,'800 16px system-ui,sans-serif',col,'left');
      TX(Math.round(rpm)+' rpm',x+16,392,'800 32px system-ui,sans-serif','#fff','left');TX(Math.round(tq)+' N\u00b7m',x+250,392,'800 32px system-ui,sans-serif','#ffd27a','left');
      rr(x+16,402,200,10,5,'rgba(255,255,255,.12)');rr(x+16,402,Math.max(4,200*sat(rpm/7000)),10,5,col);rr(x+250,402,200,10,5,'rgba(255,255,255,.12)');rr(x+250,402,Math.max(4,200*sat(tq/tqMax)),10,5,'#ffb347');TX('speed',x+300,354,'600 13px system-ui,sans-serif','#9aa7bf','left');TX('torque',x+420,354,'600 13px system-ui,sans-serif','#9aa7bf','left');};
    gauge(20,'ENGINE SIDE (input)',q.rpmIn,q.tin,560,'#7fb4ff');gauge(524,'OUTPUT SHAFT  -  '+Math.round(q.kmh)+' km/h',q.rpmOut,q.tout,560,'#5be3a1');
    TX(on?`gear ${g}: ${ratio(g).toFixed(2)} : 1  =  speed divided by ${ratio(g).toFixed(2)}, torque multiplied by ${ratio(g).toFixed(2)}`:'neutral: no torque reaches the output',SW/2,438,'600 15px system-ui,sans-serif',q.rpmIn>6200?'#ff6b5b':'#8fa3c9');
    window.__clutchSchemTick=(window.__clutchSchemTick||0)+1;};
  // ---- live camera drag ----
  const dom=renderer&&renderer.domElement,drag={on:false,yaw:0,pitch:0,x:0,y:0,rel:0};
  if(dom){if(dom.__gearDrag)dom.__gearDrag();if(dom.__clutchDrag)dom.__clutchDrag();
    const dn=e=>{drag.on=true;drag.x=e.clientX;drag.y=e.clientY;try{dom.setPointerCapture(e.pointerId);}catch(_){}};
    const mv=e=>{if(!drag.on)return;drag.yaw-=(e.clientX-drag.x)*.008;if(e.pointerType==='mouse'||e.pointerType==='pen')drag.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.006,-.6,1.0);drag.x=e.clientX;drag.y=e.clientY;};
    const up=()=>{drag.on=false;drag.rel=0;};
    dom.style.touchAction='pan-y';dom.style.cursor='grab';
    dom.addEventListener('pointerdown',dn);dom.addEventListener('pointermove',mv);dom.addEventListener('pointerup',up);dom.addEventListener('pointercancel',up);
    dom.__gearDrag=()=>{dom.removeEventListener('pointerdown',dn);dom.removeEventListener('pointermove',mv);dom.removeEventListener('pointerup',up);dom.removeEventListener('pointercancel',up);dom.style.cursor='';dom.__gearDrag=null;};}
  // ---- state ----
  const SLOWG=40,RPM2R=Math.PI*2/60/SLOWG;let S;
  const reset=()=>{S={t:0,gear:1,sh:null,phIn:0,phOut:0,phCs:0,phG:0,phF:{1:0,2:0,3:0,5:0},sl:[0,0,0],lvR:0,lvO:1,drpm:2200,up:true,ct:0,pedal:0,step:0,rpmIn:2200,rpmOut:600};};
  const start=(s,to,outRpm)=>{s.sh={t:0,from:s.gear,to,out:outRpm};};
  return{start(){reset();},
  step(dt){const s=S;dt=Math.min(dt,.05);s.t+=dt;const mode=values.gmode||'demo',view=values.view||'cutaway';
    const wOutFromSpeed=(clamp(values.speed||50,5,160)/3.6/.31)*60/(Math.PI*2)*3.9;
    let outRpm;
    if(s.sh){const h=s.sh;h.t+=dt;const t=h.t;
      outRpm=h.out*(1-.02*t);
      s.pedal=t<.3?sm(t/.3):t<1.1?1:1-sm((t-1.1)/.4);
      s.step=t<.3?1:t<.6?2:t<.8?3:t<1.1?4:5;
      const rF=h.from?outRpm*ratio(h.from):800,rT=h.to?outRpm*ratio(h.to):800;s.rpmIn=lerp(rF,rT,sm((t-.55)/.5));
      s.tg=t<.4?0:h.to;
      if(t>=1.5){s.gear=h.to;s.sh=null;s.drpm=s.rpmIn;s.pedal=0;s.step=0;s.tg=s.gear;}
    }else{
      s.pedal=lerp(s.pedal,0,Math.min(1,dt*8));s.step=0;s.tg=s.gear;
      if(mode==='demo'){s.drpm+=(s.up?700:-700)*dt;
        if(s.up&&s.drpm>3500){if(s.gear<5)start(s,s.gear+1,s.drpm/ratio(s.gear));else s.up=false;}
        else if(!s.up&&s.drpm<2000){if(s.gear>1)start(s,s.gear-1,s.drpm/ratio(s.gear));else s.up=true;}
        s.rpmIn=s.gear?s.drpm:800;outRpm=s.gear?s.rpmIn/ratio(s.gear):600;
      }else{outRpm=wOutFromSpeed;s.rpmIn=s.gear?outRpm*ratio(s.gear):800;
        const want=clamp(Math.round(values.gear??1),0,5);if(want!==s.gear)start(s,want,outRpm);}
    }
    if(s.sh&&mode==='demo'===false&&false){}
    s.rpmOut=outRpm;
    // sleeves + lever
    const tgt=s.tg,off=[0,0,0];if(tgt>0)off[RAIL[tgt]]=SGN[tgt]*.17;
    for(let i=0;i<3;i++)s.sl[i]+=(off[i]-s.sl[i])*Math.min(1,dt*7);
    const lvT=tgt>0?{r:RAIL[tgt],o:LEV[tgt]}:{r:s.lvR,o:0};s.lvR+=(lvT.r-s.lvR)*Math.min(1,dt*6);s.lvO+=(lvT.o-s.lvO)*Math.min(1,dt*6);
    // phases
    const rIn=s.rpmIn*RPM2R,rOut=outRpm*RPM2R;s.phIn+=rIn*dt;s.phOut+=rOut*dt;s.phCs=-s.phIn*ZI/ZD;
    parts.in.spin.rotation.x=s.phIn;parts.cs.spin.rotation.x=s.phCs;parts.out.spin.rotation.x=s.phOut;
    let lockedGear=0;
    [1,2,3,5].forEach(n=>{const u=sat(s.sl[RAIL[n]]*SGN[n]/.17),free=-(-rIn*ZI/ZD)*ZP[n][0]/ZP[n][1],rate=lerp(free,rOut,sm(u));s.phF[n]+=rate*dt;FG[n].p.spin.rotation.x=s.phF[n];
      const lk=u>.97;if(lk)lockedGear=n;FG[n].m.emissiveIntensity=lk?.3:0;CG[n].emissiveIntensity=lk?.3:0;if(BK[n])BK[n].emissiveIntensity=u>.05&&u<.97?1.4*Math.sin(u*Math.PI):0;});
    const u4=sat(-s.sl[1]/.17);if(u4>.97)lockedGear=4;if(BK[4])BK[4].emissiveIntensity=u4>.05&&u4<.97?1.4*Math.sin(u4*Math.PI):0;
    CG[0].emissiveIntensity=lockedGear?.3:0;gm[0].emissiveIntensity=lockedGear?.3:0;
    s.phG=s.phF[lockedGear===4||!lockedGear?3:lockedGear];
    slv.forEach((g,i)=>{g.position.x=HUB[i]+s.sl[i];forkG[i].position.x=HUB[i]+s.sl[i];});
    const ar=Math.round(clamp(s.lvR,0,2));finger.position.set(HUB[ar]+s.sl[ar],1.2,RZ[ar]);
    LV.rotation.set((s.lvR-1)*-.2,0,-s.lvO*.22);
    // exploded layout + casing
    const targetE=view==='exploded'?1:0;s.E=(s.E||0)+(targetE-(s.E||0))*Math.min(1,dt*3.2);const E=sm(s.E);
    const cut=view==='cutaway';if(s.cut!==cut){s.cut=cut;mats.forEach(m=>{m.clippingPlanes=cut?[clipPlane]:null;m.side=cut?THREE.DoubleSide:(m.userData.side??m.side);m.needsUpdate=true;});}
    GU.pos.position.y=5.0*E;FR.pos.position.y=2.4*E;GC.pos.position.y=CSY-1.8*E;GO.pos.position.y=.4*E;[1,2,3,5].forEach(n=>{FG[n].p.pos.position.y=.4*E;});GI.pos.position.y=.4*E;GL.pos.position.y=-.8*E;
    casing.forEach(m=>setOp(m,view==='xray'?.13:1));
    labels.forEach(sp=>{sp.visible=(values.labels||'on')!=='off';});
    const kmh=outRpm/3.9*Math.PI*2/60*.31*3.6;
    const brk=s.pedal>.5,tin=brk?0:150,tout=brk||!s.gear?0:150*ratio(s.gear);
    { const tx=`${Math.round(s.rpmIn)}|${Math.round(tin)}|${Math.round(outRpm)}|${Math.round(tout)}`;if(tx!==lastTxt){lastTxt=tx;setText(rdIn,`IN  ${Math.round(s.rpmIn)} rpm  |  ${Math.round(tin)} N\u00b7m`,'rgba(20,50,110,.88)');setText(rdOut,`OUT  ${Math.round(outRpm)} rpm  |  ${Math.round(tout)} N\u00b7m`,'rgba(16,90,64,.88)');} }
    drawPanel({tin,tout,gear:s.gear,rpmIn:s.rpmIn,rpmOut:outRpm,kmh,phIn:s.phIn,phCs:s.phCs,phG:s.phG,lvR:s.lvR,lvO:s.lvO,pedal:s.pedal,step:s.step});
    let info=s.sh?`Shifting ${s.sh.from||'N'} → ${s.sh.to||'N'}: `+STEPS[(s.step||1)-1]+'.':s.gear?`Gear ${s.gear}: the sleeve locks gear ${s.gear} to the output shaft, so power flows input → countershaft → gear ${s.gear} → output.`:'Neutral: no gear is locked to the output shaft, so no power is transmitted.';
    const cam=values.cam||'orbit',cs=clamp((values.camspeed??100)/100,0,2.5);s.ct+=dt*cs;
    if(!drag.on){drag.rel+=dt;if(drag.rel>.8){const k=Math.min(1,dt*2.2);drag.yaw*=1-k;drag.pitch*=1-k;}}
    let az=.5+.55*Math.sin(s.ct*.12),el=.25,R=lerp(15,23,E),lx=lerp(-.4,-.4,E),ly=3.2+lerp(.9,1.8,E);
    if(cam==='side'){az=.05*Math.sin(s.ct*.3);el=.1;}
    else if(cam==='top'){az=.15*Math.sin(s.ct*.2);el=1.25;R=lerp(15,23,E);}
    else if(cam==='gears'){az=.5+.5*Math.sin(s.ct*.2);el=.2;R=lerp(10,15,E);lx=lerp(0,0,E);ly=3.2+lerp(-.6,.3,E);}
    else if(cam==='sync'){const k=RAIL[tgt||s.gear]||0;az=.6+.6*Math.sin(s.ct*.25);el=.18;R=lerp(7,11,E);lx=SHX+HUB[tgt?RAIL[tgt]:k]+.0;ly=3.2+E*.4;}
    else if(cam==='lever'){az=.5+.5*Math.sin(s.ct*.2);el=.15;R=lerp(9,13,E);lx=SHX+3.3;ly=3.2+lerp(1.6,3,E);}
    az+=drag.yaw;el=clamp(el+drag.pitch,-.2,1.4);
    return{follow:V3(lx+Math.sin(az)*Math.cos(el)*R,ly+Math.sin(el)*R,Math.cos(az)*Math.cos(el)*R),look:V3(lx,ly,0),fov:42,speed:kmh/3.6,dist:0,info,done:false};}};},

async clutch(c){const {world,setText,label,values,glowTex,renderer}=c;
  if(renderer)renderer.localClippingEnabled=true;
  const clipPlane=new THREE.Plane(new THREE.Vector3(0,0,-1),0);
  const mats=[],heat=[];const M=(m,clip=true)=>{m.userData.side=m.side;if(clip)mats.push(m);return m;};
  // ---- procedural surface detail ----
  const mott=grayTex(256,(u,v)=>150+70*(hash(Math.floor(u*96),Math.floor(v*96))-.5)+40*(hash(Math.floor(u*24),Math.floor(v*24))-.5),3);
  const conc=grayTex(512,(u,v)=>{const r=Math.hypot(u-.5,v-.5)*2;return 150+45*Math.sin(r*260)+25*(hash(Math.floor(u*200),Math.floor(v*200))-.5);},1);
  const spk=grayTex(256,(u,v)=>200+55*(hash(Math.floor(u*128),Math.floor(v*128))-.5)+25*Math.sin(u*40)*Math.sin(v*40),2);
  const iron=M(new THREE.MeshPhysicalMaterial({color:0x707479,metalness:.9,roughness:.6,roughnessMap:mott,bumpMap:mott,bumpScale:.5,envMapIntensity:1.1}));
  const mach=()=>{const m=M(new THREE.MeshPhysicalMaterial({color:0xd0d5db,metalness:1,roughness:.3,roughnessMap:conc,bumpMap:conc,bumpScale:.25,clearcoat:.2,envMapIntensity:1.5,emissive:0xff4a00,emissiveIntensity:0}));heat.push(m);return m;};
  const steel=M(new THREE.MeshPhysicalMaterial({color:0xa4abb4,metalness:1,roughness:.3,envMapIntensity:1.4}));
  const darkSteel=M(new THREE.MeshPhysicalMaterial({color:0x5f6772,metalness:.95,roughness:.36,envMapIntensity:1.2}));
  const paint=M(new THREE.MeshPhysicalMaterial({color:0x252a31,metalness:.55,roughness:.42,clearcoat:.5,clearcoatRoughness:.35,side:THREE.DoubleSide}));
  const springM=M(new THREE.MeshPhysicalMaterial({color:0xcfd3d9,metalness:1,roughness:.22,envMapIntensity:1.6}));
  const brass=M(new THREE.MeshPhysicalMaterial({color:0xc9a14a,metalness:1,roughness:.25,clearcoat:.4,envMapIntensity:1.5}));
  const lining=M(new THREE.MeshStandardMaterial({color:0x8a6743,roughness:.95,metalness:0,map:spk,bumpMap:spk,bumpScale:1.2,emissive:0xff4a00,emissiveIntensity:0}));heat.push(lining);
  const glass=M(new THREE.MeshPhysicalMaterial({color:0x9fb6d0,transparent:true,opacity:.12,roughness:.1,metalness:0,side:THREE.DoubleSide,depthWrite:false}));
  const edgeM=new THREE.LineBasicMaterial({color:0x7f9cc2,transparent:true,opacity:.5});
  const alu=M(new THREE.MeshPhysicalMaterial({color:0xb9bec6,metalness:1,roughness:.38,envMapIntensity:1.3}),false);
  const rubber=M(new THREE.MeshStandardMaterial({color:0x151618,roughness:.8,metalness:0,emissive:0xff7a18,emissiveIntensity:0}),false);
  const fluid=M(new THREE.MeshPhysicalMaterial({color:0xd9a441,transparent:true,opacity:.75,roughness:.1,emissive:0x6a3a00,emissiveIntensity:.5}),false);
  const root=new THREE.Group();root.position.y=3.3;world.add(root);
  const parts={};
  const mk=(name,x,y=0)=>{const pos=new THREE.Group();pos.position.set(x,y,0);root.add(pos);const spin=new THREE.Group();pos.add(spin);return(parts[name]={pos,spin,x0:x,y0:y});};
  const add=(grp,geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;grp.add(m);return m;};
  const hexBolt=(grp,r,h,mat,x,y,z)=>{const g=new THREE.CylinderGeometry(r,r,h,6);g.rotateZ(-Math.PI/2);return add(grp,g,mat,x,y,z);};
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];

  // ================= flywheel + crank stub (spins with engine) =================
  const FW=mk('flywheel',-1.6);
  add(FW.spin,lathe([[.16,-.32],[.46,-.32],[.5,-.3],[1.3,-.3],[1.33,-.27],[1.33,-.03],[1.3,0],[.62,0],[.6,-.03],[.6,-.07],[.2,-.07],[.16,-.09],[.16,-.32]]),iron);
  add(FW.spin,toothRing(96,1.46,1.39,1.31,.16),darkSteel,-.17);
  const ffM=mach();const ff=add(FW.spin,(()=>{const g=new THREE.RingGeometry(.62,1.2,128,1);g.rotateY(Math.PI/2);return g;})(),ffM,.003);ff.castShadow=false;
  for(let i=0;i<6;i++){const [y,z]=polar(.42,i/6*Math.PI*2+.2);hexBolt(FW.spin,.055,.06,steel,-.045,y,z);}
  add(FW.spin,lathe([[.2,-.07],[.27,-.07],[.27,.03],[.2,.03]]),brass);                       // pilot bearing
  add(FW.spin,cylX(.5,.12),steel,-.36);add(FW.spin,cylX(.32,.7),steel,-.66);                // crank flange + stub

  // ================= input shaft (spins with the gearbox side) =================
  const SH=mk('shaft',0);
  add(SH.spin,cylX(.16,2.5,40),steel,-.35);
  { const sp=new THREE.BoxGeometry(1.0,.03,.036);for(let i=0;i<24;i++){const a=i/24*Math.PI*2,m=add(SH.spin,sp,steel,-1.5,Math.cos(a)*.17,Math.sin(a)*.17);m.rotation.x=a;} }
  
  // ================= clutch disc (spins with the input shaft, floats axially) =================
  const DC=mk('disc',-1.5);
  add(DC.spin,ann(1.16,.42,.035),steel);
  const gro={slots:12,sa:.05,sr0:.7,sr1:1.12};
  add(DC.spin,ann(1.2,.64,.06,gro),lining,-.07);add(DC.spin,ann(1.2,.64,.06,gro),lining,.07);
  { const rv=new THREE.CylinderGeometry(.028,.028,.03,12);rv.rotateZ(-Math.PI/2);for(let i=0;i<18;i++)for(const sx of[-1,1]){const [y,z]=polar(.92,i/18*Math.PI*2);add(DC.spin,rv,brass,sx*.105,y,z);} }
  add(DC.spin,cylX(.3,.5,40),steel);
  add(DC.spin,ann(.68,.28,.03),darkSteel,-.05);add(DC.spin,ann(.68,.28,.03),darkSteel,.05);
  { const hx=new THREE.TubeGeometry(new Helix(.05,.3,8),160,.014,8,false);for(let i=0;i<6;i++){const a=i/6*Math.PI*2,[y,z]=polar(.5,a);const m=add(DC.spin,hx,springM,0,y,z);m.rotation.x=a;
      const [y2,z2]=polar(.5,a+Math.PI/6);add(DC.spin,new THREE.BoxGeometry(.1,.07,.03),darkSteel,0,y2,z2).rotation.x=a+Math.PI/6;} }
  // ================= pressure plate (spins with engine) =================
  const PP=mk('plate',-1.3);
  add(PP.spin,ann(1.22,.68,.2),iron);
  const pfM=mach();const pf=add(PP.spin,(()=>{const g=new THREE.RingGeometry(.7,1.2,128,1);g.rotateY(-Math.PI/2);return g;})(),pfM,-.101);pf.castShadow=false;
  add(PP.spin,ann(1.15,1.0,.4),iron,.3);
  for(let i=0;i<3;i++){const [y,z]=polar(1.27,i/3*Math.PI*2);const l=add(PP.spin,new THREE.BoxGeometry(.2,.1,.2),iron,0,y,z);l.rotation.x=i/3*Math.PI*2;}
  // ================= diaphragm spring (spins with engine; fingers flex) =================
  const PX=-.77,L_IN=.56,L_OUT=.28,LIFT=.16,RP=.82,A0=.1;
  const DP=mk('diaphragm',PX);
  const fg=(()=>{const sh=new THREE.Shape();sh.moveTo(-.045,-L_IN);sh.lineTo(.045,-L_IN);sh.lineTo(.13,0);sh.lineTo(.17,L_OUT);sh.lineTo(-.17,L_OUT);sh.lineTo(-.13,0);sh.closePath();
    const g=new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1});g.translate(0,0,-.01);g.rotateY(Math.PI/2);return g;})();
  const fingers=[];for(let i=0;i<18;i++){const pg=new THREE.Group();pg.rotation.x=i/18*Math.PI*2;const tg=new THREE.Group();tg.position.set(0,RP,0);pg.add(tg);
    const m=new THREE.Mesh(fg,darkSteel);m.castShadow=true;tg.add(m);DP.spin.add(pg);fingers.push(tg);}
  for(const sx of[-.025,.025])add(DP.spin,new THREE.TorusGeometry(RP+.02,.012,8,96).rotateY(Math.PI/2),springM,sx);
  // ================= cover (spins with engine) =================
  const CV=mk('cover',-1.6);
  add(CV.spin,lathe([[1.5,0],[1.43,.03],[1.4,.1],[1.4,1.1],[1.2,1.15],[.6,1.15]]),paint);
  add(CV.spin,lathe([[1.47,.012],[1.405,.04],[1.378,.1],[1.378,1.09],[1.2,1.135],[.6,1.135]]),paint);
  for(let i=0;i<6;i++){const [y,z]=polar(1.45,i/6*Math.PI*2+.26);hexBolt(CV.spin,.06,.06,steel,.06,y,z);}
  { const rv=cylX(.028,.3,10);for(let i=0;i<9;i++){const [y,z]=polar(RP,i/9*Math.PI*2+.17);add(CV.spin,rv,steel,.99,y,z);} }
  // straps (plate <-> cover), drawn as thin boxes updated each frame
  const strapG=new THREE.BoxGeometry(1,.012,.12);const straps=[0,1,2].map(i=>{const m=new THREE.Mesh(strapG,springM);m.castShadow=true;root.add(m);return m;});
  const strapSpin=new THREE.Group();root.add(strapSpin);straps.forEach(m=>{root.remove(m);strapSpin.add(m);});

  // ================= release bearing + collar (axial slide on guide tube) =================
  const RB=mk('bearing',-.714);
  const rbSpin=RB.spin;
  add(RB.pos,lathe([[.36,0],[.36,.16],[.3,.16],[.3,0]]),steel);                              // outer race
  add(rbSpin,lathe([[.26,0],[.26,.16],[.21,.16],[.21,0]]),steel);                            // inner race (turns with fingers)
  { const bg=new THREE.SphereGeometry(.04,10,8);for(let i=0;i<10;i++){const [y,z]=polar(.285,i/10*Math.PI*2);add(rbSpin,bg,brass,.08,y,z);} }
  add(RB.pos,lathe([[.37,.16],[.37,.36],[.31,.36],[.31,.16]]),paint);
  add(RB.pos,lathe([[.46,.36],[.46,.42],[.31,.42],[.31,.36]]),paint);
  const guide=new THREE.Mesh(cylX(.26,1.1,40),darkSteel);guide.position.set(.0,0,0);guide.castShadow=true;root.add(guide);
  // ================= fork + slave cylinder =================
  const FK=mk('fork',-.3,-1.1);const ARM_U=.64,ARM_L=.6;
  const fkP=new THREE.Group();FK.pos.add(fkP);
  add(FK.pos,new THREE.SphereGeometry(.1,20,16),brass);add(FK.pos,new THREE.CylinderGeometry(.045,.045,.5,12),steel,0,-.25,0);
  for(const z of[-.26,.26]){const a=add(fkP,new THREE.BoxGeometry(.07,ARM_U,.06),paint,0,ARM_U/2,z);add(fkP,new THREE.BoxGeometry(.12,.1,.07),steel,0,ARM_U,z);add(fkP,new THREE.BoxGeometry(.07,.08,.52),paint,0,.04,0).position.z=0;}
  add(fkP,new THREE.BoxGeometry(.07,ARM_L,.1),paint,0,-ARM_L/2,0);add(fkP,new THREE.SphereGeometry(.07,14,12),brass,0,-ARM_L,0);
  const slave=add(root,cylX(.13,.7,32),paint,-1.1,-1.7,0);slave.castShadow=true;
  add(root,cylX(.15,.06,32),steel,-.73,-1.7,0);
  const rodGeo=cylX(.045,1,16);const rod=add(root,rodGeo,steel,-.75,-1.7,0);
  // ================= hydraulic circuit: pedal, master cylinder, hose =================
  const PD=mk('pedal',-4.3,-.8);
  PD.pos.remove(PD.spin);const pedArm=new THREE.Group();PD.pos.add(pedArm);
  add(pedArm,new THREE.BoxGeometry(.1,1.55,.14),paint,0,-.775,0);add(pedArm,new THREE.BoxGeometry(.34,.1,.5),darkSteel,-.04,-1.55,0);add(PD.pos,new THREE.SphereGeometry(.09,14,12),brass);
  for(let i=0;i<5;i++)add(pedArm,new THREE.BoxGeometry(.02,.025,.46),steel,-.04,-1.6,0).position.x=-.14+i*.04+.02;
  const MC=mk('master',-3.15,-1.7);MC.pos.position.z=-2.6;PD.pos.position.z=-2.6;
  add(MC.pos,cylX(.16,.9,32),alu);add(MC.pos,cylX(.19,.08,32),steel,-.44);add(MC.pos,cylX(.19,.08,32),steel,.44);
  const rsv=add(MC.pos,new THREE.CylinderGeometry(.17,.17,.3,28),glass,.08,.33,0);rsv.castShadow=false;
  const lvl=add(MC.pos,new THREE.CylinderGeometry(.155,.155,.2,24),fluid,.08,.27,0);
  add(MC.pos,new THREE.CylinderGeometry(.06,.06,.08,14),paint,.08,.5,0);
  const mrod=add(root,cylX(.03,1,12),steel,-4,-1.7,-2.6);
  const hoseC=new THREE.CatmullRomCurve3([V3(-1.45,-1.7,0),V3(-1.7,-1.98,-.5),V3(-2.2,-1.98,-1.8),V3(-2.7,-1.75,-2.6)]);
  const hose=new THREE.Mesh(new THREE.TubeGeometry(hoseC,48,.035,10,false),rubber);hose.castShadow=true;root.add(hose);
  const dots=[];{const dg=new THREE.SphereGeometry(.03,8,6),dm=new THREE.MeshBasicMaterial({color:0xffc060,transparent:true,opacity:.9});for(let i=0;i<8;i++){const d=new THREE.Mesh(dg,dm);root.add(d);dots.push(d);}}

  // ================= casings: opaque shells (ghosted in x-ray, clipped in cutaway) =================
  const casing=[];
  const caseMat=(color,metal=.85,rough=.5,bump=.3)=>{const m=M(new THREE.MeshPhysicalMaterial({color,metalness:metal,roughness:rough,roughnessMap:mott,bumpMap:mott,bumpScale:bump,clearcoat:.15,clearcoatRoughness:.5,envMapIntensity:1.25,side:THREE.DoubleSide}));casing.push(m);return m;};
  const shell=(grp,geo,mat,x=0,y=0,z=0)=>{const m=add(grp,geo,mat,x,y,z);m.castShadow=false;return m;};
  const bellM=caseMat(0x9aa2ad,.9,.48),alM=caseMat(0xa3abb5,.9,.46),blockM=caseMat(0x41474f,.85,.62),headM=caseMat(0xaeb5be,.92,.44),coverM=caseMat(0x20252c,.55,.5),panM=caseMat(0x7a828c,.85,.52);
  const setOp=(m,o)=>{const tr=o<.99;if(m.transparent!==tr){m.transparent=tr;m.depthWrite=!tr;m.needsUpdate=true;}m.opacity=o;};
  const exhM=M(new THREE.MeshPhysicalMaterial({color:0x6e5b4b,metalness:.9,roughness:.5,envMapIntensity:1.1}));
  const coilM=M(new THREE.MeshStandardMaterial({color:0x17191d,roughness:.5,metalness:.3}));
  const redM=M(new THREE.MeshStandardMaterial({color:0xc2392b,roughness:.5,metalness:.2}));
  const pistM=M(new THREE.MeshPhysicalMaterial({color:0xc4c9d0,metalness:1,roughness:.3,envMapIntensity:1.5}));
  const tube=(pts,r,mat,grp)=>add(grp,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],p[1],p[2]))),40,r,12,false),mat);
  // ---- bell housing ----
  const HS=mk('housing',0);
  shell(HS.pos,lathe([[1.9,-2.3],[1.95,-2.25],[1.95,.3],[1.25,.95],[.78,.95],[.78,1.3]],72),bellM);
  for(const x of[-1.6,-.9,-.2]){const t=new THREE.TorusGeometry(1.96,.045,8,96);t.rotateY(Math.PI/2);shell(HS.pos,t,bellM,x);}
  // ================= ENGINE: inline four-cylinder =================
  const BX0=-8.15,BX1=-2.3,BCX=(BX0+BX1)/2,CY=[-1.5,-.5,.5,1.5].map(k=>BCX+k*1.35);
  const CR=.5,LR=1.5,PH=[0,Math.PI,Math.PI,0],FIRE=[0,3*Math.PI,Math.PI,2*Math.PI];
  const ENG=mk('engine',0),HD=mk('head',0),VC=mk('vcover',0),PAN=mk('pan',0),CRK=mk('crank',0);
  { const g=shellGeo(5.85,2.6,.22,3.7);g.translate(BCX,-1.1,0);shell(ENG.pos,g,blockM); }
  shell(ENG.pos,rbox(.3,4.0,2.3,.12),alM,BX0-.2,1.0,0);                                    // timing cover
  { const liner=new THREE.CylinderGeometry(.66,.66,2.25,48,1,true);CY.forEach(x=>add(ENG.pos,liner,darkSteel,x,1.475,0)); }
  for(let k=-2;k<=2;k++)add(ENG.pos,rbox(.55,.22,1.5,.05),iron,BCX+k*1.35,-1.0,0);          // main bearing caps
  // ---- crankshaft ----
  { const cwG={};const cw=b=>{const key=Math.round(b*100);if(cwG[key])return cwG[key];const sh=new THREE.Shape(),a0=b-1.0,a1=b+1.0,P=(rad,a)=>[-rad*Math.sin(a),rad*Math.cos(a)];
      sh.moveTo(...P(.15,a0));for(let t=0;t<=16;t++)sh.lineTo(...P(.84,a0+(a1-a0)*t/16));sh.lineTo(...P(.15,a1));sh.closePath();
      const g=new THREE.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:1});g.translate(0,0,-.1);g.rotateY(Math.PI/2);return cwG[key]=g;};
    add(CRK.spin,cylX(.3,6.0,40),steel,BCX+.05);
    CY.forEach((x,i)=>{const [py,pz]=polar(CR,PH[i]);add(CRK.spin,cylX(.25,.56,32),steel,x,py,pz);
      for(const sx of[-.34,.34]){add(CRK.spin,cylX(.46,.2,36),steel,x+sx,0,0);add(CRK.spin,cw(PH[i]+Math.PI),darkSteel,x+sx,0,0);} });
    add(CRK.spin,cylX(.72,.3,48),darkSteel,BX0-.55);
    for(let k=0;k<3;k++){const t=new THREE.TorusGeometry(.73,.03,6,64);t.rotateY(Math.PI/2);add(CRK.spin,t,steel,BX0-.55+(k-1)*.09);}
    for(let k=0;k<4;k++){const [y,z]=polar(.5,k/4*Math.PI*2);hexBolt(CRK.spin,.06,.1,steel,BX0-.7,y,z);} }
  // ---- pistons + connecting rods ----
  const pis=[],rods=[];
  CY.forEach((x,i)=>{const p=new THREE.Group();p.position.set(x,2,0);ENG.pos.add(p);pis.push(p);
    add(p,new THREE.CylinderGeometry(.62,.62,.85,48),pistM,0,.05,0);
    add(p,new THREE.CylinderGeometry(.5,.5,.04,40),steel,0,.5,0);
    for(const y of[.32,.2,.08]){const t=new THREE.TorusGeometry(.62,.022,6,64);t.rotateX(Math.PI/2);add(p,t,darkSteel,0,y,0);}
    add(p,cylX(.14,1.05,24),steel,0,0,0);
    const r=new THREE.Group();r.position.x=x;ENG.pos.add(r);
    const beam=add(r,new THREE.BoxGeometry(.2,1,.13),steel);
    const bigEnd=add(r,lathe([[.34,-.13],[.34,.13],[.26,.13],[.26,-.13]],40),steel);
    const small=add(r,lathe([[.19,-.1],[.19,.1],[.14,.1],[.14,-.1]],24),steel);
    rods.push({beam,bigEnd,small}); });
  const flash=CY.map(x=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffb050,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));sp.scale.set(1.6,1.6,1);sp.position.set(x,2.5,0);ENG.pos.add(sp);return sp;});
  // ---- cylinder head, camshafts, valves ----
  shell(HD.pos,rbox(5.85,1.2,2.4,.12),headM,BCX,3.2,0);
  const camG=[.45,-.45].map((z,k)=>{const g=new THREE.Group();g.position.set(0,3.7,z);HD.pos.add(g);add(g,cylX(.13,5.6,24),steel,BCX,0,0);
    CY.forEach((x,i)=>{const lg=new THREE.Group();lg.position.x=x;lg.rotation.x=k===0?(-FIRE[i]/2-.25*Math.PI):(.25*Math.PI-FIRE[i]/2);g.add(lg);add(lg,cylX(.2,.26,28),k===0?brass:steel,0,.08,0);});return g;});
  const valves=[];
  CY.forEach((x,i)=>{[.45,-.45].forEach((z,k)=>{const v=new THREE.Group();v.position.set(x,0,z);HD.pos.add(v);
    add(v,new THREE.CylinderGeometry(.05,.05,.85,12),steel,0,3.0,0);add(v,new THREE.CylinderGeometry(.27,.07,.1,28),k===0?brass:steel,0,2.58,0);add(v,new THREE.CylinderGeometry(.15,.15,.1,20),darkSteel,0,3.44,0);
    const sp=new THREE.TubeGeometry(new Helix(.15,.6,7),140,.017,6,false);sp.rotateX(Math.PI/2);const spm=add(HD.pos,sp,springM,x,3.05,z);valves.push({v,k,i,spm});});});
  // ---- valve cover + ignition coils ----
  shell(VC.pos,rbox(5.3,.34,1.75,.14),coverM,BCX,3.97,0);
  CY.forEach(x=>{add(VC.pos,new THREE.CylinderGeometry(.17,.19,.5,20),coilM,x,4.38,0);add(VC.pos,new THREE.CylinderGeometry(.13,.13,.1,16),redM,x,4.68,0);});
  add(VC.pos,new THREE.CylinderGeometry(.22,.22,.12,24),alM,BX0+.7,4.2,.4);
  // ---- intake (front) and exhaust (rear) manifolds ----
  CY.forEach((x,i)=>{tube([[x,3.0,1.15],[x,3.0,1.5],[x,3.0,1.95]],.2,alM,HD.pos);
    tube([[x,3.0,-1.15],[x,2.8,-1.65],[x+(-3.0-x)*.5,2.3,-1.95],[-3.0,1.7-.04*i,-2.05]],.14,exhM,HD.pos);});
  add(HD.pos,cylX(.4,4.9,32),alM,BCX+.1,3.0,2.05);add(HD.pos,cylX(.3,.5,24),steel,BX0+.25,3.0,2.05);
  tube([[-3.0,1.7,-2.05],[-2.75,1.2,-2.0],[-2.45,.6,-1.9]],.2,exhM,HD.pos);
  // ---- oil pan ----
  shell(PAN.pos,rbox(5.3,.95,2.4,.22),panM,BCX,-1.55,0);add(PAN.pos,new THREE.CylinderGeometry(.1,.1,.1,12),steel,BCX,-2.05,0);
  // ================= GEARBOX: five-speed with synchronisers =================
  const GX={in:1.45,sa:1.95,g3:2.4,g2:2.85,sb:3.3,g1:3.75,g5:4.2,sc:4.6},RC={1:.394,2:.543,3:.66,5:.806},RM={1:.756,2:.607,3:.49,5:.344},RI=.4,RD=.75,CSY=-1.15;
  const GXP=[];const gmk=n=>{const p=mk(n,0);GXP.push(p);return p;};
  const GI=gmk('gbin'),GO=gmk('gbout'),GC=gmk('gcs'),FRK=gmk('gbfork'),GU=mk('gbup',0),GLO=mk('gblo',0),GT=mk('gbtail',0);
  const gearM=()=>M(new THREE.MeshPhysicalMaterial({color:0xc2c8d0,metalness:1,roughness:.28,envMapIntensity:1.5,emissive:0x00e08a,emissiveIntensity:0}));
  // input shaft stub + input gear
  add(GI.spin,cylX(.16,.9,24),steel,1.15);add(GI.spin,gearGeo(RI,.34,.16),gearM(),GX.in);add(GI.spin,toothRing(16,.38,.33,.16,.12),steel,GX.in+.25);
  // output (main) shaft + synchro hubs/sleeves + flange to the propshaft
  add(GO.spin,cylX(.2,4.95,32),steel,3.825);
  const slv=[GX.sa,GX.sb,GX.sc].map(hx=>{add(GO.spin,cylX(.33,.3,32),darkSteel,hx);for(const sx of[-.18,.18])add(GO.spin,lathe([[.34,-.04],[.34,.04],[.3,.04],[.3,-.04]],40),brass,hx+sx);
    const g=new THREE.Group();g.position.x=hx;GO.spin.add(g);add(g,lathe([[.47,-.13],[.47,.13],[.41,.13],[.41,-.13]],48),steel);const t=new THREE.TorusGeometry(.47,.035,8,48);t.rotateY(Math.PI/2);add(g,t,brass);return g;});
  add(GO.spin,cylX(.62,.16,40),darkSteel,6.35);for(let k=0;k<6;k++){const [y,z]=polar(.45,k/6*Math.PI*2);hexBolt(GO.spin,.05,.08,steel,6.46,y,z);}add(GO.spin,cylX(.2,.95,24),steel,6.95);
  // gears free to spin on the output shaft
  const FG={};[[1,GX.g1,.17],[2,GX.g2,-.17],[3,GX.g3,-.17],[5,GX.g5,.17]].forEach(([n,x,dg])=>{const p=gmk('gm'+n),m=gearM();add(p.spin,gearGeo(RM[n],.28,.2),m,x);add(p.spin,toothRing(16,.38,.33,.2,.1),steel,x+(n===1?-.17:n===2?.17:n===3?-.17:.17));FG[n]={p,m};});
  // countershaft and its fixed gears
  GC.spin.position.y=CSY;add(GC.spin,cylX(.2,3.6,28),steel,3.2,0,0);[[GX.in,RD],[GX.g3,RC[3]],[GX.g2,RC[2]],[GX.g1,RC[1]],[GX.g5,RC[5]]].forEach(([x,r])=>add(GC.spin,gearGeo(r,.3,.2),gearM(),x,0,0));
  // selector rail and forks
  add(FRK.pos,cylX(.07,3.4,12),steel,3.3,1.0,0);
  const forkG=[GX.sa,GX.sb,GX.sc].map(hx=>{const g=new THREE.Group();g.position.x=hx;FRK.pos.add(g);const t=new THREE.TorusGeometry(.54,.05,8,28,Math.PI);t.rotateY(Math.PI/2);add(g,t,brass);add(g,new THREE.CylinderGeometry(.05,.05,.46,10),steel,0,.77,0);add(g,new THREE.BoxGeometry(.16,.16,.2),darkSteel,0,1.0,0);return g;});
  // case halves + tail housing
  shell(GLO.pos,rbox(4.15,1.8,2.6,.14),alM,3.0,-1.4,0);shell(GLO.pos,rbox(4.3,.1,2.75,.03),alM,3.0,-.52,0);
  shell(GU.pos,rbox(4.15,1.95,2.6,.14),alM,3.0,.4,0);add(GU.pos,new THREE.CylinderGeometry(.1,.1,.1,12),steel,4.3,1.42,.5);
  for(let k=0;k<4;k++)for(const z of[-1.36,1.36]){shell(GLO.pos,rbox(.14,1.3,.12,.03),alM,1.7+k*.95,-1.4,z);shell(GU.pos,rbox(.14,1.4,.12,.03),alM,1.7+k*.95,.45,z);}
  shell(GT.pos,lathe([[.82,5.05],[.7,5.25],[.56,5.7],[.54,6.15]],60),alM);
  add(root,new THREE.CircleGeometry(13,96).rotateX(-Math.PI/2),M(new THREE.MeshStandardMaterial({color:0x151b26,roughness:.75,metalness:.2}),false),0,-2.95,0).receiveShadow=true;
  root.children[root.children.length-1].castShadow=false;
  // ================= glow + labels =================
  const GL=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff7a20,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));GL.scale.set(3.4,3.4,1);root.add(GL);
  const hud=label('',{w:64,h:16,fs:10});hud.visible=false;
  const SW=1024,SH2=404,scv=document.createElement('canvas');scv.width=SW;scv.height=SH2;const sg=scv.getContext('2d');
  const stex=new THREE.CanvasTexture(scv);stex.colorSpace=THREE.SRGBColorSpace;stex.anisotropy=4;
  const schem=new THREE.Sprite(new THREE.SpriteMaterial({map:stex,transparent:true,depthTest:false,depthWrite:false}));schem.renderOrder=999;
  const cam0=null;window.__clutchSchem=scv;
  const rr=(x,y,w,h,r,fill,stroke,lw=3)=>{sg.beginPath();sg.moveTo(x+r,y);sg.arcTo(x+w,y,x+w,y+h,r);sg.arcTo(x+w,y+h,x,y+h,r);sg.arcTo(x,y+h,x,y,r);sg.arcTo(x,y,x+w,y,r);sg.closePath();if(fill){sg.fillStyle=fill;sg.fill();}if(stroke){sg.strokeStyle=stroke;sg.lineWidth=lw;sg.stroke();}};
  const TX=(t,x,y,f,col,al='center')=>{sg.font=f;sg.fillStyle=col;sg.textAlign=al;sg.fillText(t,x,y);};
  const gearD=(x,y,r,ph,n,col,hi)=>{sg.save();sg.translate(x,y);sg.rotate(ph);sg.fillStyle=col;sg.strokeStyle=hi?'#fff':'rgba(255,255,255,.35)';sg.lineWidth=hi?3:1.5;sg.beginPath();for(let i=0;i<n;i++){const a=i/n*Math.PI*2,w=Math.PI/n*.5;sg.lineTo(Math.cos(a-w)*r,Math.sin(a-w)*r);sg.lineTo(Math.cos(a-w*.7)*(r+7),Math.sin(a-w*.7)*(r+7));sg.lineTo(Math.cos(a+w*.7)*(r+7),Math.sin(a+w*.7)*(r+7));sg.lineTo(Math.cos(a+w)*r,Math.sin(a+w)*r);}sg.closePath();sg.fill();sg.stroke();sg.fillStyle='rgba(0,0,0,.45)';sg.beginPath();sg.arc(0,0,r*.35,0,Math.PI*2);sg.fill();sg.strokeStyle='#fff';sg.lineWidth=3;sg.beginPath();sg.moveTo(0,0);sg.lineTo(r*.8,0);sg.stroke();sg.restore();};
  const shaftLine=(x1,x2,y,ph,col)=>{sg.fillStyle=col;sg.fillRect(x1,y-7,x2-x1,14);sg.save();sg.beginPath();sg.rect(x1,y-7,x2-x1,14);sg.clip();sg.strokeStyle='rgba(0,0,0,.55)';sg.lineWidth=3;for(let x=x1-40+((ph*14)%20);x<x2+40;x+=20){sg.beginPath();sg.moveTo(x,y-8);sg.lineTo(x+8,y+8);sg.stroke();}sg.restore();};
  const flowDash=(x1,x2,y,str,t,col)=>{sg.save();sg.setLineDash([16,12]);sg.lineDashOffset=-t*120*(.3+str);sg.lineWidth=4+8*str;sg.strokeStyle=col;sg.globalAlpha=.25+.75*str;sg.lineCap='round';sg.beginPath();sg.moveTo(x1,y);sg.lineTo(x2,y);sg.stroke();sg.restore();};
  const drawSchem=(q)=>{sg.clearRect(0,0,SW,SH2);rr(4,4,SW-8,SH2-8,26,'rgba(8,12,20,.92)','rgba(130,160,210,.35)',2);
    const tf=sat(Math.abs(q.T)/110),yc=186,ratio=q.ratio,flow=q.cl>.04&&tf>.02;
    // power flow bar on top
    TX('POWER FLOW',24,34,'700 17px system-ui,sans-serif','#8fa3c9','left');
    flowDash(150,330,30,sat(.25+q.thr*.8),q.t,'#ffb347');
    if(flow)flowDash(330,880,30,tf,q.t,'#ffb347');
    else{sg.strokeStyle='#ff6b5b';sg.lineWidth=6;sg.lineCap='round';sg.beginPath();sg.moveTo(352,18);sg.lineTo(376,42);sg.moveTo(376,18);sg.lineTo(352,42);sg.stroke();TX('no power reaches the wheels',620,36,'700 18px system-ui,sans-serif','#ff8a7a');}
    // ENGINE
    rr(20,70,250,230,16,'rgba(40,64,112,.55)','rgba(120,160,255,.7)');
    TX('ENGINE',145,96,'800 22px system-ui,sans-serif','#9fc0ff');
    const cx=100,cy=250,ph=q.phE;
    for(const [dx,off] of [[-0,0],[1,Math.PI]]){const px=cx-26+dx*52;sg.fillStyle='#16203a';sg.fillRect(px-17,112,34,70);const py=Math.cos(ph+off)*18;const fire=Math.sin(ph+off)<-.8&&q.thr>.05;sg.fillStyle=fire?'#ffb347':'#8aa0c8';sg.fillRect(px-15,138+py,30,16);sg.strokeStyle='#c9d6f2';sg.lineWidth=5;sg.beginPath();sg.moveTo(px,148+py);sg.lineTo(cx+Math.sin(ph+off)*-0+(dx?26:-26)*0+Math.cos(ph+off+Math.PI/2)*0+(dx?18:-18)*Math.sin(ph+off+Math.PI*0)*0,cy+Math.sin(ph+off+Math.PI/2)*0);sg.stroke();}
    // crank + rods (simple)
    sg.save();sg.translate(cx,cy);sg.rotate(ph);sg.fillStyle='#5b7bbf';sg.beginPath();sg.arc(0,0,26,0,7);sg.fill();sg.fillStyle='#fff';sg.beginPath();sg.arc(18,0,6,0,7);sg.fill();sg.restore();
    // flywheel
    sg.save();sg.translate(218,cy);sg.rotate(ph);sg.fillStyle='#8aa0c8';sg.beginPath();sg.arc(0,0,34,0,7);sg.fill();sg.strokeStyle='#e8f0ff';sg.lineWidth=4;sg.beginPath();for(let i=0;i<24;i++){const a=i/24*7;sg.moveTo(Math.cos(a)*34,Math.sin(a)*34);sg.lineTo(Math.cos(a)*40,Math.sin(a)*40);}sg.stroke();sg.strokeStyle='#223';sg.lineWidth=5;sg.beginPath();sg.moveTo(0,0);sg.lineTo(28,0);sg.stroke();sg.restore();
    TX('crankshaft',cx,cy+44,'600 15px system-ui,sans-serif','#cfd8ec');TX('flywheel',218,cy+58,'600 15px system-ui,sans-serif','#cfd8ec');
    TX(q.rpmE+' rpm',145,290,'800 28px system-ui,sans-serif','#fff');
    // CLUTCH
    const gap=4+q.l*58,mx=312,lx=mx-gap/2-14,rx=mx+gap/2;
    sg.save();sg.translate(0,yc+8);sg.fillStyle='#8aa0c8';sg.fillRect(lx,-62,14,124);sg.fillStyle=q.temp>200?'#e0762a':'#b98a52';sg.fillRect(rx,-52,18,104);sg.fillStyle='#6b7aa0';sg.fillRect(rx+18+gap*.0,-8,6,16);sg.restore();
    // pressure plate + spring
    sg.fillStyle='#7f93ba';sg.fillRect(rx+22,yc-52,12+q.l*0,104);
    sg.strokeStyle='#ffd27a';sg.lineWidth=4;sg.beginPath();for(let i=0;i<7;i++){sg.moveTo(rx+40+(q.l*10),yc-48+i*16);sg.lineTo(rx+58,yc-40+i*16);}sg.stroke();
    TX('CLUTCH',mx+10,96,'800 22px system-ui,sans-serif',q.col);
    TX('flywheel',lx+8,yc-78+8,'600 14px system-ui,sans-serif','#cfd8ec');TX('disc',rx+9,yc-70+8,'600 14px system-ui,sans-serif','#e9c88a');
    sg.strokeStyle='#ffb347';sg.lineWidth=3;if(q.l>.04){sg.beginPath();sg.moveTo(mx+10,yc+86);sg.lineTo(mx+10,yc+70-q.l*0);sg.stroke();}
    TX(q.l>.6?'pedal DOWN: plate pulled away':q.l>.04?'pedal easing: disc slips':'pedal UP: spring presses disc',mx+10,yc+112,'600 15px system-ui,sans-serif','#cfd8ec');
    rr(mx-42,yc+122,104,16,8,'rgba(255,255,255,.12)');rr(mx-42,yc+122,Math.max(6,104*q.pedal),16,8,'#ffb347');
    // input shaft from disc into gearbox
    shaftLine(rx+58,438,yc,q.phD*1.3,'#6ee7b7');
    // GEARBOX
    rr(430,70,290,230,16,'rgba(24,84,70,.45)','rgba(110,220,180,.7)');
    TX('GEARBOX',575,96,'800 22px system-ui,sans-serif','#9fe8cc');
    const pd=q.phD;
    gearD(480,yc-30,30,pd,14,'#3aa98a',true);                              // input gear
    shaftLine(438,480,yc-30,pd*1.3,'#6ee7b7');
    gearD(500,yc+52,40,-pd*30/40,18,'#2f8f7a',true);                      // countershaft gear A
    gearD(590,yc+52,30,-pd*30/40,13,'#2f8f7a',false);                     // countershaft gear B
    gearD(640,yc+52,24,-pd*30/40,11,'#2f8f7a',false);
    const po=pd/Math.max(ratio,.3)*1.0;
    gearD(590,yc-34,38,po,17,'#4fc9a8',true);                              // selected output gear
    shaftLine(540,700,yc-34,po*1.3,'#6ee7b7');
    TX('gear '+q.gear+'  -  '+ratio.toFixed(1)+' : 1',575,288,'700 17px system-ui,sans-serif','#fff');
    TX(q.rpmD+' rpm in',480,yc-72,'600 14px system-ui,sans-serif','#cfe');TX('countershaft',560,yc+100,'600 14px system-ui,sans-serif','#cfe');
    // PROP SHAFT + DIFF
    shaftLine(700,790,yc-34,po*1.3,'#6ee7b7');
    const wph=q.phD/Math.max(ratio*3.9,.5);
    gearD(810,yc-34,24,wph*3.9,12,'#3aa98a',true);TX('final drive',810,yc+4,'600 14px system-ui,sans-serif','#cfe');
    // WHEEL
    const wx=900,wy=yc-10,wr=66;
    sg.save();sg.translate(wx,wy);sg.rotate(wph);sg.fillStyle='#14171d';sg.beginPath();sg.arc(0,0,wr,0,7);sg.fill();sg.strokeStyle='#3a3f4a';sg.lineWidth=7;for(let i=0;i<20;i++){const a=i/20*7;sg.beginPath();sg.moveTo(Math.cos(a)*(wr-6),Math.sin(a)*(wr-6));sg.lineTo(Math.cos(a)*(wr+1),Math.sin(a)*(wr+1));sg.stroke();}sg.fillStyle='#aeb7c6';sg.beginPath();sg.arc(0,0,wr-18,0,7);sg.fill();sg.strokeStyle='#59627a';sg.lineWidth=7;for(let i=0;i<5;i++){sg.rotate(7/5);sg.beginPath();sg.moveTo(0,0);sg.lineTo(wr-20,0);sg.stroke();}sg.fillStyle='#fff';sg.beginPath();sg.arc(wr-8,0,5,0,7);sg.fill();sg.restore();
    sg.strokeStyle='#59627a';sg.lineWidth=3;sg.beginPath();sg.moveTo(780,wy+wr+4);sg.lineTo(1006,wy+wr+4);sg.stroke();sg.strokeStyle='#8fa3c9';sg.lineWidth=3;sg.setLineDash([20,16]);sg.lineDashOffset=-wph*wr*1.0;sg.beginPath();sg.moveTo(780,wy+wr+16);sg.lineTo(1006,wy+wr+16);sg.stroke();sg.setLineDash([]);
    const kmh=Math.abs(wph*SLOW*(.31)*3.6/ (1)) ;
    TX('WHEEL',wx,96,'800 22px system-ui,sans-serif','#cfd8ec');
    TX(Math.round(q.kmh)+' km/h',wx,yc+126,'800 26px system-ui,sans-serif','#fff');
    // STATUS
    TX(q.st,SW/2,352,'800 28px system-ui,sans-serif',q.col);
    TX('torque to gearbox '+Math.abs(q.T).toFixed(0)+' N·m   |   clamp '+(q.cl*100).toFixed(0)+'%   |   clutch '+q.temp.toFixed(0)+'°C',SW/2,384,'600 20px system-ui,sans-serif','#cfd8ec');
    stex.needsUpdate=true;};
  const L=(name,txt,gx,gy)=>{const p=parts[name],sp=label(txt,{w:210,h:44,fs:22});sp.scale.multiplyScalar(.6);sp.material.depthTest=true;sp.renderOrder=5;sp.position.set(gx-p.x0,gy-p.y0,.4);p.pos.add(sp);return sp;};
  const Lg=(txt,part,x,y,z=.3)=>{const sp=label(txt,{w:210,h:44,fs:22});sp.scale.multiplyScalar(.6);sp.material.depthTest=true;sp.renderOrder=5;sp.position.set(x,y,z);part.pos.add(sp);return sp;};
  const labels=[L('flywheel','Flywheel',-1.8,2.35),L('plate','Pressure plate',-.7,2.95),L('diaphragm','Diaphragm spring',.3,2.35),L('bearing','Release bearing',1.3,2.95),L('shaft','Input shaft',-.2,3.55),L('disc','Clutch disc',-1.9,-2.5),L('fork','Release fork',-.1,-2.5),L('master','Master cylinder',-3.2,-2.45),L('pedal','Clutch pedal',-4.6,-3.05),
    Lg('Piston',ENG,CY[1],2.0),Lg('Connecting rod',ENG,CY[2],.9),Lg('Crankshaft',CRK,CY[0],-.9),Lg('Cylinder head',HD,-7.6,4.7,1.2),Lg('Camshaft',HD,-5.2,3.7,.5),Lg('Valve',HD,CY[2],3.0,.5),Lg('Engine block',ENG,-8.9,1.2,1.4),Lg('Oil pan',PAN,-4.3,-2.5,1.4),
    Lg('Gearbox case',GU,3.5,1.9,1.5),Lg('Countershaft',GC,3.0,-2.6,.4),Lg('Synchro sleeve',GO,3.3,.85,.4),Lg('Output shaft',GO,5.6,.6,.5),Lg('To the wheels',GO,7.0,.75,.4)];
  // ================= state / model =================
  const RATIO=[0,3.6,2.1,1.4,1.0,.8],FD=3.9,RW=.31,MASS=1100,JE=.22,TPEAK=150,TCMAX=270,SLOW=40;
  let S;const D2R=Math.PI*2/60;
  const reset=()=>{S={t:0,we:850*D2R,wd:0,phE:0,phD:0,temp:25,stalled:false,stallT:0,gear:1,l:1,p:1,thr:0,mode:'',cyc:-1,E:0,hold:0,tc:1,slip:0,rbT:0,brake:0,pv:0,pp:0,sl:{a:0,b:0,c:0}};};
  const demo=(s,mode)=>{let p=0,thr=0,g=s.gear,brake=0;const T=mode==='pull'?11:7.5,tt=s.t%T,cyc=Math.floor(s.t/T);
    if(mode==='pull'){
      if(cyc!==s.cyc){s.cyc=cyc;s.gear=1;}
      if(tt<1.0){p=1;thr=0;}else if(tt<2.2){p=1;thr=sm((tt-1)/1.2)*.38;}
      else if(tt<3.0){p=lerp(1,.3,sm((tt-2.2)/.8));thr=.38;}else if(tt<5.4){p=lerp(.3,.12,sm((tt-3)/2.4));thr=.38;}
      else if(tt<5.9){p=lerp(.12,0,(tt-5.4)/.5);thr=.38;}else if(tt<8.5){p=0;thr=.3;}
      else if(tt<9.3){p=0;thr=0;brake=.7;}else {p=sm((tt-9.3)/.6);thr=0;brake=.9;}
      g=1;
    }else{
      const seq=[2,3,4,3];
      if(cyc!==s.cyc){s.cyc=cyc;s.base=seq[cyc%4];s.target=seq[(cyc+1)%4];}
      const b=s.base,tg=s.target;
      if(tt<.5){p=sm(tt/.5);thr=lerp(.32,0,tt/.5);g=b;}
      else if(tt<1.1){p=1;thr=0;g=tt>.8?tg:b;}
      else if(tt<1.8){p=lerp(1,.28,sm((tt-1.1)/.7));thr=.22;g=tg;}
      else if(tt<2.6){p=lerp(.28,0,sm((tt-1.8)/.8));thr=.3;g=tg;}
      else{p=0;thr=.32;g=tg;}
      if(tt>=T-.02)g=tg;
    }
    return{p,thr,g,brake};};
  // ----- live camera drag: rotate by dragging; after release the preset movement resumes -----
  const dom=renderer&&renderer.domElement,drag={on:false,yaw:0,pitch:0,x:0,y:0,rel:0};
  if(dom){if(dom.__clutchDrag)dom.__clutchDrag();
    const dn=e=>{drag.on=true;drag.x=e.clientX;drag.y=e.clientY;try{dom.setPointerCapture(e.pointerId);}catch(_){}};
    const mv=e=>{if(!drag.on)return;drag.yaw-=(e.clientX-drag.x)*.008;if(e.pointerType==='mouse'||e.pointerType==='pen')drag.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.006,-.6,1.0);drag.x=e.clientX;drag.y=e.clientY;};
    const up=()=>{drag.on=false;drag.rel=0;};
    dom.style.touchAction='pan-y';dom.style.cursor='grab';
    dom.addEventListener('pointerdown',dn);dom.addEventListener('pointermove',mv);dom.addEventListener('pointerup',up);dom.addEventListener('pointercancel',up);
    dom.__clutchDrag=()=>{dom.removeEventListener('pointerdown',dn);dom.removeEventListener('pointermove',mv);dom.removeEventListener('pointerup',up);dom.removeEventListener('pointercancel',up);dom.style.cursor='';dom.__clutchDrag=null;};}
  return{start(){reset();S.gear=1;},
  step(dt){const s=S;dt=Math.min(dt,.05);s.t+=dt;
    const mode=values.mode||'pull',view=values.view||'cutaway';
    if(mode!==s.mode){const keep=s.t;reset();S.t=0;S.mode=mode;if(mode==='shift'){S.gear=2;S.wd=(25/3.6/RW)*(RATIO[2]*FD);S.we=S.wd;}if(mode==='manual'){S.gear=clamp(Math.round(values.gear||3),1,5);S.wd=(35/3.6/RW)*(RATIO[S.gear]*FD);S.we=S.wd;S.p=sat((values.pedal||0)/100);}S.cyc=-1;return this.step(dt);}
    let p,thr,g,brake=0;
    if(mode==='manual'){p=sat((values.pedal||0)/100);thr=sat((values.throttle||0)/100);g=clamp(Math.round(values.gear||3),1,5);}
    else{const d=demo(s,mode);p=d.p;thr=d.thr;g=d.g;brake=d.brake;}
    // gear only changes while the pedal is pressed past the biting point (a real gearbox needs the disc free)
    const blocked=g!==s.gear&&p<=.55;if(!blocked&&g!==s.gear)s.gear=g;
    s.p=lerp(s.p,p,Math.min(1,dt*(mode==='manual'?14:30)));p=s.p;
    const wear=sat((values.wear||0)/100),slope=clamp((values.slope||0)/100,0,.2);
    const l=sm((p-.1)/.55),cl=1-l;s.l=l;
    // ----- physics -----
    const gi=RATIO[s.gear]*FD,Jv=MASS*RW*RW/(gi*gi)+.015,th=Math.atan(slope);
    const mu=1-.5*wear-.35*sat((s.temp-300)/150),Tc=TCMAX*mu*cl;
    const n=Math.ceil(dt/.002),h=dt/n;let Tcl=0,dsl=0,Pslip=0;
    for(let k=0;k<n;k++){
      const rpm=s.we/D2R;let Te;
      if(s.stalled){Te=-6;}else{const curve=clamp(.55+.45*Math.sin(Math.PI*clamp((rpm-700)/4800,0,1)),.35,1);
        Te=thr*TPEAK*curve-(8+.004*rpm)+clamp((850*D2R-s.we)*.7,0,48);if(rpm>6300)Te=Math.min(Te,-10);}
      const v=s.wd*RW/gi,Fres=MASS*9.81*(.012*Math.cos(th)+Math.sin(th))+.5*1.2*.7*v*v+brake*MASS*7;
      const Tres=(s.wd>0.01||Fres<0?Fres:Math.min(Fres,0))*RW/gi;
      const Tres2=s.wd>0.01?Tres:Math.max(0,Tres);
      const D=s.we-s.wd,T0=(Te/JE+Tres2/Jv+D/h)/(1/JE+1/Jv),T=clamp(T0,-Tc,Tc);
      s.we+=(Te-T)/JE*h;s.wd+=(T-Tres2)/Jv*h;
      if(s.wd<0)s.wd=0;if(s.we<0)s.we=0;
      Tcl=T;dsl=D;Pslip=Math.abs(T*D);s.Tlast=T;
      s.temp+=(Pslip/800-.045*(s.temp-25)*(1+Math.min(2,v/12)))*h;
    }
    const rpmE=s.we/D2R,rpmD=s.wd/D2R;
    if(!s.stalled&&rpmE<420){s.stalled=true;s.stallT=0;}
    if(s.stalled){s.stallT+=dt;if(s.stallT>1.8){s.stalled=false;s.we=Math.max(s.we,90);}}
    const vel=s.wd*RW/gi;s.slip=Math.abs(dsl)/D2R;
    // ----- visuals -----
    s.phE+=s.we/SLOW*dt;s.phD+=s.wd/SLOW*dt;
    for(const k of['flywheel','plate','diaphragm','cover'])parts[k].spin.rotation.x=s.phE;
    parts.disc.spin.rotation.x=s.phD;parts.shaft.spin.rotation.x=s.phD;
    strapSpin.rotation.x=s.phE;
    const targetE=view==='exploded'?1:0;s.E+=(targetE-s.E)*Math.min(1,dt*3.2);const E=sm(s.E);
    const cut=view==='cutaway';if(s.cut!==cut){s.cut=cut;mats.forEach(m=>{m.clippingPlanes=cut?[clipPlane]:null;m.side=cut?THREE.DoubleSide:(m.userData.side??m.side);m.needsUpdate=true;});}
    const g2=LIFT*l;
    parts.flywheel.pos.position.x=-1.6-2.3*E;
    parts.disc.pos.position.x=-1.5+g2/2-1.1*E;
    parts.plate.pos.position.x=-1.3+g2;
    parts.diaphragm.pos.position.x=PX+.9*E;
    parts.cover.pos.position.y=2.9*E;parts.cover.pos.position.x=-1.6+.1*E;
    // ----- engine, gearbox, exploded layout, casing ghosting -----
    { const ex=3.4*E,gx=2.8*E;
      ENG.pos.position.x=-ex;HD.pos.position.set(-ex,2.0*E,0);VC.pos.position.set(-ex,3.3*E,0);PAN.pos.position.set(-ex,-1.7*E,0);CRK.pos.position.x=-ex-1.3*E;
      GXP.forEach(q=>{q.pos.position.x=gx;});GLO.pos.position.x=gx;GU.pos.position.set(gx,3.3*E,0);GT.pos.position.x=gx+1.8*E;
      const th=s.phE;CRK.spin.rotation.x=th;const li=[],le=[];
      CY.forEach((x,i)=>{const a=th+PH[i],sa=Math.sin(a),ca=Math.cos(a),yp=CR*ca+Math.sqrt(LR*LR-CR*CR*sa*sa),Ay=CR*ca,Az=CR*sa;
        pis[i].position.y=yp;const R=rods[i],dy=yp-Ay,dz=-Az,len=Math.hypot(dy,dz);
        R.beam.position.set(0,(yp+Ay)/2,Az/2);R.beam.scale.y=len;R.beam.rotation.x=Math.atan2(dz,dy);R.bigEnd.position.set(0,Ay,Az);R.small.position.set(0,yp,0);
        const c=(((th-FIRE[i])%(4*Math.PI))+4*Math.PI)%(4*Math.PI);
        const burn=c<.8*Math.PI&&s.we>60?(1-c/(.8*Math.PI)):0;flash[i].material.opacity=burn*(.25+.75*thr);flash[i].scale.setScalar(1.2+.9*burn);
        li[i]=c>=2*Math.PI&&c<3*Math.PI?Math.sin(c-2*Math.PI):0;le[i]=c>=Math.PI&&c<2*Math.PI?Math.sin(c-Math.PI):0;});
      valves.forEach(V=>{const l=V.k===0?li[V.i]:le[V.i];V.v.position.y=-.14*l;V.spm.scale.y=1-.22*l;});
      camG.forEach(g=>{g.rotation.x=th/2;});
      // gearbox: input, countershaft, output and the free gears; sleeves slide to lock the chosen gear
      const pin=s.phD,gs=s.gear,po=pin/RATIO[gs];
      GI.spin.rotation.x=pin;GC.spin.rotation.x=-pin*RI/RD;GO.spin.rotation.x=po;
      const tg={a:gs===4?-.17:gs===3?.17:0,b:gs===2?-.17:gs===1?.17:0,c:gs===5?-.17:0};
      for(const k of['a','b','c'])s.sl[k]+=(tg[k]-s.sl[k])*Math.min(1,dt*8);
      [1,2,3,5].forEach(n=>{const k=n===3?'a':n===1||n===2?'b':'c',lk=gs===n&&Math.abs(s.sl[k]-tg[k])<.03;FG[n].p.spin.rotation.x=lk?po:(RI/RD)*(RC[n]/RM[n])*pin;FG[n].m.emissiveIntensity=lk?.25:0;});
      [['a',GX.sa],['b',GX.sb],['c',GX.sc]].forEach(([k,hx],i)=>{slv[i].position.x=hx+s.sl[k];forkG[i].position.x=hx+s.sl[k];});
      const xr=view==='xray';casing.forEach(m=>setOp(m,xr?.13:1));setOp(bellM,xr?.1:lerp(1,.1,E)); }
    const sinA=A0-(LIFT/L_OUT)*l,al=Math.asin(sinA);fingers.forEach(tg=>{tg.rotation.z=al;});
    const tt=L_IN*(LIFT/L_OUT)*l;
    parts.bearing.pos.position.x=-.714-tt+1.6*E;
    parts.bearing.spin.rotation.x=(s.rbT+=p>.12?s.we/SLOW*dt:0);
    // fork
    const sinT=clamp(tt/ARM_U,0,.95),th2=Math.asin(sinT);fkP.rotation.z=th2;
    parts.fork.pos.position.x=-.3;
    const rodEnd=-.3+ARM_L*sinT;rod.scale.x=Math.max(.01,rodEnd+.75);rod.position.x=-.75+(rodEnd+.75)/2;
    // pedal / master
    const phi=p*.38;pedArm.rotation.z=phi;const att=-4.3+.9*Math.sin(phi);
    const mlen=Math.max(.05,-3.6-att);mrod.scale.x=mlen;mrod.position.x=att+mlen/2;
    const press=sat((p-.05)/.2)*(l<1?1:1);fluid.emissiveIntensity=.4+.6*press;rubber.emissiveIntensity=.25*press*(p>.1?1:0);
    lvl.scale.y=1-.2*p;lvl.position.y=.27-.02*p;
    dots.forEach((d,i)=>{const u=(((i/dots.length)+(s.t*(.15+.9*Math.abs(p-(s.pp||0))/Math.max(dt,.001)*.4)))%1+1)%1;const pt=hoseC.getPoint(u);d.position.copy(pt);d.visible=p>.04&&p<1;});
    s.pp=p;
    // straps
    straps.forEach((m,i)=>{const a=i/3*Math.PI*2+.35,r=1.27;const ax=parts.plate.pos.position.x+.1,bx=parts.cover.pos.position.x+.6;
      const A=V3(ax,Math.cos(a)*r,Math.sin(a)*r),a2=a+.5,B=V3(bx,Math.cos(a2)*r,Math.sin(a2)*r);const mid=A.clone().add(B).multiplyScalar(.5),dir=B.clone().sub(A);
      m.position.copy(mid);m.scale.set(dir.length(),1,1);m.quaternion.setFromUnitVectors(V3(1,0,0),dir.clone().normalize());m.visible=E<.05;});
    labels.forEach(sp=>{sp.visible=(values.labels||'on')!=='off';});
    // housing fades out when exploded

    // heat glow
    const hv=sat((s.temp-170)/260);heat.forEach(m=>{m.emissiveIntensity=hv*1.6;});
    GL.position.set(-1.45+g2/2-1.1*E,0,.6);GL.material.opacity=hv*.7;GL.scale.setScalar(3+hv);
    // ----- HUD + text -----
    const locked=cl>.94&&s.slip<12,rel=cl<.04;
    let st='SLIPPING',bg='rgba(176,118,18,.92)';
    if(s.stalled){st='ENGINE STALLED';bg='rgba(200,40,30,.92)';}
    else if(s.temp>330){st='OVERHEATING';bg='rgba(200,40,30,.92)';}
    else if(rel){st='RELEASED';bg='rgba(36,60,96,.92)';}
    else if(locked){st='LOCKED';bg='rgba(22,120,80,.92)';}
    { const col=s.stalled||s.temp>330?'#ff6b5b':rel?'#7fb4ff':locked?'#5be3a1':'#ffc04d';
      drawSchem({ratio:RATIO[s.gear]*1,kmh:Math.abs(s.wd)*RW*3.6/(RATIO[s.gear]*FD),rpmE:Math.round(rpmE),rpmD:Math.round(rpmD),gear:s.gear,l,cl,T:s.Tlast||0,temp:s.temp,t:s.t,thr,pedal:p,phE:s.phE,phD:s.phD,col,st:s.stalled?'ENGINE STALLED':rel?'DISCONNECTED - engine free of gearbox':locked?'CONNECTED - torque flows':'SLIPPING - partly connected'}); }

    let info;
    if(l<.04)info='Pedal up: spring clamps the disc - engine and gearbox turn together.';
    else if(l<.96)info='Pedal easing: clamp force falls and the disc slips - the biting point.';
    else info='Pedal down: plate lifts off the disc - engine and gearbox disconnected.';
    if(blocked)info='Press the clutch pedal first - the gears cannot change while the disc is clamped.';
    if(wear>.5&&s.slip>40&&thr>.5)info='Worn linings slip: revs rise but the car does not accelerate.';
    const cam=values.cam||'orbit',cs=clamp((values.camspeed??100)/100,0,2.5);s.ct=(s.ct||0)+dt*cs;
    if(!drag.on){drag.rel+=dt;if(drag.rel>.8){const k=Math.min(1,dt*2.2);drag.yaw*=1-k;drag.pitch*=1-k;}}
    let az=.55+.6*Math.sin(s.ct*.12),el=.25,R=lerp(19,28,E),lx=lerp(-1.0,-.6,E),ly=3.3+lerp(.6,1.8,E);
    if(cam==='side'){az=.05*Math.sin(s.ct*.3);el=.1;}
    else if(cam==='front'){az=-1.42+.12*Math.sin(s.ct*.2);el=.2;R=lerp(19,28,E);lx=-.5;}
    else if(cam==='top'){az=.15*Math.sin(s.ct*.2);el=1.25;R=lerp(19,28,E);}
    else if(cam==='disc'){az=.55+.8*Math.sin(s.ct*.25);el=.22;R=lerp(5.2,7.5,E);lx=lerp(-1.4,-2.8,E);ly=3.3+E*.2;}
    else if(cam==='engine'){az=.5+.5*Math.sin(s.ct*.2);el=.22;R=lerp(9.5,13,E);lx=lerp(-5.5,-8.9,E);ly=3.3+lerp(1,2,E);}
    else if(cam==='gearbox'){az=.55+.6*Math.sin(s.ct*.2);el=.22;R=lerp(9,13,E);lx=lerp(3.3,6.1,E);ly=3.3+lerp(-.3,.6,E);}
    az+=drag.yaw;el=clamp(el+drag.pitch,-.2,1.4);
    return{follow:V3(lx+Math.sin(az)*Math.cos(el)*R,ly+Math.sin(el)*R,Math.cos(az)*Math.cos(el)*R),look:V3(lx,ly,0),fov:42,speed:vel,dist:0,info,done:false};}};}
};
