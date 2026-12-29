begin;
select '1..1';
insert into auth.users(id) values ('ad000000-0000-4000-8000-000000000001'), ('ad000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'ad000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();

do $$
declare
  cat uuid := 'ad000000-0000-4000-8000-000000000011';
  replacement uuid := 'ad000000-0000-4000-8000-000000000012';
  kind uuid := (select id from public.personal_entry_types where direction='expense' limit 1);
  old_entry uuid;
  item jsonb := '{"month":"2027-02-01","description":"Feira","direction":"expense","amount_cents":3100,"choice":"new"}';
begin
  insert into public.personal_categories (id, name, usage_scope)
    values (cat,'Feiras','expense'), (replacement,'Mercados','expense');
  insert into public.personal_entries(description, direction, amount_cents, starts_on, schedule)
    values ('Feira','expense',3100,'2027-02-01','once') returning id into old_entry;
  insert into public.personal_classification_rules(pattern, priority, direction, category_id, entry_type_id)
    values ('Feira',1,'expense',cat,kind);
  begin
    insert into public.personal_classification_rules(pattern, priority, direction, category_id)
      values ('Compra',1,'expense',cat);
    raise exception 'duplicate priority';
  exception when unique_violation then null; end;
  begin
    insert into public.personal_classification_rules(pattern, priority, direction, category_id)
      values ('Venda',2,'income',cat);
    raise exception 'incompatible target';
  exception when foreign_key_violation then null; end;
  perform public.import_personal_csv(auth.uid(),repeat('d',64),jsonb_build_array(
    item || jsonb_build_object('category_id',cat,'entry_type_id',kind),
    item || jsonb_build_object('category_id',cat,'entry_type_id',kind,'choice',old_entry),
    item || jsonb_build_object('description','Outra')));
  if (select count(*) from public.personal_entries where category_id=cat and entry_type_id=kind) <> 1
    or (select count(*) from public.personal_entries where category_id is null and entry_type_id is null) <> 2 then
    raise exception 'classifications must only affect accepted new entries';
  end if;
  if not public.replace_personal_category(cat,replacement)
    then raise exception 'category replacement failed'; end if;
  if not exists(select 1 from public.personal_classification_rules where category_id=replacement)
    then raise exception 'missing replacement'; end if;
  update public.personal_classification_rules
    set pattern='Mercado', priority=3, direction='expense', category_id=replacement, entry_type_id=null
    where priority=1;
  if not found then raise exception 'edit failed'; end if;
  update public.personal_classification_rules set active=false;
  delete from public.personal_classification_rules;
  if not exists(select 1 from public.personal_entries where category_id=replacement and entry_type_id=kind and amount_cents=3100)
    then raise exception 'history changed'; end if;
  insert into public.personal_classification_rules(pattern, priority, direction, category_id)
    values ('Mercado',1,'expense',replacement);
end $$;

set local request.jwt.claim.sub = 'ad000000-0000-4000-8000-000000000002';
select public.ensure_personal_workspace();
do $$
begin
  if exists(select 1 from public.personal_classification_rules) then raise exception 'cross account read'; end if;
  update public.personal_classification_rules set active=false;
  if found then raise exception 'cross account change'; end if;
  delete from public.personal_classification_rules;
  if found then raise exception 'cross account delete'; end if;
  begin
    insert into public.personal_classification_rules(user_id,pattern,priority,direction,category_id)
      values ('ad000000-0000-4000-8000-000000000001','Compra',4,'expense','ad000000-0000-4000-8000-000000000012');
    raise exception 'cross account insert';
  exception when insufficient_privilege or foreign_key_violation then null; end;
  begin
    insert into public.personal_classification_rules(pattern,priority,direction,category_id)
      values ('Compra',1,'expense','ad000000-0000-4000-8000-000000000012');
    raise exception 'foreign target';
  exception when foreign_key_violation then null; end;
  insert into public.personal_classification_rules(pattern,priority,direction,category_id)
    select 'Compra',1,'expense',id from public.personal_categories where usage_scope='expense' limit 1;
  if (select count(*) from public.personal_classification_rules) <> 1 then raise exception 'priority per account'; end if;
end $$;
select 'ok 1 - personal classification rules';
rollback;
