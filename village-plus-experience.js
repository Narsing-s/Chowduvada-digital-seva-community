/* Additive Village Plus experience. No database writes or auth changes. */
(()=>{
 'use strict';
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const STORAGE='chowduvada-village-plus-settings-v1';
 const PUBLIC_PANELS=['dashboard','about','services','development','updates','events','discover','connect','project-milestones','community-directory','notification-preferences'];
 const LABELS={
  dashboard:['Dashboard','డాష్‌బోర్డ్'],about:['Our village','మన గ్రామం'],services:['Services','సేవలు'],
  development:['Development','అభివృద్ధి'],updates:['Updates','వార్తలు'],events:['Events','కార్యక్రమాలు'],
  discover:['Explore','విశేషాలు'],connect:['Contribute','సహకారం'], 'project-milestones':['Project milestones','ప్రాజెక్ట్ దశలు'],
  'community-directory':['Community directory','కమ్యూనిటీ వివరాలు'],'notification-preferences':['Notification settings','నోటిఫికేషన్ సెట్టింగ్స్']
 };
 let installPrompt=null,settings={};
 try{settings=JSON.parse(localStorage.getItem(STORAGE)||'{}')||{}}catch{}
 const isTe=()=>document.documentElement.lang==='te';
 const tr=(en,te)=>isTe()?te:en;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const persist=()=>{try{localStorage.setItem(STORAGE,JSON.stringify(settings))}catch{}};
 const root=()=>$('#villagePlusTools');
 const allowedId=id=>PUBLIC_PANELS.includes(id);
 function publicSections(){
  return PUBLIC_PANELS.map(id=>$('#'+CSS.escape(id))).filter(Boolean);
 }
 function visibleText(section){
  const clone=section.cloneNode(true);
  clone.querySelectorAll('[hidden],.hidden,[aria-hidden="true"],script,style,form,input,textarea,select,button').forEach(n=>n.remove());
  return (clone.innerText||clone.textContent||'').replace(/\s+/g,' ').trim();
 }
 function panelTitle(id){
  const el=$('#'+CSS.escape(id));
  const heading=el?.querySelector('h1,h2,h3,[data-en]');
  const language=isTe()?'data-te':'data-en';
  const value=heading?.getAttribute(language)||heading?.innerText||LABELS[id]?.[isTe()?1:0]||id;
  return String(value).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
 }
 function renderResults(term=''){
  const target=$('#vpSearchResults');if(!target)return;
  const q=term.trim().toLocaleLowerCase();
  if(!q){target.innerHTML='<p class="vp-hint">'+tr('Type a word to search published public village information.','ప్రచురించిన గ్రామ సమాచారాన్ని వెతకడానికి పదాన్ని టైప్ చేయండి.')+'</p>';return;}
  const matches=publicSections().map(el=>({id:el.id,title:panelTitle(el.id),text:visibleText(el)}))
   .filter(x=>(x.title+' '+x.text).toLocaleLowerCase().includes(q))
   .slice(0,12);
  target.innerHTML=matches.length?matches.map(x=>'<a class="vp-result" href="#'+esc(x.id)+'"><span class="vp-result-icon">⌕</span><span><b>'+esc(x.title)+'</b><small>'+esc(x.text.slice(0,150))+(x.text.length>150?'…':'')+'</small></span><span aria-hidden="true">↗</span></a>').join(''):'<p class="vp-hint">'+tr('No matching published public information was found.','సరిపోలిన ప్రచురిత ప్రజా సమాచారం కనబడలేదు.')+'</p>';
 }
 function renderSaved(){
  const target=$('#vpSavedPanels');if(!target)return;
  const ids=(Array.isArray(settings.saved)?settings.saved:[]).filter(allowedId);
  target.innerHTML=ids.length?ids.map(id=>'<div class="vp-saved-row"><a href="#'+esc(id)+'">'+esc(panelTitle(id))+'</a><button type="button" data-remove-saved="'+esc(id)+'" aria-label="'+tr('Remove saved shortcut','సేవ్ చేసిన షార్ట్‌కట్ తొలగించు')+'">×</button></div>').join(''):'<p class="vp-hint">'+tr('No shortcuts saved yet. Use the Save shortcut control on any public page.','ఇంకా షార్ట్‌కట్లు సేవ్ చేయలేదు. ఏదైనా ప్రజా పేజీలో Save shortcut ఎంచుకోండి.')+'</p>';
 }
 function saveCurrent(){
  const id=(location.hash||'#dashboard').slice(1);
  if(!allowedId(id))return;
  settings.saved=Array.isArray(settings.saved)?settings.saved:[];
  settings.saved=settings.saved.includes(id)?settings.saved.filter(x=>x!==id):[...settings.saved,id].slice(-10);
  persist();renderSaved();updateSaveButton();
 }
 function updateSaveButton(){
  const btn=$('#vpSaveCurrent');if(!btn)return;
  const id=(location.hash||'#dashboard').slice(1),saved=(settings.saved||[]).includes(id);
  btn.textContent=saved?tr('★ Saved shortcut','★ సేవ్ అయింది'):tr('☆ Save this page','☆ ఈ పేజీని సేవ్ చేయండి');
  btn.disabled=!allowedId(id);
 }
 function applySettings(){
  document.body.classList.toggle('vp-dark',settings.theme==='dark');
  document.body.classList.toggle('vp-large-text',settings.largeText===true);
  document.body.classList.toggle('vp-reduced-motion',settings.reduceMotion===true);
  const theme=$('#vpThemeToggle'),large=$('#vpLargeText'),motion=$('#vpMotionToggle');
  if(theme){theme.setAttribute('aria-pressed',String(settings.theme==='dark'));theme.textContent=settings.theme==='dark'?tr('Switch to light mode','లైట్ మోడ్‌కు మార్చండి'):tr('Switch to dark mode','డార్క్ మోడ్‌కు మార్చండి')}
  if(large){large.checked=settings.largeText===true}
  if(motion){motion.checked=settings.reduceMotion===true}
 }
 function updateNetwork(){
  const el=$('#vpNetworkStatus');if(!el)return;
  const online=navigator.onLine;
  el.classList.toggle('is-online',online);el.classList.toggle('is-offline',!online);
  el.textContent=online?tr('Connected · live services available','ఇంటర్నెట్ కనెక్ట్ అయింది · లైవ్ సేవలు అందుబాటులో ఉన్నాయి'):tr('Offline · saved public shell available','ఆఫ్‌లైన్ · సేవ్ చేసిన పబ్లిక్ పేజీలు అందుబాటులో ఉన్నాయి');
 }
 function updateInstall(){
  const btn=$('#vpInstallApp');if(!btn)return;
  btn.hidden=!installPrompt;
 }
 function addPageShortcuts(){
  const page=document.querySelector('main#home > section.portal-active');
  const holder=$('#vpPageShortcut');if(!holder)return;
  if(!page||!allowedId(page.id)){holder.hidden=true;return;}
  holder.hidden=false;
 }
 function init(){
  if(!root())return;
  const form=$('#vpSearchForm'),input=$('#vpSearchInput');
  form?.addEventListener('submit',e=>{e.preventDefault();renderResults(input?.value||'')});
  input?.addEventListener('input',()=>renderResults(input.value));
  $('#vpSaveCurrent')?.addEventListener('click',saveCurrent);
  $('#vpSavedPanels')?.addEventListener('click',e=>{const b=e.target.closest('[data-remove-saved]');if(!b)return;settings.saved=(settings.saved||[]).filter(x=>x!==b.dataset.removeSaved);persist();renderSaved();updateSaveButton()});
  $('#vpThemeToggle')?.addEventListener('click',()=>{settings.theme=settings.theme==='dark'?'light':'dark';persist();applySettings()});
  $('#vpLargeText')?.addEventListener('change',e=>{settings.largeText=e.target.checked;persist();applySettings()});
  $('#vpMotionToggle')?.addEventListener('change',e=>{settings.reduceMotion=e.target.checked;persist();applySettings()});
  $('#vpInstallApp')?.addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;updateInstall()});
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;updateInstall()});
  window.addEventListener('appinstalled',()=>{installPrompt=null;updateInstall()});
  window.addEventListener('online',updateNetwork);window.addEventListener('offline',updateNetwork);
  window.addEventListener('hashchange',()=>{updateSaveButton();addPageShortcuts()});
  window.addEventListener('languagechange',()=>{renderResults(input?.value||'');renderSaved();applySettings();updateNetwork();updateSaveButton()});
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();location.hash='#village-tools';setTimeout(()=>input?.focus(),0)}});
  applySettings();renderSaved();renderResults();updateNetwork();updateInstall();updateSaveButton();addPageShortcuts();
  // Add a non-invasive shortcut action to each public panel, without touching its content.
  publicSections().forEach(section=>{
   if(section.querySelector(':scope > .vp-inline-shortcut'))return;
   const action=document.createElement('button');action.type='button';action.className='vp-inline-shortcut';action.textContent=tr('☆ Save shortcut','☆ షార్ట్‌కట్ సేవ్');
   action.addEventListener('click',()=>{settings.saved=Array.isArray(settings.saved)?settings.saved:[];settings.saved=settings.saved.includes(section.id)?settings.saved.filter(x=>x!==section.id):[...settings.saved,section.id].slice(-10);persist();renderSaved();});
   const head=section.querySelector('.section-head,.dashboard-heading,.discover-head,.section-kicker');
   if(head)head.appendChild(action);
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
