import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeAsphalt,makeGrass,makeSoil,makePaving,makeConcrete,makePlaster,makeRoofTiles,makeBark,makeLeaf,makeFrond,makeRoadTile,makeSignTexture,makeShopFront,mulberry} from './textures';

export const ROAD=3.5,WALK=4.9,SX=.035,SZ=.07;
export const WX=x=>(x-200)*SX,WZ=y=>(y-300)*SZ;
const THEME={ped:'town',town:'town',junc:'town',two:'suburb',heavy:'suburb',hwy:'highway',rural:'rural',wx:'rural'};
const SPAN=180,Z0=-150;
const hashStr=s=>[...String(s)].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,7);

function bake(group){
  group.updateMatrixWorld(true);const buckets=new Map();
  group.traverse(o=>{if(!o.isMesh)return;let g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(g.index)g=g.toNonIndexed();
    for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
    if(!g.attributes.uv){const n=g.attributes.position.count;g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));}
    if(!g.attributes.normal)g.computeVertexNormals();
    const b=buckets.get(o.material)||{geoms:[],cast:false,recv:false};b.geoms.push(g);b.cast=b.cast||o.castShadow;b.recv=b.recv||o.receiveShadow;buckets.set(o.material,b);});
  const out=new THREE.Group();
  buckets.forEach((b,m)=>{const mg=mergeGeometries(b.geoms,false);if(!mg)return;const mesh=new THREE.Mesh(mg,m);mesh.castShadow=b.cast;mesh.receiveShadow=true;mesh.frustumCulled=false;out.add(mesh);b.geoms.forEach(g=>g.dispose());});
  return out;
}

const PROPS={hydrant:['fire_hydrant',.9],box:['utility_box_01',1.2],bin:['metal_trash_can',.95],barrier:['concrete_road_barrier',.85],grass:['grass_medium_01',.55],fern:['fern_02',.8],rock:['boulder_01',1.2],s2:['shrub_02',1.1],s3:['shrub_03',1.0],s4:['shrub_04',1.3]};
let propP=null;
function loadProps(){if(propP)return propP;const L=new GLTFLoader();propP=Promise.all(Object.entries(PROPS).map(([k,[f,h]])=>new Promise(res=>L.load(`/models/props/${f}/${f}_1k.gltf`,g=>{const o=g.scene;const bb=new THREE.Box3().setFromObject(o);const sz=bb.getSize(new THREE.Vector3());const sc=h/Math.max(sz.y,.01);const w=new THREE.Group();o.scale.setScalar(sc);o.position.set(-(bb.min.x+bb.max.x)/2*sc,-bb.min.y*sc,-(bb.min.z+bb.max.z)/2*sc);w.add(o);o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;}});res([k,w]);},undefined,()=>res([k,null]))))).then(a=>Object.fromEntries(a));return propP;}
const TL=new THREE.TextureLoader();
function pbr(name,rx,ry,{srgb=false}={}){const t=TL.load(`/tex/${name}.jpg`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;}
export function buildWorld(scen,{tier='high',mood='day',maxAniso=8}={}){
  const R0=mulberry(hashStr(scen.id)+7);
  const theme=THEME[scen.cat]||'suburb',layout=scen.layout||'straight';
  const dual=layout==='dual',junction=layout==='junction',crossing=layout==='crossing';
  const wet=mood==='rain'?1:mood==='fog'?.3:0;
  const root=new THREE.Group();const disposables=[];const track=o=>{disposables.push(o);return o;};
  const night=mood==='night';

  /* ---- shared materials ---- */
  const asph=track(makeAsphalt(3));asph.map.repeat.set(1,1);
  const tile=track(makeRoadTile(dual?'dual':'straight',{seed:3}));
  const roadMat=new THREE.MeshStandardMaterial({map:tile.map,bumpMap:tile.bump,bumpScale:1.4,roughnessMap:tile.rough,roughness:1,metalness:0,envMapIntensity:.15});
  if(wet){roadMat.roughness=mood==='rain'?.22:.5;roadMat.roughnessMap=null;roadMat.metalness=.12;roadMat.envMapIntensity=1.6;roadMat.color=new THREE.Color(0x9aa0a8);}
  track(roadMat);
  const roadMat2=roadMat.clone();roadMat2.map=makeRoadTile('straight',{seed:9}).map;roadMat2.map.wrapS=roadMat2.map.wrapT=THREE.RepeatWrapping;track(roadMat2);
  roadMat.map.wrapS=roadMat.map.wrapT=THREE.RepeatWrapping;
  const grassT=track(makeGrass(5,theme==='rural'?'#5a8a38':theme==='highway'?'#6a8a45':'#587f3a'));
  const pave=track(makePaving(11));const conc=track(makeConcrete(13));
  const bark=track(makeBark(23));const palmBark=track(makeBark(31,'#7a6a55'));
  const leaf=track(makeLeaf(29));const frond=track(makeFrond());
  const roofT=track(makeRoofTiles(19));
  const mat=(c,r=.85,m=0,extra={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...extra});

  /* ---- ground ---- */
  const FAR=-340,NEAR=70;
  const gGeo=new THREE.PlaneGeometry(900,(NEAR-FAR)+200);const gm=new THREE.MeshStandardMaterial({map:grassT.map,bumpMap:grassT.bump,bumpScale:1.2,roughness:1,color:0xffffff});
  {const gd=pbr('leafy_grass_diff',150,75,{srgb:true}),gn=pbr('leafy_grass_nor_gl',150,75),gr=pbr('leafy_grass_rough',150,75);gm.map=gd;gm.normalMap=gn;gm.roughnessMap=gr;gm.bumpMap=null;gm.color=new THREE.Color(theme==='rural'?2.1:1.9,theme==='rural'?2.4:2.2,1.3);gm.emissive=new THREE.Color(0xffffff);gm.emissiveMap=gd;gm.emissiveIntensity=night?.05:.5;gm.envMapIntensity=0;gm.needsUpdate=true;}
  const ground=new THREE.Mesh(gGeo,gm);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.03,(NEAR+FAR)/2);ground.receiveShadow=true;root.add(ground);track(gGeo);track(gm);

  /* ---- carriageway ---- */
  const LEN=NEAR-FAR;
  const rGeo=new THREE.PlaneGeometry(7,LEN);const road=new THREE.Mesh(rGeo,roadMat);road.rotation.x=-Math.PI/2;road.position.set(0,0,(NEAR+FAR)/2);road.receiveShadow=true;root.add(road);
  roadMat.map.repeat.set(1,LEN/9);roadMat.bumpMap.repeat.set(1,LEN/9);if(roadMat.roughnessMap)roadMat.roughnessMap.repeat.set(1,LEN/9);
  const med0=ROAD+.07,med1=ROAD+.7;
  const detail=[];
  {const nr=pbr('asphalt_02_nor_gl',2.4,LEN/3);roadMat.normalMap=nr;roadMat.normalScale=new THREE.Vector2(1.1,1.1);roadMat.bumpMap=null;detail.push(nr);
   if(!wet){const rr=pbr('asphalt_02_rough',2.4,LEN/3);roadMat.roughnessMap=rr;detail.push(rr);}roadMat.needsUpdate=true;}
  const scrollers=[roadMat.map].filter(Boolean);
  if(dual){
    const r2=new THREE.Mesh(rGeo,roadMat2);r2.rotation.x=-Math.PI/2;r2.position.set(med1+3.5,0,(NEAR+FAR)/2);r2.receiveShadow=true;root.add(r2);roadMat2.map.repeat.set(1,LEN/9);scrollers.push(roadMat2.map);roadMat2.normalMap=roadMat.normalMap;roadMat2.roughnessMap=roadMat.roughnessMap;roadMat2.bumpMap=null;roadMat2.needsUpdate=true;
    const median=new THREE.Mesh(new THREE.BoxGeometry(med1-med0,.25,LEN),mat(0xa8a69f,.9));median.position.set((med0+med1)/2,.125,(NEAR+FAR)/2);median.castShadow=median.receiveShadow=true;root.add(median);
    const soil=new THREE.Mesh(new THREE.PlaneGeometry(med1-med0-.1,LEN),new THREE.MeshStandardMaterial({color:0x5b7a35,roughness:1}));soil.rotation.x=-Math.PI/2;soil.position.set((med0+med1)/2,.252,(NEAR+FAR)/2);root.add(soil);
  }
  /* ---- footpaths and kerbs ---- */
  const paveMat=new THREE.MeshStandardMaterial({map:pave.map,bumpMap:pave.bump,bumpScale:1.5,roughness:.88,envMapIntensity:.6});
  const kerbMat=new THREE.MeshStandardMaterial({map:conc.map,roughness:.85});
  const junctG=new THREE.Group();root.add(junctG);let wt=root;let jsh=0;
  const walkSeg=(x0,x1,z0,z1)=>{const w=Math.abs(x1-x0),l=z1-z0;const m=paveMat.clone();m.map=pbr('concrete_pavement_02_diff',w/2.2,l/2.2,{srgb:true});m.normalMap=pbr('concrete_pavement_02_nor_gl',w/2.2,l/2.2);m.roughnessMap=pbr('concrete_pavement_02_rough',w/2.2,l/2.2);m.bumpMap=null;m.needsUpdate=true;const b=new THREE.Mesh(new THREE.BoxGeometry(w,.15,l),m);b.position.set((x0+x1)/2,.075,(z0+z1)/2);b.receiveShadow=true;b.castShadow=true;wt.add(b);
    const kerbX=Math.abs(x0)<Math.abs(x1)?x0:x1;const k=new THREE.Mesh(new THREE.BoxGeometry(.2,.17,l),kerbMat);k.position.set(kerbX,.085,(z0+z1)/2);k.receiveShadow=true;wt.add(k);};
  const jz0=WZ(196),jz1=WZ(260);
  if(junction){wt=junctG;walkSeg(-WALK,-ROAD,FAR,jz0);walkSeg(-WALK,-ROAD,jz1,NEAR);wt=root;}else walkSeg(-WALK,-ROAD,FAR,NEAR);
  if(dual){walkSeg(med1+7,med1+8.4,FAR,NEAR);}else walkSeg(ROAD,WALK,FAR,NEAR);
  // road-edge soil/gravel shoulders
  if(theme==='rural'||theme==='highway'){const shm=new THREE.MeshStandardMaterial({map:pbr('asphalt_02_diff',.8,LEN/2,{srgb:true}),normalMap:pbr('asphalt_02_nor_gl',.8,LEN/2),roughness:1,color:0xb5a88e});[-1,1].forEach(s=>{if(dual&&s>0)return;const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.6,LEN),shm);sh.rotation.x=-Math.PI/2;sh.position.set(s*(WALK+.9),.002,(NEAR+FAR)/2);root.add(sh);});}
  if(theme==='town'){const fm=new THREE.MeshStandardMaterial({map:pave.map.clone(),roughness:.9});fm.map.repeat.set(10,200);fm.map.needsUpdate=true;const fl=new THREE.Mesh(new THREE.PlaneGeometry(9,LEN),fm);fl.rotation.x=-Math.PI/2;fl.position.set(-WALK-4.5,.01,(NEAR+FAR)/2);fl.receiveShadow=true;root.add(fl);if(!dual){const fr=fl.clone();fr.position.x=WALK+4.5;root.add(fr);}}

  /* ---- junction side road ---- */
  if(junction){
    const sd=new THREE.Mesh(new THREE.PlaneGeometry(200,jz1-jz0),new THREE.MeshStandardMaterial({map:asph.map.clone(),bumpMap:asph.bump.clone(),bumpScale:1.2,roughness:wet?.25:.9,envMapIntensity:(wet?.9:.12)}));sd.material.map.repeat.set(40,1.2);sd.material.map.needsUpdate=true;sd.material.bumpMap.repeat.set(40,1.2);sd.rotation.x=-Math.PI/2;sd.position.set(-ROAD-100,.002,(jz0+jz1)/2);sd.receiveShadow=true;junctG.add(sd);
    const white=new THREE.MeshStandardMaterial({color:0xefece0,roughness:.7});
    for(let x=-200;x<-6;x+=4){const d=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.14),white);d.rotation.x=-Math.PI/2;d.position.set(x+1.2-ROAD,.006,(jz0+jz1)/2);junctG.add(d);}
    for(let z=jz0+.2;z<jz1-.2;z+=.9){[.42,.67].forEach(o=>{const d=new THREE.Mesh(new THREE.PlaneGeometry(.18,.5),white);d.rotation.x=-Math.PI/2;d.position.set(-ROAD-o+.1,.006,z+.25);junctG.add(d);});}
    // give-way triangle on the side road
    const gv=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.4),new THREE.MeshBasicMaterial({map:makeSignTexture('',{shape:'tri-down'}),transparent:true,opacity:.85}));gv.rotation.x=-Math.PI/2;gv.rotation.z=Math.PI/2;gv.position.set(-ROAD-9,.008,(jz0+jz1)/2-1);junctG.add(gv);
  }

  /* ---- crossing ---- */
  const cz0=WZ(222),cz1=WZ(252);
  const crossG=new THREE.Group();root.add(crossG);
  if(crossing){
    const white=new THREE.MeshStandardMaterial({color:0xf2f0e6,roughness:.55});
    for(let x=-ROAD+.25;x<ROAD-.3;x+=.88){const s=new THREE.Mesh(new THREE.PlaneGeometry(.52,cz1-cz0),white);s.rotation.x=-Math.PI/2;s.position.set(x+.26,.008,(cz0+cz1)/2);s.receiveShadow=true;crossG.add(s);}
    const sl1=new THREE.Mesh(new THREE.PlaneGeometry(ROAD,.22),white);sl1.rotation.x=-Math.PI/2;sl1.position.set(-ROAD/2,.009,WZ(262));crossG.add(sl1);
    const sl2=new THREE.Mesh(new THREE.PlaneGeometry(ROAD,.22),white);sl2.rotation.x=-Math.PI/2;sl2.position.set(ROAD/2,.009,cz0-.9);crossG.add(sl2);
    // 'ZEBRA AHEAD' rumble bands
    for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.PlaneGeometry(ROAD,.1),white);b.rotation.x=-Math.PI/2;b.position.set(-ROAD/2,.009,WZ(262)+2.2+i*.7);crossG.add(b);}
  }
  /* ---- fixed props ---- */
  const fixed=new THREE.Group();root.add(fixed);
  const signBoard=(kind,x,z,yaw,h=2.5)=>{
    const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,h,10),mat(0x8d9096,.5,.8));pole.position.y=h/2;pole.castShadow=true;g.add(pole);
    const spec={zebra:{shape:'sq-blue',symbol:'ped'},giveway:{shape:'tri-down'},school:{shape:'tri',symbol:'child'},stop:{shape:'oct',symbol:'stop'},cow:{shape:'tri',symbol:'cow'},slow:{shape:'tri',symbol:'slow'}}[kind]||{shape:'tri'};
    const tex=makeSignTexture('',spec.shape==='sq-blue'?{shape:'sq',bg:'#1c4fa8',fg:'#fff',border:'#fff',symbol:spec.symbol}:{shape:spec.shape,symbol:spec.symbol});
    const sm=new THREE.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.3,roughness:.4,metalness:.2,side:THREE.DoubleSide,emissive:0x111111});
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(.78,.78),sm);pl.position.y=h-.3;pl.castShadow=true;g.add(pl);
    g.position.set(x,0,z);g.rotation.y=yaw;return g;};
  const signal=(state,x,z)=>{const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,4.2,10),mat(0x3a3d42,.5,.6));pole.position.y=2.1;pole.castShadow=true;g.add(pole);const box=new THREE.Mesh(new THREE.BoxGeometry(.34,1.0,.28),mat(0x1a1b1e,.6));box.position.y=3.9;box.castShadow=true;g.add(box);
    ['red','amber','green'].forEach((c,i)=>{const on=c===state;const col={red:0xff2a20,amber:0xffb000,green:0x20e070}[c];const l=new THREE.Mesh(new THREE.CircleGeometry(.11,20),new THREE.MeshStandardMaterial({color:on?col:0x1c1d20,emissive:on?col:0x000000,emissiveIntensity:on?2.6:0,roughness:.3}));l.position.set(0,4.2-i*.3,-.145);l.rotation.y=Math.PI;g.add(l);});
    g.position.set(x,0,z);return g;};
  if(junction)junctG.add(signBoard('giveway',-ROAD-1.1,jz1+.8,Math.PI/2));
  if(crossing){
    if(scen.cat==='junc'){const st=scen.id==='amber-light'?'amber':'green';crossG.add(signal(st,-WALK+.4,cz1+1.6));crossG.add(signal(st,dual?med0+.2:WALK-.4,cz0-1.2));}
    else{crossG.add(signBoard('zebra',-WALK+.3,cz1+.9,Math.PI/2));crossG.add(signBoard('zebra',WALK-.3,cz0-.9,-Math.PI/2));}
  }
  // distant hills
  const hillM=new THREE.MeshStandardMaterial({color:night?0x0a1410:0x6f8f78,roughness:1,fog:true});
  for(let i=0;i<7;i++){const r=mulberry(900+i);const h=new THREE.Mesh(new THREE.SphereGeometry(70+r()*60,24,12,0,Math.PI*2,0,Math.PI/2),hillM);h.scale.set(2.4,.09+r()*.07,1);h.position.set((i%2?1:-1)*(150+r()*130),-1,-330-r()*100+i*30);root.add(h);}

  /* ---- decor item builders ---- */
  const plasterCols=['#e8dcc0','#d8c3a0','#e9e4da','#c9d6c0','#e5c9b8','#bcd0d8','#f0d9a0','#d4a6a0'];
  const plasterMats=plasterCols.map((c,i)=>track(new THREE.MeshStandardMaterial({map:makePlaster(c,40+i).map,roughness:.92})));
  const roofMat=new THREE.MeshStandardMaterial({map:roofT.map,bumpMap:roofT.bump,bumpScale:2,roughness:.85});
  const glassM=new THREE.MeshStandardMaterial({color:0x1a2630,roughness:.12,metalness:.5,envMapIntensity:1.6});
  const woodM=mat(0x4e3a28,.8);const whiteM=mat(0xf0ece2,.85);const steelM=mat(0x8d9096,.4,.85);const darkM=mat(0x23262a,.7,.3);
  const lampEm=new THREE.MeshStandardMaterial({color:0xfff0d0,emissive:0xffd9a0,emissiveIntensity:night?4:.25,roughness:.3});
  const poolMat=new THREE.MeshBasicMaterial({color:0xffc880,transparent:true,opacity:.0,blending:THREE.AdditiveBlending,depthWrite:false});
  const poolTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,200,130,.55)');g.addColorStop(.5,'rgba(255,190,110,.18)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
  poolMat.map=poolTex;poolMat.opacity=night||mood==='rain'?.9:0;
  const M=(g,m,x=0,y=0,z=0,cast=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;return o;};
  const B=(w,h,d,m,x,y,z)=>M(new THREE.BoxGeometry(w,h,d),m,x,y,z);
  const Cy=(r0,r1,h,m,x,y,z,seg=10)=>M(new THREE.CylinderGeometry(r0,r1,h,seg),m,x,y,z);

  const lampPost=side=>{const g=new THREE.Group();g.add(Cy(.05,.08,7.4,steelM,0,3.7,0,10));const arm=B(.06,.06,2.1,steelM,0,7.35,-side*1.0);arm.position.x=0;g.add(arm);arm.rotation.y=0;arm.position.set(-side*1.0,7.4,0);arm.rotation.set(0,Math.PI/2,0);g.add(B(.9,.14,.34,darkM,-side*2.0,7.35,0));g.add(B(.7,.04,.26,lampEm,-side*2.0,7.26,0));
    const pool=M(new THREE.PlaneGeometry(14,10),poolMat,-side*2.0,.03,0,false);pool.rotation.x=-Math.PI/2;g.add(pool);return g;};
  const ePole=()=>{const g=new THREE.Group();g.add(Cy(.12,.16,9,mat(0x9a968c,.9),0,4.5,0,10));g.add(B(2.0,.1,.1,woodM,0,8.5,0));g.add(B(.08,.08,.9,woodM,0,8.0,0));
    [-.9,-.3,.3,.9].forEach(x=>g.add(Cy(.03,.03,.22,mat(0xd8d4c8,.3),x,8.62,0,6)));
    const pts=[-.9,-.3,.3,.9];pts.forEach(x=>{const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(x,8.65,0),new THREE.Vector3(x,8.2,18),new THREE.Vector3(x,8.65,36)]);g.add(M(new THREE.TubeGeometry(curve,8,.012,4),darkM,0,0,0,false));});
    g.add(B(.5,.8,.3,mat(0x6a6e72,.6,.5),.35,3.5,.18));return g;};
  const guard=()=>{const g=new THREE.Group();g.add(B(.1,.8,.1,steelM,0,.4,0));g.add(B(.12,.3,4.2,mat(0xc2c6ca,.4,.9),0,.65,2));return g;};
  const milestone=()=>{const g=new THREE.Group();g.add(B(.3,.7,.14,whiteM,0,.35,0));g.add(B(.3,.2,.14,mat(0xf1b700,.7),0,.8,0));return g;};
  const shrub=(seed,s=1)=>{const r=mulberry(seed);const g=new THREE.Group();const m=mat(new THREE.Color().setHSL(.27+r()*.05,.5,.22+r()*.1),.95);for(let i=0;i<4;i++){const b=M(new THREE.IcosahedronGeometry((.5+r()*.3)*s,1),m,(r()-.5)*.8*s,(.4+r()*.3)*s,(r()-.5)*.8*s);g.add(b);}return g;};
  const palm=seed=>{const r=mulberry(seed);const g=new THREE.Group();const h=7+r()*6,lean=(r()-.5)*1.4;const pts=[];for(let i=0;i<=8;i++){const t=i/8;pts.push(new THREE.Vector3(Math.sin(t*1.3)*lean*.4,t*h,0));}
    const curve=new THREE.CatmullRomCurve3(pts);const tg=new THREE.TubeGeometry(curve,14,.2,10,false);const tm=new THREE.MeshStandardMaterial({map:palmBark.map,roughness:.95});g.add(M(tg,tm));
    const top=pts[8];const fm=new THREE.MeshStandardMaterial({map:frond.map,alphaTest:.45,side:THREE.DoubleSide,roughness:.7});
    for(let i=0;i<13;i++){const a=i/13*Math.PI*2+r()*.3;const fg=new THREE.PlaneGeometry(1.5,3.6,2,8);const p=fg.attributes.position;for(let k=0;k<p.count;k++){const y=p.getY(k)+1.8;p.setZ(k,-y*y*.07*(1+r()*.0));}fg.translate(0,1.8,0);fg.computeVertexNormals();const f=M(fg,fm,top.x,top.y,top.z,false);f.rotation.set(-.35-r()*.45,a,0,'YXZ');f.rotation.order='YXZ';f.rotation.y=a;g.add(f);}
    for(let i=0;i<6;i++)g.add(M(new THREE.SphereGeometry(.14,8,6),mat(0x6a8a3a,.7),top.x+Math.cos(i)*.2,top.y-.3,top.z+Math.sin(i)*.2,false));return g;};
  const broadTree=seed=>{const r=mulberry(seed);const g=new THREE.Group();const h=3.5+r()*2;g.add(Cy(.22,.38,h,new THREE.MeshStandardMaterial({map:bark.map,roughness:.95}),0,h/2,0,10));
    const lm=new THREE.MeshStandardMaterial({map:leaf.map,bumpMap:leaf.map,bumpScale:3,roughness:.88,color:new THREE.Color().setHSL(.27+r()*.04,.5,.55)});
    for(let i=0;i<7;i++){const gg=new THREE.IcosahedronGeometry(1.8+r()*1.3,2);const p=gg.attributes.position;for(let k=0;k<p.count;k++){const n=1+(Math.sin(p.getX(k)*3.1+i)+Math.cos(p.getZ(k)*2.7))*.08;p.setXYZ(k,p.getX(k)*n,p.getY(k)*n*.85,p.getZ(k)*n);}gg.computeVertexNormals();g.add(M(gg,lm,(r()-.5)*3.2,h+1.2+r()*2,(r()-.5)*3.2));}
    return g;};
  const shop=(seed,side)=>{const r=mulberry(seed);const g=new THREE.Group();const w=9+r()*2,d=7,h=3.4+r()*.5;const pm=plasterMats[seed%plasterMats.length];
    g.add(B(d,h,w,pm,0,h/2,0));g.add(B(d+.3,.25,w+.3,mat(0x9a948a,.9),0,h+.12,0));
    const names=['STORES','KERALA TEXTILES','PHARMACY','BAKERY','MOBILE HUB','HOTEL','FRUITS','GENERAL STORE','CHAI','TAILORS'];const cols=['#c8302a','#1e6fb8','#2f9e5b','#d98a1a','#6a3fa0','#1f8a8a'];
    const sf=track(makeShopFront(seed,{sign:names[seed%names.length],signColor:cols[(seed>>2)%cols.length]}));const fm=new THREE.MeshStandardMaterial({map:sf.map,roughness:.7,emissive:night?0x332a18:0x000000,emissiveMap:night?sf.map:null,emissiveIntensity:night?.8:0});
    const front=M(new THREE.PlaneGeometry(w-.6,h-.5),fm,side>0?-d/2-.01:d/2+.01,h/2,0);front.rotation.y=side>0?-Math.PI/2:Math.PI/2;g.add(front);
    const aw=B(1.4,.1,w-.4,mat(r()>.5?0xb02a24:0x1f5fa8,.8),side>0?-d/2-.65:d/2+.65,h-.55,0);aw.rotation.z=side>0?.28:-.28;g.add(aw);
    for(let k=0;k<2;k++)g.add(B(d*.5,.7,.7,mat(0x3a7ab8,.4,.2),0,h+.6,(k-.5)*w*.4)); // water tanks
    // upper floor windows
    for(let k=0;k<3;k++)g.add(B(.05,.9,1.2,glassM,side>0?-d/2-.03:d/2+.03,h-.2,(k-1)*2.8));
    g.userData.side=side;return g;};
  const flats=(seed,side)=>{const r=mulberry(seed);const g=new THREE.Group();const fl=4,h=3*fl,w=11,d=9;const pm=plasterMats[(seed+3)%plasterMats.length];g.add(B(d,h,w,pm,0,h/2,0));
    for(let f=0;f<fl;f++)for(let k=0;k<3;k++){g.add(B(.06,1.2,1.5,glassM,side>0?-d/2-.03:d/2+.03,1.6+f*3,(k-1)*3.2));g.add(B(.9,.12,2.2,whiteM,side>0?-d/2-.45:d/2+.45,.3+f*3,(k-1)*3.2));}
    g.add(B(d+.3,.3,w+.3,mat(0x7d776e,.9),0,h+.15,0));g.add(B(2.2,1.2,2.2,mat(0x3a7ab8,.4,.2),0,h+.9,0));return g;};
  const house=(seed,side)=>{const r=mulberry(seed);const g=new THREE.Group();const w=9,d=7,h=3.1;const pm=plasterMats[(seed+1)%plasterMats.length];
    g.add(B(d,h,w,pm,0,h/2+.4,0));g.add(B(d+.5,.4,w+.5,mat(0xb8b0a0,.9),0,.2,0));
    const rf=B(Math.sqrt(2)*(d/2+1.1),.16,w+1.8,roofMat,0,0,0);const mk=sgn=>{const p=B((d/2+1.1)/Math.cos(.5),.18,w+1.8,roofMat,sgn*(d/4+.35),h+1.25,0);p.rotation.z=-sgn*.5;return p;};g.add(mk(1),mk(-1));
    g.add(B(.22,.22,w+1.9,mat(0x8a3d24,.8),0,h+1.95,0));
    g.add(B(.05,1.5,1.2,glassM,side>0?-d/2-.03:d/2+.03,2.2,-2.4));g.add(B(.05,1.5,1.2,glassM,side>0?-d/2-.03:d/2+.03,2.2,2.4));g.add(B(.06,2.2,1.2,woodM,side>0?-d/2-.04:d/2+.04,1.5,0));
    for(const z of[-3.6,-1.2,1.2,3.6])g.add(Cy(.12,.12,2.6,whiteM,side>0?-d/2-1.2:d/2+1.2,1.7,z,10));g.add(B(1.6,.12,w,woodM,side>0?-d/2-.85:d/2+.85,3.0,0));
    // compound wall
    g.add(B(.2,1.3,w+4,mat(0xc9bba0,.9),side>0?-d/2-4.2:d/2+4.2,.65,0));return g;};

  /* ---- decor layout ---- */
  const items=[];const add=(g,x,z,yaw=0,s=1,tags={})=>{g.position.set(x,0,z);g.rotation.y=yaw;g.scale.setScalar(s);items.push({g,z,...tags});};
  const R=mulberry(hashStr(scen.id)+77);const rr=()=>R()*1e9|0;
  const leftEdge=-WALK,rightEdge=dual?med1+8.4:WALK;
  for(let z=Z0;z<Z0+SPAN;z+=30){add(lampPost(-1),leftEdge-.4,z+4,0);if(!dual)add(lampPost(1),rightEdge+.4,z+19,Math.PI);else add(lampPost(1),(med0+med1)/2,z+19,Math.PI);}
  if(theme!=='highway')for(let z=Z0;z<Z0+SPAN;z+=36)add(ePole(),leftEdge-1.2,z+12,0);
  if(dual||theme==='highway')for(let z=Z0;z<Z0+SPAN;z+=4)add(guard(),leftEdge-.9,z,0);
  if(dual)for(let z=Z0;z<Z0+SPAN;z+=3.6)add(shrub(hashStr('m'+z),.55),(med0+med1)/2,z,0);
  if(theme==='highway'||theme==='rural')for(let z=Z0;z<Z0+SPAN;z+=60)add(milestone(),leftEdge-.6,z+25,Math.PI/2);
  const bandL=leftEdge-3,bandR=rightEdge+3;
  const scatter=(side,xBase,skipJ)=>{let z=Z0;while(z<Z0+SPAN){const k=R();const tag={skipJ,side};const sx=side<0?-1:1;
    if(theme==='town'){if(side>0&&dual){add(broadTree(rr()),bandR+2+R()*6,z,R()*6,1,tag);z+=7;continue;}const w=11;add(k<.75?shop(rr(),sx):flats(rr(),sx),sx*(Math.abs(xBase)+3.2+(side<0?0:0)),z+w/2,0,1,tag);z+=w;}
    else if(theme==='suburb'){if(k<.35){add(house(rr(),sx),sx*(Math.abs(xBase)+4),z+7,0,1,tag);z+=15;}else if(k<.55&&side<0){add(shop(rr(),sx),sx*(Math.abs(xBase)+3.2),z+6,0,1,tag);z+=12;}else{add(palm(rr()),sx*(Math.abs(xBase)+1+R()*4),z+3,R()*6,1,tag);z+=6+R()*5;}}
    else if(theme==='rural'){if(k<.15){add(house(rr(),sx),sx*(Math.abs(xBase)+10),z+8,0,1,tag);z+=18;}else{add(palm(rr()),sx*(Math.abs(xBase)+R()*14),z,R()*6,1,tag);z+=4+R()*6;}}
    else{add(k<.5?broadTree(rr()):palm(rr()),sx*(Math.abs(xBase)+1.5+R()*8),z,R()*6,1,tag);z+=6+R()*8;}}};
  scatter(-1,bandL,true);scatter(1,bandR,false);
  for(let i=0;i<26;i++)add(R()<.55?palm(rr()):broadTree(rr()),(R()<.5?-1:1)*(26+R()*40),Z0+R()*SPAN,R()*6,1.2,{far:true});
  // bake: junction left-hand items stay individual so they can hide while crossing the side road
  const keep=junction?items.filter(i=>i.skipJ&&i.side<0&&!i.far&&Math.abs(i.g.position.x)<30):[];
  const bakedSrc=new THREE.Group();items.filter(i=>!keep.includes(i)).forEach(i=>bakedSrc.add(i.g));
  const baked=bake(bakedSrc);
  const chunkA=baked,chunkB=baked.clone();
  const decor=new THREE.Group();decor.add(chunkA,chunkB);root.add(decor);
  const keepGroup=new THREE.Group();keep.forEach(i=>{keepGroup.add(i.g);});if(keep.length){const wrapper=new THREE.Group();wrapper.add(keepGroup);root.add(wrapper);}
  keep.forEach(i=>i.g.traverse(o=>{if(o.isMesh){o.castShadow=true;}}));
  // shadow of baked decor only for tier != low
  const propsG=new THREE.Group();root.add(propsG);const pitems=[];let propsDead=false;
  loadProps().then(P=>{if(propsDead)return;const put=(k,x,z,yaw)=>{if(!P[k])return;const g=P[k].clone(true);g.position.x=x;g.rotation.y=yaw;propsG.add(g);pitems.push({g,z});};
    for(let z=Z0;z<Z0+SPAN;z+=45){if(theme==='highway'||dual){put('barrier',leftEdge-.2,z,0);put('barrier',leftEdge-.2,z+3.2,0);}else{put('bin',leftEdge-1.7,z+9,R()*6);put('hydrant',leftEdge-1.9,z+27,0);put('box',leftEdge-2.2,z+36,Math.PI/2);}}
    const rx=()=>leftEdge-2.6-R()*5,rrx=()=>rightEdge+2.2+R()*5;
    for(let z=Z0;z<Z0+SPAN;z+=9){const k=R();if(theme==='highway'||dual){put('grass',rx(),z+R()*6,R()*6);put('grass',rrx(),z+R()*6,R()*6);}else{put(k<.5?'grass':'fern',rx(),z+R()*8,R()*6);put(R()<.5?'grass':'fern',rrx(),z+R()*8,R()*6);}}
    for(let z=Z0;z<Z0+SPAN;z+=14){const q=['s2','s3','s4'][R()*3|0];put(q,rx()-.5,z+R()*10,R()*6);if(R()<.7)put(['s2','s3','s4'][R()*3|0],rrx()+.5,z+R()*10,R()*6);}
    if(theme==='rural'||theme==='highway')for(let z=Z0;z<Z0+SPAN;z+=40){put('rock',rx()-1,z+R()*20,R()*6);put('rock',rrx()+1,z+R()*20,R()*6);}
    update(lastScroll);});
  let lastScroll=0;
  const lampPoolBake=night||mood==='rain';
  const update=(scroll)=>{
    const o=((scroll%SPAN)+SPAN)%SPAN;chunkA.position.z=o;chunkB.position.z=o-SPAN;
    keep.forEach(i=>{let zz=((i.z-Z0+scroll)%SPAN+SPAN)%SPAN+Z0;i.g.position.z=zz;i.g.visible=!(zz>jz0+jsh-6&&zz<jz1+jsh+6);});
    lastScroll=scroll;pitems.forEach(i=>{const zz=((i.z-Z0+scroll)%SPAN+SPAN)%SPAN+Z0;i.g.position.z=zz;i.g.visible=!(junction&&zz>jz0+jsh-6&&zz<jz1+jsh+6)&&!(crossing&&zz>cz0-4&&zz<cz1+4);});
    const off=scroll/9;scrollers.forEach(t=>{t.offset.y=off;});detail.forEach(t=>{t.offset.y=scroll/3;});
  };
  update(0);
  root.traverse(o=>{if(o.isMesh){o.receiveShadow=true;}});
  return {root,update,setJ(v){jsh=v;junctG.position.z=v;},cross:crossG,decor,roadMat,jz0,jz1,cz0,cz1,dispose(){propsDead=true;disposables.forEach(d=>d.dispose&&d.dispose());root.traverse(o=>{if(o.geometry)o.geometry.dispose();});}};
}
