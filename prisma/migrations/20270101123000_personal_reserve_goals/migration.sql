-- CreateTable
CREATE TABLE "public"."personal_reserve_goals" (
    "user_id" UUID NOT NULL DEFAULT auth.uid(),
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "target_cents" INTEGER NOT NULL,

    CONSTRAINT "personal_reserve_goals_pkey" PRIMARY KEY ("user_id","id")
);

-- CreateTable
CREATE TABLE "public"."personal_reserve_movements" (
    "user_id" UUID NOT NULL DEFAULT auth.uid(),
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "goal_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "change_cents" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "personal_reserve_movements_pkey" PRIMARY KEY ("user_id","id")
);

-- CreateIndex
CREATE INDEX "personal_reserve_movements_user_id_goal_id_month_idx" ON "public"."personal_reserve_movements"("user_id", "goal_id", "month");

-- AddForeignKey
ALTER TABLE "public"."personal_reserve_goals" ADD CONSTRAINT "personal_reserve_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."personal_workspaces"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."personal_reserve_movements" ADD CONSTRAINT "personal_reserve_movements_user_id_goal_id_fkey" FOREIGN KEY ("user_id", "goal_id") REFERENCES "public"."personal_reserve_goals"("user_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Only deleting the owner's workspace may cascade through a nonempty history.
ALTER TABLE "public"."personal_reserve_movements" ADD CONSTRAINT "personal_reserve_movements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."personal_workspaces"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION;

alter table public.personal_reserve_goals
  add constraint reserve_name_valid check (name = btrim(name) and char_length(name) between 1 and 72),
  add constraint reserve_target_valid check (target_cents between 1 and 1000000000);
create unique index reserve_goal_name on public.personal_reserve_goals(user_id, lower(name));

alter table public.personal_reserve_movements
  add constraint reserve_month_valid check (extract(day from month) = 1 and month >= date '1900-01-01'
    and month <= date_trunc('month', now() at time zone 'America/Sao_Paulo')::date),
  add constraint reserve_change_valid check (change_cents between -1000000000 and 1000000000 and change_cents <> 0);

alter table public.personal_reserve_goals enable row level security;
alter table public.personal_reserve_movements enable row level security;
revoke all on public.personal_reserve_goals, public.personal_reserve_movements from public, anon, authenticated;
grant select, insert (user_id, id, name, target_cents), update (name, target_cents), delete
  on public.personal_reserve_goals to authenticated;
grant select, insert (user_id, id, goal_id, month, change_cents), delete
  on public.personal_reserve_movements to authenticated;
create policy owner_access on public.personal_reserve_goals for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy owner_access on public.personal_reserve_movements for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy empty_goal on public.personal_reserve_goals as restrictive for delete to authenticated
  using (not exists (select 1 from public.personal_reserve_movements m
    where m.user_id = personal_reserve_goals.user_id and m.goal_id = personal_reserve_goals.id));

-- Serialize changes per goal. A retroactive correction must preserve every monthly closing.
create function public.check_reserve_history() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := coalesce(new.user_id, old.user_id);
  goal uuid := coalesce(new.goal_id, old.goal_id);
begin
  perform 1 from public.personal_reserve_goals where user_id = owner_id and id = goal for no key update;
  if not found then return null; end if;
  if exists (
    select 1 from (
      select sum(sum(change_cents)) over (order by month) as balance
      from public.personal_reserve_movements where user_id = owner_id and goal_id = goal group by month
    ) history where balance < 0
  ) then
    raise check_violation using message = 'Negative reserve balance';
  end if;
  return null;
end;
$$;
revoke all on function public.check_reserve_history() from public, anon, authenticated;
create trigger reserve_history_valid after insert or delete on public.personal_reserve_movements
  for each row execute function public.check_reserve_history();

insert into public.beta_features(feature_id, active) values ('FLX-13', true);
