-- CreateTable
CREATE TABLE "public"."personal_entry_templates" (
    "user_id" UUID NOT NULL DEFAULT auth.uid(),
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "description" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "schedule" TEXT NOT NULL,
    "category_id" UUID,
    "entry_type_id" UUID,

    CONSTRAINT "personal_entry_templates_pkey" PRIMARY KEY ("user_id","id")
);

-- CreateIndex
CREATE INDEX "personal_entry_templates_user_id_category_id_idx" ON "public"."personal_entry_templates"("user_id", "category_id");

-- CreateIndex
CREATE INDEX "personal_entry_templates_user_id_entry_type_id_direction_idx" ON "public"."personal_entry_templates"("user_id", "entry_type_id", "direction");

-- AddForeignKey
ALTER TABLE "public"."personal_entry_templates" ADD CONSTRAINT "personal_entry_templates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."personal_workspaces"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."personal_entry_templates" ADD CONSTRAINT "personal_entry_templates_user_id_category_id_fkey" FOREIGN KEY ("user_id", "category_id") REFERENCES "public"."personal_categories"("user_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."personal_entry_templates" ADD CONSTRAINT "personal_entry_templates_user_id_entry_type_id_direction_fkey" FOREIGN KEY ("user_id", "entry_type_id", "direction") REFERENCES "public"."personal_entry_types"("user_id", "id", "direction") ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table public.personal_entry_templates
  add constraint personal_entry_templates_description check (length(btrim(description)) between 1 and 120),
  add constraint personal_entry_templates_direction check (direction in ('expense', 'income')),
  add constraint personal_entry_templates_schedule check (
    schedule in ('once', 'monthly') or (schedule = 'installments' and direction = 'expense')
  );

alter table public.personal_entry_templates enable row level security;
revoke all on public.personal_entry_templates from public, anon, authenticated;
grant select, insert, delete, update (category_id) on public.personal_entry_templates to authenticated;
create policy owner_access on public.personal_entry_templates for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create trigger personal_entry_templates_classifications_available
  before insert or update of category_id on public.personal_entry_templates
  for each row execute function public.check_personal_entry_classifications();

-- Category replacement must move the template references in the same transaction as the entries.
create or replace function public.replace_personal_category(p_source uuid, p_target uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null or p_source is null or p_target is null or p_source = p_target then return false; end if;

  perform id from public.personal_categories where user_id = owner_id and id in (p_source, p_target) order by id for update;
  if not exists (select 1 from public.personal_categories where user_id = owner_id and id = p_source)
    or not exists (select 1 from public.personal_categories where user_id = owner_id and id = p_target and active) then
    return false;
  end if;

  update public.personal_entries set category_id = p_target where user_id = owner_id and category_id = p_source;
  update public.personal_entry_adjustments set category_id = p_target where user_id = owner_id and category_id = p_source;
  update public.personal_entry_templates set category_id = p_target where user_id = owner_id and category_id = p_source;
  delete from public.personal_categories where user_id = owner_id and id = p_source;
  return found;
end;
$$;

insert into public.beta_features (feature_id, active) values ('FLX-08', true);
