-- 小可打卡 CloudBase PostgreSQL schema.
-- Every table stores auth.uid() (a text value, auth.users.sub) in user_id and is protected by row level security.

create table public.player_profiles (
  user_id text primary key,
  pet_name text not null default '',
  child_name text not null default '',
  age integer check (age is null or (age between 1 and 17)),
  adopted boolean not null default false,
  hat boolean not null default false,
  rose boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.player_wallets (
  user_id text primary key,
  coins integer not null default 0 check (coins >= 0),
  tickets integer not null default 0 check (tickets >= 0),
  xp integer not null default 0 check (xp >= 0),
  items jsonb not null default '[2,0,0,0,0,0]'::jsonb check (jsonb_typeof(items) = 'array'),
  updated_at timestamptz not null default now()
);

create table public.player_tasks (
  user_id text not null,
  task_id bigint not null,
  position integer not null default 0,
  name text not null,
  icon text not null,
  min integer not null default 0 check (min >= 0),
  pay integer not null default 1 check (pay >= 1),
  time text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

create table public.player_days (
  user_id text not null,
  day date not null,
  done bigint[] not null default '{}',
  alerts bigint[] not null default '{}',
  wash boolean not null default false,
  brush boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.player_profiles enable row level security;
alter table public.player_wallets enable row level security;
alter table public.player_tasks enable row level security;
alter table public.player_days enable row level security;

revoke all on table public.player_profiles, public.player_wallets, public.player_tasks, public.player_days from public, anon, authenticated;
grant select, insert, update, delete on table public.player_profiles, public.player_wallets, public.player_tasks, public.player_days to authenticated;

create policy player_profiles_select_own on public.player_profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy player_profiles_insert_own on public.player_profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy player_profiles_update_own on public.player_profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy player_profiles_delete_own on public.player_profiles
  for delete to authenticated using (user_id = (select auth.uid()));

create policy player_wallets_select_own on public.player_wallets
  for select to authenticated using (user_id = (select auth.uid()));
create policy player_wallets_insert_own on public.player_wallets
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy player_wallets_update_own on public.player_wallets
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy player_wallets_delete_own on public.player_wallets
  for delete to authenticated using (user_id = (select auth.uid()));

create policy player_tasks_select_own on public.player_tasks
  for select to authenticated using (user_id = (select auth.uid()));
create policy player_tasks_insert_own on public.player_tasks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy player_tasks_update_own on public.player_tasks
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy player_tasks_delete_own on public.player_tasks
  for delete to authenticated using (user_id = (select auth.uid()));

create policy player_days_select_own on public.player_days
  for select to authenticated using (user_id = (select auth.uid()));
create policy player_days_insert_own on public.player_days
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy player_days_update_own on public.player_days
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy player_days_delete_own on public.player_days
  for delete to authenticated using (user_id = (select auth.uid()));
