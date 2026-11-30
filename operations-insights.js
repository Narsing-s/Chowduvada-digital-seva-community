/* Admin-only aggregate insights. Reads existing rows; never writes resident data. */
(() => {
  'use strict';
  const db = window.ChowduvadaSupabase;
  if (!db) { console.info('Operations insights: portal database client not ready.'); return; }
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const te = () => document.documentElement.lang === 'te';
  const tr = (en, teText) => te() ? teText : en;
  const openStatuses = ['submitted','under_review','needs_information','approved','in_progress'];
  let snapshot = null;
  let busy = false;
  const number = value => Number(value || 0).toLocaleString(te() ? 'te-IN' : 'en-IN');
  const metric = (label, value, hint, tone='') => '<article class="oi-metric '+tone+'"><span>'+esc(label)+'</span><b>'+esc(number(value))+'</b><small>'+esc(hint)+'</small></article>';
  const dayKey = date => { const d=new Date(date); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  const csvCell = value => '"'+String(value ?? '').replace(/"/g,'""')+'"';

  function render(data) {
    snapshot = data;
    const metrics = $('#operationsInsightsMetrics');
    if (!metrics) return;
    metrics.innerHTML = [
      metric(tr('Service requests','సేవా అభ్యర్థనలు'),data.serviceTotal,tr('All submitted service requests','సమర్పించిన మొత్తం సేవా అభ్యర్థనలు')),
      metric(tr('Open service requests','పెండింగ్ సేవా అభ్యర్థనలు'),data.serviceOpen,tr('Awaiting review or completion','పరిశీలన లేదా పూర్తి కోసం వేచి ఉన్నాయి'),'warning'),
      metric(tr('Over 7 days','7 రోజులు దాటినవి'),data.serviceOverdue,tr('Open requests older than seven days','ఏడు రోజులకంటే పాత పెండింగ్ అభ్యర్థనలు'),'danger'),
      metric(tr('New · 30 days','గత 30 రోజుల్లో కొత్తవి'),data.serviceRecent,tr('Service requests received in 30 days','30 రోజుల్లో వచ్చిన అభ్యర్థనలు')),
      metric(tr('Open complaints','పెండింగ్ ఫిర్యాదులు'),data.complaintOpen,tr('Complaints not yet resolved or closed'),'warning'),
      metric(tr('Active projects','కొనసాగుతున్న పనులు'),data.activeProjects,tr('Published approved or in-progress works'))
    ].join('');

    const total = data.byService.reduce((sum,item)=>sum+item.count,0);
    const serviceRoot = $('#operationsInsightsServices');
    if (serviceRoot) serviceRoot.innerHTML = data.byService.length
      ? data.byService.map(item => {
          const pct = total ? Math.round(item.count/total*100) : 0;
          return '<div class="oi-service-row"><div><span>'+esc(item.label)+'</span><b>'+number(item.count)+'</b></div><div class="oi-track"><i style="width:'+pct+'%"></i></div></div>';
        }).join('')
      : '<p class="muted">'+esc(tr('No service requests have been recorded yet.','ఇంకా సేవా అభ్యర్థనలు నమోదు కాలేదు.'))+'</p>';

    const trendRoot = $('#operationsInsightsTrend');
    if (trendRoot) trendRoot.innerHTML = data.weeks.map(week => {
      const max = Math.max(1,...data.weeks.map(x=>x.total));
      const height = Math.max(3,Math.round(week.total/max*100));
      return '<div class="oi-week"><div class="oi-week-bar" style="height:'+height+'%"><span>'+number(week.total)+'</span></div><small>'+esc(week.label)+'</small></div>';
    }).join('') || '<p class="muted">No recent activity.</p>';
    const status = $('#operationsInsightsStatus');
    if (status) status.textContent = tr('Updated ','నవీకరించిన సమయం ')+new Date(data.updatedAt).toLocaleString(te()?'te-IN':'en-IN')+'. '+tr('Aggregate operational data only; no resident personal details are shown.','సమగ్ర నిర్వహణ సమాచారం మాత్రమే; నివాసుల వ్యక్తిగత వివరాలు చూపబడవు.');
  }

  async function load() {
    if (busy) return;
    busy = true;
    const refreshButton = $('#operationsInsightsRefresh');
    if (refreshButton) { refreshButton.disabled=true; refreshButton.textContent=tr('Loading…','లోడ్ అవుతోంది…'); }
    try {
      const role = await db.rpc('is_village_admin');
      if (role.error || role.data !== true) {
        const root=$('#operationsInsights');
        if(root) root.hidden=true;
        snapshot=null;
        return;
      }
      const now = new Date();
      const since30 = new Date(now.getTime()-30*86400000).toISOString();
      const since28 = new Date(now.getTime()-28*86400000).toISOString();
      const overdueBefore = new Date(now.getTime()-7*86400000).toISOString();
      const [serviceRows,serviceTotal,serviceOpen,serviceOverdue,serviceRecent,complaintRows,complaintOpen,projectRows] = await Promise.all([
        db.from('village_service_requests').select('service_key,status,created_at').order('created_at',{ascending:false}).limit(5000),
        db.from('village_service_requests').select('id',{count:'exact',head:true}),
        db.from('village_service_requests').select('id',{count:'exact',head:true}).in('status',openStatuses),
        db.from('village_service_requests').select('id',{count:'exact',head:true}).in('status',openStatuses).lt('created_at',overdueBefore),
        db.from('village_service_requests').select('id',{count:'exact',head:true}).gte('created_at',since30),
        db.from('complaints').select('submitted_at,status').gte('submitted_at',since28).limit(5000),
        db.from('complaints').select('id',{count:'exact',head:true}).not('status','in','(resolved,closed,rejected)'),
        db.from('development_projects').select('status,published').eq('published',true).in('status',['approved','in_progress']).limit(5000)
      ]);
      const failed=[serviceRows,serviceTotal,serviceOpen,serviceOverdue,serviceRecent,complaintRows,complaintOpen,projectRows].find(result=>result.error);
      if(failed) throw failed.error;
      const services=serviceRows.data||[];
      const groups=new Map();
      for(const row of services){const key=row.service_key||'other';groups.set(key,(groups.get(key)||0)+1);}
      const byService=[...groups.entries()].map(([key,count])=>({label:key.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase()),count})).sort((a,b)=>b.count-a.count).slice(0,8);
      const start=new Date(now.getTime()-28*86400000);
      const weeks=Array.from({length:4},(_,index)=>{
        const from=new Date(start.getTime()+index*7*86400000),to=new Date(from.getTime()+7*86400000);
        const servicesCount=services.filter(row=>row.created_at&&new Date(row.created_at)>=from&&new Date(row.created_at)<to).length;
        const complaintsCount=(complaintRows.data||[]).filter(row=>row.submitted_at&&new Date(row.submitted_at)>=from&&new Date(row.submitted_at)<to).length;
        return {label:tr('Week '+(index+1),'వారం '+(index+1)),total:servicesCount+complaintsCount};
      });
      render({
        serviceTotal:serviceTotal.count||0,serviceOpen:serviceOpen.count||0,serviceOverdue:serviceOverdue.count||0,
        serviceRecent:serviceRecent.count||0,complaintOpen:complaintOpen.count||0,activeProjects:(projectRows.data||[]).length,
        byService,weeks,updatedAt:new Date().toISOString(),
        sampleLimited:(serviceTotal.count||0)>services.length
      });
      if(snapshot.sampleLimited){const status=$('#operationsInsightsStatus');if(status)status.textContent+=' '+tr('Service distribution is based on the latest 5,000 records. Headline totals are exact.','సేవల విభజన తాజా 5,000 రికార్డుల ఆధారంగా ఉంది. ప్రధాన మొత్తాలు ఖచ్చితమైనవి.');}
    } catch(error) {
      console.error('Operations insights could not load:',error);
      const status=$('#operationsInsightsStatus');
      if(status) status.textContent=tr('Insights are temporarily unavailable. Check the database connection and try again.','ఇన్‌సైట్స్ తాత్కాలికంగా అందుబాటులో లేవు. డేటాబేస్ కనెక్షన్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.');
    } finally {
      busy=false;
      if(refreshButton){refreshButton.disabled=false;refreshButton.textContent=tr('Refresh insights','ఇన్‌సైట్స్ రిఫ్రెష్');}
    }
  }

  function exportCsv() {
    if(!snapshot) return;
    const rows=[
      ['Section','Metric','Value'],
      ['Service requests','Total',snapshot.serviceTotal],
      ['Service requests','Open',snapshot.serviceOpen],
      ['Service requests','Open over 7 days',snapshot.serviceOverdue],
      ['Service requests','Received in 30 days',snapshot.serviceRecent],
      ['Complaints','Open',snapshot.complaintOpen],
      ['Development','Active published projects',snapshot.activeProjects],
      ...snapshot.byService.map(item=>['Service breakdown',item.label,item.count]),
      ...snapshot.weeks.map(item=>['Weekly submissions',item.label,item.total]),
      ['Report','Generated at',snapshot.updatedAt]
    ];
    const blob=new Blob(['\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download='chowduvada-operations-insights-'+new Date().toISOString().slice(0,10)+'.csv';
    document.body.append(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);
  }

  $('#operationsInsightsRefresh')?.addEventListener('click',load);
  $('#operationsInsightsExport')?.addEventListener('click',exportCsv);
  window.addEventListener('chowduvada:auth-state',event=>{
    const root=$('#operationsInsights');
    if(root)root.hidden=event.detail?.isAdmin!==true;
    if(event.detail?.isAdmin===true)load();else snapshot=null;
  });
  window.addEventListener('languagechange',()=>{if(snapshot)render(snapshot);});
  const root=$('#operationsInsights');
  if(root)root.hidden=true;
  load();
})();
