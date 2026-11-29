const CACHE='chowduvada-shell-v18';
const SUPABASE_MODULE='https://esm.sh/@supabase/supabase-js@2.86.0?bundle';
const SHELL=['./','./index.html','./styles.css','./app.js','./advanced.js','./advanced.css','./admin-workspace-fallback.js','./manifest.webmanifest','./icon.svg','./privacy.html','./terms.html'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(async cache=>{await cache.addAll(SHELL);try{await cache.add(SUPABASE_MODULE);}catch(error){console.info('Supabase module will be fetched when online:',error);} }).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const requestUrl=new URL(request.url);
 const sameOrigin=requestUrl.origin===self.location.origin;
 const supabaseModule=requestUrl.href===SUPABASE_MODULE;
 if(!sameOrigin&&!supabaseModule)return;
 if(!sameOrigin){event.respondWith(caches.match(request,{ignoreSearch:true}).then(cached=>cached||fetch(request)));return;}
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put('./index.html',copy));return response;}).catch(()=>caches.match('./index.html')));
  return;
 }
 event.respondWith(caches.match(request,{ignoreSearch:true}).then(cached=>cached||fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}return response;})));
});