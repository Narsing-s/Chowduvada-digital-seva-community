const db=window.ChowduvadaSupabase;
if(!db) throw new Error('The main portal Supabase client is not available.');
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const te=()=>document.documentElement.lang==='te',t=(a,b)=>te()?b:a,key='chowduvada-dashboard-cache-v3';
const cache=()=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}};
const save=v=>{try{localStorage.setItem(key,JSON.stringify(v))}catch(e){console.info('Dashboard cache unavailable',e)}};
function render(d,stale=false){
 const p=d.projects||[],done=p.filter(x=>x.status==='completed').length,active=p.filter(x=>['approved','in_progress'].includes(x.status)).length;
 const card=(i,l,v,s)=>'<article class="village-metric-card"><span class="village-metric-icon">'+i+'</span><div><small>'+esc(l)+'</small><b>'+esc(v)+'</b><p>'+esc(s)+'</p></div></article>';
 $('#villageDashboardMetrics').innerHTML=[
 card('▥',t('Published works','ప్రచురించిన పనులు'),p.length,t('Verified public project records','నిర్ధారించిన ప్రజా ప్రాజెక్టులు')),
 card('✓',t('Completed works','పూర్తయిన పనులు'),done,t('Marked completed by an authorised admin','అనుమతి ఉన్న నిర్వాహకుడు పూర్తయినట్లు గుర్తించినవి')),
 card('↗',t('Active works','జరుగుతున్న పనులు'),active,t('Approved or currently in progress','ఆమోదించినవి లేదా ప్రస్తుతం జరుగుతున్నవి')),
 card('▤',t('Verified services','నిర్ధారించిన సేవలు'),d.services||0,t('Published public-service entries','ప్రచురించిన ప్రజా సేవలు')),
 card('📢',t('Current notices','ప్రస్తుత ప్రకటనలు'),Array.isArray(d.notices)?d.notices.length:(d.notices||0),t('Published notices not yet expired','గడువు ముగియని ప్రకటనలు')),
 card('▦',t('Upcoming events','రాబోయే కార్యక్రమాలు'),Array.isArray(d.events)?d.events.length:(d.events||0),t('Confirmed events published by the team','టీమ్ నిర్ధారించిన కార్యక్రమాలు')),
 card('✳',t('Village stories','గ్రామ విశేషాలు'),d.stories||0,t('Published profile and stories','ప్రచురించిన గ్రామ ప్రొఫైల్, విశేషాలు')),
 ].join('');
 const labels={planned:t('Planned','ప్రణాళికలో'),approved:t('Approved','ఆమోదించబడింది'),in_progress:t('In progress','పనులు జరుగుతున్నాయి'),completed:t('Completed','పూర్తయ్యాయి'),on_hold:t('On hold','నిలిపివేత')};
 const chart=$('#villageProjectStatusBars'),keys=Object.keys(labels),max=Math.max(1,...keys.map(k=>p.filter(x=>x.status===k).length));
 chart.innerHTML=keys.map(k=>{const n=p.filter(x=>x.status===k).length;return '<div class="village-status-row"><div><span>'+esc(labels[k])+'</span><b>'+n+'</b></div><div class="village-status-track"><i style="width:'+Math.round(n/max*100)+'%"></i></div></div>'}).join('');
  const budgetList=$('#villageCurrentProjectBudgets');if(budgetList){const current=p.filter(x=>x.status!=='completed');budgetList.innerHTML=current.length?current.map(x=>'<article class="village-budget-row"><div><b>'+esc(x.title||'Untitled project')+'</b><small>'+esc(labels[x.status]||x.status||'Status unavailable')+'</small></div><strong>'+(x.budget_amount!==null&&x.budget_amount!==undefined&&x.budget_amount!==''?'₹'+Number(x.budget_amount).toLocaleString('en-IN'):'Not entered')+'</strong></article>').join(''):'<p class="village-dashboard-note">No current project budgets are available.</p>';}
 $('#villageDashboardUpdated').textContent=(stale?t('Last saved: ','చివరిగా సేవ్ చేసిన సమయం: '):t('Updated: ','నవీకరించిన సమయం: '))+new Intl.DateTimeFormat(te()?'te-IN':'en-IN',{dateStyle:'medium',timeStyle:'short'}).format(new Date(d.updatedAt));
 $('#villageDashboardStatus').textContent=stale?t('Showing the last saved public summary. Reconnect to refresh.','చివరిగా సేవ్ చేసిన ప్రజా వివరాలు చూపిస్తున్నాం. తాజా వివరాల కోసం ఇంటర్నెట్‌కు కనెక్ట్ అవ్వండి.'):t('Public summary only. No private resident or complaint details are shown.','ప్రజా సమగ్ర వివరాలు మాత్రమే. వ్యక్తిగత లేదా ప్రైవేట్ ఫిర్యాదు వివరాలు చూపించబడవు.');
}
function renderDetails(d){
 const date=value=>value?new Date(value).toLocaleDateString(te()?'te-IN':'en-IN',{day:'numeric',month:'short',year:'numeric'}):'';
 const notices=d.notices||[],events=d.events||[],projects=d.projects||[];
 const recent=$('#dashboardRecentNotices');
 if(recent)recent.innerHTML=notices.length?notices.slice(0,4).map(x=>'<article class="village-detail-item"><small>'+esc(String(x.notice_type||'Community update').replaceAll('_',' ').toUpperCase())+' · '+esc(date(x.created_at))+'</small><b>'+esc(x.title||'Village update')+'</b><p>'+esc(x.body||'')+'</p></article>').join(''):'<p class="empty-state">'+t('No published announcements yet. New posts will appear here.','ఇంకా ప్రకటనలు ప్రచురించలేదు. కొత్త పోస్టులు ఇక్కడ కనిపిస్తాయి.')+'</p>';
 const eventRoot=$('#dashboardUpcomingEvents');
 if(eventRoot)eventRoot.innerHTML=events.length?events.slice(0,4).map(x=>'<article class="village-detail-item"><small>'+esc(date(x.starts_at))+(x.venue?' · '+esc(x.venue):'')+'</small><b>'+esc(x.title||'Community event')+'</b><p>'+esc(x.description||'')+'</p></article>').join(''):'<p class="empty-state">'+t('No upcoming confirmed events have been published.','రాబోయే నిర్ధారించిన కార్యక్రమాలు ఇంకా ప్రచురించలేదు.')+'</p>';
 const projectRoot=$('#dashboardProjectDetails');
 if(projectRoot)projectRoot.innerHTML=projects.length?projects.slice(0,5).map(x=>'<article class="village-detail-item"><small>'+esc(String(x.status||'status unavailable').replaceAll('_',' '))+' · '+esc(x.category||'Development')+(x.area?' · '+esc(x.area):'')+'</small><b>'+esc(x.title||'Development project')+'</b><p>'+esc(x.description||'')+'</p></article>').join(''):'<p class="empty-state">'+t('No published development project details yet.','అభివృద్ధి పనుల వివరాలు ఇంకా ప్రచురించలేదు.')+'</p>';
 const postRoot=$('#servicePostsList');
 if(postRoot)postRoot.innerHTML=notices.length?notices.slice(0,12).map(x=>'<article class="service-post-card"><span class="post-category">'+esc(String(x.notice_type||'Community').replaceAll('_',' '))+'</span><h4>'+esc(x.title||'Village update')+'</h4><p>'+esc(x.body||'')+'</p><div class="post-meta"><small>'+esc(date(x.created_at))+'</small><small>'+t('Published by village team','గ్రామ టీమ్ ప్రచురించింది')+'</small></div></article>').join(''):'<p class="empty-state">'+t('No service posts have been published yet. Please check again after the village team posts an update.','ఇంకా సేవా పోస్టులు ప్రచురించలేదు. గ్రామ టీమ్ కొత్త సమాచారం పెట్టిన తర్వాత మళ్లీ చూడండి.')+'</p>';
}
async function refresh(){
 const b=$('#villageDashboardRefresh');b.disabled=true;b.textContent=t('Refreshing…','నవీకరిస్తోంది…');const now=new Date().toISOString();
 const [p,s,n,e,v]=await Promise.all([
 db.from('development_projects').select('id,title,description,status,category,budget_amount,updated_at,area').eq('published',true).order('updated_at',{ascending:false}).limit(500),
 db.from('public_services').select('id',{count:'exact',head:true}).eq('published',true),
 db.from('public_notices').select('id,title,body,notice_type,created_at,starts_at,expires_at').eq('published',true).or('and(starts_at.is.null,expires_at.is.null),and(starts_at.is.null,expires_at.gte.'+now+'),and(starts_at.lte.'+now+',expires_at.is.null),and(starts_at.lte.'+now+',expires_at.gte.'+now+')').order('created_at',{ascending:false}).limit(30),
 db.from('village_events').select('id,title,description,starts_at,venue').eq('published',true).gte('starts_at',now).order('starts_at',{ascending:true}).limit(20),
 db.from('village_life_content').select('id',{count:'exact',head:true}).eq('published',true)]);
 if([p,s,n,e,v].some(x=>x.error)){const old=cache();if(old){render(old,true);renderDetails(old)}else $('#villageDashboardStatus').textContent=t('Live public figures are temporarily unavailable. Please try again.','ప్రజా వివరాలు తాత్కాలికంగా అందుబాటులో లేవు. మళ్లీ ప్రయత్నించండి.')}
 else{const d={projects:p.data||[],services:s.count||0,notices:n.data||[],events:e.data||[],stories:v.count||0,updatedAt:new Date().toISOString()};save(d);render(d);renderDetails(d)}
 b.disabled=false;b.textContent=t('Refresh dashboard','డాష్‌బోర్డ్‌ను నవీకరించండి');
}
const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
async function adminReport(){
 const b=$('#adminVillageReportBtn'),note=$('#adminVillageReportFeedback');b.disabled=true;
 try{
  const role=await db.rpc('is_village_admin');if(role.error||role.data!==true)throw Error(t('Administrator access is required.','అడ్మిన్ అనుమతి అవసరం.'));
  const [c,p,r]=await Promise.all([db.from('complaints').select('status,category,priority,submitted_at').limit(5000),db.from('development_projects').select('title,status,budget_amount,published').limit(2000),db.from('complaint_feedback').select('rating').limit(5000)]);
  const bad=[c,p,r].find(x=>x.error);if(bad)throw Error(bad.error.message);
  const cases=c.data||[],projects=p.data||[],ratings=r.data||[],rows=[['Section','Metric','Count / Value'],['Complaints','Total',cases.length]];
  for(const s of ['submitted','under_review','in_progress','waiting_for_resident','resolved','closed','rejected'])rows.push(['Complaints',s,cases.filter(x=>x.status===s).length]);
  for(const s of ['urgent','high','normal','low'])rows.push(['Complaints','Priority: '+s,cases.filter(x=>(x.priority||'normal')===s).length]);
  rows.push(['Projects','All records',projects.length],['Projects','Published',projects.filter(x=>x.published).length]);
  for(const s of ['planned','approved','in_progress','completed','on_hold'])rows.push(['Projects',s,projects.filter(x=>x.status===s).length]);
  rows.push(['Projects','Current project name','Current project budget']);
  for(const project of projects.filter(x=>x.published&&x.status!=='completed'))rows.push(['Projects',project.title||'Untitled project',project.budget_amount??'Not entered']);
  rows.push(['Feedback','Ratings submitted',ratings.length],['Feedback','Average rating',ratings.length?(ratings.reduce((n,x)=>n+Number(x.rating||0),0)/ratings.length).toFixed(2):'—'],['Report','Generated at',new Date().toISOString()]);
  const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='chowduvada-operations-summary-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  note.textContent=t('Aggregate report downloaded. No resident names, phone numbers, descriptions or attachments are included.','సమగ్ర నివేదిక డౌన్‌లోడ్ అయింది. నివాసుల పేర్లు, ఫోన్ నంబర్లు, వివరణలు లేదా ఫైళ్లు ఇందులో లేవు.');
 }catch(e){note.textContent=e.message||t('Report could not be generated.','నివేదిక రూపొందించలేకపోయాం.')}finally{b.disabled=false}
}
async function start(){
 $('#villageDashboardRefresh')?.addEventListener('click',refresh);$('#adminVillageReportBtn')?.addEventListener('click',adminReport);await refresh();
 const setReportAccess=allowed=>{const button=$('#adminVillageReportBtn');if(button)button.hidden=allowed!==true};
 window.addEventListener('chowduvada:auth-state',event=>setReportAccess(event.detail?.isAdmin===true));
 try{const r=await db.rpc('is_village_admin');setReportAccess(!r.error&&r.data===true)}catch{setReportAccess(false)}
 window.addEventListener('languagechange',()=>{const d=cache();if(d){render(d);renderDetails(d)}const b=$('#villageDashboardRefresh');if(b)b.textContent=t('Refresh dashboard','డాష్‌బోర్డ్‌ను నవీకరించండి')});
}
start().catch(e=>{console.error('Smart Village dashboard:',e);const s=$('#villageDashboardStatus');if(s)s.textContent=t('Dashboard is temporarily unavailable.','డాష్‌బోర్డ్ తాత్కాలికంగా అందుబాటులో లేదు.')});
