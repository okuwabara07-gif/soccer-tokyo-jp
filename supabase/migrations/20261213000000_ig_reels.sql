-- Instagramリール自動投稿（1日2回）の記録
create table if not exists public.ig_reels (
  id uuid primary key default gen_random_uuid(),
  topic_id text not null,
  position text,
  title text,
  script jsonb not null,
  caption text,
  lint jsonb,
  status text not null default 'scripted', -- scripted / rendered / posted / failed / rejected
  video_url text,
  ig_media_id text,
  error text,
  created_at timestamptz not null default now(),
  posted_at timestamptz
);
create index if not exists ig_reels_created_idx on public.ig_reels (created_at desc);
alter table public.ig_reels enable row level security;
-- 公開読み取りは不要。サービスロールのみ使う。
-- 投稿側（SalonRinkプロジェクトの soccer-ig 関数）が、描画済みの行だけ匿名キーで読めるようにする
create policy ig_reels_read_rendered on public.ig_reels for select to anon using (status = 'rendered');
