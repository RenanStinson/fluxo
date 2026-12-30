begin;
select '1..1';
insert into auth.users(id) values ('ae000000-0000-4000-8000-000000000001'), ('ae000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'ae000000-0000-4000-8000-000000000001';
select public.ensure_personal_workspace();

do $$
declare
  item jsonb := jsonb_build_object('month','2027-02-01','description','Oficina','direction','expense',
    'amount_cents',513,'choice','new','ofx_key',repeat('c',64));
  batch uuid;
  plan jsonb;
begin
  batch := public.import_personal_csv(auth.uid(),repeat('e',64),jsonb_build_array(item));
  if (select count(*) from public.personal_csv_items where ofx_key=repeat('c',64)) <> 1 then
    raise exception 'bank identity missing'; end if;
  begin
    perform public.import_personal_csv(auth.uid(),repeat('d',64),jsonb_build_array(
      item || jsonb_build_object('ofx_key',repeat('b',64)),
      item || jsonb_build_object('description','Novo texto')));
    raise exception 'overlapping batch accepted';
  exception when unique_violation then null; end;
  if (select count(*) from public.personal_entries) <> 1 or (select count(*) from public.personal_csv_batches) <> 1
    then raise exception 'partial write'; end if;
  begin
    perform public.import_personal_csv(auth.uid(),repeat('d',64),jsonb_build_array(item || '{"ofx_key":"FITID-privado"}'));
    raise exception 'plain fitid persisted';
  exception when check_violation then null; end;
  perform set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000002',true);
  perform public.ensure_personal_workspace();
  if exists (select 1 from public.personal_csv_items where ofx_key is not null) then raise exception 'cross-account read'; end if;
  perform public.import_personal_csv(auth.uid(),repeat('e',64),jsonb_build_array(item));
  perform set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000001',true);
  plan := public.undo_personal_csv(auth.uid(),batch);
  perform public.undo_personal_csv(auth.uid(),batch,plan);
  if exists (select 1 from public.personal_csv_items where ofx_key is not null) then raise exception 'key retained'; end if;
  perform public.import_personal_csv(auth.uid(),repeat('e',64),jsonb_build_array(item));
end $$;
select 'ok 1 - OFX import';
rollback;
