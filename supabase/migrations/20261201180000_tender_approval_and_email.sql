-- Add an explicit administrator approval stage and private email-delivery idempotency.
create table if not exists public.project_tender_email_delivery (
 id uuid primary key default gen_random_uuid(),
 tender_id uuid not null references public.project_tenders(id) on delete cascade,
 event_key text not null,
 recipient_email text not null,
 delivery_status text not null default 'pending' check (delivery_status in ('pending','sent','failed')),
 sent_at timestamptz,
 error_code text,
 created_at timestamptz not null default now(),
 unique(tender_id,event_key)
);
alter table public.project_tender_email_delivery enable row level security;
revoke all on public.project_tender_email_delivery from anon, authenticated;
grant all on public.project_tender_email_delivery to service_role;

alter table public.project_tenders drop constraint if exists project_tenders_status_check;
alter table public.project_tenders add constraint project_tenders_status_check
 check (status in ('submitted','under_review','shortlisted','approved','awarded','rejected'));

-- Only an administrator-approved proposal can be awarded.
create or replace function public.award_project_tender(p_tender_id uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare tender_row public.project_tenders%rowtype; project_row public.development_projects%rowtype;
begin
 if coalesce(public.is_village_admin(),false) is not true then raise exception 'Administrator access required.'; end if;
 select * into tender_row from public.project_tenders where id=p_tender_id for update;
 if not found then raise exception 'Tender submission not found.'; end if;
 if tender_row.status in ('rejected','awarded') then raise exception 'This tender is no longer eligible for award.'; end if;
 if tender_row.status <> 'approved' then raise exception 'Approve the contractor proposal before awarding the contract.'; end if;
 select * into project_row from public.development_projects where id=tender_row.project_id for update;
 if not found or project_row.budget_amount is null or tender_row.proposed_amount>project_row.budget_amount then
  raise exception 'The project budget is missing or the tender is over budget.';
 end if;
 if exists(select 1 from public.project_tenders where project_id=tender_row.project_id and status='awarded' and id<>p_tender_id) then
  raise exception 'A contractor has already been awarded this project.';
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

-- Stream contractor submissions and status changes to authorised admin workspaces.
do $$
begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='project_tenders') then
  alter publication supabase_realtime add table public.project_tenders;
 end if;
end $$;
