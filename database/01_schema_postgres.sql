-- Base de datos: ciberdefensa_mitre
-- Script de estructura para PostgreSQL

CREATE TABLE IF NOT EXISTS app_users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    role VARCHAR(30) NOT NULL,
    PRIMARY KEY (user_id, role)
);

CREATE TABLE IF NOT EXISTS assets (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(140) NOT NULL,
    category VARCHAR(80),
    owner VARCHAR(120),
    criticality VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    logical_location VARCHAR(160),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mitre_techniques (
    id BIGSERIAL PRIMARY KEY,
    tactic_id VARCHAR(30) NOT NULL,
    tactic_name VARCHAR(120) NOT NULL,
    technique_id VARCHAR(30) NOT NULL,
    technique_name VARCHAR(180) NOT NULL,
    description VARCHAR(800),
    recommendation VARCHAR(1200),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS detection_rules (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    event_type VARCHAR(80),
    keyword_pattern VARCHAR(220) NOT NULL,
    severity_suggested VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    mitre_technique_id BIGINT REFERENCES mitre_techniques(id),
    recommendation VARCHAR(900),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS security_events (
    id BIGSERIAL PRIMARY KEY,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    source VARCHAR(120),
    username VARCHAR(120),
    event_type VARCHAR(80) NOT NULL,
    description VARCHAR(1200) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    risk_score INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    asset_id BIGINT REFERENCES assets(id),
    mitre_technique_id BIGINT REFERENCES mitre_techniques(id),
    raw_payload VARCHAR(4000),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alerts (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    risk_score INT NOT NULL,
    recommendation VARCHAR(1200),
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    event_id BIGINT REFERENCES security_events(id),
    asset_id BIGINT REFERENCES assets(id),
    mitre_technique_id BIGINT REFERENCES mitre_techniques(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS incidents (
    id BIGSERIAL PRIMARY KEY,
    alert_id BIGINT REFERENCES alerts(id),
    title VARCHAR(180) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    responsible VARCHAR(120),
    evidence VARCHAR(1000),
    actions_taken VARCHAR(1200),
    observations VARCHAR(1200),
    opened_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS failed_auth_logs (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(160),
    ip_address VARCHAR(80),
    user_agent VARCHAR(300),
    reason VARCHAR(300),
    source VARCHAR(80) DEFAULT 'WEB_APP',
    attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users(email);
CREATE INDEX IF NOT EXISTS idx_assets_code ON assets(code);
CREATE INDEX IF NOT EXISTS idx_assets_criticality ON assets(criticality);
CREATE INDEX IF NOT EXISTS idx_mitre_technique_id ON mitre_techniques(technique_id);
CREATE INDEX IF NOT EXISTS idx_rules_active ON detection_rules(active);
CREATE INDEX IF NOT EXISTS idx_events_timestamp ON security_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_events_severity ON security_events(severity);
CREATE INDEX IF NOT EXISTS idx_events_event_type ON security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_status ON security_events(status);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_opened_at ON incidents(opened_at);
CREATE INDEX IF NOT EXISTS idx_failed_auth_email ON failed_auth_logs(email);
CREATE INDEX IF NOT EXISTS idx_failed_auth_attempted_at ON failed_auth_logs(attempted_at);

CREATE TABLE IF NOT EXISTS security_notifications (
    id BIGSERIAL PRIMARY KEY,
    recipient_name VARCHAR(120),
    recipient VARCHAR(180) NOT NULL,
    channel VARCHAR(30) NOT NULL DEFAULT 'EMAIL',
    subject VARCHAR(180) NOT NULL,
    message VARCHAR(1800) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    direction VARCHAR(20) NOT NULL DEFAULT 'OUTBOUND',
    alert_id BIGINT REFERENCES alerts(id),
    event_id BIGINT REFERENCES security_events(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_status ON security_notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_channel ON security_notifications(channel);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON security_notifications(created_at);

-- Módulo nuevo: LOGS del colegio y chatbot del Administrador TI
CREATE TABLE IF NOT EXISTS raw_security_logs (
    id BIGSERIAL PRIMARY KEY,
    source_system VARCHAR(120),
    host_name VARCHAR(120),
    raw_line VARCHAR(4000) NOT NULL,
    normalized_message VARCHAR(1400),
    event_type VARCHAR(80),
    username VARCHAR(120),
    ip_address VARCHAR(80),
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    created_event_id BIGINT REFERENCES security_events(id),
    ingested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ti_chatbot_messages (
    id BIGSERIAL PRIMARY KEY,
    sender VARCHAR(30) NOT NULL DEFAULT 'BOT',
    message VARCHAR(2200) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    channel VARCHAR(40) NOT NULL DEFAULT 'INTERNAL',
    event_id BIGINT REFERENCES security_events(id),
    raw_log_id BIGINT REFERENCES raw_security_logs(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_raw_logs_ingested_at ON raw_security_logs(ingested_at);
CREATE INDEX IF NOT EXISTS idx_raw_logs_severity ON raw_security_logs(severity);
CREATE INDEX IF NOT EXISTS idx_raw_logs_source_system ON raw_security_logs(source_system);
CREATE INDEX IF NOT EXISTS idx_chatbot_created_at ON ti_chatbot_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_chatbot_severity ON ti_chatbot_messages(severity);
