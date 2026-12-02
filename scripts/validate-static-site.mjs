import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

const html = read('index.html');
const app = read('app-v41.js');
const sw = read('service-worker.js');
const workflow = read('.github/workflows/deploy-pages.yml');
const manifest = JSON.parse(read('manifest.webmanifest'));
const advanced = read('advanced.js');
const villagePlus = read('village-plus.js');
const villagePlusExperience = read('village-plus-experience.js');
const smartVillageSuite = read('smart-village-suite.js');
const allServices = read('all-services.js');
const citizenApp = read('citizen-app.js');
const citizenCss = read('citizen-app.css');
const serviceEmailMigration = read('supabase/migrations/20261130060155_all_services_email_notifications.sql');
const serviceEmailFunction = read('supabase/functions/notify-service-request/index.ts');
const villageServiceMigration = read('supabase/migrations/20261130061500_village_service_request_centre.sql');
const villageServiceFunction = read('supabase/functions/notify-village-service-request/index.ts');
const adminFallback = read('admin-workspace-fallback-v37.js');
const appSource = read('app.js');
const villagePlusMigration = read('supabase/migrations/20261129162834_village_plus_additive_features.sql');
const noticeMigration = read('supabase/migrations/20261129163609_notify_residents_of_published_village_content.sql');
const civicWorkflows = read('civic-workflows.js');
const civicMigration = read('supabase/migrations/20261201140000_civic_tenders_and_gram_sabha.sql');
const civicIndexMigration = read('supabase/migrations/20261201150000_civic_workflow_indexes_and_policy_tuning.sql');
const awardMigration = read('supabase/migrations/20261201160000_serialize_project_tender_awards.sql');
const tenderApprovalMigration = read('supabase/migrations/20261201180000_tender_approval_and_email.sql');
const tenderEmailFunction = read('supabase/functions/notify-project-tender/index.ts');
const privacy = read('privacy.html');
const terms = read('terms.html');
const serviceWorkerCacheVersion = Number(sw.match(/const CACHE='chowduvada-shell-v(\d+)'/)?.[1] || 0);

const checks = [
  ['legacy app-v41 interface is active without the citizen overlay', /src="app-v41\.js(?:\?[^\"]*)?"/.test(html) && !html.includes('citizen-app.js') && !html.includes('citizen-app.css')],
  ['resident accessibility controls use device-local preferences', citizenApp.includes('chowduvada-accessibility-v1') && citizenApp.includes('localStorage.setItem(ACCESS_KEY')],
  ['resident skip link and keyboard focus styling exist', citizenApp.includes('citizenSkipLink') && citizenCss.includes('.citizen-skip-link:focus')],
  ['high contrast, larger text and reduced motion controls are wired', citizenApp.includes('data-display-pref="largeText"') && citizenApp.includes('data-display-pref="highContrast"') && citizenApp.includes('data-display-pref="reducedMotion"') && citizenCss.includes('citizen-reduced-motion')],
  ['accessibility preferences do not call external services or alter resident records', !citizenApp.includes('fetch(') && !citizenApp.includes('supabase')],

  ['Our Village discovery section is present and uniquely identified', (html.match(/class="cv-village-explore"/g) || []).length === 1 && html.includes('id="cvVillageExploreTitle"')],
  ['All six Our Village topics expand to reveal additional information', (html.match(/<details class="cv-story-card">/g) || []).length === 6 && (html.match(/class="cv-story-more"/g) || []).length === 6 && html.includes('Tap to view more details')],
  ['Every Our Village topic links to its existing service or community section', (html.match(/class="cv-story-actions"/g) || []).length === 6 && ['data-service-menu-open="agriculture"','data-service-menu-open="complaints"','href="#events"','data-service-menu-open="welfare_schemes"','href="#key-contacts"','href="#connect"'].every(action => html.includes(action))],
  ['Every Our Village topic displays a data/status panel when expanded', (html.match(/class="cv-data-panel"/g) || []).length === 6 && ['anakapalli.ap.gov.in/agriculture/','visakhapatnamdccb.bank.in/PACS','svamitva.nic.in/svamitva/'].every(source => html.includes(source))],
  ['Our Village discovery content is bilingual and contains six story topics', ['LAND & LIVELIHOODS','WATER & ENVIRONMENT','CULTURE & CELEBRATIONS','LEARNING & SKILLS','PLACES & PUBLIC SPACES','PEOPLE & MEMORIES'].every(label => html.includes(label)) && html.includes('data-te="నేల & జీవనోపాధి"')],
  ['Our Village content avoids unverified population counts and private resident data', html.includes('not population counts') && html.includes('No unverified population figures, public phone numbers or personal records')],
  ['dashboard anchor unique', (html.match(/id="dashboard"/g) || []).length === 1],
  ['metrics container', html.includes('id="villageDashboardMetrics"')],
  ['status chart', html.includes('id="villageProjectStatusBars"')],
  ['admin report hidden by default', /id="adminVillageReportBtn"[^>]*hidden/.test(html)],
  ['advanced module loaded', html.includes('advanced.js')],
  ['advanced stylesheet loaded', html.includes('advanced.css')],
  ['PWA shell contains advanced assets', sw.includes('./advanced.js') && sw.includes('./advanced.css')],
  ['Pages copies advanced assets', workflow.includes('advanced.js') && workflow.includes('advanced.css')],
  ['no secret key in browser module', !/(service_role|sb_secret_)/i.test(advanced)],
  ['public dashboard queries filter published records', advanced.includes(".eq('published',true)")],
  ['department assignment remains wired to complaints', app.includes('assigned_department:(v.assigned_department||')],
  ['scheme eligibility remains bilingual', app.includes("currentLanguage()==='te'?'అర్హత: ':'Eligibility: ')")],
  ['PWA uses standalone display', manifest.display === 'standalone'],
  ['service worker allowlists static assets', sw.includes('const STATIC_FILES=new Set(') && sw.includes('if(!isStaticAsset(requestUrl))return;')],
  ['service worker does not cache arbitrary same-origin GETs', sw.includes('Never cache same-origin API, auth, form') && !/caches\.open\(CACHE\).*cache\.put\(request,copy\).*\n\s*\}\)\)\);/.test(sw)],
  ['service worker cache version is upgraded', serviceWorkerCacheVersion > 40],
  ['application startup does not wait on cache cleanup', !/^if\(window\.__portalFreshStart\) await/m.test(app)],
  ['index loads the non-blocking app entrypoint', /type="module"\s+src="app-v41\.js(?:\?[^\"]*)?"/.test(html)],
  ['service worker shell includes the non-blocking app entrypoint', sw.includes('./app-v41.js')],
  ['complaint history and delete handlers use direct DOM collections', app.includes("Array.from(document.querySelectorAll('[data-admin-complaint-detail]')).forEach") && app.includes("Array.from(document.querySelectorAll('[data-complaint-delete]')).forEach")],
  ['admin navigation hides every inactive operation', adminFallback.includes('panel.hidden = !active') && !adminFallback.includes('alwaysVisible')],
  ['admin fallback tab and panel handlers use collection selectors', adminFallback.includes("Array.from(admin.querySelectorAll('[data-admin-tab]')).forEach") && adminFallback.includes("Array.from(admin.querySelectorAll('[data-admin-panel]')).forEach")],
  ['admin forms and saved records have separate views', adminFallback.includes('data-operation-view="create"') && adminFallback.includes('data-operation-view="manage"')],
  ['admin fallback is loaded and included in Pages output', html.includes('admin-workspace-fallback-v37.js') && sw.includes('./admin-workspace-fallback-v37.js') && workflow.includes('admin-workspace-fallback-v37.js')],
  ['privacy deletion statement matches actual no-email flow', privacy.includes('does not send a separate deletion-completion email') && !privacy.includes('A deletion confirmation email is sent')],
  ['privacy page explains static-only offline shell', privacy.includes('static application shell')],
  ['terms warn portal is not emergency response service', terms.includes('not an emergency response service')],
  ['mobile viewport is present', /name="viewport"/.test(html)],
  ['Village Plus module and stylesheet loaded', html.includes('village-plus.js') && html.includes('village-plus.css')],
  ['All Services hub includes all requested service categories', html.includes('Government & public services') && html.includes('Community & livelihood') && html.includes('Key Contacts')],
  ['All Services hub contains 12 service cards', (html.match(/data-service-card/g) || []).length === 12],
  ['All Services search and category filters are wired', html.includes('id="allServicesSearch"') && allServices.includes("addEventListener('input'") && allServices.includes('data-service-filter')],
  ['All Services script is deployed and cached', html.includes('all-services.js') && sw.includes('./all-services.js') && sw.includes("'all-services.js'") && workflow.includes('all-services.js')],
  ['Service request email function enforces authentication and admin authorization', serviceEmailFunction.includes('auth.getUser()') && villageServiceFunction.includes('is_village_admin')],
  ['Service email delivery is idempotent and private', serviceEmailFunction.includes('service_email_delivery') && serviceEmailMigration.includes('enable row level security') && serviceEmailMigration.includes('unique(entity_type, record_id, event_key)')],
  ['Marketplace review history retains rejected submissions', villagePlus.includes("review_status:'rejected'") && villagePlus.includes("eq('review_status','rejected')")],
  ['Portal-managed community submissions request email notifications', villagePlus.includes("sendServiceEmail('directory'") && villagePlus.includes("sendServiceEmail('event'") && app.includes("entity_type:'suggestion'")],
  ['Village Plus assets are in PWA cache', sw.includes('./village-plus.js') && sw.includes('./village-plus.css')],

  ['Village Plus personal tools panel is independently navigable', html.includes('id="village-tools"') && app.includes("'village-tools'")],
  ['Village Plus search excludes private complaint and account panels', villagePlusExperience.includes('PUBLIC_PANELS') && !villagePlusExperience.includes("'complaints'") && !villagePlusExperience.includes("'account'")],
  ['Village Plus personal settings remain browser-local', villagePlusExperience.includes('localStorage') && villagePlusExperience.includes('chowduvada-village-plus-settings-v1')],
  ['Village Plus initializer targets its actual panel and cannot silently skip controls', villagePlusExperience.includes("const root=()=>$('#village-tools')") && html.includes('id="village-tools"')],
  ['Village Plus install and offline status controls exist', html.includes('id="vpInstallApp"') && html.includes('id="vpNetworkStatus"') && villagePlusExperience.includes('beforeinstallprompt')],
  ['Village Plus experience assets included in PWA cache and deployment', sw.includes('./village-plus-experience.js') && sw.includes('./village-plus-experience.css') && workflow.includes('village-plus-experience.js') && workflow.includes('village-plus-experience.css')],

  ['Village Plus assets copied to Pages output', workflow.includes('village-plus.js') && workflow.includes('village-plus.css')],
  ['event registration uses authenticated user scope', villagePlus.includes('user_id:user.id') && villagePlus.includes('event_registrations')],
  ['directory submissions are private until admin publication', villagePlus.includes('published:false') && villagePlus.includes('verified_by:user.id')],
  ['milestones read published records only', villagePlus.includes("from('project_milestones').select") && villagePlus.includes(".eq('published',true)")],
  ['external directory links are restricted to http(s)', villagePlus.includes("['http:','https:']")],
  ['notification preferences scoped to signed-in account', villagePlus.includes("eq('user_id',user.id)") && villagePlus.includes("onConflict:'user_id'")],
  ['notification preferences persist independently from notification feed', html.includes('id="villagePlusPreferences"') && villagePlus.includes("const root=$('#villagePlusPreferences')") && villagePlus.includes("box.querySelectorAll('[data-pref]')")],
  ['directory requires explicit publication consent', html.includes('name="consent_public_contact"') && villagePlus.includes("consent_public_contact:d.get('consent_public_contact')==='on'")],
  ['new feature tables enable row level security', villagePlusMigration.includes('enable row level security') && villagePlusMigration.includes('private.is_admin()')],
  ['notice and event publication create private resident notifications', noticeMigration.includes('notify_published_village_content') && noticeMigration.includes('community_notices') && noticeMigration.includes('event_announcements')],
  ['notification UI supports all implemented categories', app.includes('event_announcement') && app.includes('community_notice') && app.includes('complaint_update')],

  ['Every All Services card opens a dedicated village request form', (html.match(/data-service-open=/g)||[]).length===12 && allServices.includes('function openModal(key)') && allServices.includes('renderServiceFields(key)')],
  ['resident dashboard has private metrics and dedicated navigation', html.includes('id="resident-dashboard"') && app.includes('async function loadResidentDashboard()') && app.includes(".eq('user_id',uid)") && html.includes('resident-dashboard-links')],
  ['Village service requests have resident ownership and admin-only update policies', villageServiceMigration.includes('village_service_requests') && villageServiceMigration.includes('auth.uid()=user_id') && villageServiceMigration.includes('is_village_admin()=true')],
  ['Service request centre stores service-specific fields and private email delivery state', villageServiceMigration.includes('service_details jsonb') && villageServiceMigration.includes('village_service_request_email_delivery') && villageServiceMigration.includes('unique(event_key)')],
  ['Residents can track their own village service requests in service-specific panels', html.includes('id="villageServiceMyRequestsList"') && allServices.includes("select('id,tracking_code,service_key") && allServices.includes("eq('user_id',currentUser.id)") && allServices.includes('village-service-user-panel')],
  ['Admin has a separate service request management panel', html.includes('data-admin-tab="service-requests"') && html.includes('data-admin-panel="service-requests"') && allServices.includes('Save update & notify resident')],
  ['Service email includes service-specific details and excludes private admin notes', villageServiceFunction.includes('service_details') && !villageServiceFunction.includes('request.admin_note')],
  ['Service request email function validates resident ownership or village admin role', villageServiceFunction.includes('auth.getUser(token)') && villageServiceFunction.includes('is_village_admin')],
];

checks.push(
  ['Chowduvada village identity is used in header, footer and sign-in', html.includes('assets/chowduvada-village-icon.webp') && html.includes('చౌడువాడ గ్రామం') && html.includes('auth-village-banner') && (html.split('<b>చౌడువాడ</b>').length - 1) === 2],
  ['Village identity image is cached and registered as a PWA icon', sw.includes('chowduvada-village-icon.webp') && manifest.icons.some(icon => icon.src === 'assets/chowduvada-village-icon.webp')],
  ['legacy interface keeps Smart Village overlay disabled', !html.includes('smart-village-suite.js') && !html.includes('smart-village-suite.css') && !sw.includes('smart-village-suite.js') && workflow.includes('smart-village-suite.js')],
  ['Smart Village service guide supports Telugu and English service discovery', smartVillageSuite.includes('serviceMap') && smartVillageSuite.includes('te-IN') && smartVillageSuite.includes('data-service-open=')],
  ['Project explorer reads published records only', smartVillageSuite.includes("from('development_projects').select('*').eq('published',true)")],
  ['Project transparency avoids combined budgets and hides completed project budgets', smartVillageSuite.includes('Current project budget') && smartVillageSuite.includes('completed?null:p.budget_amount') && !smartVillageSuite.includes('reduce((sum,p)=>sum+Number(p.budget_amount')],
  ['Smart Village public exports exclude resident personal data', smartVillageSuite.includes('chowduvada-published-projects-') && !smartVillageSuite.includes('contact_phone') && !smartVillageSuite.includes('applicant_name')],
  ['Dedicated civic workflows are loaded, cached and deployed', html.includes('civic-workflows.js?v=7') && sw.includes('./civic-workflows.js') && workflow.includes('civic-workflows.js')],
  ['Current project budgets render as separate project-wise table rows', app.includes('project-budget-register') && app.includes('project-budget-table') && app.includes('budgetRows.map')],
  ['Admin tender awards show a project-wise budget and contractor bid register', civicWorkflows.includes('civicTenderProjectRegister') && civicWorkflows.includes('Plans</th>') && civicWorkflows.includes('Contractor submissions & work plans')],
  ['Tender proposals require explicit administrator approval before award', civicWorkflows.includes('value="approved"') && civicWorkflows.includes('Approve proposal') && tenderApprovalMigration.includes("tender_row.status <> 'approved'")],
  ['Admin tender awards refresh live when contractors submit or update plans', civicWorkflows.includes("on('postgres_changes'") && tenderApprovalMigration.includes('alter publication supabase_realtime add table public.project_tenders')],
  ['Tender submission and status changes invoke contractor email notifications', civicWorkflows.includes("functions.invoke('notify-project-tender'") && civicWorkflows.includes('sendTenderEmail') && tenderEmailFunction.includes('project_tender_email_delivery')],
  ['Contractors have a direct sign-in path and a budget-capped tender submission form', civicWorkflows.includes('Sign in / create contractor account') && civicWorkflows.includes('data-tender-form=') && civicWorkflows.includes('submitTender') && civicWorkflows.includes('technical_proposal')],
  ['Admin tender panel has a manual refresh action and clear contractor submission instructions', civicWorkflows.includes('civicTenderRefreshBtn') && civicWorkflows.includes('Refresh contractor submissions') && civicWorkflows.includes('Ask contractors to sign in')],
  ['Announcements are admin-published and resident read-only', civicWorkflows.includes("from('public_notices')") && civicWorkflows.includes(".eq('published',true)") && !civicWorkflows.includes("from('public_notices').insert")],
  ['Contractor tender submissions enforce project budgets and deadlines', civicMigration.includes('validate_project_tender_budget') && civicMigration.includes('new.proposed_amount>project_row.budget_amount') && civicWorkflows.includes('amount>Number(project.budget_amount)')],
  ['Tender awards are administrator-only and close competing bids', civicMigration.includes('award_project_tender') && civicMigration.includes('public.is_village_admin()') && civicMigration.includes("set status='rejected'") && civicWorkflows.includes("rpc('award_project_tender'")],
  ['Contractor progress updates require an awarded contractor and admin approval', civicMigration.includes('awarded_contractor_user_id=(select auth.uid())') && civicMigration.includes('project_contractor_updates_admin_update') && civicWorkflows.includes('Approve & publish')],
  ['Development project cards link to budget-capped tenders and show approved contractor updates', app.includes('data-civic-project-tender') && app.includes("from('project_contractor_updates')") && app.includes("eq('status','approved')") && app.includes('contractorUpdates') && civicWorkflows.includes('openTenders(projectId)')],
  ['Gram Sabha meetings are admin managed and public registration is capacity checked', civicMigration.includes('gram_sabha_meetings_admin_insert') && civicMigration.includes('private.apply_gram_sabha_seat_count') && civicMigration.includes('for update;') && civicWorkflows.includes("from('gram_sabha_registrations').insert")],
  ['Gram Sabha seat registrations prevent duplicate accounts and overbooking', civicMigration.includes('unique(meeting_id,user_id)') && civicMigration.includes('meeting_row.registered_seats+new.seats_requested>meeting_row.seats_total') && civicWorkflows.includes('remaining_seats')],
  ['Civic workflow foreign keys are indexed and tender email claims are cached per statement', civicIndexMigration.includes('project_tenders_contractor_user_idx') && civicIndexMigration.includes('gram_sabha_registrations_user_id_idx') && civicIndexMigration.includes('(select auth.jwt())')],
  ['Only one contractor can win each project even when administrators award bids concurrently', awardMigration.indexOf('select * into project_row') < awardMigration.indexOf("status='awarded'") && awardMigration.includes('for update')]
);
for (const [name, passed] of checks) console.log((passed ? 'PASS ' : 'FAIL ') + name);
if (checks.some(([, passed]) => !passed)) process.exit(1);
console.log('Static validation passed: ' + checks.length + ' checks.');
