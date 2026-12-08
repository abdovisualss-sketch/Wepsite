-- شغّله مرة واحدة في Supabase → SQL Editor (غيّر الإيميل لإيميلك في ٣ أماكن)
create table if not exists site_content (
  key text not null,
  lang text not null check (lang in ('en','ar')),
  value text not null,
  updated_at timestamptz default now(),
  primary key (key, lang)
);
alter table site_content enable row level security;
drop policy if exists "public read" on site_content;
drop policy if exists "admin write" on site_content;
create policy "public read" on site_content for select using (true);
create policy "admin write" on site_content for all to authenticated
  using (auth.jwt()->>'email' = 'YOUR_EMAIL@example.com')
  with check (auth.jwt()->>'email' = 'YOUR_EMAIL@example.com');

-- مكان الصور والـ PDF اللي بترفعها من اللوحة
insert into storage.buckets (id, name, public) values ('site-assets','site-assets',true) on conflict (id) do nothing;
drop policy if exists "assets admin write" on storage.objects;
create policy "assets admin write" on storage.objects for all to authenticated
  using (bucket_id='site-assets' and auth.jwt()->>'email' = 'YOUR_EMAIL@example.com')
  with check (bucket_id='site-assets' and auth.jwt()->>'email' = 'YOUR_EMAIL@example.com');
