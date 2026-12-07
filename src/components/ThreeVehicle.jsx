import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {CarFront,RotateCcw,ZoomIn,ZoomOut} from 'lucide-react';

const MODELS={sedan:{src:'/models/realistic-modern-car.glb',label:'Modern sedan',triangles:'19.3K'},suv:{src:'/models/white-luxury-suv.glb',label:'Luxury SUV',triangles:'19.6K'}};
export default function ThreeVehicle({onReady,onError}){
 const host=useRef(null);const rig=useRef(null);const [modelKey,setModelKey]=useState('suv');const [status,setStatus]=useState('loading');const [progress,setProgress]=useState(0);const [error,setError]=useState('');
 useEffect(()=>{
  const node=host.current;if(!node)return;
  setStatus('loading');setProgress(0);setError('');
  let disposed=false,renderer,scene,camera,controls,raf=0,observer,model,pmrem;
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
  if(!gl){setStatus('error');setError('WebGL is not available in this browser.');onError?.(new Error('WebGL unavailable'));return;}
  try{
   renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true,powerPreference:'high-performance'});
   node.appendChild(canvas);
   renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));
   renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
   scene=new THREE.Scene();scene.background=null;
   scene.add(new THREE.HemisphereLight(0xe6f1ff,0x425061,2.2));
   const key=new THREE.DirectionalLight(0xffffff,3.4);key.position.set(5,8,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
   const fill=new THREE.DirectionalLight(0x7fa8dc,1.4);fill.position.set(-7,4,-5);scene.add(fill);
   pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),0.035).texture;
   camera=new THREE.PerspectiveCamera(32,1,.05,200);camera.position.set(6,3.4,7);
   controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.enablePan=false;controls.minDistance=3;controls.maxDistance=18;controls.maxPolarAngle=Math.PI*.49;controls.target.set(0,.9,0);
   const floor=new THREE.Mesh(new THREE.CircleGeometry(5,64),new THREE.MeshStandardMaterial({color:0x182432,roughness:.78,metalness:.08,transparent:true,opacity:.58}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;floor.receiveShadow=true;scene.add(floor);
   const grid=new THREE.GridHelper(8,24,0x60758c,0x34465a);grid.position.y=-.01;grid.material.transparent=true;grid.material.opacity=.18;scene.add(grid);
   const resize=()=>{if(!node.isConnected||!renderer)return;const w=Math.max(1,node.clientWidth),h=Math.max(1,node.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
   observer=new ResizeObserver(resize);observer.observe(node);resize();
   const loader=new GLTFLoader();
   loader.load(MODELS[modelKey].src,(gltf)=>{
    if(disposed)return;
    model=gltf.scene;
    const bounds=new THREE.Box3().setFromObject(model);const center=bounds.getCenter(new THREE.Vector3());const size=bounds.getSize(new THREE.Vector3());
    const scale=4.5/Math.max(size.x,size.y,size.z);model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
    model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.some(m=>/license/i.test(m.name||'')))o.visible=false;});
    scene.add(model);camera.position.set(5.8,2.75,7.2);controls.target.set(0,.62,0);controls.autoRotate=true;controls.autoRotateSpeed=.65;controls.update();setProgress(100);setStatus('ready');onReady?.();
   },xhr=>{if(xhr.total)setProgress(Math.round(xhr.loaded/xhr.total*100));},err=>{if(disposed)return;const message=err?.message||'Unable to load the 3D vehicle model.';setError(message);setStatus('error');onError?.(err);});
   const animate=()=>{if(disposed)return;raf=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);};animate();
   rig.current={controls,camera};
  }catch(e){setError(e.message||'3D viewer failed to initialise.');setStatus('error');onError?.(e);}
  return()=>{disposed=true;cancelAnimationFrame(raf);observer?.disconnect();controls?.dispose();if(model){model.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});}scene?.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});pmrem?.dispose();renderer?.dispose();renderer?.forceContextLoss();canvas.remove();rig.current=null;};
 },[modelKey]);
 const reset=()=>{const v=rig.current;if(!v)return;v.camera.position.set(5.8,2.75,7.2);v.controls.target.set(0,.62,0);v.controls.update();};
 const zoom=d=>{const v=rig.current;if(!v)return;const direction=new THREE.Vector3().subVectors(v.camera.position,v.controls.target).normalize();v.camera.position.addScaledVector(direction,d);v.controls.update();};
 return <div className="three-vehicle-wrap"><div className="three-vehicle-model-picker" role="group" aria-label="Choose vehicle model">{Object.entries(MODELS).map(([key,item])=><button key={key} type="button" className={modelKey===key?'selected':''} aria-pressed={modelKey===key} onClick={()=>setModelKey(key)}><CarFront size={14}/>{item.label}</button>)}</div><div className="three-vehicle-stage" ref={host}><div className="three-vehicle-loading" hidden={status==='ready'}>{status==='loading'?<><span className="three-spinner"/><b>Loading 3D vehicle · {progress}%</b><i><b style={{width:progress+'%'}}/></i></>:<><CarFront size={30}/><b>3D model unavailable</b><small>{error}</small></>}</div><span className="three-vehicle-quality">{MODELS[modelKey].label.toUpperCase()} · CC0 · {MODELS[modelKey].triangles} TRIANGLES</span></div><div className="three-vehicle-controls"><span>Auto-rotates · drag to inspect · pinch to zoom</span><div><button title="Zoom in" onClick={()=>zoom(-.8)}><ZoomIn size={16}/></button><button title="Zoom out" onClick={()=>zoom(.8)}><ZoomOut size={16}/></button><button title="Reset view" onClick={reset}><RotateCcw size={15}/></button></div></div></div>;
}
