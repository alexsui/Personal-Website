-- Called only from the NextAuth credentials provider via the server-side client.
-- No email addresses, IPs, passwords or TOTP codes are stored.
create table public.admin_login_limits (
  key_hash text primary key check (length(key_hash) = 64),
  attempts integer not null,
  expires_at timestamptz not null
);
create index admin_login_expiry on public.admin_login_limits (expires_at);
alter table public.admin_login_limits enable row level security;
revoke all on public.admin_login_limits from public, anon, authenticated, service_role;

create function public.consume_admin_attempt(key_hash_input text, max_attempts integer)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  allowed boolean;
  current_time_utc timestamptz := clock_timestamp();
begin
  if max_attempts is null or max_attempts not between 1 and 20 then
    return false;
  end if;
  delete from public.admin_login_limits where expires_at <= current_time_utc;
  -- Reserve a slot atomically before checking credentials. Rejected attempts
  -- do not extend the cooldown. Also used to claim a single TOTP time step.
  insert into public.admin_login_limits as existing (key_hash, attempts, expires_at)
  values (key_hash_input, 1, current_time_utc + interval '15 minutes')
  on conflict (key_hash) do update
    set attempts = existing.attempts + 1
    where existing.attempts < max_attempts
  returning true into allowed;
  return coalesce(allowed, false);
end;
$$;

revoke all on function public.consume_admin_attempt(text, integer) from public, anon, authenticated;
grant execute on function public.consume_admin_attempt(text, integer) to service_role;
