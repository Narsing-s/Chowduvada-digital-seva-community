# Operational hardening setup

These additions are isolated from the resident-facing pages and do not alter the current portal UI.

## 1. Supabase backup verification

The scheduled GitHub Action checks the Supabase Management API for the newest completed physical backup and fails if it is older than 36 hours.

Add these GitHub Actions repository secrets:
- `SUPABASE_ACCESS_TOKEN`: a scoped Supabase personal access token with the `backups_read` permission for the correct project.
- `SUPABASE_PROJECT_REF`: the Chowduvada Supabase project reference (do not reuse a project reference from another app).

Until both secrets exist, the workflow reports a skip; it does not claim backups are verified. On plans without managed physical backups, arrange a separate scheduled logical export and off-site retention. A metadata check is not a restore test; schedule a restore drill into a separate project.

## 2. Complaint escalation reminders

The additive migration creates a private, service-role-only idempotency ledger. The Edge Function sends a daily digest to the configured administrator mailbox for still-open complaints at 7-day age intervals (7, 14, 21 days, and so on). It includes tracking code, subject, status, age, ward and priority; it does not send resident phone numbers, addresses or complaint descriptions.

Before activation:
1. Review and apply `supabase/migrations/20261202100000_complaint_escalation_reminders.sql` to the correct Supabase project after a database backup.
2. Deploy `supabase/functions/notify-complaint-escalations` using the Supabase CLI.
3. Set these Edge Function secrets: `COMPLAINT_ESCALATION_CRON_SECRET`, `COMPLAINT_ESCALATION_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.
4. Add GitHub Actions repository secrets `COMPLAINT_ESCALATION_FUNCTION_URL` (the deployed function endpoint) and `COMPLAINT_ESCALATION_CRON_SECRET` (same strong random secret as the Edge Function).
5. Run the workflow manually once with a test case before enabling routine operation.

The reminder function does not change complaint status, assign cases, send messages to residents, or expose a new UI. It only emails the configured administrator recipient. If the migration/function/secrets are not configured, reminders are not active.

## 3. Regression checks

The quality workflow checks that the new backup and escalation scripts remain syntactically valid and that the migration/function keep their private access boundaries. Existing sign-in, resident complaint visibility and admin authorization remain governed by the current RLS policies.

## 4. Recovery and privacy

Never commit Supabase access tokens, service-role keys, SMTP credentials or cron secrets. A backup should be restored only into a separate recovery project during a drill; do not automate production restore operations.
