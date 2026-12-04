-- Commit these enum additions before the next migration uses them.
alter type public.property_status add value if not exists 'pending_post';
alter type public.property_status add value if not exists 'posted';
alter type public.property_status add value if not exists 'has_leads';
alter type public.property_status add value if not exists 'closed';
