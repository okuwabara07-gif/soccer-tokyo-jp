-- 動画スカウト（チームのお題 → 保護者が動画で応募 → 招待）。
-- 子どもの動画を扱うため、全テーブル RLS 有効・ポリシー無し（anon からは読めない・書けない）。読み書きは service role の API だけ。
alter table public.club_accounts add column if not exists scout_status text not null default 'none' check (scout_status in ('none','applied','approved'));

create table if not exists public.scout_players (
  id uuid primary key default gen_random_uuid(),
  line_user_id text not null,
  code text not null unique,
  grade text not null, position text not null, prefecture text not null, foot text not null,
  intro text,
  guardian_name text not null, guardian_email text not null,
  searchable boolean not null default false,
  hidden_club_ids uuid[] not null default '{}',
  consent_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists scout_players_uid_idx on public.scout_players (line_user_id);

create table if not exists public.scout_videos (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.scout_players(id) on delete cascade,
  path text not null unique,
  label text not null, sec integer not null check (sec between 1 and 91),
  status text not null default 'uploading' check (status in ('uploading','ready')),
  delete_on date not null,
  created_at timestamptz not null default now()
);
create index if not exists scout_videos_player_idx on public.scout_videos (player_id);
create index if not exists scout_videos_delete_idx on public.scout_videos (delete_on);

create table if not exists public.scout_requests (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.club_accounts(id) on delete cascade,
  club_id uuid not null references public.clubs(id) on delete cascade,
  kind text not null check (kind in ('odai','selection')),
  title text not null, detail text, grade text not null, position text not null,
  items text[] not null check (cardinality(items) between 1 and 3),
  deadline date not null,
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
create index if not exists scout_requests_open_idx on public.scout_requests (status, deadline);

create table if not exists public.scout_entries (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.scout_requests(id) on delete cascade,
  player_id uuid not null references public.scout_players(id) on delete cascade,
  result text check (result in ('passed','declined')),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (request_id, player_id)
);
create index if not exists scout_entries_player_idx on public.scout_entries (player_id);

create table if not exists public.scout_entry_videos (
  entry_id uuid not null references public.scout_entries(id) on delete cascade,
  item smallint not null check (item between 0 and 2),
  video_id uuid not null references public.scout_videos(id) on delete cascade,
  score smallint check (score between 1 and 3),
  primary key (entry_id, item)
);
create index if not exists scout_entry_videos_video_idx on public.scout_entry_videos (video_id);

create table if not exists public.scout_invites (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.club_accounts(id) on delete cascade,
  club_id uuid not null references public.clubs(id) on delete cascade,
  player_id uuid not null references public.scout_players(id) on delete cascade,
  kind text not null check (kind in ('体験練習会','セレクション実技','見学会')),
  event_date date not null, event_time text not null, venue text not null, reply_by date not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  answered_at timestamptz,
  created_at timestamptz not null default now(),
  unique (club_id, player_id, kind, event_date)
);
create index if not exists scout_invites_player_idx on public.scout_invites (player_id);

create table if not exists public.scout_reports (
  id uuid primary key default gen_random_uuid(),
  line_user_id text not null, club_id uuid references public.clubs(id) on delete set null,
  detail text not null, created_at timestamptz not null default now()
);
create table if not exists public.scout_team_codes (
  account_id uuid primary key references public.club_accounts(id) on delete cascade,
  code_hash text not null, expires_at timestamptz not null,
  attempts integer not null default 0, sent_at timestamptz not null default now()
);
create table if not exists public.scout_access_log (
  id bigserial primary key,
  account_id uuid not null, video_id uuid not null, created_at timestamptz not null default now()
);

alter table public.scout_players enable row level security;
alter table public.scout_videos enable row level security;
alter table public.scout_requests enable row level security;
alter table public.scout_entries enable row level security;
alter table public.scout_entry_videos enable row level security;
alter table public.scout_invites enable row level security;
alter table public.scout_reports enable row level security;
alter table public.scout_team_codes enable row level security;
alter table public.scout_access_log enable row level security;

-- 動画の置き場所。非公開。見るときだけ10分有効のURLを発行する。
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('scout-videos', 'scout-videos', false, 52428800, array['video/mp4','video/quicktime','video/webm'])
on conflict (id) do nothing;
