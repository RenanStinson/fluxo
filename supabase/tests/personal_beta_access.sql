begin;
select '1..1';

insert into auth.users (id)
values ('bc000000-0000-4000-8000-000000000001'), ('bc000000-0000-4000-8000-000000000002');
insert into public.personal_beta_access (user_id, feature_id, active)
values ('bc000000-0000-4000-8000-000000000001', 'FLX-01', true),
       ('bc000000-0000-4000-8000-000000000001', 'FLX-02', false);

set local role authenticated;
set local request.jwt.claim.sub = 'bc000000-0000-4000-8000-000000000001';
insert into public.personal_beta_comments (feature_id, body) values ('FLX-01', 'Comentário de A');

do $$
begin
  begin
    insert into public.personal_beta_comments (feature_id, body) values ('FLX-02', 'Outro recurso');
    raise exception 'Acesso concedido a um piloto inativo';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.personal_beta_comments (user_id, feature_id, body)
      values ('bc000000-0000-4000-8000-000000000002', 'FLX-01', 'Dono forjado');
    raise exception 'Participante escolheu a identidade';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.personal_beta_comments (feature_id, body) values ('FLX-01', E' \n\t');
    raise exception 'Texto vazio aceito';
  exception when check_violation then null;
  end;
  begin
    insert into public.personal_beta_comments (feature_id, body) values ('FLX-01', repeat('x', 501));
    raise exception 'Mensagem longa demais aceita';
  exception when check_violation then null;
  end;
end;
$$;

set local request.jwt.claim.sub = 'bc000000-0000-4000-8000-000000000002';
do $$
begin
  if exists (select 1 from public.personal_beta_access) or exists (select 1 from public.personal_beta_comments) then
    raise exception 'B viu convites ou comentários de A';
  end if;
  begin
    insert into public.personal_beta_access (feature_id, active) values ('FLX-01', true);
    raise exception 'B concedeu acesso a si mesmo';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.personal_beta_comments (feature_id, body) values ('FLX-01', 'Ação direta');
    raise exception 'B comentou sem convite';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
update public.personal_beta_access set active = false where feature_id = 'FLX-01' and user_id = 'bc000000-0000-4000-8000-000000000001';
set local role authenticated;
set local request.jwt.claim.sub = 'bc000000-0000-4000-8000-000000000001';
do $$
begin
  begin
    insert into public.personal_beta_comments (feature_id, body) values ('FLX-01', 'Sessão desatualizada');
    raise exception 'A enviou após a suspensão';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.personal_beta_access set active = true;
    raise exception 'A reativou o próprio convite';
  exception when insufficient_privilege then null;
  end;
  if (select count(*) from public.personal_beta_comments where feature_id = 'FLX-01' and body = 'Comentário de A') <> 1 then
    raise exception 'Histórico indisponível após suspensão';
  end if;
end;
$$;
select 'ok 1 - acesso por convite, isolamento de comentários e suspensão';
rollback;
