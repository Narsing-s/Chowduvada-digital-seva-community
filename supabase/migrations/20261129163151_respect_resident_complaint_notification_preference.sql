-- Respect resident preference when creating in-app complaint status notifications.
create or replace function private.notify_resident_complaint_update()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
 if new.public_note is null or length(btrim(new.public_note))=0 then return new; end if;
 insert into public.resident_notifications(user_id,complaint_id,update_id,title,body)
 select c.user_id,c.id,new.id,'Complaint update · '||coalesce(c.tracking_code,'Chowduvada'),new.public_note
 from public.complaints c
 where c.id=new.complaint_id and c.user_id is not null
 and coalesce((select np.complaint_updates from public.notification_preferences np where np.user_id=c.user_id),true)=true
 on conflict(update_id) do nothing;
 return new;
end;
$function$;
