-- HAQ statuses: short "how it's going" check-ins people choose to share with other HAQ users.
-- Additive only: new tables and functions; nothing existing is changed.

create table if not exists public.aq_statuses (
  id bigserial primary key,
  account_id bigint not null references public.accounts(id) on delete cascade,
  mood smallint check (mood is null or mood between 1 and 5),
  body text check (body is null or char_length(body) between 1 and 280),
  song text check (song is null or char_length(song) <= 80),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check (mood is not null or body is not null)
);
create index if not exists aq_statuses_new on public.aq_statuses (created_at desc);
create index if not exists aq_statuses_owner on public.aq_statuses (account_id, created_at desc);

create table if not exists public.aq_status_reports (
  status_id bigint not null references public.aq_statuses(id) on delete cascade,
  account_id bigint not null references public.accounts(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  primary key (status_id, account_id)
);

alter table public.aq_statuses enable row level security;
alter table public.aq_status_reports enable row level security;
revoke all on public.aq_statuses, public.aq_status_reports from anon, authenticated;

create or replace function public.aq_status_post(p_token text, p_mood integer, p_body text, p_song text) returns bigint
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token); nid bigint; b text := nullif(left(trim(coalesce(p_body,'')), 280), '');
begin
  if b is null and (p_mood is null or p_mood not between 1 and 5) then raise exception 'Pick a face or write something first'; end if;
  if exists (select 1 from aq_statuses where account_id = a.id and created_at > now() - interval '15 seconds')
     or (select count(*) from aq_statuses where account_id = a.id and created_at > now() - interval '1 day') >= 40 then
    raise exception 'Slow down a little, then try again'; end if;
  insert into aq_statuses(account_id, mood, body, song)
  values (a.id, case when p_mood between 1 and 5 then p_mood end, b, nullif(left(trim(coalesce(p_song,'')), 80), ''))
  returning id into nid;
  return nid;
end $$;

-- the last week, signed-in users only. Admins also see what has been reported or hidden
create or replace function public.aq_status_feed(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := session_account(p_token); adm boolean := aq_is_admin(a.id);
begin
  return coalesce((select jsonb_agg(x) from (
    select jsonb_build_object('id', s.id, 'name', ac.username, 'mood', s.mood, 'body', s.body, 'song', s.song, 'created', s.created_at,
      'mine', s.account_id = a.id, 'can_delete', s.account_id = a.id or adm, 'hidden', s.hidden,
      'reports', case when adm then (select count(*) from aq_status_reports r where r.status_id = s.id) else 0 end) x
    from aq_statuses s join accounts ac on ac.id = s.account_id
    where s.created_at > now() - interval '7 days' and (not s.hidden or adm or s.account_id = a.id)
    order by s.created_at desc limit 120
  ) q), '[]'::jsonb);
end $$;

create or replace function public.aq_status_delete(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  delete from aq_statuses where id = p_id and (account_id = a.id or aq_is_admin(a.id));
end $$;

-- three different people reporting one takes it down until an admin looks
create or replace function public.aq_status_report(p_token text, p_id bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  if not exists (select 1 from aq_statuses where id = p_id and account_id <> a.id) then raise exception 'That is gone'; end if;
  if (select count(*) from aq_status_reports where account_id = a.id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'You have sent a lot of reports today. Thanks, we will look at them'; end if;
  insert into aq_status_reports(status_id, account_id, reason) values (p_id, a.id, nullif(left(trim(coalesce(p_reason,'')), 500), '')) on conflict do nothing;
  if (select count(*) from aq_status_reports where status_id = p_id) >= 3 then update aq_statuses set hidden = true where id = p_id; end if;
end $$;

revoke all on function public.aq_status_post(text,integer,text,text), public.aq_status_feed(text),
  public.aq_status_delete(text,bigint), public.aq_status_report(text,bigint,text) from public;
grant execute on function public.aq_status_post(text,integer,text,text), public.aq_status_feed(text),
  public.aq_status_delete(text,bigint), public.aq_status_report(text,bigint,text) to anon, authenticated;

-- check-ins and Explore comments together, for "What everybody's up to"
create or replace function public.aq_activity(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := session_account(p_token); adm boolean := aq_is_admin(a.id);
begin
  return coalesce((select jsonb_agg(x order by at desc) from (
    (select s.created_at at, jsonb_build_object('kind', 'status', 'id', s.id, 'name', ac.username, 'mood', s.mood, 'body', s.body, 'song', s.song, 'created', s.created_at,
      'mine', s.account_id = a.id, 'can_delete', s.account_id = a.id or adm, 'hidden', s.hidden,
      'reports', case when adm then (select count(*) from aq_status_reports r where r.status_id = s.id) else 0 end) x
    from aq_statuses s join accounts ac on ac.id = s.account_id
    where s.created_at > now() - interval '7 days' and (not s.hidden or adm or s.account_id = a.id)
    order by s.created_at desc limit 120)
    union all
    (select c.created_at at, jsonb_build_object('kind', 'comment', 'id', c.id, 'name', ca.username, 'body', left(c.body, 280), 't', c.t, 'post', p.id, 'song', p.title,
      'artist', pa.username, 'to_me', p.account_id = a.id, 'created', c.created_at,
      'mine', c.account_id = a.id, 'can_delete', c.account_id = a.id or p.account_id = a.id or adm, 'hidden', false, 'reports', 0) x
    from aq_post_comments c join aq_posts p on p.id = c.post_id join accounts ca on ca.id = c.account_id join accounts pa on pa.id = p.account_id
    where c.created_at > now() - interval '7 days' and not c.hidden and not p.hidden
    order by c.created_at desc limit 120)
  ) q), '[]'::jsonb);
end $$;
revoke all on function public.aq_activity(text) from public;
grant execute on function public.aq_activity(text) to anon, authenticated;
