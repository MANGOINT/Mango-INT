create table if not exists public.questionnaires (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 120),
 display_name text not null check(char_length(btrim(display_name)) between 1 and 120),
 questions jsonb not null default '[]'::jsonb check(jsonb_typeof(questions)='array' and jsonb_array_length(questions)<=40),
 allow_self boolean not null default true,
 allow_link boolean not null default true,
 share_token text not null unique default (replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 archived_at timestamptz
);
create index if not exists questionnaires_owner_active_idx on public.questionnaires(owner_id,created_at desc) where archived_at is null;

create table if not exists public.questionnaire_responses (
 id uuid primary key default gen_random_uuid(),
 questionnaire_id uuid not null references public.questionnaires(id) on delete restrict,
 owner_id uuid not null references auth.users(id) on delete cascade,
 respondent_user_id uuid references auth.users(id) on delete set null,
 respondent_name text not null check(char_length(btrim(respondent_name)) between 1 and 120),
 answers jsonb not null check(jsonb_typeof(answers)='object'),
 question_snapshot jsonb not null check(jsonb_typeof(question_snapshot)='array'),
 questionnaire_title text not null default '',
 questionnaire_display_name text not null default '',
 completed_at timestamptz not null default now()
);
create index if not exists questionnaire_responses_owner_date_idx on public.questionnaire_responses(owner_id,completed_at desc);
create index if not exists questionnaire_responses_questionnaire_date_idx on public.questionnaire_responses(questionnaire_id,completed_at desc);

alter table public.questionnaires enable row level security;
alter table public.questionnaire_responses enable row level security;
drop policy if exists questionnaires_owner_select on public.questionnaires;
create policy questionnaires_owner_select on public.questionnaires for select to authenticated using(owner_id=(select auth.uid()) or (select private.is_gm()));
drop policy if exists questionnaires_owner_insert on public.questionnaires;
create policy questionnaires_owner_insert on public.questionnaires for insert to authenticated with check(owner_id=(select auth.uid()));
drop policy if exists questionnaires_owner_update on public.questionnaires;
create policy questionnaires_owner_update on public.questionnaires for update to authenticated using(owner_id=(select auth.uid()) or (select private.is_gm())) with check(owner_id=(select auth.uid()) or (select private.is_gm()));
drop policy if exists questionnaires_owner_delete on public.questionnaires;
create policy questionnaires_owner_delete on public.questionnaires for delete to authenticated using(owner_id=(select auth.uid()) or (select private.is_gm()));
drop policy if exists questionnaires_public_read on public.questionnaires;
create policy questionnaires_public_read on public.questionnaires for select to anon,authenticated using(allow_link=true and archived_at is null);
drop policy if exists questionnaire_responses_owner_select on public.questionnaire_responses;
create policy questionnaire_responses_owner_select on public.questionnaire_responses for select to authenticated using(owner_id=(select auth.uid()) or (select private.is_gm()));

revoke all on public.questionnaires from anon;
grant select(id,title,display_name,questions,allow_link,share_token,archived_at) on public.questionnaires to anon;
grant select,insert,update,delete on public.questionnaires to authenticated;
revoke all on public.questionnaire_responses from anon,authenticated;
grant select on public.questionnaire_responses to authenticated;

create or replace function private.enforce_questionnaire_limit()
returns trigger language plpgsql set search_path=''
as $function$
declare active_count integer;
begin
 if new.archived_at is null then
  perform pg_advisory_xact_lock(hashtext(new.owner_id::text));
  select count(*) into active_count from public.questionnaires
   where owner_id=new.owner_id and archived_at is null and id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid);
  if active_count>=3 then raise exception 'Cada usuario puede tener hasta 3 cuestionarios activos.'; end if;
 end if;
 new.updated_at:=now();
 return new;
end;
$function$;
drop trigger if exists enforce_questionnaire_limit on public.questionnaires;
create trigger enforce_questionnaire_limit before insert or update on public.questionnaires for each row execute function private.enforce_questionnaire_limit();

create or replace function private.protect_profile_role()
returns trigger language plpgsql set search_path=''
as $function$
begin
 if new.role is distinct from old.role and not (select private.is_gm()) then
  raise exception 'No tenés permisos para modificar el rol de usuario.';
 end if;
 return new;
end;
$function$;
drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role before update on public.profiles for each row execute function private.protect_profile_role();

create or replace function public.submit_questionnaire_response(p_share_token text,p_respondent_name text,p_answers jsonb)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare q public.questionnaires%rowtype; item jsonb; answer jsonb; answer_value text; response_id uuid; question_count integer;
begin
 if p_share_token is null or char_length(p_share_token)<40 or char_length(p_share_token)>100 then raise exception 'Enlace de cuestionario inválido.'; end if;
 if p_respondent_name is null or char_length(btrim(p_respondent_name)) not between 1 and 120 then raise exception 'Ingresá tu nombre para enviar las respuestas.'; end if;
 if jsonb_typeof(p_answers)<>'object' then raise exception 'Las respuestas no tienen un formato válido.'; end if;
 select * into q from public.questionnaires where share_token=p_share_token and archived_at is null;
 if not found then raise exception 'Este cuestionario ya no está disponible.'; end if;
 if auth.uid()=q.owner_id then
  if not q.allow_self then raise exception 'El creador no habilitó la respuesta desde su cuenta.'; end if;
 elsif not q.allow_link then raise exception 'Este cuestionario no acepta respuestas por enlace.';
 end if;
 question_count:=jsonb_array_length(q.questions);
 if question_count<1 or (select count(*) from jsonb_object_keys(p_answers))<>question_count then raise exception 'Completá todas las preguntas antes de enviar.'; end if;
 for item in select value from jsonb_array_elements(q.questions) loop
  answer:=p_answers->(item->>'id');
  if answer is null then raise exception 'Falta una respuesta.'; end if;
  if item->>'type'='multiple' then
   if jsonb_typeof(answer)<>'array' or jsonb_array_length(answer)<1 then raise exception 'Seleccioná al menos una opción.'; end if;
   for answer_value in select jsonb_array_elements_text(answer) loop
    if not exists(select 1 from jsonb_array_elements(item->'options') opt where opt->>'value'=answer_value) then raise exception 'Una de las opciones seleccionadas no es válida.'; end if;
   end loop;
  else
   if jsonb_typeof(answer)<>'string' or not exists(select 1 from jsonb_array_elements(item->'options') opt where opt->>'value'=answer#>>'{}') then raise exception 'Seleccioná una opción válida.'; end if;
  end if;
 end loop;
 if exists(select 1 from jsonb_object_keys(p_answers) as keys(question_id) where not exists(select 1 from jsonb_array_elements(q.questions) as q_items(question_item) where q_items.question_item->>'id'=keys.question_id)) then raise exception 'El cuestionario cambió. Actualizá la página e intentá nuevamente.'; end if;
 insert into public.questionnaire_responses(questionnaire_id,owner_id,respondent_user_id,respondent_name,answers,question_snapshot,questionnaire_title,questionnaire_display_name)
 values(q.id,q.owner_id,case when auth.uid()=q.owner_id then auth.uid() else null end,btrim(p_respondent_name),p_answers,q.questions,q.title,q.display_name)
 returning id into response_id;
 return response_id;
end;
$function$;
revoke all on function public.submit_questionnaire_response(text,text,jsonb) from public;
grant execute on function public.submit_questionnaire_response(text,text,jsonb) to anon,authenticated;
