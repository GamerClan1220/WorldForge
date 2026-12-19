-- WorldForge Online foundation (additive migration)
-- Run this in Supabase SQL Editor AFTER the existing WorldForge schema.
-- This migration creates only worldforge_* objects; it does not replace profiles,
-- auth settings, existing policies, or existing tables.

create extension if not exists pgcrypto;

create table if not exists public.worldforge_worlds (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  thumbnail_url text,
  status text not null default 'private' check (status in ('private','published','unlisted','archived')),
  content jsonb not null default '{"version":1,"objects":[]}'::jsonb,
  version integer not null default 1 check (version > 0),
  max_players integer not null default 12 check (max_players between 1 and 32),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  constraint worldforge_content_size check (pg_column_size(content) <= 1048576)
);
create index if not exists worldforge_worlds_published_idx on public.worldforge_worlds(status, updated_at desc) where status = 'published';
create index if not exists worldforge_worlds_owner_idx on public.worldforge_worlds(owner_id, updated_at desc);

create or replace function public.worldforge_touch_world_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if new.status = 'published' and old.status is distinct from 'published' then new.published_at := now(); end if;
  return new;
end; $$;
drop trigger if exists worldforge_worlds_touch_updated_at on public.worldforge_worlds;
create trigger worldforge_worlds_touch_updated_at before update on public.worldforge_worlds
for each row execute function public.worldforge_touch_world_updated_at();

create table if not exists public.worldforge_library (
  user_id uuid not null references auth.users(id) on delete cascade,
  world_id uuid not null references public.worldforge_worlds(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key(user_id, world_id)
);

create table if not exists public.worldforge_sessions (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worldforge_worlds(id) on delete cascade,
  host_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open','closed')),
  max_players integer not null default 12 check (max_players between 1 and 32),
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now()
);
create index if not exists worldforge_sessions_lookup_idx on public.worldforge_sessions(world_id, created_at desc) where status = 'open';

create table if not exists public.worldforge_session_members (
  session_id uuid not null references public.worldforge_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null default 'Player',
  joined_at timestamptz not null default now(),
  primary key(session_id, user_id)
);

alter table public.worldforge_worlds enable row level security;
alter table public.worldforge_library enable row level security;
alter table public.worldforge_sessions enable row level security;
alter table public.worldforge_session_members enable row level security;

create or replace function public.worldforge_is_session_member(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists(select 1 from public.worldforge_session_members where session_id = p_session_id and user_id = auth.uid());
$$;
revoke all on function public.worldforge_is_session_member(uuid) from public;
grant execute on function public.worldforge_is_session_member(uuid) to authenticated;

create or replace function public.worldforge_is_session_topic_member(p_session_id text)
returns boolean language plpgsql stable security definer set search_path = public, auth as $$
declare v_id uuid;
begin
  begin v_id := p_session_id::uuid;
  exception when invalid_text_representation then return false;
  end;
  return exists(select 1 from public.worldforge_session_members where session_id = v_id and user_id = auth.uid());
end; $$;
revoke all on function public.worldforge_is_session_topic_member(text) from public;
grant execute on function public.worldforge_is_session_topic_member(text) to authenticated;

-- Drop only this migration's own policy names, making reruns safe.
drop policy if exists worldforge_worlds_read on public.worldforge_worlds;
create policy worldforge_worlds_read on public.worldforge_worlds for select to authenticated, anon
using (status = 'published' or (auth.uid() is not null and owner_id = auth.uid()));
drop policy if exists worldforge_worlds_insert_owner on public.worldforge_worlds;
create policy worldforge_worlds_insert_owner on public.worldforge_worlds for insert to authenticated
with check (owner_id = auth.uid());
drop policy if exists worldforge_worlds_update_owner on public.worldforge_worlds;
create policy worldforge_worlds_update_owner on public.worldforge_worlds for update to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists worldforge_worlds_delete_owner on public.worldforge_worlds;
create policy worldforge_worlds_delete_owner on public.worldforge_worlds for delete to authenticated
using (owner_id = auth.uid());

drop policy if exists worldforge_library_read_own on public.worldforge_library;
create policy worldforge_library_read_own on public.worldforge_library for select to authenticated using (user_id = auth.uid());
drop policy if exists worldforge_library_write_own on public.worldforge_library;
create policy worldforge_library_write_own on public.worldforge_library for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists worldforge_sessions_read_member on public.worldforge_sessions;
create policy worldforge_sessions_read_member on public.worldforge_sessions for select to authenticated
using (public.worldforge_is_session_member(id));
drop policy if exists worldforge_members_read_room on public.worldforge_session_members;
create policy worldforge_members_read_room on public.worldforge_session_members for select to authenticated
using (public.worldforge_is_session_member(session_id));

-- Atomically join the newest open room with capacity, or create a new room.
-- The caller must be signed in. Membership is the authorization boundary for Realtime.
create or replace function public.worldforge_join_world_session(p_world_id uuid, p_username text default 'Player')
returns uuid language plpgsql security definer set search_path = public, auth as $$
declare v_uid uuid := auth.uid(); v_session uuid; v_limit integer; v_count integer;
begin
  if v_uid is null then raise exception 'Sign in is required to join online worlds'; end if;
  select max_players into v_limit from public.worldforge_worlds
    where id = p_world_id and (status = 'published' or owner_id = v_uid);
  if v_limit is null then raise exception 'World not found or not published'; end if;
  select s.id into v_session from public.worldforge_sessions s
   where s.world_id = p_world_id and s.status = 'open'
   order by s.created_at desc limit 1 for update skip locked;
  if v_session is not null then
    select count(*) into v_count from public.worldforge_session_members where session_id = v_session;
    if v_count >= v_limit then v_session := null; end if;
  end if;
  if v_session is null then
    insert into public.worldforge_sessions(world_id, host_id, max_players)
      values(p_world_id, v_uid, v_limit) returning id into v_session;
  end if;
  insert into public.worldforge_session_members(session_id, user_id, username)
    values(v_session, v_uid, left(coalesce(nullif(trim(p_username),''),'Player'),32))
    on conflict(session_id,user_id) do update set username = excluded.username;
  update public.worldforge_sessions set last_activity_at = now() where id = v_session;
  return v_session;
end; $$;

create or replace function public.worldforge_leave_session(p_session_id uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  delete from public.worldforge_session_members where session_id = p_session_id and user_id = auth.uid();
  update public.worldforge_sessions set last_activity_at = now() where id = p_session_id;
  if not exists(select 1 from public.worldforge_session_members where session_id = p_session_id) then
    update public.worldforge_sessions set status = 'closed' where id = p_session_id;
  end if;
end; $$;

revoke all on function public.worldforge_join_world_session(uuid,text) from public;
revoke all on function public.worldforge_leave_session(uuid) from public;
grant execute on function public.worldforge_join_world_session(uuid,text) to authenticated;
grant execute on function public.worldforge_leave_session(uuid) to authenticated;
grant select, insert, update, delete on public.worldforge_worlds to authenticated;
grant select on public.worldforge_worlds to anon;
grant select, insert, update, delete on public.worldforge_library to authenticated;
grant select on public.worldforge_sessions, public.worldforge_session_members to authenticated;

-- Realtime private-channel authorization. Topic format: worldforge:session:<uuid>.
-- Only current members of the session may subscribe/broadcast/presence-track.
drop policy if exists worldforge_session_realtime_member on realtime.messages;
create policy worldforge_session_realtime_member on realtime.messages for all to authenticated
using (
  split_part(realtime.topic(), ':', 1) = 'worldforge' and
  split_part(realtime.topic(), ':', 2) = 'session' and
  public.worldforge_is_session_topic_member(split_part(realtime.topic(), ':', 3))
)
with check (
  split_part(realtime.topic(), ':', 1) = 'worldforge' and
  split_part(realtime.topic(), ':', 2) = 'session' and
  public.worldforge_is_session_topic_member(split_part(realtime.topic(), ':', 3))
);

-- Recommended: enable Realtime for worldforge_sessions only if you later need DB change feeds.
-- Player movement uses private Broadcast/Presence, not direct client writes to session tables.
