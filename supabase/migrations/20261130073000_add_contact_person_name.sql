alter table public.emergency_contacts add column if not exists contact_name text;
comment on column public.emergency_contacts.contact_name is 'Name of the verified person for this public contact role';
