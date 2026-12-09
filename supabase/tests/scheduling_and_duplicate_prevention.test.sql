create extension if not exists pgtap with schema extensions;
begin;
select plan(9);
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-4000-8000-000000000301', 'authenticated', 'authenticated', 'publisher@test.invalid', '', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000302', 'authenticated', 'authenticated', 'quota@test.invalid', '', now(), now(), now());
set local role service_role;

select public.record_publication_approval(
  '00000000-0000-4000-8000-000000000301',
  '00000000-0000-4000-8000-000000000501',
  jsonb_build_array(jsonb_build_object('platform', 'linkedin', 'content_hash', repeat('a', 64)))
);
select is(
  (select count(*)::int from public.create_publication_batch(
    '00000000-0000-4000-8000-000000000301',
    '[{"platform":"linkedin","title":"Preview","content":{"version":{"body":"test"},"draft_id":"00000000-0000-4000-8000-000000000501","content_hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"},"simulated":true}]',
    now() - interval '1 second'
  )),
  1,
  'publication creates one history row and one job'
);
select is((select count(*)::int from public.scheduled_publication_jobs), 1, 'job is persisted exactly once');
select is((select count(*)::int from public.claim_due_publication_jobs(5)), 1, 'worker claims due job once');
select is((select count(*)::int from public.claim_due_publication_jobs(5)), 0, 'concurrent/repeated claim cannot claim processing job');
select public.finish_publication_job(
  (select id from public.scheduled_publication_jobs limit 1),
  'uncertain',
  'ambiguous mock response',
  null
);
select throws_ok(
  $$select public.retry_publication_job('00000000-0000-4000-8000-000000000301', (select id from public.publishing_history limit 1))$$,
  'P0001',
  null,
  'uncertain publication cannot be retried and duplicated blindly'
);
select throws_ok(
  $$select * from public.create_publication_batch(
    '00000000-0000-4000-8000-000000000301',
    '[{"platform":"linkedin","title":"Replay","content":{"version":{"body":"test"},"draft_id":"00000000-0000-4000-8000-000000000501","content_hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"},"simulated":true}]',
    now() + interval '2 days'
  )$$,
  '42501',
  null,
  'approval is consumed and cannot be replayed'
);
select public.record_publication_approval(
  '00000000-0000-4000-8000-000000000302',
  '00000000-0000-4000-8000-000000000502',
  jsonb_build_array(
    jsonb_build_object('platform', 'linkedin', 'content_hash', repeat('b', 64)),
    jsonb_build_object('platform', 'reddit', 'content_hash', repeat('c', 64)),
    jsonb_build_object('platform', 'wordpress', 'content_hash', repeat('d', 64))
  )
);
select is(
  (select count(*)::int from public.create_publication_batch(
    '00000000-0000-4000-8000-000000000302',
    '[{"platform":"linkedin","title":"A","content":{"version":{"body":"a"},"draft_id":"00000000-0000-4000-8000-000000000502","content_hash":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"},"simulated":true},{"platform":"reddit","title":"B","content":{"version":{"body":"b"},"draft_id":"00000000-0000-4000-8000-000000000502","content_hash":"cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"},"simulated":true},{"platform":"wordpress","title":"C","content":{"version":{"body":"c"},"draft_id":"00000000-0000-4000-8000-000000000502","content_hash":"dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd"},"simulated":false}]',
    now() + interval '15 minutes'
  )),
  3,
  'one draft to three destinations consumes three daily publication slots'
);
select throws_ok(
  $$select * from public.create_publication_batch(
    '00000000-0000-4000-8000-000000000302',
    '[{"platform":"linkedin","title":"D","content":{"version":{"body":"d"}},"simulated":true}]',
    now() + interval '15 minutes'
  )$$,
  'P0001',
  null,
  'fourth destination on the intended day is rejected'
);
do $$
declare
  i integer;
  v_draft uuid;
  v_hash text;
begin
  for i in 0..29 loop
    v_draft := ('00000000-0000-4000-8000-' || lpad((600 + i)::text, 12, '0'))::uuid;
    v_hash := encode(digest(convert_to('monthly-' || i::text, 'UTF8'), 'sha256'), 'hex');
    perform public.record_publication_approval(
      '00000000-0000-4000-8000-000000000302',
      v_draft,
      jsonb_build_array(jsonb_build_object('platform', 'linkedin', 'content_hash', v_hash))
    );
    insert into public.publishing_history (
      user_id, platform, title, content, status, simulated, original_publication_at
    ) values (
      '00000000-0000-4000-8000-000000000302',
      'linkedin',
      'Monthly quota fixture',
      jsonb_build_object('draft_id', v_draft::text, 'content_hash', v_hash, 'version', '{"body":"fixture"}'::jsonb),
      'published',
      true,
      (date_trunc('month', now() at time zone 'utc') + interval '1 month' + (i / 3) * interval '1 day')::timestamptz
    );
  end loop;
end;
$$;
select throws_ok(
  $$select * from public.create_publication_batch(
    '00000000-0000-4000-8000-000000000302',
    '[{"platform":"linkedin","title":"Monthly overage","content":{"version":{"body":"x"}},"simulated":true}]',
    date_trunc('month', now() at time zone 'utc') + interval '1 month' + interval '15 days'
  )$$,
  'P0001',
  null,
  '31st destination in a month is rejected'
);
select * from finish();
rollback;
