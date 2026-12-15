-- WorldForge Supabase schema
-- Run this in Supabase Dashboard > SQL Editor.
-- Supabase Auth handles unique emails. This schema enforces unique usernames.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  email text not null unique,
  created_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[A-Za-z0-9_]{3,20}$')
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 70),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null default 'Sandbox',
  scene jsonb not null default '{"parts":[]}'::jsonb,
  mobile_controls boolean not null default true,
  published boolean not null default false,
  view_count bigint not null default 0,
  heart_count bigint not null default 0,
  star_count bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_reactions (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('heart','star')),
  created_at timestamptz not null default now(),
  primary key(project_id,user_id,kind)
);

-- One view per signed-in user per project per UTC day.
create table if not exists public.project_daily_views (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  view_date date not null default (timezone('utc',now()))::date,
  created_at timestamptz not null default now(),
  primary key(project_id,user_id,view_date)
);

create index if not exists projects_published_created_idx on public.projects(published,created_at desc);
create index if not exists projects_creator_idx on public.projects(creator_id);
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_reactions enable row level security;
alter table public.project_daily_views enable row level security;

-- Public profile names are readable; only the owner can create/update their profile.
-- Profile rows contain email addresses, so they are NOT publicly readable.
-- A user can read only their own profile. Public creator display names can be
-- exposed later through a dedicated view that omits email.
create policy "users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "users insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "published projects are public" on public.projects for select using (published = true or auth.uid() = creator_id);
create policy "users create own projects" on public.projects for insert with check (auth.uid() = creator_id);
create policy "owners update projects" on public.projects for update using (auth.uid() = creator_id) with check (auth.uid() = creator_id);
create policy "owners delete projects" on public.projects for delete using (auth.uid() = creator_id);

create policy "reactions visible to all" on public.project_reactions for select using (true);
create policy "users manage own reactions" on public.project_reactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Daily view records are private to their viewer. Writes happen only through SECURITY DEFINER RPC.
create policy "viewers see own daily views" on public.project_daily_views for select using (auth.uid() = user_id);

-- Create profile row automatically after signup. Unique constraint rejects duplicate usernames.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare uname text;
begin
  uname := coalesce(new.raw_user_meta_data->>'username','');
  insert into public.profiles(id,username,email)
  values(new.id,uname,new.email);
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Toggle a heart or star. Unique key prevents duplicate reactions by the same user.
create or replace function public.toggle_reaction(p_project_id uuid,p_kind text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare did_add boolean;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if p_kind not in ('heart','star') then raise exception 'Invalid reaction'; end if;
  if not exists(select 1 from public.projects where id=p_project_id and published=true) then raise exception 'Project not found'; end if;
  delete from public.project_reactions where project_id=p_project_id and user_id=auth.uid() and kind=p_kind;
  if found then
    did_add := false;
  else
    insert into public.project_reactions(project_id,user_id,kind) values(p_project_id,auth.uid(),p_kind);
    did_add := true;
  end if;
  update public.projects set
    heart_count=(select count(*) from public.project_reactions where project_id=p_project_id and kind='heart'),
    star_count=(select count(*) from public.project_reactions where project_id=p_project_id and kind='star')
  where id=p_project_id;
  return did_add;
end;
$$;

-- A user can revisit freely, but only the first view for that project on a UTC date counts.
create or replace function public.record_project_view(p_project_id uuid)
returns bigint language plpgsql security definer set search_path = public
as $$
declare inserted_count integer;
declare resulting_count bigint;
begin
  if auth.uid() is null then raise exception 'Sign in required to count a unique daily view'; end if;
  insert into public.project_daily_views(project_id,user_id,view_date)
  values(p_project_id,auth.uid(),(timezone('utc',now()))::date)
  on conflict do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 1 then
    update public.projects set view_count=view_count+1 where id=p_project_id and published=true;
  end if;
  select view_count into resulting_count from public.projects where id=p_project_id and published=true;
  if resulting_count is null then raise exception 'Project not found'; end if;
  return resulting_count;
end;
$$;

grant execute on function public.toggle_reaction(uuid,text) to authenticated;
grant execute on function public.record_project_view(uuid) to authenticated;
grant select on public.profiles,public.projects,public.project_reactions to anon,authenticated;
grant insert,update,delete on public.projects to authenticated;
grant select on public.project_daily_views to authenticated;


-- WorldForge v3: comments, privacy-safe creator directory, and basic abuse controls.
create table if not exists public.project_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists project_comments_project_created_idx on public.project_comments(project_id,created_at);
alter table public.project_comments enable row level security;
create policy "visible comments readable" on public.project_comments for select using (hidden=false);
create policy "signed-in users comment on published projects" on public.project_comments for insert to authenticated with check (auth.uid()=author_id and exists(select 1 from public.projects p where p.id=project_id and p.published=true));
create policy "authors can delete own comments" on public.project_comments for delete to authenticated using (auth.uid()=author_id);
grant select on public.project_comments to anon,authenticated;
grant insert,delete on public.project_comments to authenticated;

-- Public profile directory deliberately excludes email addresses.
create or replace view public.public_profiles with (security_invoker=true) as
 select id,username,created_at from public.profiles;
grant select on public.public_profiles to anon,authenticated;

-- Restrict callable RPCs to authenticated users; never expose service credentials in the browser.
revoke all on function public.toggle_reaction(uuid,text) from public, anon;
revoke all on function public.record_project_view(uuid) from public, anon;
grant execute on function public.toggle_reaction(uuid,text) to authenticated;
grant execute on function public.record_project_view(uuid) to authenticated;
