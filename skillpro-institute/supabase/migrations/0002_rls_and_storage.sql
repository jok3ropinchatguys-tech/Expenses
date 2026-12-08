-- Row Level Security + storage policies.
--
-- Security model
--  * Anonymous visitors have NO direct table access. The public website reads published content
--    on the server through typed functions that strip private fields (hidden prices, internal
--    notes, drafts), and enquiries are inserted by a validated server action. A leaked anon key
--    therefore exposes nothing.
--  * Signed-in admins (rows in public.profiles) get access according to their role.
--  * Bucket "media" is public-read (images/PDFs that are meant to appear on the site) and
--    writable only by admins.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('owner', 'editor'));
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner');
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_owner() from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_owner() to authenticated;

alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.course_categories enable row level security;
alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.course_topics enable row level security;
alter table public.course_faqs enable row level security;
alter table public.general_faqs enable row level security;
alter table public.media_assets enable row level security;
alter table public.enquiries enable row level security;
alter table public.admin_audit_logs enable row level security;

-- profiles: you can read your own row; only owners manage profiles.
create policy profiles_self_read on public.profiles for select to authenticated using (id = auth.uid() or public.is_owner());
create policy profiles_owner_write on public.profiles for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- site settings: editors may read; only owners may change (contact/brand/critical settings).
create policy settings_read on public.site_settings for select to authenticated using (public.is_admin());
create policy settings_owner_write on public.site_settings for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- CMS content: any admin (owner or editor).
create policy categories_admin on public.course_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy courses_admin on public.courses for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy modules_admin on public.course_modules for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy topics_admin on public.course_topics for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy course_faqs_admin on public.course_faqs for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy general_faqs_admin on public.general_faqs for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy media_admin on public.media_assets for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- enquiries: admins read/update; deleting (retention) is owner-only; inserts come from the server action.
create policy enquiries_read on public.enquiries for select to authenticated using (public.is_admin());
create policy enquiries_update on public.enquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy enquiries_owner_delete on public.enquiries for delete to authenticated using (public.is_owner());

-- audit log: admins can read; rows are written by the server. No update/delete policy => immutable.
create policy audit_read on public.admin_audit_logs for select to authenticated using (public.is_admin());

-- Storage ---------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/webp', 'image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy media_public_read on storage.objects for select using (bucket_id = 'media');
create policy media_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy media_admin_update on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy media_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());
