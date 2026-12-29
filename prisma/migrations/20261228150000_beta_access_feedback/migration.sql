create table public.personal_beta_access (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  feature_id text not null check (feature_id ~ '^FLX-[0-9]{2,}$'),
  active boolean not null default false,
  primary key (user_id, feature_id)
);

create table public.personal_beta_comments (
  user_id uuid not null default auth.uid(),
  feature_id text not null,
  id uuid not null default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 500 and body ~ '[^[:space:]]'),
  created_at timestamptz(6) not null default current_timestamp,
  primary key (user_id, id),
  foreign key (user_id, feature_id) references public.personal_beta_access(user_id, feature_id) on delete cascade
);

create index personal_beta_comments_user_id_feature_id_created_at_id_idx
  on public.personal_beta_comments (user_id, feature_id, created_at desc, id);

alter table public.personal_beta_access enable row level security;
alter table public.personal_beta_comments enable row level security;
revoke all on public.personal_beta_access, public.personal_beta_comments from public, anon, authenticated;
grant select on public.personal_beta_access, public.personal_beta_comments to authenticated;
grant insert (feature_id, body) on public.personal_beta_comments to authenticated;

create policy owner_access on public.personal_beta_access for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy owner_access on public.personal_beta_comments for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- A conferência na gravação também protege formulários abertos antes da suspensão.
create policy active_invitation on public.personal_beta_comments as restrictive for insert to authenticated
  with check (exists (
    select 1 from public.personal_beta_access a
    where a.user_id = (select auth.uid()) and a.feature_id = personal_beta_comments.feature_id and a.active
  ));
