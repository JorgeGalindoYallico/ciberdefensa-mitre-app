-- Datos simulados para pruebas académicas.
-- Usuarios: admin@colegio.edu.pe / Admin123*, analista@colegio.edu.pe / Analista123*, director@colegio.edu.pe / Director123*

INSERT INTO app_users (name, email, password_hash, enabled) VALUES
('Administrador TI', 'admin@colegio.edu.pe', '$2y$10$2J5on0dldP9Xel02L5nooOINFZT494mCCTUO2lXEQFVK00Y1JB5nW', true),
('Analista de Seguridad', 'analista@colegio.edu.pe', '$2y$10$/KZctUR3gyI/3FXx2uDrx.UXv6O5TLYlRitxXpMlmc/aZHIq1FRMC', true),
('Director del Colegio', 'director@colegio.edu.pe', '$2y$10$/WadoL5SN5a0krtgg3qGyOL1lzRShe/A/j15/7Kk0sXEXXWFF.AK.', true)
ON CONFLICT (email) DO NOTHING;

INSERT INTO user_roles (user_id, role)
SELECT id, 'ADMIN' FROM app_users WHERE email='admin@colegio.edu.pe'
ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role)
SELECT id, 'ANALYST' FROM app_users WHERE email='analista@colegio.edu.pe'
ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role)
SELECT id, 'DIRECTOR' FROM app_users WHERE email='director@colegio.edu.pe'
ON CONFLICT DO NOTHING;

INSERT INTO assets (code, name, category, owner, criticality, status, logical_location) VALUES
('SRV-ACA-01','Servidor académico','Servidor','Equipo TI','CRITICAL','ACTIVE','Datacenter / VLAN académica'),
('FW-EDGE-01','Firewall perimetral','Red','Equipo TI','HIGH','ACTIVE','Perímetro de red'),
('WEB-INTRA-01','Portal intranet escolar','Aplicación web','Coordinación académica','HIGH','ACTIVE','Nube controlada')
ON CONFLICT (code) DO NOTHING;

INSERT INTO mitre_techniques (tactic_id, tactic_name, technique_id, technique_name, description, recommendation, active) VALUES
('TA0010','Exfiltration','T1567','Exfiltration Over Web Service','Transferencia no autorizada de información mediante servicios web externos.','Revisar salidas a servicios externos, bloquear destinos no autorizados y validar permisos de cuentas.',true),
('TA0006','Credential Access','T1110','Brute Force','Intentos repetidos de autenticación para obtener acceso no autorizado.','Aplicar MFA, bloqueo temporal, revisión de contraseñas y monitoreo de intentos fallidos.',true),
('TA0009','Collection','T1119','Automated Collection','Recolección automatizada de archivos o datos antes de una posible exfiltración.','Limitar permisos de lectura, activar auditoría de archivos y revisar comportamiento anómalo.',true)
ON CONFLICT DO NOTHING;

INSERT INTO detection_rules (name, event_type, keyword_pattern, severity_suggested, mitre_technique_id, recommendation, active)
SELECT 'Salida inusual a servicio externo', 'NETWORK', 'transferencia inusual|servicio externo|subida masiva|cloud no autorizado', 'CRITICAL', id, recommendation, true
FROM mitre_techniques WHERE technique_id='T1567'
ON CONFLICT DO NOTHING;

INSERT INTO detection_rules (name, event_type, keyword_pattern, severity_suggested, mitre_technique_id, recommendation, active)
SELECT 'Múltiples intentos fallidos', 'AUTH', 'intento fallido|credenciales incorrectas|bloqueo de cuenta|fuerza bruta', 'HIGH', id, recommendation, true
FROM mitre_techniques WHERE technique_id='T1110'
ON CONFLICT DO NOTHING;

INSERT INTO detection_rules (name, event_type, keyword_pattern, severity_suggested, mitre_technique_id, recommendation, active)
SELECT 'Recolección masiva de archivos', 'FILE', 'lectura masiva|descarga interna|compresión de archivos|recolección', 'HIGH', id, recommendation, true
FROM mitre_techniques WHERE technique_id='T1119'
ON CONFLICT DO NOTHING;

INSERT INTO security_events (timestamp, source, username, event_type, description, severity, risk_score, status, asset_id, mitre_technique_id, raw_payload)
SELECT now() - interval '3 hours', 'Firewall perimetral', 'usuario.demo', 'NETWORK', 'Transferencia inusual a servicio externo no autorizado desde el servidor académico.', 'HIGH', 92, 'SUSPICIOUS', a.id, m.id, '{"bytes_out":850000000,"destination":"cloud externo no autorizado"}'
FROM assets a, mitre_techniques m WHERE a.code='SRV-ACA-01' AND m.technique_id='T1567'
ON CONFLICT DO NOTHING;

INSERT INTO alerts (title, severity, risk_score, recommendation, status, event_id, asset_id, mitre_technique_id)
SELECT 'Posible exfiltración por servicio externo', 'CRITICAL', 92, m.recommendation, 'OPEN', e.id, a.id, m.id
FROM security_events e
JOIN assets a ON e.asset_id=a.id
JOIN mitre_techniques m ON e.mitre_technique_id=m.id
WHERE e.description LIKE 'Transferencia inusual%'
ON CONFLICT DO NOTHING;

INSERT INTO incidents (alert_id, title, status, severity, responsible, evidence, actions_taken, observations)
SELECT al.id, 'Revisión de transferencia inusual de datos', 'IN_ANALYSIS', 'CRITICAL', 'Analista de Seguridad', 'Evento simulado generado para validación académica.', 'Se bloqueó destino externo y se revisaron permisos del usuario.', 'Incidente creado para probar trazabilidad con MITRE ATT&CK.'
FROM alerts al WHERE al.title='Posible exfiltración por servicio externo'
ON CONFLICT DO NOTHING;

INSERT INTO security_notifications (recipient_name, recipient, channel, subject, message, severity, status, alert_id, event_id, sent_at)
SELECT 'Administrador TI', 'admin@colegio.edu.pe', 'EMAIL', 'ALERTA CRÍTICA: posible filtración de datos',
       'Se detectó una transferencia inusual hacia un servicio externo no autorizado. Revisar logs, bloquear destino externo y validar permisos del usuario.',
       'CRITICAL', 'SENT', al.id, al.event_id, now() - interval '10 minutes'
FROM alerts al WHERE al.title='Posible exfiltración por servicio externo'
ON CONFLICT DO NOTHING;

-- Datos iniciales para LOGS + Chatbot TI
INSERT INTO ti_chatbot_messages (sender, message, severity, channel)
VALUES ('BOT', 'Chatbot del Administrador TI listo. Pega LOGS del colegio para clasificarlos y generar alertas preventivas si existe riesgo de filtración de datos.', 'MEDIUM', 'CHATBOT')
ON CONFLICT DO NOTHING;
