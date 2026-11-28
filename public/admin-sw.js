/* Orders only. No caching of authenticated pages, API responses, or customer data. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
function orderUrl(value){return typeof value==='string'&&/^\/admin\/orders(?:\/SYG-[A-F0-9]{16})?$/.test(value)?value:'/admin/orders';}
self.addEventListener('push',event=>{
 let payload={};try{payload=event.data?.json()??{};}catch{}
 const title=typeof payload.title==='string'?payload.title.slice(0,100):'SIYAG · طلب جديد';
 event.waitUntil(self.registration.showNotification(title,{body:typeof payload.body==='string'?payload.body.slice(0,1000):'في تحديث جديد في لوحة الإدارة.',icon:'/brand/office-icon-192.png',badge:'/brand/office-icon-192.png',tag:typeof payload.tag==='string'?payload.tag.slice(0,100):'siyag-order',data:{url:orderUrl(payload.url)}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();const path=orderUrl(event.notification.data?.url),url=new URL(path,self.location.origin).href;
 event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of windows){if(new URL(client.url).origin===self.location.origin&&new URL(client.url).pathname.startsWith('/admin/')){await client.navigate(url);return client.focus();}}return self.clients.openWindow(url);})());
});
