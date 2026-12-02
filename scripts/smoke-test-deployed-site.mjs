const base = new URL(process.env.PORTAL_URL || 'https://narsing-s.github.io/Chowduvada-digital-seva-community/');
const timeoutMs = 15000;
const concurrency = 6;
const failures = [];
const checked = [];
const origin = base.origin;

if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password) {
  console.error('PORTAL_URL must be an HTTP(S) URL without embedded credentials.');
  process.exit(1);
}
if (base.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(base.hostname)) {
  console.error('The deployed portal monitor requires HTTPS.');
  process.exit(1);
}
if (!base.pathname.endsWith('/')) base.pathname += '/';

async function fetchChecked(url, label, expectedType) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': 'Chowduvada-Portal-Monitor/2.0' },
    });
    const finalUrl = new URL(response.url);
    checked.push({ label, status: response.status, path: finalUrl.pathname });
    if (!response.ok) {
      failures.push(`${label}: HTTP ${response.status} (${url.pathname})`);
      return null;
    }
    if (finalUrl.origin !== origin) {
      failures.push(`${label}: redirected outside the configured portal origin`);
      return null;
    }
    if (expectedType && !response.headers.get('content-type')?.toLowerCase().includes(expectedType)) {
      failures.push(`${label}: unexpected content type (${response.headers.get('content-type') || 'missing'})`);
      return null;
    }
    return response;
  } catch (error) {
    failures.push(`${label}: ${error.name === 'AbortError' ? 'request timed out' : error.message} (${url.pathname})`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const homepage = await fetchChecked(base, 'Portal homepage', 'text/html');
if (homepage) {
  const html = await homepage.text();
  for (const marker of ['Chowduvada', 'app-v41.js', 'manifest.webmanifest', 'id="dashboard"', 'id="complaints"']) {
    if (!html.includes(marker)) failures.push(`Homepage is missing expected marker: ${marker}`);
  }
  if (!/data-te=["'][^"']+["']/.test(html)) failures.push('Homepage is missing bilingual Telugu content markers.');

  const assetUrls = new Map();
  const sensitiveKeys = new Set(['password', 'access_token', 'refresh_token', 'service_role', 'sb_secret']);
  for (const match of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["'][^>]*>/gi)) {
    const raw = match[1];
    if (!raw || /^(?:data:|mailto:|#|javascript:)/i.test(raw)) continue;
    let url;
    try {
      url = new URL(raw, homepage.url);
    } catch {
      failures.push(`Homepage contains an invalid asset URL: ${raw.slice(0, 100)}`);
      continue;
    }
    for (const key of url.searchParams.keys()) {
      if (sensitiveKeys.has(key.toLowerCase())) failures.push(`Asset URL contains a sensitive query parameter: ${key}`);
    }
    if (url.origin !== origin) continue; // External fonts and libraries are not portal-owned assets.
    assetUrls.set(url.href, { url, label: 'Local asset', expectedType: url.pathname.endsWith('.css') ? 'text/css' : undefined });
  }

  const requiredAssets = [
    ['app-v41.js', 'text/javascript'],
    ['styles.css', 'text/css'],
    ['service-worker.js', 'javascript'],
    ['manifest.webmanifest', 'application/manifest+json'],
    ['advanced.js', 'javascript'],
    ['village-plus.js', 'javascript'],
    ['all-services.js', 'javascript'],
    ['civic-workflows.js', 'javascript'],
  ];
  for (const [path, expectedType] of requiredAssets) {
    const url = new URL(path, base);
    assetUrls.set(url.href, { url, label: `Required asset ${path}`, expectedType });
  }

  const assets = [...assetUrls.values()];
  let next = 0;
  async function worker() {
    while (next < assets.length) {
      const item = assets[next++];
      const response = await fetchChecked(item.url, item.label, item.expectedType);
      if (!response) continue;
      if (item.url.pathname.endsWith('manifest.webmanifest')) {
        try {
          const manifest = await response.json();
          if (manifest.display !== 'standalone') failures.push('PWA manifest is not configured for standalone display');
          if (manifest.start_url && new URL(manifest.start_url, base).origin !== origin) failures.push('PWA start_url points outside the portal origin');
        } catch {
          failures.push('PWA manifest is not valid JSON');
        }
      } else if (item.url.pathname.endsWith('service-worker.js')) {
        const source = await response.text();
        if (!source.includes('const STATIC_FILES=new Set(') || !source.includes('if(!isStaticAsset(requestUrl))return;')) {
          failures.push('Service worker is missing the static-only cache allowlist guard');
        }
      } else if (/\.(?:js|css)$/.test(item.url.pathname)) {
        const body = await response.text();
        if (!body.trim()) failures.push(`Required asset is empty: ${item.url.pathname}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, assets.length) }, worker));
}

console.log(`Checked ${checked.length} portal endpoints/assets.`);
for (const item of checked) console.log(`OK ${item.status} ${item.label}: ${item.path}`);
if (failures.length) {
  console.error('Portal smoke monitor failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('Portal smoke monitor passed.');
}
