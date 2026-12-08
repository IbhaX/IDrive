import * as THREE from 'three';
import {mulberry} from './textures';

/* People and animals: articulated figures with a procedural walk cycle.
   Local frame: forward = -Z, feet on y = 0. anim(phase, moving, t) poses the limbs. */

const SKIN=['#7a5238','#8d6040','#a06f4b','#6a452f','#b58259','#5d3d29'];
const SHIRT=['#c9a27a','#3f6f98','#a8383f','#5c7f40','#c8922c','#d8d4c8','#6a528f','#d9772a','#2f8a82'];
const TROUSER=['#262d3a','#3a3f48','#4a4338','#1f3454','#2f2f33','#5a4f3f'];
const cloth=(c,r=.88)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:0});
const skinMat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.62,metalness:0});
const hair=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9});
const hash=s=>[...String(s)].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,7);
function cap(r,len,m){const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,6,12),m);o.castShadow=true;o.receiveShadow=true;return o;}
function sph(r,m,sx=1,sy=1,sz=1){const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.scale.set(sx,sy,sz);o.castShadow=true;return o;}
function bx(w,h,d,m,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;return o;}

export function buildPerson(opts={}){
  const seed=hash((opts.id||'p')+(opts.scen||''));const R=mulberry(seed);
  const kind=opts.kind||'adult';
  const child=kind==='child',elder=kind==='elder',worker=kind==='worker',woman=kind==='woman'||(kind==='adult'&&R()<.35),mundu=kind==='mundu';
  const H=child?1.12:elder?1.58:woman?1.58:1.7+R()*.1;
  const s=H/1.7;
  const skin=skinMat(opts.skin||SKIN[seed%SKIN.length]);
  const shirtC=opts.color||SHIRT[(seed>>3)%SHIRT.length];
  const shirt=cloth(child?'#2f5aa8':worker?'#f3c20f':shirtC);
  const pants=cloth(child?'#6b6f78':TROUSER[(seed>>5)%TROUSER.length]);
  const hairM=hair(elder?'#cfcfcf':'#15110d');
  const g=new THREE.Group();const body=new THREE.Group();g.add(body);

  const hipY=.92*s;
  const hips=new THREE.Group();hips.position.y=hipY;body.add(hips);
  const pelvis=cap(.15*s,.06*s,pants);pelvis.rotation.z=Math.PI/2;pelvis.scale.set(1,1,.8);hips.add(pelvis);

  const torso=new THREE.Group();torso.position.y=.02*s;hips.add(torso);
  const chest=cap(.155*s*(woman?.9:1),.34*s,shirt);chest.position.y=.28*s;chest.scale.set(1.1,1,.72);torso.add(chest);
  if(worker){const vest=cap(.162*s,.30*s,cloth('#ff7a00'));vest.position.y=.28*s;vest.scale.set(1.12,1,.76);torso.add(vest);torso.add(bx(.36*s,.04*s,.2*s,cloth('#e8e8e8'),0,.22*s,0));}
  const neck=cap(.045*s,.06*s,skin);neck.position.y=.55*s;torso.add(neck);
  const head=new THREE.Group();head.position.y=.68*s;torso.add(head);
  const skull=sph(.105*s*(child?1.18:1),skin,.92,1.08,1);head.add(skull);
  const hr=sph(.108*s*(child?1.18:1),hairM,.95,.9,1.02);hr.position.set(0,.025*s,.012*s);head.add(hr);
  if(woman||child&&R()<.5){const braid=cap(.028*s,.26*s,hairM);braid.position.set(0,-.12*s,.1*s);head.add(braid);}
  if(worker){const hat=sph(.118*s,cloth('#ffd400',.5),1,.7,1.05);hat.position.y=.06*s;head.add(hat);head.add(bx(.2*s,.014*s,.1*s,cloth('#ffd400',.5),0,.04*s,-.1*s));}
  if(!worker&&!woman&&!child&&R()<.4){const cap2=sph(.112*s,cloth('#ffffff'),1,.5,1.05);cap2.position.y=.07*s;head.add(cap2);} // white cap
  // eyes (tiny)
  const eye=new THREE.MeshBasicMaterial({color:0x111111});[-1,1].forEach(d=>{const e=sph(.011*s,eye);e.position.set(d*.036*s,.012*s,-.095*s);head.add(e);});

  // arms
  const arms=[];
  [-1,1].forEach(d=>{
    const sh=new THREE.Group();sh.position.set(d*.2*s,.5*s,0);torso.add(sh);
    const up=cap(.05*s,.22*s,woman&&!child?skin:shirt);up.position.y=-.16*s;sh.add(up);
    const el=new THREE.Group();el.position.y=-.31*s;sh.add(el);
    const lo=cap(.042*s,.2*s,skin);lo.position.y=-.14*s;el.add(lo);
    const hand=sph(.045*s,skin);hand.position.y=-.29*s;el.add(hand);
    arms.push({sh,el,d});
  });
  // legs
  const legs=[];
  const lowerMat=(mundu||(woman&&!child&&opts.saree!==false&&R()<.5))?cloth(mundu?'#f6f3e8':'#b8434a',.9):pants;
  [-1,1].forEach(d=>{
    const th=new THREE.Group();th.position.set(d*.085*s,0,0);hips.add(th);
    const up=cap(.07*s,.3*s,lowerMat);up.position.y=-.22*s;th.add(up);
    const kn=new THREE.Group();kn.position.y=-.43*s;th.add(kn);
    const lo=cap(.052*s,.3*s,(mundu||lowerMat!==pants)?skin:pants);lo.position.y=-.22*s;kn.add(lo);
    const foot=bx(.09*s,.06*s,.24*s,cloth(child?'#222':'#2a211b',.7),0,-.45*s,-.05*s);kn.add(foot);
    legs.push({th,kn,d});
  });
  // garment skirts (mundu / saree)
  if(mundu||(lowerMat!==pants&&woman)){const sk=new THREE.Mesh(new THREE.CylinderGeometry(.14*s,.2*s,.62*s,16,1,true),new THREE.MeshStandardMaterial({color:lowerMat.color,roughness:.9,side:THREE.DoubleSide}));sk.position.y=-.3*s;sk.castShadow=true;hips.add(sk);}
  if(child){const bag=bx(.22*s,.3*s,.12*s,cloth('#c0392b'),0,.32*s,.12*s);torso.add(bag);}
  if(elder){body.rotation.x=.12;const stick=cyl2(.012,.9*s);stick.position.set(.22*s,.45*s,-.15*s);g.add(stick);}
  if(opts.umbrella){const u=new THREE.Group();const canopy=new THREE.Mesh(new THREE.ConeGeometry(.55,.22,20,1,true),new THREE.MeshStandardMaterial({color:'#2d6a4f',roughness:.8,side:THREE.DoubleSide}));canopy.position.y=.25;u.add(canopy);const pole=cyl2(.01,.8);pole.position.y=-.1;u.add(pole);u.position.set(.15*s,H+.08,-.05);g.add(u);}
  if(opts.phone){const ph=bx(.07*s,.14*s,.012,new THREE.MeshStandardMaterial({color:0x101114,roughness:.2,metalness:.6,emissive:0x0a1a33,emissiveIntensity:.8}),0,0,0);ph.position.set(.0,-.28*s,-.06*s);arms[1].el.add(ph);}
  const stickFor=opts.stick;if(stickFor){const st=cyl2(.014,1.2*s);st.position.set(.25*s,.6*s,-.1*s);st.rotation.x=.1;g.add(st);}

  const api={group:g,height:H,r:.4,rig:{legs,arms,hips,torso,head,body,hipY},anim(phase,moving,t=0){
    const sw=moving?Math.sin(phase)*.62:0,kb=moving?Math.max(0,Math.cos(phase))*.6:0,kb2=moving?Math.max(0,-Math.cos(phase))*.6:0;
    legs[0].th.rotation.x=-sw;legs[1].th.rotation.x=sw;legs[0].kn.rotation.x=kb2;legs[1].kn.rotation.x=kb;
    const as=moving?.5:.04;arms[0].sh.rotation.x=sw*as/.62*.9;arms[1].sh.rotation.x=-sw*as/.62*.9;
    if(opts.phone){arms[1].sh.rotation.x=-1.25;arms[1].el.rotation.x=-1.1;arms[1].sh.rotation.z=.12;}
    else{arms[0].el.rotation.x=moving?-.25:-.08;arms[1].el.rotation.x=moving?-.25:-.08;}
    hips.position.y=hipY+(moving?Math.abs(Math.cos(phase))*.035*s:0);
    torso.rotation.y=moving?Math.sin(phase)*.1:0;
    head.rotation.x=opts.phone?.35:(moving?0:Math.sin(t*.8)*.02);
    if(opts.wave){arms[1].sh.rotation.x=-2.6;arms[1].sh.rotation.z=Math.sin(t*9)*.3;}
  }};
  return api;
}
function cyl2(r,len){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,8),new THREE.MeshStandardMaterial({color:'#3a2a1a',roughness:.8}));o.castShadow=true;return o;}

export function buildRider(helmet=true,color='#222'){
  // a seated person for motorbikes/cycles, positioned by caller
  const p=buildPerson({id:'rider'+color,kind:'adult',color});
  return p;
}

const COW_COATS=[['#e9e1d0','#d6c9ae'],['#8a5a3a','#6e4528'],['#cdbfa6','#b9a889'],['#3a2f28','#2a211c']];
export function buildCow(id=''){
  const seed=hash(id);const coat=COW_COATS[seed%COW_COATS.length];
  const m=new THREE.MeshStandardMaterial({color:coat[0],roughness:.92});const m2=new THREE.MeshStandardMaterial({color:coat[1],roughness:.95});const dark=new THREE.MeshStandardMaterial({color:'#1b1512',roughness:.7});
  const g=new THREE.Group();const body=new THREE.Group();g.add(body);
  const torso=cap(.38,.82,m);torso.rotation.z=Math.PI/2;torso.rotation.y=Math.PI/2;torso.position.set(0,1.0,0);torso.rotation.set(Math.PI/2,0,0);body.add(torso);
  const hump=sph(.26,m2,1,.9,1.5);hump.position.set(0,1.42,-.45);body.add(hump);
  const dew=sph(.2,m2,.6,1,1.1);dew.position.set(0,.85,-.7);body.add(dew);
  const neck=cap(.17,.4,m);neck.position.set(0,1.18,-.95);neck.rotation.x=1.0;body.add(neck);
  const head=new THREE.Group();head.position.set(0,1.1,-1.3);body.add(head);
  const skull=cap(.16,.22,m);skull.rotation.x=Math.PI/2-.4;head.add(skull);
  const muzzle=cap(.11,.1,m2);muzzle.rotation.x=Math.PI/2-.6;muzzle.position.set(0,-.1,-.2);head.add(muzzle);
  const nose=sph(.04,dark);nose.position.set(0,-.14,-.3);head.add(nose);
  [-1,1].forEach(d=>{const ear=sph(.07,m2,1.5,.5,1);ear.position.set(d*.2,.1,.02);head.add(ear);const horn=new THREE.Mesh(new THREE.ConeGeometry(.035,.34,8),new THREE.MeshStandardMaterial({color:'#d8d0b8',roughness:.5}));horn.position.set(d*.15,.22,.04);horn.rotation.z=-d*.9;head.add(horn);const eye=sph(.025,dark);eye.position.set(d*.12,.05,-.12);head.add(eye);});
  const tail=cap(.025,.7,m2);tail.position.set(0,1.0,.98);tail.rotation.x=.25;body.add(tail);
  const legs=[];
  [[-.22,-.6],[.22,-.6],[-.22,.6],[.22,.6]].forEach(([x,z],i)=>{const th=new THREE.Group();th.position.set(x,.95,z);const up=cap(.1,.35,m);up.position.y=-.25;th.add(up);const kn=new THREE.Group();kn.position.y=-.5;th.add(kn);const lo=cap(.06,.4,m2);lo.position.y=-.26;kn.add(lo);const hoof=new THREE.Mesh(new THREE.CylinderGeometry(.07,.08,.08,10),dark);hoof.position.y=-.5;kn.add(hoof);g.add(th);legs.push({th,kn});});
  return {group:g,height:1.5,r:1.2,legs,head,anim(phase,moving,t=0){legs.forEach((l,i)=>{const s=Math.sin(phase+(i===0||i===3?0:Math.PI))*(moving?.5:0);l.th.rotation.x=s;l.kn.rotation.x=Math.max(0,-s)*.8;});head.rotation.x=moving?Math.sin(phase*.5)*.05:Math.sin(t*.7)*.08;body.position.y=moving?Math.abs(Math.sin(phase))*.02:0;}};
}
export function buildDog(){
  const m=new THREE.MeshStandardMaterial({color:'#b98c52',roughness:.9});const m2=new THREE.MeshStandardMaterial({color:'#8d6a3a',roughness:.95});const dark=new THREE.MeshStandardMaterial({color:'#15110d',roughness:.6});
  const g=new THREE.Group();const torso=cap(.13,.4,m);torso.rotation.x=Math.PI/2;torso.position.y=.46;g.add(torso);
  const neck=cap(.07,.14,m);neck.position.set(0,.6,-.32);neck.rotation.x=.9;g.add(neck);
  const head=new THREE.Group();head.position.set(0,.66,-.44);g.add(head);head.add(sph(.08,m,1,.9,1.1));
  const snout=cap(.04,.08,m2);snout.rotation.x=Math.PI/2;snout.position.set(0,-.02,-.12);head.add(snout);const nose=sph(.018,dark);nose.position.set(0,-.01,-.18);head.add(nose);
  [-1,1].forEach(d=>{const ear=sph(.04,m2,.6,1.2,.4);ear.position.set(d*.06,.06,.02);ear.rotation.z=d*.5;head.add(ear);});
  const tail=cap(.02,.24,m2);tail.position.set(0,.55,.35);tail.rotation.x=-.9;g.add(tail);
  const legs=[];[[-.08,-.24],[.08,-.24],[-.08,.24],[.08,.24]].forEach(([x,z])=>{const th=new THREE.Group();th.position.set(x,.4,z);const up=cap(.035,.2,m);up.position.y=-.14;th.add(up);const kn=new THREE.Group();kn.position.y=-.28;th.add(kn);const lo=cap(.025,.14,m2);lo.position.y=-.1;kn.add(lo);g.add(th);legs.push({th,kn});});
  return {group:g,height:.7,r:.5,anim(phase,moving,t=0){legs.forEach((l,i)=>{const s=Math.sin(phase*1.6+(i===0||i===3?0:Math.PI))*(moving?.8:0);l.th.rotation.x=s;l.kn.rotation.x=Math.max(0,-s)*.8;});tail.rotation.z=Math.sin(t*10)*.4;head.rotation.x=moving?0:Math.sin(t*1.2)*.1;}};
}
