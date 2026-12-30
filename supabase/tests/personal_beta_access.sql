begin;
select '1..1';

insert into auth.users (id)
values ('bc000000-0000-4000-8000-000000000001'), ('bc000000-0000-4000-8000-000000000002');
set local role anon;
do $$
begin
  begin
    insert into public.personal_beta_comments (feature_id, body) values ('FLX-01', 'Visitante');
    raise exception 'Visitante comentou';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.beta_features;
    raise exception 'Visitante viu os testes';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = 'bc000000-0000-4000-8000-000000000001';
insert into public.personal_beta_comments (feature_id, body) values ('FLX-01', 'Comentário de A');

insert into public.personal_beta_comments (feature_id, body) values ('FLX-02', 'Previsão de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-03', 'Projeção de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-04', 'Simulação de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-05', 'Exportação de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-06', 'Conferência de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-07', 'Fechamento de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-08', 'Modelo de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-09', 'CSV de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-10', 'Classificação de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-11', 'OFX de A');
insert into public.personal_beta_comments (feature_id, body) values ('FLX-13', 'Reserva de A');
do $$
begin
  if (select count(*) from public.beta_features where feature_id in ('FLX-01','FLX-02','FLX-03','FLX-04','FLX-05','FLX-06','FLX-07','FLX-08','FLX-09','FLX-10','FLX-11','FLX-13')) <> 12 then
    raise exception 'A não recebeu todos os recursos';
  end if;
  begin
    insert into public.personal_beta_comments (feature_id, body) values ('FLX-99', 'Outro recurso');
    raise exception 'Recurso desconhecido aceito';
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
  if exists (select 1 from public.personal_beta_comments) then
    raise exception 'B viu comentários de A';
  end if;
  begin
    update public.beta_features set active = false;
    raise exception 'B alterou a lista de recursos';
  exception when insufficient_privilege then null;
  end;
end;
$$;
insert into public.personal_beta_comments (feature_id, body)
  values ('FLX-01', 'Comentário de B'), ('FLX-02', 'Previsão de B');

reset role;
update public.beta_features set active = false where feature_id = 'FLX-01';
set local role authenticated;
set local request.jwt.claim.sub = 'bc000000-0000-4000-8000-000000000001';
do $$
begin
  begin
    insert into public.personal_beta_comments (feature_id, body) values ('FLX-01', 'Sessão desatualizada');
    raise exception 'A enviou após a suspensão';
  exception when insufficient_privilege then null;
  end;
  if exists (select 1 from public.beta_features where feature_id = 'FLX-01') then
    raise exception 'Recurso suspenso visível';
  end if;
  insert into public.personal_beta_comments (feature_id, body) values ('FLX-02', 'Outro Beta continua ativo');
  if (select count(*) from public.personal_beta_comments) <> 13 then
    raise exception 'Histórico de A incorreto ou misturado ao de B';
  end if;
  if (select count(*) from public.personal_beta_comments where feature_id = 'FLX-01' and body = 'Comentário de A') <> 1 then
    raise exception 'Histórico indisponível após suspensão';
  end if;
end;
$$;
select 'ok 1 - acesso para todas as contas, isolamento de comentários e suspensão';
rollback;
