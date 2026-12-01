# Operational hardening setup

These additions do not alter the resident-facing UI or existing request workflows.

## Supabase backup verification
The scheduled GitHub Action checks the newest completed physical backup and flags backups older than 36 hours.
Configure GitHub Actions secrets:
- `SUPABASE_ACCESS_TOKEN`: scoped Supabase personal access token with `backups_read` permission.
- `SUPABASE_PROJECT_REF`: this portal's Supabase project reference.

Without both secrets the workflow reports a skip, not a successful verification. If the plan has no managed physical backups, arrange a scheduled logical export with off-site retention. Metadata verification is not a restore test; test restores in a separate project.

## Overdue service-request reminders
The actual portal schema stores submissions in `public.village_service_requests`. The additive migration creates a private service-role-only idempotency ledger referencing this table. The Edge Function emails the configured administrator a daily digest when open requests reach 7-day intervals. It includes tracking code, service title/type, status, age and ward/area, but excludes resident names, contact details and request descriptions.

Before activation:
1. Take a backup and apply `supabase/migrations/20261202100000_complaint_escalation_reminders.sql` to the correct Supabase project.
2. Deploy `supabase/functions/notify-complaint-escalations` using the Supabase CLI.
3. Set Edge Function secrets: `SERVICE_REQUEST_ESCALATION_CRON_SECRET`, `SERVICE_REQUEST_ESCALATION_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`.
4. Set GitHub Actions secrets: `SERVICE_REQUEST_ESCALATION_FUNCTION_URL` and `SERVICE_REQUEST_ESCALATION_CRON_SECRET` (same strong random secret).
5. Run the workflow manually and verify the test digest before relying on scheduled reminders.

The function never changes request statuses, assigns requests or contacts residents. It sends email only to the configured administrator. It remains inactive until the migration, deployment and secrets are configured.

## Privacy and recovery
Never commit tokens, service-role keys, SMTP credentials or cron secrets. Restore backups only into a separate recovery project. A metadata check is not a restore drill.
