-- Corrección para bases PostgreSQL existentes con check constraint antiguo en user_roles
ALTER TABLE user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_check
CHECK (role IN ('ADMIN','ANALYST','DIRECTOR','VIEWER'));
