// Assets for the occupant-protection labs: a seated crash-test dummy (bent from the standing CC0 model), belt ribbon, cabin.
import * as THREE from 'three';
import {loadProp} from './vehicles';
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// bake mesh transforms into the prop root so we can deform in prop space
function bake(g){g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),ms=[];g.traverse(o=>{if(o.isMesh)ms.push(o);});
  const out=new THREE.Group();for(const m of ms){const M=new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld);m.geometry=m.geometry.clone();m.geometry.applyMatrix4(M);m.removeFromParent();m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.updateMatrix();out.add(m);}return{group:out,meshes:ms};}
let dummyP=null;
/** Seated dummy: faces -z, hips at local origin height (y=0 at the hip pivot), feet near y=-.46. */
export async function seatedDummy(H=1.72){
  const src=await loadProp('/models/crash-test-dummy.glb',H,'y');const {group,meshes}=bake(src);
  const yH=.52*H,yK=.27*H,a1=-Math.PI/2,a2=Math.PI/2;
  const rot=(v,py,a)=>{const c=Math.cos(a),s=Math.sin(a),y=v.y-py;return v.set(v.x,py+y*c-v.z*s,y*s+v.z*c);};
  const p=new THREE.Vector3(),q=new THREE.Vector3(),n=new THREE.Vector3(),n2=new THREE.Vector3();
  for(const m of meshes){const g=m.geometry,pos=g.attributes.position,nor=g.attributes.normal;
    for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);const wT=sstep(yH+.06,yH-.10,p.y),wS=sstep(yK+.08,yK-.08,p.y);if(wT<=0)continue;
      q.copy(p);rot(q,yH,a1);const A=q.clone();                // thigh only
      q.copy(p);rot(q,yK,a2);rot(q,yH,a1);const B=q.clone();   // shin: knee bend undone by the hip rotation
      const t=A.lerp(B,wS);pos.setXYZ(i,p.x+(t.x-p.x)*wT,p.y+(t.y-p.y)*wT,p.z+(t.z-p.z)*wT);
      if(nor){n.fromBufferAttribute(nor,i);n2.copy(n);rot(n2.set(n.x,n.y,n.z),0,a1);const nn=n.clone().lerp(n2,wT*(1-wS)).normalize();nor.setXYZ(i,nn.x,nn.y,nn.z);}}
    pos.needsUpdate=true;if(nor)nor.needsUpdate=true;}
  const body=new THREE.Group();body.add(group);body.rotation.y=Math.PI;  // face -z
  // lower so the hip pivot is the group origin: feet end up at y = -(yH-yK)
  group.position.y=-yH;const piv=new THREE.Group();piv.add(body);piv.userData={meshes,seatDrop:yH-yK};return piv;
}
/** Flat seat-belt ribbon following a polyline (in the dummy pivot frame). */
export function beltRibbon(pts,w=.05,color=0xe2362b){
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'catmullrom',.3),N=40,pos=[],idx=[];
  for(let i=0;i<=N;i++){const t=i/N,c=curve.getPoint(t),tg=curve.getTangent(t),side=new THREE.Vector3(1,0,0).cross(tg).normalize();if(side.lengthSq()<1e-4)side.set(0,0,1);
    const a=c.clone().addScaledVector(side,-w/2),b=c.clone().addScaledVector(side,w/2);pos.push(a.x,a.y,a.z,b.x,b.y,b.z);if(i<N){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.7,side:THREE.DoubleSide,depthTest:false,emissive:color,emissiveIntensity:.35}));m.renderOrder=8;m.castShadow=false;return m;}
