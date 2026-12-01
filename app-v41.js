import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.86.0?bundle';

const SUPABASE_URL = 'https://etivjvxogrobkludmlie.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_91BZjqYNCdnkk4HE0JFvGw_oLwd2Cc_';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
window.ChowduvadaSupabase = supabase;
const AUTH_CALLBACK_URL = 'https://narsing-s.github.io/Chowduvada-digital-seva-community/';
const authRedirectTo = () => {
  // Auth emails must never point to localhost or a stale/unlinked Vercel deployment.
  // Keep every sign-in, confirmation and password-recovery link on the live Pages app.
  return AUTH_CALLBACK_URL;
};
function authEmailError(error) {
  const code = error?.code || '';
  const message = String(error?.message || '');
  if (code === 'over_email_send_rate_limit' || /email rate limit|only request this after/i.test(message)) return 'Email sending is temporarily rate-limited. Please wait at least 60 seconds before trying again. Repeated retries will extend the delay.';
  if (code === 'email_address_not_authorized') return 'Supabase test email service only sends to authorised team addresses. Configure custom SMTP in Supabase to email all village residents.';
  if (/duplicate key|users_email_partial_key|already registered/i.test(message)) return 'An account already exists for this email. Please sign in or use Resend email confirmation.';
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message)) return 'Email or password does not match. Check the registered email, or tap “Forgot password?” to set a new password.';
  return message || 'Email request failed. Please try again later.';
}
let authEmailCooldownUntil = 0;
function setAuthEmailCooldown(button) {
  authEmailCooldownUntil = Date.now() + 60000;
  const buttons = [$('#emailSignInBtn'), $('#resendConfirmationBtn'), $('#forgotPasswordBtn'), $('#adminAuthEmailTestBtn'), $('#signUpForm button[type="submit"]')].filter(Boolean);
  buttons.forEach(item => { item.disabled = true; });
  if (button) button.textContent = 'Please wait 60 seconds';
  window.setTimeout(() => {
    buttons.forEach(item => { item.disabled = false; });
    if ($('#emailSignInBtn')) $('#emailSignInBtn').textContent = 'Email me a secure sign-in link';
    if ($('#resendConfirmationBtn')) $('#resendConfirmationBtn').textContent = 'Resend email confirmation';
    if ($('#forgotPasswordBtn')) $('#forgotPasswordBtn').textContent = 'Forgot password?';
    if ($('#adminAuthEmailTestBtn')) $('#adminAuthEmailTestBtn').textContent = 'Test sign-in email';
    const signupButton=$('#signUpForm button[type="submit"]');
    if(signupButton) signupButton.textContent='Create account ↗';
  }, 60000);
}
function checkAuthEmailCooldown(target='#signInFeedback') {
  const remaining = Math.ceil((authEmailCooldownUntil - Date.now()) / 1000);
  if (remaining <= 0) return false;
  feedback(target, 'Please wait ' + remaining + ' seconds before requesting another email.', true);
  return true;
}


const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const currentLanguage = () => document.documentElement.lang === 'te' ? 'te' : 'en';
const fmtDate = value => value ? new Intl.DateTimeFormat(currentLanguage()==='te'?'te-IN':'en-IN',{dateStyle:'medium'}).format(new Date(value)) : '—';
const categoryNames = {
  roads:['Roads','రోడ్లు'], drainage:['Drainage','డ్రైనేజీ'], streetlights:['Streetlights','వీధి దీపాలు'],
  drinking_water:['Drinking water','తాగునీరు'], sanitation:['Sanitation','పారిశుధ్యం'], waste:['Waste','చెత్త'],
  public_property:['Public property','ప్రజా ఆస్తి'], electricity:['Electricity','విద్యుత్'],
  water_supply:['Water supply','నీటి సరఫరా'], government_service:['Government service','ప్రభుత్వ సేవ'],
  other:['Other','ఇతర'], community_buildings:['Public facilities','ప్రజా సదుపాయాలు'],
  parks:['Parks','పార్కులు'], education:['Education','విద్య'], health:['Health','ఆరోగ్యం']
};
const statusNames = {
  submitted:['Submitted','సమర్పించబడింది'], under_review:['Under review','పరిశీలనలో ఉంది'],
  in_progress:['In progress','పని జరుగుతోంది'], waiting_for_resident:['Waiting for resident','ఫిర్యాదుదారుని స్పందన కోసం'],
  resolved:['Resolved','పరిష్కరించబడింది'], closed:['Closed','మూసివేయబడింది'], rejected:['Rejected','తిరస్కరించబడింది']
};
const statusName = value => (statusNames[value] || [value,value])[currentLanguage()==='te'?1:0];
const categoryName = value => (categoryNames[value] || [value,value])[currentLanguage()==='te'?1:0];
let session = null;
let currentUser = null;
let isAdmin = false;
let isPasswordRecovery = false;
let adminLoginRequested = false;

function feedback(selector, message, error = false) {
  const el = $(selector);
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('error', error);
}
function showEmpty(selector, message) {
  const el = $(selector);
  if (el) el.innerHTML = '<div class="empty-state">' + esc(message) + '</div>';
}
function setCommunityPanelFromHash(){
  const allowed=new Set(['dashboard','about','services','key-contacts','complaints','development','updates','events','discover','account','connect','notification-preferences','project-milestones','community-directory','village-tools']);
  const requested=(window.location.hash||'').slice(1);
  const panel=allowed.has(requested)?requested:'dashboard';
  document.querySelectorAll('main#home > section').forEach(section=>{
    if(section.id==='admin')return;
    const active=section.id===panel;
    section.classList.toggle('portal-active',active);
    section.setAttribute('aria-hidden',active?'false':'true');
  });
  document.querySelectorAll('.desktop-nav a[href^="#"], .mobile-nav a[href^="#"]').forEach(link=>{
    const target=link.getAttribute('href').slice(1);
    const active=(target===panel)||(target==='home'&&panel==='dashboard');
    link.classList.toggle('active',active);
    if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  });
}
function updateAuthUI() {
  const signedIn = Boolean(currentUser);
  $('#resident-dashboard')?.classList.toggle('hidden',!signedIn);
  // Public village pages stay visible to visitors; private controls remain auth-gated below.
  // Keep all public village sections visible for both visitors and signed-in residents.
  document.body.classList.remove('portal-panel-mode');
  setCommunityPanelFromHash();
  $('#authForms')?.classList.toggle('hidden', signedIn && !isPasswordRecovery);
  $('#accountControls')?.classList.toggle('hidden', !signedIn);
  const adminButton=$('#adminOpenBtn');
  adminButton?.classList.toggle('hidden',!isAdmin);
  if(adminButton){ const label=adminButton.querySelector('span'); if(label) label.textContent='Admin portal'; adminButton.setAttribute('aria-label','Open admin portal'); }
  document.body.classList.toggle('admin-session', signedIn && isAdmin);
  if(!isAdmin){ $('#admin')?.classList.add('hidden'); document.body.classList.remove('admin-portal-open','admin-session'); }
  $('#profileEmail').textContent = currentUser?.email || '';
  if (signedIn) { const form=$('#profileEditForm'); if(form && !form.dataset.loaded){form.elements.display_name.value=currentUser.user_metadata?.display_name||currentUser.user_metadata?.full_name||currentUser.email?.split('@')[0]||'';form.elements.phone.value=currentUser.user_metadata?.phone||'';} }
  $('#signOutBtn')?.classList.toggle('hidden', !signedIn);
  if (!signedIn) $('#profileModal')?.classList.add('hidden');
  $('#accountStatus').textContent = signedIn
    ? (currentUser.email || 'Signed in') + (isAdmin ? ' · Authorised village administrator' : ' · Resident account')
    : (currentLanguage()==='te' ? 'లాగిన్ కాలేదు' : 'Not signed in');
  $('#complaintForm')?.classList.toggle('hidden', !signedIn);
  $('#complaintAuthGate')?.classList.toggle('hidden', signedIn);
  $('#suggestionForm')?.classList.toggle('hidden', !signedIn);
  $('#suggestionGate')?.classList.toggle('hidden', signedIn);
  if (!signedIn) {
    showEmpty('#residentNotifications','Sign in to view your private complaint updates.');
    showEmpty('#myComplaints', currentLanguage()==='te' ? 'మీ ఫిర్యాదులను చూడటానికి లాగిన్ అవ్వండి.' : 'Sign in to view your complaint history and status updates.');
    showEmpty('#adminComplaints', 'Admin access required.');
  }
  window.dispatchEvent(new CustomEvent('chowduvada:auth-state', { detail: { isAdmin: Boolean(isAdmin) } }));
}
async function ensureProfile(user, extra = {}) {
  const meta = user.user_metadata || {};
  const displayName = extra.display_name || meta.display_name || meta.full_name || user.email?.split('@')[0] || 'Resident';
  const row = {
    id: user.id,
    display_name: displayName,
    phone: extra.phone || meta.phone || null,
    preferred_language: currentLanguage()
  };
  const { error } = await supabase.from('profiles').upsert(row, { onConflict: 'id' });
  if (error) console.warn('Profile could not be saved:', error.message);
}
function openAdminPortal(){
  if(!currentUser || !isAdmin) return false;
  $('#admin')?.classList.remove('hidden');
  document.body.classList.add('admin-portal-open','admin-session');
  document.querySelector('[data-admin-tab="overview"]')?.click();
  // Load all core management registers immediately; do not require a tab click.
  Promise.allSettled([
    loadAdminContent('public_services'),
    loadAdminContent('village_events'),
    loadAdminContent('emergency_contacts'),
    loadAdminVillageLife()
  ]);
  window.scrollTo({top:0,behavior:'instant'});
  return true;
}
async function loadResidentDashboard() {
  const panel=$('#resident-dashboard'),root=$('#residentDashboardStats');
  if(!panel||!root)return;
  if(!currentUser){panel.classList.add('hidden');return;}
  panel.classList.remove('hidden');
  root.innerHTML='<div class="empty-state">Loading your private activity…</div>';
  const uid=currentUser.id;
  const checks=[
    ['services',()=>supabase.from('village_service_requests').select('id',{count:'exact',head:true}).eq('user_id',uid)],
    ['complaints',()=>supabase.from('complaints').select('id',{count:'exact',head:true}).eq('user_id',uid)],
    ['suggestions',()=>supabase.from('community_suggestions').select('id',{count:'exact',head:true}).eq('user_id',uid)],
    ['events',()=>supabase.from('event_registrations').select('id',{count:'exact',head:true}).eq('user_id',uid).eq('status','registered')],
    ['unread',()=>supabase.from('resident_notifications').select('id',{count:'exact',head:true}).eq('user_id',uid).is('read_at',null)]
  ];
  const results=await Promise.all(checks.map(async([key,run])=>{try{const result=await run();return [key,result.error?null:result.count];}catch(error){console.info('Resident dashboard metric unavailable:',key,error);return [key,null];}}));
  if(currentUser?.id!==uid)return;
  const values=Object.fromEntries(results);
  const cards=[
    ['services','Service requests','సేవా అభ్యర్థనలు'],
    ['complaints','Complaints','ఫిర్యాదులు'],
    ['suggestions','Suggestions','సూచనలు'],
    ['events','Event registrations','కార్యక్రమ నమోదులు'],
    ['unread','Unread updates','చదవని అప్‌డేట్స్']
  ];
  root.innerHTML=cards.map(([key,en,te])=>'<article class="resident-dashboard-stat"><span>'+ (currentLanguage()==='te'?te:en) +'</span><b>'+(values[key]===null?'—':String(values[key]))+'</b><small>'+(values[key]===null?'Temporarily unavailable':'Your account only')+'</small></article>').join('');
  const stamp=$('#residentDashboardUpdated');if(stamp)stamp.textContent=(currentLanguage()==='te'?'చివరిగా అప్‌డేట్: ':'Last refreshed: ')+new Date().toLocaleTimeString(currentLanguage()==='te'?'te-IN':'en-IN',{hour:'2-digit',minute:'2-digit'});
}
async function refreshAuth(user) {
  const adminWasAlreadyOpen = !$('#admin')?.classList.contains('hidden');
  currentUser = user || null;
  session = user ? (await supabase.auth.getSession()).data.session : null;
  isAdmin = false;
  if (currentUser) {
    await ensureProfile(currentUser);
    const { data, error } = await supabase.rpc('is_village_admin');
    if (!error) isAdmin = data === true;
  }
  updateAuthUI();
  if (currentUser) {
    if (currentUser.email_confirmed_at) {
      supabase.functions.invoke('send-welcome-email').then(({data,error}) => {
        if (error) console.info('Welcome email is pending email-service setup.');
        else if (data?.reason === 'smtp_not_configured') console.info('Welcome email is pending SMTP configuration.');
      }).catch(error => console.info('Welcome email could not be requested:', error));
    }
    await loadMyComplaints();
    await loadResidentNotifications();
    await loadSuggestions();
    await loadResidentDashboard();
    if (isAdmin) {
      // Populate every admin workspace as soon as the authorised session is ready.
      // This avoids tabs appearing blank until a user manually opens each section.
      await Promise.all([
        loadAdminComplaints(),
        loadAdminSuggestions(),
        loadAdminProjects(),
        loadAdminVillageLife(),
        loadAdminContent('public_notices'),
        loadAdminContent('public_services'),
        loadAdminContent('village_events'),
        loadAdminContent('emergency_contacts'),
        loadAdminMetrics()
      ]);
      // Keep the current workspace selected during auth/session refreshes.
      if (!adminWasAlreadyOpen) openAdminPortal();
    }
  }
}
async function loadPublicContent() {
  const [projects, notices, events, services, contacts, villageLife, contractorUpdates] = await Promise.all([
    supabase.from('development_projects').select('*').eq('published', true).order('updated_at',{ascending:false}),
    supabase.from('public_notices').select('*').eq('published', true).or('starts_at.is.null,starts_at.lte.'+new Date().toISOString()).or('expires_at.is.null,expires_at.gte.'+new Date().toISOString()).order('created_at',{ascending:false}),
    supabase.from('village_events').select('*').eq('published', true).order('starts_at',{ascending:true}),
    supabase.from('public_services').select('*').eq('published', true).order('service_name'),
    supabase.from('emergency_contacts').select('*').eq('published', true).order('display_order'),
    supabase.from('village_life_content').select('id,section,title,title_te,description,description_te,data_label,data_value,location,image_url,source_url,is_historical,published,display_order,updated_at').eq('published', true).order('display_order').order('updated_at',{ascending:false}),
    supabase.from('project_contractor_updates').select('id,project_id,title,details,progress_percent,evidence_url,created_at').eq('published',true).eq('status','approved').order('created_at',{ascending:false}).limit(500)
  ]);
  const live={projects,notices,events,services,contacts,villageLife,contractorUpdates};
  let cached={};
  try{cached=JSON.parse(localStorage.getItem('chowduvada-public-cache-v1')||'{}');}catch{}
  const resolved={};
  for(const [key,result] of Object.entries(live)){
    if(result?.error) resolved[key]=Array.isArray(cached[key])?cached[key]:[];
    else {resolved[key]=result?.data||[];cached[key]=resolved[key];}
  }
  try{localStorage.setItem('chowduvada-public-cache-v1',JSON.stringify(cached));}catch(error){console.info('Offline cache storage is full or unavailable:',error);}
  renderProjects(resolved.projects,resolved.contractorUpdates);
  renderNotices(resolved.notices);
  window.chowduvadaEvents=resolved.events;\n  await renderEvents(resolved.events);
  renderServices(resolved.services);
  renderEmergencyContacts(resolved.contacts);
  renderVillageLife(resolved.villageLife);
  const hasNetworkError=Object.values(live).some(result=>result?.error);
  const offline=$('#offlineBanner');if(offline)offline.hidden=!hasNetworkError;
}
const villageLifeSections = {
  profile:['Village profile','గ్రామ ప్రొఫైల్'], temple:['Temples','దేవాలయాలు'],
  tradition:['Traditions','సంప్రదాయాలు'], festival:['Festivals','పండుగలు'],
  place:['Places','ప్రదేశాలు'], gallery:['Gallery','చిత్రాలు'], useful_info:['Useful information','ఉపయోగకరమైన సమాచారం']
};
function safeExternalUrl(value) {
  const url=String(value||'').trim();
  return url.startsWith('https://') || url.startsWith('http://') ? url : '';
}
function renderVillageLife(rows) {
  const profile=(rows||[]).filter(item=>item.section==='profile');
  const stories=(rows||[]).filter(item=>item.section!=='profile');
  const stats=$('#villageProfileStats');
  const details=$('#villageProfileDetails');
  const publicRoot=$('#villageLifePublic');
  if(stats) stats.innerHTML=profile.length ? profile.map(item=>{
    const label=currentLanguage()==='te'?(item.title_te||item.data_label||item.title):(item.data_label||item.title);
    const value=item.data_value || item.title;
    const historical=item.is_historical ? '<span class="village-history-tag">'+(currentLanguage()==='te'?'చారిత్రక సమాచారం':'Historical data')+'</span>' : '';
    const source=safeExternalUrl(item.source_url);
    return '<article><small>'+esc(label)+'</small><b>'+esc(value)+'</b><span>'+esc(currentLanguage()==='te'?(item.description_te||item.description||''):(item.description||item.description_te||''))+'</span>'+historical+(source?'<a href="'+esc(source)+'" target="_blank" rel="noopener">Source ↗</a>':'')+'</article>';
  }).join('') : '<div class="empty-state">Village profile information will appear after an authorised admin publishes it.</div>';
  if(details) details.innerHTML='';
  if(publicRoot) {
    if(!stories.length) { publicRoot.innerHTML='<div class="empty-state">Temples, traditions, festivals, places, gallery and useful village information will appear here when published by the village team.</div>'; return; }
    const groups=[...new Set(stories.map(item=>item.section))];
    publicRoot.innerHTML=groups.map(section=>{
      const items=stories.filter(item=>item.section===section);
      const heading=(villageLifeSections[section]||[section,section])[currentLanguage()==='te'?1:0];
      return '<section class="village-life-group"><div class="village-life-group-head"><span>'+esc(heading)+'</span><small>'+items.length+'</small></div><div class="village-life-cards">'+items.map(item=>{
        const title=currentLanguage()==='te'?(item.title_te||item.title):item.title;
        const description=currentLanguage()==='te'?(item.description_te||item.description):(item.description||item.description_te);
        const imageUrl=safeExternalUrl(item.image_url),source=safeExternalUrl(item.source_url);
        return '<article class="village-life-card">'+(imageUrl?'<img loading="lazy" src="'+esc(imageUrl)+'" alt="'+esc(title)+'">':'')+'<div><h3>'+esc(title)+'</h3>'+(description?'<p>'+esc(description)+'</p>':'')+(item.location?'<small>⌖ '+esc(item.location)+'</small>':'')+(source?'<a href="'+esc(source)+'" target="_blank" rel="noopener">Reference ↗</a>':'')+'<small>Updated '+esc(fmtDate(item.updated_at))+'</small></div></article>';
      }).join('')+'</div></section>';
    }).join('');
  }
}
async function loadAdminVillageLife() {
  if(!isAdmin) return;
  let data;
  try {
    const result=await supabase.from('village_life_content').select('*').order('section').order('display_order').order('updated_at',{ascending:false});
    if(result.error) throw result.error;
    data=result.data||[];
  } catch(error) {
    feedback('#adminVillageLifeFeedback','Could not load village life content: '+error.message,true);
    showEmpty('#adminVillageLifeList','Village Life records could not be loaded. Check administrator permissions and refresh. '+error.message);
    return;
  }
  const root=$('#adminVillageLifeList');
  if(!root) return;
  root.innerHTML=(data||[]).length ? data.map(item=>{
    const section=(villageLifeSections[item.section]||[item.section,item.section])[0];
    return '<article class="village-admin-item"><div><small>'+esc(section)+' · '+(item.published?'Published':'Draft')+'</small><h4>'+esc(item.title)+'</h4><p>'+esc(item.data_label?item.data_label+': '+(item.data_value||''):item.description||'')+'</p></div><div class="village-admin-actions"><button type="button" data-village-action="edit" data-id="'+esc(item.id)+'">Edit</button><button type="button" data-village-action="toggle" data-id="'+esc(item.id)+'">'+(item.published?'Unpublish':'Publish')+'</button><button type="button" data-village-action="delete" data-id="'+esc(item.id)+'">Delete</button></div></article>';
  }).join('') : '<div class="empty-state">No village life entries yet. Add the first verified item above.</div>';
  root.dataset.loaded='true';
}
function renderProjects(rows, contractorUpdates=[]) {
  const root=$('#developmentList'),summary=$('#developmentProgressSummary');
  const counts={planned:0,approved:0,in_progress:0,completed:0,on_hold:0};
  (rows||[]).forEach(item=>{if(Object.hasOwn(counts,item.status))counts[item.status]++;});
  if(summary)summary.innerHTML=[['Published works',(rows||[]).length],['In progress',counts.in_progress],['Completed',counts.completed],['On hold',counts.on_hold]].map(([label,value])=>'<article class="development-metric"><small>'+esc(label)+'</small><b>'+value+'</b></article>').join('');
  if(!rows?.length)return showEmpty('#developmentList',currentLanguage()==='te'?'ఇంకా నిర్ధారించిన అభివృద్ధి పనులు ప్రచురించలేదు.':'No development projects have been published yet. Verified updates will appear here.');
  const budgetRows=(rows||[]).filter(item=>item.status!=='completed'&&item.budget_amount!==null&&item.budget_amount!==undefined);
  const budgetTable='<section class="project-budget-register"><div class="project-budget-heading"><div><span class="section-kicker">PROJECT FINANCES</span><h3>Current project budgets</h3></div><span>'+budgetRows.length+' active projects</span></div>'+(budgetRows.length?'<div class="project-budget-table-wrap"><table class="project-budget-table"><thead><tr><th>Project name</th><th>Status</th><th>Current budget</th></tr></thead><tbody>'+budgetRows.map(item=>'<tr><td><b>'+esc(item.title)+'</b></td><td><span class="project-status '+esc(item.status)+'">'+esc(item.status.replaceAll('_',' '))+'</span></td><td class="project-budget-amount">₹'+esc(Number(item.budget_amount).toLocaleString('en-IN',{maximumFractionDigits:2}))+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty-state">No active project budgets have been published.</div>')+'</section>';
  root.innerHTML=budgetTable+rows.map(item=>{
    const status=item.status.replaceAll('_',' ');
    const photoGroup=(label,paths)=>(paths||[]).map(path=>{const {data}=supabase.storage.from('village-gallery').getPublicUrl(path);return '<figure class="project-photo"><img loading="lazy" src="'+esc(data.publicUrl)+'" alt="'+esc(label)+' for '+esc(item.title)+'"><figcaption>'+esc(label)+'</figcaption></figure>';}).join('');
    const photos=photoGroup('Before',item.before_photos)+photoGroup('Progress',item.progress_photos)+photoGroup('After',item.after_photos);
    const stages=[['planned','Planned'],['approved','Approved'],['in_progress','In progress'],['completed','Completed']];
    const stageIndex=item.status==='on_hold'?2:stages.findIndex(([key])=>key===item.status);
    const timeline='<ol class="project-stage-track">'+stages.map(([key,label],index)=>'<li class="'+(index<=stageIndex?'is-reached':'')+'"><span></span>'+label+'</li>').join('')+'</ol>';
    const verified=item.verified_at?'<p class="project-verified">Verified update · '+esc(fmtDate(item.verified_at))+'</p>':'';
    const tenderButton=item.tender_open&&item.status!=='completed'&&item.budget_amount&&(!item.tender_deadline||new Date(item.tender_deadline).getTime()>Date.now())?'<button type="button" class="civic-btn civic-open-project-tender" data-civic-project-tender="'+esc(item.id)+'">Submit contractor tender ↗</button>':'';
    const awardInfo=item.awarded_contractor_name?'<p class="project-verified"><b>Contract awarded to:</b> '+esc(item.awarded_contractor_name)+' · '+(item.awarded_amount?'₹'+Number(item.awarded_amount).toLocaleString('en-IN'):'Amount not recorded')+'</p>':'';
    const contractorProgress=(contractorUpdates||[]).filter(update=>update.project_id===item.id);
    const progressHtml=contractorProgress.map(update=>'<div class="project-contractor-update"><b>'+esc(update.title)+'</b><p>'+esc(update.details)+'</p><small>Contractor progress · '+Number(update.progress_percent)+'% · '+esc(fmtDate(update.created_at))+'</small>'+(update.evidence_url?'<p><a href="'+esc(safeExternalUrl(update.evidence_url))+'" target="_blank" rel="noopener">View evidence ↗</a></p>':'')+'</div>').join('');
    const dates=[item.start_date?'Started '+fmtDate(item.start_date):'',item.expected_completion?'Expected '+fmtDate(item.expected_completion):'',item.completed_date?'Completed '+fmtDate(item.completed_date):''].filter(Boolean).join(' · ');
    return '<article class="data-card project-progress-card"><div class="row-meta"><span class="data-meta">'+esc(categoryName(item.category))+'</span><span class="project-status '+esc(item.status)+'">'+esc(status)+'</span></div><h3>'+esc(item.title)+'</h3><p>'+esc(item.description||'')+'</p><div class="data-meta">'+esc(item.area||'Chowduvada')+(dates?' · '+esc(dates):'')+'</div>'+timeline+verified+(item.status!=='completed'&&item.budget_amount?'<p class="project-current-budget"><b>Current project budget: ₹'+esc(Number(item.budget_amount).toLocaleString('en-IN'))+'</b>'+(item.funding_source?' · '+esc(item.funding_source):'')+'</p>':'')+awardInfo+tenderButton+(progressHtml?'<section class="project-contractor-updates"><h4>Contractor progress updates</h4>'+progressHtml+'</section>':'')+(photos?'<div class="project-photos">'+photos+'</div>':'')+'</article>';
  }).join('');
}
function renderNotices(rows) {
  const root = $('#updates');
  const container = $('.notice-live-list', root);
  if (!container) return;
  if (!rows.length) return showEmpty('.notice-live-list','Verified announcements and public notices will appear here.');
  $('.update-card',root)?.classList.add('hidden');
  container.innerHTML = rows.map(n=>'<article class="data-card"><div class="data-meta">'+esc(n.notice_type.toUpperCase())+' · '+esc(fmtDate(n.created_at))+'</div><h3>'+esc(n.title)+'</h3><p>'+esc(n.body)+'</p></article>').join('');
}
async function renderEvents(rows) {
  const root = $('#events');
  const container = $('.event-live-list', root);
  if (!container) return;
  if (!rows.length) return showEmpty('.event-live-list','Confirmed community events will appear here.');
  $('.event-empty',root)?.classList.add('hidden');
  let registrations=[];
  if(currentUser){
    const {data,error}=await supabase.from('event_registrations').select('event_id,attendee_count,status').eq('user_id',currentUser.id).eq('status','registered');
    if(!error)registrations=data||[];
  }
  const registered=new Map(registrations.map(item=>[item.event_id,item]));
  container.innerHTML = rows.map(e=>{
    const start=new Date(e.starts_at),ended=Number.isFinite(start.getTime())&&start<=new Date();
    const mine=registered.get(e.id);
    const action=ended
      ? '<span class="event-registration-status">Registration closed</span>'
      : mine
        ? '<span class="event-registration-status is-registered">✓ Registered · '+esc(mine.attendee_count)+' attendee(s)</span><button type="button" class="text-btn event-registration-cancel" data-event-cancel="'+esc(e.id)+'">Cancel registration</button>'
        : '<button type="button" class="primary-btn event-register-btn" data-event-register="'+esc(e.id)+'">'+(currentUser?'Register for this event':'Sign in to register')+' ↗</button>';
    return '<article class="data-card event-card" data-event-card="'+esc(e.id)+'"><div class="data-meta">'+esc(fmtDate(e.starts_at))+(e.venue?' · '+esc(e.venue):'')+'</div><h3>'+esc(e.title)+'</h3><p>'+esc(e.description||'')+'</p><div class="event-registration-actions">'+action+'</div><div class="event-registration-form-wrap" data-event-form="'+esc(e.id)+'"></div></article>';
  }).join('');
}
async function openEventRegistration(eventId){
  if(!currentUser){feedback('#signInFeedback','Please sign in or create a resident account before registering for an event.');location.hash='#account';return;}
  const event=(window.chowduvadaEvents||[]).find(item=>item.id===eventId);
  if(!event)return;
  if(new Date(event.starts_at)<=new Date())return;
  const host=$('[data-event-form="'+CSS.escape(eventId)+'"]');if(!host)return;
  host.innerHTML='<form class="event-registration-form" data-event-registration-form="'+esc(eventId)+'"><label>Number of attendees<input name="attendee_count" type="number" min="1" max="20" value="1" required></label><label>Note (optional)<textarea name="note" maxlength="500" rows="2" placeholder="Any details for the organiser"></textarea></label><div class="event-registration-form-actions"><button type="submit" class="primary-btn">Confirm registration</button><button type="button" class="text-btn" data-event-form-close="'+esc(eventId)+'">Cancel</button></div><p class="form-feedback" role="status"></p></form>';
}
async function submitEventRegistration(form){
  if(!currentUser)return;
  const eventId=form.dataset.eventRegistrationForm;
  const attendeeCount=Number(form.elements.attendee_count.value);
  if(!Number.isInteger(attendeeCount)||attendeeCount<1||attendeeCount>20)return feedback('.form-feedback','Enter between 1 and 20 attendees.',true);
  const submit=$('button[type="submit"]',form);submit.disabled=true;
  const {data:existing,error:lookupError}=await supabase.from('event_registrations').select('id').eq('event_id',eventId).eq('user_id',currentUser.id).eq('status','registered').maybeSingle();
  if(lookupError){submit.disabled=false;const status=$('.form-feedback',form);if(status){status.textContent='Could not check your registration. Please try again.';status.classList.add('error');}return;}
  if(existing){submit.disabled=false;await loadPublicContent();return;}
  const {error}=await supabase.from('event_registrations').insert({event_id:eventId,user_id:currentUser.id,attendee_count:attendeeCount,note:form.elements.note.value.trim()||null,status:'registered'});
  if(error){submit.disabled=false;const status=$('.form-feedback',form);if(status){status.textContent=error.message||'Registration could not be saved. Please try again.';status.classList.add('error');}return;}
  {const status=$('.form-feedback',form);if(status)status.textContent='You are registered for this event.';}
  await loadPublicContent();
  await loadResidentDashboard();
}
async function cancelEventRegistration(eventId){
  if(!currentUser)return;
  const {error}=await supabase.from('event_registrations').update({status:'cancelled'}).eq('event_id',eventId).eq('user_id',currentUser.id).eq('status','registered');
  if(error){feedback('#eventRegistrationFeedback',error.message,true);return;}
  await loadPublicContent();await loadResidentDashboard();
}
function renderServices(rows) {
  if (!rows.length) return showEmpty('#servicesList',currentLanguage()==='te'?'నిర్ధారించిన సేవల వివరాలు త్వరలో ఇక్కడ కనిపిస్తాయి.':'Verified service information will be published here.');
  $('#servicesList').innerHTML = rows.map(s=>'<article class="data-card"><h3>'+esc(s.service_name)+'</h3><p>'+esc(s.description||'')+'</p>'+(s.department?'<div class="data-meta">'+esc(s.department)+'</div>':'')+(s.eligibility?'<p><b>'+(currentLanguage()==='te'?'అర్హత: ':'Eligibility: ')+'</b>'+esc(s.eligibility)+'</p>':'')+(s.required_documents?.length?'<p><b>'+(currentLanguage()==='te'?'అవసరమైన పత్రాలు: ':'Required documents: ')+'</b>'+esc(s.required_documents.join(', '))+'</p>':'')+(s.office_address?'<p>'+esc(s.office_address)+'</p>':'')+(s.contact_phone?'<p><a href="tel:'+esc(s.contact_phone)+'">'+esc(s.contact_phone)+'</a></p>':'')+(safeExternalUrl(s.official_url)?'<p><a href="'+esc(safeExternalUrl(s.official_url))+'" target="_blank" rel="noopener">'+(currentLanguage()==='te'?'అధికారిక వెబ్‌సైట్ ↗':'Official website ↗')+'</a></p>':'')+'</article>').join('');
}
function renderEmergencyContacts(rows) {
  const roles=[
    ['Sarpanch','Village development priorities, Gram Sabha matters, and community representation.'],
    ['Panchayat Secretary','Administrative queries, records, official notices, and service coordination.'],
    ['Ward Member','Local issues, ward-level requests, and representation of residents.'],
    ['Village Revenue Officer','Revenue-related guidance and directions to the appropriate official department.'],
    ['Health Contact','Health campaigns, local health services, and outreach information.'],
    ['Sanitation / Water Contact','Water supply, sanitation, drainage, and community-maintenance queries.']
  ];
  const normalise=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
  const root=$('#emergencyList');if(!root)return;
  root.innerHTML=roles.map(([role,description])=>{
    const contact=(rows||[]).find(row=>normalise(row.service_name)===normalise(role)&&row.published);
    const name=contact?.contact_name?.trim();
    const phone=contact?.phone?.trim();
    const tel=phone?phone.replace(/[^+0-9]/g,''):'';
    return '<article class="key-contact-card"><div class="key-contact-icon">☎</div><div class="key-contact-content"><h3>'+esc(role)+'</h3><p>'+esc(description)+'</p><div class="key-contact-person"><span>Name</span><b>'+(name?esc(name):'Pending verification')+'</b></div><div class="key-contact-person"><span>Phone number</span>'+(tel?'<a class="key-contact-call" href="tel:'+esc(tel)+'" aria-label="Call '+esc(role)+' at '+esc(phone)+'">'+esc(phone)+' <span>Call ↗</span></a>':'<b>Pending verification</b>')+'</div></div></article>';
  }).join('');
}
async function loadResidentNotifications(){
  if(!currentUser)return;
  const root=$('#residentNotifications');if(!root)return;
  const {data,error}=await supabase.from('resident_notifications').select('id,complaint_id,title,body,category,read_at,created_at').order('created_at',{ascending:false}).limit(20);
  if(error){root.innerHTML='<div class="empty-state">Notifications are temporarily unavailable.</div>';return;}
  const rows=data||[],unread=rows.filter(row=>!row.read_at).length;
  root.innerHTML='<div class="resident-notification-head"><b>Updates for you</b><span>'+unread+' unread</span></div>'+(rows.length?rows.map(row=>'<article class="resident-notification '+(row.read_at?'is-read':'is-unread')+'"><div><b>'+esc(row.title)+'</b><p>'+esc(row.body)+'</p><small>'+esc(({complaint_update:'Complaint update',community_notice:'Village notice',event_announcement:'Village event'}[row.category]||'Community update'))+' · '+esc(fmtDate(row.created_at))+'</small></div>'+(!row.read_at?'<button type="button" data-notification-read="'+esc(row.id)+'">Mark read</button>':'<span class="read-label">Read</span>')+'</article>').join(''):'<div class="empty-state">No complaint updates yet. New administrator responses will appear here.</div>');
  if(!root.dataset.bound){root.dataset.bound='true';root.addEventListener('click',async event=>{const button=event.target.closest('[data-notification-read]');if(!button)return;button.disabled=true;const {error:markError}=await supabase.from('resident_notifications').update({read_at:new Date().toISOString()}).eq('id',button.dataset.notificationRead);if(markError){button.disabled=false;return;}await loadResidentNotifications();});}
}
const residentComplaintById=new Map();
function downloadComplaintReceipt(id) {
  const complaint=residentComplaintById.get(id);if(!complaint)return;
  const safe=esc,rows=[['Subject',complaint.subject],['Category',categoryName(complaint.category)],['Status',statusName(complaint.status)],['Ward',complaint.ward_number??'Not provided'],['Area',complaint.village_area||'Chowduvada'],['Submitted',fmtDate(complaint.submitted_at)],['Description',complaint.description]];
  const doc='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Complaint receipt '+safe(complaint.tracking_code)+'</title><style>body{font:15px Arial,sans-serif;color:#20382e;margin:32px;line-height:1.6}.receipt{max-width:720px;margin:auto;border:1px solid #d8e2d9;border-radius:16px;padding:28px}.brand{color:#245a48;font-size:12px;letter-spacing:2px}.code{font-size:25px;font-weight:bold;color:#173c32}.row{border-bottom:1px solid #e5e9e3;padding:10px 0}.label{color:#69776d;font-size:12px}.value{font-weight:600}.note{margin-top:24px;color:#647267;font-size:12px}@media print{body{margin:0}.receipt{border:0}}</style><div class="receipt"><div class="brand">CHOWDUVADA DIGITAL SEVA COMMUNITY</div><h1>Complaint submission receipt</h1><div class="code">'+safe(complaint.tracking_code)+'</div>'+rows.map(([label,value])=>'<div class="row"><div class="label">'+safe(label)+'</div><div class="value">'+safe(value??'—')+'</div></div>').join('')+'<p class="note">Keep this receipt and use the tracking ID when contacting the authorised village team. This confirms the portal record, not an official government order or final resolution.</p><button onclick="window.print()">Print / Save as PDF</button></div></html>';
  const url=URL.createObjectURL(new Blob([doc],{type:'text/html;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='Chowduvada-complaint-'+String(complaint.tracking_code||'receipt').replace(/[^a-z0-9_-]/gi,'-')+'.html';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function loadMyComplaints() {
  const [{data,error},{data:ratings}]=await Promise.all([
    supabase.from('complaints').select('id,tracking_code,category,subject,description,village_area,ward_number,status,submitted_at,updated_at').order('submitted_at',{ascending:false}),
    supabase.from('complaint_feedback').select('complaint_id,rating')
  ]);
  if(error)return showEmpty('#myComplaints','Could not load your complaints. Please refresh and try again.');
  if(!data?.length)return showEmpty('#myComplaints',currentLanguage()==='te'?'మీరు ఇంకా ఫిర్యాదు సమర్పించలేదు.':'You have not submitted a complaint yet.');
  residentComplaintById.clear();data.forEach(c=>residentComplaintById.set(c.id,c));
  const summary=$('#myComplaintSummary');if(summary){const openCount=data.filter(c=>!['resolved','closed','rejected'].includes(c.status)).length;const resolvedCount=data.filter(c=>['resolved','closed'].includes(c.status)).length;summary.innerHTML=[['All',data.length],['In progress',openCount],['Resolved',resolvedCount]].map(([label,value])=>'<div class="resident-summary-card"><small>'+label+'</small><b>'+value+'</b></div>').join('');}
  const rated=new Map((ratings||[]).map(row=>[row.complaint_id,row.rating]));
  $('#myComplaints').innerHTML=data.map(c=>{
    const canRate=['resolved','closed'].includes(c.status)&&!rated.has(c.id),rating=rated.get(c.id);
    return '<article class="complaint-item"><div class="row-meta"><span class="data-meta">'+esc(c.tracking_code)+'</span><span class="complaint-status '+esc(c.status)+'">'+esc(statusName(c.status))+'</span></div><h4>'+esc(c.subject)+'</h4><p>'+esc(categoryName(c.category))+' · Ward '+esc(c.ward_number??'—')+' · '+esc(c.village_area||'Chowduvada')+'<br>'+esc(fmtDate(c.submitted_at))+'</p><div class="resident-complaint-actions"><button type="button" data-view-complaint="'+esc(c.id)+'">'+(currentLanguage()==='te'?'పురోగతి చూడండి':'View progress')+' →</button><button type="button" data-download-receipt="'+esc(c.id)+'">Download receipt</button></div><div id="timeline-'+esc(c.id)+'" class="timeline hidden"></div>'+(canRate?'<form class="feedback-rating" data-complaint-feedback="'+esc(c.id)+'"><label>Rate resolution <select name="rating" required><option value="">Choose</option><option value="5">★★★★★ Excellent</option><option value="4">★★★★ Good</option><option value="3">★★★ Average</option><option value="2">★★ Needs improvement</option><option value="1">★ Poor</option></select></label><textarea name="feedback" maxlength="1000" placeholder="Optional feedback"></textarea><button type="submit">Send feedback</button><span class="form-feedback" role="status"></span></form>':rating?'<p class="muted">Your resolution rating: '+esc(rating)+'/5</p>':'')+'</article>';
  }).join('');
  $$('[data-view-complaint]').forEach(button=>button.addEventListener('click',()=>toggleTimeline(button.dataset.viewComplaint)));
  $$('[data-download-receipt]').forEach(button=>button.addEventListener('click',()=>downloadComplaintReceipt(button.dataset.downloadReceipt)));
  $$('[data-complaint-feedback]').forEach(form=>form.addEventListener('submit',async event=>{
    event.preventDefault();const values=Object.fromEntries(new FormData(form).entries());
    const {error:saveError}=await supabase.from('complaint_feedback').insert({complaint_id:form.dataset.complaintFeedback,user_id:currentUser.id,rating:Number(values.rating),feedback:values.feedback.trim()||null});
    if(saveError){const note=form.querySelector('.form-feedback');if(note){note.textContent=saveError.message;note.classList.add('error');}return;}
    const note=form.querySelector('.form-feedback');if(note)note.textContent='Thank you for rating the resolution.';await loadMyComplaints();
  }));
}
async function toggleTimeline(id) {
  const root=$('#timeline-'+id);
  if(!root) return;
  if(!root.classList.contains('hidden')) {root.classList.add('hidden');return;}
  root.classList.remove('hidden');
  root.innerHTML='<div class="timeline-entry">Loading updates…</div>';
  const [{data:updates,error},{data:files}] = await Promise.all([
    supabase.from('complaint_updates').select('status,public_note,created_at').eq('complaint_id',id).order('created_at'),
    supabase.from('complaint_attachments').select('storage_path').eq('complaint_id',id)
  ]);
  if(error) {root.textContent='Could not load updates.';return;}
  const fileLinks=[];
  for(const file of files||[]) {
    const {data}=await supabase.storage.from('complaint-evidence').createSignedUrl(file.storage_path,300);
    if(data?.signedUrl) fileLinks.push('<a class="attachment-link" href="'+esc(data.signedUrl)+'" target="_blank" rel="noopener">View attachment ↗</a>');
  }
  const entries=(updates||[]).map(u=>'<div class="timeline-entry"><b>'+esc(statusName(u.status))+' · '+esc(fmtDate(u.created_at))+'</b>'+esc(u.public_note)+'</div>').join('');
  root.innerHTML=(entries||'<div class="timeline-entry">Your complaint has been received. The status will update when reviewed.</div>')+fileLinks.join('');
}
async function submitComplaint(event) {
  event.preventDefault();
  if(!currentUser) return feedback('#complaintFeedback','Please sign in first.',true);
  const form=event.currentTarget;
  const values=Object.fromEntries(new FormData(form).entries());
  const file=values.evidence;
  if(file && file.size>10*1024*1024) return feedback('#complaintFeedback','File is larger than 10 MB.',true);
  const wardNumber=Number(values.ward_number);
  if(!Number.isInteger(wardNumber)||wardNumber<1||wardNumber>26) return feedback('#complaintFeedback','Please select a valid ward number (1–26).',true);
  const payload={
    user_id:currentUser.id,ward_number:wardNumber,category:values.category,subject:values.subject.trim(),description:values.description.trim(),
    village_area:values.village_area.trim()||null,landmark:values.landmark.trim()||null,
    contact_name:values.contact_name.trim()||null,contact_phone:values.contact_phone.trim()||null
  };
  const button=$('button[type="submit"]',form);button.disabled=true;
  feedback('#complaintFeedback','Submitting your complaint securely…');
  const {data:complaint,error}=await supabase.from('complaints').insert(payload).select('id,tracking_code').single();
  if(error){feedback('#complaintFeedback',error.message,true);button.disabled=false;return;}
  let evidenceMessage='';
  if(file && file.size>0) {
    const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
    const path=currentUser.id+'/'+complaint.id+'/'+Date.now()+'-'+safeName;
    const {error:uploadError}=await supabase.storage.from('complaint-evidence').upload(path,file,{contentType:file.type,upsert:false});
    if(uploadError) evidenceMessage=' Complaint saved, but attachment upload failed: '+uploadError.message;
    else {
      const {error:attachError}=await supabase.from('complaint_attachments').insert({complaint_id:complaint.id,storage_path:path,uploaded_by:currentUser.id});
      if(attachError) evidenceMessage=' Complaint saved, but attachment record could not be added.';
    }
  }
  const {data:initialUpdate,error:updateError}=await supabase.from('complaint_updates').insert({complaint_id:complaint.id,actor_id:currentUser.id,status:'submitted',public_note:'Your complaint has been received and is waiting for review.'}).select('id').single();
  let emailMessage='';
  if(updateError){
    emailMessage=' Request saved, but its initial history entry could not be created. Please contact the administrator with your tracking ID.';
  }else{
    const {data:mailResult,error:mailError}=await supabase.functions.invoke('notify-complaint-update',{body:{complaint_id:complaint.id,update_id:initialUpdate.id}});
    if(mailError||!mailResult?.sent){
      emailMessage=' Email confirmation could not be sent right now; your request is saved and its tracking ID is '+complaint.tracking_code+'.';
    }else{
      emailMessage=' A confirmation email with your request details has been sent to '+(currentUser.email||'your registered email')+'.';
    }
  }
  feedback('#complaintFeedback','Complaint submitted successfully. Your tracking ID is '+complaint.tracking_code+'.'+evidenceMessage+emailMessage,Boolean(updateError));
  form.reset();
  button.disabled=false;
  await loadMyComplaints();
}
async function loadSuggestions() {
  const {data,error}=await supabase.from('community_suggestions').select('id,subject,status,admin_response,created_at').order('created_at',{ascending:false});
  const root=$('#suggestionHistory');
  if(!root) return;
  if(error||!data?.length) return showEmpty('#suggestionHistory','Your submitted ideas and review status will appear here.');
  root.innerHTML=data.map(s=>'<article class="complaint-item"><div class="row-meta"><h4>'+esc(s.subject)+'</h4><span class="complaint-status">'+esc(s.status)+'</span></div><p>'+esc(s.admin_response||'Awaiting review')+'</p></article>').join('');
}
async function submitSuggestion(event) {
  event.preventDefault();
  if(!currentUser)return;
  const values=Object.fromEntries(new FormData(event.currentTarget).entries());
  const {data,error}=await supabase.from('community_suggestions').insert({user_id:currentUser.id,subject:values.subject.trim(),suggestion:values.suggestion.trim(),area:values.area.trim()||null}).select('id').single();
  let message=error?error.message:'Thank you. Your suggestion has been submitted.';
  if(!error){const {data:mail}=await supabase.functions.invoke('notify-service-request',{body:{entity_type:'suggestion',record_id:data.id,event_key:'submitted'}});if(!mail?.sent)message+=' Email confirmation is currently unavailable; your suggestion is saved.';else message+=' A confirmation email was sent to your registered email.';}
  feedback('#suggestionFeedback',message,Boolean(error));
  if(!error){event.currentTarget.reset();await loadSuggestions();}
}
async function loadAdminAudit() {
  if(!isAdmin)return;
  const root=$('#adminAuditRecords');if(!root)return;
  const {data,error}=await supabase.from('admin_audit_log').select('id,actor_id,table_name,record_id,action,changed_fields,created_at').order('created_at',{ascending:false}).limit(100);
  if(error){root.innerHTML='<div class="empty-state">'+esc(error.message)+'</div>';return;}
  if(!data?.length){root.innerHTML='<div class="empty-state">No administrator changes have been recorded yet.</div>';return;}
  root.innerHTML=data.map(row=>'<article class="admin-record"><div class="admin-record-main"><div class="admin-record-meta"><span>'+esc(row.action)+'</span><span>'+esc(row.table_name)+'</span></div><h4>'+esc(row.record_id||'Record')+'</h4><p>Changed fields: '+esc((row.changed_fields||[]).join(', ')||'—')+'</p><div class="admin-audit-meta"><span>Admin ID: '+esc(row.actor_id||'Unknown')+'</span><span>'+esc(fmtDate(row.created_at))+'</span></div></div></article>').join('');
}
async function fetchAllAdminRows(table, orderColumn='created_at') {
  const rows=[],pageSize=1000;
  for(let from=0;from<100000;from+=pageSize){
    const {data,error}=await supabase.from(table).select('*').order(orderColumn,{ascending:false}).range(from,from+pageSize-1);
    if(error)throw error;
    rows.push(...(data||[]));
    if(!data||data.length<pageSize)break;
  }
  return rows;
}
async function loadAdminMetrics() {
  const cutoff=new Date(Date.now()-7*86400000).toISOString();
  const [all,open,resolved,projects,urgent,overdue,ratings]=await Promise.all([
    supabase.from('complaints').select('id',{count:'exact',head:true}),
    supabase.from('complaints').select('id',{count:'exact',head:true}).in('status',['submitted','under_review','in_progress','waiting_for_resident']),
    supabase.from('complaints').select('id',{count:'exact',head:true}).eq('status','resolved'),
    supabase.from('development_projects').select('id',{count:'exact',head:true}),
    supabase.from('complaints').select('id',{count:'exact',head:true}).eq('priority','urgent').not('status','in','(resolved,closed,rejected)'),
    supabase.from('complaints').select('id',{count:'exact',head:true}).lt('submitted_at',cutoff).not('status','in','(resolved,closed,rejected)'),
    supabase.from('complaint_feedback').select('rating').limit(1000)
  ]);
  const ratingRows=ratings.data||[],average=ratingRows.length?(ratingRows.reduce((sum,row)=>sum+Number(row.rating||0),0)/ratingRows.length).toFixed(1)+'/5':'—';
  const values=[[currentLanguage()==='te'?'మొత్తం ఫిర్యాదులు':'Total complaints',all.count??'—'],[currentLanguage()==='te'?'పరిష్కారం కావాల్సినవి':'Open complaints',open.count??'—'],[currentLanguage()==='te'?'పరిష్కరించినవి':'Resolved',resolved.count??'—'],[currentLanguage()==='te'?'అభివృద్ధి పనులు':'Projects',projects.count??'—'],['Urgent open cases',urgent.count??'—'],['Pending over 7 days',overdue.count??'—'],['Resident resolution rating',average]];
  const metrics=$('#adminMetrics');if(metrics)metrics.innerHTML=values.map(([label,value])=>'<div class="metric-card"><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>').join('');
  const distribution=$('#adminRatingBreakdown');
  if(distribution){const counts=[1,2,3,4,5].map(star=>ratingRows.filter(row=>Number(row.rating)===star).length),total=ratingRows.length;distribution.innerHTML='<h4>Resident feedback breakdown <small>'+total+' ratings</small></h4>'+counts.map((count,index)=>{const star=index+1,pct=total?Math.round(count/total*100):0;return '<div class="rating-bar-row"><span>'+star+' ★</span><div class="rating-bar-track"><i style="width:'+pct+'%"></i></div><b>'+count+'</b></div>';}).join('')+(ratings.error?'<p class="muted">Feedback analytics could not be loaded.</p>':'');}
}
async function loadAdminProjects() {
  let data;
  try{data=await fetchAllAdminRows('development_projects');}
  catch(error){showEmpty('#adminProjectRecords','Could not load projects: '+error.message);showEmpty('#adminProjects','Could not load projects: '+error.message);return;}
  if(!data.length){showEmpty('#adminProjectRecords','No projects have been added yet.');showEmpty('#adminProjects','No projects have been added yet.');return;}
  const html=data.map(p=>'<form class="admin-record admin-project-record" data-project-update="'+esc(p.id)+'"><div class="admin-record-main"><div class="admin-record-meta"><span>'+esc((p.category||'work').replaceAll('_',' '))+'</span><span class="admin-publish-state '+(p.published?'is-published':'is-draft')+'">'+(p.published?'Published':'Draft')+'</span></div><h4>'+esc(p.title)+'</h4><p>'+esc(p.area||'Village-wide')+'</p>'+(p.status!=='completed'?'<p class="project-current-budget"><b>Current project budget: '+(p.budget_amount?'₹'+Number(p.budget_amount).toLocaleString('en-IN'):'Not entered')+'</b></p>':'')+'<small>Added '+esc(fmtDate(p.created_at))+'</small></div><div class="project-edit-grid"><label>Work status<select name="status">'+['planned','approved','in_progress','completed','on_hold'].map(s=>'<option value="'+s+'" '+(p.status===s?'selected':'')+'>'+esc(s.replaceAll('_',' '))+'</option>').join('')+'</select></label><label>Expected completion<input name="expected_completion" type="date" value="'+esc(p.expected_completion||'')+'"></label><label>Completed date<input name="completed_date" type="date" value="'+esc(p.completed_date||'')+'"></label></div><label class="check-label"><input type="checkbox" name="published" '+(p.published?'checked':'')+'> Publicly published</label><label class="check-label"><input type="checkbox" name="tender_open" '+(p.tender_open?'checked':'')+'> Open contractor tendering</label><label>Tender deadline<input name="tender_deadline" type="datetime-local" value="'+esc(p.tender_deadline?new Date(p.tender_deadline).toISOString().slice(0,16):'')+'"></label>'+(p.awarded_contractor_name?'<p class="project-current-budget"><b>Contract awarded:</b> '+esc(p.awarded_contractor_name)+' · '+(p.awarded_amount?'₹'+Number(p.awarded_amount).toLocaleString('en-IN'):'Amount not recorded')+'</p>':'')+'<div class="admin-record-actions"><button type="submit">Save changes</button><button type="button" data-project-edit="'+esc(p.id)+'">Edit details</button><button type="button" class="danger-action" data-project-delete="'+esc(p.id)+'">Delete project</button></div><p class="form-feedback"></p></form>').join('');
  ['#adminProjectRecords','#adminProjects'].forEach(selector=>{const root=$(selector);if(root)root.innerHTML=html;});
  ['#adminProjectRecords','#adminProjects'].forEach(selector=>{const root=$(selector);if(!root)return;root.onclick=async event=>{const edit=event.target.closest('[data-project-edit]');if(edit&&isAdmin){const {data,error}=await supabase.from('development_projects').select('*').eq('id',edit.dataset.projectEdit).single();if(error||!data){feedback('#adminProjectFeedback',error?.message||'Project not found.',true);return;}const form=$('#adminProjectForm');form.reset();for(const [key,value] of Object.entries(data)){const field=form.elements[key];if(!field)continue;if(field.type==='checkbox')field.checked=Boolean(value);else if(field.type==='datetime-local')field.value=value?new Date(value).toISOString().slice(0,16):'';else if(field.type!=='file')field.value=value??'';}form.dataset.photoPaths=JSON.stringify({before_photos:data.before_photos||[],progress_photos:data.progress_photos||[],after_photos:data.after_photos||[]});$('[data-admin-tab="publish-project"]').click();feedback('#adminProjectFeedback','Editing project: '+data.title+'. Save the form to update it.');form.scrollIntoView({behavior:'smooth',block:'start'});return;}const button=event.target.closest('[data-project-delete]');if(!button||!isAdmin)return;if(!window.confirm('Permanently delete this development project?'))return;button.disabled=true;const {error}=await supabase.from('development_projects').delete().eq('id',button.dataset.projectDelete);if(error){feedback('#adminProjectFeedback',error.message,true);button.disabled=false;return;}feedback('#adminProjectFeedback','Project deleted.');await loadAdminProjects();await loadPublicContent();await loadAdminMetrics();};});
  $$('[data-project-update]').forEach(form=>form.addEventListener('submit',async event=>{
    event.preventDefault();const v=Object.fromEntries(new FormData(form).entries());
    const published=form.elements.published.checked;
    const payload={status:v.status,expected_completion:v.expected_completion||null,completed_date:v.completed_date||null,published,tender_open:form.elements.tender_open.checked&&v.status!=='completed',tender_deadline:v.tender_deadline?new Date(v.tender_deadline).toISOString():null,verified_by:published?currentUser.id:null,verified_at:published?new Date().toISOString():null};
    if(v.status==='completed'&&!payload.completed_date)payload.completed_date=new Date().toISOString().slice(0,10);
    const {data:savedRow,error:updateError}=await supabase.from('development_projects').update(payload).eq('id',form.dataset.projectUpdate).select('id').single();
    const target=$('.form-feedback',form);
    if(updateError||!savedRow){target.textContent=updateError?.message||'No project row was updated. Refresh and check administrator permissions.';target.classList.add('error');}
    else {target.textContent='Project updated and verified.';await loadAdminProjects();await loadPublicContent();await loadAdminMetrics();}
  }));
}
async function loadAdminSuggestions() {
  let data;
  try{data=await fetchAllAdminRows('community_suggestions');}
  catch(error){return showEmpty('#adminSuggestions','Could not load suggestions: '+error.message);}
  if(!data.length)return showEmpty('#adminSuggestions','No community suggestions have been submitted yet.');
  $('#adminSuggestions').innerHTML=data.map(s=>'<article class="complaint-item"><div class="row-meta"><span class="data-meta">'+esc(fmtDate(s.created_at))+'</span><span class="complaint-status">'+esc(s.status)+'</span></div><h4>'+esc(s.subject)+'</h4><p>'+esc(s.suggestion)+'<br>'+esc(s.area||'Area not specified')+'</p><form class="admin-complaint-actions" data-suggestion-update="'+esc(s.id)+'"><select name="status"><option value="received" '+(s.status==='received'?'selected':'')+'>Received</option><option value="reviewing" '+(s.status==='reviewing'?'selected':'')+'>Reviewing</option><option value="accepted" '+(s.status==='accepted'?'selected':'')+'>Accepted</option><option value="declined" '+(s.status==='declined'?'selected':'')+'>Declined</option><option value="implemented" '+(s.status==='implemented'?'selected':'')+'>Implemented</option></select><textarea name="admin_response" rows="2" placeholder="Response for resident">'+esc(s.admin_response||'')+'</textarea><button type="submit">Save review</button><button type="button" class="danger-action" data-suggestion-delete="'+esc(s.id)+'">Delete</button><p class="form-feedback"></p></form></article>').join('');
  $('#adminSuggestions').onclick=async event=>{const button=event.target.closest('[data-suggestion-delete]');if(!button||!isAdmin)return;if(!window.confirm('Permanently delete this community suggestion?'))return;button.disabled=true;const {error}=await supabase.from('community_suggestions').delete().eq('id',button.dataset.suggestionDelete);if(error){feedback('#adminSuggestions',error.message,true);button.disabled=false;return;}await loadAdminSuggestions();await loadSuggestions();};
  $$('[data-suggestion-update]').forEach(form=>form.addEventListener('submit',async event=>{
    event.preventDefault();const v=Object.fromEntries(new FormData(form).entries());
    const {error:updateError}=await supabase.from('community_suggestions').update({status:v.status,admin_response:v.admin_response.trim()||null}).eq('id',form.dataset.suggestionUpdate);
    const target=$('.form-feedback',form);
    if(updateError){target.textContent=updateError.message;target.classList.add('error');}
    else {const {data:mail}=await supabase.functions.invoke('notify-service-request',{body:{entity_type:'suggestion',record_id:form.dataset.suggestionUpdate,event_key:'updated_'+v.status}});target.textContent=mail?.sent?'Suggestion review saved. Resident email sent.':'Suggestion review saved. Resident email is currently unavailable.';await loadAdminSuggestions();await loadSuggestions();}
  }));
}
let adminComplaintRows = [];
function renderAdminComplaints() {
  const root=$('#adminComplaints');if(!root)return;
  const statusFilter=$('#adminComplaintStatusFilter')?.value||'all';
  const priorityFilter=$('#adminComplaintPriorityFilter')?.value||'all';
  const wardFilter=$('#adminComplaintWardFilter')?.value||'all';
  const categoryFilter=$('#adminComplaintCategoryFilter')?.value||'all';
  const term=($('#adminComplaintSearch')?.value||'').trim().toLocaleLowerCase();
  const filtered=adminComplaintRows.filter(c=>
    (statusFilter==='all'||c.status===statusFilter)&&
    (priorityFilter==='all'||(c.priority||'normal')===priorityFilter)&&
    (wardFilter==='all'||String(c.ward_number||'')===wardFilter)&&
    (categoryFilter==='all'||c.category===categoryFilter)&&
    (!term||[c.tracking_code,c.subject,c.description,c.category,c.village_area,c.contact_name].some(v=>String(v||'').toLocaleLowerCase().includes(term)))
  );
  const count=$('#adminComplaintCount');if(count)count.textContent=filtered.length+' of '+adminComplaintRows.length+' complaints';
  const stats=$('#adminComplaintStats');if(stats){const open=adminComplaintRows.filter(c=>!['resolved','closed','rejected'].includes(c.status));const urgent=open.filter(c=>c.priority==='urgent').length;const overdue=open.filter(c=>Math.floor((Date.now()-new Date(c.submitted_at).getTime())/86400000)>=7).length;const resolved=adminComplaintRows.filter(c=>['resolved','closed'].includes(c.status)).length;stats.innerHTML=[['Total cases',adminComplaintRows.length,'All received'],['Needs action',open.length,'Open cases'],['Urgent',urgent,'Priority cases'],['Over 7 days',overdue,'SLA attention'],['Resolved',resolved,'Closed or resolved']].map(([label,value,hint])=>'<article class="complaint-stat"><span>'+esc(label)+'</span><b>'+value+'</b><small>'+esc(hint)+'</small></article>').join('');}
  if(!filtered.length){root.innerHTML='<div class="empty-state">No complaints match these filters.</div>';return;}
  const duplicateOf=new Map();
  adminComplaintRows.forEach(c=>{
    const key=[c.ward_number,c.category,String(c.subject||'').trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')].join('|');
    if(!c.subject)return;
    const match=adminComplaintRows.find(other=>other.id!==c.id&&[other.ward_number,other.category,String(other.subject||'').trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')].join('|')===key);
    if(match)duplicateOf.set(c.id,match.tracking_code);
  });
  root.innerHTML=filtered.map(c=>{
    const ageDays=Math.floor((Date.now()-new Date(c.submitted_at).getTime())/86400000);
    const overdue=!['resolved','closed','rejected'].includes(c.status)&&ageDays>=7;
    return '<article class="complaint-item"><div class="row-meta"><span class="data-meta">'+esc(c.tracking_code)+'</span><span class="complaint-status">'+esc(statusName(c.status))+'</span>'+(overdue?'<span class="complaint-escalation">Needs attention · '+ageDays+' days</span>':'')+(duplicateOf.has(c.id)?'<span class="complaint-escalation">Possible duplicate of '+esc(duplicateOf.get(c.id))+'</span>':'')+'<span class="data-meta">Priority: '+esc(c.priority||'normal')+'</span></div><h4>'+esc(c.subject)+'</h4><p>'+esc(categoryName(c.category))+' · Ward '+esc(c.ward_number??'—')+' · '+esc(c.village_area||'Area not provided')+'<br>'+esc(c.contact_name||'Resident')+(c.contact_phone?' · '+esc(c.contact_phone):'')+'<br>'+esc(c.description)+'</p><form class="admin-complaint-actions" data-admin-update="'+esc(c.id)+'"><select name="status">'+Object.keys(statusNames).map(s=>'<option value="'+s+'" '+(s===c.status?'selected':'')+'>'+esc(statusName(s))+'</option>').join('')+'</select><select name="priority" aria-label="Complaint priority"><option value="low" '+(c.priority==='low'?'selected':'')+'>Low priority</option><option value="normal" '+(!c.priority||c.priority==='normal'?'selected':'')+'>Normal priority</option><option value="high" '+(c.priority==='high'?'selected':'')+'>High priority</option><option value="urgent" '+(c.priority==='urgent'?'selected':'')+'>Urgent priority</option></select><input name="assigned_department" maxlength="100" value="'+esc(c.assigned_department||'')+'" placeholder="Assigned department / కార్యాలయం"><textarea name="public_note" rows="2" required placeholder="Public update visible to the resident"></textarea><button type="submit">Save status update</button><button type="button" class="admin-close-btn" data-admin-complaint-detail="'+esc(c.id)+'">View full history</button><button type="button" class="danger-action" data-complaint-delete="'+esc(c.id)+'">Delete case</button><p class="form-feedback"></p></form><div class="admin-complaint-detail" id="admin-complaint-detail-'+esc(c.id)+'" hidden></div></article>';
  }).join('');
  Array.from(document.querySelectorAll('[data-admin-complaint-detail]')).forEach(button=>button.addEventListener('click',async event=>{const id=event.currentTarget.dataset.adminComplaintDetail;const panel=$('#admin-complaint-detail-'+id);if(!panel)return;if(!panel.hidden){panel.hidden=true;return;}panel.hidden=false;panel.innerHTML='<div class="empty-state">Loading case history…</div>';const {data,error}=await supabase.from('complaint_updates').select('status,public_note,created_at').eq('complaint_id',id).order('created_at',{ascending:true});if(error){panel.textContent='Could not load history: '+error.message;return;}panel.innerHTML='<b>Case history</b>'+((data||[]).map(item=>'<article class="admin-history-entry"><b>'+esc(statusName(item.status))+'</b><small>'+esc(new Date(item.created_at).toLocaleString(currentLanguage()==='te'?'te-IN':'en-IN'))+'</small><p>'+esc(item.public_note||'No public note')+'</p></article>').join('')||'<p>No updates recorded yet.</p>');}));
  Array.from(document.querySelectorAll('[data-complaint-delete]')).forEach(button=>button.addEventListener('click',async event=>{
    const target=event.currentTarget;
    if(!isAdmin)return;
    if(!window.confirm('Permanently delete this complaint and its case record? This cannot be undone.'))return;
    target.disabled=true;
    const message=target.closest('.complaint-item')?.querySelector('.form-feedback');
    if(message){message.textContent='Deleting case…';message.classList.remove('error');}
    const {data:deletedCase,error}=await supabase.from('complaints').delete().eq('id',target.dataset.complaintDelete).select('id').single();
    if(error||!deletedCase){
      target.disabled=false;
      if(message){message.textContent='Delete failed: '+(error?.message||'No case was deleted. Check administrator access and refresh.');message.classList.add('error');}
      return;
    }
    await loadAdminComplaints();
    await loadAdminMetrics();
  }));
  $$('[data-admin-update]').forEach(form=>form.addEventListener('submit',async event=>{
    event.preventDefault();const formEl=event.currentTarget;const v=Object.fromEntries(new FormData(formEl).entries());
    const target=$('.form-feedback',formEl);const submit=$('button[type="submit"]',formEl);submit.disabled=true;
    const {error:priorityError}=await supabase.from('complaints').update({priority:v.priority||'normal',assigned_department:(v.assigned_department||'').trim()||null}).eq('id',formEl.dataset.adminUpdate);
    if(priorityError){target.textContent=priorityError.message;target.classList.add('error');submit.disabled=false;return;}
    const {data:savedUpdate,error:insertError}=await supabase.from('complaint_updates').insert({complaint_id:formEl.dataset.adminUpdate,actor_id:currentUser.id,status:v.status,public_note:v.public_note.trim()}).select('id').single();
    if(insertError){target.textContent=insertError.message;target.classList.add('error');submit.disabled=false;return;}
    target.textContent='Saving update and preparing resident email…';
    const {data:mailResult,error:mailError}=await supabase.functions.invoke('notify-complaint-update',{body:{complaint_id:formEl.dataset.adminUpdate,update_id:savedUpdate.id}});
    if(mailError)target.textContent='Response saved to the resident portal. Email could not be sent; check SMTP configuration.';
    else if(mailResult?.sent)target.textContent='Response saved. Email notification sent to the resident.';
    else target.textContent='Response saved to the resident portal. Email notification is pending SMTP setup.';
    await loadAdminComplaints();await loadMyComplaints();await loadResidentNotifications();await loadAdminMetrics();
  }));
}
async function loadAdminComplaints() {
  let data;
  try{data=await fetchAllAdminRows('complaints','submitted_at');}
  catch(error){return showEmpty('#adminComplaints','Could not load complaints: '+error.message);}
  adminComplaintRows=data||[];
  renderAdminComplaints();
}
function exportAdminComplaintsCsv(){
  if(!isAdmin)return;
  const rows=adminComplaintRows.map(c=>[c.tracking_code,c.ward_number,categoryName(c.category),c.subject,c.status,c.priority||'normal',c.village_area,c.submitted_at]);
  const quote=value=>{let text=String(value??'');if(/^[=+\-@\t\r]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
  const csv=[['Tracking ID','Ward','Category','Subject','Status','Priority','Area','Submitted at'],...rows].map(row=>row.map(quote).join(',')).join('\\r\\n');
  const blob=new Blob(['\\uFEFF',csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='chowduvada-complaints-'+new Date().toISOString().slice(0,10)+'.csv';link.click();URL.revokeObjectURL(url);
}
const ADMIN_CONTENT_CONFIG = {
  public_notices:{form:'#adminNoticeForm',list:'#adminNoticeRecords',feedback:'#adminNoticeFeedback',title:r=>r.title,detail:r=>r.body||r.notice_type,meta:r=>r.notice_type},
  public_services:{form:'#adminServiceForm',list:'#adminServiceRecords',feedback:'#adminServiceFeedback',title:r=>r.service_name,detail:r=>r.description||r.department,meta:r=>r.department||'Public service'},
  village_events:{form:'#adminEventForm',list:'#adminEventRecords',feedback:'#adminEventFeedback',title:r=>r.title,detail:r=>r.description||r.venue,meta:r=>r.venue||'Village event'},
  emergency_contacts:{form:'#adminEmergencyForm',list:'#adminEmergencyRecords',feedback:'#adminEmergencyFeedback',title:r=>r.service_name,detail:r=>[r.contact_name,r.phone,r.alternate_phone,r.address,r.notes].filter(Boolean).join(' · '),meta:r=>'Key contact'}
};
const adminLocalDate = value => value ? new Date(value).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}) : 'Not set';
const toDateTimeLocal = value => {if(!value)return '';const d=new Date(value);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
async function loadAdminContent(table) {
  const cfg=ADMIN_CONTENT_CONFIG[table];if(!cfg)return;
  const root=$(cfg.list);if(!root)return;
  root.innerHTML='<div class="empty-state">Loading records…</div>';
  let data;
  try{data=await fetchAllAdminRows(table);}
  catch(error){root.innerHTML='<div class="empty-state">Could not load '+esc(table)+': '+esc(error.message)+'. Check Supabase table permissions and schema.</div>';return;}
  if(!data.length){root.innerHTML='<div class="empty-state">No records yet. This table returned zero rows. Use the form above to add the first entry.</div>';return;}
  root.innerHTML=data.map(row=>{
    const published=Boolean(row.published);
    const date=adminLocalDate(row.created_at);
    const detail=cfg.detail(row)||'No additional details';
    return '<article class="admin-record"><div class="admin-record-main"><div class="admin-record-meta"><span>'+esc(cfg.meta(row)||'')+'</span><span class="admin-publish-state '+(published?'is-published':'is-draft')+'">'+(published?'Published':'Draft')+'</span></div><h4>'+esc(cfg.title(row)||'Untitled')+'</h4><p>'+esc(detail)+'</p><small>Added '+esc(date)+'</small></div><div class="admin-record-actions"><button type="button" data-content-action="edit" data-table="'+table+'" data-id="'+esc(row.id)+'">Edit</button><button type="button" data-content-action="toggle" data-table="'+table+'" data-id="'+esc(row.id)+'">'+(published?'Unpublish':'Publish')+'</button><button type="button" class="danger-action" data-content-action="delete" data-table="'+table+'" data-id="'+esc(row.id)+'">Delete</button></div></article>';
  }).join('');
}
async function handleAdminContentAction(button) {
  const table=button.dataset.table,cfg=ADMIN_CONTENT_CONFIG[table];if(!cfg||!isAdmin)return;
  const {data:row,error}=await supabase.from(table).select('*').eq('id',button.dataset.id).single();
  if(error||!row){feedback(cfg.feedback,error?.message||'Record not found.',true);return;}
  if(button.dataset.contentAction==='edit'){
    const form=$(cfg.form);form.reset();
    for(const [key,value] of Object.entries(row)){
      const field=form.elements[key];if(!field)continue;
      if(field.type==='checkbox')field.checked=Boolean(value);
      else if(field.type==='datetime-local')field.value=toDateTimeLocal(value);
      else if(field.type!=='file')field.value=Array.isArray(value)?value.join(', '):(value??'');
    }
    form.dataset.editing='true';
    const formTab=cfg.form==='#adminNoticeForm'?'notices':cfg.form==='#adminServiceForm'?'services':cfg.form==='#adminEventForm'?'events':'emergency';
    $('[data-admin-tab="'+formTab+'"]').click();
    feedback(cfg.feedback,'Editing: '+(cfg.title(row)||'record')+'. Save the form to apply changes.');
    form.scrollIntoView({behavior:'smooth',block:'start'});return;
  }
  if(button.dataset.contentAction==='toggle'){
    const {data:updatedRow,error:updateError}=await supabase.from(table).update({published:!row.published}).eq('id',row.id).select('id,published').single();
    if(updateError||!updatedRow){feedback(cfg.feedback,updateError?.message||'No record was updated. Please refresh and check administrator permissions.',true);return;}
    feedback(cfg.feedback,row.published?'Record unpublished.':'Record published.');
    await loadAdminContent(table);await loadPublicContent();return;
  }
  if(button.dataset.contentAction==='delete'){
    if(!window.confirm('Delete “'+(cfg.title(row)||'this record')+'” permanently?'))return;
    const {error:deleteError}=await supabase.from(table).delete().eq('id',row.id);
    if(deleteError){feedback(cfg.feedback,deleteError.message,true);return;}
    feedback(cfg.feedback,'Record deleted.');await loadAdminContent(table);await loadPublicContent();
  }
}
async function adminSubmit(form,event,table,build,feedbackId) {
  event.preventDefault();
  const submit=form.querySelector('button[type="submit"]');
  if(submit)submit.disabled=true;
  try {
    const values=Object.fromEntries(new FormData(form).entries());
    const payload=build(values);
    const id=values.id||null;
    if(id)delete payload.created_by;
    const result=id
      ? await supabase.from(table).update(payload).eq('id',id).select('id').single()
      : await supabase.from(table).insert(payload).select('id').single();
    if(result.error||!result.data){
      feedback(feedbackId,result.error?.message||'No record was saved. Refresh and verify administrator permissions.',true);
      return;
    }
    feedback(feedbackId,id?'Updated successfully.':'Saved successfully.');
    form.reset();delete form.dataset.editing;
    await loadAdminContent(table);await loadPublicContent();
  } catch(error) {
    feedback(feedbackId,'Save failed: '+(error?.message||String(error)),true);
  } finally {
    if(submit)submit.disabled=false;
  }
}
function bindAdminContentActions() {
  $('#admin')?.addEventListener('click',event=>{
    const button=event.target.closest('[data-content-action]');
    if(button)handleAdminContentAction(button);
  });
}
function bindAdminForms() {
  $('#adminProjectForm')?.addEventListener('submit',async event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const values=Object.fromEntries(new FormData(form).entries());
    const groups=['before_photos','progress_photos','after_photos'];
    const files=groups.flatMap(name=>[...form.elements[name].files]);
    if(files.some(file=>file.size>10*1024*1024)) return feedback('#adminProjectFeedback','Each project photo must be 10 MB or smaller.',true);
    if(files.length>15) return feedback('#adminProjectFeedback','Please upload no more than 15 photos per project.',true);
    feedback('#adminProjectFeedback','Saving project…');
    const published=form.elements.published.checked;
    const payload={
      title:values.title.trim(),category:values.category,description:values.description.trim(),area:values.area.trim()||null,
      funding_source:values.funding_source.trim()||null,start_date:values.start_date||null,
      expected_completion:values.expected_completion||null,completed_date:values.completed_date||null,
      budget_amount:values.budget_amount?Number(values.budget_amount):null,status:values.status,published,tender_open:form.elements.tender_open.checked&&values.status!=='completed',tender_deadline:values.tender_deadline?new Date(values.tender_deadline).toISOString():null,
      created_by:currentUser.id,verified_by:published?currentUser.id:null,verified_at:published?new Date().toISOString():null
    };
    const projectId=values.id||null;
    if(projectId)delete payload.created_by;
    const saved=projectId
      ? await supabase.from('development_projects').update(payload).eq('id',projectId).select('id').single()
      : await supabase.from('development_projects').insert(payload).select('id').single();
    const project=saved.data,error=saved.error;
    if(error)return feedback('#adminProjectFeedback',error.message,true);
    let photoPaths={before_photos:[],progress_photos:[],after_photos:[]};
    try{if(form.dataset.photoPaths)photoPaths=JSON.parse(form.dataset.photoPaths);}catch{}
    for(const group of groups) {
      for(const file of [...form.elements[group].files]) {
        const path=project.id+'/'+group+'/'+Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
        const {error:uploadError}=await supabase.storage.from('village-gallery').upload(path,file,{contentType:file.type,upsert:false});
        if(uploadError){feedback('#adminProjectFeedback','Project saved; a photo upload failed: '+uploadError.message,true);continue;}
        photoPaths[group].push(path);
      }
    }
    if(Object.values(photoPaths).some(paths=>paths.length)) {
      const {error:updateError}=await supabase.from('development_projects').update(photoPaths).eq('id',project.id);
      if(updateError) feedback('#adminProjectFeedback','Project saved, but photo references could not be saved: '+updateError.message,true);
    }
    if(!$('#adminProjectFeedback').classList.contains('error')) feedback('#adminProjectFeedback','Project saved. Published updates are visible on the public page.');
    form.reset();delete form.dataset.photoPaths;await loadPublicContent();await loadAdminProjects();await loadAdminMetrics();
  });
  $('#adminNoticeForm')?.addEventListener('submit',event=>{
    const form=event.currentTarget;
    adminSubmit(form,event,'public_notices',v=>({
      title:v.title.trim(),notice_type:v.notice_type,body:v.body.trim(),
      starts_at:v.starts_at?new Date(v.starts_at).toISOString():null,
      expires_at:v.expires_at?new Date(v.expires_at).toISOString():null,
      published:form.elements.published.checked,created_by:currentUser.id
    }),'#adminNoticeFeedback');
  });
  $('#adminEmergencyForm')?.addEventListener('submit',event=>{
    const form=event.currentTarget;
    const values=Object.fromEntries(new FormData(form).entries());
    if(form.elements.published.checked&&(!values.contact_name?.trim()||!values.phone?.trim())){event.preventDefault();return feedback('#adminEmergencyFeedback','Enter the verified person name and phone number before publishing.',true);}
    adminSubmit(form,event,'emergency_contacts',v=>({
      service_name:v.service_name.trim(),contact_name:v.contact_name.trim()||null,phone:v.phone.trim()||null,alternate_phone:v.alternate_phone.trim()||null,
      address:v.address.trim()||null,notes:v.notes.trim()||null,published:form.elements.published.checked,created_by:currentUser.id
    }),'#adminEmergencyFeedback');
  });
  $('#adminServiceForm')?.addEventListener('submit',event=>{
    const form=event.currentTarget;
    adminSubmit(form,event,'public_services',v=>({
      service_name:v.service_name.trim(),description:v.description.trim()||null,department:v.department.trim()||null,
      eligibility:v.eligibility.trim()||null,required_documents:v.required_documents.split(',').map(x=>x.trim()).filter(Boolean),
      contact_phone:v.contact_phone.trim()||null,office_address:v.office_address.trim()||null,
      official_url:v.official_url.trim()||null,published:form.elements.published.checked,created_by:currentUser.id
    }),'#adminServiceFeedback');
  });
  $('#adminEventForm')?.addEventListener('submit',event=>{
    const form=event.currentTarget;
    adminSubmit(form,event,'village_events',v=>({
      title:v.title.trim(),description:v.description.trim()||null,venue:v.venue.trim()||null,
      starts_at:new Date(v.starts_at).toISOString(),ends_at:v.ends_at?new Date(v.ends_at).toISOString():null,
      published:form.elements.published.checked,created_by:currentUser.id
    }),'#adminEventFeedback');
  });
  $('#adminVillageLifeForm')?.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!isAdmin || !currentUser) return feedback('#adminVillageLifeFeedback','Administrator access is required.',true);
    const form=event.currentTarget, v=Object.fromEntries(new FormData(form).entries());
    const id=v.id||null;
    const title=v.title.trim();
    if(!title) return feedback('#adminVillageLifeFeedback','Enter a title.',true);
    const slug=v.slug || (title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48)||'village-item')+'-'+Date.now();
    const payload={
      slug,section:v.section,title,title_te:v.title_te.trim()||null,
      description:v.description.trim()||null,description_te:v.description_te.trim()||null,
      data_label:v.data_label.trim()||null,data_value:v.data_value.trim()||null,
      location:v.location.trim()||null,image_url:safeExternalUrl(v.image_url)||null,
      source_url:safeExternalUrl(v.source_url)||null,is_historical:form.elements.is_historical.checked,
      published:form.elements.published.checked,display_order:Number(v.display_order||100),updated_by:currentUser.id
    };
    feedback('#adminVillageLifeFeedback',id?'Updating village information…':'Saving village information…');
    const result=id
      ? await supabase.from('village_life_content').update(payload).eq('id',id)
      : await supabase.from('village_life_content').insert({...payload,created_by:currentUser.id});
    if(result.error) return feedback('#adminVillageLifeFeedback',result.error.message,true);
    form.reset();form.elements.id.value='';form.elements.slug.value='';
    feedback('#adminVillageLifeFeedback','Saved. Published information is now reflected on the public Village Life section.');
    await loadAdminVillageLife();await loadPublicContent();
  });
  $('#adminVillageLifeList')?.addEventListener('click',async event=>{
    const button=event.target.closest('[data-village-action]');
    if(!button || !isAdmin) return;
    const {data:item,error}=await supabase.from('village_life_content').select('*').eq('id',button.dataset.id).single();
    if(error || !item) return feedback('#adminVillageLifeFeedback',error?.message||'Village entry not found.',true);
    const form=$('#adminVillageLifeForm');
    if(button.dataset.villageAction==='edit') {
      for(const key of ['id','slug','section','title','title_te','description','description_te','data_label','data_value','location','image_url','source_url','display_order']) if(form.elements[key]) form.elements[key].value=item[key]??'';
      form.elements.is_historical.checked=Boolean(item.is_historical);
      form.elements.published.checked=Boolean(item.published);
      feedback('#adminVillageLifeFeedback','Editing: '+item.title);
      form.scrollIntoView({behavior:'smooth',block:'start'});
      return;
    }
    if(button.dataset.villageAction==='toggle') {
      const {error:updateError}=await supabase.from('village_life_content').update({published:!item.published,updated_by:currentUser.id}).eq('id',item.id);
      if(updateError) return feedback('#adminVillageLifeFeedback',updateError.message,true);
      feedback('#adminVillageLifeFeedback',item.published?'Entry unpublished.':'Entry published on the public village page.');
      await loadAdminVillageLife();await loadPublicContent();return;
    }
    if(button.dataset.villageAction==='delete') {
      if(!window.confirm('Delete “'+item.title+'” permanently?')) return;
      const {error:deleteError}=await supabase.from('village_life_content').delete().eq('id',item.id);
      if(deleteError) return feedback('#adminVillageLifeFeedback',deleteError.message,true);
      feedback('#adminVillageLifeFeedback','Village information deleted.');
      await loadAdminVillageLife();await loadPublicContent();
    }
  });
  $('#adminVillageLifeCancelBtn')?.addEventListener('click',()=>{
    const form=$('#adminVillageLifeForm');form?.reset();if(form?.elements.id)form.elements.id.value='';if(form?.elements.slug)form.elements.slug.value='';
    feedback('#adminVillageLifeFeedback','Ready for a new village information entry.');
  });
}
function bindAuthForms() {
  bindAdminContentActions();
  $$('[data-auth-tab]').forEach(tab=>tab.addEventListener('click',()=>{
    const signup=tab.dataset.authTab==='signup';
    $$('[data-auth-tab]').forEach(t=>t.classList.toggle('active',t===tab));
    $('#signInForm').classList.toggle('hidden',signup);
    $('#signUpForm').classList.toggle('hidden',!signup);
  }));
  $('#adminLoginInlineBtn')?.addEventListener('click',()=>{
    adminLoginRequested=true;
    document.querySelector('[data-auth-tab="signin"]')?.click();
    const emailInput=$('#signInForm')?.elements?.email;
    feedback('#signInFeedback','Admin sign-in selected. Use an account already assigned the village administrator role. Access is checked securely after sign-in.',false);
    emailInput?.focus({preventScroll:true});
    emailInput?.scrollIntoView({behavior:'smooth',block:'center'});
  });
  $('#adminOpenBtn')?.addEventListener('click',openAdminPortal);
  $('#adminSignOutBtn')?.addEventListener('click',async()=>{
    await supabase.auth.signOut({scope:'local'});
    session=null;currentUser=null;isAdmin=false;adminLoginRequested=false;
    await refreshAuth(null);
    feedback('#signInFeedback','You have been signed out from the administrator portal.');
  });
  $('#adminCloseBtn')?.addEventListener('click',()=>{
    $('#admin')?.classList.add('hidden');
    document.body.classList.remove('admin-portal-open','admin-session');
    window.scrollTo({top:0,behavior:'smooth'});
  });
  $$('[data-admin-tab]').forEach(button=>button.addEventListener('click',async()=>{
    const target=button.dataset.adminTab;
    $$('[data-admin-tab]').forEach(tab=>{
      const active=tab===button;
      tab.classList.toggle('active',active);
      tab.setAttribute('aria-selected',String(active));
    });
    // Show only the panel selected in the admin navigation. Every other workspace stays hidden.
    const workspace=$('.admin-workspace');
    const grid=$('.admin-grid');
    if(workspace) workspace.style.setProperty('display','grid','important');
    if(grid) {
      grid.style.setProperty('display','block','important');
      grid.style.setProperty('visibility','visible','important');
      grid.style.setProperty('opacity','1','important');
      grid.style.setProperty('min-height','320px','important');
    }
    $$('[data-admin-panel]').forEach(panel=>{
      const active = panel.dataset.adminPanel===target;
      if(active) {
        panel.removeAttribute('hidden');
        panel.classList.remove('hidden');
        panel.style.setProperty('display','block','important');
        panel.style.setProperty('visibility','visible','important');
        panel.style.setProperty('opacity','1','important');
      } else {
        panel.setAttribute('hidden','');
        panel.classList.add('hidden');
        panel.style.setProperty('display','none','important');
      }
      panel.setAttribute('aria-hidden',String(!active));
    });
    const activePanel=$$('[data-admin-panel]').find(panel=>panel.dataset.adminPanel===target);
    if(activePanel) {
      activePanel.scrollIntoView({block:'nearest'});
      activePanel.style.setProperty('min-height','240px','important');
    }
    if(target==='complaints') await loadAdminComplaints();
    else if(target==='suggestions') await loadAdminSuggestions();
    else if(target==='projects') await loadAdminProjects();
    else if(target==='publish-project'||target==='project-records') await loadAdminProjects();
    else if(target==='notices'||target==='notice-records') await loadAdminContent('public_notices');
    else if(target==='services'||target==='service-records') await loadAdminContent('public_services');
    else if(target==='events'||target==='event-records') await loadAdminContent('village_events');
    else if(target==='emergency'||target==='contact-records') await loadAdminContent('emergency_contacts');
    else if(target==='village-life') await loadAdminVillageLife();
    else if(target==='audit') await loadAdminAudit();
    else if(target==='overview') await loadAdminMetrics();
  }));
  $('#profileManageBtn')?.addEventListener('click',()=>{ $('#profileModal')?.classList.remove('hidden'); $('#profileEditPanel')?.classList.remove('hidden'); $('[data-profile-panel]').forEach(b=>b.classList.toggle('active',b.dataset.profilePanel==='profileEditPanel')); });
  $('#profileCloseBtn')?.addEventListener('click',()=>$('#profileModal')?.classList.add('hidden'));
  $('#profileModal')?.addEventListener('click',event=>{if(event.target.id==='profileModal')$('#profileModal').classList.add('hidden');});
  $$('[data-profile-panel]').forEach(button=>button.addEventListener('click',()=>{
    const target=button.dataset.profilePanel;
    $$('.profile-panel').forEach(panel=>panel.classList.toggle('hidden',panel.id!==target));
    $$('[data-profile-panel]').forEach(item=>item.classList.toggle('active',item===button));
  }));
  $('#profileEditForm')?.addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget;const values=Object.fromEntries(new FormData(form).entries());
    const display_name=values.display_name.trim();const phone=values.phone.trim()||null;
    if(!display_name)return feedback('#profileEditFeedback','Enter your name.',true);
    feedback('#profileEditFeedback','Saving profile…');
    const {error:authError}=await supabase.auth.updateUser({data:{display_name,phone}});
    if(authError)return feedback('#profileEditFeedback',authError.message,true);
    const {error:profileError}=await supabase.from('profiles').update({display_name,phone}).eq('id',currentUser.id);
    if(profileError)return feedback('#profileEditFeedback','Auth profile saved, but profile details could not be synced: '+profileError.message,true);
    currentUser.user_metadata={...(currentUser.user_metadata||{}),display_name,phone};
    form.dataset.loaded='true';feedback('#profileEditFeedback','Profile updated successfully.');
  });
  $('#changePasswordForm')?.addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget;const values=Object.fromEntries(new FormData(form).entries());
    if(values.new_password!==values.confirm_password)return feedback('#changePasswordFeedback','New passwords do not match.',true);
    if(values.new_password.length<8)return feedback('#changePasswordFeedback','Use at least 8 characters.',true);
    feedback('#changePasswordFeedback','Verifying current password…');
    const {error:verifyError}=await supabase.auth.signInWithPassword({email:currentUser.email,password:values.current_password});
    if(verifyError)return feedback('#changePasswordFeedback','Current password is incorrect: '+verifyError.message,true);
    const {error}=await supabase.auth.updateUser({password:values.new_password});
    if(error)return feedback('#changePasswordFeedback',error.message,true);
    form.reset();feedback('#changePasswordFeedback','Password changed successfully.');
  });
  $('#forgotPasswordBtn')?.addEventListener('click',async()=>{
    const email=$('#signInForm').elements.email.value.trim();
    if(!email)return feedback('#signInFeedback','Enter your registered email address first.',true);
    if(checkAuthEmailCooldown()) return;
    feedback('#signInFeedback','Requesting a password reset link…');
    const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:authRedirectTo()});
    if(error) feedback('#signInFeedback',authEmailError(error),true);
    else {setAuthEmailCooldown($('#forgotPasswordBtn'));feedback('#signInFeedback','Password reset email requested. Check your inbox and spam folder. Delivery depends on Supabase Auth SMTP configuration.');}
  });
  $('#recoveryPasswordForm')?.addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget;const values=Object.fromEntries(new FormData(form).entries());
    if(values.password!==values.confirm_password)return feedback('#recoveryFeedback','Passwords do not match.',true);
    const {error}=await supabase.auth.updateUser({password:values.password});
    if(error)return feedback('#recoveryFeedback',error.message,true);
    form.reset();form.classList.add('hidden');$('#signInForm')?.classList.remove('hidden');
    feedback('#signInFeedback','Your password has been reset. You can now sign in.');
    await supabase.auth.signOut({scope:'local'});
  });
    $('#emailSignInBtn')?.addEventListener('click',async()=>{
    const email=$('#signInForm').elements.email.value.trim();
    if(!email) return feedback('#signInFeedback','Enter your registered email address first.',true);
    feedback('#signInFeedback','Sending a secure sign-in link…');
    if(checkAuthEmailCooldown()) return;
    const button=$('#emailSignInBtn');button.disabled=true;
    const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:authRedirectTo()}});
    if(error){button.disabled=false;feedback('#signInFeedback',authEmailError(error),true);}
    else {setAuthEmailCooldown(button);feedback('#signInFeedback','Sign-in link requested. Check your inbox and spam folder. Open it on this same device/browser.');}
  });
  $('#adminSmtpTestBtn')?.addEventListener('click',async()=>{
    if(!currentUser || !isAdmin) return feedback('#adminEmailTestFeedback','Administrator access required.',true);
    const button=$('#adminSmtpTestBtn');button.disabled=true;
    feedback('#adminEmailTestFeedback','Checking SMTP connection and sending a test message to your administrator email…');
    try{
      const {data,error}=await supabase.functions.invoke('admin-email-test',{method:'POST'});
      if(error) feedback('#adminEmailTestFeedback','SMTP test failed: '+(error.message||'Function request failed.'),true);
      else if(data?.sent) feedback('#adminEmailTestFeedback','SMTP connection verified and test email accepted for '+currentUser.email+'. Check inbox and spam folder.');
      else if(data?.reason==='smtp_not_configured') feedback('#adminEmailTestFeedback','SMTP is not configured in Supabase Edge Function secrets. Add SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD and SMTP_FROM. No email was sent.',true);
      else feedback('#adminEmailTestFeedback','SMTP test failed: '+(data?.message||data?.reason||'Unknown delivery error.'),true);
    }catch(error){feedback('#adminEmailTestFeedback','SMTP test failed: '+error.message,true);}
    finally{button.disabled=false;}
  });
  $('#adminAuthEmailTestBtn')?.addEventListener('click',async()=>{
    if(!currentUser?.email || !isAdmin) return feedback('#adminEmailTestFeedback','Administrator access required.',true);
    const remaining=Math.ceil((authEmailCooldownUntil-Date.now())/1000);
    if(remaining>0) return feedback('#adminEmailTestFeedback','Please wait '+remaining+' seconds before testing another Auth email.',true);
    const button=$('#adminAuthEmailTestBtn');button.disabled=true;
    feedback('#adminEmailTestFeedback','Requesting a Supabase Auth sign-in email for '+currentUser.email+'…');
    const {error}=await supabase.auth.signInWithOtp({email:currentUser.email,options:{shouldCreateUser:false,emailRedirectTo:authRedirectTo()}});
    if(error){
      const rateLimited = error.code === 'over_email_send_rate_limit' || /email rate limit|only request this after|too many requests/i.test(error.message || '');
      if(rateLimited){
        // Lock every Auth-email action after a provider rate-limit response.
        // This prevents repeated taps from extending the provider cooldown.
        setAuthEmailCooldown(button);
        feedback('#adminEmailTestFeedback','Supabase Auth has temporarily throttled email requests. All Auth email buttons are now paused for 60 seconds to prevent repeated requests. Keep this page open and retry once after the cooldown; if it persists, review Authentication → Rate Limits and SMTP configuration.',true);
      } else {
        button.disabled=false;
        feedback('#adminEmailTestFeedback','Auth email test failed: '+authEmailError(error),true);
      }
    }
    else{setAuthEmailCooldown(button);feedback('#adminEmailTestFeedback','Supabase accepted the sign-in email request. This confirms request acceptance, not inbox delivery. Check inbox/spam and verify Auth SMTP settings.');}
  });
  $('#resendConfirmationBtn')?.addEventListener('click',async()=>{
    const email=$('#signInForm').elements.email.value.trim();
    if(!email) return feedback('#signInFeedback','Enter your email address first.',true);
    feedback('#signInFeedback','Sending a fresh confirmation email…');
    if(checkAuthEmailCooldown()) return;
    const button=$('#resendConfirmationBtn');button.disabled=true;
    const {error}=await supabase.auth.resend({type:'signup',email,options:{emailRedirectTo:authRedirectTo()}});
    if(error){button.disabled=false;feedback('#signInFeedback',authEmailError(error),true);}
    else {setAuthEmailCooldown(button);feedback('#signInFeedback','Confirmation email requested. Check your inbox and spam folder. Wait 60 seconds before requesting another email.');}
  });
  $('#deleteAccountForm')?.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!currentUser?.email) return feedback('#deleteAccountFeedback','Please sign in again.',true);
    const form=event.currentTarget;
    const values=Object.fromEntries(new FormData(form).entries());
    if(values.confirm_word.trim().toUpperCase()!=='DELETE') return feedback('#deleteAccountFeedback','Type DELETE exactly to confirm permanent account removal.',true);
    if(!window.confirm('Permanently delete your Chowduvada account, complaints, suggestions and private complaint attachments? This cannot be undone.')) return;
    const submit=$('button[type="submit"]',form);submit.disabled=true;
    feedback('#deleteAccountFeedback','Verifying your password…');
    const {error:reauthError}=await supabase.auth.signInWithPassword({email:currentUser.email,password:values.password});
    if(reauthError){$('#deleteAccountPanel')?.classList.remove('hidden');feedback('#deleteAccountFeedback','Password verification failed: '+reauthError.message,true);submit.disabled=false;return;}
    $('#deleteAccountPanel')?.classList.remove('hidden');
    feedback('#deleteAccountFeedback','Deleting your account and private data securely…');
    const {data,error}=await supabase.functions.invoke('delete-account',{method:'POST'});
    if(error||!data?.success){$('#deleteAccountPanel')?.classList.remove('hidden');feedback('#deleteAccountFeedback',data?.error||error?.message||'Account deletion failed. Please try again.',true);submit.disabled=false;return;}
    await supabase.auth.signOut({scope:'local'});
    await refreshAuth(null);
    form.reset();
    $('#accountStatus').textContent='Your account was deleted successfully.';
    feedback('#signInFeedback',data.emailNotice||'Your account was deleted successfully.');
    submit.disabled=false;
  });
  $('#signInForm').addEventListener('submit',async event=>{
    event.preventDefault();const v=Object.fromEntries(new FormData(event.currentTarget).entries());
    feedback('#signInFeedback','Signing in…');
    const {data,error}=await supabase.auth.signInWithPassword({email:v.email,password:v.password});
    if(error){adminLoginRequested=false;feedback('#signInFeedback',authEmailError(error),true);return;}
    await refreshAuth(data.user);
    if(adminLoginRequested && !isAdmin){
      adminLoginRequested=false;
      await supabase.auth.signOut({scope:'local'});
      await refreshAuth(null);
      feedback('#signInFeedback','This account is not assigned village administrator access. Use a resident account to enter the community.');
      return;
    }
    adminLoginRequested=false;
    if(isAdmin) openAdminPortal();
  });
  $('#signUpForm').addEventListener('submit',async event=>{
    event.preventDefault();
    if(checkAuthEmailCooldown('#signUpFeedback')) return;
    const form=event.currentTarget;const v=Object.fromEntries(new FormData(form).entries());
    const submit=$('button[type="submit"]',form);submit.disabled=true;
    feedback('#signUpFeedback','Creating your account…');
    const {data,error}=await supabase.auth.signUp({email:v.email,password:v.password,options:{emailRedirectTo:authRedirectTo(),data:{display_name:v.display_name.trim(),phone:v.phone.trim()||null}}});
    if(error){submit.disabled=false;feedback('#signUpFeedback',authEmailError(error),true);if(error.code==='over_email_send_rate_limit'||/email rate limit|only request this after/i.test(error.message||''))setAuthEmailCooldown(submit);return;}
    if(data.user && Array.isArray(data.user.identities) && data.user.identities.length===0){submit.disabled=false;return feedback('#signUpFeedback','An account already exists for this email. Please sign in or use Resend email confirmation instead of creating another account.',true);}
    if(data.session && data.user){submit.disabled=false;await ensureProfile(data.user,{display_name:v.display_name,phone:v.phone});await refreshAuth(data.user);feedback('#signUpFeedback','Account created and email confirmed. Welcome to Chowduvada Digital Community.');}
    else{setAuthEmailCooldown(submit);feedback('#signUpFeedback','Account created. Confirmation email requested. Open the link on this same device/browser. Please wait 60 seconds before another email request.');}
  });
  $('#signOutBtn')?.addEventListener('click',async()=>{
    const button=$('#signOutBtn');
    if(button) button.disabled=true;
    try {
      // This device's session only; do not revoke other devices.
      const {error}=await supabase.auth.signOut({scope:'local'});
      // An expired or already-cleared session can return AuthSessionMissingError.
      // In that case the user is already signed out, so reset the portal UI.
      if(error && error.name!=='AuthSessionMissingError' && error.code!=='session_not_found' && !/session.*missing|auth session missing/i.test(error.message||'')) {
        console.warn('Sign-out request returned an error:',error);
      }
      await refreshAuth(null);
      session=null;currentUser=null;isAdmin=false;
      updateAuthUI();
      feedback('#signInFeedback','You have been signed out from this device.');
    } catch(error) {
      console.error('Sign-out recovery:',error);
      // Keep the current screen safe even if the auth endpoint is temporarily unavailable.
      session=null;currentUser=null;isAdmin=false;
      updateAuthUI();
      feedback('#signInFeedback','Your local portal session has been cleared. If you are still shown as signed in, reload this page.',true);
    } finally {
      if(button) button.disabled=false;
    }
  });
}
function addLiveContainers() {
  const updates=$('#updates');
  if(updates && !$('.notice-live-list',updates)){
    const node=document.createElement('div');node.className='dynamic-grid notice-live-list';
    updates.insertBefore(node,$('.update-card',updates));
  }
  const events=$('#events');
  if(events && !$('.event-live-list',events)){
    const node=document.createElement('div');node.className='dynamic-grid event-live-list';
    events.insertBefore(node,$('.event-empty',events));
  }
  const suggestion=$('#suggestions');
  if(suggestion && !$('#suggestionHistory')){
    const node=document.createElement('div');node.id='suggestionHistory';node.className='dynamic-grid';
    suggestion.appendChild(node);
  }
}
function bindVillagePlusTools(){
  ['adminComplaintStatusFilter','adminComplaintPriorityFilter','adminComplaintWardFilter','adminComplaintCategoryFilter','adminComplaintSearch'].forEach(id=>$('#'+id)?.addEventListener('input',renderAdminComplaints));
  $('#adminComplaintExportBtn')?.addEventListener('click',exportAdminComplaintsCsv);
  const voice=$('#complaintVoiceBtn'),voiceStatus=$('#voiceInputStatus'),description=$('#complaintForm textarea[name="description"]');
  voice?.addEventListener('click',()=>{
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition){if(voiceStatus)voiceStatus.textContent='Voice typing is not supported in this browser. Use your keyboard microphone instead.';return;}
    const recognition=new Recognition();recognition.lang=currentLanguage()==='te'?'te-IN':'en-IN';recognition.interimResults=false;recognition.maxAlternatives=1;
    voice.disabled=true;if(voiceStatus)voiceStatus.textContent='Listening… speak clearly.';
    recognition.onresult=event=>{const spoken=event.results?.[0]?.[0]?.transcript||'';if(description)description.value=(description.value?description.value+' ':'')+spoken;if(voiceStatus)voiceStatus.textContent='Voice text added. Please review it before submitting.';};
    recognition.onerror=event=>{if(voiceStatus)voiceStatus.textContent='Voice input unavailable: '+event.error+'. You can type your complaint.';};
    recognition.onend=()=>{voice.disabled=false;};
    recognition.start();
  });
  // Service-worker registration and update are initiated early from index.html.
}
function bindLanguageUpdates() {
  window.addEventListener('languagechange',async()=>{
    if(currentUser){await loadMyComplaints();if(isAdmin){await loadAdminComplaints();await loadAdminSuggestions();await loadAdminProjects();await loadAdminVillageLife();await loadAdminMetrics();}}
    await loadPublicContent();
  });
}
async function init() {
  let bootStage='page setup';
  $('#year').textContent=new Date().getFullYear();
  const toggle=$('#langToggle');let lang='en';
  const offlineBanner=$('#offlineBanner');const updateNetwork=()=>{if(offlineBanner)offlineBanner.hidden=navigator.onLine;};window.addEventListener('online',updateNetwork);window.addEventListener('offline',()=>{if(offlineBanner)offlineBanner.hidden=false;});updateNetwork();
  function setLanguage(next){
    lang=next;document.documentElement.lang=next;document.body.classList.toggle('te',next==='te');
    $$('[data-en][data-te]').forEach(el=>{el.innerHTML=el.dataset[next];});
    toggle.textContent=next==='en'?'తెలుగు':'English';
    toggle.setAttribute('aria-label',next==='en'?'Switch to Telugu':'Switch to English');
    window.dispatchEvent(new Event('languagechange'));
  }
  toggle.addEventListener('click',()=>setLanguage(lang==='en'?'te':'en'));
  const menu=$('#menuBtn');const nav=$('.desktop-nav');
  menu.addEventListener('click',()=>{const open=nav.classList.toggle('mobile-open');menu.setAttribute('aria-expanded',String(open));});
  nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('mobile-open');menu.setAttribute('aria-expanded','false');}));
  window.addEventListener('hashchange',setCommunityPanelFromHash);
  setCommunityPanelFromHash();
  addLiveContainers();bindAuthForms();bindAdminForms();bindLanguageUpdates();bindVillagePlusTools();
  $('#residentDashboardRefresh')?.addEventListener('click',()=>loadResidentDashboard().catch(error=>console.warn('Resident dashboard refresh failed:',error)));
  $('#complaintForm').addEventListener('submit',submitComplaint);
  $('#events')?.addEventListener('click',event=>{
    const register=event.target.closest('[data-event-register]');
    const cancel=event.target.closest('[data-event-cancel]');
    const close=event.target.closest('[data-event-form-close]');
    if(register)openEventRegistration(register.dataset.eventRegister);
    if(cancel)cancelEventRegistration(cancel.dataset.eventCancel);
    if(close){const host=$('[data-event-form="'+CSS.escape(close.dataset.eventFormClose)+'"]');if(host)host.innerHTML='';}
  });
  $('#events')?.addEventListener('submit',event=>{
    const form=event.target.closest('[data-event-registration-form]');
    if(form){event.preventDefault();submitEventRegistration(form);}
  });
  $('#suggestionForm').addEventListener('submit',submitSuggestion);
  bootStage='checking saved sign-in';
  let activeUser=null;
  try {
    const {data,error}=await supabase.auth.getSession();
    if(error) throw error;
    activeUser=data?.session?.user||null;
  } catch(error) {
    console.warn('Saved session could not be restored:',error);
    feedback('#signInFeedback','Could not restore your saved session. You can still try signing in again.',true);
  }
  bootStage='loading account';
  try { await refreshAuth(activeUser); }
  catch(error) {
    console.error('Account setup failed:',error);
    currentUser=null;session=null;isAdmin=false;updateAuthUI();
    feedback('#signInFeedback','Account data could not be loaded. Please try signing in again.',true);
  }
  bootStage='loading public village information';
  try { await loadPublicContent(); }
  catch(error) { console.error('Public information could not be loaded:',error); }
  supabase.auth.onAuthStateChange((event,newSession)=>{
    if(event==='TOKEN_REFRESHED'){
      // Routine token renewal must not rebuild the admin portal or reset its tab.
      session=newSession||null;
      if(newSession?.user)currentUser=newSession.user;
      return;
    }
    if(event==='SIGNED_OUT') isPasswordRecovery=false;
    if(event==='PASSWORD_RECOVERY'){ isPasswordRecovery=true; $('#authForms')?.classList.remove('hidden'); $('#signInForm')?.classList.add('hidden'); $('#signUpForm')?.classList.add('hidden'); $('#recoveryPasswordForm')?.classList.remove('hidden'); }
    setTimeout(()=>refreshAuth(newSession?.user||null).catch(error=>console.error('Session update failed:',error)),0);
  });
}
init().catch(error=>{
  console.error('Chowduvada portal initialisation failed:',error);
  const detail=String(error?.message||error||'Unknown startup error').slice(0,240);
  const el=$('#accountStatus');if(el)el.textContent='Portal setup issue: '+detail;
  feedback('#signInFeedback','Portal startup failed: '+detail,true);
  $('#authForms')?.classList.remove('hidden');
});
