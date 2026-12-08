import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mulberry} from './textures';

/* Vehicles. Local frame: forward = -Z, up = +Y, right = +X, metres.
   Every builder returns {group, wheels[], brake[], head[], tail[], length, width, height, parts}
   - wheels: {mesh, r}  spun by distance travelled
   - brake: emissive materials raised on braking
   - head/tail: local [x,y,z] light anchors
   - body: the hull group used by the crash deformer */

const M={};
function mat(key,make){return M[key]||(M[key]=make());}
const rubber=()=>mat('rubber',()=>new THREE.MeshStandardMaterial({color:0x111214,roughness:.92,metalness:0}));
const alloy=()=>mat('alloy',()=>new THREE.MeshStandardMaterial({color:0xc9ccd1,roughness:.28,metalness:.95}));
const chrome=()=>mat('chrome',()=>new THREE.MeshStandardMaterial({color:0xe8eaee,roughness:.12,metalness:1}));
const blackPlastic=()=>mat('bplastic',()=>new THREE.MeshStandardMaterial({color:0x17181a,roughness:.6,metalness:.1}));
const glass=()=>mat('glass',()=>new THREE.MeshPhysicalMaterial({color:0x0d1a24,roughness:.05,metalness:.1,transparent:true,opacity:.62,envMapIntensity:1.6,clearcoat:1,side:THREE.DoubleSide}));
export function paint(color,{metal=.55,rough=.32,clear=1}={}){return new THREE.MeshPhysicalMaterial({color,roughness:rough,metalness:metal,clearcoat:clear,clearcoatRoughness:.08,envMapIntensity:1.25});}
const steel=(c=0x8e9399)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:.8});
const lamp=(c,e=0)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.2,metalness:.1});

let treadTex;
function tread(){
  if(treadTex)return treadTex;const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');x.fillStyle='#1b1c1e';x.fillRect(0,0,64,128);x.fillStyle='#0b0b0c';for(let i=0;i<8;i++){x.fillRect(0,i*16+3,64,5);}x.fillRect(30,0,4,128);
  treadTex=new THREE.CanvasTexture(c);treadTex.wrapS=treadTex.wrapT=THREE.RepeatWrapping;treadTex.repeat.set(1,4);treadTex.anisotropy=4;return treadTex;
}
function wheel(r=.34,w=.22,{spokes=true,dual=false}={}){
  const g=new THREE.Group();
  const tyreMat=new THREE.MeshStandardMaterial({map:tread(),bumpMap:tread(),bumpScale:2,roughness:.95,color:0x222326});
  const tyre=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,32,1,false),tyreMat);tyre.rotation.z=Math.PI/2;tyre.castShadow=true;g.add(tyre);
  const side=new THREE.Mesh(new THREE.TorusGeometry(r*.8,r*.18,10,32),rubber());side.rotation.y=Math.PI/2;side.position.x=w/2-.01;const side2=side.clone();side2.position.x=-w/2+.01;g.add(side,side2);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(r*.64,r*.64,w*.94,28),alloy());rim.rotation.z=Math.PI/2;g.add(rim);
  if(spokes){for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(w*.5,r*.08,r*.56),steel(0x7d8288));s.position.x=w*.46;s.rotation.x=i*Math.PI*2/5;s.position.y=0;const arm=new THREE.Group();arm.rotation.x=i*Math.PI*2/5;s.rotation.x=0;s.position.set(w*.47,0,r*.3);arm.add(s);g.add(arm);}}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(r*.16,r*.16,w*1.02,14),steel(0x555a60));hub.rotation.z=Math.PI/2;g.add(hub);
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(r*.5,r*.5,.02,24),steel(0x6c6f74));disc.rotation.z=Math.PI/2;disc.position.x=-w*.18;g.add(disc);
  if(dual){const o=new THREE.Group();o.add(g);const d=g.clone();d.position.x=Math.sign(0.001)*w*1.02;o.add(d);return o;}
  return g;
}
function addWheel(v,x,y,z,r,w,opts){const holder=new THREE.Group();holder.position.set(x,y,z);const spin=new THREE.Group();const wh=wheel(r,w,opts);spin.add(wh);holder.add(spin);v.group.add(holder);v.wheels.push({mesh:spin,holder,r,front:z<0});return holder;}
function shell(){return {group:new THREE.Group(),wheels:[],brake:[],head:[],tail:[],length:4.3,width:1.8,height:1.5};}
function box(w,h,d,m,x=0,y=0,z=0,rad=0){const g=rad?new THREE.BoxGeometry(w,h,d,4,4,4):new THREE.BoxGeometry(w,h,d);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
function cyl(rt,rb,h,m,seg=18){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m);o.castShadow=true;return o;}
function roundedSlab(w,h,d,r,m){
  const s=new THREE.Shape();const x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:r*.4,bevelSize:r*.4,bevelSegments:3,curveSegments:8});g.translate(0,0,-d/2);const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o;
}
/* side-profile extrusion: points are [z,y] pairs (front = negative z), extruded across x */
function profile(points,width,m,bevel=.04){
  const s=new THREE.Shape();points.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:width,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:6});g.translate(0,0,-width/2);g.rotateY(-Math.PI/2);
  const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o;
}
function glowDisc(){return null;}

/* ---------- GLB cars (real PBR assets) ---------- */
const loader=new GLTFLoader();
const gltfCache={};
function loadGLB(url){return gltfCache[url]||(gltfCache[url]=new Promise((res,rej)=>loader.load(url,g=>res(g),undefined,rej)));}
const CAR_SPECS={
  sedan:{url:'/models/realistic-modern-car.glb',length:4.45,flip:true},
  suv:{url:'/models/white-luxury-suv.glb',length:4.75,flip:true},
};
export async function preloadCars(){await Promise.all(Object.values(CAR_SPECS).map(s=>loadGLB(s.url).catch(()=>null)));}

const PAINT_CACHE=new Map();
function paintTex(tex,color){
  if(!tex)return null;const key=(tex.uuid)+'|'+color;if(PAINT_CACHE.has(key))return PAINT_CACHE.get(key);
  const img=tex&&tex.image;if(!img||!color)return tex||null;
  const W=Math.min(img.width,2048),H=Math.round(W*img.height/img.width);
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0,W,H);
  const d=cx.getImageData(0,0,W,H),px=d.data;const t=new THREE.Color(color);const tr=Math.round(t.r*255),tg=Math.round(t.g*255),tb=Math.round(t.b*255);
  const sm=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
  for(let k=0;k<px.length;k+=4){const r=px[k],g=px[k+1],b=px[k+2];const l=.2126*r+.7152*g+.0722*b;const body=sm(70,150,l);const sh=.62+.5*(l/255);
    px[k]=r*.12*(1-body)+Math.min(255,tr*sh)*body;px[k+1]=g*.12*(1-body)+Math.min(255,tg*sh)*body;px[k+2]=b*.12*(1-body)+Math.min(255,tb*sh)*body;}
  cx.putImageData(d,0,0);
  const out=new THREE.CanvasTexture(cv);out.flipY=tex.flipY;out.colorSpace=THREE.SRGBColorSpace;out.anisotropy=8;out.wrapS=tex.wrapS;out.wrapT=tex.wrapT;
  PAINT_CACHE.set(key,out);return out;
}
export async function carFromGLB(spec,color,{emergency=false}={}){
  const s=CAR_SPECS[spec]||CAR_SPECS.sedan;const gltf=await loadGLB(s.url);
  const v=shell();const model=gltf.scene.clone(true);
  const box0=new THREE.Box3().setFromObject(model);const size=box0.getSize(new THREE.Vector3());const scale=s.length/size.z;
  model.scale.setScalar(scale);const b=new THREE.Box3().setFromObject(model);model.position.set(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);
  const pivot=new THREE.Group();pivot.add(model);if(s.flip)pivot.rotation.y=Math.PI;
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;
    // car paint: recolour the baked texture once per colour: light texels take the body colour, dark texels (glass, tyres, trim) go black
    const src=o.material;const m=new THREE.MeshPhysicalMaterial({map:paintTex(src.map,color),color:src.map?0xffffff:new THREE.Color(color||'#cccccc'),roughness:.34,metalness:.25,clearcoat:.5,clearcoatRoughness:.1,envMapIntensity:.7});
    o.material=m;v.mat=m;});
  v.group.add(pivot);v.body=pivot;
  const L=s.length,Wd=size.x*scale,H=size.y*scale;v.length=L;v.width=Wd;v.height=H;
  // light anchors: glow overlays sit on the model's tail/nose (the asset has baked lamps)
  const hz=L/2-.05,ty=H*.43;
  v.head=[[-Wd*.34,ty-.02,-hz],[Wd*.34,ty-.02,-hz]];v.tail=[[-Wd*.36,ty+.05,hz],[Wd*.36,ty+.05,hz]];
  v.glb=true;v.spec=spec;
  const bm=new THREE.MeshBasicMaterial({color:0xff1208,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});v.brakeMat=bm;
  v.tail.forEach(p=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(.42,.14),bm);q.position.set(p[0],p[1],p[2]+.02);v.group.add(q);const q2=q.clone();q2.rotation.y=0;});
  const hm=new THREE.MeshBasicMaterial({color:0xfff2d0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});v.headMat=hm;
  v.head.forEach(p=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(.38,.14),hm);q.position.set(p[0],p[1],p[2]-.02);q.rotation.y=Math.PI;v.group.add(q);});
  // wheels are baked into the asset: add subtle rotating shadows-only? (kept static; body pitches instead)
  v.wheelOffsets=[[-Wd*.43,.33,-L*.31],[Wd*.43,.33,-L*.31],[-Wd*.43,.33,L*.31],[Wd*.43,.33,L*.31]];
  if(emergency){const bar=new THREE.Group();const r=new THREE.Mesh(new THREE.BoxGeometry(.46,.12,.2),lamp(0xff2020,2));r.position.set(-.3,H+.06,0);const b2=new THREE.Mesh(new THREE.BoxGeometry(.46,.12,.2),lamp(0x2050ff,2));b2.position.set(.3,H+.06,0);bar.add(r,b2);v.group.add(bar);v.beacon={red:r,blue:b2};}
  return v;
}

const BIKE_SPECS={sport:{url:'/models/sportbike.glb',length:2.05},commuter:{url:'/models/commuter.glb',length:1.95},taxi:{url:'/models/taxi.glb',length:1.95},cyclist:{url:'/models/cyclist.glb',length:1.75}};
export async function bikeFromGLB(spec='sport',{flip=false}={}){
  const s=BIKE_SPECS[spec]||BIKE_SPECS.sport;const gltf=await loadGLB(s.url);
  const v=shell();const model=gltf.scene.clone(true);
  const box0=new THREE.Box3().setFromObject(model);const size=box0.getSize(new THREE.Vector3());const scale=s.length/size.z;
  model.scale.setScalar(scale);const b=new THREE.Box3().setFromObject(model);model.position.set(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);
  const pivot=new THREE.Group();pivot.add(model);if(flip)pivot.rotation.y=Math.PI;
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;const m=o.material;if(m){m.envMapIntensity=.9;if('roughness' in m)m.roughness=Math.min(m.roughness??.5,.55);}});
  v.group.add(pivot);v.body=pivot;v.length=s.length;v.width=size.x*scale;v.height=size.y*scale;v.glb=true;v.spec=spec;
  const bm=new THREE.MeshBasicMaterial({color:0xff1208,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});v.brakeMat=bm;
  const q=new THREE.Mesh(new THREE.PlaneGeometry(.2,.1),bm);q.position.set(0,v.height*.62,s.length/2-.05);v.group.add(q);
  return v;
}
/* ---------- procedural vehicles ---------- */
export function buildBus(color='#c0392b'){
  const v=shell();v.length=10.2;v.width=2.5;v.height=3.2;const g=v.group;
  const base=paint(color,{metal:.2,rough:.45,clear:.6}),cream=paint('#f1ead8',{metal:.1,rough:.5,clear:.4});
  const roof=box(2.45,.12,10.1,cream,0,3.05,0);
  const lowerB=box(2.5,1.2,10.2,base,0,.88,0);const upperB=box(2.46,1.15,10.1,cream,0,1.95,0);
  const stripe=box(2.52,.14,10.22,paint('#1e3a8a',{metal:.1,rough:.5}),0,1.31,0);
  g.add(lowerB,upperB,stripe,roof);
  // windows band
  const win=new THREE.Mesh(new THREE.BoxGeometry(2.5,.74,9.2),glass());win.position.set(0,2.0,-.15);g.add(win);
  for(let i=-4;i<=4;i++){g.add(box(2.52,.8,.06,steel(0x30343a),0,2.0,i*1.05));}
  const wind=new THREE.Mesh(new THREE.BoxGeometry(2.4,.98,.05),glass());wind.position.set(0,1.98,-5.1);g.add(wind);
  g.add(box(1.4,.34,.04,lamp(0xffb020,1.6),0,2.72,-5.13)); // destination board
  g.add(box(2.46,.1,.3,blackPlastic(),0,.38,-5.2)); // bumper
  g.add(box(2.46,.1,.3,blackPlastic(),0,.38,5.2));
  [-1,1].forEach(s=>{g.add(box(.05,.22,.5,lamp(0xfff2d0,0),s*1.0,.78,-5.12));});
  [-1,1].forEach(s=>{const m=box(.1,.5,.24,blackPlastic(),s*1.5,1.7,-4.9);g.add(m);});
  const tailL=lamp(0xaa0000,.3);v.brake.push(tailL);[-1,1].forEach(s=>g.add(box(.35,.2,.05,tailL,s*1.0,.9,5.12)));
  addWheel(v,-1.12,.5,-3.3,.5,.28);addWheel(v,1.12,.5,-3.3,.5,.28);addWheel(v,-1.1,.5,3.3,.5,.28,{dual:true});addWheel(v,1.1,.5,3.3,.5,.28,{dual:true});
  v.head=[[-1,.78,-5.12],[1,.78,-5.12]];v.tail=[[-1,.9,5.12],[1,.9,5.12]];v.body=g;return v;
}
export function buildTruck(color='#2b6cb0',id=''){
  const tractor=/trac/.test(id);const v=shell();const g=v.group;
  if(tractor){
    v.length=3.6;v.width=1.9;v.height=2.5;
    const body=paint('#2f7d32',{metal:.2,rough:.4}),dark=blackPlastic();
    g.add(box(.95,.9,2.2,body,0,1.0,-.7));g.add(box(.7,.5,.9,dark,0,.8,-1.7));
    g.add(box(1.1,.08,.9,steel(0x333333),0,2.2,.95)); // canopy
    [-1,1].forEach(s=>g.add(cyl(.03,.03,1.1,steel(0x222222),8)));
    [[-.5,.5],[.5,.5],[-.5,1.4],[.5,1.4]].forEach(p=>{const pl=cyl(.03,.03,1.1,steel(0x222222),8);pl.position.set(p[0],1.65,p[1]);g.add(pl);});
    g.add(box(.6,.12,.55,dark,0,1.2,.95));g.add(box(.55,.5,.12,paint('#222',{metal:0,rough:.8}),0,1.5,1.25));
    const stack=cyl(.05,.05,1.1,steel(0x333333),8);stack.position.set(.35,1.8,-1.1);g.add(stack);
    addWheel(v,-.85,.85,.9,.85,.5);addWheel(v,.85,.85,.9,.85,.5);addWheel(v,-.75,.42,-1.4,.42,.22);addWheel(v,.75,.42,-1.4,.42,.22);
    // trolley
    const trailer=new THREE.Group();trailer.add(box(1.9,.2,3.2,steel(0x6b4f2a),0,.95,0));[-1,1].forEach(s=>trailer.add(box(.08,.7,3.2,paint('#8a3b1a',{metal:0,rough:.7}),s*.95,1.35,0)));trailer.add(box(1.9,.7,.08,paint('#8a3b1a',{metal:0,rough:.7}),0,1.35,1.6));
    trailer.position.z=3.4;g.add(trailer);const tw=wheel(.5,.3,{spokes:true});[-1,1].forEach(s=>{const h=new THREE.Group();h.position.set(s*1,.5,3.4);const sp=new THREE.Group();sp.add(wheel(.5,.3));h.add(sp);g.add(h);v.wheels.push({mesh:sp,holder:h,r:.5});});
    v.length=7.0;v.head=[[-.35,1.0,-1.85],[.35,1.0,-1.85]];v.tail=[[-.8,1.1,5.0],[.8,1.1,5.0]];v.height=2.5;v.width=2.0;v.body=g;v.tractor=true;
    const tl=lamp(0xaa0000,.3);v.brake.push(tl);g.add(box(.2,.12,.05,tl,-.85,1.15,5.02),box(.2,.12,.05,tl,.85,1.15,5.02));return v;
  }
  v.length=8.2;v.width=2.5;v.height=3.4;
  const cab=paint(color,{metal:.35,rough:.38}),cargoM=paint('#c9c4b8',{metal:.1,rough:.6,clear:.3});
  g.add(box(2.4,1.9,2.2,cab,0,1.65,-3.2));g.add(box(2.38,.8,.12,glass(),0,2.15,-4.3));
  [-1,1].forEach(s=>g.add(box(.05,.65,1.0,glass(),s*1.21,2.2,-3.3)));
  g.add(box(2.3,.5,.12,blackPlastic(),0,.95,-4.33)); // grille
  g.add(box(2.4,.3,.25,steel(0x444444),0,.55,-4.4)); // bumper
  const cargo=box(2.5,2.45,5.6,cargoM,0,2.1,1.2);g.add(cargo);
  g.add(box(2.52,.1,5.62,steel(0x555555),0,.85,1.2));
  // ladder + stripes
  g.add(box(2.52,.22,5.6,paint('#d9a521',{metal:.05,rough:.7,clear:0}),0,1.5,1.2));
  [-1,1].forEach(s=>g.add(box(.07,.3,.35,steel(0x333333),s*1.28,.95,-1.7)));
  [-1,1].forEach(s=>g.add(box(.05,.22,.5,lamp(0xfff2d0,0),s*.95,1.05,-4.42)));
  const tl=lamp(0xaa0000,.3);v.brake.push(tl);[-1,1].forEach(s=>g.add(box(.3,.2,.05,tl,s*1.0,.95,4.02)));
  [-1,1].forEach(s=>g.add(box(.1,.6,.28,blackPlastic(),s*1.42,2.3,-4.0)));
  addWheel(v,-1.1,.52,-3.2,.52,.3);addWheel(v,1.1,.52,-3.2,.52,.3);addWheel(v,-1.05,.52,2.2,.52,.3,{dual:true});addWheel(v,1.05,.52,2.2,.52,.3,{dual:true});
  v.head=[[-.95,1.05,-4.42],[.95,1.05,-4.42]];v.tail=[[-1,.95,4.02],[1,.95,4.02]];v.body=g;return v;
}
export function buildAuto(color='#1f2937'){
  const v=shell();v.length=2.7;v.width=1.35;v.height=1.7;const g=v.group;
  const body=paint(color,{metal:.2,rough:.4}),top=paint('#f2c200',{metal:.15,rough:.4});
  g.add(profile([[-1.35,.3],[1.0,.3],[1.2,.55],[1.2,.95],[.7,1.05],[-1.0,.95],[-1.25,.62]],1.2,body,.05));
  const hood=profile([[-1.35,.7],[-.6,.72],[-.55,1.35],[-.9,1.45],[-1.2,1.25]],1.1,body,.04);hood.visible=false;
  g.add(profile([[-.7,.95],[-.65,1.6],[1.15,1.65],[1.2,.95]],1.22,top,.03));
  [-1,1].forEach(s=>{g.add(box(.04,.55,1.5,glass(),s*.62,1.3,.25));});
  const wind=box(1.1,.5,.04,glass(),0,1.35,-.72);wind.rotation.x=-.18;g.add(wind);
  g.add(box(.9,.35,.7,mat('seat',()=>new THREE.MeshStandardMaterial({color:0x2a2420,roughness:.9})),0,.78,.55));
  g.add(cyl(.12,.12,.12,chrome(),14));g.children[g.children.length-1].rotation.z=Math.PI/2;g.children[g.children.length-1].position.set(0,.85,-1.38);
  const hl=lamp(0xfff2d0,0);v.headMat=hl;g.add(box(.22,.18,.1,hl,0,.82,-1.4));
  const tl=lamp(0xaa0000,.3);v.brake.push(tl);[-1,1].forEach(s=>g.add(box(.14,.1,.04,tl,s*.5,.7,1.22)));
  g.add(box(.3,.16,.02,paint('#eee',{metal:0,rough:.6,clear:0}),0,.62,1.23));
  addWheel(v,0,.26,-1.0,.26,.14,{spokes:false});addWheel(v,-.62,.26,.85,.26,.14,{spokes:false});addWheel(v,.62,.26,.85,.26,.14,{spokes:false});
  v.head=[[0,.82,-1.4]];v.tail=[[-.5,.7,1.22],[.5,.7,1.22]];v.body=g;return v;
}
export function buildBike(color='#b91c1c',id='',rider=null){
  const v=shell();v.length=2.0;v.width=.7;v.height=1.1;const g=v.group;
  const tank=paint(color,{metal:.6,rough:.25});
  addWheel(v,0,.31,-.64,.31,.12,{spokes:true});addWheel(v,0,.31,.66,.31,.14,{spokes:true});
  const frame=box(.1,.1,1.2,steel(0x222222),0,.52,.0);g.add(frame);
  const eng=box(.28,.32,.44,steel(0x555a60),0,.38,.05);g.add(eng);
  const tk=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.34,8,16),tank);tk.rotation.x=Math.PI/2;tk.position.set(0,.76,-.25);tk.scale.set(1,1,.9);tk.castShadow=true;g.add(tk);
  g.add(box(.26,.1,.62,mat('bseat',()=>new THREE.MeshStandardMaterial({color:0x151515,roughness:.85})),0,.74,.38));
  const fork=box(.06,.62,.06,chrome(),0,.52,-.58);fork.rotation.x=-.3;g.add(fork);
  const bar=box(.64,.04,.04,chrome(),0,.98,-.5);g.add(bar);
  const hl=lamp(0xfff2d0,0);v.headMat=hl;const hs=new THREE.Mesh(new THREE.SphereGeometry(.1,14,10),hl);hs.position.set(0,.88,-.66);g.add(hs);
  const tl=lamp(0xaa0000,.3);v.brake.push(tl);g.add(box(.16,.07,.05,tl,0,.76,.78));
  const ex=cyl(.04,.05,.8,chrome(),10);ex.rotation.x=Math.PI/2;ex.position.set(.17,.28,.4);g.add(ex);
  g.add(box(.14,.06,.2,steel(0x333333),0,.98,-.52)); 
  v.head=[[0,.88,-.72]];v.tail=[[0,.76,.8]];v.body=g;return v;
}
export function buildCycle(color='#2563eb'){
  const v=shell();v.length=1.75;v.width=.55;v.height=1.0;const g=v.group;
  const fm=paint(color,{metal:.4,rough:.35});
  [[-.55],[.55]].forEach(([z])=>{const h=new THREE.Group();h.position.set(0,.33,z);const sp=new THREE.Group();sp.add(new THREE.Mesh(new THREE.TorusGeometry(.33,.018,8,36),rubber()));const rim=new THREE.Mesh(new THREE.TorusGeometry(.31,.008,6,36),chrome());sp.add(rim);for(let i=0;i<10;i++){const s=box(.004,.62,.004,chrome());s.rotation.x=i*Math.PI/10;sp.add(s);}sp.rotation.y=Math.PI/2;const w=new THREE.Group();w.add(sp);const spinRoot=new THREE.Group();spinRoot.add(w);spinRoot.rotation.y=-Math.PI/2;h.add(spinRoot);g.add(h);v.wheels.push({mesh:spinRoot,holder:h,r:.33,axis:'z'});});
  const tube=(a,b,m=fm)=>{const d=new THREE.Vector3().subVectors(b,a);const o=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,d.length(),8),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());o.castShadow=true;g.add(o);};
  tube(new THREE.Vector3(0,.33,.55),new THREE.Vector3(0,.62,.12));tube(new THREE.Vector3(0,.62,.12),new THREE.Vector3(0,.64,-.32));tube(new THREE.Vector3(0,.33,.55),new THREE.Vector3(0,.3,.05));tube(new THREE.Vector3(0,.3,.05),new THREE.Vector3(0,.62,.12));tube(new THREE.Vector3(0,.3,.05),new THREE.Vector3(0,.64,-.32));tube(new THREE.Vector3(0,.64,-.32),new THREE.Vector3(0,.33,-.55),steel(0x222222));
  tube(new THREE.Vector3(0,.66,-.34),new THREE.Vector3(0,.98,-.3),steel(0x333333));g.add(box(.52,.03,.03,steel(0x222222),0,.99,-.3));
  g.add(box(.1,.04,.22,blackPlastic(),0,.74,.12));
  const pedal=new THREE.Group();pedal.position.set(0,.3,.05);g.add(pedal);v.pedal=pedal;pedal.add(box(.02,.34,.02,steel(0x222222)));[[-1],[1]].forEach(([s])=>{const p=box(.1,.02,.06,steel(0x222222),s*.1,s*.17,0);pedal.add(p);});
  const tl=lamp(0xaa0000,.3);v.brake.push(tl);g.add(box(.06,.04,.03,tl,0,.62,.68));
  v.head=[[0,.95,-.62]];v.tail=[[0,.62,.68]];v.body=g;return v;
}
export function buildBall(){
  const v=shell();const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');const cols=['#ef4444','#fafafa','#2563eb','#fafafa','#f59e0b','#fafafa','#16a34a','#fafafa'];cols.forEach((col,i)=>{x.fillStyle=col;x.fillRect(i*16,0,16,64);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.SphereGeometry(.11,22,16),new THREE.MeshStandardMaterial({map:t,roughness:.45}));m.position.y=.11;m.castShadow=true;v.group.add(m);v.ball=m;v.length=.22;v.width=.22;v.height=.22;return v;
}
export const VEHICLE_FOOT={car:[2.2,.92],bus:[5.3,1.28],truck:[4.1,1.24],auto:[1.4,.7],bike:[1.0,.38],cycle:[.92,.3],ped:[.22,.24],cow:[1.0,.36],dog:[.45,.16],ball:[.11,.11],ego:[2.2,.92]};
export {glass,rubber,steel,lamp,box,cyl,paint as paintMat};

export function buildCarFallback(color='#64748b'){
  const v=shell();v.length=4.3;v.width=1.78;v.height=1.45;const g=v.group;const body=paint(color,{metal:.6,rough:.3});
  g.add(profile([[-2.15,.38],[2.1,.38],[2.15,.72],[1.9,.95],[1.0,1.0],[.55,1.42],[-.7,1.44],[-1.25,1.0],[-2.0,.9],[-2.15,.65]],1.76,body,.06));
  const gl=profile([[.5,1.0],[.6,1.38],[-.65,1.4],[-1.15,1.0]],1.62,glass(),.01);gl.position.y=.02;g.add(gl);
  const tl=lamp(0xaa0000,.3);v.brake.push(tl);[-1,1].forEach(s=>{g.add(box(.4,.12,.05,tl,s*.7,.85,2.14));g.add(box(.3,.1,.05,lamp(0xfff2d0,0),s*.7,.8,-2.16));});
  [[-.86,-1.3],[.86,-1.3],[-.86,1.3],[.86,1.3]].forEach(p=>addWheel(v,p[0],.33,p[1],.33,.22));
  v.head=[[-.7,.8,-2.16],[.7,.8,-2.16]];v.tail=[[-.7,.85,2.14],[.7,.85,2.14]];v.body=g;return v;
}

/** Generic prop loader: scales the model so its extent along `axis` equals `size`, rests it on y=0 and centres it in x/z. */
export async function loadProp(url,size,axis='y'){
  const gltf=await loadGLB(url);const model=gltf.scene.clone(true);
  const b0=new THREE.Box3().setFromObject(model),sz=b0.getSize(new THREE.Vector3());model.scale.setScalar(size/sz[axis]);
  const b=new THREE.Box3().setFromObject(model);model.position.set(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;const m=o.material;if(m&&'roughness' in m)m.roughness=Math.min(m.roughness??.6,.8);});
  const g=new THREE.Group();g.add(model);return g;
}
