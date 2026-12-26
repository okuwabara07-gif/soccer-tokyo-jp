-- 足と靴の記録（任意投稿）。保護者が足型・靴・履いた感想と、任意で写真を送る。
-- サービスロール（APIルート）からだけ読み書きする。RLSは有効にしてポリシーは作らない。
create table if not exists public.foot_fits (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  source text not null default 'direct' check (source in ('direct','life','camera')),
  grade_band text not null check (grade_band in ('g12','g34','g56','jh','hs')),
  width text not null check (width in ('narrow','normal','wide')),
  instep text not null check (instep in ('low','normal','high')),
  foot_cm numeric(4,1),
  brand text not null,
  model text not null,
  shoe_type text not null check (shoe_type in ('spike','turf')),
  size_cm numeric(4,1) not null,
  fit text not null check (fit in ('small','just','large')),
  pains text[] not null default '{}',
  foot_path text,
  shoe_path text,
  photo_public boolean not null default false,   -- 写真を公開してよいと投稿者が選んだときだけ true
  consent_version text not null,
  delete_hash text not null unique,              -- 削除リンクのトークンのハッシュ（元の値は保存しない）
  ip_hash text,                                  -- 連続投稿よけ
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.foot_fits enable row level security;
revoke all on public.foot_fits from anon, authenticated;
create index if not exists foot_fits_status_idx on public.foot_fits (status, created_at desc);
create index if not exists foot_fits_ip_idx on public.foot_fits (ip_hash, created_at desc);

-- 写真は非公開バケット。公開の可否は /api/fit/photo が毎回確認して返す。
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foot-fit', 'foot-fit', false, 3145728, array['image/jpeg']) on conflict (id) do nothing;
