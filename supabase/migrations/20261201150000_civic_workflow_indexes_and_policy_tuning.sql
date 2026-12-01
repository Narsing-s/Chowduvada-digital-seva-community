-- Civic workflow foreign-key indexes and policy evaluation tuning.
create index if not exists development_projects_awarded_contractor_user_idx on public.development_projects(awarded_contractor_user_id);
create index if not exists gram_sabha_meetings_created_by_idx on public.gram_sabha_meetings(created_by);
create index if not exists gram_sabha_registrations_user_id_idx on public.gram_sabha_registrations(user_id);
create index if not exists project_tenders_contractor_user_idx on public.project_tenders(contractor_user_id);
create index if not exists project_tenders_reviewed_by_idx on public.project_tenders(reviewed_by);
create index if not exists project_contractor_updates_contractor_user_idx on public.project_contractor_updates(contractor_user_id);
create index if not exists project_contractor_updates_reviewed_by_idx on public.project_contractor_updates(reviewed_by);

drop policy if exists project_tenders_submit_own on public.project_tenders;
create policy project_tenders_submit_own on public.project_tenders for insert to authenticated with check(
 contractor_user_id=(select auth.uid())
 and lower(contact_email)=lower(coalesce((select auth.jwt())->>'email',''))
 and status='submitted' and admin_review is null and reviewed_by is null and reviewed_at is null
 and exists(select 1 from public.development_projects p where p.id=project_id and p.published=true and p.tender_open=true and p.status<>'completed' and p.budget_amount is not null and proposed_amount<=p.budget_amount and (p.tender_deadline is null or p.tender_deadline>now()))
);
