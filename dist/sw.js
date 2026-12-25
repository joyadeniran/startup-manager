// Startup Manager offline support. Generated fields (VERSION, ASSETS) are written by scripts/build-offline.mjs.
// Strategy: precache the whole game as one consistent version and serve it cache-first, so the game opens
// and solo careers play without a connection. API calls (/api/...) always go to the network and are never
// cached. A new version installs in the background and activates the next time no game tab is open.
const VERSION='9da90b990ce4ac76';
const ASSETS=["./","./account.css","./account.html","./account.js","./analytics-events.js","./analytics.js","./app.js","./audio.js","./brand.svg","./characters.js","./cloud-career.js","./cloud-entry.js","./cloud-sync.js","./data.js","./engine.js","./favicon.svg","./google-analytics.js","./index.html","./league-assets/cup.svg","./league-assets/display.woff2","./league-assets/sans.woff2","./league-assets/share-1200x630.jpg","./league-campaign.js","./league-entry.css","./league-entry.js","./league-play.html","./league-rules.html","./league-scoring.html","./league-share.js","./league.css","./league.html","./league.js","./manifest.webmanifest","./onboarding.js","./persistence.js","./privacy.html","./ranked-actions.js","./ranked-client.js","./reminders.html","./reminders.js","./scene-status.js","./scenes.css","./scenes.js","./seasonal-greeting.js","./startup-180.png","./startup-192.png","./startup-512.png","./styles.css","./terms.html","./tutorial.css","./tutorial.js","./vendor/three.min.js","./views.css","./views.js","./world-state.js","./world3d-core.js","./world3d.css","./world3d.js"];
const CACHE='sm27-'+VERSION;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('sm27-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 const scope=new URL(self.registration.scope).pathname,path=url.pathname.slice(scope.length-1);
 if(path.startsWith('/api/')||path.startsWith('/__'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(req.mode==='navigate'){
   const page=path==='/'||path===''?'./':'.'+path;
   const hit=await cache.match(new URL(page,self.registration.scope).href,{ignoreSearch:true});
   if(hit)return hit;
   try{return await fetch(req)}catch{return (await cache.match(new URL('./',self.registration.scope).href))||Response.error()}
  }
  const hit=await cache.match(req,{ignoreSearch:true});
  if(hit)return hit;
  return fetch(req);
 })());
});
self.addEventListener('push',event=>event.waitUntil((async()=>{
 let notice=0,body='Open Founders League to see your latest update.';
 try{
  const response=await fetch('./api/league/reminders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'pushMessage'}),cache:'no-store'});
  const data=await response.json();
  if(data.message){body=data.message;notice=data.notice}
 }catch{}
 await self.registration.showNotification('Founders League · Mira',{body,icon:'./startup-192.png',tag:'league-update',data:{notice}});
})()));
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(self.clients.openWindow(new URL('./league-play.html?reminder=1&notice='+Number(event.notification.data?.notice||0),self.registration.scope).href));
});
