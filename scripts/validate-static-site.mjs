import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

const html = read('index.html');
const app = read('app.js');
const sw = read('service-worker.js');
const workflow = read('.github/workflows/deploy-pages.yml');
const manifest = JSON.parse(read('manifest.webmanifest'));
const advanced = read('advanced.js');
const privacy = read('privacy.html');
const terms = read('terms.html');

const checks = [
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
  ['service worker cache version is upgraded', /chowduvada-shell-v30/.test(sw)],
  ['privacy deletion statement matches actual no-email flow', privacy.includes('does not send a separate deletion-completion email') && !privacy.includes('A deletion confirmation email is sent')],
  ['privacy page explains static-only offline shell', privacy.includes('static application shell')],
  ['terms warn portal is not emergency response service', terms.includes('not an emergency response service')],
  ['mobile viewport is present', /name="viewport"/.test(html)]
];

for (const [name, passed] of checks) console.log((passed ? 'PASS ' : 'FAIL ') + name);
if (checks.some(([, passed]) => !passed)) process.exit(1);
console.log('Static validation passed: ' + checks.length + ' checks.');
