-- Shared across API instances and features. A probe lease recovers if an instance exits.
create table public.ai_groq_circuit (
  singleton boolean primary key default true check (singleton),
  generation bigint not null default 0,
  retry_at timestamptz,
  probe_id uuid,
  probe_until timestamptz
);
insert into public.ai_groq_circuit default values;

create table public.ai_provider_usage (
  provider text not null check (provider in ('groq', 'gemini')),
  usage_date date not null,
  requests integer not null default 0,
  tokens_reserved bigint not null default 0,
  tokens_actual bigint not null default 0,
  tokens_uncertain bigint not null default 0,
  primary key (provider, usage_date)
);

create table public.ai_provider_attempts (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  usage_date date not null,
  estimated_tokens integer not null,
  foreign key (provider, usage_date) references public.ai_provider_usage
);

alter table public.ai_groq_circuit enable row level security;
alter table public.ai_provider_usage enable row level security;
alter table public.ai_provider_attempts enable row level security;
revoke all on public.ai_groq_circuit, public.ai_provider_usage, public.ai_provider_attempts
  from public, anon, authenticated;

create function public.acquire_groq_attempt()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  state public.ai_groq_circuit%rowtype;
  at_time timestamptz;
  probe uuid;
begin
  select * into strict state from public.ai_groq_circuit where singleton for update;
  at_time := clock_timestamp();
  if state.retry_at is null then
    return jsonb_build_object('generation', state.generation, 'probe', null);
  end if;
  if state.retry_at > at_time or state.probe_until > at_time then return null; end if;
  probe := gen_random_uuid();
  update public.ai_groq_circuit set probe_id = probe, probe_until = at_time + interval '30 seconds'
    where singleton;
  return jsonb_build_object('generation', state.generation, 'probe', probe);
end;
$$;

create function public.finish_groq_attempt(
  p_generation bigint, p_probe uuid, p_outcome text, p_retry_seconds integer
)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_outcome = 'retry' then
    update public.ai_groq_circuit
      set retry_at = greatest(retry_at, clock_timestamp() + make_interval(secs => p_retry_seconds)),
          probe_id = case when p_probe = probe_id then null else probe_id end,
          probe_until = case when p_probe = probe_id then null else probe_until end
      where singleton and generation = p_generation and (p_probe is null or p_probe = probe_id);
  elsif p_probe is not null then
    update public.ai_groq_circuit
      set retry_at = case when p_outcome = 'success' then null else retry_at end,
          probe_id = null, probe_until = null,
          generation = generation + case when p_outcome = 'success' then 1 else 0 end
      where singleton and generation = p_generation and p_probe = probe_id;
  end if;
end;
$$;

create function public.reserve_ai_provider(
  p_provider text, p_estimated integer, p_request_limit integer, p_token_limit integer
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  usage_day date := (now() at time zone 'utc')::date;
  attempt_id uuid;
begin
  if p_estimated not between 1 and 8000 or p_request_limit < 1 or p_token_limit < 1 then
    raise exception 'Invalid provider reservation';
  end if;
  insert into public.ai_provider_usage (provider, usage_date) values (p_provider, usage_day)
    on conflict do nothing;
  update public.ai_provider_usage
    set requests = requests + 1, tokens_reserved = tokens_reserved + p_estimated
    where provider = p_provider and usage_date = usage_day
      and requests < p_request_limit
      and tokens_reserved + tokens_actual + tokens_uncertain + p_estimated <= p_token_limit;
  if not found then return null; end if;
  insert into public.ai_provider_attempts (provider, usage_date, estimated_tokens)
    values (p_provider, usage_day, p_estimated) returning id into attempt_id;
  return attempt_id;
end;
$$;

create function public.reconcile_ai_provider(p_attempt uuid, p_actual integer)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  attempt public.ai_provider_attempts%rowtype;
begin
  delete from public.ai_provider_attempts where id = p_attempt returning * into attempt;
  if not found then return; end if;
  update public.ai_provider_usage
    set tokens_reserved = tokens_reserved - attempt.estimated_tokens,
        tokens_actual = tokens_actual + coalesce(p_actual, 0),
        tokens_uncertain = tokens_uncertain + case when p_actual is null then attempt.estimated_tokens else 0 end
    where provider = attempt.provider and usage_date = attempt.usage_date;
end;
$$;

revoke all on function public.acquire_groq_attempt(),
  public.finish_groq_attempt(bigint, uuid, text, integer),
  public.reserve_ai_provider(text, integer, integer, integer),
  public.reconcile_ai_provider(uuid, integer) from public, anon, authenticated;
grant execute on function public.acquire_groq_attempt(),
  public.finish_groq_attempt(bigint, uuid, text, integer),
  public.reserve_ai_provider(text, integer, integer, integer),
  public.reconcile_ai_provider(uuid, integer) to service_role;

-- Existing logical request and app quotas reserve tokens for at most two attempts.

create or replace function public.reserve_ai_usage(
  p_user_id uuid,
  p_kind text,
  p_estimated_tokens integer
)
returns date
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_user public.usage_counters%rowtype;
  v_app public.app_usage_counters%rowtype;
  v_cap integer;
begin
  if p_kind not in ('generation', 'help') or p_estimated_tokens < 1 or p_estimated_tokens > 16000 then
    raise exception 'Invalid AI reservation' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || v_day::text, 0));
  insert into public.usage_counters (user_id, usage_date) values (p_user_id, v_day)
    on conflict do nothing;
  select * into v_user from public.usage_counters
    where user_id = p_user_id and usage_date = v_day for update;
  insert into public.app_usage_counters (usage_date) values (v_day) on conflict do nothing;
  select * into v_app from public.app_usage_counters where usage_date = v_day for update;
  v_cap := case when p_kind = 'generation' then 3 else 5 end;
  if (case when p_kind = 'generation' then v_user.generations else v_user.help_messages end) >= v_cap then
    raise exception 'Daily % quota reached', p_kind using errcode = 'P0001';
  end if;
  if v_app.tokens_reserved + v_app.tokens_actual + p_estimated_tokens > 150000 then
    raise exception 'ContentStudio daily AI token budget is exhausted' using errcode = 'P0001';
  end if;
  update public.usage_counters set
    generations = generations + case when p_kind = 'generation' then 1 else 0 end,
    help_messages = help_messages + case when p_kind = 'help' then 1 else 0 end,
    tokens_reserved = tokens_reserved + p_estimated_tokens
  where user_id = p_user_id and usage_date = v_day;
  update public.app_usage_counters
    set tokens_reserved = tokens_reserved + p_estimated_tokens
    where usage_date = v_day;
  return v_day;
end;
$$;

create or replace function public.reconcile_ai_usage(
  p_user_id uuid,
  p_usage_date date,
  p_estimated_tokens integer,
  p_actual_tokens integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_actual_tokens < 0 or p_actual_tokens > 16000 then
    raise exception 'Invalid actual token count' using errcode = '22023';
  end if;
  update public.usage_counters set
    tokens_reserved = greatest(0, tokens_reserved - p_estimated_tokens),
    tokens_actual = tokens_actual + p_actual_tokens
  where user_id = p_user_id and usage_date = p_usage_date;
  update public.app_usage_counters set
    tokens_reserved = greatest(0, tokens_reserved - p_estimated_tokens),
    tokens_actual = tokens_actual + p_actual_tokens
  where usage_date = p_usage_date;
end;
$$;
