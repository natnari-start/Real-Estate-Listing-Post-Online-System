create type public.property_status as enum ('available','selling','renting','reserved','sold','rented','withdrawn');
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  workspace_id uuid not null,
  display_name text not null default ''
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
create policy own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));

create function public.create_relms_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, workspace_id) values (new.id, new.id);
  return new;
end;
$$;
revoke execute on function public.create_relms_profile() from public, anon, authenticated;
create trigger relms_new_user after insert on auth.users
for each row execute function public.create_relms_profile();
insert into public.profiles (id, workspace_id) select id, id from auth.users on conflict do nothing;

create function public.relms_workspace() returns uuid
language sql stable security invoker set search_path = '' as $$
  select workspace_id from public.profiles where id = (select auth.uid())
$$;
revoke execute on function public.relms_workspace() from public, anon;
grant execute on function public.relms_workspace() to authenticated;

create table public.owners (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null default public.relms_workspace(),
 full_name text not null,
 phone text, line_id text, notes text,
 unique(workspace_id,id)
);
create table public.properties (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null default public.relms_workspace(),
 owner_id uuid,
 title text not null, property_type text not null, project_name text,
 address text, province text, district text,
 condition text check (condition in ('new','resale')),
 status public.property_status not null default 'available',
 price_sale numeric check (price_sale >= 0), price_rent numeric check (price_rent >= 0),
 terms text, area_sqm numeric check (area_sqm >= 0), land_area_sqwa numeric check (land_area_sqwa >= 0),
 bedrooms integer check (bedrooms >= 0), bathrooms integer check (bathrooms >= 0),
 parking integer check (parking >= 0), age_years integer check (age_years >= 0),
 facilities text, highlights text, transport text, media_urls text,
 document_status text, viewing_instructions text,
 next_followup_at timestamptz,
 created_at timestamptz not null default now(),
 unique(workspace_id,id),
 foreign key(workspace_id,owner_id) references public.owners(workspace_id,id)
);
create index properties_followup_idx on public.properties(workspace_id,next_followup_at);
create table public.call_logs (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null default public.relms_workspace(),
 property_id uuid not null,
 agent_id uuid default auth.uid() references public.profiles on delete set null,
 called_at timestamptz not null default now(),
 result text not null check (result in ('connected','no_answer','wrong_number','still_available','sold','rented','changed_mind','appointment')),
 notes text, next_followup_at timestamptz, property_status public.property_status,
 foreign key(workspace_id,property_id) references public.properties(workspace_id,id) on delete cascade
);
create index call_logs_property_idx on public.call_logs(workspace_id,property_id,called_at desc);
create index call_logs_today_idx on public.call_logs(workspace_id,called_at);
create table public.listings (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null default public.relms_workspace(),
 property_id uuid not null, title text not null, content text not null,
 status text not null default 'draft' check (status in ('draft','pending_approval','published','expired','closed')),
 created_at timestamptz not null default now(),
 unique(workspace_id,id),
 foreign key(workspace_id,property_id) references public.properties(workspace_id,id) on delete cascade
);
create index listings_property_idx on public.listings(workspace_id,property_id);
create table public.listing_posts (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null default public.relms_workspace(),
 listing_id uuid not null, channel text not null, post_url text, posted_at timestamptz not null default now(),
 foreign key(workspace_id,listing_id) references public.listings(workspace_id,id) on delete cascade
);
create index listing_posts_listing_idx on public.listing_posts(workspace_id,listing_id);
create table public.coordination_logs (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null default public.relms_workspace(),
 property_id uuid not null, channel text not null, subject text not null, content text,
 occurred_at timestamptz not null default now(),
 foreign key(workspace_id,property_id) references public.properties(workspace_id,id) on delete cascade
);
create index coordination_property_idx on public.coordination_logs(workspace_id,property_id,occurred_at desc);
create table public.tasks (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null default public.relms_workspace(),
 property_id uuid not null, title text not null, due_at timestamptz,
 status text not null default 'pending' check (status in ('pending','in_progress','done','cancelled')),
 foreign key(workspace_id,property_id) references public.properties(workspace_id,id) on delete cascade
);
create index tasks_workspace_idx on public.tasks(workspace_id,status,property_id);

do $$
declare table_name text;
begin
 foreach table_name in array array['owners','properties','call_logs','listings','listing_posts','coordination_logs','tasks'] loop
  execute format('alter table public.%I enable row level security', table_name);
  execute format('revoke all on public.%I from anon, authenticated', table_name);
  execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
  execute format('create policy workspace_access on public.%I for all to authenticated using (workspace_id = (select public.relms_workspace())) with check (workspace_id = (select public.relms_workspace()))', table_name);
 end loop;
end $$;
revoke insert, update, delete on public.call_logs from authenticated;
grant insert(property_id,result,notes,next_followup_at,property_status) on public.call_logs to authenticated;

create function public.apply_relms_call() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 update public.properties set
   next_followup_at = new.next_followup_at,
   status = coalesce(new.property_status,status)
 where id = new.property_id and workspace_id = new.workspace_id;
 if not found then raise exception 'Property unavailable'; end if;
 return new;
end;
$$;
create trigger relms_call_update after insert on public.call_logs
for each row execute function public.apply_relms_call();

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('property-media','property-media',false,10485760,array['image/jpeg','image/png','image/webp']);
create policy relms_media_workspace on storage.objects for all to authenticated
using (bucket_id = 'property-media' and (storage.foldername(name))[1] = (select public.relms_workspace())::text)
with check (bucket_id = 'property-media' and (storage.foldername(name))[1] = (select public.relms_workspace())::text);

alter publication supabase_realtime add table public.properties, public.call_logs;
