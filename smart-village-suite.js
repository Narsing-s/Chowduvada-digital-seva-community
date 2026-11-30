/* Smart Village Suite: additive public project transparency + offline service guide.
   Reads published public records only. Never writes resident or administrator data. */
(() => {
  'use strict';
  const db = window.ChowduvadaSupabase;
  const $ = (s, root=document) => root.querySelector(s);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const te = () => document.documentElement.lang === 'te';
  const tr = (en, teText) => te() ? teText : en;
  const money = value => Number.isFinite(Number(value)) && Number(value)>0 ? '₹'+Number(value).toLocaleString('en-IN',{maximumFractionDigits:0}) : tr('Not published','ప్రచురించలేదు');
  const serviceMap = [
    ['complaints',['complaint','problem','issue','road','water','drain','streetlight','ఫిర్యాదు','సమస్య','నీరు','రోడ్డు'],'Complaints','ఫిర్యాదులు'],
    ['welfare_schemes',['scheme','pension','welfare','benefit','eligibility','పథకం','పెన్షన్','సంక్షేమం'],'Welfare schemes','సంక్షేమ పథకాలు'],
    ['citizen_services',['certificate','document','birth','death','citizen','సర్టిఫికెట్','ధృవీకరణ'],'Citizen services','పౌర సేవలు'],
    ['taxes_payments',['tax','payment','house tax','పన్ను','చెల్లింపు'],'Taxes & payments','పన్నులు & చెల్లింపులు'],
    ['gram_sabha',['gram sabha','meeting','agenda','పంచాయతీ','గ్రామ సభ'],'Gram Sabha','గ్రామ సభ'],
    ['public_works',['project','development','work','road work','అభివృద్ధి','పనులు'],'Public works','ప్రజా పనులు'],
    ['agriculture',['farmer','crop','agriculture','irrigation','రైతు','వ్యవసాయం','పంట'],'Agriculture','వ్యవసాయం'],
    ['local_jobs',['job','employment','work vacancy','ఉద్యోగం','పని'],'Local jobs','స్థానిక ఉద్యోగాలు'],
    ['marketplace',['shop','business','market','seller','మార్కెట్','వ్యాపారం'],'Marketplace','మార్కెట్‌ప్లేస్'],
    ['community_events',['event','festival','volunteer','కార్యక్రమం','పండుగ'],'Community events','కమ్యూనిటీ కార్యక్రమాలు'],
    ['announcements',['notice','announcement','alert','ప్రకటన','సమాచారం'],'Announcements','ప్రకటనలు'],
    ['tenders',['tender','contract','bid','టెండర్'],'Tenders','టెండర్లు']
  ];
  const guideAnswer = raw => {
    const q=String(raw||'').trim().toLowerCase();
    if(!q)return null;
    if(/emergency|ambulance|police|fire|అత్యవసర|ప్రమాదం/.test(q)) return {title:tr('Emergency information','అత్యవసర సమాచారం'),body:tr('For immediate danger, contact the verified emergency services shown in Key Contacts. This portal is not an emergency-response service.','తక్షణ ప్రమాదం ఉంటే ముఖ్యమైన సంప్రదింపుల విభాగంలో ధృవీకరించిన అత్యవసర సేవలను సంప్రదించండి. ఈ పోర్టల్ అత్యవసర స్పందన సేవ కాదు.'),href:'#key-contacts',label:tr('Open Key Contacts','సంప్రదింపులు తెరవండి')};
    if(/track|status|application|నా అభ్యర్థన|ట్రాక్|స్థితి/.test(q)) return {title:tr('Track your request','మీ అభ్యర్థనను ట్రాక్ చేయండి'),body:tr('Sign in and open your resident dashboard to see your private service requests, complaints and updates.','లాగిన్ అయి మీ నివాసి డాష్‌బోర్డ్‌లో మీ ప్రైవేట్ సేవా అభ్యర్థనలు, ఫిర్యాదులు, నవీకరణలు చూడండి.'),href:'#account',label:tr('Open my account','నా ఖాతా తెరవండి')};
    if(/event|meeting|gram sabha|కార్యక్రమం|సభ/.test(q)) return {title:tr('Events and Gram Sabha','కార్యక్రమాలు మరియు గ్రామ సభ'),body:tr('Check published village events and the Gram Sabha service for meeting questions or participation requests.','ప్రచురించిన గ్రామ కార్యక్రమాలు మరియు సమావేశ ప్రశ్నలు లేదా పాల్గొనే అభ్యర్థనల కోసం గ్రామ సభ సేవను చూడండి.'),href:'#events',label:tr('View events','కార్యక్రమాలు చూడండి')};
    const match=serviceMap.find(([,keys])=>keys.some(k=>q.includes(k)));
    if(match)return {title:tr(match[2],match[3]),body:tr('Open the dedicated service form, submit your request after signing in, and track its status from your account.','ప్రత్యేక సేవా ఫారమ్ తెరిచి, లాగిన్ అయిన తర్వాత అభ్యర్థన సమర్పించి, మీ ఖాతాలో స్థితిని తెలుసుకోండి.'),service:match[0],label:tr('Open this service','ఈ సేవ తెరవండి')};
    return {title:tr('I can help you find a service','సేవను కనుగొనడంలో సహాయం చేస్తాను'),body:tr('Try words such as complaint, water, road, pension, certificate, agriculture, jobs, event or Gram Sabha. You can also search published public information.','ఫిర్యాదు, నీరు, రోడ్డు, పెన్షన్, సర్టిఫికెట్, వ్యవసాయం, ఉద్యోగాలు, కార్యక్రమం లేదా గ్రామ సభ వంటి పదాలు ప్రయత్నించండి.'),href:'#services',label:tr('Browse all services','అన్ని సేవలు చూడండి')};
  };
  function mount(){
    const root=$('#village-tools');
    if(!root||$('#smartVillageSuite'))return;
    const section=document.createElement('section');
    section.id='smartVillageSuite';section.className='sv-suite';section.setAttribute('aria-labelledby','svTitle');
    section.innerHTML=`
      <div class="sv-heading"><div><span class="sv-kicker">SMART VILLAGE · PUBLIC INFORMATION</span><h3 id="svTitle" data-en="A smarter way to access village services." data-te="గ్రామ సేవలను సులభంగా పొందే స్మార్ట్ మార్గం.">${tr('A smarter way to access village services.','గ్రామ సేవలను సులభంగా పొందే స్మార్ట్ మార్గం.')}</h3><p>${tr('A bilingual service guide and project transparency view, built on published village records.','ప్రచురించిన గ్రామ రికార్డుల ఆధారంగా ద్విభాషా సేవా గైడ్ మరియు ప్రాజెక్ట్ పారదర్శకత.')}</p></div><span class="sv-live"><i></i>${tr('Public data only','ప్రజా సమాచారం మాత్రమే')}</span></div>
      <div class="sv-guide sv-card"><div><span class="sv-kicker">${tr('VILLAGE SERVICE GUIDE','గ్రామ సేవా గైడ్')}</span><h4>${tr('What do you need help with?','మీకు ఏ విషయంలో సహాయం కావాలి?')}</h4><p>${tr('Ask in Telugu or English. This offline guide helps you find the right portal section; it does not make government decisions or submit requests for you.','తెలుగు లేదా ఇంగ్లీష్‌లో అడగండి. ఈ ఆఫ్‌లైన్ గైడ్ సరైన విభాగాన్ని కనుగొనడంలో సహాయపడుతుంది; ప్రభుత్వ నిర్ణయాలు తీసుకోదు లేదా మీ తరపున అభ్యర్థనలు సమర్పించదు.')}</p></div><form id="svGuideForm" class="sv-guide-form"><label class="sv-sr" for="svGuideInput">${tr('Describe what you need','మీ అవసరాన్ని వివరించండి')}</label><input id="svGuideInput" type="search" maxlength="180" placeholder="${tr('e.g. I want to report a water problem…','ఉదా: నీటి సమస్య గురించి ఫిర్యాదు చేయాలి…')}" autocomplete="off"><button type="submit">${tr('Find help','సహాయం కనుగొనండి')}</button><button type="button" id="svGuideVoice" class="sv-voice" title="${tr('Voice input','వాయిస్ ఇన్‌పుట్')}">🎙</button></form><div id="svGuideAnswer" class="sv-answer" aria-live="polite"><span>${tr('Your suggested service will appear here.','మీకు సరిపోయే సేవ ఇక్కడ కనిపిస్తుంది.')}</span></div></div>
      <div class="sv-project-head"><div><span class="sv-kicker">${tr('DEVELOPMENT TRANSPARENCY','అభివృద్ధి పారదర్శకత')}</span><h4>${tr('Published village projects','ప్రచురించిన గ్రామ ప్రాజెక్టులు')}</h4><p>${tr('Each active project is shown separately. No combined or estimated village budget is calculated.','ప్రతి కొనసాగుతున్న ప్రాజెక్ట్ విడిగా చూపబడుతుంది. మొత్తం గ్రామ బడ్జెట్ లెక్కించబడదు.')}</p></div><button type="button" id="svProjectRefresh" class="sv-secondary">${tr('Refresh','రిఫ్రెష్')}</button></div>
      <div class="sv-project-tools"><label class="sv-sr" for="svProjectSearch">${tr('Search projects','ప్రాజెక్టులను వెతకండి')}</label><input id="svProjectSearch" type="search" placeholder="${tr('Search by project, area or category…','ప్రాజెక్ట్, ప్రాంతం లేదా వర్గం ద్వారా వెతకండి…')}"><select id="svProjectStatus" aria-label="${tr('Project status','ప్రాజెక్ట్ స్థితి')}"><option value="active">${tr('Current projects','ప్రస్తుత పనులు')}</option><option value="all">${tr('All published projects','అన్ని ప్రచురించిన పనులు')}</option><option value="completed">${tr('Completed projects','పూర్తయిన పనులు')}</option></select><button type="button" id="svProjectExport" class="sv-secondary">${tr('Export project list','ప్రాజెక్ట్ జాబితా ఎగుమతి')}</button></div>
      <div id="svProjectGrid" class="sv-project-grid" aria-live="polite"><p class="sv-muted">${tr('Loading published projects…','ప్రచురించిన ప్రాజెక్టులు లోడ్ అవుతున్నాయి…')}</p></div><p id="svProjectStatusText" class="sv-muted" role="status"></p>
      <p class="sv-disclaimer">${tr('Budgets and progress are published information supplied by authorised portal administrators. They are not independently audited or government-certified. Missing values are not estimated.','బడ్జెట్‌లు మరియు పురోగతి అనుమతి పొందిన పోర్టల్ నిర్వాహకులు ప్రచురించిన సమాచారం. ఇవి స్వతంత్ర ఆడిట్ లేదా ప్రభుత్వ ధృవీకరణ కాదు. లేని విలువలను అంచనా వేయము.')}</p>`;
    root.append(section);
    $('#svGuideForm',section).addEventListener('submit',e=>{e.preventDefault();renderAnswer($('#svGuideInput',section).value)});
    $('#svGuideVoice',section).addEventListener('click',()=>{
      const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!Recognition){$('#svGuideAnswer',section).textContent=tr('Voice input is not supported in this browser. Please type your question.','ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ లేదు. దయచేసి టైప్ చేయండి.');return;}
      const rec=new Recognition();rec.lang=te()?'te-IN':'en-IN';rec.interimResults=false;rec.maxAlternatives=1;
      const btn=$('#svGuideVoice',section);btn.disabled=true;rec.onresult=e=>{$('#svGuideInput',section).value=e.results?.[0]?.[0]?.transcript||'';renderAnswer($('#svGuideInput',section).value)};rec.onerror=()=>{$('#svGuideAnswer',section).textContent=tr('Voice input failed. You can type instead.','వాయిస్ ఇన్‌పుట్ విఫలమైంది. బదులుగా టైప్ చేయవచ్చు.');};rec.onend=()=>btn.disabled=false;rec.start();
    });
    $('#svProjectRefresh',section).addEventListener('click',loadProjects);
    $('#svProjectSearch',section).addEventListener('input',renderProjects);
    $('#svProjectStatus',section).addEventListener('change',renderProjects);
    $('#svProjectExport',section).addEventListener('click',exportProjects);
    window.addEventListener('languagechange',()=>{renderProjects();});
    loadProjects();
  }
  function renderAnswer(question){
    const target=$('#svGuideAnswer');if(!target)return;
    const answer=guideAnswer(question);if(!answer){target.textContent=tr('Please enter a question.','దయచేసి ప్రశ్న నమోదు చేయండి.');return;}
    target.innerHTML='<div><b>'+esc(answer.title)+'</b><p>'+esc(answer.body)+'</p></div>';
    const action=document.createElement('button');action.type='button';action.className='sv-answer-link';action.textContent=answer.label;
    action.addEventListener('click',()=>{if(answer.service){const trigger=document.querySelector('[data-service-open="'+answer.service+'"]')||document.querySelector('[data-service-menu-open="'+answer.service+'"]');trigger?.click();if(!trigger)location.hash='#services';}else if(answer.href)location.hash=answer.href;});
    target.append(action);
  }
  let projects=[];
  async function loadProjects(){
    const status=$('#svProjectStatusText'),grid=$('#svProjectGrid'),button=$('#svProjectRefresh');
    if(!grid||!db){if(grid)grid.textContent=tr('Public project information is unavailable.','ప్రాజెక్ట్ సమాచారం అందుబాటులో లేదు.');return;}
    button.disabled=true;button.textContent=tr('Loading…','లోడ్ అవుతోంది…');
    try{
      const {data,error}=await db.from('development_projects').select('*').eq('published',true).order('updated_at',{ascending:false}).limit(200);
      if(error)throw error;
      projects=(data||[]).filter(p=>p&&p.id&&p.title);
      renderProjects();
      status.textContent=tr('Showing ','చూపిస్తున్నవి ')+projects.length+tr(' published project records.',' ప్రచురించిన ప్రాజెక్ట్ రికార్డులు.');
    }catch(error){console.warn('Published project explorer unavailable:',error);grid.innerHTML='<p class="sv-muted">'+tr('Project information could not be loaded. Please try again later.','ప్రాజెక్ట్ సమాచారం లోడ్ కాలేదు. తర్వాత మళ్లీ ప్రయత్నించండి.')+'</p>';status.textContent='';}
    finally{button.disabled=false;button.textContent=tr('Refresh','రిఫ్రెష్');}
  }
  function renderProjects(){
    const grid=$('#svProjectGrid');if(!grid)return;
    const query=($('#svProjectSearch')?.value||'').trim().toLowerCase(),filter=$('#svProjectStatus')?.value||'active';
    const list=projects.filter(p=>{
      const status=String(p.status||'').toLowerCase();
      if(filter==='active'&&status==='completed')return false;
      if(filter==='completed'&&status!=='completed')return false;
      return [p.title,p.category,p.area,p.description,p.status].some(v=>String(v||'').toLowerCase().includes(query));
    });
    if(!list.length){grid.innerHTML='<p class="sv-muted">'+tr('No published projects match this filter.','ఈ ఫిల్టర్‌కు సరిపోయే ప్రచురించిన ప్రాజెక్టులు లేవు.')+'</p>';return;}
    grid.innerHTML=list.map(p=>{
      const status=String(p.status||'published').replaceAll('_',' ');
      const completed=status.toLowerCase()==='completed';
      const budget=completed?null:p.budget_amount;
      const category=String(p.category||'Village development').replaceAll('_',' ');
      return '<article class="sv-project-card"><div class="sv-project-meta"><span>'+esc(category)+'</span><span class="sv-project-state '+(completed?'is-done':'')+'">'+esc(status)+'</span></div><h5>'+esc(p.title)+'</h5><p>'+esc(p.area||tr('Village-wide','గ్రామవ్యాప్తంగా'))+'</p><div class="sv-budget-row"><span>'+tr('Current project budget','ప్రస్తుత ప్రాజెక్ట్ బడ్జెట్')+'</span><b>'+money(budget)+'</b></div><small>'+tr('Last updated: ','చివరిగా నవీకరించినది: ')+esc(p.updated_at?new Date(p.updated_at).toLocaleDateString(te()?'te-IN':'en-IN'):tr('Not recorded','నమోదు కాలేదు'))+'</small></article>';
    }).join('');
  }
  function exportProjects(){
    const rows=[['Project','Category','Area','Status','Reported project budget','Last updated'],...projects.filter(p=>String(p.status||'').toLowerCase()!=='completed').map(p=>[p.title,p.category,p.area,p.status,p.budget_amount??'Not published',p.updated_at])];
    const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='chowduvada-published-projects-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();