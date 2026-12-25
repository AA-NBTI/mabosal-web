-- 2차 확장: 천기문식 고유 결과 링크(/r/:token) 및 AI 초장문 리포트 스냅샷 영구 저장 테이블
create table if not exists public.destiny_report_snapshots (
  token text primary key,
  user_id uuid null references auth.users(id) on delete set null,
  user_name text not null,
  gender text not null check (gender in ('female', 'male')),
  calendar_type text not null default 'solar' check (calendar_type in ('solar', 'lunar')),
  is_leap_month boolean not null default false,
  birth_date text not null,
  birth_time text null,
  persona_id text not null default 'mabosal_classic',
  tier text not null default 'FREE',
  llm_sections jsonb not null default '{}'::jsonb,
  generation_meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_destiny_report_snapshots_user_id
  on public.destiny_report_snapshots(user_id);

create index if not exists idx_destiny_report_snapshots_created_at
  on public.destiny_report_snapshots(created_at desc);

alter table public.destiny_report_snapshots enable row level security;

-- 고유 토큰을 알고 있는 사용자는 비로그인 상태에서도 리포트 열람 가능
drop policy if exists "destiny_snapshots_select_by_token" on public.destiny_report_snapshots;
create policy "destiny_snapshots_select_by_token"
  on public.destiny_report_snapshots
  for select
  using (true);

-- 신규 스냅샷 생성은 누구나 허용 (토큰 충돌 방지)
drop policy if exists "destiny_snapshots_insert_public" on public.destiny_report_snapshots;
create policy "destiny_snapshots_insert_public"
  on public.destiny_report_snapshots
  for insert
  with check (token ~ '^mb-[a-z0-9]{4}-[a-z0-9]{4}$');

-- 기본 메타 업데이트는 본인 또는 익명 생성 직후 허용 (AI 본문 저장은 Edge Function service_role이 수행)
drop policy if exists "destiny_snapshots_update_owner" on public.destiny_report_snapshots;
create policy "destiny_snapshots_update_owner"
  on public.destiny_report_snapshots
  for update
  using (user_id is null or auth.uid() = user_id)
  with check (user_id is null or auth.uid() = user_id);
