-- =====================================================================
-- LaunchProof ADMIN setup (run AFTER schema.sql). Copyright Joydip Dey.
--
-- STEP 1  Replace the three CHANGE-ME values in the "YOUR ADMIN LOGIN" block below.
-- STEP 2  Paste the whole file into Supabase > SQL Editor > Run.
--
-- Login needs ALL THREE: Admin ID + Admin password + Admin key.
-- All three are stored only as bcrypt hashes (never readable, not even by you).
-- The check happens on the server, never in the browser.
--
-- !! NEVER commit this file to GitHub after you type your real values in it. !!
--    Edit it only inside the Supabase SQL Editor (or in a copy that stays on your laptop).
--
-- To change the login later: Admin panel > Settings, or re-run this file with new values.
-- Rules: Admin ID 4+ characters, password 12+ characters, key 6+ characters (longer is safer).
-- =====================================================================

-- >>>>>>>>>>>>>>>>>>>>>>>>  YOUR ADMIN LOGIN  <<<<<<<<<<<<<<<<<<<<<<<<
do $setup$
declare
  v_admin_id       text := 'CHANGE-ME-ADMIN-ID';
  v_admin_password text := 'CHANGE-ME-ADMIN-PASSWORD';
  v_admin_key      text := 'CHANGE-ME-ADMIN-KEY';
-- >>>>>>>>>>>>>>>>>>>>>>>>  (do not edit below this line)  <<<<<<<<<<<<<<<<<<<<<<<<
begin
  if v_admin_id like 'CHANGE-ME%' or v_admin_password like 'CHANGE-ME%' or v_admin_key like 'CHANGE-ME%' then
    raise exception 'Edit the three CHANGE-ME values at the top of admin.sql first, then run again.';
  end if;
  if length(v_admin_id) < 4 then raise exception 'Admin ID must be at least 4 characters'; end if;
  if length(v_admin_password) < 12 then raise exception 'Admin password must be at least 12 characters'; end if;
  if length(v_admin_key) < 6 then raise exception 'Admin key must be at least 6 characters'; end if;

  -- table (also upgrades an older single-key install)
  create table if not exists admin_config(
    id int primary key default 1 check (id = 1),
    admin_id_hash text, password_hash text, key_hash text,
    updated_at timestamptz not null default now());
  alter table admin_config add column if not exists admin_id_hash text;
  alter table admin_config add column if not exists password_hash text;
  alter table admin_config alter column key_hash drop not null;
  alter table admin_config enable row level security;   -- no policies: unreadable from the browser
  revoke all on admin_config from anon, authenticated;

  insert into admin_config(id, admin_id_hash, password_hash, key_hash)
  values (1,
          extensions.crypt(lower(trim(v_admin_id)), extensions.gen_salt('bf', 10)),
          extensions.crypt(v_admin_password,        extensions.gen_salt('bf', 10)),
          extensions.crypt(v_admin_key,             extensions.gen_salt('bf', 10)))
  on conflict (id) do update set
    admin_id_hash = excluded.admin_id_hash, password_hash = excluded.password_hash,
    key_hash = excluded.key_hash, updated_at = now();
end
$setup$;

-- old single-key functions are replaced
drop function if exists set_admin_key(text);
drop function if exists verify_admin_key(text);

-- Checks ID + password + key. All three are always evaluated (no early exit), ID is case-insensitive.
create or replace function verify_admin(p_id text, p_password text, p_key text) returns boolean
language plpgsql security definer stable set search_path = public, extensions as $$
declare c admin_config; ok_id boolean; ok_pw boolean; ok_key boolean;
begin
  select * into c from admin_config where id = 1;
  if not found or c.admin_id_hash is null or c.password_hash is null or c.key_hash is null then return false; end if;
  ok_id  := c.admin_id_hash  = crypt(lower(trim(coalesce(p_id, ''))), c.admin_id_hash);
  ok_pw  := c.password_hash  = crypt(coalesce(p_password, ''),        c.password_hash);
  ok_key := c.key_hash       = crypt(coalesce(p_key, ''),             c.key_hash);
  return ok_id and ok_pw and ok_key;
end $$;

-- Change any of the three (pass NULL to keep a value). Requires the CURRENT password.
create or replace function update_admin_credentials(p_current_password text, p_new_id text, p_new_password text, p_new_key text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare c admin_config;
begin
  select * into c from admin_config where id = 1;
  if not found or c.password_hash <> crypt(coalesce(p_current_password, ''), c.password_hash) then return false; end if;
  if p_new_id is not null and length(trim(p_new_id)) < 4 then raise exception 'Admin ID must be at least 4 characters'; end if;
  if p_new_password is not null and length(p_new_password) < 12 then raise exception 'Admin password must be at least 12 characters'; end if;
  if p_new_key is not null and length(p_new_key) < 6 then raise exception 'Admin key must be at least 6 characters'; end if;
  update admin_config set
    admin_id_hash = case when p_new_id       is null then admin_id_hash else crypt(lower(trim(p_new_id)), gen_salt('bf', 10)) end,
    password_hash = case when p_new_password is null then password_hash else crypt(p_new_password,        gen_salt('bf', 10)) end,
    key_hash      = case when p_new_key      is null then key_hash      else crypt(p_new_key,             gen_salt('bf', 10)) end,
    updated_at = now()
  where id = 1;
  return true;
end $$;

revoke execute on function verify_admin(text, text, text) from public, anon, authenticated;
revoke execute on function update_admin_credentials(text, text, text, text) from public, anon, authenticated;
grant  execute on function verify_admin(text, text, text), update_admin_credentials(text, text, text, text) to service_role;
