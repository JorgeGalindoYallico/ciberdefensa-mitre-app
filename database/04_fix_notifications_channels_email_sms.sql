-- Ejecutar en pgAdmin si PostgreSQL no acepta EMAIL o SMS en security_notifications.channel
ALTER TABLE security_notifications
DROP CONSTRAINT IF EXISTS security_notifications_channel_check;

ALTER TABLE security_notifications
ADD CONSTRAINT security_notifications_channel_check
CHECK (channel IN ('EMAIL', 'CORREO', 'INTERNAL', 'INTERNA', 'WHATSAPP', 'SMS'));
