import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const handlers={},notifications=[],opened=[];let focused=false,navigated='';
const self={location:{origin:'https://siyag.example'},skipWaiting(){},registration:{showNotification:async(title,options)=>notifications.push({title,...options})},clients:{claim:async()=>{},matchAll:async()=>[],openWindow:async url=>opened.push(url)},addEventListener:(name,fn)=>handlers[name]=fn};
vm.runInNewContext(readFileSync('public/admin-sw.js','utf8'),{self,URL});
async function push(payload){let pending;handlers.push({data:{json:()=>payload},waitUntil:p=>pending=p});await pending;}
await push({title:'New order',body:'800 EGP',url:'/admin/orders/SYG-0123456789ABCDEF',tag:'order-1'});
assert.equal(notifications[0].data.url,'/admin/orders/SYG-0123456789ABCDEF');
await push({url:'https://evil.example/admin/orders'});assert.equal(notifications[1].data.url,'/admin/orders');
async function click(url){let pending;handlers.notificationclick({notification:{data:{url},close(){}},waitUntil:p=>pending=p});await pending;}
await click('//evil.example');assert.equal(opened[0],'https://siyag.example/admin/orders');
self.clients.matchAll=async()=>[{url:'https://siyag.example/admin/orders',navigate:async url=>navigated=url,focus:async()=>{focused=true}}];
await click('/admin/orders/SYG-0123456789ABCDEF');assert(focused);assert.equal(navigated,'https://siyag.example/admin/orders/SYG-0123456789ABCDEF');
assert(!handlers.fetch,'authenticated content is never cached');
console.log('Office push checks passed: background notification, safe click routing, existing window reuse and no content caching.');
