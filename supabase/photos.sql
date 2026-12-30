-- HAQ profile photos, shown next to your username to other signed-in HAQ users. Additive only.
create table if not exists public.aq_photos (
  account_id bigint primary key references public.accounts(id) on delete cascade,
  photo text not null check (photo ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' and length(photo) <= 60000),
  updated_at timestamptz not null default now()
);
alter table public.aq_photos enable row level security;
revoke all on public.aq_photos from anon, authenticated;

create or replace function public.aq_photo_set(p_token text, p_data text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  if p_data is null or p_data = '' then delete from aq_photos where account_id = a.id; return; end if;
  if length(p_data) > 60000 or p_data !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' then
    raise exception 'That picture did not work. Try a JPEG or PNG'; end if;
  insert into aq_photos(account_id, photo) values (a.id, p_data)
  on conflict (account_id) do update set photo = excluded.photo, updated_at = now();
end $$;

create or replace function public.aq_photos_get(p_token text, p_names text[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := session_account(p_token);
begin
  return coalesce((select jsonb_object_agg(ac.username, p.photo) from aq_photos p join accounts ac on ac.id = p.account_id
    where ac.id = a.id or ac.username = any(p_names[1:40])), '{}'::jsonb);
end $$;
revoke all on function public.aq_photo_set(text,text), public.aq_photos_get(text,text[]) from public;
grant execute on function public.aq_photo_set(text,text), public.aq_photos_get(text,text[]) to anon, authenticated;
