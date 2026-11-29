import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

const html = read('index.html');
const app = read('app.js');
const sw = read('service-worker.js');
const workflow = read('.github/workflows/deploy-pages.yml');
const manifest = JSON.parse(read('manifest.webmanifest'));
const advanced = read('advanced.js');

const checks = [
  ['dashboard anchor unique', (html.match(/id="dashboard"/g) || []).length === 1],
  ['metrics container', html.includes('id="villageDashboardMetrics"')],
  ['status chart', html.includes('id="villageProjectStatusBars"')],
  ['admin report hidden', /id="adminVillageReportBtn"[^>]*hidden/.test(html)],
  ['module loaded', html.includes('advanced.js')],
  ['stylesheet loaded', html.includes('advanced.css')],
  ['service worker caches assets', sw.includes('./advanced.js') && sw.includes('./advanced.css')],
  ['Pages copies assets', workflow.includes('advanced.js') && workflow.includes('advanced.css')],
  ['no secret key in browser module', !/(service_role|sb_secret_)/i.test(advanced)],
  ['public queries filter published', advanced.includes(".eq('published',true)")],
  ['department assignment wired to complaints', app.includes('assigned_department:(v.assigned_department||')],
  ['scheme eligibility displayed bilingually', app.includes("currentLanguage()==='te'?'అర్హత: ':'Eligibility: '")],
  ['PWA standalone', manifest.display === 'standalone']
];

for (const [name, passed] of checks) {
  console.log((passed ? 'PASS ' : 'FAIL ') + name);
}

if (checks.some(([, passed]) => !passed)) {
  process.exit(1);
}

console.log('Static validation passed: ' + checks.length + ' checks.');
