-- 콘텐츠 작업 보드 카드. 각 사용자는 자기 카드만 읽고 쓸 수 있어요 (RLS).
create type public.content_status as enum ('idea', 'producing', 'editing', 'published');

create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  notes text not null default '',
  reference_url text,
  due_date date,
  status public.content_status not null default 'idea',
  position double precision not null default extract(epoch from now()),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index content_items_user_status_idx on public.content_items (user_id, status, position);

alter table public.content_items enable row level security;

create policy "Users read own items" on public.content_items
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own items" on public.content_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own items" on public.content_items
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own items" on public.content_items
  for delete to authenticated using ((select auth.uid()) = user_id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger content_items_set_updated_at
  before update on public.content_items
  for each row execute function public.set_updated_at();
