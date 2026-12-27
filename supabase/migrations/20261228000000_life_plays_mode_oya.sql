-- 「親の1年」(/life/oya) の閲覧・開始・完走を記録できるようにする（本番適用済み 2026-12-28）
alter table public.life_plays
  drop constraint if exists life_plays_mode_check,
  add constraint life_plays_mode_check check (mode in ('lp','play','ikusei','world','oya'));
