begin;

select '1..1';

insert into auth.users (id) values ('ce000000-0000-4000-8000-000000000001'), ('ce000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'ce000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();
select public.ensure_personal_workspace();

do $$
declare
  expense_type constant uuid := 'ce000000-0000-4000-8000-000000000011';
  other_type constant uuid := 'ce000000-0000-4000-8000-000000000012';
  occurrence constant uuid := 'ce000000-0000-4000-8000-000000000021';
  recurrence constant uuid := 'ce000000-0000-4000-8000-000000000022';
begin
  if (select count(*) from public.personal_entry_types where direction = 'expense' and active) <> 5
    or (select count(*) from public.personal_entry_types where direction = 'income' and active) <> 5
    or (select count(*) from public.personal_entry_types where name = 'Outros') <> 2 then
    raise exception 'Expected exactly five starter types in each nature';
  end if;

  insert into public.personal_entry_types (id, name, direction)
  values (expense_type, 'Combustível', 'expense'), (other_type, 'Estacionamento', 'expense');
  insert into public.personal_entry_types (name, direction) values ('Combustível', 'income');
  begin
    insert into public.personal_entry_types (name, direction) values (' COMBUSTÍVEL ', 'expense');
    raise exception 'Duplicate names differing only by case and padding were accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.personal_entry_types set name = 'combustível' where id = other_type;
    raise exception 'An edit introduced a duplicate name';
  exception when unique_violation then null;
  end;
  update public.personal_entry_types set name = 'Deslocamento', direction = 'income' where id = other_type;
  if not found then raise exception 'An unused type could not be edited'; end if;
  update public.personal_entry_types set direction = 'expense' where id = other_type;

  insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule, entry_type_id)
  values (occurrence, 'Compra', 'expense', 2000, '2026-12-01', 'once', expense_type),
    (recurrence, 'Recorrência', 'expense', 1000, '2026-12-01', 'monthly', expense_type);
  if not public.change_personal_series(recurrence, '2027-01-01', 'edit', 'month', 'Janeiro', 1500, null, other_type) then
    raise exception 'An active type could not be applied to an occurrence';
  end if;

  update public.personal_entry_types set active = false where id in (expense_type, other_type);
  if not exists (select 1 from public.personal_entries where id = occurrence and entry_type_id = expense_type)
    or not exists (select 1 from public.personal_entry_types where id = expense_type and not active) then
    raise exception 'Disabling a type removed it from history';
  end if;
  update public.personal_entries set amount_cents = 2500, entry_type_id = expense_type where id = occurrence;
  insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule, entry_type_id)
  values (occurrence, 'Replay', 'expense', 9000, '2026-12-01', 'once', expense_type) on conflict (user_id,id) do nothing;
  if not exists (select 1 from public.personal_entries where id = occurrence and amount_cents = 2500) then
    raise exception 'Retry with a disabled historical type modified the existing entry';
  end if;
  if not public.change_personal_series(recurrence, '2027-01-01', 'edit', 'forward', 'Reajuste', 1750, null, other_type)
    or not public.change_personal_series(recurrence, '2027-02-01', 'edit', 'month', 'Fevereiro', 1800, null, other_type) then
    raise exception 'Editing other fields could not preserve the existing historical type';
  end if;

  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, entry_type_id)
    values ('Novo vínculo', 'expense', 1000, '2027-03-01', 'once', expense_type);
    raise exception 'A new entry could use a disabled type';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.personal_entries set entry_type_id = other_type where id = occurrence;
    raise exception 'An existing entry could switch to an unrelated disabled type';
  exception when foreign_key_violation then null;
  end;
  begin
    perform public.change_personal_series(recurrence, '2026-12-01', 'edit', 'month', 'Outro vínculo', 2000, null, other_type);
    raise exception 'An adjustment could use a disabled type absent from the selected occurrence';
  exception when foreign_key_violation then null;
  end;
  begin
    delete from public.personal_entry_types where id = expense_type;
    raise exception 'A type linked in history could be deleted';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.personal_entry_types set direction = 'income', name = 'Outro combustível' where id = expense_type;
    raise exception 'Changing nature broke a historical reference';
  exception when foreign_key_violation then null;
  end;

  update public.personal_entry_types set active = true where id = expense_type;
  insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, entry_type_id)
  values ('Vínculo ativo', 'expense', 1000, '2027-03-01', 'once', expense_type);
  delete from public.personal_entry_types where name = 'Combustível' and direction = 'income';
  if not found then raise exception 'An unused type could not be deleted'; end if;
end;
$$;

set local request.jwt.claim.sub = 'ce000000-0000-4000-8000-000000000002';
select public.ensure_personal_workspace();
do $$
begin
  update public.personal_entry_types set active = false where id = 'ce000000-0000-4000-8000-000000000011';
  if found then raise exception 'A tenant changed the status of another tenant’s type'; end if;
end;
$$;

select 'ok 1 - type management enforces ownership and preserves historical references';

rollback;
