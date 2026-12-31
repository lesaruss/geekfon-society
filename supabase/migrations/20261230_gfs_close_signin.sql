-- Delete my account when the sign-in cannot be deleted (2026-12-30, Logan).
--
-- lesars_ledger is append-only (trigger lesars_no_delete) and references
-- auth.users ON DELETE RESTRICT, and every new sign-in gets a signup bonus row,
-- so auth.admin.deleteUser fails for nearly every account
-- (error_registry GFS-TEST-USER-UNDELETABLE-LEDGER). The ledger stays untouched.
-- Instead this closes the sign-in for good: every personal detail is removed
-- (email, phone, password, names, provider links, sessions) and the row is
-- banned forever. What remains is a bare id that the ledger rows point to,
-- with nothing that identifies the person. The same email or Google account can
-- sign up again as a new, unrelated account.
create or replace function public.gfs_close_signin(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is null then
    raise exception 'gfs_close_signin: user id required';
  end if;

  delete from auth.identities       where user_id = p_user;
  delete from auth.mfa_factors      where user_id = p_user;
  delete from auth.one_time_tokens  where user_id = p_user;
  delete from auth.refresh_tokens   where user_id = p_user::text;
  delete from auth.sessions         where user_id = p_user;

  update auth.users set
    email                = 'closed+' || p_user::text || '@deleted.invalid',
    phone                = null,
    encrypted_password   = null,
    email_change         = '',
    phone_change         = '',
    raw_user_meta_data   = jsonb_build_object('account_closed', true),
    raw_app_meta_data    = jsonb_build_object('provider', 'email', 'providers', '[]'::jsonb, 'account_closed', true),
    banned_until         = 'infinity',
    updated_at           = now()
  where id = p_user;
end;
$$;

revoke all on function public.gfs_close_signin(uuid) from public, anon, authenticated;
grant execute on function public.gfs_close_signin(uuid) to service_role;
