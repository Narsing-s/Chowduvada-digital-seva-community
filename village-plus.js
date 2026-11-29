const db=window.ChowduvadaSupabase;
if(!db) throw new Error('Chowduvada portal client is unavailable.');
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const te=()=>document.documentElement.lang==='te',txt=(en,teText)=>te()?teText:en;
let user=null,isAdmin=false,projects=[],events=[];
const setFeedback=(id,message,error=false)=>{const el=$(id);if(el){el.textContent=message;el.classList.toggle('error',error)}};
const safeUrl=value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:null}catch{return null}};
async function getSessionUser(){const {data}=await db.auth.getUser();user=data?.user||null;const {data:admin}=user?await db.rpc('is_village_admin'): {data:false};isAdmin=admin===true;}
async function loadPreferences(){
 const root=$('#villagePlusPreferences');if(!root||!user)return;
 const {data,error}=await db.from('notification_preferences').select('*').eq('user_id',user.id).maybeSingle();
 if(error)return;
 const p=data||{complaint_updates:true,community_notices:true,event_announcements:true};
 const box=document.createElement('section');box.className='village-plus-preferences';
 box.innerHTML='<b>'+txt('Notification preferences','నోటిఫికేషన్ ప్రాధాన్యతలు')+'</b><p>'+txt('Choose which in-app updates you want to receive.','ఏ యాప్‌లో కనిపించే సమాచారం కావాలో ఎంచుకోండి.')+'</p><div class="village-plus-checks">'+[
 ['complaint_updates',txt('Complaint status updates','ఫిర్యాదు స్థితి వివరాలు')],
 ['community_notices',txt('Community notices','గ్రామ ప్రకటనలు')],
 ['event_announcements',txt('New event announcements','కొత్త కార్యక్రమాల ప్రకటనలు')]
 ].map(([key,label])=>'<label><input type="checkbox" data-pref="'+key+'" '+(p[key]?'checked':'')+'> '+esc(label)+'</label>').join('')+'</div><small id="villagePlusPreferencesFeedback" role="status"></small>';
 const old=root.querySelector('.village-plus-preferences');if(old)old.remove();root.appendChild(box);
 box.addEventListener('change',async e=>{const input=e.target.closest('[data-pref]');if(!input)return;const values={user_id:user.id};box.querySelectorAll('[data-pref]').forEach(control=>{values[control.dataset.pref]=control.checked;});const {error}=await db.from('notification_preferences').upsert(values,{onConflict:'user_id'});$('#villagePlusPreferencesFeedback').textContent=error?txt('Could not save preference. Try again.','ప్రాధాన్యతను సేవ్ చేయలేకపోయాం. మళ్లీ ప్రయత్నించండి.'):txt('Saved.','సేవ్ అయింది.');if(error)input.checked=!input.checked;});
}
async function loadEvents(){
 const root=$('#villagePlusEventRegistration');if(!root)return;
 const {data,error}=await db.from('village_events').select('id,title,starts_at,venue').eq('published',true).gt('starts_at',new Date().toISOString()).order('starts_at').limit(50);
 events=data||[];
 if(error){root.innerHTML='<div class="empty-state">'+txt('Event registration is temporarily unavailable.','కార్యక్రమ నమోదు తాత్కాలికంగా అందుబాటులో లేదు.')+'</div>';return;}
 if(!events.length){root.innerHTML='<div class="village-plus-subheading"><b>'+txt('Event participation','కార్యక్రమంలో పాల్గొనండి')+'</b><p>'+txt('Registration opens when a confirmed upcoming event is published.','నిర్ధారించిన రాబోయే కార్యక్రమం ప్రచురించినప్పుడు నమోదు ప్రారంభమవుతుంది.')+'</p></div>';return;}
 let registered=[];
 if(user){const r=await db.from('event_registrations').select('id,event_id,attendee_count,status').eq('user_id',user.id);registered=r.data||[];}
 root.innerHTML='<div class="village-plus-subheading"><b>'+txt('Join an upcoming event','రాబోయే కార్యక్రమంలో చేరండి')+'</b><p>'+txt('Sign in to register or cancel your own registration.','నమోదు చేయడానికి లేదా మీ నమోదును రద్దు చేయడానికి లాగిన్ అవ్వండి.')+'</p></div><div class="village-plus-event-grid">'+events.map(e=>{const mine=registered.find(r=>r.event_id===e.id&&r.status==='registered');return '<article class="village-plus-event-card"><b>'+esc(e.title)+'</b><small>'+esc(new Date(e.starts_at).toLocaleString(te()?'te-IN':'en-IN',{dateStyle:'medium',timeStyle:'short'}))+(e.venue?' · '+esc(e.venue):'')+'</small>'+(user?(mine?'<button type="button" data-event-cancel="'+esc(mine.id)+'">'+txt('Cancel my registration','నా నమోదును రద్దు చేయండి')+'</button>':'<form data-event-register="'+esc(e.id)+'"><label>'+txt('Attendees','హాజరయ్యేవారు')+' <select name="attendee_count"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><button type="submit">'+txt('Register','నమోదు')+'</button></form>'):'<small>'+txt('Sign in to register.','నమోదు చేయడానికి లాగిన్ అవ్వండి.')+'</small>')+'</article>';}).join('')+'</div>';
 root.querySelectorAll('[data-event-register]').forEach(form=>form.addEventListener('submit',async e=>{e.preventDefault();const button=form.querySelector('button');button.disabled=true;const {error}=await db.from('event_registrations').upsert({event_id:form.dataset.eventRegister,user_id:user.id,attendee_count:Number(form.elements.attendee_count.value),status:'registered'},{onConflict:'event_id,user_id'});if(error){button.disabled=false;alert(txt('Registration could not be saved. Please try again.','నమోదు సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి.'));}else await loadEvents();}));
 root.querySelectorAll('[data-event-cancel]').forEach(button=>button.addEventListener('click',async()=>{button.disabled=true;const {error}=await db.from('event_registrations').update({status:'cancelled'}).eq('id',button.dataset.eventCancel).eq('user_id',user.id);if(error){button.disabled=false;alert(txt('Could not cancel registration.','నమోదును రద్దు చేయలేకపోయాం.'));}else await loadEvents();}));
}
async function loadDirectory(){
 const root=$('#villagePlusDirectoryList');if(!root)return;
 const {data,error}=await db.from('community_directory').select('id,business_name,category,description,area,phone,website_url').eq('published',true).order('category').order('business_name').limit(100);
 if(error){root.innerHTML='<div class="empty-state">'+txt('Verified listings are temporarily unavailable.','నిర్ధారించిన వివరాలు తాత్కాలికంగా అందుబాటులో లేవు.')+'</div>';return;}
 root.innerHTML=data?.length?data.map(x=>'<article class="village-plus-listing"><small>'+esc(x.category)+'</small><h4>'+esc(x.business_name)+'</h4>'+(x.description?'<p>'+esc(x.description)+'</p>':'')+(x.area?'<span>'+esc(x.area)+'</span>':'')+(x.phone?'<a href="tel:'+esc(x.phone)+'">'+esc(x.phone)+'</a>':'')+(safeUrl(x.website_url)?'<a href="'+esc(safeUrl(x.website_url))+'" target="_blank" rel="noopener noreferrer">'+txt('Website ↗','వెబ్‌సైట్ ↗')+'</a>':'')+'<small class="verified-label">'+txt('Community-verified listing','కమ్యూనిటీ నిర్ధారించిన వివరాలు')+'</small></article>').join(''):'<div class="empty-state">'+txt('No community listings have been verified yet.','ఇంకా కమ్యూనిటీ వివరాలు నిర్ధారించలేదు.')+'</div>';
 const form=$('#villagePlusDirectoryForm');form?.classList.toggle('hidden',!user);
}
async function loadMilestones(){
 const root=$('#villagePlusMilestones');if(!root)return;
 const {data,error}=await db.from('project_milestones').select('id,project_id,title,title_te,description,description_te,status,target_date,completed_at').eq('published',true).order('display_order').order('created_at');
 if(error){root.innerHTML='<div class="empty-state">'+txt('Project milestones are temporarily unavailable.','ప్రాజెక్ట్ దశలు తాత్కాలికంగా అందుబాటులో లేవు.')+'</div>';return;}
 const grouped=new Map();(data||[]).forEach(m=>{if(!grouped.has(m.project_id))grouped.set(m.project_id,[]);grouped.get(m.project_id).push(m);});
 const visible=projects.filter(p=>grouped.has(p.id));
 root.innerHTML=visible.length?'<div class="village-plus-subheading"><b>'+txt('Project milestones','ప్రాజెక్ట్ దశలు')+'</b><p>'+txt('Milestones published by authorised administrators.','అనుమతి ఉన్న నిర్వాహకులు ప్రచురించిన ప్రాజెక్ట్ దశలు.')+'</p></div>'+visible.map(p=>'<article class="village-plus-milestones"><h4>'+esc(p.title)+'</h4><ol>'+grouped.get(p.id).map(m=>'<li class="milestone-'+esc(m.status)+'"><b>'+esc(te()?(m.title_te||m.title):m.title)+'</b>'+(m.description?'<p>'+esc(te()?(m.description_te||m.description):m.description)+'</p>':'')+'<small>'+esc(m.status.replaceAll('_',' '))+(m.target_date?' · '+esc(m.target_date):'')+'</small></li>').join('')+'</ol></article>').join(''):'<div class="village-plus-subheading"><b>'+txt('Project milestones','ప్రాజెక్ట్ దశలు')+'</b><p>'+txt('Milestone timelines will appear when administrators publish them.','నిర్వాహకులు దశలను ప్రచురించినప్పుడు ఇక్కడ కనిపిస్తాయి.')+'</p></div>';
}
async function loadAdminTools(){
 const root=$('#villagePlusDirectoryAdmin'),milestoneRoot=$('#villagePlusMilestoneAdmin');if(!root||!milestoneRoot)return;root.classList.toggle('hidden',!isAdmin);milestoneRoot.classList.toggle('hidden',!isAdmin);if(!isAdmin)return;
 const [list,projectRows]=await Promise.all([
 db.from('community_directory').select('id,business_name,category,description,area,phone,website_url,created_at').eq('published',false).order('created_at',{ascending:false}).limit(100),
 db.from('development_projects').select('id,title').order('created_at',{ascending:false}).limit(100)
 ]);
 projects=projectRows.data||projects;
 root.innerHTML='<h4>'+txt('Admin review queue','అడ్మిన్ సమీక్ష జాబితా')+'</h4>'+(list.error?'<p>'+txt('Could not load submissions.','సమర్పణలు లోడ్ కాలేదు.')+'</p>':(list.data||[]).length?(list.data||[]).map(x=>'<article class="village-plus-review"><b>'+esc(x.business_name)+'</b><small>'+esc(x.category)+' · '+esc(x.area||'')+' · '+esc(x.phone||'')+'</small>'+(x.description?'<p>'+esc(x.description)+'</p>':'')+(safeUrl(x.website_url)?'<a href="'+esc(safeUrl(x.website_url))+'" target="_blank" rel="noopener noreferrer">'+txt('Review website ↗','వెబ్‌సైట్ పరిశీలించండి ↗')+'</a>':'')+'<button type="button" data-directory-publish="'+esc(x.id)+'">'+txt('Verify & publish','నిర్ధారించి ప్రచురించండి')+'</button><button type="button" data-directory-reject="'+esc(x.id)+'">'+txt('Reject','తిరస్కరించండి')+'</button></article>').join(''):'<p>'+txt('No listing submissions are waiting for review.','సమీక్ష కోసం కొత్త వివరాలు లేవు.')+'</p>');
 milestoneRoot.innerHTML='<form id="villagePlusMilestoneForm" class="village-plus-form"><h4>'+txt('Add a project milestone','ప్రాజెక్ట్ దశను జోడించండి')+'</h4><label>'+txt('Project','ప్రాజెక్ట్')+'<select name="project_id" required>'+(projects||[]).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.title)+'</option>').join('')+'</select></label><label>'+txt('Milestone title','దశ పేరు')+'<input name="title" minlength="3" maxlength="160" required></label><label>'+txt('Milestone title (Telugu)','దశ పేరు (తెలుగు)')+'<input name="title_te" maxlength="160"></label><label>'+txt('Description','వివరణ')+'<textarea name="description" maxlength="1200"></textarea></label><label>'+txt('Description (Telugu)','వివరణ (తెలుగు)')+'<textarea name="description_te" maxlength="1200"></textarea></label><div class="form-row"><label>'+txt('Status','స్థితి')+'<select name="status"><option value="planned">Planned</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="delayed">Delayed</option></select></label><label>'+txt('Target date','లక్ష్య తేదీ')+'<input name="target_date" type="date"></label></div><label class="check-label"><input name="published" type="checkbox">'+txt('Publish milestone','దశను ప్రచురించండి')+'</label><button type="submit">'+txt('Save milestone','దశను సేవ్ చేయండి')+'</button><p id="villagePlusMilestoneFeedback" role="status"></p></form>';
 root.querySelectorAll('[data-directory-publish]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;const {error}=await db.from('community_directory').update({published:true,verified_at:new Date().toISOString(),verified_by:user.id}).eq('id',b.dataset.directoryPublish);if(error){b.disabled=false;alert(txt('Could not publish listing.','వివరాలు ప్రచురించలేకపోయాం.'));}else{await loadDirectory();await loadAdminTools();}}));
 root.querySelectorAll('[data-directory-reject]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm(txt('Delete this unapproved listing submission?','ఆమోదించని సమర్పణను తొలగించాలా?')))return;b.disabled=true;const {error}=await db.from('community_directory').delete().eq('id',b.dataset.directoryReject);if(error){b.disabled=false;alert(txt('Could not reject listing.','తిరస్కరించలేకపోయాం.'));}else await loadAdminTools();}));
 $('#villagePlusMilestoneForm')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,d=new FormData(f);const row={project_id:d.get('project_id'),title:d.get('title'),title_te:d.get('title_te')||null,description:d.get('description')||null,description_te:d.get('description_te')||null,status:d.get('status'),target_date:d.get('target_date')||null,published:d.get('published')==='on',created_by:user.id};const {error}=await db.from('project_milestones').insert(row);setFeedback('#villagePlusMilestoneFeedback',error?txt('Could not save milestone. Check project permissions and try again.','దశను సేవ్ చేయలేకపోయాం. అనుమతులు తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.'):txt('Milestone saved.','దశ సేవ్ అయింది.'),!!error);if(!error){f.reset();await loadMilestones();}});
}
function bindForms(){
 $('#villagePlusDirectoryForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!user)return;const f=e.currentTarget,d=new FormData(f),website=safeUrl(d.get('website_url'));if(d.get('website_url')&&!website){setFeedback('#villagePlusDirectoryFeedback',txt('Enter a valid http or https website.','సరైన http లేదా https వెబ్‌సైట్ నమోదు చేయండి.'),true);return;}const row={submitted_by:user.id,business_name:d.get('business_name'),category:d.get('category'),description:d.get('description')||null,area:d.get('area')||null,phone:d.get('phone')||null,website_url:website,consent_public_contact:d.get('consent_public_contact')==='on',published:false};const {error}=await db.from('community_directory').insert(row);setFeedback('#villagePlusDirectoryFeedback',error?txt('Submission failed. Please try again.','సమర్పణ విఫలమైంది. మళ్లీ ప్రయత్నించండి.'):txt('Submitted for administrator verification.','అడ్మిన్ నిర్ధారణ కోసం పంపబడింది.'),!!error);if(!error){f.reset();await loadAdminTools();}});
}
async function refresh(){
 await getSessionUser();
 const [p]=await Promise.all([db.from('development_projects').select('id,title,status').eq('published',true).order('updated_at',{ascending:false})]);
 projects=p.data||[];
 await Promise.all([loadPreferences(),loadEvents(),loadDirectory(),loadMilestones(),loadAdminTools()]);
}
bindForms();
window.addEventListener('chowduvada:auth-state',()=>refresh().catch(e=>console.warn('Village Plus refresh failed',e)));
window.addEventListener('languagechange',()=>refresh().catch(()=>{}));
window.addEventListener('online',()=>refresh().catch(()=>{}));
refresh().catch(e=>console.warn('Village Plus initial load failed',e));
