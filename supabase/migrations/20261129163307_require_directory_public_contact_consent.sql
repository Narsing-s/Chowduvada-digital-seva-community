alter table public.community_directory add column if not exists consent_public_contact boolean not null default false;
drop policy if exists community_directory_submit_own on public.community_directory;
create policy community_directory_submit_own on public.community_directory
for insert to authenticated with check (
 submitted_by=(select auth.uid())
 and published=false and verified_at is null and verified_by is null
 and consent_public_contact=true
);
