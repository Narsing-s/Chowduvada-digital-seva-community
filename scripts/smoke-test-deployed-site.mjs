const base = new URL(process.env.PORTAL_URL || 'https://narsing-s.github.io/Chowduvada-digital-seva-community/');
const timeoutMs = 15000;
const failures = [];
const checked = [];

async function fetchChecked(url, label) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { redirect: 'follow', signal: controller.signal, headers: { 'user-agent': 'Chowduvada-Portal-Monitor/1.0' } });
    checked.push({ label, url: response.url, status: response.status });
    if (!response.ok) failures.push(`${label}: HTTP ${response.status} (${url})`);
    return response;
  } catch (error) {
    failures.push(`${label}: ${error.name === 'AbortError' ? 'request timed out' : error.message} (${url})`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const page = await fetchChecked(base, 'Portal homepage');
if (page?.ok) {
  const html = await page.text();
  for (const marker of ['Chowduvada', 'app-v41.js', 'manifest.webmanifest']) {
    if (!html.includes(marker)) failures.push(`Homepage is missing expected marker: ${marker}`);
  }

  const refs = new Set();
  for (const match of html.matchAll(/<(?:script|link)\\b[^>]*(?:src|href)=[\"']([^\"']+)[\"'][^>]*>/gi)) {
    const raw = match[1];
    if (!raw || /^(?:https?:|data:|mailto:|#|javascript:)/i.test(raw)) continue;
    const url = new URL(raw, page.url);
    if (url.origin === new URL(page.url).origin) refs.add(url.href);
  }
  for (const required of ['service-worker.js', 'manifest.webmanifest']) refs.add(new URL(required, page.url).href);

  for (const url of refs) {
    const result = await fetchChecked(url, 'Local asset');
    if (result?.ok && url.endsWith('manifest.webmanifest')) {
      try {
        const manifest = await result.json();
        if (manifest.display !== 'standalone') failures.push('PWA manifest is not configured for standalone display');
      } catch {
        failures.push('PWA manifest is not valid JSON');
      }
    }
  }
}

console.log(`Checked ${checked.length} portal endpoints/assets.`);
for (const item of checked) console.log(`OK ${item.status} ${item.label}: ${item.url}`);
if (failures.length) {
  console.error('Portal smoke monitor failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('Portal smoke monitor passed.');
}
