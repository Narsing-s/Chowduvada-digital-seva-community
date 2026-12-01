const token = process.env.SUPABASE_ACCESS_TOKEN;
const projectRef = process.env.SUPABASE_PROJECT_REF;
if (!token || !projectRef) {
  console.log("SKIPPED: Set GitHub Actions secrets SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF to enable backup verification.");
  process.exit(0);
}
if (!/^[a-z0-9]{15,30}$/.test(projectRef)) {
  console.error("SUPABASE_PROJECT_REF does not look like a valid project reference.");
  process.exit(1);
}

const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/backups`, {
  headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  signal: AbortSignal.timeout(20000),
});
if (!response.ok) {
  const body = await response.text();
  console.error(`Supabase backup API returned HTTP ${response.status}: ${body.slice(0, 500)}`);
  process.exit(1);
}
const payload = await response.json();
const backups = Array.isArray(payload.backups) ? payload.backups : [];
const completed = backups.filter(item => item.status === "COMPLETED" && item.inserted_at)
  .sort((a, b) => Date.parse(b.inserted_at) - Date.parse(a.inserted_at));
if (!completed.length) {
  console.error("No completed physical backups were returned. Confirm the Supabase plan and backup configuration; free-tier projects may need scheduled logical exports.");
  process.exit(1);
}
const latest = completed[0];
const ageHours = (Date.now() - Date.parse(latest.inserted_at)) / 3600000;
console.log(`Latest completed backup: ${latest.inserted_at}; age ${ageHours.toFixed(1)} hours; PITR enabled: ${Boolean(payload.pitr_enabled)}`);
if (!Number.isFinite(ageHours) || ageHours > 36) {
  console.error("Backup is older than the 36-hour monitoring threshold.");
  process.exit(1);
}
console.log("Backup freshness check passed. This verifies backup metadata, not a successful restore; perform periodic restore drills separately.");
