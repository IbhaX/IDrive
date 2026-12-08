// Realistic crash effects: per-vertex crumple-zone deformation, glass/plastic debris, sparks, steam and dust.
import * as THREE from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function makeDeformer(car){
  const grp=car.group;grp.updateMatrixWorld(true);const gInv=new THREE.Matrix4().copy(grp.matrixWorld).invert();
  const meshes=[];
  car.body.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;
    o.geometry=o.geometry.clone();const pa=o.geometry.attributes.position;const m2g=new THREE.Matrix4().multiplyMatrices(gInv,o.matrixWorld);const g2m=new THREE.Matrix4().copy(m2g).invert();
    const og=new Float32Array(pa.count*3),v=new THREE.Vector3();for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m2g);og[i*3]=v.x;og[i*3+1]=v.y;og[i*3+2]=v.z;}
    meshes.push({o,pa,og,g2m:g2m.elements,orig:pa.array.slice(),nrm:o.geometry.attributes.normal?o.geometry.attributes.normal.array.slice():null});});
  const zf=-car.length/2,Lc=car.length*.5;let step=0;
  function apply(c,full){
    step++;const e=new Array(16);
    for(const M of meshes){
      const og=M.og,out=M.pa.array,g=M.g2m,n=M.pa.count;
      for(let i=0;i<n;i++){
        let x=og[i*3],y=og[i*3+1],z=og[i*3+2];const d=z-zf;
        if(d<Lc*1.25&&c>.005){
          const w=clamp(1-d/Lc,0,1),w2=w*w*(3-2*w);
          const nz=Math.sin(x*9.1+y*7.3+z*5.7)*Math.cos(y*11.3+x*3.1);const ny=Math.sin(x*6.7-z*8.9+1.3);
          z+=c*Math.pow(w,.8)*1.04+nz*c*.09*w2;
          x+=Math.sin(y*12+z*4)*c*.07*w2+x*c*.13*w2;
          if(y>.62)y+=c*.34*w2*(.55+.45*Math.sin(d*7+x*2))+ny*c*.05*w2;else y-=c*.06*w2*Math.abs(ny);
        }
        // cabin pushed slightly by the engine block, roof line flexes
        if(d>=Lc*.9&&d<Lc*2.1&&c>.35){const k=clamp((Lc*2.1-d)/(Lc*1.2),0,1),cc=c-.35;z+=cc*.42*k*k*(3-2*k);
          // A-pillar / windscreen / roof buckle and doors fold as the engine bay is used up
          const kb=Math.sin(clamp((d-Lc*.9)/(Lc*1.1),0,1)*Math.PI);if(y>.85)y+=cc*.09*kb*(.6+.4*Math.sin(x*6+d*9));x*=1-cc*.035*kb*(y>.85?1:0);y-=cc*.04*kb*(y<=.85?1:0)*Math.abs(Math.sin(d*8));}
        out[i*3]=g[0]*x+g[4]*y+g[8]*z+g[12];out[i*3+1]=g[1]*x+g[5]*y+g[9]*z+g[13];out[i*3+2]=g[2]*x+g[6]*y+g[10]*z+g[14];
      }
      M.pa.needsUpdate=true;
      if(full||step%5===0){M.o.geometry.computeVertexNormals();}
    }
  }
  function reset(){for(const M of meshes){M.pa.array.set(M.orig);M.pa.needsUpdate=true;if(M.nrm){M.o.geometry.attributes.normal.array.set(M.nrm);M.o.geometry.attributes.normal.needsUpdate=true;}}}
  return{apply,reset,zf,Lc};
}
// instanced ballistic debris
export function makeDebris(scene,max=260){
  const geo=new THREE.BoxGeometry(1,1,1);
  const mats={glass:new THREE.MeshPhysicalMaterial({color:0xcfe9f5,transparent:true,opacity:.55,roughness:.05,metalness:0,clearcoat:1,envMapIntensity:1.5}),
    plastic:new THREE.MeshStandardMaterial({color:0x1b1b1e,roughness:.5,metalness:.2}),paint:new THREE.MeshStandardMaterial({color:0xb3121b,roughness:.35,metalness:.4}),metal:new THREE.MeshStandardMaterial({color:0x9aa3ad,roughness:.35,metalness:.9})};
  const groups={};const items=[];
  for(const k of Object.keys(mats)){const im=new THREE.InstancedMesh(geo,mats[k],max);im.count=0;im.frustumCulled=false;im.castShadow=true;scene.add(im);groups[k]={im,n:0};}
  const dum=new THREE.Object3D();
  // steam / dust sprites
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
  const smTex=new THREE.CanvasTexture(c);const puffs=[];
  const sparks=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xffb347,size:.07,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));sparks.frustumCulled=false;scene.add(sparks);let sp=[];
  function clear(){for(const k in groups){groups[k].n=0;groups[k].im.count=0;}items.length=0;for(const p of puffs){scene.remove(p.s);p.s.material.dispose();}puffs.length=0;sp=[];sparks.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(0),3));}
  function piece(kind,pos,vel,size,spin){const g=groups[kind];if(g.n>=max)return;const i=g.n++;g.im.count=g.n;items.push({kind,i,p:pos.clone(),v:vel.clone(),s:size.clone(),r:new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6),w:spin.clone(),rest:false});}
  function puff(pos,vel,size,life,color=0xffffff,op=.5){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smTex,color,transparent:true,opacity:op,depthWrite:false}));s.position.copy(pos);s.scale.setScalar(size);scene.add(s);puffs.push({s,v:vel.clone(),life,age:0,size,op});}
  function spark(pos,vel){sp.push({p:pos.clone(),v:vel.clone(),life:.5+Math.random()*.6,age:0});}
  function burst(origin,wallZ,energy,vx){ // energy 0..1
    const n=Math.round(40+energy*160);
    for(let i=0;i<n;i++){const k=i%10<6?'glass':i%10<8?'plastic':i%10<9?'paint':'metal';const sz=k==='glass'?.04+Math.random()*.08:.05+Math.random()*.16;
      const v=new THREE.Vector3((Math.random()-.5)*(3+energy*6),1+Math.random()*(2+energy*5),(Math.random()*.6+.1)*(4+energy*9)+vx*.15);
      piece(k,new THREE.Vector3(origin.x+(Math.random()-.5)*1.5,origin.y+Math.random()*.8,origin.z+(Math.random()-.5)*.4),v,new THREE.Vector3(sz,sz*.15,sz*(.6+Math.random())),new THREE.Vector3((Math.random()-.5)*20,(Math.random()-.5)*20,(Math.random()-.5)*20));}
    for(let i=0;i<30+energy*90;i++)spark(new THREE.Vector3(origin.x+(Math.random()-.5)*1.6,origin.y+Math.random()*.5,origin.z),new THREE.Vector3((Math.random()-.5)*6,Math.random()*4,Math.random()*5+1));
    for(let i=0;i<8;i++)puff(new THREE.Vector3(origin.x+(Math.random()-.5)*1.2,origin.y+.3,origin.z+.8),new THREE.Vector3((Math.random()-.5)*.8,.6+Math.random(),.2+Math.random()*.6),1+Math.random()*1.2,2.6+Math.random()*1.4,0xe9edf2,.45);
    for(let i=0;i<6;i++)puff(new THREE.Vector3(origin.x+(Math.random()-.5)*2,.2,origin.z+.2),new THREE.Vector3((Math.random()-.5)*3,.15,Math.random()*2),1.4+Math.random(),1.8,0xb9a58a,.35);
  }
  function update(dt){
    for(const it of items){if(it.rest)continue;it.v.y-=9.81*dt;it.p.addScaledVector(it.v,dt);it.r.x+=it.w.x*dt;it.r.y+=it.w.y*dt;it.r.z+=it.w.z*dt;
      if(it.p.y<it.s.y*.5+.01){it.p.y=it.s.y*.5+.01;if(Math.abs(it.v.y)<.8){it.v.set(0,0,0);it.w.set(0,0,0);it.rest=true;}else{it.v.y*=-.35;it.v.x*=.7;it.v.z*=.7;it.w.multiplyScalar(.5);}}
      dum.position.copy(it.p);dum.rotation.copy(it.r);dum.scale.copy(it.s);dum.updateMatrix();groups[it.kind].im.setMatrixAt(it.i,dum.matrix);}
    for(const k in groups)groups[k].im.instanceMatrix.needsUpdate=true;
    for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.age+=dt;const t=p.age/p.life;if(t>=1){scene.remove(p.s);p.s.material.dispose();puffs.splice(i,1);continue;}p.s.position.addScaledVector(p.v,dt);p.s.scale.setScalar(p.size*(1+t*1.8));p.s.material.opacity=p.op*(1-t);}
    if(sp.length){const arr=new Float32Array(sp.length*3);for(let i=sp.length-1;i>=0;i--){const s=sp[i];s.age+=dt;if(s.age>s.life){sp.splice(i,1);continue;}s.v.y-=9.81*dt;s.p.addScaledVector(s.v,dt);if(s.p.y<.02){s.p.y=.02;s.v.y*=-.3;}}
      const a2=new Float32Array(sp.length*3);sp.forEach((s,i)=>{a2[i*3]=s.p.x;a2[i*3+1]=s.p.y;a2[i*3+2]=s.p.z;});sparks.geometry.setAttribute('position',new THREE.BufferAttribute(a2,3));}else if(sparks.geometry.attributes.position?.count)sparks.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(0),3));
  }
  function steam(pos,dt){if(Math.random()<dt*14)puff(pos.clone().add(new THREE.Vector3((Math.random()-.5)*.5,0,(Math.random()-.5)*.3)),new THREE.Vector3((Math.random()-.5)*.3,.9+Math.random()*.5,.1),.5+Math.random()*.5,2.2,0xf4f6f8,.4);}
  return{burst,update,clear,steam,puff};
}
