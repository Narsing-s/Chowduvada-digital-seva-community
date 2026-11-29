-- Additive indexes for existing notification and village-content foreign-key queries.
-- No records or existing row-level security policies are changed.
create index if not exists resident_notifications_user_created_idx on public.resident_notifications (user_id, created_at desc);
create index if not exists resident_notifications_complaint_idx on public.resident_notifications (complaint_id);
create index if not exists village_life_content_created_by_idx on public.village_life_content (created_by) where created_by is not null;
create index if not exists village_life_content_updated_by_idx on public.village_life_content (updated_by) where updated_by is not null;
