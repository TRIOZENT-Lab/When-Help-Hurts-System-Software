-- Active sessions (sittings), exit reasons and progress-writing functions. Run once.
begin;
create table public.active_sessions (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references public.study_sessions (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade,
  started_at     timestamptz not null default now(),
  last_seen_at   timestamptz not null default now(),
  ended_at       timestamptz,
  active_seconds numeric not null default 0,
  how_ended      text check (how_ended in ('left','paused','closed','submitted','lost'))
);
create index active_sessions_session_idx on public.active_sessions (session_id, started_at);

create table public.session_exit_reasons (
  id                uuid primary key default gen_random_uuid(),
  active_session_id uuid not null unique references public.active_sessions (id) on delete cascade,
  participant_id    uuid not null references public.participants (id) on delete cascade,
  reason            text not null check (reason in ('tired','other_work','outage','server_issue')),
  created_at        timestamptz not null default now()
);

alter table public.active_sessions enable row level security;
alter table public.session_exit_reasons enable row level security;
revoke all on public.active_sessions, public.session_exit_reasons from anon, authenticated;
grant select on public.active_sessions, public.session_exit_reasons to authenticated, service_role;
create policy active_read on public.active_sessions for select to authenticated
  using (participant_id = auth.uid() or public.is_researcher());
create policy reasons_read on public.session_exit_reasons for select to authenticated
  using (participant_id = auth.uid() or public.is_researcher());

create function public.assert_owner(p_session uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.study_sessions where id = p_session and participant_id = auth.uid() for update;
  if not found then raise exception 'not your session' using errcode = '42501'; end if;
end $$;

create function public.start_active_session(p_session uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.active_sessions; v_id uuid; v_ask uuid;
begin
  perform public.assert_owner(p_session);
  update public.active_sessions set ended_at = last_seen_at, how_ended = 'lost'
    where session_id = p_session and ended_at is null;
  select * into v from public.active_sessions where session_id = p_session order by started_at desc limit 1;
  if v.how_ended = 'closed' and v.ended_at > now() - interval '60 seconds' then  -- page reload
    update public.active_sessions set ended_at = null, how_ended = null, last_seen_at = now() where id = v.id;
    v_id := v.id;
  else
    insert into public.active_sessions (session_id, participant_id) values (p_session, auth.uid()) returning id into v_id;
    if v.id is not null and not exists (select 1 from public.session_exit_reasons where active_session_id = v.id) then
      v_ask := v.id;
    end if;
  end if;
  return jsonb_build_object('id', v_id, 'ask', v_ask, 'total',
    (select coalesce(sum(active_seconds), 0) from public.active_sessions where session_id = p_session));
end $$;

-- A gap over 90 s (sleep, outage, server down) is never counted.
create function public.heartbeat_active_session(p_id uuid, p_end text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare v public.active_sessions;
begin
  select * into v from public.active_sessions where id = p_id and participant_id = auth.uid() for update;
  if v.id is null or v.ended_at is not null then return 'ended'; end if;
  if now() - v.last_seen_at > interval '90 seconds' then
    update public.active_sessions set ended_at = last_seen_at, how_ended = 'lost' where id = p_id;
    return 'gap';
  end if;
  update public.active_sessions set
    active_seconds = active_seconds + extract(epoch from (now() - last_seen_at)),
    last_seen_at = now(), how_ended = p_end,
    ended_at = case when p_end is null then null else now() end
  where id = p_id;
  return 'ok';
end $$;

create function public.save_exit_reason(p_active uuid, p_reason text) returns void
language sql security definer set search_path = '' as $$
  insert into public.session_exit_reasons (active_session_id, participant_id, reason)
  select id, participant_id, p_reason from public.active_sessions
   where id = p_active and participant_id = auth.uid()
  on conflict (active_session_id) do nothing;
$$;

create function public.record_run(p_session uuid, p_language text, p_code text, p_summary jsonb, p_ms int, p_final boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare v_sub uuid;
begin
  perform public.assert_owner(p_session);
  insert into public.submissions (session_id, participant_id, task_id, language, code_snapshot, submission_status)
    select id, participant_id, task_id, p_language, p_code, case when p_final then 'final' else 'draft' end
      from public.study_sessions where id = p_session
    returning submission_id into v_sub;
  insert into public.execution_runs (session_id, submission_id, execution_status, test_summary, execution_time)
    values (p_session, v_sub, 'completed', p_summary, p_ms);
end $$;

create function public.submit_session(p_session uuid, p_language text, p_code text, p_summary jsonb, p_state jsonb, p_progress jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_owner(p_session);
  if exists (select 1 from public.study_sessions where id = p_session and session_status = 'completed') then return; end if;
  perform public.record_run(p_session, p_language, p_code, p_summary, null, true);
  update public.session_state set editor_state = p_state, progress_state = p_progress, active_mission_stage = 'submitted'
    where session_id = p_session;
  update public.study_sessions set session_status = 'completed' where id = p_session;
end $$;

create function public.record_ai(p_session uuid, p_prompt text, p_response text, p_model text, p_latency int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_owner(p_session);
  insert into public.ai_interactions (session_id, participant_id, prompt, response, model_name, response_latency)
    values (p_session, auth.uid(), p_prompt, p_response, p_model, p_latency);
end $$;

create function public.award_achievements(p_session uuid, p_ids text[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_owner(p_session);
  insert into public.participant_achievements (participant_id, session_id, achievement_id)
    select auth.uid(), p_session, id from public.achievement_definitions where id = any(p_ids)
    on conflict (participant_id, achievement_id) do nothing;
end $$;

revoke execute on function public.assert_owner(uuid), public.start_active_session(uuid),
  public.heartbeat_active_session(uuid,text), public.save_exit_reason(uuid,text),
  public.record_run(uuid,text,text,jsonb,int,boolean), public.submit_session(uuid,text,text,jsonb,jsonb,jsonb),
  public.record_ai(uuid,text,text,text,int), public.award_achievements(uuid,text[]) from public, anon, authenticated;
grant execute on function public.start_active_session(uuid), public.heartbeat_active_session(uuid,text),
  public.save_exit_reason(uuid,text), public.record_run(uuid,text,text,jsonb,int,boolean),
  public.submit_session(uuid,text,text,jsonb,jsonb,jsonb), public.record_ai(uuid,text,text,text,int),
  public.award_achievements(uuid,text[]) to authenticated;

-- Researcher report: one row per participant task.
create view public.task_time_report with (security_invoker = true) as
select p.username, s.id as session_id, s.task_id, s.condition_id, s.session_status,
       count(a.id)::int as active_sessions,
       coalesce(round(sum(a.active_seconds)), 0)::int as total_seconds,
       string_agg(r.reason, ', ' order by a.started_at) as exit_reasons
  from public.study_sessions s
  join public.participants p on p.id = s.participant_id
  left join public.active_sessions a on a.session_id = s.id
  left join public.session_exit_reasons r on r.active_session_id = a.id
 group by p.username, s.id;
grant select on public.task_time_report to authenticated, service_role;
commit;
