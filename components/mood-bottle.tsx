"use client";
import dynamic from 'next/dynamic';
import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {Trash2} from 'lucide-react';
import {createPortal} from 'react-dom';
import {useStore} from './store-context';
import {Modal} from './shell';
import type {Product} from '@/lib/store';
import {useRouter} from 'next/navigation';

const ScentFinder=dynamic(()=>import('./fragrance-journeys').then(module=>module.ScentFinder));
const hiddenKey='siyag-mood-bottle-dismissed';
type Position={x:number;y:number};

/** Keep the approved bottle silhouette identical from the first frame onward. */
function BottleModel({active}:{active:boolean}){
 return <span className="mood-bottle-scene" data-playing={active} aria-hidden="true"><img className="mood-bottle-fallback" src="/brand/mood-bottle-infinity.webp" alt="" width={236} height={360} draggable={false}/></span>;
}

export function MoodBottle({products}:{products:Product[]}){
 const {tr,lang}=useStore();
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
 },[lang]);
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
 return createPortal(<>
  <div dir="ltr" className="mood-bottle" ref={root} data-dragging={dragging} style={{transform:`translate3d(${position.x}px,${position.y}px,0)`}}>
   <button type="button" className="mood-bottle-launch" aria-haspopup="dialog" aria-label={tr('Find a fragrance for your mood. Drag to move.','اكتشف عطرك على مودك. اسحب لتحريك الزجاجة.')} onKeyDown={event=>{if(event.key==='Escape')dismiss()}} onPointerDown={down} onPointerMove={move} onPointerUp={event=>finish(event)} onPointerCancel={event=>finish(event,true)} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return}setOpen(true)}}>
    <BottleModel active={!open&&!dragging}/><span dir={lang==='ar'?'rtl':'ltr'} className="mood-bottle-caption">{tr('Your mood. Your scent.','عطرك على مودك')}</span>
   </button>
  </div>
  {dragging&&<div className="mood-bottle-drop" data-active={overDrop} aria-hidden="true"><Trash2/><span>{tr('Drop to hide','سيبها هنا للإخفاء')}</span></div>}
  <Modal open={open} onOpenChange={setOpen} title={tr('Find your fragrance','اكتشف عطرك على مودك')} className="mood-finder-modal">{open&&<ScentFinder initialProducts={products} embedded onComplete={answers=>{const query=new URLSearchParams({mood:answers.mood!,occasion:answers.occasion!,note:answers.note!,for:answers.audience!});setOpen(false);router.push('/shop?'+query)}}/>}</Modal>
 </>,document.body);
}
