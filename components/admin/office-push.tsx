"use client";
import {useEffect,useState} from 'react';
import {BellRing} from 'lucide-react';
import {office,OfficeError} from '@/lib/admin';

function applicationKey(value:string){const binary=atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4));return Uint8Array.from(binary,c=>c.charCodeAt(0));}
async function pushRegistration(){
 const registration=await navigator.serviceWorker.register('/admin-sw.js',{scope:'/admin/'});
 if(!registration.active)await new Promise<void>((resolve,reject)=>{
  const worker=registration.installing??registration.waiting;
  if(!worker){reject(new Error('تعذّر تشغيل الإشعارات. افتح اللوحة من جديد.'));return;}
  const timeout=setTimeout(()=>{worker.removeEventListener('statechange',changed);reject(new Error('تعذّر تشغيل الإشعارات. حاول تاني.'));},15000);
  function changed(){if(worker!.state==='activated'){clearTimeout(timeout);worker!.removeEventListener('statechange',changed);resolve();}else if(worker!.state==='redundant'){clearTimeout(timeout);reject(new Error('تعذّر تشغيل الإشعارات.'));}}
  worker.addEventListener('statechange',changed);changed();
 });
 return registration;
}
export function OfficePush(){
 const [state,setState]=useState('loading'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[publicKey,setPublicKey]=useState('');
 useEffect(()=>{let disposed=false;
  async function load(){
   if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){if(!disposed)setState('unsupported');return;}
   const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
   if(ios&&!matchMedia('(display-mode: standalone)').matches&&!(navigator as Navigator&{standalone?:boolean}).standalone){if(!disposed)setState('install');return;}
   try{
    const config=await office<{publicKey:string}>('push');
    if(!config.publicKey)throw new Error('إشعارات الموبايل محتاجة تحديث الخادم أولًا.');
    const registration=await pushRegistration();
    const subscription=await registration.pushManager.getSubscription();
    if(subscription&&Notification.permission==='granted')await office('push/subscription',{method:'POST',data:subscription.toJSON()});
    if(!disposed){setPublicKey(config.publicKey);setState(Notification.permission==='denied'?'denied':subscription&&Notification.permission==='granted'?'enabled':'ready');}
   }catch(error){if(!disposed){setState('error');setMessage(error instanceof Error?error.message:'تعذّر تجهيز الإشعارات.');}}
  }
  void load();return()=>{disposed=true};
 },[]);
 async function enable(){
  setBusy(true);setMessage('');let created:PushSubscription|null=null;
  try{
   const permission=await Notification.requestPermission();
   if(permission!=='granted'){setState(permission==='denied'?'denied':'ready');return;}
   const registration=await pushRegistration();
   let subscription=await registration.pushManager.getSubscription();
   if(!subscription){subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:applicationKey(publicKey)});created=subscription;}
   await office('push/subscription',{method:'POST',data:subscription.toJSON()});setState('enabled');setMessage('تم التفعيل. جرّب الإشعار للتأكد من وصوله.');
  }catch(error){if(created)await created.unsubscribe().catch(()=>false);setMessage(error instanceof Error?error.message:'تعذّر تفعيل الإشعارات.');}
  finally{setBusy(false);}
 }
 async function action(test:boolean){
  setBusy(true);setMessage('');
  try{
   const registration=await pushRegistration(),subscription=await registration.pushManager.getSubscription();
   if(!subscription){setState('ready');return;}
   await office(test?'push/test':'push/unsubscribe',{method:'POST',data:{endpoint:subscription.endpoint}});
   if(test)setMessage('اتبعث للخدمة. اتأكد إن الإشعار ظهر على موبايلك.');
   else{await subscription.unsubscribe();setState('ready');setMessage('إشعارات الجهاز ده اتوقفت.');}
  }catch(error){if(error instanceof OfficeError&&error.status===410){const registration=await pushRegistration();await (await registration.pushManager.getSubscription())?.unsubscribe();setState('ready');}setMessage(error instanceof Error?error.message:'تعذّر تنفيذ الطلب.');}
  finally{setBusy(false);}
 }
 return <section className="office-push-settings" aria-label="إشعارات الموبايل"><strong><BellRing size={17}/> إشعارات الموبايل</strong>
  <p>{state==='loading'?'جارٍ التجهيز…':state==='install'?'على الآيفون: افتح لوحة الإدارة في Safari، اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية». افتح أيقونة SIYAG Office وفعّل الإشعارات من هنا.':state==='unsupported'?'المتصفح ده لا يدعم الإشعارات. على الآيفون أضف لوحة الإدارة للشاشة الرئيسية وافتحها من الأيقونة.':state==='denied'?'الإشعارات محظورة. اسمح بها من إعدادات إشعارات SIYAG Office ثم افتح اللوحة من جديد.':state==='enabled'?'مفعّلة على الجهاز ده، حتى وإنت مش فاتح لوحة الإدارة.':'فعّل التنبيهات عشان تعرف بالطلبات الجديدة من غير ما تفتح اللوحة.'}</p>
  <div className="office-notification-tools">{state==='ready'&&<button type="button" className="office-button primary" disabled={busy} onClick={()=>void enable()}>تفعيل الإشعارات</button>}{state==='enabled'&&<><button type="button" className="office-button" disabled={busy} onClick={()=>void action(true)}>تجربة إشعار</button><button type="button" className="office-text-button" disabled={busy} onClick={()=>void action(false)}>إيقاف على الجهاز ده</button></>}</div>
  {message&&<p role="status">{message}</p>}
 </section>;
}
