alter table public.listings add constraint listings_workspace_property_id_key
  unique (workspace_id, property_id, id);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.relms_workspace(),
  property_id uuid not null,
  listing_id uuid,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 200),
  phone text not null check (char_length(phone) <= 40 and phone ~ '^\+?[0-9 ().-]+$'
    and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15),
  source_channel text not null check (char_length(btrim(source_channel)) between 1 and 100),
  status text not null default 'new' check (status in ('new', 'contacted', 'viewing', 'closed')),
  notes text check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  foreign key (workspace_id, property_id) references public.properties(workspace_id, id) on delete cascade,
  foreign key (workspace_id, property_id, listing_id)
    references public.listings(workspace_id, property_id, id) on delete set null (listing_id)
);
create index leads_property_idx on public.leads(workspace_id, property_id, created_at desc);
create index leads_listing_idx on public.leads(workspace_id, property_id, listing_id);

alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant select, insert on public.leads to authenticated;
create policy workspace_access on public.leads for all to authenticated
  using (workspace_id = (select public.relms_workspace()))
  with check (workspace_id = (select public.relms_workspace()));

alter table public.properties alter column status set default 'pending_post';
update public.properties p
set status = case
  when p.status in ('sold', 'rented') then 'closed'
  when exists (
    select 1 from public.listings l join public.listing_posts post
      on (post.workspace_id, post.listing_id) = (l.workspace_id, l.id)
    where (l.workspace_id, l.property_id) = (p.workspace_id, p.id)
  ) then 'posted'
  else 'pending_post'
end::public.property_status
where p.status in ('available', 'selling', 'renting', 'reserved', 'sold', 'rented');

update public.listings l
set status = 'published'
where l.status in ('draft', 'pending_approval')
  and exists (
    select 1 from public.listing_posts post
    where (post.workspace_id, post.listing_id) = (l.workspace_id, l.id)
  );

create function public.relpos_after_post() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare target_property uuid;
begin
  update public.listings
    set status = case when status in ('draft', 'pending_approval') then 'published' else status end
    where (workspace_id, id) = (new.workspace_id, new.listing_id)
    returning property_id into target_property;

  update public.properties set status = 'posted'
    where (workspace_id, id) = (new.workspace_id, target_property)
      and status in ('pending_post', 'available', 'selling', 'renting', 'reserved');
  return new;
end;
$$;
create trigger relpos_post_workflow after insert on public.listing_posts
  for each row execute function public.relpos_after_post();

create function public.relpos_after_lead() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  update public.properties set status = 'has_leads'
    where (workspace_id, id) = (new.workspace_id, new.property_id)
      and status in ('pending_post', 'posted', 'available', 'selling', 'renting', 'reserved');
  return new;
end;
$$;
create trigger relpos_lead_workflow after insert on public.leads
  for each row execute function public.relpos_after_lead();

create function public.relpos_lead_channels()
returns table (channel text, lead_count bigint)
language sql stable security invoker set search_path = '' as $$
  select source_channel, count(*)
  from public.leads
  where workspace_id = (select public.relms_workspace())
  group by source_channel
  order by count(*) desc, source_channel
  limit 1
$$;
revoke execute on function public.relpos_lead_channels() from public, anon;
grant execute on function public.relpos_lead_channels() to authenticated;

create function public.relpos_property_channels(target_property uuid)
returns table (channel text)
language sql stable security invoker set search_path = '' as $$
  select distinct post.channel
  from public.listings l join public.listing_posts post
    on (post.workspace_id, post.listing_id) = (l.workspace_id, l.id)
  where l.property_id = target_property and l.workspace_id = (select public.relms_workspace())
  order by post.channel
$$;
revoke execute on function public.relpos_property_channels(uuid) from public, anon;
grant execute on function public.relpos_property_channels(uuid) to authenticated;
