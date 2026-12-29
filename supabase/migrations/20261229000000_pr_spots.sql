-- 単発告知（PR枠）。セレクション一覧の上に「PR」と表示する告知枠。
-- 一覧そのものの並び順は料金で変えない（パートナーページの約束）。この表は一覧とは別の枠だけに使う。
-- 行は運営が手で入れる（申込・入金を確認してから）。公開中の期間だけ表示する。
create table if not exists public.pr_spots (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  selection_id uuid references public.selections(id) on delete set null,
  -- 表示する都道府県（null なら全国の /selection にだけ出す）
  prefecture text,
  headline text not null check (char_length(headline) <= 60),
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create index if not exists pr_spots_active_idx on public.pr_spots (starts_on, ends_on);

alter table public.pr_spots enable row level security;

-- 公開中の枠だけ誰でも読める。書き込みは service role（運営）だけ
drop policy if exists pr_spots_read_active on public.pr_spots;
create policy pr_spots_read_active on public.pr_spots
  for select using (current_date between starts_on and ends_on);
