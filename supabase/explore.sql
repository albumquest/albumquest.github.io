-- HAQ Explore: share songs with other HAQ users, comment, like, remix (when allowed), report.
-- Additive only: new tables and functions; nothing existing is changed.

create table if not exists public.aq_admins (
  account_id bigint primary key references public.accounts(id) on delete cascade
);

create table if not exists public.aq_posts (
  id bigserial primary key,
  account_id bigint not null references public.accounts(id) on delete cascade,
  song_id text not null,
  path text not null,
  title text not null check (char_length(title) between 1 and 120),
  note text check (note is null or char_length(note) <= 1000),
  art text check (art is null or (art ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' and length(art) <= 90000)),
  dur numeric,
  peaks text check (peaks is null or length(peaks) <= 400),
  stems jsonb,
  allow_remix boolean not null default false,
  remix_of bigint references public.aq_posts(id) on delete set null,
  plays integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists aq_posts_new on public.aq_posts (created_at desc);
create index if not exists aq_posts_remix on public.aq_posts (remix_of);
create index if not exists aq_posts_owner on public.aq_posts (account_id);

create table if not exists public.aq_post_comments (
  id bigserial primary key,
  post_id bigint not null references public.aq_posts(id) on delete cascade,
  account_id bigint not null references public.accounts(id) on delete cascade,
  t numeric,
  body text not null check (char_length(body) between 1 and 1000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists aq_post_comments_post on public.aq_post_comments (post_id, created_at);

create table if not exists public.aq_post_likes (
  post_id bigint not null references public.aq_posts(id) on delete cascade,
  account_id bigint not null references public.accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, account_id)
);

create table if not exists public.aq_reports (
  id bigserial primary key,
  account_id bigint not null references public.accounts(id) on delete cascade,
  post_id bigint references public.aq_posts(id) on delete cascade,
  comment_id bigint references public.aq_post_comments(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 500),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists aq_reports_once on public.aq_reports (account_id, coalesce(post_id, 0), coalesce(comment_id, 0));

alter table public.aq_admins enable row level security;
alter table public.aq_posts enable row level security;
alter table public.aq_post_comments enable row level security;
alter table public.aq_post_likes enable row level security;
alter table public.aq_reports enable row level security;
revoke all on public.aq_admins, public.aq_posts, public.aq_post_comments, public.aq_post_likes, public.aq_reports from anon, authenticated;

insert into public.aq_admins(account_id) values (7) on conflict do nothing;

create or replace function public.aq_is_admin(p_aid bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from aq_admins where account_id = p_aid)
$$;

-- share one of your own versions
create or replace function public.aq_post_create(p_token text, p_song text, p_path text, p_title text, p_note text,
  p_allow_remix boolean, p_remix_of bigint, p_art text, p_dur numeric, p_peaks text, p_stems jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token); k text; v text; nid bigint;
begin
  if not exists (select 1 from aq_audio where path = p_path and account_id = a.id) then raise exception 'You can only post your own songs'; end if;
  if (select count(*) from aq_posts where account_id = a.id and created_at > now() - interval '1 day') >= 30 then
    raise exception 'That is a lot of posts for one day. Try again tomorrow'; end if;
  if p_remix_of is not null and not exists (select 1 from aq_posts where id = p_remix_of and not hidden and (allow_remix or account_id = a.id)) then
    raise exception 'That song is not open for remixes'; end if;
  if p_stems is not null then
    if jsonb_typeof(p_stems) <> 'object' then raise exception 'Bad stems'; end if;
    for k, v in select * from jsonb_each_text(p_stems) loop
      if k not in ('vocals','drums','bass','other') or not exists (select 1 from aq_audio where path = v and account_id = a.id) then raise exception 'Bad stems'; end if;
    end loop;
  end if;
  insert into aq_posts(account_id, song_id, path, title, note, art, dur, peaks, stems, allow_remix, remix_of)
  values (a.id, left(coalesce(p_song,''), 40), p_path, left(trim(p_title), 120), nullif(left(trim(coalesce(p_note,'')), 1000), ''),
          p_art, p_dur, left(p_peaks, 400), p_stems, coalesce(p_allow_remix, false), p_remix_of)
  returning id into nid;
  return nid;
end $$;

create or replace function public.aq_post_update(p_token text, p_id bigint, p_title text, p_note text, p_allow_remix boolean) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  update aq_posts set title = coalesce(nullif(left(trim(p_title), 120), ''), title),
    note = case when p_note is null then note else nullif(left(trim(p_note), 1000), '') end,
    allow_remix = coalesce(p_allow_remix, allow_remix)
  where id = p_id and account_id = a.id;
end $$;

create or replace function public.aq_post_delete(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  delete from aq_posts where id = p_id and (account_id = a.id or aq_is_admin(a.id));
end $$;

-- the feed (signed-in users only)
create or replace function public.aq_explore(p_token text, p_sort text, p_offset integer, p_q text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := session_account(p_token); q text := nullif(trim(coalesce(p_q,'')), '');
begin
  return coalesce((select jsonb_agg(x) from (
    select jsonb_build_object('id', p.id, 'title', p.title, 'note', left(p.note, 220), 'art', p.art, 'dur', p.dur, 'peaks', p.peaks,
      'path', p.path, 'allow_remix', p.allow_remix, 'has_stems', p.stems is not null, 'artist', ac.username, 'mine', p.account_id = a.id,
      'plays', p.plays, 'created', p.created_at,
      'likes', (select count(*) from aq_post_likes l where l.post_id = p.id),
      'liked', exists (select 1 from aq_post_likes l where l.post_id = p.id and l.account_id = a.id),
      'comments', (select count(*) from aq_post_comments c where c.post_id = p.id and not c.hidden),
      'remixes', (select count(*) from aq_posts r where r.remix_of = p.id and not r.hidden),
      'orig', (select jsonb_build_object('id', o.id, 'title', o.title, 'artist', oa.username) from aq_posts o join accounts oa on oa.id = o.account_id where o.id = p.remix_of and not o.hidden)) x
    from aq_posts p join accounts ac on ac.id = p.account_id
    where not p.hidden
      and (q is null or p.title ilike '%' || q || '%' or ac.username ilike '%' || q || '%')
      and (coalesce(p_sort,'new') <> 'remixes' or p.remix_of is not null)
      and (coalesce(p_sort,'new') <> 'open' or p.allow_remix)
      and (coalesce(p_sort,'new') <> 'mine' or p.account_id = a.id)
    order by case when p_sort = 'top' then (select count(*) from aq_post_likes l where l.post_id = p.id) end desc nulls last, p.id desc
    limit 24 offset greatest(0, least(coalesce(p_offset, 0), 2000))
  ) s), '[]'::jsonb);
end $$;

create or replace function public.aq_post_get(p_token text, p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := session_account(p_token); p aq_posts; adm boolean := aq_is_admin(a.id); art text;
begin
  select * into p from aq_posts where id = p_id;
  if p.id is null then raise exception 'That post is gone'; end if;
  if p.hidden and p.account_id <> a.id and not adm then raise exception 'That post was taken down'; end if;
  return jsonb_build_object(
    'id', p.id, 'title', p.title, 'note', p.note, 'art', p.art, 'dur', p.dur, 'peaks', p.peaks, 'path', p.path,
    'allow_remix', p.allow_remix, 'hidden', p.hidden, 'artist', (select username from accounts where id = p.account_id),
    'mine', p.account_id = a.id, 'admin', adm, 'plays', p.plays, 'created', p.created_at,
    'stems', case when p.allow_remix or p.account_id = a.id then p.stems end,
    'likes', (select count(*) from aq_post_likes l where l.post_id = p.id),
    'liked', exists (select 1 from aq_post_likes l where l.post_id = p.id and l.account_id = a.id),
    'orig', (select jsonb_build_object('id', o.id, 'title', o.title, 'artist', oa.username) from aq_posts o join accounts oa on oa.id = o.account_id where o.id = p.remix_of and not o.hidden),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 't', c.t, 'body', c.body, 'name', ca.username, 'created', c.created_at,
        'mine', c.account_id = a.id, 'can_delete', c.account_id = a.id or p.account_id = a.id or adm) order by c.created_at)
      from aq_post_comments c join accounts ca on ca.id = c.account_id where c.post_id = p.id and not c.hidden), '[]'::jsonb),
    'remixes', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'title', r.title, 'artist', ra.username, 'art', r.art, 'created', r.created_at) order by r.id desc)
      from aq_posts r join accounts ra on ra.id = r.account_id where r.remix_of = p.id and not r.hidden), '[]'::jsonb));
end $$;

create or replace function public.aq_post_comment(p_token text, p_id bigint, p_t numeric, p_body text) returns bigint
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token); nid bigint; b text := trim(coalesce(p_body,''));
begin
  if b = '' then raise exception 'Write something first'; end if;
  if not exists (select 1 from aq_posts where id = p_id and not hidden) then raise exception 'That post is gone'; end if;
  if (select count(*) from aq_post_comments where account_id = a.id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Slow down a little, then try again'; end if;
  insert into aq_post_comments(post_id, account_id, t, body) values (p_id, a.id, case when p_t >= 0 and p_t < 36000 then round(p_t, 2) end, left(b, 1000))
  returning id into nid;
  return nid;
end $$;

create or replace function public.aq_post_comment_delete(p_token text, p_cid bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  delete from aq_post_comments c using aq_posts p
  where c.id = p_cid and p.id = c.post_id and (c.account_id = a.id or p.account_id = a.id or aq_is_admin(a.id));
end $$;

create or replace function public.aq_post_like(p_token text, p_id bigint, p_on boolean) returns integer
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  if p_on then
    if not exists (select 1 from aq_posts where id = p_id and not hidden) then raise exception 'That post is gone'; end if;
    insert into aq_post_likes(post_id, account_id) values (p_id, a.id) on conflict do nothing;
  else
    delete from aq_post_likes where post_id = p_id and account_id = a.id;
  end if;
  return (select count(*) from aq_post_likes where post_id = p_id);
end $$;

create or replace function public.aq_post_play(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  update aq_posts set plays = plays + 1 where id = p_id and account_id <> a.id and not hidden;
end $$;

create or replace function public.aq_report(p_token text, p_post bigint, p_comment bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  if p_post is null and p_comment is null then raise exception 'Nothing to report'; end if;
  if (select count(*) from aq_reports where account_id = a.id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'You have sent a lot of reports today. Thanks, we will look at them'; end if;
  insert into aq_reports(account_id, post_id, comment_id, reason) values (a.id, p_post, p_comment, nullif(left(trim(coalesce(p_reason,'')), 500), ''))
  on conflict do nothing;
end $$;

create or replace function public.aq_admin_reports(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  if not aq_is_admin(a.id) then raise exception 'Admins only'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'reason', r.reason, 'created', r.created_at, 'by', ra.username,
      'post', (select jsonb_build_object('id', p.id, 'title', p.title, 'artist', pa.username, 'hidden', p.hidden) from aq_posts p join accounts pa on pa.id = p.account_id where p.id = coalesce(r.post_id, (select post_id from aq_post_comments where id = r.comment_id))),
      'comment', (select jsonb_build_object('id', c.id, 'body', c.body, 'name', ca.username, 'hidden', c.hidden) from aq_post_comments c join accounts ca on ca.id = c.account_id where c.id = r.comment_id))
    order by r.id desc) from aq_reports r join accounts ra on ra.id = r.account_id where not r.resolved), '[]'::jsonb);
end $$;

create or replace function public.aq_admin_hide(p_token text, p_kind text, p_id bigint, p_hidden boolean) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  if not aq_is_admin(a.id) then raise exception 'Admins only'; end if;
  if p_kind = 'post' then update aq_posts set hidden = coalesce(p_hidden, true) where id = p_id;
  elsif p_kind = 'comment' then update aq_post_comments set hidden = coalesce(p_hidden, true) where id = p_id;
  else raise exception 'Unknown kind'; end if;
end $$;

create or replace function public.aq_admin_resolve(p_token text, p_report bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  if not aq_is_admin(a.id) then raise exception 'Admins only'; end if;
  update aq_reports set resolved = true where id = p_report;
end $$;

revoke all on function public.aq_is_admin(bigint) from public, anon, authenticated;
grant execute on function public.aq_post_create(text,text,text,text,text,boolean,bigint,text,numeric,text,jsonb),
  public.aq_post_update(text,bigint,text,text,boolean), public.aq_post_delete(text,bigint),
  public.aq_explore(text,text,integer,text), public.aq_post_get(text,bigint),
  public.aq_post_comment(text,bigint,numeric,text), public.aq_post_comment_delete(text,bigint),
  public.aq_post_like(text,bigint,boolean), public.aq_post_play(text,bigint), public.aq_report(text,bigint,bigint,text),
  public.aq_admin_reports(text), public.aq_admin_hide(text,text,bigint,boolean), public.aq_admin_resolve(text,bigint)
  to anon, authenticated;
