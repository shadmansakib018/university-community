-- Profiles: one public profile per auth user (display name + student status).
-- Email and other private data stay in auth.users. See docs/DATABASE.md.

create type public.student_status as enum ('incoming', 'current');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
    constraint profiles_display_name_length check (char_length(btrim(display_name)) between 2 and 50),
  student_status public.student_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Grants: clients can read profiles and edit only these two columns.
-- Profiles are created by the trigger below, never by clients.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, student_status) on public.profiles to authenticated;

alter table public.profiles enable row level security;

create policy "profiles: signed-in users can read"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles: users update their own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Keep updated_at current.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile for every new auth user from the sign-up metadata.
-- Bad or missing values fall back to safe defaults so sign-up never fails.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  v_status text := new.raw_user_meta_data ->> 'student_status';
begin
  if char_length(v_display_name) not between 2 and 50 then
    v_display_name := btrim(left(split_part(coalesce(new.email, ''), '@', 1), 50));
  end if;

  if char_length(v_display_name) < 2 then
    v_display_name := 'Student';
  end if;

  insert into public.profiles (id, display_name, student_status)
  values (
    new.id,
    v_display_name,
    case
      when v_status in ('incoming', 'current') then v_status::public.student_status
      else 'incoming'::public.student_status
    end
  );

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
