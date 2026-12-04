alter table relpos_private.website_accounts
  add column phone text check (
    char_length(phone) <= 40
    and phone ~ '^\+?[0-9 ().-]+$'
    and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15
  );

create function public.relpos_list_website_accounts_v2()
returns table(site_id text, registration_status text, username text, phone text, has_password boolean)
language sql stable security definer set search_path = '' as $$
  select a.site_id, a.registration_status, a.username, a.phone, a.secret_id is not null
  from relpos_private.website_accounts a
  where a.user_id = (select auth.uid())
$$;

create function public.relpos_save_website_account(
  target_site text, new_status text, new_username text, new_password text, clear_password boolean, new_phone text
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.relpos_save_website_account(target_site, new_status, new_username, new_password, clear_password);
  update relpos_private.website_accounts
  set phone = nullif(btrim(new_phone), '')
  where user_id = (select auth.uid()) and site_id = target_site;
end;
$$;

revoke execute on function public.relpos_list_website_accounts_v2() from public, anon, service_role;
revoke execute on function public.relpos_save_website_account(text,text,text,text,boolean,text) from public, anon, service_role;
grant execute on function public.relpos_list_website_accounts_v2() to authenticated;
grant execute on function public.relpos_save_website_account(text,text,text,text,boolean,text) to authenticated;
