alter table public.properties add column form_details jsonb not null default '{}'::jsonb
  check (jsonb_typeof(form_details) = 'object');

create table public.relpos_form_submissions (
  form_id text not null,
  response_id text not null,
  workspace_id uuid not null,
  property_id uuid references public.properties(id) on delete set null,
  submitted_at timestamptz not null,
  file_ids text[] not null,
  sync_status text not null check (sync_status in ('pending', 'failed', 'complete')),
  primary key (form_id, response_id)
);
alter table public.relpos_form_submissions enable row level security;
revoke all on public.relpos_form_submissions from public, anon, authenticated;
grant select, insert, update on public.relpos_form_submissions to service_role;
grant select on public.profiles to service_role;
grant select, insert on public.properties to service_role;

create function public.relpos_register_form_submission(
  target_form text, target_response text, submitted timestamptz,
  expected_files text[], target_workspace uuid, property_values jsonb
)
returns public.relpos_form_submissions
language plpgsql security invoker set search_path = ''
as $$
declare
  receipt public.relpos_form_submissions;
  payload public.properties;
  new_property_id uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(pg_catalog.jsonb_build_array(target_form, target_response)::text, 0)
  );
  select * into receipt from public.relpos_form_submissions
    where form_id = target_form and response_id = target_response;
  if found then
    return receipt;
  end if;

  if not exists (select 1 from public.profiles where workspace_id = target_workspace) then
    raise exception 'Unknown workspace';
  end if;
  select * into payload from pg_catalog.jsonb_populate_record(null::public.properties, property_values);
  insert into public.properties (
    workspace_id, title, property_type, project_name, province, district, condition, status,
    price_sale, terms, land_area_sqwa, area_sqm, bedrooms, bathrooms, parking, facilities,
    highlights, transport, document_status, viewing_instructions, form_details
  ) values (
    target_workspace, payload.title, payload.property_type, payload.project_name, payload.province,
    payload.district, payload.condition, 'pending_post', payload.price_sale, payload.terms,
    payload.land_area_sqwa, payload.area_sqm, payload.bedrooms, payload.bathrooms, payload.parking,
    payload.facilities, payload.highlights, payload.transport, payload.document_status,
    payload.viewing_instructions, payload.form_details
  ) returning id into new_property_id;

  insert into public.relpos_form_submissions
    (form_id, response_id, workspace_id, property_id, submitted_at, file_ids, sync_status)
  values (target_form, target_response, target_workspace, new_property_id, submitted, expected_files,
    case when cardinality(expected_files) = 0 then 'complete' else 'pending' end)
  returning * into receipt;
  return receipt;
end;
$$;

revoke all on function public.relpos_register_form_submission(text, text, timestamptz, text[], uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.relpos_register_form_submission(text, text, timestamptz, text[], uuid, jsonb)
  to service_role;
