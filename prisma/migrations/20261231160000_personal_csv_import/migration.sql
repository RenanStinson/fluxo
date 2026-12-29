-- CreateTable
CREATE TABLE "public"."personal_csv_batches" (
    "user_id" UUID NOT NULL DEFAULT auth.uid(),
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "fingerprint" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "first_month" DATE NOT NULL,
    "last_month" DATE NOT NULL,
    "added" INTEGER NOT NULL,
    "linked" INTEGER NOT NULL,
    "skipped" INTEGER NOT NULL,

    CONSTRAINT "personal_csv_batches_pkey" PRIMARY KEY ("user_id","id")
);

-- CreateTable
CREATE TABLE "public"."personal_csv_items" (
    "user_id" UUID NOT NULL DEFAULT auth.uid(),
    "batch_id" UUID NOT NULL,
    "entry_id" UUID NOT NULL,
    "applies_on" DATE NOT NULL,
    "source_description" TEXT NOT NULL,
    "original" JSONB,

    CONSTRAINT "personal_csv_items_pkey" PRIMARY KEY ("user_id","entry_id","applies_on")
);

-- CreateIndex
CREATE INDEX "personal_csv_batches_user_id_created_at_id_idx" ON "public"."personal_csv_batches"("user_id", "created_at" DESC, "id");

-- CreateIndex
CREATE UNIQUE INDEX "personal_csv_batches_user_id_fingerprint_key" ON "public"."personal_csv_batches"("user_id", "fingerprint");

-- CreateIndex
CREATE INDEX "personal_csv_items_user_id_batch_id_idx" ON "public"."personal_csv_items"("user_id", "batch_id");

-- AddForeignKey
ALTER TABLE "public"."personal_csv_batches" ADD CONSTRAINT "personal_csv_batches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."personal_workspaces"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."personal_csv_items" ADD CONSTRAINT "personal_csv_items_user_id_batch_id_fkey" FOREIGN KEY ("user_id", "batch_id") REFERENCES "public"."personal_csv_batches"("user_id", "id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."personal_csv_items" ADD CONSTRAINT "personal_csv_items_user_id_entry_id_fkey" FOREIGN KEY ("user_id", "entry_id") REFERENCES "public"."personal_entries"("user_id", "id") ON DELETE CASCADE ON UPDATE NO ACTION;

alter table public.personal_csv_batches
  add constraint personal_csv_key check (fingerprint ~ '^[0-9a-f]{64}$'),
  add constraint personal_csv_counts check (added >= 0 and linked >= 0 and skipped >= 0
    and added + linked between 1 and 300 and skipped <= 300 - added - linked and first_month <= last_month);

alter table public.personal_csv_items
  add constraint personal_csv_month check (extract(day from applies_on) = 1 and applies_on between date '1900-01-01' and date '9999-12-01'),
  add constraint personal_csv_description check (char_length(btrim(source_description)) between 1 and 120);

alter table public.personal_csv_batches enable row level security;
alter table public.personal_csv_items enable row level security;
revoke all on public.personal_csv_batches, public.personal_csv_items from public, anon, authenticated;
grant select, insert, delete on public.personal_csv_batches to authenticated;
grant select, insert on public.personal_csv_items to authenticated;
create policy owner_access on public.personal_csv_batches for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy owner_access on public.personal_csv_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Serialise retries for the same workspace. A single RPC is a single database transaction.
create function public.import_personal_csv(p_owner uuid, p_fingerprint text, p_rows jsonb)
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
    as r(month date, description text, amount_cents int, direction text, choice text)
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
      insert into public.personal_entries as e (user_id, description, direction, amount_cents, starts_on, schedule)
        values (owner_id, row_data.description, row_data.direction, row_data.amount_cents, row_data.month, 'once')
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

-- A null review only reads the plan. A confirmed review must still match all current decisions.
create function public.undo_personal_csv(p_owner uuid, p_batch uuid, p_review jsonb default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  plan jsonb;
begin
  if owner_id is null or owner_id is distinct from p_owner then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtext('personal_csv'), hashtext(owner_id::text));
  perform id from public.personal_csv_batches where user_id = owner_id and id = p_batch;
  if not found then raise invalid_parameter_value using message = 'Batch unavailable'; end if;
  -- Lock the entry before checking edits and confirmations so a concurrent change cannot be lost.
  perform e.id from public.personal_entries e join public.personal_csv_items i
    on (i.user_id, i.entry_id) = (e.user_id, e.id)
    where i.user_id = owner_id and i.batch_id = p_batch order by e.id for update of e;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.entry_id, 'month', i.applies_on, 'description', e.description, 'source', i.source_description,
    'decision', case when i.original is null then 'unlink'
      when i.original is distinct from to_jsonb(e) or exists (
        select 1 from public.personal_confirmations c where c.user_id = owner_id and c.entry_id = e.id
      ) or exists (
        select 1 from public.personal_csv_items other where other.user_id = owner_id
          and other.entry_id = e.id and other.batch_id <> p_batch
      ) then 'keep' else 'remove' end
    ) order by i.applies_on, i.entry_id), '[]'::jsonb) into plan
    from public.personal_csv_items i join public.personal_entries e
      on (e.user_id, e.id) = (i.user_id, i.entry_id)
    where i.user_id = owner_id and i.batch_id = p_batch;

  if p_review is null then return plan; end if;
  if plan <> p_review then raise invalid_parameter_value using message = 'Review changed'; end if;
  delete from public.personal_entries e using jsonb_to_recordset(plan) as r(id uuid, decision text)
    where e.user_id = owner_id and e.id = r.id and r.decision = 'remove';
  delete from public.personal_csv_batches where user_id = owner_id and id = p_batch;
  return plan;
end;
$$;
revoke all on function public.undo_personal_csv(uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.undo_personal_csv(uuid,uuid,jsonb) to authenticated;

insert into public.beta_features (feature_id, active) values ('FLX-09', true);
