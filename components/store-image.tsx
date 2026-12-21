"use client";
import Image, {type ImageProps} from "next/image";
import {useCallback,useState,type ImgHTMLAttributes} from 'react';
import {imagePlaceholderSource,nextImageAttempt,storeImageSource,type ImageAttempt} from '@/lib/store-images';

type PictureAttempt=ImageAttempt|'placeholder';
type ImageState={attempt:PictureAttempt;loaded:boolean;unavailable:boolean};
function useImageAttempt(src:string,optimized:boolean,backup?:string){
 const [current,setCurrent]=useState<ImageState>(()=>({
  attempt:src===imagePlaceholderSource?'placeholder':optimized?'optimized':'original',loaded:false,unavailable:false,
 }));
 const {attempt}=current;
 const load=useCallback(()=>setCurrent(s=>s.attempt===attempt&&!s.loaded&&!s.unavailable?{...s,loaded:true}:s),[attempt]);
 const fail=useCallback(()=>setCurrent(s=>{
  if(s.attempt!==attempt||s.unavailable)return s;
  if(attempt==='placeholder')return {...s,loaded:false,unavailable:true};
  const next=nextImageAttempt(attempt);
  // An authored campaign fallback gets one chance before the request-free SIYAG mark.
  return {attempt:attempt==='fallback'||(next==='fallback'&&!backup)?'placeholder':next,loaded:false,unavailable:false};
 }),[attempt,backup]);
 const ref=useCallback((node:HTMLImageElement|null)=>{
  // An SSR image can finish, including with an error, before event handlers attach.
  if(!node?.complete)return;
  if(node.naturalWidth>0)load();
  else if(node.currentSrc)fail();
 },[load,fail]);
 return {attempt,loaded:current.loaded&&!current.unavailable,state:current.unavailable?'unavailable':attempt==='placeholder'?'fallback':current.loaded?'loaded':'loading',
  src:attempt==='placeholder'?imagePlaceholderSource:attempt==='fallback'?(backup??imagePlaceholderSource):src,load,fail,ref};
}

type StoreImageProps=Omit<ImageProps,"src">&{src:string;fallbackSrc?:string};
/** Preserve dimensions and prevent an unverified native image from painting a browser error. */
export function StoreImage({src,fallbackSrc,unoptimized,loading,fetchPriority,...props}:StoreImageProps){
 const source=storeImageSource(src);
 const backup=fallbackSrc?storeImageSource(fallbackSrc).src:undefined;
 const optimize=source.optimize&&!unoptimized;
 return <ManagedImage key={`${source.src}|${backup}|${optimize}`} {...props} src={source.src} fallbackSrc={backup===source.src||backup===imagePlaceholderSource?undefined:backup} fetchPriority={fetchPriority} loading={fetchPriority==="high"&&!props.preload&&!props.priority?"eager":loading} unoptimized={!optimize}/>;
}
function ManagedImage({src,fallbackSrc,unoptimized,onLoad,onError,style,...props}:StoreImageProps){
 const image=useImageAttempt(src,!unoptimized,fallbackSrc);
 return <Image key={image.attempt} {...props} ref={image.ref} data-store-image={image.state}
  style={{...style,opacity:image.loaded?style?.opacity:0}} src={image.src} unoptimized={image.attempt!=='optimized'}
  onLoad={event=>{image.load();onLoad?.(event)}} onError={event=>{image.fail();onError?.(event)}}/>;
}

/** Native image slots use the same first-paint and failure policy without changing layout. */
export function StorePhoto({src,...props}:Omit<ImgHTMLAttributes<HTMLImageElement>,'src'>&{src:string}){
 const source=storeImageSource(src);
 return <ManagedPhoto key={source.src} {...props} src={source.src}/>;
}
function ManagedPhoto({src,srcSet,onLoad,onError,style,...props}:Omit<ImgHTMLAttributes<HTMLImageElement>,'src'>&{src:string}){
 const image=useImageAttempt(src,false);
 return <img key={image.attempt} {...props} ref={image.ref} data-store-image={image.state} style={{...style,opacity:image.loaded?style?.opacity:0}}
  srcSet={image.attempt==='original'?srcSet:undefined} src={image.src}
  onLoad={event=>{image.load();onLoad?.(event)}} onError={event=>{image.fail();onError?.(event)}}/>;
}
