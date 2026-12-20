begin;

select '1..1';

insert into auth.users (id)
values ('ac000000-0000-4000-8000-000000000001'), ('ac000000-0000-4000-8000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub = 'ac000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();
select public.ensure_personal_workspace();

do $$
begin
  if not exists (select 1 from public.personal_workspaces
    where theme = 'dark' and accent_color = '#a3e635' and card_opacity = 100) then
    raise exception 'A new workspace does not start in the dark theme with the lime accent';
  end if;
  update public.personal_workspaces set theme = 'light', accent_color = '#123abc', card_opacity = 40;
  if not exists (select 1 from public.personal_workspaces
    where theme = 'light' and accent_color = '#123abc' and card_opacity = 40) then
    raise exception 'The owner cannot update the appearance preferences';
  end if;
  begin
    update public.personal_workspaces set theme = 'system';
    raise exception 'The removed system theme was accepted';
  exception when check_violation then null;
  end;
  begin
    update public.personal_workspaces set card_opacity = 39;
    raise exception 'A card opacity below 40 was accepted';
  exception when check_violation then null;
  end;
end;
$$;

insert into public.personal_categories (id, name)
values ('ac000000-0000-4000-8000-000000000011', 'Categoria A');
insert into public.personal_entry_types (id, name, direction)
values ('ac000000-0000-4000-8000-000000000021', 'Tipo A', 'income');
insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule, category_id, entry_type_id)
values ('ac000000-0000-4000-8000-000000000031', 'Receita A', 'income', 500, '2026-12-01', 'monthly',
  'ac000000-0000-4000-8000-000000000011', 'ac000000-0000-4000-8000-000000000021');
insert into storage.objects (bucket_id, name)
values ('personal-backgrounds', 'ac000000-0000-4000-8000-000000000001/background');

set local request.jwt.claim.sub = 'ac000000-0000-4000-8000-000000000002';
select public.ensure_personal_workspace();

do $$
begin
  if (select count(*) from public.personal_profiles) <> 1
    or (select count(*) from public.personal_workspaces) <> 1
    or (select count(*) from public.personal_categories) <> 19
    or exists (select 1 from public.personal_categories where name = 'Categoria A')
    or (select count(*) from public.personal_entry_types) <> 10
    or exists (select 1 from public.personal_entry_types where name = 'Tipo A')
    or exists (select 1 from public.personal_entries)
    or exists (select 1 from storage.objects where bucket_id = 'personal-backgrounds') then
    raise exception 'B can read resources belonging to A';
  end if;

  update public.personal_workspaces set theme = 'dark' where user_id = 'ac000000-0000-4000-8000-000000000001';
  if found then raise exception 'B updated the preferences of A'; end if;
  update public.personal_entries set description = 'Alteração indevida' where id = 'ac000000-0000-4000-8000-000000000031';
  if found then raise exception 'B updated an entry of A'; end if;
  update public.personal_entries set ends_on = '2027-01-01' where id = 'ac000000-0000-4000-8000-000000000031';
  if found then raise exception 'B modified the end month of an entry of A'; end if;
  update public.personal_categories set name = 'Alteração indevida' where id = 'ac000000-0000-4000-8000-000000000011';
  if found then raise exception 'B updated a category of A'; end if;
  update public.personal_entry_types set name = 'Alteração indevida' where id = 'ac000000-0000-4000-8000-000000000021';
  if found then raise exception 'B updated an entry type of A'; end if;
  delete from public.personal_entries where id = 'ac000000-0000-4000-8000-000000000031';
  if found then raise exception 'B deleted an entry of A'; end if;
  delete from public.personal_categories where id = 'ac000000-0000-4000-8000-000000000011';
  if found then raise exception 'B deleted a category of A'; end if;
  delete from public.personal_entry_types where id = 'ac000000-0000-4000-8000-000000000021';
  if found then raise exception 'B deleted an entry type of A'; end if;
  update storage.objects set name = 'ac000000-0000-4000-8000-000000000002/background'
  where bucket_id = 'personal-backgrounds' and name = 'ac000000-0000-4000-8000-000000000001/background';
  if found then raise exception 'B renamed the background of A'; end if;
  delete from storage.objects where bucket_id = 'personal-backgrounds'
    and name = 'ac000000-0000-4000-8000-000000000001/background';
  if found then raise exception 'B deleted the background of A'; end if;

  begin
    insert into public.personal_entries (user_id, description, direction, amount_cents, starts_on, schedule)
    values ('ac000000-0000-4000-8000-000000000001', 'Inclusão indevida', 'income', 500, '2026-12-01', 'once');
    raise exception 'B inserted an entry for A';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, category_id)
    values ('Vínculo indevido', 'expense', 500, '2026-12-01', 'once', 'ac000000-0000-4000-8000-000000000011');
    raise exception 'B referenced a category of A';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, entry_type_id)
    values ('Vínculo indevido', 'expense', 500, '2026-12-01', 'once', 'ac000000-0000-4000-8000-000000000021');
    raise exception 'B referenced an entry type of A';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into storage.objects (bucket_id, name)
    values ('personal-backgrounds', 'ac000000-0000-4000-8000-000000000001/outra-imagem');
    raise exception 'B wrote in the storage namespace of A';
  exception when insufficient_privilege then null;
  end;
end;
$$;

insert into public.personal_categories (id, name)
values ('ac000000-0000-4000-8000-000000000012', 'Categoria B');
insert into public.personal_entry_types (id, name, direction)
values ('ac000000-0000-4000-8000-000000000022', 'Tipo B', 'expense');
insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule, installment_count, category_id, entry_type_id)
values ('ac000000-0000-4000-8000-000000000032', 'Despesa B', 'expense', 1000, '2026-12-01', 'installments', 2,
  'ac000000-0000-4000-8000-000000000012', 'ac000000-0000-4000-8000-000000000022');
insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule)
values ('ac000000-0000-4000-8000-000000000032', 'Envio duplicado', 'expense', 9000, '2026-12-01', 'once')
on conflict (user_id, id) do nothing;
insert into storage.objects (bucket_id, name)
values ('personal-backgrounds', 'ac000000-0000-4000-8000-000000000002/background');
update public.personal_workspaces set card_opacity = 70 where user_id = auth.uid();
update public.personal_entries set description = 'Despesa atualizada' where id = 'ac000000-0000-4000-8000-000000000032';

do $$
begin
  if (select count(*) from public.personal_entries) <> 1
    or not exists (select 1 from public.personal_entries where amount_cents = 1000 and schedule = 'installments') then
    raise exception 'Retry duplicated or modified an existing entry';
  end if;
  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, entry_type_id)
    values ('Natureza incompatível', 'income', 1000, '2026-12-01', 'once', 'ac000000-0000-4000-8000-000000000022');
    raise exception 'B assigned an expense type to income';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, installment_count)
    values ('Receita parcelada', 'income', 1000, '2026-12-01', 'installments', 2);
    raise exception 'B saved installments as income';
  exception when check_violation then null;
  end;
  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, installment_count)
    values ('Parcelas sem valor positivo', 'expense', 2, '2026-12-01', 'installments', 3);
    raise exception 'Installments without enough cents were allowed';
  exception when check_violation then null;
  end;
  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule, installment_count)
    values ('Parcelas fora do calendário', 'expense', 1000, '9999-11-01', 'installments', 3);
    raise exception 'Installments after the last supported month were allowed';
  exception when check_violation then null;
  end;
  begin
    update public.personal_entries set ends_on = '2026-11-01' where id = 'ac000000-0000-4000-8000-000000000032';
    raise exception 'An installment cutoff before the first month was allowed';
  exception when check_violation then null;
  end;
  begin
    insert into public.personal_entries (description, direction, amount_cents, starts_on, schedule)
    values ('Dia individual', 'expense', 1000, '2026-12-15', 'once');
    raise exception 'B saved an individual day instead of a financial month';
  exception when check_violation then null;
  end;
  if not exists (select 1 from public.personal_entries where description = 'Despesa atualizada')
    or not exists (select 1 from public.personal_workspaces where card_opacity = 70)
    or not exists (select 1 from storage.objects where bucket_id = 'personal-backgrounds') then
    raise exception 'B cannot access resources belonging to B';
  end if;
  begin
    update public.personal_entries set user_id = 'ac000000-0000-4000-8000-000000000001'
    where id = 'ac000000-0000-4000-8000-000000000032';
    raise exception 'B transferred ownership to A';
  exception when insufficient_privilege then null;
  end;
  delete from public.personal_entries where id = 'ac000000-0000-4000-8000-000000000032';
  if not found then raise exception 'B cannot delete their own entry'; end if;

  insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule)
  values ('ac000000-0000-4000-8000-000000000033', 'Recorrência B', 'expense', 1000, '2026-12-01', 'monthly');
  begin
    update public.personal_entries set ends_on = '2026-11-01' where id = 'ac000000-0000-4000-8000-000000000033';
    raise exception 'A recurrence end was saved before the start';
  exception when check_violation then null;
  end;
  update public.personal_entries set ends_on = '2026-12-01' where id = 'ac000000-0000-4000-8000-000000000033';
  if not found then raise exception 'B could not end their own recurrence'; end if;

  insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule)
  values ('ac000000-0000-4000-8000-000000000034', 'Receita recorrente B', 'income', 2500, '2026-12-01', 'monthly');
  update public.personal_entries set ends_on = '2027-01-01' where id = 'ac000000-0000-4000-8000-000000000034';
  if not found then raise exception 'B could not end their own recurring income'; end if;
end;
$$;

set local request.jwt.claim.sub = 'ac000000-0000-4000-8000-000000000001';
do $$
begin
  if (select count(*) from public.personal_entries) <> 1
    or not exists (select 1 from public.personal_entries where description = 'Receita A' and ends_on is null)
    or exists (select 1 from public.personal_categories where name = 'Categoria B')
    or exists (select 1 from public.personal_entry_types where name = 'Tipo B') then
    raise exception 'Changes made by B affected the workspace of A';
  end if;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform user_id from public.personal_entries;
    raise exception 'Anonymous users can query entries';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ensure_personal_workspace();
    raise exception 'Anonymous users can provision workspaces';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select 'ok 1 - private workspaces and backgrounds enforce per-user CRUD';

rollback;
