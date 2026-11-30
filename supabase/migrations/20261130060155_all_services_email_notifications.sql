alter table public.community_directory
  add column if not exists review_status text not null default 'pending';
update public.community_directory
set review_status = case when published then 'approved' else 'pending' end
where review_status = 'pending';
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'community_directory_review_status_check'
      and conrelid = 'public.community_directory'::regclass
  ) then
    alter table public.community_directory
      add constraint community_directory_review_status_check
      check (review_status in ('pending','approved','rejected'));
  end if;
end $$;
create index if not exists community_directory_review_status_created_idx
  on public.community_directory(review_status, created_at desc);
create table if not exists public.service_email_delivery (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('directory','event','suggestion')),
  record_id uuid not null,
  event_key text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  delivery_status text not null default 'pending' check (delivery_status in ('pending','sent')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  constraint service_email_delivery_event_unique unique(entity_type, record_id, event_key)
);
alter table public.service_email_delivery enable row level security;
revoke all on public.service_email_delivery from anon, authenticated;
grant all on public.service_email_delivery to service_role;
create index if not exists service_email_delivery_user_created_idx
  on public.service_email_delivery(user_id, created_at desc);