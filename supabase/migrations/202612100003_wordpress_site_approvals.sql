create table public.wordpress_site_approvals (
  hostname text primary key check (length(hostname) between 3 and 253 and hostname = lower(hostname)),
  status text not null check (status in ('pending', 'approved', 'rejected', 'revoked')),
  requested_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.wordpress_site_approvals enable row level security;
revoke all on public.wordpress_site_approvals from public, anon, authenticated;
grant select, insert, update on public.wordpress_site_approvals to service_role;
