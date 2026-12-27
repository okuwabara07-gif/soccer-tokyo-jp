-- 小学生年代（U-12）のチーム。中学年代の clubs とは分けて持つ（検索・順位照合の混線を防ぐ）。
create table public.u12_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  prefecture text not null,
  city text not null,
  city_norm text not null,
  gender text not null default 'mixed' check (gender in ('mixed','girls')),
  block smallint,
  official_url text,
  source_url text not null,
  source_period text,
  review_note text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (prefecture, city, name)
);
create index u12_teams_pref_idx on public.u12_teams (prefecture, city_norm) where is_published;
create trigger trg_u12_teams_updated before update on public.u12_teams for each row execute function set_updated_at();
alter table public.u12_teams enable row level security;
create policy "u12 public read published" on public.u12_teams for select to anon, authenticated using (is_published);
revoke all on public.u12_teams from anon, authenticated;
grant select (id,name,prefecture,city,city_norm,gender,block,official_url,source_url,source_period,is_published,updated_at) on public.u12_teams to anon, authenticated;

-- 運営への連絡（お問い合わせ・申請・通知）。メールが届かなくても失わないよう必ず保存する。サーバーからのみ読み書き。
create table public.operator_inbox (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  subject text not null,
  body text not null,
  reply_name text,
  reply_email text,
  status text not null default 'new' check (status in ('new','done')),
  mailed boolean not null default false,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index operator_inbox_status_idx on public.operator_inbox (status, created_at desc);
alter table public.operator_inbox enable row level security;
revoke all on public.operator_inbox from anon, authenticated;
