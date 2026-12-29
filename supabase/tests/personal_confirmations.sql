begin;
select '1..1';
insert into auth.users (id) values ('ab000000-0000-4000-8000-000000000001'), ('ab000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'ab000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();

insert into public.personal_entries (id, description, direction, amount_cents, starts_on, schedule, installment_count) values
  ('ab000000-0000-4000-8000-000000000011', 'Aluguel', 'expense', 21000, '2026-12-01', 'monthly', null),
  ('ab000000-0000-4000-8000-000000000012', 'Compra', 'expense', 10000, '2026-12-01', 'installments', 3),
  ('ab000000-0000-4000-8000-000000000013', 'Salário', 'income', 30100, '2026-12-01', 'once', null);

do $$
declare
  rent constant uuid := 'ab000000-0000-4000-8000-000000000011';
  purchase constant uuid := 'ab000000-0000-4000-8000-000000000012';
  salary constant uuid := 'ab000000-0000-4000-8000-000000000013';
  invalid record;
begin
  if exists (select from public.personal_confirmations) then raise exception 'Unexpected confirmation'; end if;
  insert into public.personal_confirmations(entry_id, applies_on) values
    (rent,'2026-12-01'), (rent,'2027-01-01'), (purchase,'2027-02-01'), (salary,'2026-12-01');
  insert into public.personal_confirmations(entry_id, applies_on) values (rent,'2027-01-01') on conflict do nothing;
  if (select count(*) from public.personal_confirmations) <> 4 then raise exception 'Duplicate confirmation'; end if;
  perform public.change_personal_series(rent,'2026-12-01','edit','month','Aluguel',25000);
  if not exists (select from public.personal_confirmations where entry_id = rent and applies_on = '2026-12-01')
    then raise exception 'Lost confirmation on edit'; end if;
  perform public.change_personal_series(rent,'2026-12-01','end','forward');
  perform public.change_personal_series(purchase,'2027-02-01','delete','month');
  if (select count(*) from public.personal_confirmations) <> 2 then raise exception 'Stale confirmation'; end if;
  for invalid in select * from (values (salary,'2027-01-01'), (rent,'2026-11-01'), (rent,'2027-01-01'),
    (purchase,'2027-02-01'), (purchase,'2027-03-01'), (purchase,'2026-12-02')) as rejected(id, day) loop
    begin
      insert into public.personal_confirmations(entry_id, applies_on) values (invalid.id,invalid.day::date);
      raise exception 'Invalid occurrence accepted';
    exception when check_violation then null;
    end;
  end loop;
  delete from public.personal_entries where id = rent;
  if (select count(*) from public.personal_confirmations) <> 1 then raise exception 'Cascade failed'; end if;
end $$;

set local request.jwt.claim.sub = 'ab000000-0000-4000-8000-000000000002';
select public.ensure_personal_workspace();
do $$
begin
  if exists (select from public.personal_confirmations) then raise exception 'Cross-account read'; end if;
  begin
    insert into public.personal_confirmations(user_id,entry_id,applies_on)
      values ('ab000000-0000-4000-8000-000000000001','ab000000-0000-4000-8000-000000000012','2026-12-01');
    raise exception 'Owner override accepted';
  exception when insufficient_privilege or check_violation then null;
  end;
  delete from public.personal_confirmations;
  if found then raise exception 'Cross-account removal'; end if;
  begin
    insert into public.personal_confirmations(entry_id, applies_on) values ('ab000000-0000-4000-8000-000000000013','2026-12-01');
    raise exception 'Foreign entry accepted';
  exception when check_violation then null;
  end;
end $$;

set local request.jwt.claim.sub = 'ab000000-0000-4000-8000-000000000001';
delete from public.personal_confirmations where entry_id = 'ab000000-0000-4000-8000-000000000013' and applies_on = '2026-12-01';
do $$ begin
  if exists (select from public.personal_confirmations) then raise exception 'Undo failed'; end if;
end $$;
select 'ok 1 - confirmation per owner and month';
rollback;
