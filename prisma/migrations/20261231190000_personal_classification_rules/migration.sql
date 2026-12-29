-- CreateTable
CREATE TABLE "public"."personal_classification_rules" (
    "user_id" UUID NOT NULL DEFAULT auth.uid(),
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pattern" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "direction" TEXT NOT NULL,
    "category_id" UUID,
    "entry_type_id" UUID,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "personal_classification_rules_pkey" PRIMARY KEY ("user_id","id")
);

-- CreateIndex
CREATE INDEX "personal_classification_rules_user_id_category_id_idx" ON "public"."personal_classification_rules"("user_id", "category_id");

-- CreateIndex
CREATE INDEX "personal_classification_rules_user_id_entry_type_id_directi_idx" ON "public"."personal_classification_rules"("user_id", "entry_type_id", "direction");

-- CreateIndex
CREATE UNIQUE INDEX "personal_classification_rules_user_id_priority_key" ON "public"."personal_classification_rules"("user_id", "priority");

-- AddForeignKey
ALTER TABLE "public"."personal_classification_rules" ADD CONSTRAINT "personal_classification_rules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."personal_workspaces"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."personal_classification_rules" ADD CONSTRAINT "personal_classification_rules_user_id_category_id_fkey" FOREIGN KEY ("user_id", "category_id") REFERENCES "public"."personal_categories"("user_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."personal_classification_rules" ADD CONSTRAINT "personal_classification_rules_user_id_entry_type_id_direct_fkey" FOREIGN KEY ("user_id", "entry_type_id", "direction") REFERENCES "public"."personal_entry_types"("user_id", "id", "direction") ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table public.personal_classification_rules
  add constraint personal_rules_text check (char_length(btrim(pattern)) between 2 and 80),
  add constraint personal_rules_priority check (priority between 1 and 9999),
  add constraint personal_rules_direction check (direction in ('income', 'expense')),
  add constraint personal_rules_targets check (category_id is not null or entry_type_id is not null);

alter table public.personal_classification_rules enable row level security;
revoke all on public.personal_classification_rules from public, anon, authenticated;
grant select, insert, delete, update (direction, pattern, category_id, entry_type_id, priority, active)
  on public.personal_classification_rules to authenticated;
create policy owner_access on public.personal_classification_rules for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create trigger personal_rules_classifications_available
  before insert or update of direction, category_id, entry_type_id on public.personal_classification_rules
  for each row execute function public.check_personal_entry_classifications();

-- Move rules with the existing item references as part of the same replacement transaction.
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
  update public.personal_classification_rules set category_id = p_target where user_id = owner_id and category_id = p_source;
  delete from public.personal_categories where user_id = owner_id and id = p_source;
  return found;
end;
$$;

-- A confirmed classification only applies to a newly inserted movement. Matched entries stay intact.
create or replace function public.import_personal_csv(p_owner uuid, p_fingerprint text, p_rows jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  batch uuid;
  row_data record;
  target uuid;
  snapshot jsonb;
  entry public.personal_entries%rowtype;
  adjustment public.personal_entry_adjustments%rowtype;
  month_offset integer;
  cents integer;
begin
  if owner_id is null or owner_id is distinct from p_owner or jsonb_typeof(p_rows) is distinct from 'array'
    or jsonb_array_length(p_rows) not between 1 and 300 then
    raise invalid_parameter_value using message = 'Invalid CSV request';
  end if;
  perform pg_advisory_xact_lock(hashtext('personal_csv'), hashtext(owner_id::text));
  if exists(select 1 from public.personal_csv_batches where user_id = owner_id and fingerprint = p_fingerprint)
    then raise unique_violation using message = 'CSV already imported'; end if;

  insert into public.personal_csv_batches(user_id, fingerprint, first_month, last_month, added, linked, skipped)
    select owner_id, p_fingerprint, min(month), max(month), count(*) filter (where choice = 'new'),
      count(*) filter (where choice not in ('new','skip')), count(*) filter (where choice = 'skip')
    from jsonb_to_recordset(p_rows) as r(month date, choice text)
    returning id into batch;

  for row_data in select * from jsonb_to_recordset(p_rows)
    as r(month date, description text, amount_cents int, direction text, choice text, category_id uuid, entry_type_id uuid)
  loop
    if row_data.choice is null or row_data.month is null or extract(day from row_data.month) <> 1
      or row_data.amount_cents is null or row_data.amount_cents not between 1 and 1000000000
      or row_data.direction is null or row_data.direction not in ('income','expense')
      or row_data.description is null or char_length(btrim(row_data.description)) not between 1 and 120 then
      raise invalid_parameter_value using message = 'Invalid CSV row';
    end if;
    if row_data.choice = 'skip' then continue; end if;
    snapshot := null;
    if row_data.choice = 'new' then
      insert into public.personal_entries as e (user_id, description, direction, amount_cents, starts_on, schedule, category_id, entry_type_id)
        values (owner_id, row_data.description, row_data.direction, row_data.amount_cents, row_data.month, 'once', row_data.category_id, row_data.entry_type_id)
        returning id, to_jsonb(e) into target, snapshot;
    else
      target := row_data.choice::uuid;
      select * into entry from public.personal_entries
        where user_id = owner_id and id = target and direction = row_data.direction
          and starts_on <= row_data.month and (ends_on is null or ends_on >= row_data.month) for update;
      if not found then raise foreign_key_violation using message = 'Unavailable entry'; end if;
      month_offset := (extract(year from row_data.month) - extract(year from entry.starts_on)) * 12
        + extract(month from row_data.month) - extract(month from entry.starts_on);
      cents := entry.amount_cents;
      if entry.schedule = 'once' and month_offset <> 0 then raise foreign_key_violation; end if;
      if entry.schedule = 'installments' then
        if month_offset >= entry.installment_count then raise foreign_key_violation; end if;
        cents := cents / entry.installment_count + case when month_offset + 1 = entry.installment_count
          then cents % entry.installment_count else 0 end;
      end if;
      select * into adjustment from public.personal_entry_adjustments
        where user_id = owner_id and entry_id = target and applies_on <= row_data.month
          and (scope = 'forward' or applies_on = row_data.month)
        order by (scope = 'month') desc, applies_on desc limit 1;
      if found then
        if adjustment.deleted then raise foreign_key_violation; end if;
        cents := adjustment.amount_cents;
      end if;
      if cents <> row_data.amount_cents then raise foreign_key_violation using message = 'Amount changed'; end if;
    end if;
    insert into public.personal_csv_items (user_id, batch_id, entry_id, applies_on, source_description, original)
      values (owner_id, batch, target, row_data.month, row_data.description, snapshot);
  end loop;
  return batch;
end;
$$;
revoke all on function public.import_personal_csv(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.import_personal_csv(uuid,text,jsonb) to authenticated;

insert into public.beta_features(feature_id, active) values ('FLX-10',true);
