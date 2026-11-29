-- Universities, their single group, and group membership. See docs/DATABASE.md.

create extension if not exists pg_trgm with schema extensions;

-- Reference data, loaded only by migrations (M3 seed).
create table public.universities (
  id bigint generated always as identity primary key,
  ipeds_unit_id integer not null unique,
  name text not null,
  city text not null,
  state char(2) not null,
  created_at timestamptz not null default now()
);

create index universities_name_trgm_idx
  on public.universities using gin (name extensions.gin_trgm_ops);

-- One group per university (unique university_id).
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  university_id bigint not null unique references public.universities (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- A user joins a group at most once (composite primary key).
create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index group_members_user_id_idx on public.group_members (user_id);

-- Every new university gets its group automatically.
create function public.create_group_for_university()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.groups (university_id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.create_group_for_university() from public, anon, authenticated;

create trigger universities_create_group
  after insert on public.universities
  for each row execute function public.create_group_for_university();

-- Is the caller a member of this group? Only ever answers about auth.uid().
-- SECURITY DEFINER avoids RLS recursion when group_members policies check membership.
create function public.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_group_member(uuid) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated;

-- Grants: anon gets nothing; authenticated gets the minimum.
revoke all on public.universities from anon, authenticated;
revoke all on public.groups from anon, authenticated;
revoke all on public.group_members from anon, authenticated;

grant select on public.universities to authenticated;
grant select on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant insert (group_id) on public.group_members to authenticated;

-- RLS
alter table public.universities enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

create policy "universities: signed-in users can read"
  on public.universities for select
  to authenticated
  using (true);

create policy "groups: signed-in users can read"
  on public.groups for select
  to authenticated
  using (true);

create policy "group_members: see own memberships and fellow members"
  on public.group_members for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_group_member(group_id));

create policy "group_members: join as yourself"
  on public.group_members for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "group_members: leave as yourself"
  on public.group_members for delete
  to authenticated
  using (user_id = (select auth.uid()));
