-- Qualify the job column because history_id is also an output parameter.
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
    where id in (select j.history_id from public.scheduled_publication_jobs j where j.id = any(v_ids));
  return query select j.id, j.history_id, j.user_id, j.attempts, j.idempotency_key
    from public.scheduled_publication_jobs j where j.id = any(v_ids);
end;
$$;
