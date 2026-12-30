ALTER TABLE "public"."personal_csv_items" ADD COLUMN "ofx_key" VARCHAR(64);
ALTER TABLE public.personal_csv_items ADD CONSTRAINT personal_ofx_key_format
  CHECK (ofx_key IS NULL OR ofx_key ~ '^[a-f0-9]{64}$');
CREATE UNIQUE INDEX "personal_csv_items_user_id_ofx_key_key" ON "public"."personal_csv_items"("user_id", "ofx_key");

-- Persist the optional bank identity atomically with each new entry or link.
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
    as r(month date, description text, amount_cents int, direction text, choice text, category_id uuid, entry_type_id uuid, ofx_key text)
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
    insert into public.personal_csv_items (user_id, batch_id, entry_id, applies_on, source_description, original, ofx_key)
      values (owner_id, batch, target, row_data.month, row_data.description, snapshot, row_data.ofx_key);
  end loop;
  return batch;
end;
$$;
revoke all on function public.import_personal_csv(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.import_personal_csv(uuid,text,jsonb) to authenticated;

insert into public.beta_features(feature_id, active) values ('FLX-11', true);
