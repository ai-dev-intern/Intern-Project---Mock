create table public.publication_approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  draft_id uuid not null,
  platform text not null check (platform in ('wordpress', 'linkedin', 'reddit')),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  approved_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  consumed_at timestamptz,
  unique (user_id, draft_id, platform, content_hash)
);
alter table public.publication_approvals enable row level security;
revoke all on public.publication_approvals from anon, authenticated;
grant all on public.publication_approvals to service_role;

create or replace function public.record_publication_approval(
  p_user_id uuid,
  p_draft_id uuid,
  p_entries jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry jsonb;
begin
  if jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) < 1 or jsonb_array_length(p_entries) > 3 then
    raise exception 'Select one to three approved destinations' using errcode = '22023';
  end if;
  delete from public.publication_approvals where expires_at < now() - interval '2 days';
  for v_entry in select value from jsonb_array_elements(p_entries)
  loop
    if v_entry ->> 'platform' not in ('wordpress', 'linkedin', 'reddit')
      or coalesce(v_entry ->> 'content_hash', '') !~ '^[0-9a-f]{64}$' then
      raise exception 'Invalid approval data' using errcode = '22023';
    end if;
    insert into public.publication_approvals (
      user_id, draft_id, platform, content_hash, approved_at, expires_at, consumed_at
    ) values (
      p_user_id, p_draft_id, v_entry ->> 'platform', v_entry ->> 'content_hash',
      now(), now() + interval '10 minutes', null
    )
    on conflict (user_id, draft_id, platform, content_hash)
    do update set approved_at = now(), expires_at = now() + interval '10 minutes', consumed_at = null;
  end loop;
end;
$$;

create or replace function public.consume_publication_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_draft_id uuid;
  v_content_hash text;
begin
  begin
    v_draft_id := (new.content ->> 'draft_id')::uuid;
  exception when others then
    raise exception 'A valid approval is required for every destination' using errcode = '42501';
  end;
  v_content_hash := new.content ->> 'content_hash';
  update public.publication_approvals set consumed_at = now()
    where id = (
      select id from public.publication_approvals
      where user_id = new.user_id
        and draft_id = v_draft_id
        and platform = new.platform
        and content_hash = v_content_hash
        and consumed_at is null
        and expires_at > now()
      for update
    )
    returning id into v_id;
  if v_id is null then
    raise exception 'Approve the current platform version before publishing' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger require_publication_approval
  before insert on public.publishing_history
  for each row execute function public.consume_publication_approval();

revoke all on function public.record_publication_approval(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.record_publication_approval(uuid, uuid, jsonb) to service_role;
