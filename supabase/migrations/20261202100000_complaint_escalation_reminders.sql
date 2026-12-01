-- Private idempotency ledger for overdue village service-request reminders.
-- Additive only: existing requests and resident-facing behaviour are unchanged.
create table if not exists public.village_service_request_escalation_delivery (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.village_service_requests(id) on delete cascade,
  reminder_stage integer not null check (reminder_stage >= 1),
  delivered_at timestamptz not null default now(),
  constraint village_service_request_escalation_once unique (request_id, reminder_stage)
);
alter table public.village_service_request_escalation_delivery enable row level security;
revoke all on public.village_service_request_escalation_delivery from anon, authenticated;
grant select, insert, update, delete on public.village_service_request_escalation_delivery to service_role;
grant usage, select on sequence public.village_service_request_escalation_delivery_id_seq to service_role;
