begin;
select '1..1';

insert into auth.users (id) values ('da000000-0000-4000-8000-000000000001'), ('da000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'da000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();
insert into public.personal_categories (id, name, usage_scope) values ('da000000-0000-4000-8000-000000000011', 'Viagens', 'expense');
insert into public.personal_entry_types (id, name, direction) values ('da000000-0000-4000-8000-000000000012', 'Reserva', 'expense');
insert into public.personal_entry_templates (id, description, direction, schedule, category_id, entry_type_id)
  values ('da000000-0000-4000-8000-000000000013', 'Hospedagem', 'expense', 'installments',
    'da000000-0000-4000-8000-000000000011', 'da000000-0000-4000-8000-000000000012');
do $$
begin
  if exists(select from public.personal_entries) then raise exception 'Saving a template posted an entry'; end if;
  begin
    insert into public.personal_entry_templates (description, direction, schedule) values ('Extra', 'income', 'installments');
    raise exception 'Accepted installments on income';
  exception when check_violation then null;
  end;
  begin
    insert into public.personal_entry_templates (description, direction, schedule, category_id)
      values ('Extra', 'income', 'once','da000000-0000-4000-8000-000000000011');
    raise exception 'Accepted incompatible category';
  exception when foreign_key_violation then null;
  end;
end $$;

set local request.jwt.claim.sub = 'da000000-0000-4000-8000-000000000002';
select public.ensure_personal_workspace();
do $$
begin
  if exists(select from public.personal_entry_templates) then raise exception 'Cross-account read'; end if;
  delete from public.personal_entry_templates;
  if found then raise exception 'Cross-account deletion'; end if;
  begin
    insert into public.personal_entry_templates (user_id, description, direction, schedule)
      values ('da000000-0000-4000-8000-000000000001', 'Teste', 'income', 'monthly');
    raise exception 'Owner spoofing';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.personal_entry_templates (description, direction, schedule, entry_type_id)
      values ('Teste', 'expense', 'once', 'da000000-0000-4000-8000-000000000012');
    raise exception 'Foreign type accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.personal_entry_templates (description, direction, schedule, category_id)
      values ('Teste', 'expense', 'once', 'da000000-0000-4000-8000-000000000011');
    raise exception 'Foreign category accepted';
  exception when foreign_key_violation then null;
  end;
end $$;

set local request.jwt.claim.sub = 'da000000-0000-4000-8000-000000000001';
update public.personal_categories set active = false where id = 'da000000-0000-4000-8000-000000000011';
update public.personal_entry_types set active = false where id = 'da000000-0000-4000-8000-000000000012';
do $$
begin
  if (select count(*) from public.personal_entry_templates) <> 1 then raise exception 'Lost template'; end if;
  begin
    insert into public.personal_entry_templates (description, direction, schedule, entry_type_id)
      values ('Outro', 'expense', 'monthly', 'da000000-0000-4000-8000-000000000012');
    raise exception 'Inactive type accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.personal_entries (description, direction, schedule, category_id, starts_on, amount_cents)
      values ('Outro', 'expense', 'once','da000000-0000-4000-8000-000000000011','2027-01-01',500);
    raise exception 'Inactive category accepted on reuse';
  exception when foreign_key_violation then null;
  end;
  insert into public.personal_categories (id, name, usage_scope) values ('da000000-0000-4000-8000-000000000014', 'Férias', 'both');
  if not public.replace_personal_category('da000000-0000-4000-8000-000000000011', 'da000000-0000-4000-8000-000000000014') then raise exception 'Cannot replace category'; end if;
  if not exists(select from public.personal_entry_templates where category_id = 'da000000-0000-4000-8000-000000000014') then
    raise exception 'Template lost during category replacement';
  end if;
  insert into public.personal_entries (description, direction, schedule, starts_on, amount_cents, installment_count)
    select description, direction, schedule, '2027-01-01', 500, 2 from public.personal_entry_templates;
  delete from public.personal_entry_templates;
  if not exists (select from public.personal_entries where description = 'Hospedagem' and amount_cents = 500)
    or exists (select from public.personal_entry_templates) then raise exception 'Deletion affected history'; end if;
end $$;

select 'ok 1 - isolated templates and independent financial entries';
rollback;
