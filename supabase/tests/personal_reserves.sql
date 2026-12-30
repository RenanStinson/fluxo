begin;
select '1..1';
insert into auth.users (id) values ('b1000000-0000-4000-8000-000000000001'), ('b1000000-0000-4000-8000-000000000002');
set local role anon;
do $$
begin
  begin
    perform * from public.personal_reserve_goals;
    raise exception 'anonymous read';
  exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();

do $$
declare
  goal uuid := 'b1000000-0000-4000-8000-000000000011';
  deposit uuid := 'b1000000-0000-4000-8000-000000000012';
  before_count int := (select count(*) from public.personal_entries);
begin
  insert into public.personal_reserve_goals(id,name,target_cents) values (goal,'Viagem',20000);
  update public.personal_reserve_goals set target_cents=15000 where id=goal;
  if not found then raise exception 'edit goal'; end if;
  begin
    insert into public.personal_reserve_goals(name,target_cents) values ('VIAGEM',11);
    raise exception 'duplicate name';
  exception when unique_violation then null; end;
  insert into public.personal_reserve_movements(id,goal_id,month,change_cents) values (deposit,goal,'2023-12-01',18555);
  begin
    insert into public.personal_reserve_movements(id,goal_id,month,change_cents) values (deposit,goal,'2023-12-01',18555);
    raise exception 'duplicate submission';
  exception when unique_violation then null; end;
  insert into public.personal_reserve_movements(goal_id,month,change_cents)
    values (goal,'2024-01-01',-13000),(goal,'2024-02-01',14000);
  begin
    insert into public.personal_reserve_movements(goal_id,month,change_cents) values (goal,'2023-12-01',-5556);
    raise exception 'negative balance in January';
  exception when check_violation then null; end;
  begin
    delete from public.personal_reserve_movements where id=deposit;
    raise exception 'deletion left a negative balance';
  exception when check_violation then null; end;
  begin
    insert into public.personal_reserve_movements(goal_id,month,change_cents) values (goal,'2024-01-19',1);
    raise exception 'daily precision';
  exception when check_violation then null; end;
  begin
    insert into public.personal_reserve_movements(goal_id,month,change_cents) values (goal,'9999-12-01',1);
    raise exception 'future record';
  exception when check_violation then null; end;
  begin
    update public.personal_reserve_movements set change_cents=1 where id=deposit;
    raise exception 'in-place movement update';
  exception when insufficient_privilege then null; end;
  delete from public.personal_reserve_goals where id=goal;
  if found then raise exception 'deleted history'; end if;
  if (select count(*) from public.personal_entries) <> before_count then raise exception 'entry created'; end if;
  perform set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000002',true);
  perform public.ensure_personal_workspace();
  if exists(select 1 from public.personal_reserve_goals) or exists(select 1 from public.personal_reserve_movements)
    then raise exception 'read another workspace'; end if;
  begin
    insert into public.personal_reserve_movements(goal_id,month,change_cents) values (goal,'2024-01-01',100);
    raise exception 'foreign goal';
  exception when foreign_key_violation then null; end;
  begin
    insert into public.personal_reserve_goals(user_id,name,target_cents)
      values ('b1000000-0000-4000-8000-000000000001','Falsa',500);
    raise exception 'spoofed owner';
  exception when insufficient_privilege then null; end;
  update public.personal_reserve_goals set name='Alterada' where id=goal;
  if found then raise exception 'changed foreign goal'; end if;
  delete from public.personal_reserve_movements where goal_id=goal;
  if found then raise exception 'deleted foreign records'; end if;
  insert into public.personal_reserve_goals(id,name,target_cents) values (goal,'Viagem',300);
  insert into public.personal_reserve_movements(id,goal_id,month,change_cents) values (deposit,goal,'2023-12-01',200);
  delete from public.personal_reserve_movements where id=deposit;
  delete from public.personal_reserve_goals where id=goal;
  if not found then raise exception 'cannot delete empty goal'; end if;
  perform set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000001',true);
  if (select sum(change_cents) from public.personal_reserve_movements where goal_id=goal) is distinct from 19555
    then raise exception 'incorrect ending balance'; end if;
end $$;
reset role;
delete from public.personal_workspaces where user_id = 'b1000000-0000-4000-8000-000000000001';
do $$
begin
  if exists(select 1 from public.personal_reserve_movements where user_id = 'b1000000-0000-4000-8000-000000000001')
    then raise exception 'orphaned reserve history'; end if;
end $$;
select 'ok 1 - reserve history and ownership';
rollback;
