begin;

select '1..1';

insert into auth.users (id) values ('ca000000-0000-4000-8000-000000000001'), ('ca000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'ca000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();
select public.ensure_personal_workspace();

do $$
declare
  source constant uuid := 'ca000000-0000-4000-8000-000000000011';
  destination constant uuid := 'ca000000-0000-4000-8000-000000000012';
  expense_only constant uuid := 'ca000000-0000-4000-8000-000000000013';
  expense_entry constant uuid := 'ca000000-0000-4000-8000-000000000021';
  income_series constant uuid := 'ca000000-0000-4000-8000-000000000022';
  entry_before jsonb;
  adjustment_before jsonb;
begin
  if (select count(*) from public.personal_categories where usage_scope = 'expense' and active) <> 12
    or (select count(*) from public.personal_categories where usage_scope = 'income' and active) <> 7
    or (select count(*) from public.personal_categories where name = 'Outros') <> 2 then
    raise exception 'Starter categories are missing or duplicated';
  end if;
  insert into public.personal_categories (id, name, usage_scope, color, icon)
  values (source, 'Casa', 'both', '#37709f', 'home'), (destination, 'Família', 'both', '#204369', 'other'),
    (expense_only, 'Rotina', 'expense', '#954032', 'bills');
  insert into public.personal_categories (name, usage_scope) values ('Rotina', 'income');
  begin
    insert into public.personal_categories (name, usage_scope) values ('  ROTINA  ', 'both');
    raise exception 'Both contexts can bypass name uniqueness';
  exception when unique_violation then null;
  end;
  begin
    insert into public.personal_categories (name, usage_scope) values ('casa', 'income');
    raise exception 'An overlapping duplicate of a shared category was accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.personal_categories set icon = 'invalid', color = 'url(x)' where id = source;
    raise exception 'Unvalidated appearance data was accepted';
  exception when check_violation then null;
  end;

  insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule, category_id)
  values (expense_entry, 'Conta de casa', 'expense', 15000, '2026-12-01', 'once', source),
    (income_series, 'Aluguel recebido', 'income', 80000, '2026-12-01', 'monthly', null);
  if not public.change_personal_series(income_series, '2027-01-01', 'edit', 'month', 'Aluguel em janeiro', 87550, source) then
    raise exception 'An active shared category could not be added to a series adjustment';
  end if;
  begin
    update public.personal_categories set usage_scope = 'expense' where id = source;
    raise exception 'The scope change broke a historical link on an adjustment';
  exception when foreign_key_violation then null;
  end;

  update public.personal_categories set active = false where id = source;
  update public.personal_entries set description = 'Conta residencial', category_id = source where id = expense_entry;
  if not public.change_personal_series(income_series, '2027-01-01', 'edit', 'month', 'Aluguel ajustado', 87650, source) then
    raise exception 'A historical category could not be retained when editing an occurrence';
  end if;
  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, category_id)
    values ('Ligação indevida', 'expense', 200, '2027-01-01', 'once', source);
    raise exception 'Historical category was accepted for a new entry';
  exception when foreign_key_violation then null;
  end;
  begin
    perform public.change_personal_series(income_series, '2027-02-01', 'edit', 'month', 'Novo vínculo', 80000, source);
    raise exception 'Historical category was accepted for an unrelated occurrence';
  exception when foreign_key_violation then null;
  end;
  begin
    delete from public.personal_categories where id = source;
    raise exception 'A linked category could be deleted without a replacement';
  exception when foreign_key_violation then null;
  end;

  select to_jsonb(entry) - 'category_id' into entry_before from public.personal_entries as entry where id = expense_entry;
  select to_jsonb(item) - 'category_id' into adjustment_before from public.personal_entry_adjustments as item
    where entry_id = income_series and applies_on = '2027-01-01';
  begin
    perform public.replace_personal_category(source, expense_only);
    raise exception 'Replacement with an incompatible category was accepted';
  exception when foreign_key_violation then null;
  end;
  if not exists (select 1 from public.personal_entries where id = expense_entry and category_id = source) then
    raise exception 'The incompatible replacement modified the entry before failing on an adjustment';
  end if;
  update public.personal_categories set active = false where id = destination;
  if public.replace_personal_category(source, destination) then raise exception 'Inactive replacements were allowed'; end if;
  update public.personal_categories set active = true where id = destination;
  if not public.replace_personal_category(source, destination) then raise exception 'Valid replacement failed'; end if;
  if exists (select 1 from public.personal_categories where id = source)
    or not exists (select 1 from public.personal_entries as entry where id = expense_entry
      and category_id = destination and to_jsonb(entry) - 'category_id' = entry_before)
    or not exists (select 1 from public.personal_entry_adjustments as item where entry_id = income_series
      and applies_on = '2027-01-01' and category_id = destination and to_jsonb(item) - 'category_id' = adjustment_before) then
    raise exception 'Replacement changed more than the classification links';
  end if;
end;
$$;

set local request.jwt.claim.sub = 'ca000000-0000-4000-8000-000000000002';
select public.ensure_personal_workspace();
do $$
begin
  if exists (select 1 from public.personal_categories where name = 'Família') or public.replace_personal_category(
    'ca000000-0000-4000-8000-000000000012', 'ca000000-0000-4000-8000-000000000013'
  ) then
    raise exception 'Cross-tenant category access or transfer was allowed';
  end if;
end;
$$;

select 'ok 1 - category appearance, constraints, history and replacement enforce ownership';

rollback;
