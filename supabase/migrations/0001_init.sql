-- ============================================================================
-- 《星海光之学院 · Stories of the Starry Sky》 Supabase 初始化迁移脚本
-- 遵循 Supabase Postgres 安全与 RLS 最佳实践：
--   1. 所有 public 表强制开启 Row Level Security (RLS)
--   2. 严格使用 `to authenticated` + `(select auth.uid()) = user_id` 避免逐行重算
--   3. UPDATE 策略同时约束 USING 与 WITH CHECK，防止跨用户篡改 user_id
--   4. 仅向 authenticated 角色授权，anon 角色零访问权限
-- ============================================================================

create table if not exists public.child_profiles (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null default '小小光之战士',
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.chapter_progress (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.wrong_monsters (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.knowledge_mastery (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.artworks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.custom_chapters (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- Indexes for fast RLS filtering and incremental multi-device sync
create index if not exists idx_child_profiles_user_updated on public.child_profiles (user_id, updated_at desc);
create index if not exists idx_chapter_progress_user_profile on public.chapter_progress (user_id, profile_id);
create index if not exists idx_wrong_monsters_user_profile on public.wrong_monsters (user_id, profile_id);
create index if not exists idx_knowledge_mastery_user_profile on public.knowledge_mastery (user_id, profile_id);
create index if not exists idx_study_sessions_user_profile on public.study_sessions (user_id, profile_id, updated_at desc);
create index if not exists idx_artworks_user_profile on public.artworks (user_id, profile_id, updated_at desc);
create index if not exists idx_custom_chapters_user_profile on public.custom_chapters (user_id, profile_id);

-- Explicit Data API grants (authenticated only, never anon)
revoke all on public.child_profiles, public.chapter_progress, public.wrong_monsters,
  public.knowledge_mastery, public.study_sessions, public.artworks, public.custom_chapters from anon;

grant select, insert, update, delete on public.child_profiles, public.chapter_progress,
  public.wrong_monsters, public.knowledge_mastery, public.study_sessions,
  public.artworks, public.custom_chapters to authenticated;

-- Enable Row Level Security on every table
alter table public.child_profiles enable row level security;
alter table public.chapter_progress enable row level security;
alter table public.wrong_monsters enable row level security;
alter table public.knowledge_mastery enable row level security;
alter table public.study_sessions enable row level security;
alter table public.artworks enable row level security;
alter table public.custom_chapters enable row level security;

-- Helper block to define owner-only policies cleanly
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'child_profiles',
    'chapter_progress',
    'wrong_monsters',
    'knowledge_mastery',
    'study_sessions',
    'artworks',
    'custom_chapters'
  ] loop
    execute format('drop policy if exists "%s_select_own" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s_select_own" on public.%I for select to authenticated using ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists "%s_insert_own" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s_insert_own" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists "%s_update_own" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s_update_own" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists "%s_delete_own" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s_delete_own" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      tbl, tbl
    );
  end loop;
end $$;
