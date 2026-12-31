-- 候補クラブ比較レポート（/report）の希望登録と、ページの閲覧数。
-- 2026-12-30 適用済み。追加のみで、既存のテーブルは変えない。
-- 読み書きは service role だけ（RLSを有効にし、ポリシーは作らない）。
create table if not exists public.report_wishes (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  grade text not null check (grade in ('小4','小5','小6','その他')),
  city text not null,
  clubs text[] not null default '{}',
  want text check (want in ('費用','平日の練習','募集の時期','チームの雰囲気','その他')),
  utm_source text, utm_medium text, utm_campaign text,
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.report_wishes enable row level security;

create table if not exists public.report_events (
  id bigint generated always as identity primary key,
  event text not null check (event in ('view','start','done')),
  utm_source text, utm_medium text, utm_campaign text, ref_host text,
  created_at timestamptz not null default now()
);
alter table public.report_events enable row level security;
create index if not exists report_events_created_idx on public.report_events (created_at);
