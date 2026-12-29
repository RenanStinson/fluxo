begin;
select '1..1';
insert into auth.users (id) values ('ab000000-0000-4000-8000-000000000001'), ('ab000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'ab000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();

insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule, installment_count) values
  ('ab000000-0000-4000-8000-000000000011', 'Aluguel', 'expense', 21000, '2026-12-01', 'monthly', null),
  ('ab000000-0000-4000-8000-000000000012', 'Compra', 'expense', 10000, '2026-12-01', 'installments', 3);

do $$
declare
  account constant uuid := auth.uid();
  rent constant uuid := 'ab000000-0000-4000-8000-000000000011';
  purchase constant uuid := 'ab000000-0000-4000-8000-000000000012';
  batch uuid;
  plan jsonb;
  original_count integer := (select count(*) from public.personal_entries);
  incoming jsonb := '[{"month":"2027-01-01","description":"Salário","direction":"income","amount_cents":180011,"choice":"new"},
    {"month":"2027-01-01","description":"Café","direction":"expense","amount_cents":513,"choice":"new"},
    {"month":"2027-02-01","description":"Frete","direction":"expense","amount_cents":100,"choice":"new"},
    {"month":"2027-02-01","description":"Ignorado","direction":"income","amount_cents":999,"choice":"skip"}]';
begin
  begin
    perform public.import_personal_csv(account, repeat('a',64), incoming || jsonb_build_array(jsonb_build_object(
      'month','2027-01-01','description','Inconsistente','direction','expense','amount_cents',12,'choice',rent)));
    raise exception 'Accepted inconsistent association';
  exception when foreign_key_violation then null;
  end;
  if (select count(*) from public.personal_entries) <> original_count
    or exists(select from public.personal_csv_batches) then raise exception 'Partial import'; end if;
  incoming := incoming || jsonb_build_array(
    jsonb_build_object('month','2027-01-01','description','Mensal','direction','expense','amount_cents',21000,'choice',rent),
    jsonb_build_object('month','2027-02-01','description','Parcela final','direction','expense','amount_cents',3334,'choice',purchase));
  batch := public.import_personal_csv(account, repeat('b',64), incoming);
  if (select count(*) from public.personal_entries) <> original_count + 3
    or (select count(*) from public.personal_csv_items) <> 5
    or not exists(select from public.personal_csv_batches where id = batch and added = 3 and linked = 2 and skipped = 1)
    or (select sum(case when direction = 'expense' then -amount_cents else amount_cents end)
      from public.personal_entries where schedule = 'once') <> 179398 then
    raise exception 'Totals or associations inconsistent';
  end if;
  begin
    perform public.import_personal_csv(account, repeat('b',64), incoming);
    raise exception 'Duplicate batch accepted';
  exception when unique_violation then null;
  end;
  begin
    perform public.import_personal_csv(account, repeat('a',64), incoming);
    raise exception 'Occurrence linked twice';
  exception when unique_violation then null;
  end;
  if (select count(*) from public.personal_entries) <> original_count + 3 then raise exception 'Duplicate rows'; end if;
  plan := public.undo_personal_csv(account, batch);
  if jsonb_array_length(plan) <> 5 then raise exception 'Invalid preview'; end if;
  update public.personal_entries set amount_cents = 802 where description = 'Café';
  insert into public.personal_confirmations(entry_id, applies_on)
    select id, starts_on from public.personal_entries where description = 'Salário';
  begin
    perform public.undo_personal_csv(account,batch,plan);
    raise exception 'Stale plan allowed';
  exception when invalid_parameter_value then null;
  end;

  perform set_config('request.jwt.claim.sub', 'ab000000-0000-4000-8000-000000000002', true);
  perform public.ensure_personal_workspace();
  if exists(select from public.personal_csv_items) or exists(select from public.personal_csv_batches) then
    raise exception 'Cross-user read';
  end if;
  begin
    perform public.undo_personal_csv(account,batch,plan);
    raise exception 'Cross-user undo';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.import_personal_csv(auth.uid(),repeat('c',64),incoming);
    raise exception 'Cross-user link';
  exception when foreign_key_violation then null;
  end;
  perform public.import_personal_csv(auth.uid(), repeat('b',64), jsonb_build_array(incoming->0));
  if (select count(*) from public.personal_entries) <> 1 then raise exception 'Owner scope mismatch'; end if;
  perform set_config('request.jwt.claim.sub', 'ab000000-0000-4000-8000-000000000001', true);

  plan := public.undo_personal_csv(account,batch);
  if (select count(*) from jsonb_array_elements(plan) j where j->>'decision' = 'keep') <> 2
    or (select count(*) from jsonb_array_elements(plan) j where j->>'decision' = 'unlink') <> 2 then
    raise exception 'Unsafe reversal plan: %',plan;
  end if;
  perform public.undo_personal_csv(account,batch,plan);
  if (select count(*) from public.personal_entries) <> original_count + 2
    or exists(select from public.personal_csv_batches) or exists(select from public.personal_csv_items)
    or not exists(select from public.personal_entries where description='Café' and amount_cents = 802)
    or exists(select from public.personal_entries where description='Frete')
    or not exists(select from public.personal_confirmations)
    or (select count(*) from public.personal_entries where id in (rent, purchase)) <> 2 then
    raise exception 'Edited, confirmed or manual history affected';
  end if;
  -- The batch can be submitted again after undo. Validate the specific series occurrence at commit time.
  perform public.change_personal_series(rent, '2027-02-01', 'edit', 'month', 'Aluguel ajustado', 28799);
  incoming := jsonb_build_array(jsonb_build_object('month','2027-02-01','description','Aluguel',
    'direction','expense','amount_cents',21000,'choice',rent));
  begin
    perform public.import_personal_csv(account,repeat('b',64),incoming);
    raise exception 'Matched the base amount instead of the monthly adjustment';
  exception when foreign_key_violation then null;
  end;
  incoming := jsonb_set(incoming,'{0,amount_cents}','28799'::jsonb);
  batch := public.import_personal_csv(account, repeat('b',64),incoming);
  plan := public.undo_personal_csv(account,batch);
  if plan->0->>'decision' is distinct from 'unlink' then raise exception 'Manual adjustment not preserved'; end if;
  perform public.undo_personal_csv(account,batch,plan);
  perform public.change_personal_series(rent,'2027-02-01','delete','month');
  begin
    perform public.import_personal_csv(account,repeat('d',64),incoming);
    raise exception 'Linked deleted occurrence';
  exception when foreign_key_violation then null;
  end;
  if exists(select from public.personal_csv_batches) then raise exception 'Partial batch for deleted occurrence'; end if;
end $$;
select 'ok 1 - CSV isolation, idempotency, matching, rollback and reviewed undo';
rollback;
