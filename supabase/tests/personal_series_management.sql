begin;

select '1..1';

insert into auth.users (id) values ('bd000000-0000-4000-8000-000000000001'), ('bd000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'bd000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();

insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule, installment_count)
values
  ('bd000000-0000-4000-8000-000000000011', 'Salário', 'income', 10000, '2026-11-01', 'monthly', null),
  ('bd000000-0000-4000-8000-000000000012', 'Compra', 'expense', 120003, '2026-11-01', 'installments', 4),
  ('bd000000-0000-4000-8000-000000000013', 'Aluguel', 'expense', 10000, '2026-11-01', 'monthly', null);

do $$
declare
  income constant uuid := 'bd000000-0000-4000-8000-000000000011';
  purchase constant uuid := 'bd000000-0000-4000-8000-000000000012';
  rent constant uuid := 'bd000000-0000-4000-8000-000000000013';
begin
  if not public.change_personal_series(income, '2026-11-01', 'edit', 'month', 'Novembro', 12000)
    or not public.change_personal_series(income, '2026-12-01', 'edit', 'month', 'Dezembro', 13000)
    or not public.change_personal_series(income, '2027-01-01', 'delete', 'month')
    or not public.change_personal_series(income, '2026-12-01', 'edit', 'forward', 'Reajuste', 15000) then
    raise exception 'Recurring edits or point deletion failed';
  end if;

  if (select count(*) from public.personal_entry_adjustments where entry_id = income) <> 3
    or not exists (select 1 from public.personal_entry_adjustments where entry_id = income and applies_on = '2026-11-01' and amount_cents = 12000)
    or not exists (select 1 from public.personal_entry_adjustments where entry_id = income and applies_on = '2026-12-01' and scope = 'forward' and amount_cents = 15000)
    or not exists (select 1 from public.personal_entry_adjustments where entry_id = income and applies_on = '2027-01-01' and deleted)
    or public.change_personal_series(income, '2027-01-01', 'edit', 'month', 'Inválido', 100) then
    raise exception 'Forward edit lost history, retained a superseded edit, or restored a deletion';
  end if;

  if not public.change_personal_series(income, '2027-02-01', 'edit', 'all', 'Salário integral', 17000) then
    raise exception 'Editing the complete recurrence failed';
  end if;
  if (select count(*) from public.personal_entry_adjustments where entry_id = income) <> 1
    or not exists (select 1 from public.personal_entries where id = income and starts_on = '2026-11-01' and amount_cents = 17000) then
    raise exception 'Editing the entire recurrence did not preserve its ID, start and exclusions';
  end if;
  if not public.change_personal_series(income, '2027-03-01', 'delete', 'forward') then
    raise exception 'Recurring tail deletion failed';
  end if;
  if not exists (select 1 from public.personal_entries where id = income and ends_on = '2027-02-01')
    or public.change_personal_series(income, '2027-03-01', 'delete', 'all') then
    raise exception 'Recurring tail deletion or stale occurrence protection failed';
  end if;
  if not public.change_personal_series(rent, '2026-12-01', 'end', 'forward') then
    raise exception 'Stopping a recurrence failed';
  end if;
  if not exists (select 1 from public.personal_entries where id = rent and ends_on = '2026-12-01') then
    raise exception 'Stopping a recurrence must include the selected month';
  end if;

  if not public.change_personal_series(purchase, '2026-12-01', 'edit', 'month', 'Parcela especial', 31000)
    or public.change_personal_series(purchase, '2026-12-01', 'edit', 'forward', 'Escopo inválido', 20000) then
    raise exception 'Individual installment editing or scope validation failed';
  end if;
  begin
    perform public.change_personal_series(purchase, '2026-12-01', 'edit', 'all', 'Plano inválido', 2, null, null, 3);
    raise exception 'Invalid installment plan was accepted';
  exception when check_violation then null;
  end;
  if not exists (select 1 from public.personal_entry_adjustments where entry_id = purchase and amount_cents = 31000) then
    raise exception 'A failed full edit erased an existing override';
  end if;
  if not public.change_personal_series(purchase, '2027-01-01', 'delete', 'month')
    or not public.change_personal_series(purchase, '2026-12-01', 'edit', 'all', 'Compra editada', 150002, null, null, 5) then
    raise exception 'Full purchase edit or point deletion failed';
  end if;
  if not exists (select 1 from public.personal_entries where id = purchase and amount_cents = 150002 and installment_count = 5)
    or (select count(*) from public.personal_entry_adjustments where entry_id = purchase) <> 1
    or not exists (select 1 from public.personal_entry_adjustments where entry_id = purchase and applies_on = '2027-01-01' and deleted) then
    raise exception 'Full purchase edit changed installment identity or restored a deletion';
  end if;
  if not public.change_personal_series(purchase, '2027-02-01', 'delete', 'forward') then
    raise exception 'Installment tail deletion failed';
  end if;
  if not exists (select 1 from public.personal_entries where id = purchase and ends_on = '2027-01-01' and installment_count = 5) then
    raise exception 'Installment tail deletion recalculated the original count';
  end if;
end;
$$;

set local request.jwt.claim.sub = 'bd000000-0000-4000-8000-000000000002';
select public.ensure_personal_workspace();

do $$
begin
  if exists (select 1 from public.personal_entry_adjustments)
    or public.change_personal_series('bd000000-0000-4000-8000-000000000011', '2026-11-01', 'delete', 'all') then
    raise exception 'A tenant could read or manage another tenant’s series';
  end if;
  begin
    insert into public.personal_entry_adjustments (entry_id, direction, schedule, applies_on, scope, deleted)
    values ('bd000000-0000-4000-8000-000000000011', 'income', 'monthly', '2026-11-01', 'month', true);
    raise exception 'An adjustment could point to another tenant’s series';
  exception when foreign_key_violation then null;
  end;
end;
$$;

set local request.jwt.claim.sub = 'bd000000-0000-4000-8000-000000000001';
do $$
begin
  if not public.change_personal_series('bd000000-0000-4000-8000-000000000011', '2026-12-01', 'delete', 'all')
    or not public.change_personal_series('bd000000-0000-4000-8000-000000000012', '2026-12-01', 'delete', 'all') then
    raise exception 'A full series deletion failed';
  end if;
  if exists (select 1 from public.personal_entry_adjustments) then
    raise exception 'A full series deletion did not also delete its adjustments';
  end if;
end;
$$;

select 'ok 1 - scoped series changes are atomic and isolated';

rollback;
