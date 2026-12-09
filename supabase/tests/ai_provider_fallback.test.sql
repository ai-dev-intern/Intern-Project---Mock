create extension if not exists pgtap with schema extensions;
begin;
select plan(11);

create temporary table provider_test_state (key text primary key, attempt uuid);
insert into provider_test_state values
  ('groq', public.reserve_ai_provider('groq', 60, 1, 100)),
  ('gemini', public.reserve_ai_provider('gemini', 50, 2, 100));
select ok((select attempt is not null from provider_test_state where key = 'groq'),
  'Groq has an independent request budget');
select ok(public.reserve_ai_provider('groq', 1, 1, 100) is null,
  'Groq stops at its request limit');
select ok((select attempt is not null from provider_test_state where key = 'gemini'),
  'Gemini is available when Groq hits its limit');
select ok(public.reserve_ai_provider('gemini', 51, 2, 100) is null,
  'Gemini rejects a reservation that would exceed its token limit');

select public.reconcile_ai_provider((select attempt from provider_test_state where key = 'groq'), 37);
select public.reconcile_ai_provider((select attempt from provider_test_state where key = 'groq'), 37);
select public.reconcile_ai_provider((select attempt from provider_test_state where key = 'gemini'), null);
select is((select tokens_actual from public.ai_provider_usage where provider = 'groq'), 37::bigint,
  'provider usage reconciles exactly once');
select is((select tokens_uncertain from public.ai_provider_usage where provider = 'gemini'), 50::bigint,
  'unconfirmed provider usage is tracked separately');

select is(public.acquire_groq_attempt(), '{"generation":0,"probe":null}'::jsonb,
  'healthy Groq is immediately available');
select public.finish_groq_attempt(0, null, 'retry', 120);
select ok(public.acquire_groq_attempt() is null, 'Groq is skipped during cooldown');
update public.ai_groq_circuit set retry_at = clock_timestamp() - interval '1 second';
insert into provider_test_state values ('probe', (public.acquire_groq_attempt()->>'probe')::uuid);
select ok((select attempt is not null from provider_test_state where key = 'probe')
  and public.acquire_groq_attempt() is null, 'only one probe can acquire the lease');
select public.finish_groq_attempt(0, (select attempt from provider_test_state where key = 'probe'), 'success', 0);
select public.finish_groq_attempt(0, null, 'retry', 120);
select is(public.acquire_groq_attempt(), '{"generation":1,"probe":null}'::jsonb,
  'a successful probe resets the circuit and ignores stale failures');
select ok(not has_function_privilege('authenticated', 'public.acquire_groq_attempt()', 'EXECUTE'),
  'clients cannot acquire a Groq lease');
select * from finish();
rollback;
