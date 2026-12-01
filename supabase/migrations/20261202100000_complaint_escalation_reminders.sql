-- Additive, private idempotency ledger for scheduled overdue-complaint reminders.
-- No existing complaint rows or status values are changed.
create table if not exists public.complaint_escalation_delivery (
  id bigint generated always as identity primary key,
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  reminder_stage integer not null check (reminder_stage >= 1),
  delivered_at timestamptz not null default now(),
  constraint complaint_escalation_delivery_once unique (complaint_id, reminder_stage)
);

alter table public.complaint_escalation_delivery enable row level security;
revoke all on public.complaint_escalation_delivery from anon, authenticated;
grant select, insert, update, delete on public.complaint_escalation_delivery to service_role;

grant usage, select on sequence public.complaint_escalation_delivery_id_seq to service_role;
