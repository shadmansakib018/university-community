-- Posts and flat comments inside a group. Members only. See docs/DATABASE.md.

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null
    constraint posts_title_length check (char_length(btrim(title)) between 3 and 150),
  body text not null
    constraint posts_body_length check (char_length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index posts_group_id_created_at_idx on public.posts (group_id, created_at desc);
create index posts_author_id_idx on public.posts (author_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null
    constraint comments_body_length check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index comments_post_id_created_at_idx on public.comments (post_id, created_at);
create index comments_author_id_idx on public.comments (author_id);

-- Grants: no UPDATE, and author_id is never insertable (it defaults to auth.uid()).
revoke all on public.posts from anon, authenticated;
revoke all on public.comments from anon, authenticated;

grant select, delete on public.posts to authenticated;
grant insert (group_id, title, body) on public.posts to authenticated;

grant select, delete on public.comments to authenticated;
grant insert (post_id, body) on public.comments to authenticated;

-- RLS
alter table public.posts enable row level security;
alter table public.comments enable row level security;

create policy "posts: members can read"
  on public.posts for select
  to authenticated
  using (public.is_group_member(group_id));

create policy "posts: members can create as themselves"
  on public.posts for insert
  to authenticated
  with check (author_id = (select auth.uid()) and public.is_group_member(group_id));

create policy "posts: authors can delete"
  on public.posts for delete
  to authenticated
  using (author_id = (select auth.uid()));

create policy "comments: members can read"
  on public.comments for select
  to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id and public.is_group_member(p.group_id)
    )
  );

create policy "comments: members can create as themselves"
  on public.comments for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.posts p
      where p.id = post_id and public.is_group_member(p.group_id)
    )
  );

create policy "comments: authors can delete"
  on public.comments for delete
  to authenticated
  using (author_id = (select auth.uid()));
