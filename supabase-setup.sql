-- Run once in Supabase > SQL Editor.
create table public.site_data (id int primary key check (id = 1), data jsonb not null);
alter table public.site_data enable row level security;
grant select on public.site_data to anon, authenticated;
grant insert, update on public.site_data to authenticated;

create policy "anyone reads" on public.site_data for select using (true);
create policy "admin adds" on public.site_data for insert to authenticated
  with check (auth.jwt()->>'email' = 'syedmhr204@gmail.com');
create policy "admin edits" on public.site_data for update to authenticated
  using (auth.jwt()->>'email' = 'syedmhr204@gmail.com')
  with check (auth.jwt()->>'email' = 'syedmhr204@gmail.com');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/*','video/*']);
create policy "admin uploads media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and auth.jwt()->>'email' = 'syedmhr204@gmail.com');
