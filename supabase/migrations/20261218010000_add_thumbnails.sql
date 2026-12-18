-- 카드 썸네일. 이미지는 비공개 버킷 thumbnails/<user_id>/... 에 저장하고,
-- 각 사용자는 자기 폴더만 읽고 쓸 수 있어요.
alter table public.content_items add column thumbnail_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('thumbnails', 'thumbnails', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

create policy "Users read own thumbnails" on storage.objects
  for select to authenticated
  using (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload own thumbnails" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update own thumbnails" on storage.objects
  for update to authenticated
  using (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete own thumbnails" on storage.objects
  for delete to authenticated
  using (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = (select auth.uid())::text);
