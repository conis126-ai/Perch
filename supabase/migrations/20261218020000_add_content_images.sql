-- 카드 하나에 이미지 여러 장. content_items.thumbnail_path 는 그중 대표 이미지(카드 겉에 보이는 것)를 가리켜요.
create table public.content_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.content_items (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  path text not null unique,
  position double precision not null default extract(epoch from now()),
  created_at timestamptz not null default now()
);

create index content_images_item_idx on public.content_images (item_id, position);
create index content_images_user_idx on public.content_images (user_id);

alter table public.content_images enable row level security;

create policy "Users read own images" on public.content_images
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own images" on public.content_images
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.content_items c where c.id = item_id and c.user_id = (select auth.uid()))
  );
create policy "Users update own images" on public.content_images
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own images" on public.content_images
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 이미 붙어 있던 썸네일을 이미지 목록으로 옮겨요.
insert into public.content_images (item_id, user_id, path, position)
select id, user_id, thumbnail_path, 0 from public.content_items where thumbnail_path is not null;
