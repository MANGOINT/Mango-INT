alter table public.questionnaires
  alter column allow_self set default false;

update public.questionnaires
set allow_self = false
where allow_self is distinct from false;

create or replace function private.enforce_questionnaire_limit()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  active_count integer;
begin
  if new.archived_at is null then
    perform pg_advisory_xact_lock(hashtext(new.owner_id::text));
    select count(*) into active_count
    from public.questionnaires
    where owner_id = new.owner_id
      and archived_at is null
      and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

    if active_count >= 2 then
      raise exception 'Cada usuario puede tener hasta 2 cuestionarios activos.';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$function$;
