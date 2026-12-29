begin;

create table public.beta_features (
  feature_id text primary key check (feature_id ~ '^FLX-[0-9]{2,}$'),
  active boolean not null default false
);
alter table public.beta_features enable row level security;
revoke all on public.beta_features from public, anon, authenticated;
grant select on public.beta_features to authenticated;
create policy active_features on public.beta_features for select to authenticated
  using (active and (select auth.uid()) is not null);

insert into public.beta_features (feature_id, active) values ('FLX-01', true), ('FLX-02', true);

-- Keep earlier feedback readable, even for retired pilots.
lock table public.personal_beta_comments in access exclusive mode;
insert into public.beta_features (feature_id)
  select distinct feature_id from public.personal_beta_comments
  on conflict (feature_id) do nothing;

alter table public.personal_beta_comments
  drop constraint personal_beta_comments_user_id_feature_id_fkey,
  add foreign key (user_id) references auth.users(id) on delete cascade,
  add foreign key (feature_id) references public.beta_features(feature_id) on delete restrict;

drop policy active_invitation on public.personal_beta_comments;
create policy active_feature on public.personal_beta_comments as restrictive for insert to authenticated
  with check (exists (
    select 1 from public.beta_features f
    where f.feature_id = personal_beta_comments.feature_id and f.active
  ));

drop table public.personal_beta_access;

commit;
