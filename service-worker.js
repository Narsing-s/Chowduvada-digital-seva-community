const CACHE='chowduvada-shell-v83';
const SUPABASE_MODULE='https://esm.sh/@supabase/supabase-js@2.86.0?bundle';
const SHELL=['./','./index.html','./styles.css','./app-v41.js','./advanced.js','./advanced.css','./operations-insights.js','./operations-insights.css','./complaint-upgrade.css','./village-plus.js','./village-plus.css','./village-plus-experience.js','./village-plus-experience.css','./smart-village-suite.js','./smart-village-suite.css','./all-services.js','./civic-workflows.js','./admin-workspace-fallback-v37.js','./manifest.webmanifest','./icon.svg','./assets/chowduvada-village-icon.webp','./paddy-hut-wallpaper.css','./assets/paddy-hut-animated-wallpaper.svg','./privacy.html','./terms.html'];
const STATIC_FILES=new Set(['index.html','styles.css','app-v41.js','advanced.js','advanced.css','operations-insights.js','operations-insights.css','complaint-upgrade.css','village-plus.js','village-plus.css','village-plus-experience.js','village-plus-experience.css','smart-village-suite.js','smart-village-suite.css','all-services.js','civic-workflows.js','admin-workspace-fallback-v37.js','manifest.webmanifest','icon.svg','chowduvada-village-icon.webp','paddy-hut-wallpaper.css','paddy-hut-animated-wallpaper.svg','privacy.html','terms.html']);
const isStaticAsset=url=>STATIC_FILES.has(url.pathname.split('/').pop());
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
  event.respondWith(fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put('./index.html',copy));}return response;}).catch(()=>caches.match('./index.html')));
  return;
 }
 // Cache only known static shell assets. Never cache same-origin API, auth, form,
 // complaint, upload, profile, or other dynamic GET responses.
 if(!isStaticAsset(requestUrl))return;
 event.respondWith(fetch(request,{cache:'no-store'}).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}return response;}).catch(()=>caches.match(request,{ignoreSearch:true})));
});
