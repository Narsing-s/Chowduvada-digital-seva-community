import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const migration = read("supabase/migrations/20261202100000_complaint_escalation_reminders.sql");
const fn = read("supabase/functions/notify-complaint-escalations/index.ts");
const backup = read("scripts/verify-supabase-backups.mjs");
const backupWorkflow = read(".github/workflows/supabase-backup-verification.yml");
const escalationWorkflow = read(".github/workflows/complaint-escalation-reminders.yml");
const checks = [
  ["escalation ledger is additive and idempotent", migration.includes("create table if not exists public.village_service_request_escalation_delivery") && migration.includes("unique (complaint_id, reminder_stage)")],
  ["escalation ledger is private to service role", migration.includes("enable row level security") && migration.includes("revoke all on public.village_service_request_escalation_delivery from anon, authenticated") && migration.includes("to service_role")],
  ["scheduled function requires a private cron secret", fn.includes('req.headers.get("x-cron-secret")') && fn.includes('supplied !== expected')],
  ["escalation query only selects overdue open complaints", fn.includes('.in("status", openStatuses).lte("created_at", cutoff)') && fn.includes('"needs_information"')],
  ["escalation sends digest without resident contact fields", fn.includes("SERVICE_REQUEST_ESCALATION_EMAIL") && !fn.includes("contact_phone") && !fn.includes("contact_email")],
  ["backup checker uses read-only Supabase backup listing", backup.includes("/database/backups") && !backup.includes("restore-pitr") && !backup.includes("POST")],
  ["backup checker verifies completed backup freshness", backup.includes('item.status === "COMPLETED"') && backup.includes("ageHours > 36")],
  ["backup check has scheduled workflow", backupWorkflow.includes('cron: "43 2 * * *"') && backupWorkflow.includes("SUPABASE_ACCESS_TOKEN") && backupWorkflow.includes("SUPABASE_PROJECT_REF")],
  ["escalation scheduler skips safely until secrets are configured", escalationWorkflow.includes("SERVICE_REQUEST_ESCALATION_FUNCTION_URL") && escalationWorkflow.includes("SERVICE_REQUEST_ESCALATION_CRON_SECRET") && escalationWorkflow.includes("::notice::")],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); if (!ok) failed++; }
if (failed) process.exit(1);
console.log(`Passed ${checks.length} operational-hardening checks.`);
