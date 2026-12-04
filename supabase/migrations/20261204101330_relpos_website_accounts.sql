create extension if not exists supabase_vault with schema vault;
create schema if not exists relpos_private;
revoke all on schema relpos_private from public, anon, authenticated;

create table relpos_private.website_accounts (
  user_id uuid not null references auth.users(id) on delete cascade,
  site_id text not null check (site_id ~ '^[a-z][a-z0-9-]{0,63}$'),
  registration_status text not null default 'not_registered'
    check (registration_status in ('not_registered', 'pending', 'active', 'inactive')),
  username text check (char_length(username) <= 254),
  secret_id uuid unique,
  primary key (user_id, site_id)
);
revoke all on relpos_private.website_accounts from public, anon, authenticated;

create function relpos_private.remove_website_account_secret() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.secret_id is not null then
    delete from vault.secrets where id = old.secret_id;
  end if;
  return old;
end;
$$;
revoke execute on function relpos_private.remove_website_account_secret() from public, anon, authenticated;
create trigger relpos_website_secret_cleanup after delete on relpos_private.website_accounts
for each row execute function relpos_private.remove_website_account_secret();

create function public.relpos_list_website_accounts()
returns table(site_id text, registration_status text, username text, has_password boolean)
language sql stable security definer set search_path = '' as $$
  select a.site_id, a.registration_status, a.username, a.secret_id is not null
  from relpos_private.website_accounts a
  where a.user_id = (select auth.uid())
$$;

create function public.relpos_save_website_account(
  target_site text, new_status text, new_username text, new_password text, clear_password boolean
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  member_id uuid := auth.uid();
  existing_secret uuid;
begin
  if member_id is null then raise exception 'Unauthorized' using errcode = '42501'; end if;
  if target_site is null or target_site !~ '^[a-z][a-z0-9-]{0,63}$'
    or new_status is null or new_status not in ('not_registered', 'pending', 'active', 'inactive')
    or char_length(new_username) > 254
    or char_length(new_password) > 1024
    or (clear_password is true and nullif(new_password, '') is not null)
  then raise exception 'Invalid account' using errcode = '22023'; end if;

  insert into relpos_private.website_accounts (user_id, site_id, registration_status, username)
  values (member_id, target_site, new_status, nullif(btrim(new_username), ''))
  on conflict (user_id, site_id) do update
  set registration_status = excluded.registration_status, username = excluded.username
  returning secret_id into existing_secret;

  if clear_password is true and existing_secret is not null then
    update relpos_private.website_accounts set secret_id = null
    where user_id = member_id and site_id = target_site;
    delete from vault.secrets where id = existing_secret;
  elsif nullif(new_password, '') is not null then
    if existing_secret is null then
      existing_secret := vault.create_secret(new_password);
      update relpos_private.website_accounts set secret_id = existing_secret
      where user_id = member_id and site_id = target_site;
    else
      perform vault.update_secret(existing_secret, new_password);
    end if;
  end if;
end;
$$;

create function public.relpos_reveal_website_password(target_site text) returns text
language sql stable security definer set search_path = '' as $$
  select v.decrypted_secret
  from relpos_private.website_accounts a
  join vault.decrypted_secrets v on v.id = a.secret_id
  where a.user_id = (select auth.uid()) and a.site_id = target_site
$$;

revoke execute on function public.relpos_list_website_accounts() from public, anon, service_role;
revoke execute on function public.relpos_save_website_account(text,text,text,text,boolean) from public, anon, service_role;
revoke execute on function public.relpos_reveal_website_password(text) from public, anon, service_role;
grant execute on function public.relpos_list_website_accounts() to authenticated;
grant execute on function public.relpos_save_website_account(text,text,text,text,boolean) to authenticated;
grant execute on function public.relpos_reveal_website_password(text) to authenticated;
