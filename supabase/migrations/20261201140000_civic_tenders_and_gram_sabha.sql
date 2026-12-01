-- Additive civic workflows for announcements, project tenders and Gram Sabha.
-- Existing records and request workflows are preserved.

alter table public.development_projects
  add column if not exists tender_open boolean not null default false,
  add column if not exists tender_deadline timestamptz,
  add column if not exists awarded_contractor_user_id uuid references auth.users(id) on delete set null,
  add column if not exists awarded_contractor_name text,
  add column if not exists awarded_amount numeric(14,2),
  add column if not exists contract_awarded_at timestamptz;

create table if not exists public.project_tenders (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.development_projects(id) on delete cascade,
 contractor_user_id uuid not null references auth.users(id) on delete cascade,
 company_name text not null check(char_length(company_name) between 2 and 160),
 contact_person text not null check(char_length(contact_person) between 2 and 120),
 contact_email text not null,
 contact_phone text not null check(char_length(contact_phone) between 7 and 24),
 proposed_amount numeric(14,2) not null check(proposed_amount > 0),
 completion_days integer not null check(completion_days between 1 and 3650),
 technical_proposal text not null check(char_length(technical_proposal) between 30 and 6000),
 status text not null default 'submitted' check(status in ('submitted','under_review','shortlisted','awarded','rejected')),
 admin_review text,
 reviewed_by uuid references auth.users(id) on delete set null,
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(project_id,contractor_user_id)
);
create index if not exists project_tenders_project_status_idx on public.project_tenders(project_id,status,created_at desc);
alter table public.project_tenders enable row level security;
drop policy if exists project_tenders_read_own_or_admin on public.project_tenders;
create policy project_tenders_read_own_or_admin on public.project_tenders for select to authenticated using(contractor_user_id=(select auth.uid()) or public.is_village_admin()=true);
drop policy if exists project_tenders_submit_own on public.project_tenders;
create policy project_tenders_submit_own on public.project_tenders for insert to authenticated with check(
 contractor_user_id=(select auth.uid())
 and lower(contact_email)=lower(coalesce(auth.jwt()->>'email',''))
 and status='submitted' and admin_review is null and reviewed_by is null and reviewed_at is null
 and exists(select 1 from public.development_projects p where p.id=project_id and p.published=true and p.tender_open=true and p.status<>'completed' and p.budget_amount is not null and proposed_amount<=p.budget_amount and (p.tender_deadline is null or p.tender_deadline>now()))
);
drop policy if exists project_tenders_admin_update on public.project_tenders;
create policy project_tenders_admin_update on public.project_tenders for update to authenticated using(public.is_village_admin()=true) with check(public.is_village_admin()=true);
revoke all on public.project_tenders from anon;
grant select,insert,update on public.project_tenders to authenticated;

create or replace function private.validate_project_tender_budget()
returns trigger language plpgsql security definer set search_path='' as $$
declare project_row public.development_projects%rowtype;
begin
 select * into project_row from public.development_projects where id=new.project_id;
 if not found or project_row.published is distinct from true or project_row.tender_open is distinct from true
   or project_row.status='completed' or project_row.budget_amount is null
   or new.proposed_amount>project_row.budget_amount
   or (project_row.tender_deadline is not null and project_row.tender_deadline<=now()) then
   raise exception 'This tender is closed or the proposed amount exceeds the published project budget.';
 end if;
 return new;
end;
$$;
revoke all on function private.validate_project_tender_budget() from public,anon,authenticated;
drop trigger if exists validate_project_tender_budget on public.project_tenders;
create trigger validate_project_tender_budget before insert or update of project_id,proposed_amount on public.project_tenders for each row execute function private.validate_project_tender_budget();

create or replace function public.award_project_tender(p_tender_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare tender_row public.project_tenders%rowtype; project_row public.development_projects%rowtype;
begin
 if coalesce(public.is_village_admin(),false) is not true then raise exception 'Administrator access required.'; end if;
 select * into tender_row from public.project_tenders where id=p_tender_id for update;
 if not found then raise exception 'Tender submission not found.'; end if;
 if tender_row.status in ('rejected','awarded') then raise exception 'This tender is no longer eligible for award.'; end if;
 if exists(select 1 from public.project_tenders where project_id=tender_row.project_id and status='awarded' and id<>p_tender_id) then raise exception 'A contractor has already been awarded this project.'; end if;
 select * into project_row from public.development_projects where id=tender_row.project_id for update;
 if not found or project_row.budget_amount is null or tender_row.proposed_amount>project_row.budget_amount then
  raise exception 'The project budget is missing or the tender is over budget.';
 end if;
 update public.project_tenders set status='rejected',reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
  where project_id=tender_row.project_id and id<>p_tender_id and status<>'awarded';
 update public.project_tenders set status='awarded',reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
  where id=p_tender_id;
 update public.development_projects set awarded_contractor_user_id=tender_row.contractor_user_id,
  awarded_contractor_name=tender_row.company_name,awarded_amount=tender_row.proposed_amount,contract_awarded_at=now(),tender_open=false
  where id=tender_row.project_id;
 return tender_row.project_id;
end;
$$;
revoke all on function public.award_project_tender(uuid) from public,anon;
grant execute on function public.award_project_tender(uuid) to authenticated;

create table if not exists public.project_contractor_updates (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.development_projects(id) on delete cascade,
 contractor_user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(title) between 3 and 160),
 details text not null check(char_length(details) between 10 and 3000),
 progress_percent integer not null check(progress_percent between 0 and 100),
 evidence_url text check(evidence_url is null or evidence_url ~ '^https?://'),
 status text not null default 'submitted' check(status in ('submitted','approved','rejected')),
 published boolean not null default false,
 reviewed_by uuid references auth.users(id) on delete set null,
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists project_contractor_updates_project_created_idx on public.project_contractor_updates(project_id,created_at desc);
alter table public.project_contractor_updates enable row level security;
drop policy if exists project_contractor_updates_read on public.project_contractor_updates;
create policy project_contractor_updates_read on public.project_contractor_updates for select to anon,authenticated using(published=true or contractor_user_id=(select auth.uid()) or public.is_village_admin()=true);
drop policy if exists project_contractor_updates_submit on public.project_contractor_updates;
create policy project_contractor_updates_submit on public.project_contractor_updates for insert to authenticated with check(contractor_user_id=(select auth.uid()) and status='submitted' and published=false and reviewed_by is null and exists(select 1 from public.development_projects p where p.id=project_id and p.awarded_contractor_user_id=(select auth.uid())));
drop policy if exists project_contractor_updates_admin_update on public.project_contractor_updates;
create policy project_contractor_updates_admin_update on public.project_contractor_updates for update to authenticated using(public.is_village_admin()=true) with check(public.is_village_admin()=true);
grant select,insert,update on public.project_contractor_updates to anon,authenticated;

create table if not exists public.gram_sabha_meetings (
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(title) between 3 and 180),
 meeting_type text not null default 'General Gram Sabha',
 starts_at timestamptz not null,
 venue text not null check(char_length(venue) between 2 and 220),
 agenda text not null check(char_length(agenda) between 10 and 6000),
 chaired_by text,
 member_capacity integer not null check(member_capacity between 1 and 10000),
 seats_total integer not null check(seats_total between 1 and 10000),
 public_registration_allowed boolean not null default true,
 leader_registration_allowed boolean not null default true,
 registration_open boolean not null default true,
 published boolean not null default false,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(seats_total<=member_capacity)
);
create index if not exists gram_sabha_meetings_public_date_idx on public.gram_sabha_meetings(published,starts_at);
alter table public.gram_sabha_meetings enable row level security;
drop policy if exists gram_sabha_meetings_public_read on public.gram_sabha_meetings;
create policy gram_sabha_meetings_public_read on public.gram_sabha_meetings for select to anon,authenticated using(published=true or public.is_village_admin()=true);
drop policy if exists gram_sabha_meetings_admin_insert on public.gram_sabha_meetings;
create policy gram_sabha_meetings_admin_insert on public.gram_sabha_meetings for insert to authenticated with check(public.is_village_admin()=true and created_by=(select auth.uid()));
drop policy if exists gram_sabha_meetings_admin_update on public.gram_sabha_meetings;
create policy gram_sabha_meetings_admin_update on public.gram_sabha_meetings for update to authenticated using(public.is_village_admin()=true) with check(public.is_village_admin()=true);
grant select on public.gram_sabha_meetings to anon,authenticated;
grant insert,update on public.gram_sabha_meetings to authenticated;

create table if not exists public.gram_sabha_registrations (
 id uuid primary key default gen_random_uuid(),
 meeting_id uuid not null references public.gram_sabha_meetings(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 participant_name text not null check(char_length(participant_name) between 2 and 120),
 participant_type text not null check(participant_type in ('public','leader')),
 ward_or_area text,
 seats_requested integer not null default 1 check(seats_requested between 1 and 5),
 status text not null default 'registered' check(status in ('registered','cancelled','attended')),
 created_at timestamptz not null default now(),
 unique(meeting_id,user_id)
);
create index if not exists gram_sabha_registrations_meeting_status_idx on public.gram_sabha_registrations(meeting_id,status);
alter table public.gram_sabha_registrations enable row level security;
drop policy if exists gram_sabha_registrations_read_own_admin on public.gram_sabha_registrations;
create policy gram_sabha_registrations_read_own_admin on public.gram_sabha_registrations for select to authenticated using(user_id=(select auth.uid()) or public.is_village_admin()=true);
drop policy if exists gram_sabha_registrations_admin_update on public.gram_sabha_registrations;
create policy gram_sabha_registrations_admin_update on public.gram_sabha_registrations for update to authenticated using(public.is_village_admin()=true) with check(public.is_village_admin()=true);
grant select,update on public.gram_sabha_registrations to authenticated;

create or replace function public.register_gram_sabha_seat(p_meeting_id uuid,p_participant_name text,p_participant_type text,p_ward_or_area text,p_seats_requested integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare meeting_row public.gram_sabha_meetings%rowtype; occupied integer; new_id uuid;
begin
 if auth.uid() is null then raise exception 'Please sign in to reserve a Gram Sabha seat.'; end if;
 if char_length(trim(coalesce(p_participant_name,''))) not between 2 and 120 then raise exception 'Enter your full name.'; end if;
 if p_participant_type not in ('public','leader') then raise exception 'Choose public or village leader registration.'; end if;
 if p_seats_requested not between 1 and 5 then raise exception 'You can reserve between 1 and 5 seats.'; end if;
 select * into meeting_row from public.gram_sabha_meetings where id=p_meeting_id and published=true for update;
 if not found or meeting_row.registration_open is distinct from true or meeting_row.starts_at<=now() then raise exception 'Registration is closed for this meeting.'; end if;
 if p_participant_type='public' and meeting_row.public_registration_allowed is distinct from true then raise exception 'Public registration is not open.'; end if;
 if p_participant_type='leader' and meeting_row.leader_registration_allowed is distinct from true then raise exception 'Leader registration is not open.'; end if;
 select coalesce(sum(seats_requested),0)::integer into occupied from public.gram_sabha_registrations where meeting_id=p_meeting_id and status in ('registered','attended');
 if occupied+p_seats_requested>meeting_row.seats_total then raise exception 'Not enough seats are available.'; end if;
 insert into public.gram_sabha_registrations(meeting_id,user_id,participant_name,participant_type,ward_or_area,seats_requested)
 values(p_meeting_id,auth.uid(),trim(p_participant_name),p_participant_type,nullif(trim(coalesce(p_ward_or_area,'')),''),p_seats_requested)
 returning id into new_id;
 return new_id;
end;
$$;
revoke all on function public.register_gram_sabha_seat(uuid,text,text,text,integer) from public,anon;
grant execute on function public.register_gram_sabha_seat(uuid,text,text,text,integer) to authenticated;

create or replace function public.gram_sabha_seat_counts(p_meeting_id uuid)
returns table(registered_seats integer,remaining_seats integer)
language sql stable security definer set search_path='' as $$
 select coalesce(sum(r.seats_requested) filter(where r.status in ('registered','attended')),0)::integer,
  greatest(m.seats_total-coalesce(sum(r.seats_requested) filter(where r.status in ('registered','attended')),0),0)::integer
 from public.gram_sabha_meetings m
 left join public.gram_sabha_registrations r on r.meeting_id=m.id
 where m.id=p_meeting_id and m.published=true
 group by m.id,m.seats_total;
$$;
revoke all on function public.gram_sabha_seat_counts(uuid) from public;
grant execute on function public.gram_sabha_seat_counts(uuid) to anon,authenticated;

create or replace function public.set_civic_workflow_updated_at()
returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end; $$;
revoke all on function public.set_civic_workflow_updated_at() from public,anon,authenticated;
drop trigger if exists gram_sabha_meetings_updated_at on public.gram_sabha_meetings;
create trigger gram_sabha_meetings_updated_at before update on public.gram_sabha_meetings for each row execute function public.set_civic_workflow_updated_at();

-- Prevent an administrator from opening tendering without a published, budgeted, active project.
create or replace function private.guard_project_tender_settings()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.tender_open=true and (new.published is distinct from true or new.budget_amount is null or new.budget_amount<=0 or new.status='completed') then
  raise exception 'Publish the project, enter a positive budget and keep it incomplete before opening tendering.';
 end if;
 if new.budget_amount is distinct from old.budget_amount and exists(
  select 1 from public.project_tenders t where t.project_id=new.id and t.status in ('submitted','under_review','shortlisted') and (new.budget_amount is null or t.proposed_amount>new.budget_amount)
 ) then raise exception 'The new project budget is below one or more active tender proposals.'; end if;
 return new;
end;
$$;
revoke all on function private.guard_project_tender_settings() from public,anon,authenticated;
drop trigger if exists guard_project_tender_settings on public.development_projects;
create trigger guard_project_tender_settings before update of tender_open,published,budget_amount,status on public.development_projects for each row execute function private.guard_project_tender_settings();

-- Do not let a meeting's seat limit be reduced below existing active reservations.
create or replace function private.guard_gram_sabha_seat_capacity()
returns trigger language plpgsql security definer set search_path='' as $$
declare occupied integer;
begin
 if new.seats_total is distinct from old.seats_total then
  select coalesce(sum(seats_requested),0)::integer into occupied from public.gram_sabha_registrations
   where meeting_id=old.id and status in ('registered','attended');
  if new.seats_total<occupied then raise exception 'Seat capacity cannot be lower than the number of registered or attended seats.'; end if;
 end if;
 return new;
end;
$$;
revoke all on function private.guard_gram_sabha_seat_capacity() from public,anon,authenticated;
drop trigger if exists guard_gram_sabha_seat_capacity on public.gram_sabha_meetings;
create trigger guard_gram_sabha_seat_capacity before update of seats_total on public.gram_sabha_meetings for each row execute function private.guard_gram_sabha_seat_capacity();
