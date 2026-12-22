create table public.wechat_accounts (
  id uuid primary key default gen_random_uuid(),
  app_id text not null,
  open_id text not null,
  created_at timestamptz not null default now(),
  unique (app_id, open_id)
);

create table public.wechat_login_attempts (
  state uuid primary key default gen_random_uuid(),
  proof_hash text not null,
  expires_at timestamptz not null default now() + interval '10 minutes'
);

create table public.wechat_sessions (
  token_hash text primary key,
  account_id uuid not null references public.wechat_accounts(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '30 days'
);

alter table public.wechat_accounts enable row level security;
alter table public.wechat_login_attempts enable row level security;
alter table public.wechat_sessions enable row level security;
revoke all on public.wechat_accounts, public.wechat_login_attempts, public.wechat_sessions from public, anon, authenticated;
grant select, insert, update, delete on public.wechat_accounts, public.wechat_login_attempts, public.wechat_sessions to service_role;
create index wechat_attempt_expiry_idx on public.wechat_login_attempts(expires_at);
create index wechat_session_expiry_idx on public.wechat_sessions(expires_at);
