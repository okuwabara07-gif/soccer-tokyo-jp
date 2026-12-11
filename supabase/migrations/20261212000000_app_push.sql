-- iOSアプリ（サッカーセレクション）のプッシュ通知用
-- 端末ごとの通知設定と、お気に入りクラブ。書き込みはサーバー（service role）だけ。

create table if not exists public.app_devices (
  expo_token     text primary key,
  platform       text not null default 'ios',
  prefectures    text[] not null default '{}',     -- 新着を受け取る都府県（空ならお気に入りクラブの分だけ）
  notify_new     boolean not null default true,    -- 新しい募集のお知らせ
  notify_deadline boolean not null default true,   -- お気に入りクラブの締切・開催3日前
  active         boolean not null default true,    -- 送信エラー（DeviceNotRegistered）で false
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.app_watches (
  expo_token text not null references public.app_devices(expo_token) on delete cascade,
  club_id    uuid not null references public.clubs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (expo_token, club_id)
);
create index if not exists app_watches_club_idx on public.app_watches(club_id);

-- 同じ通知を二重に送らないための記録
create table if not exists public.app_push_log (
  expo_token   text not null,
  selection_id uuid not null,
  kind         text not null,           -- 'new' | 'deadline'
  sent_at      timestamptz not null default now(),
  primary key (expo_token, selection_id, kind)
);

alter table public.app_devices  enable row level security;
alter table public.app_watches  enable row level security;
alter table public.app_push_log enable row level security;
-- ポリシーは作らない（anon / authenticated からは読めず書けない）
