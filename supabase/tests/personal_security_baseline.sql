-- Linha de base de segurança do espaço pessoal. Somente leitura: pode rodar em qualquer ambiente com as migrações aplicadas.
begin;

select '1..1';

do $$
declare
  failures text[] := array[]::text[];
  item text;
begin
  for item in
    select relname from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity
  loop
    failures := failures || ('tabela sem RLS: ' || item);
  end loop;

  for item in
    select c.relname from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
      -- Shared release flags have no owner. Check their policy independently below.
      and c.relname <> 'beta_features'
      and not exists (
        select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = c.relname and p.policyname = 'owner_access'
          and p.roles = array['authenticated']::name[]
          and p.qual = '(( SELECT auth.uid() AS uid) = user_id)' and p.with_check = '(( SELECT auth.uid() AS uid) = user_id)'
      )
  loop
    failures := failures || ('tabela sem a política do dono: ' || item);
  end loop;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'beta_features'
      and policyname = 'active_features' and cmd = 'SELECT' and roles = array['authenticated']::name[]
  ) or exists (
    select 1 from information_schema.role_table_grants where table_schema = 'public'
      and table_name = 'beta_features' and grantee = 'authenticated' and privilege_type <> 'SELECT'
  ) then
    failures := failures || 'permissões incorretas para recursos em teste'::text;
  end if;

  for item in
    select table_name || ' ' || privilege_type from information_schema.role_table_grants
    where table_schema = 'public' and grantee in ('anon', 'PUBLIC')
  loop
    failures := failures || ('permissão para anon: ' || item);
  end loop;

  for item in
    select proname from pg_proc
    where pronamespace = 'public'::regnamespace
      and (prosecdef or has_function_privilege('anon', oid, 'execute')
        or not coalesce(proconfig @> array['search_path=""'], false))
  loop
    failures := failures || ('função insegura: ' || item);
  end loop;

  if not exists (
    select 1 from storage.buckets
    where id = 'personal-backgrounds' and not public and file_size_limit = 2097152
      and allowed_mime_types @> array['image/jpeg', 'image/png', 'image/webp'] and cardinality(allowed_mime_types) = 3
  ) then
    failures := failures || 'bucket personal-backgrounds público ou sem limites'::text;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'personal_background_owner'
      and roles = array['authenticated']::name[] and qual like '%auth.uid()%' and with_check like '%auth.uid()%'
  ) then
    failures := failures || 'política de Storage da imagem ausente'::text;
  end if;

  if cardinality(failures) > 0 then
    raise exception 'Linha de base de segurança violada: %', array_to_string(failures, '; ');
  end if;
end;
$$;

select 'ok 1 - RLS, permissões, funções e Storage seguem a linha de base de segurança';

rollback;
