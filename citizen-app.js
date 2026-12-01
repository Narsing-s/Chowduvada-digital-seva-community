(()=> {
 'use strict';
 const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const tr=(en,te)=>document.documentElement.lang==='te'?te:en;
 const FAVORITES_KEY='chowduvada-service-favourites-v1';
 const services=[['announcements','Announcements','ప్రకటనలు','▤','notice news update'],['complaints','Complaints','ఫిర్యాదులు','✎','problem issue report grievance'],['community_events','Community events','కమ్యూనిటీ కార్యక్రమాలు','✳','festival function meeting'],['tenders','Tenders','టెండర్లు','▥','procurement contract bid'],['marketplace','Marketplace','మార్కెట్‌ప్లేస్','▧','shop business local seller'],['local_jobs','Local jobs','స్థానిక ఉద్యోగాలు','▤','employment vacancy work'],['gram_sabha','Gram Sabha','గ్రామ సభ','⌂','meeting agenda minutes'],['public_works','Public works','ప్రజా పనులు','⚒','road water drainage streetlight'],['agriculture','Agriculture','వ్యవసాయం','♧','farmer crop irrigation'],['welfare_schemes','Welfare schemes','సంక్షేమ పథకాలు','♡','pension housing ration benefit'],['citizen_services','Citizen services','పౌర సేవలు','▣','certificate application birth death'],['taxes_payments','Taxes & payments','పన్నులు & చెల్లింపులు','₹','house tax bill dues receipt']];
 let favoriteServices=new Set();
 try{const saved=JSON.parse(localStorage.getItem(FAVORITES_KEY)||'[]');if(Array.isArray(saved))favoriteServices=new Set(saved.filter(id=>services.some(item=>item[0]===id)));}catch{}
 let favoritesOnly=false;
 const saveFavorites=()=>{try{localStorage.setItem(FAVORITES_KEY,JSON.stringify([...favoriteServices]));}catch{}};
 function renderServiceFinder(root){
  const query=$('#citizenServiceSearch',root)?.value.trim().toLocaleLowerCase()||'';
  let visible=0;
  $$('.citizen-service-item',root).forEach(item=>{
   const data=services.find(service=>service[0]===item.dataset.serviceItem);
   const searchable=data.slice(1).join(' ').toLocaleLowerCase();
   const show=(!favoritesOnly||favoriteServices.has(data[0]))&&(!query||searchable.includes(query));
   item.hidden=!show;if(show)visible++;
   const save=$('.citizen-service-save',item),saved=favoriteServices.has(data[0]);
   save.setAttribute('aria-pressed',String(saved));
   save.setAttribute('aria-label',saved?tr('Remove '+data[1]+' from favourites','ఇష్టమైన సేవల నుంచి '+data[2]+' తొలగించండి'):tr('Save '+data[1]+' to favourites',''+data[2]+' ఇష్టమైన సేవగా సేవ్ చేయండి'));
   save.textContent=saved?'★':'☆';
  });
  const status=$('#citizenServiceCount',root);
  if(status)status.textContent=visible?tr(visible+' services shown'+(favoritesOnly?' · favourites':''),visible+' సేవలు చూపబడుతున్నాయి'+(favoritesOnly?' · ఇష్టమైనవి':'')):tr('No matching services. Try another word or turn off favourites.','సేవలు కనబడలేదు. వేరే పదం ప్రయత్నించండి లేదా ఇష్టమైనవి ఫిల్టర్ ఆపండి.');
  const toggle=$('#citizenFavoritesOnly',root);
  if(toggle){toggle.setAttribute('aria-pressed',String(favoritesOnly));toggle.textContent=favoritesOnly?tr('★ Showing favourites','★ ఇష్టమైనవి'):tr('☆ Favourites','☆ ఇష్టమైనవి');}
 }

 const ACCESS_KEY='chowduvada-accessibility-v1';
 let displayPrefs={largeText:false,highContrast:false,reducedMotion:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false};
 try{const saved=JSON.parse(localStorage.getItem(ACCESS_KEY)||'{}');displayPrefs={...displayPrefs,...saved};}catch{}
 function applyDisplayPrefs(){
  document.documentElement.classList.toggle('citizen-large-text',!!displayPrefs.largeText);
  document.documentElement.classList.toggle('citizen-high-contrast',!!displayPrefs.highContrast);
  document.documentElement.classList.toggle('citizen-reduced-motion',!!displayPrefs.reducedMotion);
  const root=$('#citizenDisplayTools');if(!root)return;
  const labels={
   largeText:tr('Larger text: ','పెద్ద అక్షరాలు: ')+(displayPrefs.largeText?tr('On','ఆన్'):tr('Off','ఆఫ్')),
   highContrast:tr('High contrast: ','అధిక కాంట్రాస్ట్: ')+(displayPrefs.highContrast?tr('On','ఆన్'):tr('Off','ఆఫ్')),
   reducedMotion:tr('Reduce motion: ','యానిమేషన్లు తగ్గించండి: ')+(displayPrefs.reducedMotion?tr('On','ఆన్'):tr('Off','ఆఫ్'))
  };
  Object.entries(labels).forEach(([key,label])=>{const button=$('[data-display-pref="'+key+'"]',root);if(button){button.textContent=label;button.setAttribute('aria-pressed',String(!!displayPrefs[key]));}});
 }
 function addAccessTools(){
  if(!document.getElementById('citizenSkipLink')){
   const skip=document.createElement('a');skip.id='citizenSkipLink';skip.className='citizen-skip-link';skip.href='#dashboard';skip.textContent=tr('Skip to village services','గ్రామ సేవలకు వెళ్లండి');document.body.prepend(skip);
  }
  const section=$('#citizenWelcome');if(!section||$('#citizenDisplayTools',section))return;
  const panel=document.createElement('section');panel.id='citizenDisplayTools';panel.className='citizen-display-tools';panel.setAttribute('aria-label',tr('Accessibility and display settings','యాక్సెసిబిలిటీ మరియు ప్రదర్శన సెట్టింగ్‌లు'));
  panel.innerHTML='<div><b>'+tr('Make this portal easier to use','పోర్టల్‌ను సులభంగా ఉపయోగించండి')+'</b><small>'+tr('Display preferences are saved only on this device.','ప్రదర్శన ఎంపికలు ఈ పరికరంలో మాత్రమే సేవ్ అవుతాయి.')+'</small></div><div class="citizen-display-actions"><button type="button" data-display-pref="largeText" aria-pressed="false"></button><button type="button" data-display-pref="highContrast" aria-pressed="false"></button><button type="button" data-display-pref="reducedMotion" aria-pressed="false"></button><button type="button" data-display-reset>'+tr('Reset display','ప్రదర్శన రీసెట్')+'</button></div>';
  const shortcuts=$('.citizen-shortcuts',section);if(shortcuts)shortcuts.before(panel);else section.append(panel);
  panel.addEventListener('click',event=>{
   const button=event.target.closest('[data-display-pref]');if(button){const key=button.dataset.displayPref;displayPrefs[key]=!displayPrefs[key];try{localStorage.setItem(ACCESS_KEY,JSON.stringify(displayPrefs));}catch{}applyDisplayPrefs();return;}
   if(event.target.closest('[data-display-reset]')){displayPrefs={largeText:false,highContrast:false,reducedMotion:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false};try{localStorage.setItem(ACCESS_KEY,JSON.stringify(displayPrefs));}catch{}applyDisplayPrefs();}
  });
  applyDisplayPrefs();
 }
 function addWelcome(){
  const root=$('#dashboard');if(!root||$('#citizenWelcome'))return;
  const section=document.createElement('section');section.id='citizenWelcome';section.className='citizen-welcome';
  let tiles=services.map(x=>'<div class="citizen-service-item" data-service-item="'+x[0]+'"><button class="citizen-service-open" type="button" data-citizen-service="'+x[0]+'"><span>'+x[3]+'</span><b>'+tr(x[1],x[2])+'</b><i>↗</i></button><button class="citizen-service-save" type="button" aria-pressed="false">☆</button></div>').join('');
  section.innerHTML='<div class="citizen-welcome-head"><div><span class="citizen-eyebrow">'+tr('CHOWDUVADA PANCHAYAT · WARD 04','చౌడువాడ గ్రామ పంచాయతీ · వార్డు 04')+'</span><h2>'+tr('Welcome to our village,','మన గ్రామానికి స్వాగతం,')+'<br><em>'+tr('in motion.','ముందడుగులో.')+'</em></h2><p>'+tr('A simpler way to connect with village services, people and community updates.','గ్రామ సేవలు, ప్రజలు మరియు కమ్యూనిటీ సమాచారం కోసం సులభమైన వేదిక.')+'</p></div><span class="citizen-desk-tag">'+tr('COMMUNITY DESK','కమ్యూనిటీ డెస్క్')+'</span></div><div class="citizen-start-grid"><a class="citizen-start-card citizen-start-primary" href="#complaints"><span>✎</span><b>'+tr('Report a civic issue','పౌర సమస్యను నివేదించండి')+'</b><small>'+tr('Roads, streetlights, drainage and more','రోడ్లు, వీధి దీపాలు, డ్రైనేజీ తదితరాలు')+'</small><i>↗</i></a><button class="citizen-start-card" type="button" data-citizen-service="welfare_schemes"><span>♡</span><b>'+tr('Welfare schemes','సంక్షేమ పథకాలు')+'</b><small>'+tr('Explore available guidance','అందుబాటులో ఉన్న మార్గదర్శకం')+'</small><i>↗</i></button><a class="citizen-start-card" href="#account"><span>◎</span><b>'+tr('Track my requests','నా అభ్యర్థనలను ట్రాక్ చేయండి')+'</b><small>'+tr('View your private activity','మీ వ్యక్తిగత వివరాలు చూడండి')+'</small><i>↗</i></a></div><div class="citizen-services-head"><div><span>'+tr('EXPLORE SERVICES','సేవలను అన్వేషించండి')+'</span><h3>'+tr('What can we help you with?','మీకు ఏ సేవ కావాలి?')+'</h3></div><a href="#services">'+tr('View all ↗','అన్నీ చూడండి ↗')+'</a></div><div class="citizen-service-tools"><label class="citizen-service-search"><span aria-hidden="true">⌕</span><input id="citizenServiceSearch" type="search" autocomplete="off" placeholder="'+tr('Search services in English or Telugu…','సేవలను తెలుగు లేదా ఇంగ్లీషులో వెతకండి…')+'" aria-label="'+tr('Search village services','గ్రామ సేవలను వెతకండి')+'"></label><button id="citizenFavoritesOnly" type="button" aria-pressed="false">☆ '+tr('Favourites','ఇష్టమైనవి')+'</button></div><p id="citizenServiceCount" class="citizen-service-count" role="status" aria-live="polite"></p><div class="citizen-service-grid">'+tiles+'</div><div class="citizen-shortcuts"><a href="#events">✳ '+tr('Community events','కమ్యూనిటీ కార్యక్రమాలు')+'</a><a href="#key-contacts">☎ '+tr('Key contacts','ముఖ్యమైన సంప్రదింపులు')+'</a><a href="#complaints">♧ '+tr('Notifications','నోటిఫికేషన్లు')+'</a><a href="#account">◉ '+tr('My activity','నా కార్యకలాపాలు')+'</a><button type="button" data-citizen-profile>☻ '+tr('Profile','ప్రొఫైల్')+'</button></div>';
  root.prepend(section);
  section.addEventListener('input',e=>{if(e.target.id==='citizenServiceSearch')renderServiceFinder(section);});
  section.addEventListener('click',e=>{if(e.target.closest('.citizen-service-save')){const item=e.target.closest('.citizen-service-item'),key=item?.dataset.serviceItem;if(!key)return;if(favoriteServices.has(key))favoriteServices.delete(key);else favoriteServices.add(key);saveFavorites();renderServiceFinder(section);return;}if(e.target.closest('#citizenFavoritesOnly')){favoritesOnly=!favoritesOnly;renderServiceFinder(section);return;}const service=e.target.closest('[data-citizen-service]');if(service){const key=service.dataset.citizenService;const trigger=$('[data-service-menu-open="'+key+'"]')||$('[data-service-open="'+key+'"]');if(trigger)trigger.click();else location.hash='#services';return;}if(e.target.closest('[data-citizen-profile]')){const profile=$('#profileOpenBtn');if(profile&&!profile.classList.contains('hidden'))profile.click();else location.hash='#account';}});
 }
 function category(article){const text=(article.innerText||'').toLowerCase();if(/health|medical|clinic|camp|vaccin|ఆరోగ్యం|వైద్య/.test(text))return 'health';if(/education|literacy|school|student|learning|workshop|విద్య|చదువు/.test(text))return 'education';return 'community';}
 function applyEventFilter(filter){const list=$('.event-live-list');if(!list)return;$$('.data-card',list).forEach(card=>{card.hidden=filter!=='all'&&category(card)!==filter;});const visible=$$('.data-card',list).filter(card=>!card.hidden);let empty=$('#citizenEventFilterEmpty');if(!empty){empty=document.createElement('p');empty.id='citizenEventFilterEmpty';empty.className='citizen-filter-empty';list.after(empty);}empty.hidden=visible.length>0||!$$('.data-card',list).length;empty.textContent=tr('No published events in this category yet.','ఈ విభాగంలో ప్రచురించిన కార్యక్రమాలు ఇంకా లేవు.');}
 function addEventFilters(){const root=$('#events'),list=$('.event-live-list',root);if(!root||!list)return;let filters=$('#citizenEventFilters',root);if(!filters){filters=document.createElement('div');filters.id='citizenEventFilters';filters.className='citizen-event-filters';filters.setAttribute('aria-label',tr('Filter community events','కమ్యూనిటీ కార్యక్రమాలను వడపోసుకోండి'));const keys=['all','health','community','education'],en=['All','Health','Community','Education'],te=['అన్నీ','ఆరోగ్యం','కమ్యూనిటీ','విద్య'];filters.innerHTML=keys.map((key,i)=>'<button type="button" data-event-filter="'+key+'" aria-pressed="'+(i===0?'true':'false')+'">'+tr(en[i],te[i])+'</button>').join('');list.before(filters);filters.addEventListener('click',e=>{const btn=e.target.closest('[data-event-filter]');if(!btn)return;filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));applyEventFilter(btn.dataset.eventFilter);});}applyEventFilter(filters.querySelector('[aria-pressed="true"]')?.dataset.eventFilter||'all');}
 function enhanceActivity(){const panel=$('#resident-dashboard');if(!panel||$('#citizenActivityLinks'))return;const links=document.createElement('div');links.id='citizenActivityLinks';links.className='citizen-activity-links';links.innerHTML='<a href="#complaints"><b>'+tr('Requests & applications','అభ్యర్థనలు & దరఖాస్తులు')+'</b><span>'+tr('Review your submitted service requests','మీరు సమర్పించిన సేవా అభ్యర్థనలు చూడండి')+' →</span></a><a href="#events"><b>'+tr('My event registrations','నా కార్యక్రమ నమోదులు')+'</b><span>'+tr('Browse events and manage registrations','కార్యక్రమాలు, నమోదులు నిర్వహించండి')+' →</span></a><a href="#complaints"><b>'+tr('Notifications','నోటిఫికేషన్లు')+'</b><span>'+tr('Read your private updates','మీ వ్యక్తిగత అప్‌డేట్స్ చదవండి')+' →</span></a><a href="#notification-preferences"><b>'+tr('Notification preferences','నోటిఫికేషన్ ఎంపికలు')+'</b><span>'+tr('Choose the updates you receive','మీకు వచ్చే అప్‌డేట్స్ ఎంచుకోండి')+' →</span></a>';panel.append(links);}
 function boot(){addWelcome();addEventFilters();enhanceActivity();addAccessTools();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
 const observer=new MutationObserver(()=>{addWelcome();addEventFilters();enhanceActivity();addAccessTools();});observer.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('languagechange',()=>{const old=$('#citizenWelcome');if(old){old.remove();addWelcome();}const f=$('#citizenEventFilters');if(f){f.remove();addEventFilters();}const a=$('#citizenActivityLinks');if(a){a.remove();enhanceActivity();}const tools=$('#citizenDisplayTools');if(tools){tools.remove();addAccessTools();}const skip=$('#citizenSkipLink');if(skip)skip.textContent=tr('Skip to village services','గ్రామ సేవలకు వెళ్లండి');});
})();