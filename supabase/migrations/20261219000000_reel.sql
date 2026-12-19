-- わが子リール：無料回数・AI利用回数・AI場面探しの精度記録
-- サービスロール（APIルート）からだけ読み書きする。RLSは有効にしてポリシーは作らない。

create table if not exists public.reel_usage (
  line_user_id text primary key,
  reels_made integer not null default 0,      -- 書き出した本数（非会員は3本まで）
  ai_day date,                                -- AI呼び出し回数を数えている日（日本時間）
  ai_calls integer not null default 0,        -- その日のAI呼び出し回数
  updated_at timestamptz not null default now()
);
alter table public.reel_usage enable row level security;

create table if not exists public.reel_ai_stats (
  id bigint generated always as identity primary key,
  line_user_id text,
  found integer not null,                     -- AIが出した候補の数
  kept integer not null,                      -- 書き出しまで残った候補の数
  step_sec integer,                           -- 探した間隔（秒）
  created_at timestamptz not null default now()
);
alter table public.reel_ai_stats enable row level security;
create index if not exists reel_ai_stats_created_at_idx on public.reel_ai_stats (created_at desc);
