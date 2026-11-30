-- Village-specific request centre: every All Services card creates a private trackable portal request.
create table if not exists public.village_service_requests (
 id uuid primary key default gen_random_uuid(),
 tracking_code text not null unique,
 user_id uuid not null references auth.users(id) on delete cascade,
 service_key text not null check (service_key in ('announcements','complaints','tenders','gram_sabha','public_works','welfare_schemes','citizen_services','taxes_payments','community_events','marketplace','local_jobs','agriculture')),
 service_title text not null,
 applicant_name text not null,
 contact_email text not null,
 contact_phone text,
 subject text not null,
 description text not null,
 ward_or_area text,
 reference_number text,
 service_details jsonb not null default '{}'::jsonb,
 status text not null default 'submitted' check (status in ('submitted','under_review','needs_information','approved','in_progress','completed','rejected','closed')),
 admin_note text,
 public_update text,
 assigned_to text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 resolved_at timestamptz
);
alter table public.village_service_requests add column if not exists service_details jsonb not null default '{}'::jsonb;
create index if not exists village_service_requests_user_created_idx on public.village_service_requests(user_id,created_at desc);
create index if not exists village_service_requests_status_created_idx on public.village_service_requests(status,created_at desc);
alter table public.village_service_requests enable row level security;
drop policy if exists "Residents create their own village service requests" on public.village_service_requests;
create policy "Residents create their own village service requests" on public.village_service_requests for insert to authenticated with check (auth.uid()=user_id and lower(contact_email)=lower(coalesce(auth.jwt()->>'email','')) and status='submitted' and admin_note is null and public_update is null and assigned_to is null);
drop policy if exists "Residents view their own village service requests" on public.village_service_requests;
create policy "Residents view their own village service requests" on public.village_service_requests for select to authenticated using (auth.uid()=user_id or public.is_village_admin()=true);
drop policy if exists "Village admins update service requests" on public.village_service_requests;
create policy "Village admins update service requests" on public.village_service_requests for update to authenticated using (public.is_village_admin()=true) with check (public.is_village_admin()=true);
revoke all on public.village_service_requests from anon;
grant select,insert,update on public.village_service_requests to authenticated;
create table if not exists public.village_service_request_email_delivery (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references public.village_service_requests(id) on delete cascade,
 event_key text not null,
 delivery_status text not null default 'pending' check (delivery_status in ('pending','sent')),
 created_at timestamptz not null default now(),
 sent_at timestamptz,
 constraint village_service_request_email_event_unique unique(event_key)
);
alter table public.village_service_request_email_delivery enable row level security;
revoke all on public.village_service_request_email_delivery from anon,authenticated;
grant all on public.village_service_request_email_delivery to service_role;
