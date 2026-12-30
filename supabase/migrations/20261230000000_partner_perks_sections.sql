-- 登録チームの特典と、チームが追加しやすい紹介項目
-- 1) クラブページの項目を追加：指導方針・主な実績・年間の予定・費用の内訳・よくある質問（チームが登録 → 運営承認で反映）
-- 2) 登録特典：単発告知（PR枠）1回無料（perk_pr_used_at）、運営インスタでの単独紹介1回（perk_feature_at。下書きを作り運営承認後に投稿）
-- 3) 候補表に kind='pr_spot'（PR枠の申込）を追加し、反映関数で pr_spots に入れる
-- 既存の列・行は変更しない（追加のみ）。反映関数は 20261110000000 の内容に pr_spot と新しい項目を足したもの。

alter table public.clubs
  add column if not exists coaching_policy text,
  add column if not exists achievements    text,
  add column if not exists annual_schedule text,
  add column if not exists fee_detail      text,
  add column if not exists faq             jsonb not null default '[]'::jsonb;  -- [{q, a}]

alter table public.clubs_backup_listing
  add column if not exists coaching_policy text,
  add column if not exists achievements    text,
  add column if not exists annual_schedule text,
  add column if not exists fee_detail      text,
  add column if not exists faq             jsonb;

alter table public.club_accounts
  add column if not exists perk_pr_used_at timestamptz,
  add column if not exists perk_feature_at timestamptz;

alter table public.content_candidates drop constraint if exists content_candidates_kind_check;
alter table public.content_candidates add constraint content_candidates_kind_check check (kind in (
  'club_publish','club_update','club_new','selection_new','selection_review','article_publish',
  'club_profile','sns_post',
  'pr_spot'         -- 単発告知（PR枠）の申込。承認で pr_spots に入る
));

create or replace function public.apply_content_candidate(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
AS $$
declare
  c   public.content_candidates%rowtype;
  p   jsonb;
  v_id uuid;
  v_city text;
  v_norm text;
  v_plan text;
  v_start date;
  v_end date;
begin
  select * into c from public.content_candidates where id = p_id for update;
  if not found then return 'not_found'; end if;
  if c.status <> 'new' then return 'skip:' || c.status; end if;
  p := c.payload;
  v_city := nullif(p->>'city', '');
  v_norm := case when v_city is null then null else regexp_replace(v_city, '(市|区|町|村)$', '') end;

  if c.kind in ('club_publish', 'club_update') then
    if not exists (select 1 from public.clubs where id = c.club_id) then raise exception 'club not found'; end if;
    insert into public.clubs_backup_listing select (jsonb_populate_record(null::public.clubs_backup_listing, to_jsonb(cl))).* from public.clubs cl where cl.id = c.club_id;
    update public.clubs set
      is_published    = case when c.kind = 'club_publish' then true else is_published end,
      official_url    = coalesce(official_url, nullif(p->>'official_url', '')),
      instagram       = coalesce(instagram, nullif(p->>'instagram', '')),
      city            = case when city is null or c.kind = 'club_publish' then coalesce(v_city, city) else city end,
      city_source     = case when v_city is not null and (city is null or c.kind = 'club_publish') then 'official' else city_source end,
      city_norm       = case when v_city is not null and (city is null or c.kind = 'club_publish') then v_norm else city_norm end,
      city_norm_source= case when v_city is not null and (city is null or c.kind = 'club_publish') then 'city' else city_norm_source end,
      practice_days   = coalesce(practice_days, nullif(p->>'practice_days', '')),
      practice_ground = coalesce(practice_ground, nullif(p->>'practice_ground', '')),
      monthly_fee     = coalesce(monthly_fee, nullif(p->>'monthly_fee', '')::int),
      nearest_station = coalesce(nearest_station, nullif(p->>'nearest_station', '')),
      notes           = coalesce(notes, nullif(p->>'notes', '')),
      url_status      = 'confirmed',
      last_checked_at = now(),
      updated_at      = now()
    where id = c.club_id;
    v_id := c.club_id;

  elsif c.kind = 'club_new' then
    if exists (select 1 from public.clubs where slug = p->>'slug') then raise exception 'slug exists'; end if;
    insert into public.clubs (slug, name, prefecture, club_type, team_gender, official_url, instagram,
                              city, city_source, city_norm, city_norm_source, practice_days, practice_ground,
                              monthly_fee, nearest_station, notes, is_published, url_status, last_checked_at)
    values (p->>'slug', p->>'name', p->>'prefecture', coalesce(p->>'club_type', 'club'), coalesce(p->>'team_gender', 'boys'),
            nullif(p->>'official_url', ''), nullif(p->>'instagram', ''),
            v_city, case when v_city is not null then 'official' end, v_norm, case when v_city is not null then 'city' end,
            nullif(p->>'practice_days', ''), nullif(p->>'practice_ground', ''), nullif(p->>'monthly_fee', '')::int,
            nullif(p->>'nearest_station', ''), nullif(p->>'notes', ''), true, 'confirmed', now())
    returning id into v_id;

  elsif c.kind = 'club_profile' then
    if c.club_id is null then
      if coalesce(p->>'slug', '') = '' then raise exception 'slug required'; end if;
      if exists (select 1 from public.clubs where slug = p->>'slug') then raise exception 'slug exists'; end if;
      insert into public.clubs (slug, name, prefecture, club_type, team_gender, is_published, url_status, last_checked_at)
      values (p->>'slug', p->>'name', p->>'prefecture', 'club', coalesce(nullif(p->>'team_gender', ''), 'boys'), true, 'confirmed', now())
      returning id into v_id;
    else
      if not exists (select 1 from public.clubs where id = c.club_id) then raise exception 'club not found'; end if;
      insert into public.clubs_backup_listing select (jsonb_populate_record(null::public.clubs_backup_listing, to_jsonb(cl))).* from public.clubs cl where cl.id = c.club_id;
      v_id := c.club_id;
    end if;
    select case when a.trial_until >= current_date and a.plan = 'free' then 'standard' else a.plan end
      into v_plan from public.club_accounts a where a.id = c.account_id;
    update public.clubs set
      is_published    = true,
      official_url    = coalesce(nullif(p->>'official_url', ''), official_url),
      instagram       = coalesce(nullif(p->>'instagram', ''), instagram),
      city            = coalesce(v_city, city),
      city_source     = case when v_city is not null then 'official' else city_source end,
      city_norm       = case when v_city is not null then v_norm else city_norm end,
      city_norm_source= case when v_city is not null then 'city' else city_norm_source end,
      practice_days   = coalesce(nullif(p->>'practice_days', ''), practice_days),
      practice_ground = coalesce(nullif(p->>'practice_ground', ''), practice_ground),
      monthly_fee     = coalesce(nullif(p->>'monthly_fee', '')::int, monthly_fee),
      nearest_station = coalesce(nullif(p->>'nearest_station', ''), nearest_station),
      intro           = coalesce(nullif(p->>'intro', ''), intro),
      line_url        = coalesce(nullif(p->>'line_url', ''), line_url),
      contact_url     = coalesce(nullif(p->>'contact_url', ''), contact_url),
      logo_url        = coalesce(nullif(p->>'logo_url', ''), logo_url),
      photos          = case when jsonb_typeof(p->'photos') = 'array' and jsonb_array_length(p->'photos') > 0 then p->'photos' else photos end,
      coaching_policy = coalesce(nullif(p->>'coaching_policy', ''), coaching_policy),
      achievements    = coalesce(nullif(p->>'achievements', ''), achievements),
      annual_schedule = coalesce(nullif(p->>'annual_schedule', ''), annual_schedule),
      fee_detail      = coalesce(nullif(p->>'fee_detail', ''), fee_detail),
      faq             = case when jsonb_typeof(p->'faq') = 'array' and jsonb_array_length(p->'faq') > 0 then p->'faq' else faq end,
      partner_plan    = coalesce(v_plan, partner_plan, 'free'),
      url_status      = 'confirmed',
      last_checked_at = now(),
      updated_at      = now()
    where id = v_id;
    update public.club_accounts set club_id = v_id, status = 'active', claimed_at = coalesce(claimed_at, now()), updated_at = now()
    where id = c.account_id;

  elsif c.kind = 'selection_new' then
    insert into public.selections (club_id, intake_year, target_grade, selection_type, title, event_date, event_date_end,
                                   event_time, venue, apply_deadline, apply_url, requirements, notes,
                                   source_type, source_url, source_captured_at, status, reviewed_at)
    values (c.club_id, nullif(p->>'intake_year', '')::int, nullif(p->>'target_grade', ''), coalesce(p->>'selection_type', 'セレクション'),
            nullif(p->>'title', ''), nullif(p->>'event_date', '')::date, nullif(p->>'event_date_end', '')::date,
            nullif(p->>'event_time', ''), nullif(p->>'venue', ''), nullif(p->>'apply_deadline', '')::date,
            nullif(p->>'apply_url', ''), nullif(p->>'requirements', ''), nullif(p->>'notes', ''),
            coalesce(p->>'source_type', 'official_site'), p->>'source_url', now(), 'published', now())
    returning id into v_id;
    update public.clubs set last_checked_at = now() where id = c.club_id;

  elsif c.kind = 'selection_review' then
    update public.selections set status = 'published', reviewed_at = now(), updated_at = now()
    where id = c.target_id and status = 'review';
    if not found then raise exception 'selection not in review'; end if;
    v_id := c.target_id;

  elsif c.kind = 'article_publish' then
    update public.articles set status = 'published', published_at = coalesce(published_at, now()), updated_at = now()
    where id = c.target_id and status = 'draft';
    if not found then raise exception 'article not draft'; end if;
    v_id := c.target_id;

  elsif c.kind = 'pr_spot' then
    -- 単発告知（PR枠）。登録特典（perk=true）の無料分もここで入れる。都道府県ごとに同時2件まで。
    if c.club_id is null or not exists (select 1 from public.clubs where id = c.club_id and is_published) then raise exception 'club not found'; end if;
    v_start := greatest(current_date, coalesce(nullif(p->>'starts_on', '')::date, current_date));
    v_end := v_start + 13;
    if (select count(*) from public.pr_spots s
         where s.prefecture is not distinct from nullif(p->>'prefecture', '')
           and s.starts_on <= v_end and s.ends_on >= v_start) >= 2 then
      raise exception 'pr spots full for this period';
    end if;
    if coalesce((p->>'perk')::boolean, false) and exists (select 1 from public.club_accounts a where a.id = c.account_id and a.perk_pr_used_at is not null) then
      raise exception 'perk already used';
    end if;
    insert into public.pr_spots (club_id, selection_id, prefecture, headline, starts_on, ends_on)
    values (c.club_id, nullif(p->>'selection_id', '')::uuid, nullif(p->>'prefecture', ''), left(p->>'headline', 60), v_start, v_end)
    returning id into v_id;
    if coalesce((p->>'perk')::boolean, false) then
      update public.club_accounts set perk_pr_used_at = now(), updated_at = now() where id = c.account_id;
    end if;

  elsif c.kind = 'sns_post' then
    v_id := null;
  end if;

  update public.content_candidates set status = 'applied', decided_at = now(), result = v_id::text where id = p_id;
  return 'applied:' || coalesce(v_id::text, '');
exception when others then
  update public.content_candidates set status = 'error', decided_at = now(), result = sqlerrm where id = p_id;
  return 'error:' || sqlerrm;
end $$;

revoke all on function public.apply_content_candidate(uuid) from public, anon, authenticated;
