create table public.personal_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.personal_workspaces (
  user_id uuid primary key default auth.uid() references public.personal_profiles (user_id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  accent_color text not null default '#19654c' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  card_opacity integer not null default 100 check (card_opacity between 40 and 100)
);

create table public.personal_categories (
  user_id uuid not null default auth.uid() references public.personal_workspaces (user_id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 72),
  usage_scope text not null default 'both' check (usage_scope in ('income', 'expense', 'both')),
  active boolean not null default true,
  color text not null default '#19654c' check (color ~ '^#[0-9a-fA-F]{6}$'),
  icon text not null default 'other' check (icon in (
    'food', 'home', 'transport', 'fuel', 'health', 'education', 'leisure', 'shopping', 'subscriptions', 'bills',
    'services', 'salary', 'commission', 'investment', 'rent', 'sales', 'extra', 'other'
  )),
  primary key (user_id, id)
);

create unique index personal_categories_expense_name_unique on public.personal_categories (user_id, lower(btrim(name)))
  where usage_scope in ('expense', 'both');
create unique index personal_categories_income_name_unique on public.personal_categories (user_id, lower(btrim(name)))
  where usage_scope in ('income', 'both');

create table public.personal_entry_types (
  user_id uuid not null default auth.uid() references public.personal_workspaces (user_id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 72),
  direction text not null check (direction in ('income', 'expense')),
  active boolean not null default true,
  primary key (user_id, id),
  unique (user_id, id, direction)
);

create unique index personal_entry_types_name_unique on public.personal_entry_types (user_id, direction, lower(btrim(name)));

create table public.personal_entries (
  user_id uuid not null default auth.uid() references public.personal_workspaces (user_id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  description text not null check (char_length(btrim(description)) between 1 and 120),
  created_at timestamptz not null default now(),
  direction text not null check (direction in ('income', 'expense')),
  amount_cents integer not null check (amount_cents between 1 and 1000000000),
  starts_on date not null check (
    starts_on between date '1900-01-01' and date '9999-12-01' and extract(day from starts_on) = 1
  ),
  ends_on date,
  schedule text not null check (schedule in ('once', 'monthly', 'installments')),
  installment_count integer,
  category_id uuid,
  entry_type_id uuid,
  primary key (user_id, id),
  unique (user_id, id, direction, schedule),
  foreign key (user_id, category_id) references public.personal_categories (user_id, id),
  foreign key (user_id, entry_type_id, direction) references public.personal_entry_types (user_id, id, direction),
  check (
    (direction = 'expense' and schedule = 'installments' and installment_count is not null
      and installment_count between 2 and amount_cents
      and installment_count <= (9999 - extract(year from starts_on)) * 12 + 13 - extract(month from starts_on))
    or (schedule <> 'installments' and installment_count is null)
  ),
  constraint personal_entries_valid_end_month check (
    ends_on is null or (schedule in ('monthly', 'installments')
      and ends_on between starts_on and date '9999-12-01' and extract(day from ends_on) = 1)
  )
);

create table public.personal_entry_adjustments (
  user_id uuid not null default auth.uid(),
  entry_id uuid not null,
  direction text not null,
  schedule text not null check (schedule in ('monthly', 'installments')),
  applies_on date not null check (
    applies_on between date '1900-01-01' and date '9999-12-01' and extract(day from applies_on) = 1
  ),
  scope text not null check (scope = 'month' or (scope = 'forward' and schedule = 'monthly')),
  deleted boolean not null,
  description text check (char_length(btrim(description)) between 1 and 120),
  amount_cents integer check (amount_cents between 1 and 1000000000),
  category_id uuid,
  entry_type_id uuid,
  primary key (user_id, entry_id, applies_on, scope),
  foreign key (user_id, entry_id, direction, schedule)
    references public.personal_entries (user_id, id, direction, schedule) on delete cascade,
  foreign key (user_id, category_id) references public.personal_categories (user_id, id),
  foreign key (user_id, entry_type_id, direction) references public.personal_entry_types (user_id, id, direction),
  check (
    (deleted and scope = 'month' and description is null and amount_cents is null and category_id is null and entry_type_id is null)
    or (not deleted and description is not null and amount_cents is not null)
  )
);

create index personal_entries_month_lookup on public.personal_entries (user_id, starts_on desc, id);
create index personal_entries_category_fk on public.personal_entries (user_id, category_id);
create index personal_entries_type_fk on public.personal_entries (user_id, entry_type_id);
create index personal_entry_adjustments_month_lookup on public.personal_entry_adjustments (user_id, applies_on, entry_id, scope);
create index personal_entry_adjustments_category_fk on public.personal_entry_adjustments (user_id, category_id);
create index personal_entry_adjustments_type_fk on public.personal_entry_adjustments (user_id, entry_type_id);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'personal_profiles', 'personal_workspaces', 'personal_categories', 'personal_entry_types', 'personal_entries',
    'personal_entry_adjustments'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated', table_name);
    execute format('grant select, insert on table public.%I to authenticated', table_name);
    execute format(
      'create policy owner_access on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      table_name
    );
  end loop;
end;
$$;

grant update (theme, accent_color, card_opacity) on public.personal_workspaces to authenticated;
grant update (name, usage_scope, active, color, icon) on public.personal_categories to authenticated;
grant update (name, direction, active) on public.personal_entry_types to authenticated;
grant update (description, direction, amount_cents, starts_on, ends_on, schedule, installment_count, category_id, entry_type_id)
  on public.personal_entries to authenticated;
grant update (deleted, description, amount_cents, category_id, entry_type_id) on public.personal_entry_adjustments to authenticated;
grant delete on public.personal_categories, public.personal_entry_types, public.personal_entries to authenticated;
grant delete on public.personal_entry_adjustments to authenticated;

create function public.check_personal_entry_classifications()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  is_category boolean;
  selected_id uuid;
  selected_active boolean;
  previous_id uuid;
begin
  foreach is_category in array array[true, false] loop
    selected_id := case when is_category then new.category_id else new.entry_type_id end;
    if selected_id is null then continue; end if;
    if tg_op = 'UPDATE' then
      previous_id := case when is_category then old.category_id else old.entry_type_id end;
      if previous_id = selected_id and old.user_id = new.user_id and old.direction = new.direction then
        continue;
      end if;
    end if;

    if is_category then
      select active into selected_active from public.personal_categories
        where user_id = new.user_id and id = selected_id and usage_scope in (new.direction, 'both') for share;
    else
      select active into selected_active from public.personal_entry_types
        where user_id = new.user_id and id = selected_id and direction = new.direction for share;
    end if;
    if not found then raise foreign_key_violation using message = 'The selected classification is unavailable.'; end if;
    if selected_active then continue; end if;

    if tg_table_name = 'personal_entries' and tg_op = 'INSERT' then
      -- Accept a replay of an existing entry without making a new association.
      perform 1 from public.personal_entries where user_id = new.user_id and id = new.id and direction = new.direction
        and (case when is_category then category_id else entry_type_id end) = selected_id for share;
      if found then continue; end if;
    elsif tg_table_name = 'personal_entry_adjustments' then
      -- Retain the classification already projected for this occurrence.
      select case when is_category then category_id else entry_type_id end into previous_id
        from public.personal_entry_adjustments where user_id = new.user_id and entry_id = new.entry_id
          and (scope = 'month' and applies_on = new.applies_on or scope = 'forward' and applies_on <= new.applies_on)
        order by applies_on desc, (scope = 'month') desc limit 1;
      if not found then
        select case when is_category then category_id else entry_type_id end into previous_id
          from public.personal_entries where user_id = new.user_id and id = new.entry_id;
      end if;
      if previous_id = selected_id then continue; end if;
    end if;
    raise foreign_key_violation using message = 'The selected classification is unavailable.';
  end loop;

  return new;
end;
$$;

revoke all on function public.check_personal_entry_classifications() from public, anon, authenticated;

create trigger personal_entries_classifications_available before insert or update of category_id, entry_type_id, direction
  on public.personal_entries for each row execute function public.check_personal_entry_classifications();
create trigger personal_entry_adjustments_classifications_available before insert or update of category_id, entry_type_id, direction
  on public.personal_entry_adjustments for each row execute function public.check_personal_entry_classifications();

create function public.check_personal_category_usage()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.usage_scope <> old.usage_scope and new.usage_scope <> 'both' and (
    exists (select 1 from public.personal_entries where user_id = old.user_id and category_id = old.id and direction <> new.usage_scope)
    or exists (select 1 from public.personal_entry_adjustments where user_id = old.user_id and category_id = old.id and direction <> new.usage_scope)
  ) then
    raise foreign_key_violation using message = 'The category usage conflicts with historical entries.';
  end if;
  return new;
end;
$$;

revoke all on function public.check_personal_category_usage() from public, anon, authenticated;

create trigger personal_categories_usage_available before update of usage_scope on public.personal_categories
  for each row execute function public.check_personal_category_usage();

create function public.replace_personal_category(p_source uuid, p_target uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null or p_source is null or p_target is null or p_source = p_target then return false; end if;

  perform id from public.personal_categories where user_id = owner_id and id in (p_source, p_target) order by id for update;
  if not exists (select 1 from public.personal_categories where user_id = owner_id and id = p_source)
    or not exists (select 1 from public.personal_categories where user_id = owner_id and id = p_target and active) then
    return false;
  end if;

  update public.personal_entries set category_id = p_target where user_id = owner_id and category_id = p_source;
  update public.personal_entry_adjustments set category_id = p_target where user_id = owner_id and category_id = p_source;
  delete from public.personal_categories where user_id = owner_id and id = p_source;
  return found;
end;
$$;

revoke all on function public.replace_personal_category(uuid, uuid) from public, anon, authenticated;
grant execute on function public.replace_personal_category(uuid, uuid) to authenticated;

create function public.change_personal_series(
  p_id uuid,
  p_month date,
  p_operation text,
  p_scope text,
  p_description text default null,
  p_amount_cents integer default null,
  p_category_id uuid default null,
  p_entry_type_id uuid default null,
  p_installment_count integer default null
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  series public.personal_entries%rowtype;
  remove_month boolean;
begin
  if owner_id is null or p_month is null or extract(day from p_month) <> 1
    or p_month not between date '1900-01-01' and date '9999-12-01'
    or p_operation is null or p_operation not in ('edit', 'delete', 'end')
    or p_scope is null or p_scope not in ('month', 'forward', 'all') then
    return false;
  end if;

  select * into series from public.personal_entries
    where user_id = owner_id and id = p_id and schedule in ('monthly', 'installments') for update;
  if not found or p_month < series.starts_on or (series.ends_on is not null and p_month > series.ends_on)
    or (series.schedule = 'installments' and p_month >= series.starts_on + series.installment_count * interval '1 month')
    or exists (
      select 1 from public.personal_entry_adjustments
      where user_id = owner_id and entry_id = p_id and applies_on = p_month and scope = 'month' and deleted
    ) then
    return false;
  end if;

  if p_operation = 'end' then
    if series.schedule <> 'monthly' or p_scope <> 'forward' then return false; end if;
    update public.personal_entries set ends_on = p_month where user_id = owner_id and id = p_id;
    return true;
  end if;

  if p_operation = 'delete' then
    if p_scope = 'all' or (p_scope = 'forward' and p_month = series.starts_on) then
      delete from public.personal_entries where user_id = owner_id and id = p_id;
      return true;
    elsif p_scope = 'forward' then
      update public.personal_entries set ends_on = (p_month - interval '1 month')::date
        where user_id = owner_id and id = p_id;
      return true;
    end if;
  else
    if (series.schedule = 'installments' and p_scope = 'forward')
      or p_description is null or p_amount_cents is null then
      return false;
    end if;

    if p_scope = 'all' then
      delete from public.personal_entry_adjustments where user_id = owner_id and entry_id = p_id and not deleted;
      update public.personal_entries
        set description = p_description, amount_cents = p_amount_cents, category_id = p_category_id,
          entry_type_id = p_entry_type_id, installment_count = p_installment_count
        where user_id = owner_id and id = p_id;
      return true;
    end if;
  end if;

  remove_month := p_operation = 'delete';
  insert into public.personal_entry_adjustments (
    user_id, entry_id, direction, schedule, applies_on, scope, deleted, description, amount_cents, category_id, entry_type_id
  ) values (
    owner_id, series.id, series.direction, series.schedule, p_month, p_scope, remove_month,
    case when not remove_month then p_description end, case when not remove_month then p_amount_cents end,
    case when not remove_month then p_category_id end, case when not remove_month then p_entry_type_id end
  ) on conflict (user_id, entry_id, applies_on, scope) do update
    set deleted = excluded.deleted, description = excluded.description, amount_cents = excluded.amount_cents,
      category_id = excluded.category_id, entry_type_id = excluded.entry_type_id;
  if p_scope = 'forward' then
    delete from public.personal_entry_adjustments
      where user_id = owner_id and entry_id = p_id and not deleted and applies_on >= p_month
        and not (applies_on = p_month and scope = 'forward');
  end if;
  return true;
end;
$$;

revoke all on function public.change_personal_series(uuid, date, text, text, text, integer, uuid, uuid, integer)
  from public, anon, authenticated;
grant execute on function public.change_personal_series(uuid, date, text, text, text, integer, uuid, uuid, integer)
  to authenticated;

create function public.ensure_personal_workspace()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then
    raise insufficient_privilege using message = 'Authentication required';
  end if;

  insert into public.personal_profiles (user_id) values (owner_id) on conflict do nothing;
  insert into public.personal_workspaces (user_id) values (owner_id) on conflict do nothing;
  if found then
    insert into public.personal_categories (user_id, name, usage_scope, color, icon)
    values
      (owner_id, 'Alimentação', 'expense', '#9a491f', 'food'),
      (owner_id, 'Moradia', 'expense', '#275b79', 'home'),
      (owner_id, 'Transporte', 'expense', '#43658c', 'transport'),
      (owner_id, 'Combustível', 'expense', '#836322', 'fuel'),
      (owner_id, 'Saúde', 'expense', '#a03251', 'health'),
      (owner_id, 'Educação', 'expense', '#5e5099', 'education'),
      (owner_id, 'Lazer', 'expense', '#793f79', 'leisure'),
      (owner_id, 'Compras', 'expense', '#955142', 'shopping'),
      (owner_id, 'Assinaturas', 'expense', '#43657c', 'subscriptions'),
      (owner_id, 'Contas', 'expense', '#59616c', 'bills'),
      (owner_id, 'Serviços', 'expense', '#6f5546', 'services'),
      (owner_id, 'Outros', 'expense', '#626873', 'other'),
      (owner_id, 'Salário', 'income', '#19654c', 'salary'),
      (owner_id, 'Comissão', 'income', '#32705c', 'commission'),
      (owner_id, 'Investimentos', 'income', '#18706a', 'investment'),
      (owner_id, 'Aluguel', 'income', '#275b79', 'rent'),
      (owner_id, 'Vendas', 'income', '#36704d', 'sales'),
      (owner_id, 'Renda extra', 'income', '#577331', 'extra'),
      (owner_id, 'Outros', 'income', '#626873', 'other');

    insert into public.personal_entry_types (user_id, name, direction)
    values
      (owner_id, 'Fixa', 'expense'),
      (owner_id, 'Variável', 'expense'),
      (owner_id, 'Eventual', 'expense'),
      (owner_id, 'Investimento', 'expense'),
      (owner_id, 'Outros', 'expense'),
      (owner_id, 'Salário', 'income'),
      (owner_id, 'Renda extra', 'income'),
      (owner_id, 'Comissão', 'income'),
      (owner_id, 'Rendimentos', 'income'),
      (owner_id, 'Outros', 'income');
  end if;
end;
$$;

revoke all on function public.ensure_personal_workspace() from public, anon, authenticated;
grant execute on function public.ensure_personal_workspace() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('personal-backgrounds', 'personal-backgrounds', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy personal_background_owner on storage.objects
for all to authenticated
using (
  bucket_id = 'personal-backgrounds' and name = (select auth.uid())::text || '/background'
)
with check (
  bucket_id = 'personal-backgrounds' and name = (select auth.uid())::text || '/background'
);
