alter table public.relpos_form_submissions
  add column respondent_email text,
  add column source text not null default 'google_forms' check (source = 'google_forms'),
  add column attachments jsonb not null default '[]'::jsonb check (jsonb_typeof(attachments) = 'array');

create function public.relpos_register_form_metadata(
  target_form text, target_response text, submitted timestamptz,
  target_workspace uuid, property_values jsonb, email text, attachment_metadata jsonb
)
returns public.relpos_form_submissions
language plpgsql security invoker set search_path = ''
as $$
declare
  receipt public.relpos_form_submissions;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(pg_catalog.jsonb_build_array(target_form, target_response)::text, 0)
  );
  select * into receipt from public.relpos_form_submissions
    where form_id = target_form and response_id = target_response;
  if found then
    return receipt;
  end if;

  perform public.relpos_register_form_submission(
    target_form, target_response, submitted, array[]::text[], target_workspace, property_values
  );

  update public.relpos_form_submissions
    set respondent_email = email, attachments = attachment_metadata,
        file_ids = array(select item->>'file_id' from pg_catalog.jsonb_array_elements(attachment_metadata) item)
    where form_id = target_form and response_id = target_response
    returning * into receipt;
  return receipt;
end;
$$;

revoke all on function public.relpos_register_form_metadata(text, text, timestamptz, uuid, jsonb, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.relpos_register_form_metadata(text, text, timestamptz, uuid, jsonb, text, jsonb)
  to service_role;
