-- Additive Village Plus tables. Existing portal tables and rows are untouched.
create table if not exists public.notification_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 complaint_updates boolean not null default true,
 community_notices boolean not null default true,
 event_reminders boolean not null default true,
 updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
create policy notification_preferences_read_own on public.notification_preferences for select to authenticated using(user_id=(select auth.uid()));
create policy notification_preferences_insert_own on public.notification_preferences for insert to authenticated with check(user_id=(select auth.uid()));
create policy notification_preferences_update_own on public.notification_preferences for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
grant select,insert,update on public.notification_preferences to authenticated;

create table if not exists public.project_milestones (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.development_projects(id) on delete cascade,
 title text not null check(char_length(title) between 3 and 160),
 title_te text, description text, description_te text,
 status text not null default 'planned' check(status in ('planned','in_progress','completed','delayed')),
 target_date date, completed_at timestamptz,
 display_order integer not null default 100,
 published boolean not null default false,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists project_milestones_project_order_idx on public.project_milestones(project_id,display_order,created_at);
alter table public.project_milestones enable row level security;
create policy project_milestones_public_read on public.project_milestones for select to anon,authenticated using((published=true and exists(select 1 from public.development_projects p where p.id=project_id and p.published=true)) or (select private.is_admin()));
create policy project_milestones_admin_insert on public.project_milestones for insert to authenticated with check((select private.is_admin()));
create policy project_milestones_admin_update on public.project_milestones for update to authenticated using((select private.is_admin())) with check((select private.is_admin()));
create policy project_milestones_admin_delete on public.project_milestones for delete to authenticated using((select private.is_admin()));
grant select on public.project_milestones to anon,authenticated;
grant insert,update,delete on public.project_milestones to authenticated;

create table if not exists public.event_registrations (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.village_events(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 attendee_count integer not null default 1 check(attendee_count between 1 and 10),
 note text check(note is null or char_length(note)<=500),
 status text not null default 'registered' check(status in ('registered','cancelled')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(event_id,user_id)
);
create index if not exists event_registrations_event_status_idx on public.event_registrations(event_id,status);
alter table public.event_registrations enable row level security;
create policy event_registrations_read_own_or_admin on public.event_registrations for select to authenticated using(user_id=(select auth.uid()) or (select private.is_admin()));
create policy event_registrations_insert_own on public.event_registrations for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.village_events e where e.id=event_id and e.published=true and e.starts_at>now()));
create policy event_registrations_update_own_or_admin on public.event_registrations for update to authenticated using(user_id=(select auth.uid()) or (select private.is_admin())) with check(user_id=(select auth.uid()) or (select private.is_admin()));
grant select,insert,update on public.event_registrations to authenticated;

create table if not exists public.community_directory (
 id uuid primary key default gen_random_uuid(),
 submitted_by uuid references auth.users(id) on delete set null,
 business_name text not null check(char_length(business_name) between 2 and 140),
 category text not null check(char_length(category) between 2 and 60),
 description text check(description is null or char_length(description)<=1200),
 area text check(area is null or char_length(area)<=120),
 phone text check(phone is null or char_length(phone)<=24),
 website_url text check(website_url is null or website_url ~ '^https?://'),
 published boolean not null default false,
 verified_at timestamptz, verified_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index if not exists community_directory_public_idx on public.community_directory(category,business_name) where published=true;
alter table public.community_directory enable row level security;
create policy community_directory_public_read on public.community_directory for select to anon,authenticated using(published=true or submitted_by=(select auth.uid()) or (select private.is_admin()));
create policy community_directory_submit_own on public.community_directory for insert to authenticated with check(submitted_by=(select auth.uid()) and published=false and verified_at is null and verified_by is null);
create policy community_directory_admin_update on public.community_directory for update to authenticated using((select private.is_admin())) with check((select private.is_admin()));
create policy community_directory_admin_delete on public.community_directory for delete to authenticated using((select private.is_admin()));
grant select on public.community_directory to anon,authenticated;
grant insert on public.community_directory to authenticated;
grant update,delete on public.community_directory to authenticated;

create or replace function public.set_additive_feature_updated_at()
returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end;
$$;
revoke all on function public.set_additive_feature_updated_at() from public,anon,authenticated;
create trigger notification_preferences_updated_at before update on public.notification_preferences for each row execute function public.set_additive_feature_updated_at();
create trigger project_milestones_updated_at before update on public.project_milestones for each row execute function public.set_additive_feature_updated_at();
create trigger event_registrations_updated_at before update on public.event_registrations for each row execute function public.set_additive_feature_updated_at();
create trigger community_directory_updated_at before update on public.community_directory for each row execute function public.set_additive_feature_updated_at();
