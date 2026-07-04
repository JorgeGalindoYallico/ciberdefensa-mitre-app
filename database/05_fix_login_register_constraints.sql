-- Corrección para bases existentes: roles, canales y notificaciones.
-- Ejecutar solo si PostgreSQL conserva restricciones antiguas.

ALTER TABLE user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_check
CHECK (role IN ('ADMIN','ANALYST','DIRECTOR','VIEWER'));

ALTER TABLE security_notifications DROP CONSTRAINT IF EXISTS security_notifications_channel_check;
ALTER TABLE security_notifications ADD CONSTRAINT security_notifications_channel_check
CHECK (channel IN ('EMAIL','CORREO','INTERNAL','INTERNA','WHATSAPP','SMS','TELEGRAM'));

ALTER TABLE security_notifications DROP CONSTRAINT IF EXISTS security_notifications_status_check;
ALTER TABLE security_notifications ADD CONSTRAINT security_notifications_status_check
CHECK (status IN ('PENDING','SENT','READ','FAILED'));

ALTER TABLE security_notifications ADD COLUMN IF NOT EXISTS direction VARCHAR(20);
UPDATE security_notifications SET direction = 'OUTBOUND' WHERE direction IS NULL OR direction = '';
ALTER TABLE security_notifications ALTER COLUMN direction SET DEFAULT 'OUTBOUND';
