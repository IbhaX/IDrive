import * as THREE from 'three';

/* Procedural PBR texture factory. Everything is generated once on a canvas, so the
   engine needs no downloads and works offline. Each helper returns colour, plus
   (where it matters) a bump/roughness map so surfaces catch the light like real ones. */

function mulberry(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function tex(c,{repeat=[1,1],color=true,aniso=8}={}){
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat[0],repeat[1]);
  if(color)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;
}
function noise(ctx,w,h,amount,seed,size=1){
  const r=mulberry(seed);const d=ctx.getImageData(0,0,w,h),p=d.data;
  for(let y=0;y<h;y+=size)for(let x=0;x<w;x+=size){
    const n=(r()-.5)*amount;
    for(let yy=0;yy<size&&y+yy<h;yy++)for(let xx=0;xx<size&&x+xx<w;xx++){const i=((y+yy)*w+x+xx)*4;p[i]=Math.max(0,Math.min(255,p[i]+n));p[i+1]=Math.max(0,Math.min(255,p[i+1]+n));p[i+2]=Math.max(0,Math.min(255,p[i+2]+n));}
  }
  ctx.putImageData(d,0,0);
}
function blotches(ctx,w,h,n,seed,rMin,rMax,rgba){
  const r=mulberry(seed);
  for(let i=0;i<n;i++){const x=r()*w,y=r()*h,rad=rMin+r()*(rMax-rMin);const g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,rgba(r()));g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);}
}

export function makeAsphalt(seed=3){
  const w=512,h=512,c=canvas(w,h),x=c.getContext('2d');
  x.fillStyle='#4a4c4f';x.fillRect(0,0,w,h);
  blotches(x,w,h,70,seed,30,110,a=>`rgba(${a>.5?85:20},${a>.5?86:21},${a>.5?90:23},${.10+a*.12})`);
  noise(x,w,h,58,seed+1,1);
  // aggregate flecks
  const r=mulberry(seed+9);
  for(let i=0;i<2600;i++){const v=90+r()*110|0;x.fillStyle=`rgba(${v},${v},${v+4},${.25+r()*.35})`;x.fillRect(r()*w,r()*h,1+r()*1.6,1+r()*1.6);}
  // hairline cracks + tar repairs
  x.strokeStyle='rgba(18,18,20,.55)';x.lineWidth=1;
  for(let i=0;i<7;i++){let px=r()*w,py=r()*h;x.beginPath();x.moveTo(px,py);for(let k=0;k<12;k++){px+=(r()-.5)*40;py+=(r()-.3)*34;x.lineTo(px,py);}x.stroke();}
  const bump=canvas(w,h),b=bump.getContext('2d');b.drawImage(c,0,0);
  const rough=canvas(w,h),rg=rough.getContext('2d');rg.fillStyle='#d4d4d4';rg.fillRect(0,0,w,h);noise(rg,w,h,60,seed+4,1);
  return {map:tex(c),bump:tex(bump,{color:false}),rough:tex(rough,{color:false})};
}
export function makeGrass(seed=5,tone='#4f7a35'){
  const w=512,h=512,c=canvas(w,h),x=c.getContext('2d');x.fillStyle=tone;x.fillRect(0,0,w,h);
  blotches(x,w,h,90,seed,20,90,a=>a>.5?'rgba(120,150,60,.20)':'rgba(30,70,25,.22)');
  const r=mulberry(seed+1);
  for(let i=0;i<9000;i++){const g=60+r()*110|0;x.strokeStyle=`rgba(${g*.62|0},${g},${g*.34|0},${.25+r()*.4})`;x.lineWidth=1;const px=r()*w,py=r()*h;x.beginPath();x.moveTo(px,py);x.lineTo(px+(r()-.5)*4,py-3-r()*6);x.stroke();}
  noise(x,w,h,26,seed+2,1);
  const bump=canvas(w,h),b=bump.getContext('2d');b.drawImage(c,0,0);
  return {map:tex(c),bump:tex(bump,{color:false})};
}
export function makeSoil(seed=7){
  const w=256,h=256,c=canvas(w,h),x=c.getContext('2d');x.fillStyle='#8a6a48';x.fillRect(0,0,w,h);
  blotches(x,w,h,40,seed,12,60,a=>a>.5?'rgba(150,120,85,.3)':'rgba(70,50,34,.3)');noise(x,w,h,40,seed+1,1);
  return {map:tex(c)};
}
export function makePaving(seed=11,base='#a49d92'){
  const w=512,h=512,c=canvas(w,h),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,w,h);
  const r=mulberry(seed);
  for(let gy=0;gy<8;gy++)for(let gx=0;gx<8;gx++){const v=(r()-.5)*22;x.fillStyle=`rgb(${164+v|0},${157+v|0},${146+v|0})`;x.fillRect(gx*64+2,gy*64+2,60,60);}
  x.strokeStyle='rgba(50,46,40,.55)';x.lineWidth=3;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,h);x.stroke();x.beginPath();x.moveTo(0,i*64);x.lineTo(w,i*64);x.stroke();}
  noise(x,w,h,34,seed+2,1);blotches(x,w,h,30,seed+3,20,80,a=>`rgba(40,36,30,${.05+a*.1})`);
  const bump=canvas(w,h),b=bump.getContext('2d');b.drawImage(c,0,0);
  return {map:tex(c),bump:tex(bump,{color:false})};
}
export function makeConcrete(seed=13){
  const w=256,h=256,c=canvas(w,h),x=c.getContext('2d');x.fillStyle='#a8a69f';x.fillRect(0,0,w,h);
  blotches(x,w,h,50,seed,10,60,a=>a>.5?'rgba(210,208,200,.18)':'rgba(70,66,60,.22)');noise(x,w,h,30,seed+1,1);
  // rain streaks
  const r=mulberry(seed+3);x.strokeStyle='rgba(40,38,32,.18)';for(let i=0;i<30;i++){const px=r()*w;x.lineWidth=1+r()*3;x.beginPath();x.moveTo(px,0);x.lineTo(px+(r()-.5)*8,h*(.4+r()*.6));x.stroke();}
  return {map:tex(c)};
}
export function makePlaster(base,seed=17,stain=true){
  const w=256,h=256,c=canvas(w,h),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,w,h);
  blotches(x,w,h,24,seed,20,90,a=>a>.5?'rgba(255,255,255,.10)':'rgba(30,25,20,.12)');noise(x,w,h,20,seed+1,1);
  if(stain){const r=mulberry(seed+2);for(let i=0;i<14;i++){const px=r()*w;const g=x.createLinearGradient(0,0,0,h*.9);g.addColorStop(0,'rgba(40,50,30,.0)');g.addColorStop(.3,'rgba(40,50,30,.20)');g.addColorStop(1,'rgba(40,50,30,0)');x.fillStyle=g;x.fillRect(px,0,3+r()*8,h);}} 
  return {map:tex(c)};
}
export function makeRoofTiles(seed=19){
  const w=256,h=256,c=canvas(w,h),x=c.getContext('2d');x.fillStyle='#8a3d24';x.fillRect(0,0,w,h);
  const r=mulberry(seed);
  for(let row=0;row<16;row++)for(let col=0;col<16;col++){const v=(r()-.5)*50;x.fillStyle=`rgb(${150+v|0},${68+v*.5|0},${40+v*.3|0})`;x.fillRect(col*16+(row%2)*8-8,row*16,15,14);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(col*16+(row%2)*8-8,row*16+13,16,3);}
  blotches(x,w,h,30,seed+1,10,60,a=>a>.5?'rgba(50,70,35,.25)':'rgba(20,14,10,.2)');noise(x,w,h,28,seed+2,1);
  const bump=canvas(w,h),b=bump.getContext('2d');b.drawImage(c,0,0);
  return {map:tex(c),bump:tex(bump,{color:false})};
}
export function makeBark(seed=23,tone='#6b5a46'){
  const w=128,h=256,c=canvas(w,h),x=c.getContext('2d');x.fillStyle=tone;x.fillRect(0,0,w,h);
  const r=mulberry(seed);for(let i=0;i<70;i++){x.fillStyle=`rgba(${r()>.5?30:140},${r()>.5?25:120},${r()>.5?20:100},.22)`;x.fillRect(r()*w,0,2+r()*5,h);}
  // palm ring marks
  for(let y=0;y<h;y+=12){x.fillStyle='rgba(30,22,14,.45)';x.fillRect(0,y,w,2);}
  noise(x,w,h,24,seed+1,1);
  return {map:tex(c)};
}
export function makeLeaf(seed=29,hue='#2f6b2e'){
  const w=256,h=256,c=canvas(w,h),x=c.getContext('2d');x.clearRect(0,0,w,h);
  const r=mulberry(seed);
  for(let i=0;i<46;i++){const px=20+r()*216,py=20+r()*216,ang=r()*Math.PI*2,len=28+r()*38;x.save();x.translate(px,py);x.rotate(ang);const g=x.createLinearGradient(0,0,len,0);const v=r();g.addColorStop(0,`rgb(${40+v*30|0},${95+v*55|0},${34+v*20|0})`);g.addColorStop(1,`rgb(${70+v*40|0},${130+v*60|0},${40+v*25|0})`);x.fillStyle=g;x.beginPath();x.ellipse(len/2,0,len/2,7+r()*5,0,0,Math.PI*2);x.fill();x.strokeStyle='rgba(20,50,18,.55)';x.beginPath();x.moveTo(0,0);x.lineTo(len,0);x.stroke();x.restore();}
  return {map:tex(c)};
}
/* A palm frond silhouette: long rachis with narrow leaflets, alpha-tested */
export function makeFrond(){
  const w=256,h=512,c=canvas(w,h),x=c.getContext('2d');x.clearRect(0,0,w,h);
  x.strokeStyle='#4d6a2a';x.lineWidth=5;x.beginPath();x.moveTo(w/2,h);x.quadraticCurveTo(w/2+8,h*.5,w/2,8);x.stroke();
  for(let i=0;i<46;i++){const t=i/46,y=h-14-t*(h-30);const len=(1-Math.abs(t-.35)*.9)*105*(1-t*.4)+16;
    for(const s of[-1,1]){const g=x.createLinearGradient(w/2,y,w/2+s*len,y+len*.7);g.addColorStop(0,'#3f7a2a');g.addColorStop(1,'#6fa43a');x.strokeStyle=g;x.lineWidth=4;x.beginPath();x.moveTo(w/2,y);x.quadraticCurveTo(w/2+s*len*.55,y-6,w/2+s*len,y+len*.55);x.stroke();}}
  return {map:tex(c)};
}
/* road marking tile: one repeat of a two-lane carriageway, 7 m wide × 9 m long.
   u runs across the road, v along it. kind: 'straight' | 'dual' */
export function makeRoadTile(kind='straight',{wet=0,seed=3}={}){
  const W=1024,H=1288; // 7.0 m x 9 m -> 146 px per metre across, scaled in v
  const asphalt=makeAsphalt(seed);
  const c=canvas(W,H),x=c.getContext('2d');
  const base=asphalt.map.image;
  for(let ty=0;ty<Math.ceil(H/512);ty++)for(let tx=0;tx<2;tx++)x.drawImage(base,tx*512,ty*512);
  const pxm=W/7,zm=H/9;
  const white='rgba(238,236,226,.93)',yellow='rgba(236,190,40,.93)';
  const line=(u0,u1,v0,v1,col)=>{x.fillStyle=col;x.fillRect(u0*pxm,v0*zm,(u1-u0)*pxm,(v1-v0)*zm);};
  // edge lines
  line(.18,.30,0,9,white);line(6.70,6.82,0,9,white);
  line(3.43,3.57,0,3,white); // centre dash 3 m / 6 m gap
  if(kind==='dual')line(6.55,6.67,0,9,yellow);
  // wear: drop paint pixels randomly
  const r=mulberry(seed+21);const d=x.getImageData(0,0,W,H);const p=d.data;
  for(let i=0;i<5200;i++){const px=r()*W|0,py=r()*H|0;const s=2+r()*7|0;for(let yy=0;yy<s;yy++)for(let xx=0;xx<s;xx++){const j=((py+yy)%H*W+(px+xx)%W)*4;if(p[j]>170){const k=.55+r()*.25;p[j]=p[j]*k+60*(1-k)|0;p[j+1]=p[j+1]*k+60*(1-k)|0;p[j+2]=p[j+2]*k+62*(1-k)|0;}}}
  x.putImageData(d,0,0);
  // tyre polish in wheel tracks (darker, glossier lanes)
  for(const cx of[1.75,5.25]){for(const off of[-.9,.9]){const g=x.createLinearGradient((cx+off-.45)*pxm,0,(cx+off+.45)*pxm,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(10,10,12,.08)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect((cx+off-.45)*pxm,0,.9*pxm,H);}}
  const map=tex(c);
  const rc=canvas(W,H),rx=rc.getContext('2d');rx.fillStyle='#d6d6d6';rx.fillRect(0,0,W,H);noise(rx,W,H,50,seed+5,1);
  for(const cx of[1.75,5.25])for(const off of[-.9,.9]){rx.fillStyle='rgba(170,170,170,.4)';rx.fillRect((cx+off-.3)*pxm,0,.6*pxm,H);}
  rx.fillStyle='rgba(255,255,255,.3)';for(const u of[.24,6.76]){rx.fillRect((u-.1)*pxm,0,.2*pxm,H);}
  const bc=canvas(W,H),bx=bc.getContext('2d');bx.drawImage(c,0,0);
  const mapT=tex(c,{repeat:[1,1]});const bumpT=tex(bc,{color:false});const roughT=tex(rc,{color:false});
  return {map:mapT,bump:bumpT,rough:roughT};
}
export function makeSignTexture(label,{bg='#fff',fg='#111',border='#c4161c',shape='tri',symbol=null}={}){
  const w=256,h=256,c=canvas(w,h),x=c.getContext('2d');x.clearRect(0,0,w,h);
  x.fillStyle=bg;x.strokeStyle=border;x.lineJoin='round';
  if(shape==='tri'){x.lineWidth=22;x.beginPath();x.moveTo(128,18);x.lineTo(238,216);x.lineTo(18,216);x.closePath();x.stroke();x.fill();}
  else if(shape==='oct'){x.fillStyle='#c4161c';const r=118;x.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;x.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r);}x.closePath();x.fill();x.strokeStyle='#fff';x.lineWidth=6;x.stroke();}
  else if(shape==='tri-down'){x.lineWidth=22;x.beginPath();x.moveTo(18,40);x.lineTo(238,40);x.lineTo(128,238);x.closePath();x.stroke();x.fill();}
  else{x.lineWidth=22;x.beginPath();x.arc(128,128,106,0,Math.PI*2);x.stroke();x.fill();}
  x.fillStyle=shape==='oct'?'#fff':fg;x.font='bold 64px sans-serif';x.textAlign='center';x.textBaseline='middle';
  if(symbol==='ped'){x.fillStyle=fg;x.beginPath();x.arc(128,98,14,0,7);x.fill();x.fillRect(118,114,20,52);x.fillRect(104,170,12,34);x.fillRect(140,170,12,34);x.fillRect(96,122,64,10);}
  else if(symbol==='child'){x.fillStyle=fg;x.beginPath();x.arc(104,110,12,0,7);x.fill();x.fillRect(98,122,14,40);x.beginPath();x.arc(150,128,10,0,7);x.fill();x.fillRect(145,138,10,30);}
  else if(symbol==='stop'){x.font='bold 56px sans-serif';x.fillText('STOP',128,132);}
  else if(symbol==='slow'){x.font='bold 40px sans-serif';x.fillText('SLOW',128,150);}
  else if(symbol==='cow'){x.font='bold 74px sans-serif';x.fillText('🐄',128,130);}
  else if(label){x.font='bold 70px sans-serif';x.fillText(label,128,132);}
  return tex(c);
}
export function makeShopFront(seed,{sign='STORE',signColor='#c8302a',textColor='#fff'}={}){
  const w=512,h=256,c=canvas(w,h),x=c.getContext('2d');
  x.fillStyle='#c9c2b3';x.fillRect(0,0,w,h);noise(x,w,h,16,seed,1);
  // sign board
  x.fillStyle=signColor;x.fillRect(14,14,w-28,64);x.fillStyle=textColor;x.font='bold 40px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(sign,w/2,48);
  // shutter / open shop interior
  const r=mulberry(seed);
  x.fillStyle='#2a2926';x.fillRect(34,96,w-68,h-110);
  for(let i=0;i<22;i++){x.fillStyle=`hsl(${r()*360|0},55%,${40+r()*20|0}%)`;x.fillRect(48+r()*(w-130),110+r()*(h-150),28+r()*30,22+r()*30);}
  x.fillStyle='rgba(255,236,190,.28)';x.fillRect(34,96,w-68,22);
  return {map:tex(c)};
}
export function makeStar(){
  const w=1024,h=512,c=canvas(w,h),x=c.getContext('2d');x.clearRect(0,0,w,h);const r=mulberry(77);
  for(let i=0;i<700;i++){const v=140+r()*115|0;x.fillStyle=`rgba(${v},${v},${v+10},${.4+r()*.6})`;const s=r()<.05?2:1;x.fillRect(r()*w,r()*h*.62,s,s);}
  return tex(c,{aniso:1});
}
export function dispose(...maps){maps.flat().forEach(t=>t&&t.dispose&&t.dispose());}
export {mulberry};
