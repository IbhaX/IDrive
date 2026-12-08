import * as THREE from 'three';

/* Effects: soft point-sprite particles (smoke, dust, sparks, fire glow) and instanced
   solid shards (glass, plastic, paint flakes) with gravity and ground bounce. */

const VS=`attribute float size;attribute float alpha;attribute vec3 col;varying float vA;varying vec3 vC;uniform float uScale;
void main(){vA=alpha;vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*uScale/max(.1,-mv.z),0.,300.);}`;
const FS=`varying float vA;varying vec3 vC;
void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=smoothstep(.5,.05,d)*vA;if(a<.003)discard;gl_FragColor=vec4(vC,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export class Puffs{
  constructor(scene,max=400,additive=false){
    this.max=max;this.list=[];this.additive=additive;
    const g=new THREE.BufferGeometry();this.pos=new Float32Array(max*3);this.size=new Float32Array(max);this.alpha=new Float32Array(max);this.col=new Float32Array(max*3);
    g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('size',new THREE.BufferAttribute(this.size,1));g.setAttribute('alpha',new THREE.BufferAttribute(this.alpha,1));g.setAttribute('col',new THREE.BufferAttribute(this.col,3));
    g.setDrawRange(0,0);
    this.mat=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{uScale:{value:600}}});
    this.points=new THREE.Points(g,this.mat);this.points.frustumCulled=false;this.points.renderOrder=additive?6:5;scene.add(this.points);this.geo=g;
  }
  emit(p){if(this.list.length>=this.max)this.list.shift();this.list.push({x:p.x,y:p.y,z:p.z,vx:p.vx||0,vy:p.vy||0,vz:p.vz||0,life:p.life||1,max:p.life||1,size:p.size||.5,grow:p.grow||0,r:p.r??1,g:p.g??1,b:p.b??1,a:p.a??1,gravity:p.gravity||0,drag:p.drag??.9,ground:p.ground||false});}
  update(dt,scale){
    this.mat.uniforms.uScale.value=scale;const L=this.list;let n=0;
    for(let i=L.length-1;i>=0;i--){const p=L[i];p.life-=dt;if(p.life<=0){L.splice(i,1);}}
    for(const p of L){p.vy-=p.gravity*dt;const k=Math.pow(p.drag,dt*60);p.vx*=k;p.vy*=k;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.ground&&p.y<.02){p.y=.02;p.vy=Math.abs(p.vy)*.3;}
      const t=1-p.life/p.max;const i=n++;this.pos[i*3]=p.x;this.pos[i*3+1]=p.y;this.pos[i*3+2]=p.z;this.size[i]=p.size+p.grow*t;this.alpha[i]=p.a*(t<.12?t/.12:1-(t-.12)/.88)*(this.additive?1:1);this.col[i*3]=p.r;this.col[i*3+1]=p.g;this.col[i*3+2]=p.b;}
    this.geo.setDrawRange(0,n);['position','size','alpha','col'].forEach(k=>{this.geo.attributes[k].needsUpdate=true;});
  }
  clear(){this.list.length=0;this.geo.setDrawRange(0,0);}
  dispose(){this.geo.dispose();this.mat.dispose();this.points.removeFromParent();}
}

export class Shards{
  constructor(scene,max=160,{glass=false}={}){
    this.max=max;this.list=[];this.glass=glass;
    const g=new THREE.BoxGeometry(1,1,1);
    const m=glass?new THREE.MeshPhysicalMaterial({color:0xcfe6f2,roughness:.05,metalness:0,transparent:true,opacity:.55,envMapIntensity:2,side:THREE.DoubleSide}):new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5,metalness:.3});
    this.mesh=new THREE.InstancedMesh(g,m,max);this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.mesh.castShadow=!glass;this.mesh.frustumCulled=false;this.mesh.count=0;
    this.mesh.setColorAt(0,new THREE.Color(1,1,1));scene.add(this.mesh);this._m=new THREE.Matrix4();this._q=new THREE.Quaternion();this._e=new THREE.Euler();this._s=new THREE.Vector3();this._p=new THREE.Vector3();this._c=new THREE.Color();
  }
  emit(p){if(this.list.length>=this.max)this.list.shift();this.list.push({x:p.x,y:p.y,z:p.z,vx:p.vx,vy:p.vy,vz:p.vz,rx:Math.random()*6,ry:Math.random()*6,rz:Math.random()*6,wx:(Math.random()-.5)*18,wy:(Math.random()-.5)*18,wz:(Math.random()-.5)*18,sx:p.sx,sy:p.sy,sz:p.sz,life:p.life||4,color:p.color||0xffffff,rest:false});}
  update(dt){
    const L=this.list;for(let i=L.length-1;i>=0;i--){L[i].life-=dt;if(L[i].life<=0)L.splice(i,1);}
    let n=0;
    for(const p of L){
      if(!p.rest){p.vy-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rx+=p.wx*dt;p.ry+=p.wy*dt;p.rz+=p.wz*dt;
        const floor=p.sy*.5;if(p.y<floor){p.y=floor;if(Math.abs(p.vy)<1.2){p.rest=true;p.vx=p.vy=p.vz=0;}else{p.vy=-p.vy*.38;p.vx*=.6;p.vz*=.6;p.wx*=.5;p.wy*=.5;p.wz*=.5;}}}
      this._e.set(p.rx,p.ry,p.rz);this._q.setFromEuler(this._e);this._s.set(p.sx,p.sy,p.sz);this._p.set(p.x,p.y,p.z);this._m.compose(this._p,this._q,this._s);this.mesh.setMatrixAt(n,this._m);this._c.setHex(p.color);this.mesh.setColorAt(n,this._c);n++;
    }
    this.mesh.count=n;this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
  }
  clear(){this.list.length=0;this.mesh.count=0;}
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh.removeFromParent();}
}

/* ---------- audio: synthesised, no files ---------- */
export class Sound{
  constructor(){this.ctx=null;this.on=true;this.skidNode=null;}
  ensure(){if(!this.ctx){try{this.ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){this.ctx=null;}}if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return this.ctx;}
  noise(len){const c=this.ctx,b=c.createBuffer(1,c.sampleRate*len,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
  crash(power=1){
    if(!this.on||!this.ensure())return;const c=this.ctx,t=c.currentTime,out=c.createGain();out.gain.value=Math.min(1,.5+power*.4);out.connect(c.destination);
    // metal crunch: filtered noise burst
    const n=c.createBufferSource();n.buffer=this.noise(1.2);const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(1800,t);bp.frequency.exponentialRampToValueAtTime(260,t+.6);bp.Q.value=.8;const g=c.createGain();g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.001,t+.9);n.connect(bp).connect(g).connect(out);n.start(t);
    // low thump
    const o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(34,t+.35);const og=c.createGain();og.gain.setValueAtTime(1.1,t);og.gain.exponentialRampToValueAtTime(.001,t+.55);o.connect(og).connect(out);o.start(t);o.stop(t+.6);
    // glass tinkle
    for(let i=0;i<14;i++){const f=c.createOscillator();f.type='triangle';const st=t+.04+Math.random()*.7;f.frequency.setValueAtTime(2800+Math.random()*4200,st);const fg=c.createGain();fg.gain.setValueAtTime(.0001,st);fg.gain.exponentialRampToValueAtTime(.12,st+.005);fg.gain.exponentialRampToValueAtTime(.0001,st+.12);f.connect(fg).connect(out);f.start(st);f.stop(st+.14);}
    // scrape tail
    const s=c.createBufferSource();s.buffer=this.noise(1.6);const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=2500;const sg=c.createGain();sg.gain.setValueAtTime(.0001,t+.1);sg.gain.exponentialRampToValueAtTime(.35,t+.2);sg.gain.exponentialRampToValueAtTime(.0001,t+1.5);s.connect(hp).connect(sg).connect(out);s.start(t+.1);
  }
  thud(power=.5){if(!this.on||!this.ensure())return;const c=this.ctx,t=c.currentTime;const o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(40,t+.2);const g=c.createGain();g.gain.setValueAtTime(power,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.35);}
  skid(on){
    if(!this.on||!this.ensure())return;const c=this.ctx;
    if(on&&!this.skidNode){const n=c.createBufferSource();n.buffer=this.noise(2);n.loop=true;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1400;bp.Q.value=6;const g=c.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(.22,c.currentTime+.08);n.connect(bp).connect(g).connect(c.destination);n.start();this.skidNode={n,g,bp};}
    else if(!on&&this.skidNode){const {n,g}=this.skidNode;g.gain.cancelScheduledValues(c.currentTime);g.gain.linearRampToValueAtTime(0,c.currentTime+.12);n.stop(c.currentTime+.15);this.skidNode=null;}
  }
  horn(){if(!this.on||!this.ensure())return;const c=this.ctx,t=c.currentTime;[420,530].forEach(f=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.03);g.gain.setValueAtTime(.12,t+.45);g.gain.exponentialRampToValueAtTime(.0001,t+.6);const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1800;o.connect(lp).connect(g).connect(c.destination);o.start(t);o.stop(t+.65);});}
  beep(){if(!this.on||!this.ensure())return;const c=this.ctx,t=c.currentTime;const o=c.createOscillator();o.type='sine';o.frequency.value=880;const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.14);}
  dispose(){this.skid(false);if(this.ctx){try{this.ctx.close();}catch(e){}this.ctx=null;}}
}
