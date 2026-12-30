'use strict';
const CACHE_PREFIX='click-keyring-offline-';
const CURRENT_CACHE=CACHE_PREFIX+'1.3.0';
const files=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png',
  './icon-maskable-512.png','./apple-touch-icon.png'];
const home=new URL('./index.html',self.registration.scope).href;
const assets=new Set(files.map(path=>new URL(path,self.registration.scope).href));

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CURRENT_CACHE);
    await cache.addAll(files.map(path=>new Request(path,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CURRENT_CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  const url=new URL(request.url);
  url.search='';
  if(request.mode==='navigate'){
    const path=url.href;
    if(path!==self.registration.scope&&path!==home)return;
    event.respondWith((async()=>{
      const cache=await caches.open(CURRENT_CACHE);
      return (await cache.match(home))||fetch(request);
    })());
    return;
  }
  if(!assets.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CURRENT_CACHE);
    return (await cache.match(url.href))||fetch(request);
  })());
});
