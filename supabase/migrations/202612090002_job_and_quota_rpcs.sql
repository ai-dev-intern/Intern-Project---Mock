create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create or replace function public.create_publication_batch(
  p_user_id uuid,
  p_entries jsonb,
  p_publish_at timestamptz
)
returns setof public.publishing_history
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry jsonb;
  v_date date := (p_publish_at at time zone 'utc')::date;
  v_month date := date_trunc('month', p_publish_at at time zone 'utc')::date;
  v_day_count integer;
  v_month_count integer;
  v_status text;
  v_history public.publishing_history%rowtype;
  v_count integer := 0;
begin
  if jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) < 1 or jsonb_array_length(p_entries) > 3 then
    raise exception 'Select one to three destinations' using errcode = '22023';
  end if;
  if p_publish_at < now() - interval '1 minute' then
    raise exception 'Publication time must be in the future' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':publications', 0));
  select count(*) into v_day_count from public.publishing_history
    where user_id = p_user_id
      and status <> 'cancelled'
      and (original_publication_at at time zone 'utc')::date = v_date;
  select count(*) into v_month_count from public.publishing_history
    where user_id = p_user_id
      and status <> 'cancelled'
      and date_trunc('month', original_publication_at at time zone 'utc')::date = v_month;
  if v_day_count + jsonb_array_length(p_entries) > 3 then
    raise exception 'Daily publication limit reached (3 destinations)' using errcode = 'P0001';
  end if;
  if v_month_count + jsonb_array_length(p_entries) > 30 then
    raise exception 'Monthly publication limit reached (30 destinations)' using errcode = 'P0001';
  end if;
  v_status := case when p_publish_at > now() then 'scheduled' else 'queued' end;
  for v_entry in select value from jsonb_array_elements(p_entries)
  loop
    insert into public.publishing_history (
      user_id, account_id, platform, title, content, status, simulated,
      original_publication_at, scheduled_for
    ) values (
      p_user_id,
      nullif(v_entry ->> 'account_id', '')::uuid,
      v_entry ->> 'platform',
      left(coalesce(v_entry ->> 'title', 'Untitled post'), 200),
      coalesce(v_entry -> 'content', '{}'::jsonb),
      v_status,
      coalesce((v_entry ->> 'simulated')::boolean, false),
      p_publish_at,
      case when v_status = 'scheduled' then p_publish_at else null end
    ) returning * into v_history;
    insert into public.scheduled_publication_jobs (
      history_id, user_id, run_at, status, next_attempt_at
    ) values (
      v_history.id, p_user_id, p_publish_at, 'queued', p_publish_at
    );
    return next v_history;
    v_count := v_count + 1;
  end loop;
  insert into public.publication_usage_counters (user_id, usage_period, period_start, publications)
    values (p_user_id, 'day', v_date, v_count)
    on conflict (user_id, usage_period, period_start)
    do update set publications = public.publication_usage_counters.publications + excluded.publications;
  insert into public.publication_usage_counters (user_id, usage_period, period_start, publications)
    values (p_user_id, 'month', v_month, v_count)
    on conflict (user_id, usage_period, period_start)
    do update set publications = public.publication_usage_counters.publications + excluded.publications;
end;
$$;

create or replace function public.cancel_publication_job(p_user_id uuid, p_history_id uuid)
returns public.publishing_history
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_history public.publishing_history%rowtype;
  v_job_id uuid;
  v_day date;
  v_month date;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':publications', 0));
  select * into v_history from public.publishing_history
    where id = p_history_id and user_id = p_user_id for update;
  if not found then raise exception 'Scheduled post not found' using errcode = 'P0002'; end if;
  if v_history.status <> 'scheduled' then
    raise exception 'Only pending scheduled posts can be cancelled' using errcode = 'P0001';
  end if;
  update public.scheduled_publication_jobs set status = 'cancelled', updated_at = now()
    where history_id = p_history_id and user_id = p_user_id and status = 'queued'
    returning id into v_job_id;
  if v_job_id is null then raise exception 'Scheduled post is already being processed' using errcode = 'P0001'; end if;
  update public.publishing_history set status = 'cancelled', updated_at = now()
    where id = p_history_id returning * into v_history;
  v_day := (v_history.original_publication_at at time zone 'utc')::date;
  v_month := date_trunc('month', v_history.original_publication_at at time zone 'utc')::date;
  update public.publication_usage_counters set publications = greatest(0, publications - 1)
    where user_id = p_user_id and usage_period = 'day' and period_start = v_day;
  update public.publication_usage_counters set publications = greatest(0, publications - 1)
    where user_id = p_user_id and usage_period = 'month' and period_start = v_month;
  return v_history;
end;
$$;

create or replace function public.retry_publication_job(p_user_id uuid, p_history_id uuid)
returns public.scheduled_publication_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_history public.publishing_history%rowtype;
  v_job public.scheduled_publication_jobs%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':publications', 0));
  select * into v_history from public.publishing_history
    where id = p_history_id and user_id = p_user_id for update;
  if not found then raise exception 'Publication not found' using errcode = 'P0002'; end if;
  if v_history.status <> 'failed' then
    raise exception 'Only confirmed failed posts can be retried; ambiguous outcomes need manual review' using errcode = 'P0001';
  end if;
  update public.scheduled_publication_jobs set
    status = 'queued', run_at = now(), next_attempt_at = now(),
    last_error = null, lease_started_at = null, updated_at = now()
    where history_id = p_history_id and user_id = p_user_id
      and status = 'failed' and attempts < 5
    returning * into v_job;
  if v_job.id is null then raise exception 'Retry limit reached or job unavailable' using errcode = 'P0001'; end if;
  update public.publishing_history set
    status = 'queued', error = null, retry_count = retry_count + 1, updated_at = now()
    where id = p_history_id;
  return v_job;
end;
$$;

create or replace function public.finish_publication_job(
  p_job_id uuid,
  p_status text,
  p_error text default null,
  p_provider_post_id text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.scheduled_publication_jobs%rowtype;
  v_history_status text;
begin
  if p_status not in ('published', 'failed', 'uncertain') then
    raise exception 'Invalid publication result' using errcode = '22023';
  end if;
  update public.scheduled_publication_jobs set
    status = case when p_status = 'published' then 'completed' else p_status end,
    last_error = left(p_error, 500), updated_at = now()
    where id = p_job_id and status = 'processing'
    returning * into v_job;
  if v_job.id is null then raise exception 'Job is not processing' using errcode = 'P0001'; end if;
  v_history_status := p_status;
  update public.publishing_history set
    status = v_history_status,
    published_at = case when p_status = 'published' then now() else null end,
    provider_post_id = p_provider_post_id,
    error = left(p_error, 500),
    scheduled_for = case when p_status = 'published' then null else scheduled_for end,
    updated_at = now()
    where id = v_job.history_id;
end;
$$;

create or replace function public.claim_due_publication_jobs(p_limit integer default 20)
returns table(job_id uuid, history_id uuid, user_id uuid, attempts integer, idempotency_key uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  update public.scheduled_publication_jobs j
    set status = 'uncertain', last_error = 'Worker lease expired; check the destination before retrying.',
        updated_at = now()
    where j.status = 'processing' and j.lease_started_at < now() - interval '2 minutes';
  update public.publishing_history h
    set status = 'uncertain', error = 'Worker lease expired; check the destination before retrying.',
        updated_at = now()
    where h.status = 'processing' and exists (
      select 1 from public.scheduled_publication_jobs j
      where j.history_id = h.id and j.status = 'uncertain'
        and j.last_error = 'Worker lease expired; check the destination before retrying.'
    );
  with due as (
      select j.id
      from public.scheduled_publication_jobs j
      where j.status = 'queued'
        and j.run_at <= now()
        and j.next_attempt_at <= now()
        and j.attempts < 5
      order by j.run_at, j.created_at
      for update skip locked
      limit greatest(1, least(p_limit, 50))
    ),
    claimed as (
      update public.scheduled_publication_jobs j
        set status = 'processing', attempts = j.attempts + 1,
            lease_started_at = now(), updated_at = now()
        from due where j.id = due.id
        returning j.id
    )
    select coalesce(array_agg(id), '{}'::uuid[]) into v_ids from claimed;
  update public.publishing_history set status = 'processing', updated_at = now()
    where id in (select history_id from public.scheduled_publication_jobs where id = any(v_ids));
  return query select j.id, j.history_id, j.user_id, j.attempts, j.idempotency_key
    from public.scheduled_publication_jobs j where j.id = any(v_ids);
end;
$$;

revoke all on function public.cancel_publication_job(uuid, uuid) from public, anon, authenticated;
revoke all on function public.retry_publication_job(uuid, uuid) from public, anon, authenticated;
revoke all on function public.finish_publication_job(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.cancel_publication_job(uuid, uuid) to service_role;
grant execute on function public.retry_publication_job(uuid, uuid) to service_role;
grant execute on function public.finish_publication_job(uuid, text, text, text) to service_role;
