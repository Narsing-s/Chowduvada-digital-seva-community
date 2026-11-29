alter table public.notification_preferences rename column event_reminders to event_announcements;
alter table public.resident_notifications alter column complaint_id drop not null;
alter table public.resident_notifications alter column update_id drop not null;
alter table public.resident_notifications add column if not exists category text not null default 'complaint_update'
 check(category in ('complaint_update','community_notice','event_announcement'));
alter table public.resident_notifications add column if not exists source_id uuid;
create index if not exists resident_notifications_user_created_idx on public.resident_notifications(user_id,created_at desc);

create or replace function private.notify_published_village_content()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare notification_category text; notification_body text; preference_column text;
begin
 if new.published is distinct from true then return new; end if;
 if tg_table_name='public_notices' then
  notification_category := 'community_notice'; notification_body := new.body; preference_column := 'community_notices';
 elsif tg_table_name='village_events' then
  notification_category := 'event_announcement'; notification_body := coalesce(new.description,'A new village event has been announced.'); preference_column := 'event_announcements';
 else return new;
 end if;
 insert into public.resident_notifications(user_id,title,body,category,source_id)
 select p.id,
  case when notification_category='community_notice' then 'Village notice · '||new.title else 'Village event · '||new.title end,
  left(coalesce(notification_body,''),2000),notification_category,new.id
 from public.profiles p
 left join public.notification_preferences np on np.user_id=p.id
 where case when preference_column='community_notices' then coalesce(np.community_notices,true) else coalesce(np.event_announcements,true) end;
 return new;
end;
$function$;
revoke all on function private.notify_published_village_content() from public,anon,authenticated;
drop trigger if exists notify_published_village_notice_insert on public.public_notices;
create trigger notify_published_village_notice_insert after insert on public.public_notices for each row when(new.published=true) execute function private.notify_published_village_content();
drop trigger if exists notify_published_village_notice_publish on public.public_notices;
create trigger notify_published_village_notice_publish after update of published on public.public_notices for each row when(new.published=true and old.published is distinct from true) execute function private.notify_published_village_content();
drop trigger if exists notify_published_village_event_insert on public.village_events;
create trigger notify_published_village_event_insert after insert on public.village_events for each row when(new.published=true) execute function private.notify_published_village_content();
drop trigger if exists notify_published_village_event_publish on public.village_events;
create trigger notify_published_village_event_publish after update of published on public.village_events for each row when(new.published=true and old.published is distinct from true) execute function private.notify_published_village_content();
