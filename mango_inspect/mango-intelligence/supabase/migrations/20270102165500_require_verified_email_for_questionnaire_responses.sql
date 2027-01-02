CREATE OR REPLACE FUNCTION public.submit_questionnaire_response(p_share_token text, p_respondent_name text, p_answers jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  q public.questionnaires%rowtype;
  item jsonb;
  answer jsonb;
  answer_value text;
  response_id uuid;
  question_count integer;
  responder uuid := auth.uid();
begin
  if p_share_token is null or char_length(p_share_token) < 40 or char_length(p_share_token) > 100 then
    raise exception 'Enlace de cuestionario inválido.';
  end if;
  if p_respondent_name is null or char_length(btrim(p_respondent_name)) not between 1 and 120 then
    raise exception 'Ingresá tu nombre para enviar las respuestas.';
  end if;
  if jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Las respuestas no tienen un formato válido.';
  end if;
  if responder is null or not exists (
    select 1
    from auth.users u
    where u.id = responder
      and u.email is not null
      and u.email_confirmed_at is not null
      and u.is_anonymous is false
  ) then
    raise exception 'Verificá tu correo electrónico para poder enviar una respuesta.';
  end if;

  select * into q from public.questionnaires
  where share_token = p_share_token and archived_at is null;
  if not found then
    raise exception 'Este cuestionario ya no está disponible.';
  end if;

  if responder = q.owner_id then
    if not q.allow_self then
      raise exception 'El creador no habilitó la respuesta desde su cuenta.';
    end if;
  elsif not q.allow_link then
    raise exception 'Este cuestionario no acepta respuestas por enlace.';
  end if;

  if exists (
    select 1 from public.questionnaire_responses
    where questionnaire_id = q.id and respondent_user_id = responder
  ) then
    raise exception 'Este usuario ya completó este cuestionario. La respuesta no se puede volver a enviar.';
  end if;

  question_count := jsonb_array_length(q.questions);
  if question_count < 1 or (select count(*) from jsonb_object_keys(p_answers)) <> question_count then
    raise exception 'Completá todas las preguntas antes de enviar.';
  end if;

  for item in select value from jsonb_array_elements(q.questions) loop
    answer := p_answers -> (item ->> 'id');
    if answer is null then raise exception 'Falta una respuesta.'; end if;
    if item ->> 'type' = 'multiple' then
      if jsonb_typeof(answer) <> 'array' or jsonb_array_length(answer) < 1 then
        raise exception 'Seleccioná al menos una opción.'; end if;
      for answer_value in select jsonb_array_elements_text(answer) loop
        if not exists (
          select 1 from jsonb_array_elements(item -> 'options') opt
          where opt ->> 'value' = answer_value
        ) then raise exception 'Una de las opciones seleccionadas no es válida.'; end if;
      end loop;
    else
      if jsonb_typeof(answer) <> 'string' or not exists (
        select 1 from jsonb_array_elements(item -> 'options') opt
        where opt ->> 'value' = answer #>> '{}'
      ) then raise exception 'Seleccioná una opción válida.'; end if;
    end if;
  end loop;

  if exists (
    select 1 from jsonb_object_keys(p_answers) as keys(question_id)
    where not exists (
      select 1 from jsonb_array_elements(q.questions) as q_items(question_item)
      where q_items.question_item ->> 'id' = keys.question_id
    )
  ) then
    raise exception 'El cuestionario cambió. Actualizá la página e intentá nuevamente.';
  end if;

  insert into public.questionnaire_responses(
    questionnaire_id, owner_id, respondent_user_id, respondent_name,
    answers, question_snapshot, questionnaire_title, questionnaire_display_name
  ) values (
    q.id, q.owner_id, responder, btrim(p_respondent_name),
    p_answers, q.questions, q.title, q.display_name
  ) returning id into response_id;

  return response_id;
exception
  when unique_violation then
    raise exception 'Este usuario ya completó este cuestionario. La respuesta no se puede volver a enviar.';
end;
$function$;

revoke all on function public.submit_questionnaire_response(text,text,jsonb) from public;
revoke all on function public.submit_questionnaire_response(text,text,jsonb) from anon;
grant execute on function public.submit_questionnaire_response(text,text,jsonb) to authenticated;
