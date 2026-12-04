alter table public.listing_posts
  add column notes text check (char_length(notes) <= 4000);

create function public.relpos_save_website_post(
  target_property uuid,
  target_listing uuid,
  website_channel text,
  website_post_url text,
  website_notes text
) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  target_workspace uuid := public.relms_workspace();
  existing_post uuid;
begin
  if website_channel is null or char_length(btrim(website_channel)) not between 1 and 100
    or website_post_url is null or char_length(website_post_url) > 2048
    or website_post_url !~* '^https?://[^[:space:]]+$' then
    raise exception 'Invalid website post' using errcode = '22023';
  end if;

  -- Serialize saves for the same listing while keeping existing post history.
  perform 1 from public.listings
    where id = target_listing and property_id = target_property and workspace_id = target_workspace
    for update;
  if not found then
    raise exception 'Listing unavailable' using errcode = 'P0002';
  end if;

  select p.id into existing_post
    from public.listing_posts p
    where p.workspace_id = target_workspace and p.listing_id = target_listing
      and lower(btrim(p.channel)) = lower(btrim(website_channel))
    order by p.posted_at desc, p.id desc
    limit 1;

  if found then
    update public.listing_posts
      set channel = website_channel, post_url = website_post_url, notes = website_notes
      where workspace_id = target_workspace and id = existing_post;
  else
    insert into public.listing_posts (workspace_id, listing_id, channel, post_url, notes)
      values (target_workspace, target_listing, website_channel, website_post_url, website_notes);
  end if;
end;
$$;

revoke execute on function public.relpos_save_website_post(uuid, uuid, text, text, text) from public, anon;
grant execute on function public.relpos_save_website_post(uuid, uuid, text, text, text) to authenticated;
