"use client";
import dynamic from 'next/dynamic';
import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {Trash2,X} from 'lucide-react';
import {useStore} from './store-context';
import {Modal} from './shell';
import type {Product} from '@/lib/store';
import type {BufferGeometry,Material} from 'three';
import {useRouter} from 'next/navigation';

const ScentFinder=dynamic(()=>import('./fragrance-journeys').then(module=>module.ScentFinder));
const hiddenKey='siyag-mood-bottle-dismissed';
type Position={x:number;y:number};

/** A small real 3D model, loaded only on the homepage. No product-photo downloads. */
function BottleModel({active}:{active:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),[ready,setReady]=useState(false);
 const playing=useRef(active);playing.current=active;
 useEffect(()=>{
  let cancelled=false,dispose=()=>{};
  async function mount(){
   const THREE=await import('three');
   const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');
   if(cancelled||!canvas.current)return;
   const element=canvas.current;
   const context=element.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
   if(!context)return;
   const renderer=new THREE.WebGLRenderer({canvas:element,context,alpha:true,antialias:true,powerPreference:'low-power'});
   renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
   renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
   renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
   const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(31,1,.1,20);
   camera.position.set(0,.24,5.1);camera.lookAt(0,.16,0);
   const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
   const environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;
   room.dispose();pmrem.dispose();
   scene.add(new THREE.HemisphereLight(0xffffff,0x8c7044,3));
   const light=new THREE.DirectionalLight(0xffffff,4);light.position.set(-3,4,5);scene.add(light);
   const fill=new THREE.DirectionalLight(0xffffff,2);fill.position.set(3,1,-2);scene.add(fill);
   const style=getComputedStyle(document.documentElement);
   const color=(key:string)=>style.getPropertyValue(key).trim();
   const bottle=new THREE.Group();scene.add(bottle);
   const mesh=(geometry:BufferGeometry,material:Material)=>{
    const object=new THREE.Mesh(geometry,material);bottle.add(object);return object;
   };
   const bodyPoints=[[0,-.98],[.58,-.98],[.68,-.95],[.72,-.86],[.72,.32],[.68,.41],[.54,.48],[.28,.51],[.25,.59],[0,.59]];
   mesh(new THREE.LatheGeometry(bodyPoints.map(([x,y])=>new THREE.Vector2(x,y)),56),new THREE.MeshPhysicalMaterial({color:color('--bottle-glass'),roughness:.08,metalness:.08,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false,clearcoat:1}));
   const liquid=mesh(new THREE.CylinderGeometry(.665,.665,1.13,48),new THREE.MeshStandardMaterial({color:color('--bottle-liquid'),metalness:.32,roughness:.2}));liquid.position.y=-.26;
   const base=mesh(new THREE.TorusGeometry(.64,.045,10,56),new THREE.MeshStandardMaterial({color:color('--bottle-gold'),metalness:.7,roughness:.15}));base.rotation.x=Math.PI/2;base.position.y=-.93;
   const collar=mesh(new THREE.CylinderGeometry(.25,.29,.13,40),new THREE.MeshStandardMaterial({color:color('--bottle-gold'),metalness:.9,roughness:.16}));collar.position.y=.56;
   const capPoints=[new THREE.Vector2(0,0),new THREE.Vector2(.38,0),new THREE.Vector2(.405,.04),new THREE.Vector2(.405,.36)];
   for(let i=0;i<=14;i++){const angle=i/14*Math.PI/2;capPoints.push(new THREE.Vector2(.405*Math.cos(angle),.36+.35*Math.sin(angle)))}
   const cap=mesh(new THREE.LatheGeometry(capPoints,56),new THREE.MeshPhysicalMaterial({color:color('--bottle-cap'),metalness:.24,roughness:.14,clearcoat:1,clearcoatRoughness:.05}));cap.position.y=.61;
   const label=document.createElement('canvas');label.width=1024;label.height=512;
   const ctx=label.getContext('2d');
   if(ctx){
    ctx.fillStyle=color('--bottle-label');ctx.fillRect(0,0,1024,512);
    ctx.fillStyle=color('--bottle-label-ink');ctx.textAlign='center';
    ctx.font='500 88px Georgia, serif';ctx.fillText('S I Y A G',512,148);
    ctx.font='400 148px Georgia, serif';ctx.fillText('∞',512,310);
    ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(315,375);ctx.quadraticCurveTo(512,402,709,375);ctx.strokeStyle=color('--bottle-label-ink');ctx.stroke();
    ctx.font='400 27px Georgia, serif';ctx.fillText('EXTRAIT DE PARFUM',512,432);
   }
   const texture=new THREE.CanvasTexture(label);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
   const paper=mesh(new THREE.CylinderGeometry(.726,.726,.99,64,1,true),new THREE.MeshStandardMaterial({map:texture,roughness:.72}));paper.position.y=-.22;paper.rotation.y=Math.PI;
   let needsRender=true;
   const resize=()=>{const width=element.clientWidth,height=element.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();needsRender=true};
   const observer=new ResizeObserver(resize);observer.observe(element);resize();
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
   let previous=-Infinity,angle=0,last=0;
   renderer.setAnimationLoop(time=>{
    if(document.hidden||time-previous<40)return;previous=time;
    if((!playing.current||reduced.matches)&&!needsRender)return;
    if(playing.current&&!reduced.matches)angle+=Math.min(time-last,60)*.0007;
    last=time;bottle.rotation.y=-.15+Math.sin(angle)*.58;bottle.rotation.z=.025;
    bottle.position.y=Math.sin(angle*1.3)*.035;
    renderer.render(scene,camera);needsRender=false;
   });
   setReady(true);
   dispose=()=>{renderer.setAnimationLoop(null);observer.disconnect();bottle.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();for(const material of Array.isArray(object.material)?object.material:[object.material])material.dispose()}});texture.dispose();environment.dispose();renderer.dispose();renderer.forceContextLoss()};
  }
  void mount().catch(()=>{if(!cancelled)setReady(false)});
  return()=>{cancelled=true;dispose()};
 },[]);
 return <span className="mood-bottle-scene" data-ready={ready} data-playing={active} aria-hidden="true"><img className="mood-bottle-fallback" src="/brand/mood-bottle-infinity.webp" alt="" width={180} height={280} draggable={false}/><canvas ref={canvas}/></span>;
}

export function MoodBottle({products}:{products:Product[]}){
 const {tr}=useStore();
 const router=useRouter();
 const [visible,setVisible]=useState(false),[open,setOpen]=useState(false),[dragging,setDragging]=useState(false),[overDrop,setOverDrop]=useState(false);
 const [position,setPosition]=useState<Position>({x:16,y:300});
 const root=useRef<HTMLDivElement>(null);
 const drag=useRef<{id:number;start:Position;origin:Position;moved:boolean}|null>(null),suppressClick=useRef(false);
 const bound=(p:Position)=>({x:Math.max(8,Math.min(window.innerWidth-(root.current?.offsetWidth??110)-8,p.x)),y:Math.max(12,Math.min(window.innerHeight-(root.current?.offsetHeight??170)-20,p.y))});
 useEffect(()=>{
  let hidden=false;try{hidden=sessionStorage.getItem(hiddenKey)==='1'}catch{}
  setVisible(!hidden);setPosition(bound({x:16,y:window.innerHeight-220}));
  const resize=()=>setPosition(p=>bound(p));window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);
 },[]);
 function dismiss(){setVisible(false);setDragging(false);setOverDrop(false);try{sessionStorage.setItem(hiddenKey,'1')}catch{}}
 function down(event:PointerEvent<HTMLButtonElement>){
  if(event.button!==0)return;suppressClick.current=false;
  drag.current={id:event.pointerId,start:{x:event.clientX,y:event.clientY},origin:position,moved:false};
  event.currentTarget.setPointerCapture(event.pointerId);
 }
 function move(event:PointerEvent<HTMLButtonElement>){
  const current=drag.current;if(!current||event.pointerId!==current.id)return;
  const dx=event.clientX-current.start.x,dy=event.clientY-current.start.y;
  if(!current.moved&&Math.hypot(dx,dy)<6)return;
  current.moved=true;setDragging(true);
  setPosition({x:Math.max(0,Math.min(window.innerWidth-80,current.origin.x+dx)),y:Math.max(8,Math.min(window.innerHeight-65,current.origin.y+dy))});
  setOverDrop(event.clientY>window.innerHeight-110&&Math.abs(event.clientX-window.innerWidth/2)<120);
 }
 function finish(event:PointerEvent<HTMLButtonElement>,cancelled=false){
  const current=drag.current;if(!current||event.pointerId!==current.id)return;
  suppressClick.current=current.moved;drag.current=null;setDragging(false);setOverDrop(false);
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  if(!cancelled&&current.moved&&event.clientY>window.innerHeight-110&&Math.abs(event.clientX-window.innerWidth/2)<120)dismiss();
  else setPosition(p=>bound(p));
 }
 if(!visible)return null;
 return <>
  <div className="mood-bottle" ref={root} data-dragging={dragging} style={{transform:`translate3d(${position.x}px,${position.y}px,0)`}}>
   <button className="mood-bottle-dismiss" type="button" aria-label={tr('Hide fragrance bottle','إخفاء زجاجة العطر')} onClick={dismiss}><X aria-hidden="true"/></button>
   <button type="button" className="mood-bottle-launch" aria-haspopup="dialog" aria-label={tr('Find a fragrance for your mood. Drag to move.','اكتشف عطرك على مودك. اسحب لتحريك الزجاجة.')} onPointerDown={down} onPointerMove={move} onPointerUp={event=>finish(event)} onPointerCancel={event=>finish(event,true)} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return}setOpen(true)}}>
    <BottleModel active={!open&&!dragging}/><span className="mood-bottle-caption">{tr('Your mood. Your scent.','عطرك على مودك')}</span>
   </button>
  </div>
  {dragging&&<div className="mood-bottle-drop" data-active={overDrop} aria-hidden="true"><Trash2/><span>{tr('Drop to hide','سيبها هنا للإخفاء')}</span></div>}
  <Modal open={open} onOpenChange={setOpen} title={tr('Find your fragrance','اكتشف عطرك على مودك')} className="mood-finder-modal">{open&&<ScentFinder initialProducts={products} embedded onComplete={answers=>{const query=new URLSearchParams({mood:answers.mood!,occasion:answers.occasion!,note:answers.note!,for:answers.audience!});setOpen(false);router.push('/shop?'+query)}}/>}</Modal>
 </>;
}
