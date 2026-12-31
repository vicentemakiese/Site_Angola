-- 0066_beta_feedback_insights_screenshots.sql
-- LOCAL ONLY. Do not apply remotely without explicit Founder authorization.
-- Does not create an IT role. Does not grant helpers platform access.
-- Assignment does not grant new permissions.
-- Reuses beta_feedback. Does not create a parallel ticket system.

-- ─── Kinds and statuses ─────────────────────────────────────────────────────
alter table public.beta_feedback drop constraint if exists beta_feedback_kind_check;
alter table public.beta_feedback
  add constraint beta_feedback_kind_check
  check (kind in ('feedback', 'bug', 'avaliacao', 'reclamacao', 'ux', 'pedido'));

alter table public.beta_feedback drop constraint if exists beta_feedback_status_check;
alter table public.beta_feedback
  add constraint beta_feedback_status_check
  check (status in (
    'received',
    'em_analise',
    'classificado',
    'aceite',
    'em_desenvolvimento',
    'resolvido',
    'validado',
    'fechado',
    'duplicado',
    'nao_reproduzivel',
    'rejeitado'
  ));

alter table public.beta_feedback
  add column if not exists screenshot_path text,
  add column if not exists assignee_id uuid references auth.users (id);

comment on column public.beta_feedback.screenshot_path is
  'Private storage path. Sensitive. Visible only to authorized ops/Founder.';
comment on column public.beta_feedback.assignee_id is
  'Optional ops assignee. Does not grant permissions.';

-- ─── Private screenshot bucket ──────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'beta-feedback-screenshots',
  'beta-feedback-screenshots',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists beta_feedback_screenshots_insert on storage.objects;
create policy beta_feedback_screenshots_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'beta-feedback-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists beta_feedback_screenshots_select on storage.objects;
create policy beta_feedback_screenshots_select
  on storage.objects for select to authenticated
  using (
    bucket_id = 'beta-feedback-screenshots'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.user_has_founder_or_permission(auth.uid(), 'finance.manage')
      or public.user_has_permission(auth.uid(), 'admin.panel')
    )
  );

-- ─── Submit: expanded kinds; still reject screenshot blobs in page_context ──
create or replace function public.kocc_submit_beta_feedback(
  p_kind text,
  p_body text,
  p_page_path text default null,
  p_page_context jsonb default null
)
returns public.beta_feedback
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.beta_feedback;
  v_path text;
  v_ctx jsonb;
begin
  if v_actor is null then
    raise exception 'authentication required';
  end if;
  if p_kind is null
     or p_kind not in ('feedback', 'bug', 'avaliacao', 'reclamacao', 'ux', 'pedido') then
    raise exception 'kind must be feedback, bug, avaliacao, reclamacao, ux or pedido';
  end if;
  if p_body is null or char_length(trim(p_body)) < 3 then
    raise exception 'body too short';
  end if;
  if char_length(trim(p_body)) > 4000 then
    raise exception 'body too long';
  end if;

  v_path := nullif(trim(p_page_path), '');
  if v_path is not null and char_length(v_path) > 500 then
    v_path := left(v_path, 500);
  end if;

  v_ctx := coalesce(p_page_context, '{}'::jsonb);
  if jsonb_typeof(v_ctx) <> 'object' then
    v_ctx := '{}'::jsonb;
  end if;
  if octet_length(v_ctx::text) > 4000 then
    raise exception 'page_context too large';
  end if;
  if v_ctx ? 'screenshot' or v_ctx ? 'screenshot_url' or v_ctx ? 'image'
     or v_ctx ? 'password' or v_ctx ? 'token' or v_ctx ? 'secret' then
    raise exception 'screenshot or secret upload not supported in page_context';
  end if;

  insert into public.beta_feedback (
    kind, body, page_path, actor_id, status, page_context
  )
  values (
    p_kind, trim(p_body), v_path, v_actor, 'received', v_ctx
  )
  returning * into v_row;

  perform public.kocc_track_feature('beta.feedback', 'Feedback Beta');

  return v_row;
end;
$$;

revoke all on function public.kocc_submit_beta_feedback(text, text, text, jsonb) from public;
grant execute on function public.kocc_submit_beta_feedback(text, text, text, jsonb) to authenticated;

-- ─── Status update: intended lifecycle; reject requires notes ───────────────
create or replace function public.kocc_update_beta_feedback_status(
  p_id uuid,
  p_status text,
  p_resolution_notes text default null
)
returns public.beta_feedback
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_before public.beta_feedback;
  v_row public.beta_feedback;
  v_title text;
  v_body text;
  v_notes text := nullif(trim(coalesce(p_resolution_notes, '')), '');
begin
  if v_actor is null then
    raise exception 'authentication required';
  end if;
  if not (
    public.user_has_founder_or_permission(v_actor, 'finance.manage')
    or public.user_has_permission(v_actor, 'admin.panel')
  ) then
    raise exception 'ops permission required';
  end if;
  if p_status is null or p_status not in (
    'received', 'em_analise', 'classificado', 'aceite', 'em_desenvolvimento',
    'resolvido', 'validado', 'fechado', 'duplicado', 'nao_reproduzivel', 'rejeitado'
  ) then
    raise exception 'invalid status';
  end if;
  if p_status = 'rejeitado' and v_notes is null then
    raise exception 'rejection requires justification';
  end if;

  select * into v_before from public.beta_feedback where id = p_id;
  if not found then
    raise exception 'feedback not found';
  end if;

  update public.beta_feedback
  set
    status = p_status,
    status_updated_at = timezone('utc', now()),
    status_updated_by = v_actor,
    resolution_notes = case
      when p_resolution_notes is null then resolution_notes
      else v_notes
    end
  where id = p_id
  returning * into v_row;

  perform public.write_audit_event(
    'beta_feedback.status_update',
    'beta_feedback',
    v_row.id::text,
    jsonb_build_object(
      'from', v_before.status,
      'to', v_row.status,
      'kind', v_row.kind
    ),
    v_notes,
    jsonb_build_object('status', v_before.status),
    jsonb_build_object('status', v_row.status),
    null,
    null
  );

  if v_row.actor_id is not null
     and v_before.status is distinct from v_row.status
     and v_row.status in ('resolvido', 'duplicado', 'nao_reproduzivel', 'fechado', 'rejeitado', 'validado') then
    v_title := case v_row.status
      when 'resolvido' then 'O seu relato foi tratado'
      when 'validado' then 'O seu relato foi validado'
      when 'fechado' then 'O seu relato foi fechado'
      when 'duplicado' then 'O seu relato já estava registado'
      when 'rejeitado' then 'O seu relato foi rejeitado'
      else 'Não foi possível reproduzir o relato'
    end;
    v_body := coalesce(
      v_notes,
      'A operação actualizou o relato. Não há resposta automática além deste aviso.'
    );
    perform public.notify_user(
      v_row.actor_id,
      'beta_feedback',
      v_title,
      v_body,
      '/app/ajuda',
      jsonb_build_object('feedback_id', v_row.id, 'status', v_row.status)
    );
  end if;

  return v_row;
end;
$$;

revoke all on function public.kocc_update_beta_feedback_status(uuid, text, text) from public;
grant execute on function public.kocc_update_beta_feedback_status(uuid, text, text) to authenticated;
