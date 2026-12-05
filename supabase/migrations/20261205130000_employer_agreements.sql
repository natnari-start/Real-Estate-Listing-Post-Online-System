create table public.employers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.relms_workspace(),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  kind text not null check (kind in ('owner','agency','coordinator','other')),
  contact text check (char_length(contact) <= 500),
  active boolean not null default true,
  agreement_revision bigint not null default 0,
  unique (workspace_id, id)
);

create table public.condition_categories (
  code text primary key,
  label text not null
);

create table public.condition_items (
  code text primary key,
  category_code text not null references public.condition_categories(code),
  label text not null,
  value_kind text not null check (value_kind in ('text','boolean','number','percentage','price_bands')),
  unit text,
  currency text
);

insert into public.condition_categories values
  ('scope','ขอบเขตงาน'), ('compensation','ค่าตอบแทน');

insert into public.condition_items values
  ('scope','scope','ขอบเขตงาน','text',null,null),
  ('viewing_confirmation','scope','ต้องยืนยันก่อนนัดชม','boolean',null,null),
  ('salary','compensation','มีเงินเดือนประจำ','boolean',null,null),
  ('application_fee','compensation','ค่าสมัคร','number','บาท','THB'),
  ('rent_commission','compensation','ค่าคอมงานเช่า','price_bands','บาท/เดือน','THB'),
  ('sale_commission','compensation','ค่าคอมงานขาย','percentage','%',null),
  ('payment_terms','compensation','เงื่อนไขการจ่าย','text',null,null);

-- Each version is a complete snapshot. Its end is the next start (exclusive).
create table public.employer_agreements (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  employer_id uuid not null,
  effective_from date not null check (isfinite(effective_from)),
  source_note text check (char_length(source_note) <= 2000),
  unique (workspace_id, id),
  unique (workspace_id, employer_id, effective_from),
  foreign key (workspace_id, employer_id) references public.employers(workspace_id,id)
);

create table public.employer_conditions (
  workspace_id uuid not null,
  agreement_id uuid not null,
  item_code text not null references public.condition_items(code),
  value jsonb not null,
  primary key (workspace_id,agreement_id,item_code),
  foreign key (workspace_id,agreement_id) references public.employer_agreements(workspace_id,id)
);

create table public.property_agreements (
  workspace_id uuid not null,
  property_id uuid primary key,
  agreement_id uuid not null,
  accepted_on date not null check (isfinite(accepted_on)),
  foreign key (workspace_id,property_id) references public.properties(workspace_id,id) on delete cascade,
  foreign key (workspace_id,agreement_id) references public.employer_agreements(workspace_id,id)
);

create index property_agreements_version_idx on public.property_agreements(workspace_id,agreement_id);

-- Existing RELPOS gives workspace membership through profiles. The provisioner
-- sets workspace_id = auth.uid() for the workspace owner; no staff roles exist.
do $$
declare name text;
begin
  foreach name in array array['employers','employer_agreements','employer_conditions','property_agreements'] loop
    execute format('alter table public.%I enable row level security',name);
    execute format('revoke all on public.%I from public, anon, authenticated',name);
    execute format('grant select on public.%I to authenticated',name);
    execute format('create policy owner_read on public.%I for select to authenticated using
      (workspace_id = (select public.relms_workspace()) and workspace_id = (select auth.uid()))',name);
  end loop;
  foreach name in array array['condition_categories','condition_items'] loop
    execute format('alter table public.%I enable row level security',name);
    execute format('revoke all on public.%I from public, anon, authenticated',name);
    execute format('grant select on public.%I to authenticated',name);
    execute format('create policy catalog_read on public.%I for select to authenticated using
      ((select public.relms_workspace()) is not null)',name);
  end loop;
end;
$$;

grant insert (name,kind,contact,active), update (name,kind,contact,active) on public.employers to authenticated;
create policy owner_insert on public.employers for insert to authenticated
  with check (workspace_id = (select public.relms_workspace()) and workspace_id = (select auth.uid()));
create policy owner_update on public.employers for update to authenticated
  using (workspace_id = (select public.relms_workspace()) and workspace_id = (select auth.uid()))
  with check (workspace_id = (select public.relms_workspace()) and workspace_id = (select auth.uid()));

create function public.publish_employer_agreement(
  target_employer uuid, starts_on date, terms jsonb, reference_note text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  workspace uuid := public.relms_workspace();
  version_id uuid;
  item record;
  band jsonb;
  floor_amount numeric;
  ceiling_amount numeric;
  previous_ceiling numeric;
begin
  if workspace is null or workspace is distinct from auth.uid() then
    raise exception 'Agreement management requires workspace ownership' using errcode = '42501';
  end if;
  -- Updating the same row serializes version creation and assignment, including
  -- when callers run in a stricter transaction isolation level.
  update public.employers set agreement_revision = agreement_revision + 1
    where workspace_id = workspace and id = target_employer and active;
  if not found then raise exception 'Active employer not found'; end if;
  if starts_on is null or not isfinite(starts_on) or exists (
    select 1 from public.employer_agreements
    where workspace_id = workspace and employer_id = target_employer and effective_from >= starts_on
  ) or exists (
    select 1 from public.property_agreements pa
    join public.employer_agreements ea on (ea.workspace_id,ea.id) = (pa.workspace_id,pa.agreement_id)
    where ea.workspace_id = workspace and ea.employer_id = target_employer and pa.accepted_on >= starts_on
  ) then
    raise exception 'Version must start after prior versions and existing assignments';
  end if;
  if jsonb_typeof(terms) is distinct from 'object' or terms = '{}'::jsonb then
    raise exception 'Terms must be a nonempty object';
  end if;
  insert into public.employer_agreements(workspace_id,employer_id,effective_from,source_note)
    values (workspace,target_employer,starts_on,reference_note) returning id into version_id;
  for item in select j.key,j.value,i.value_kind from jsonb_each(terms) j
    left join public.condition_items i on i.code = j.key
  loop
    case item.value_kind
      when 'text' then
        if jsonb_typeof(item.value) <> 'string' or char_length(btrim(item.value #>> '{}')) not between 1 and 4000 then
          raise exception 'Invalid text term: %',item.key;
        end if;
      when 'boolean' then
        if jsonb_typeof(item.value) <> 'boolean' then raise exception 'Invalid boolean term: %',item.key; end if;
      when 'number', 'percentage' then
        if jsonb_typeof(item.value) <> 'number' then raise exception 'Invalid numeric term: %',item.key; end if;
        if (item.value #>> '{}')::numeric < 0 or
           (item.value_kind = 'percentage' and (item.value #>> '{}')::numeric > 100) then
          raise exception 'Numeric term out of range: %',item.key;
        end if;
      when 'price_bands' then
        if jsonb_typeof(item.value) <> 'array' then raise exception 'Expected an array of bands'; end if;
        if jsonb_array_length(item.value) not between 1 and 30 then raise exception 'Invalid number of bands'; end if;
        previous_ceiling := 0;
        for band in select value from jsonb_array_elements(item.value)
        loop
          if jsonb_typeof(band->'min') is distinct from 'number' or
             coalesce(jsonb_typeof(band->'max'),'missing') not in ('number','null') or
             jsonb_typeof(band->'percent') is distinct from 'number' then raise exception 'Invalid band'; end if;
          floor_amount := (band->>'min')::numeric;
          ceiling_amount := (band->>'max')::numeric;
          if previous_ceiling is null or floor_amount <> previous_ceiling or
             ceiling_amount <= floor_amount or (band->>'percent')::numeric not between 0 and 100 then
            raise exception 'Bands must be contiguous and ascending';
          end if;
          previous_ceiling := ceiling_amount;
        end loop;
        if previous_ceiling is not null then raise exception 'Last band must have an open upper bound'; end if;
      else raise exception 'Unknown condition: %',item.key;
    end case;
    insert into public.employer_conditions values (workspace,version_id,item.key,item.value);
  end loop;
  return version_id;
end;
$$;

create function public.assign_property_agreement(target_property uuid, target_employer uuid, received_on date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  workspace uuid := public.relms_workspace();
  version_id uuid;
begin
  if workspace is null or workspace is distinct from auth.uid() then
    raise exception 'Agreement management requires workspace ownership' using errcode = '42501';
  end if;
  -- Updating the same row serializes version creation and assignment, including
  -- when callers run in a stricter transaction isolation level.
  update public.employers set agreement_revision = agreement_revision + 1
    where workspace_id = workspace and id = target_employer and active;
  if not found then raise exception 'Active employer not found'; end if;
  if received_on is null or not isfinite(received_on) then raise exception 'Invalid acceptance date'; end if;
  select id into version_id from public.employer_agreements
    where workspace_id = workspace and employer_id = target_employer and effective_from <= received_on
    order by effective_from desc limit 1;
  if version_id is null then raise exception 'No agreement in effect on the acceptance date'; end if;
  insert into public.property_agreements values (workspace,target_property,version_id,received_on);
  return version_id;
end;
$$;

revoke execute on function public.publish_employer_agreement(uuid,date,jsonb,text),
  public.assign_property_agreement(uuid,uuid,date) from public, anon;
grant execute on function public.publish_employer_agreement(uuid,date,jsonb,text),
  public.assign_property_agreement(uuid,uuid,date) to authenticated;
