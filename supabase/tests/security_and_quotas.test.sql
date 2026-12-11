create extension if not exists pgtap with schema extensions;
begin;
select plan(7);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-4000-8000-000000000101', 'authenticated', 'authenticated', 'owner@test.invalid', '', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000102', 'authenticated', 'authenticated', 'other@test.invalid', '', now(), now(), now());

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
insert into public.drafts (id, user_id, payload)
values ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000101', '{"idea":"owner secret"}');
select is((select count(*)::int from public.drafts), 1, 'owner can read own draft');
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000102';
select is((select count(*)::int from public.drafts), 0, 'another user cannot read that draft');
select throws_ok(
  $$insert into public.drafts (id, user_id, payload) values ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000101', '{"idea":"intrusion"}')$$,
  '42501',
  null,
  'another user cannot insert as the owner'
);

set local role service_role;
select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'generation', 100);
select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'generation', 100);
select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'generation', 100);
select throws_ok(
  $$select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'generation', 100)$$,
  'P0001',
  null,
  'fourth daily generation is rejected'
);
select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'help', 100);
select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'help', 100);
select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'help', 100);
select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'help', 100);
select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'help', 100);
select throws_ok(
  $$select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'help', 100)$$,
  'P0001',
  null,
  'sixth daily help message is rejected'
);
select is(
  (select generations + help_messages from public.usage_counters
    where user_id = '00000000-0000-4000-8000-000000000101'
      and usage_date = (now() at time zone 'utc')::date),
  8,
  'only three generations and five help messages are reserved'
);
select throws_ok(
  $$select public.reserve_ai_usage('00000000-0000-4000-8000-000000000101', 'help', 16001)$$,
  '22023',
  null,
  'AI request token reservation is bounded'
);
select * from finish();
rollback;
