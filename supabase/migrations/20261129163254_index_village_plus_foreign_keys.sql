create index if not exists community_directory_submitted_by_idx on public.community_directory(submitted_by);
create index if not exists community_directory_verified_by_idx on public.community_directory(verified_by);
create index if not exists event_registrations_user_idx on public.event_registrations(user_id);
create index if not exists project_milestones_created_by_idx on public.project_milestones(created_by);
