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
    let az=.55+.6*Math.sin(s.ct*.12),el=.25,R=lerp(15.5,21,E),lx=lerp(-.7,-.2,E),ly=3.3+lerp(.6,1.8,E);
    if(cam==='side'){az=.05*Math.sin(s.ct*.3);el=.1;}
    else if(cam==='front'){az=-1.42+.12*Math.sin(s.ct*.2);el=.2;R=lerp(15,21,E);lx=-.3;}
    else if(cam==='top'){az=.15*Math.sin(s.ct*.2);el=1.25;R=lerp(16,22,E);}
    else if(cam==='disc'){az=.55+.8*Math.sin(s.ct*.25);el=.22;R=lerp(5.2,7.5,E);lx=lerp(-1.4,-2.8,E);ly=3.3+E*.2;}
    else if(cam==='engine'){az=.5+.5*Math.sin(s.ct*.2);el=.22;R=lerp(9.5,13,E);lx=lerp(-5.5,-8.9,E);ly=3.3+lerp(1,2,E);}
    else if(cam==='gearbox'){az=.55+.6*Math.sin(s.ct*.2);el=.22;R=lerp(9,13,E);lx=lerp(3.3,6.1,E);ly=3.3+lerp(-.3,.6,E);}
    az+=drag.yaw;el=clamp(el+drag.pitch,-.2,1.4);
    return{follow:V3(lx+Math.sin(az)*Math.cos(el)*R,ly+Math.sin(el)*R,Math.cos(az)*Math.cos(el)*R),look:V3(lx,ly,0),fov:42,speed:vel,dist:0,info,done:false};}};}
};
