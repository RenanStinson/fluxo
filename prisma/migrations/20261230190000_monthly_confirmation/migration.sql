create table public.personal_confirmations (
  user_id uuid not null default auth.uid(),
  entry_id uuid not null,
  applies_on date not null check (applies_on between date '1900-01-01' and date '9999-12-01' and extract(day from applies_on) = 1),
  primary key (user_id, entry_id, applies_on),
  foreign key (user_id, entry_id) references public.personal_entries (user_id, id) on delete cascade
);
create index personal_confirmations_user_id_applies_on_entry_id_idx
  on public.personal_confirmations (user_id, applies_on, entry_id);

alter table public.personal_confirmations enable row level security;
revoke all on public.personal_confirmations from public, anon, authenticated;
grant select, insert, delete on public.personal_confirmations to authenticated;
create policy owner_access on public.personal_confirmations for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Serialize confirmations with edits to the same series, including direct writes through the Data API.
create function public.validate_personal_confirmation() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  series public.personal_entries%rowtype;
begin
  select * into series from public.personal_entries
    where user_id = new.user_id and id = new.entry_id for update;
  if not found or new.applies_on < series.starts_on or new.applies_on > series.ends_on
    or (series.schedule = 'once' and new.applies_on <> series.starts_on)
    or (series.schedule = 'installments' and new.applies_on >= series.starts_on + series.installment_count * interval '1 month')
    or exists (select from public.personal_entry_adjustments where user_id = new.user_id and entry_id = new.entry_id
      and applies_on = new.applies_on and scope = 'month' and deleted) then
    raise exception 'Ocorrência indisponível' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.validate_personal_confirmation() from public, anon, authenticated;
create trigger validate_confirmation before insert on public.personal_confirmations
  for each row execute function public.validate_personal_confirmation();

-- A removed month must not recover an old payment if a series is later extended.
create function public.clear_removed_confirmations() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_table_name = 'personal_entries' then
    delete from public.personal_confirmations
      where user_id = new.user_id and entry_id = new.id and (
        applies_on < new.starts_on or applies_on > new.ends_on
        or (new.schedule = 'once' and applies_on <> new.starts_on)
        or (new.schedule = 'installments' and applies_on >= new.starts_on + new.installment_count * interval '1 month')
      );
  else
    delete from public.personal_confirmations
      where user_id = new.user_id and entry_id = new.entry_id and applies_on = new.applies_on;
  end if;
  return new;
end;
$$;
revoke all on function public.clear_removed_confirmations() from public, anon, authenticated;
create trigger clear_shortened_confirmations after update of starts_on, ends_on, schedule, installment_count
  on public.personal_entries for each row execute function public.clear_removed_confirmations();
create trigger clear_deleted_confirmation after insert or update of deleted on public.personal_entry_adjustments
  for each row when (new.deleted and new.scope = 'month') execute function public.clear_removed_confirmations();

insert into public.beta_features (feature_id, active) values ('FLX-06', true);
