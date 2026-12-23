-- Per-user game saves. Each signed-in user can read and write only their own row.
create table public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint player_saves_state_is_object check (jsonb_typeof(state) = 'object')
);

alter table public.player_saves enable row level security;

revoke all on table public.player_saves from anon, authenticated;
grant select, insert, update on table public.player_saves to authenticated;

create policy "Users can read their own save"
  on public.player_saves
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own save"
  on public.player_saves
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own save"
  on public.player_saves
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 微信扫码登录方案已停用；旧表里没有用户数据，清理掉不再使用的会话表。
drop table if exists public.wechat_sessions;
drop table if exists public.wechat_login_attempts;
drop table if exists public.wechat_accounts;
drop table if exists public.wechat_progress;
