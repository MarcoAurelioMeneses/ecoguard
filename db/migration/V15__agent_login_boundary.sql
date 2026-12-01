-- The analyst connects as this role. It is not a member of the table owner, so
-- set_config('role', session_user) cannot climb back to that owner.
-- A password is assigned out of band. Local compose does that in docker-entrypoint-initdb.d.
-- Railway has no init script, so the role must exist before this ALTER.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ecoguard_agent') THEN
    CREATE ROLE ecoguard_agent LOGIN
      NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END
$$;

ALTER ROLE ecoguard_agent WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;

REVOKE ALL ON SCHEMA public FROM ecoguard_agent;
REVOKE ALL ON SCHEMA raw FROM ecoguard_agent;
REVOKE ALL ON SCHEMA staging FROM ecoguard_agent;
REVOKE ALL ON SCHEMA marts FROM ecoguard_agent;
REVOKE ALL ON SCHEMA ops FROM ecoguard_agent;

COMMENT ON ROLE ecoguard_agent IS
  'Analyst login. SELECT on agent views only. Not a member of the migration owner.';
