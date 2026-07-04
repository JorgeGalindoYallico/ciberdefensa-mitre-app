package edu.upc.ciberdefensa.config;

import edu.upc.ciberdefensa.domain.enums.*;
import edu.upc.ciberdefensa.domain.model.*;
import edu.upc.ciberdefensa.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.LocalDateTime;
import java.util.Set;

@Configuration
public class DataInitializer {
    @Bean
    CommandLineRunner seedData(UserRepository userRepository,
                               AssetRepository assetRepository,
                               MitreTechniqueRepository mitreRepository,
                               DetectionRuleRepository ruleRepository,
                               SecurityEventRepository eventRepository,
                               AlertRepository alertRepository,
                               IncidentRepository incidentRepository,
                               FailedAuthLogRepository failedAuthLogRepository,
                               SecurityNotificationRepository notificationRepository,
                               PasswordEncoder passwordEncoder,
                               JdbcTemplate jdbcTemplate) {
        return args -> {
            repairDatabaseConstraints(jdbcTemplate);
            ensureUsers(userRepository, passwordEncoder);
            ensureAssets(assetRepository);
            ensureMitre(mitreRepository);
            ensureRules(ruleRepository, mitreRepository);
            ensureDemoScenario(assetRepository, mitreRepository, eventRepository, alertRepository, incidentRepository, failedAuthLogRepository, notificationRepository);
        };
    }


    private void repairDatabaseConstraints(JdbcTemplate jdbcTemplate) {
        // Compatibilidad con bases existentes. PostgreSQL conserva restricciones CHECK
        // de versiones anteriores aunque se reemplace el ZIP, por eso las reparamos al iniciar.
        try {
            jdbcTemplate.execute("ALTER TABLE user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check");
            jdbcTemplate.execute("ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_check CHECK (role IN ('ADMIN','ANALYST','DIRECTOR','VIEWER'))");
        } catch (Exception ignored) { }

        try {
            jdbcTemplate.execute("ALTER TABLE security_notifications DROP CONSTRAINT IF EXISTS security_notifications_channel_check");
            jdbcTemplate.execute("ALTER TABLE security_notifications ADD CONSTRAINT security_notifications_channel_check CHECK (channel IN ('EMAIL','CORREO','INTERNAL','INTERNA','WHATSAPP','SMS','TELEGRAM'))");
        } catch (Exception ignored) { }

        try {
            jdbcTemplate.execute("ALTER TABLE security_notifications DROP CONSTRAINT IF EXISTS security_notifications_status_check");
            jdbcTemplate.execute("ALTER TABLE security_notifications ADD CONSTRAINT security_notifications_status_check CHECK (status IN ('PENDING','SENT','READ','FAILED'))");
        } catch (Exception ignored) { }

        try {
            jdbcTemplate.execute("ALTER TABLE security_notifications DROP CONSTRAINT IF EXISTS security_notifications_severity_check");
            jdbcTemplate.execute("ALTER TABLE security_notifications ADD CONSTRAINT security_notifications_severity_check CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL'))");
        } catch (Exception ignored) { }

        try {
            jdbcTemplate.execute("ALTER TABLE security_notifications ADD COLUMN IF NOT EXISTS direction VARCHAR(20)");
            jdbcTemplate.execute("UPDATE security_notifications SET direction = 'OUTBOUND' WHERE direction IS NULL OR direction = ''");
            jdbcTemplate.execute("ALTER TABLE security_notifications ALTER COLUMN direction SET DEFAULT 'OUTBOUND'");
        } catch (Exception ignored) { }
    }

    private void ensureUsers(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        // Se actualizan también las contraseñas demo para que, aunque la base ya exista,
        // las credenciales base vuelvan a funcionar al reemplazar el proyecto.
        userRepository.findByEmail("admin@colegio.edu.pe").ifPresentOrElse(user -> {
            user.setName("Administrador TI");
            user.setPassword(passwordEncoder.encode("Admin123*"));
            user.setRoles(Set.of(RoleName.ADMIN));
            userRepository.save(user);
        }, () -> userRepository.save(new AppUser("Administrador TI", "admin@colegio.edu.pe", passwordEncoder.encode("Admin123*"), Set.of(RoleName.ADMIN))));

        userRepository.findByEmail("analista@colegio.edu.pe").ifPresentOrElse(user -> {
            user.setName("Analista de Seguridad");
            user.setPassword(passwordEncoder.encode("Analista123*"));
            user.setRoles(Set.of(RoleName.ANALYST));
            userRepository.save(user);
        }, () -> userRepository.save(new AppUser("Analista de Seguridad", "analista@colegio.edu.pe", passwordEncoder.encode("Analista123*"), Set.of(RoleName.ANALYST))));

        userRepository.findByEmail("director@colegio.edu.pe").ifPresentOrElse(user -> {
            user.setName("Director del Colegio");
            user.setPassword(passwordEncoder.encode("Director123*"));
            user.setRoles(Set.of(RoleName.DIRECTOR));
            userRepository.save(user);
        }, () -> userRepository.save(new AppUser("Director del Colegio", "director@colegio.edu.pe", passwordEncoder.encode("Director123*"), Set.of(RoleName.DIRECTOR))));
    }

    private void ensureAssets(AssetRepository assetRepository) {
        ensureAsset(assetRepository, "SRV-ACA-01", "Servidor académico", "Servidor", "Equipo TI", AssetCriticality.CRITICAL, "Datacenter / VLAN académica");
        ensureAsset(assetRepository, "FW-EDGE-01", "Firewall perimetral", "Firewall", "Equipo TI", AssetCriticality.HIGH, "Perímetro de red");
        ensureAsset(assetRepository, "WEB-INTRA-01", "Portal intranet escolar", "Aplicación web", "Coordinación académica", AssetCriticality.HIGH, "Nube controlada");
        ensureAsset(assetRepository, "DB-ESC-01", "Base de datos escolar", "Base de datos", "Equipo TI", AssetCriticality.CRITICAL, "Datacenter / VLAN administrativa");
        ensureAsset(assetRepository, "MAIL-EDU-01", "Correo institucional", "Correo institucional", "Equipo TI", AssetCriticality.MEDIUM, "Microsoft 365 / dominio colegio");
    }

    private void ensureMitre(MitreTechniqueRepository mitreRepository) {
        ensureTechnique(mitreRepository, "TA0010", "Exfiltration", "T1567", "Exfiltration Over Web Service", "Transferencia no autorizada de información mediante servicios web externos.", "Revisar salidas a servicios externos, bloquear destinos no autorizados y validar permisos de cuentas.");
        ensureTechnique(mitreRepository, "TA0006", "Credential Access", "T1110", "Brute Force", "Intentos repetidos de autenticación para obtener acceso no autorizado.", "Aplicar MFA, bloqueo temporal, revisión de contraseñas y monitoreo de intentos fallidos.");
        ensureTechnique(mitreRepository, "TA0009", "Collection", "T1119", "Automated Collection", "Recolección automatizada de archivos o datos antes de una posible exfiltración.", "Limitar permisos de lectura, activar auditoría de archivos y revisar comportamiento anómalo.");
        ensureTechnique(mitreRepository, "TA0011", "Command and Control", "T1102", "Web Service", "Uso de servicios web para comunicación o salida de datos no autorizada.", "Inspeccionar dominios externos, bloquear destinos sospechosos y revisar reglas de firewall.");
    }

    private void ensureRules(DetectionRuleRepository ruleRepository, MitreTechniqueRepository mitreRepository) {
        if (ruleRepository.count() > 0) return;
        ruleRepository.save(rule("Salida inusual a servicio externo", "NETWORK", "transferencia inusual|servicio externo|subida masiva|cloud no autorizado", Severity.CRITICAL, mitreRepository.findByTechniqueId("T1567").orElseThrow()));
        ruleRepository.save(rule("Múltiples intentos fallidos", "AUTH", "intento fallido|credenciales incorrectas|bloqueo de cuenta|fuerza bruta", Severity.HIGH, mitreRepository.findByTechniqueId("T1110").orElseThrow()));
        ruleRepository.save(rule("Recolección masiva de archivos", "FILE", "lectura masiva|descarga interna|compresión de archivos|recolección", Severity.HIGH, mitreRepository.findByTechniqueId("T1119").orElseThrow()));
        ruleRepository.save(rule("Uso anómalo de servicio web", "WEB", "servicio web externo|endpoint sospechoso|token anómalo", Severity.HIGH, mitreRepository.findByTechniqueId("T1102").orElseThrow()));
    }

    private void ensureDemoScenario(AssetRepository assetRepository,
                                    MitreTechniqueRepository mitreRepository,
                                    SecurityEventRepository eventRepository,
                                    AlertRepository alertRepository,
                                    IncidentRepository incidentRepository,
                                    FailedAuthLogRepository failedAuthLogRepository,
                                    SecurityNotificationRepository notificationRepository) {
        if (eventRepository.count() < 6) {
            Asset srv = assetRepository.findByCode("SRV-ACA-01").orElseThrow();
            Asset fw = assetRepository.findByCode("FW-EDGE-01").orElseThrow();
            Asset web = assetRepository.findByCode("WEB-INTRA-01").orElseThrow();
            Asset db = assetRepository.findByCode("DB-ESC-01").orElseThrow();
            MitreTechnique exfil = mitreRepository.findByTechniqueId("T1567").orElseThrow();
            MitreTechnique brute = mitreRepository.findByTechniqueId("T1110").orElseThrow();
            MitreTechnique collect = mitreRepository.findByTechniqueId("T1119").orElseThrow();
            SecurityEvent e1 = eventRepository.save(event(LocalDateTime.now().minusHours(3), "NETWORK", "Firewall perimetral", "usuario.demo", "Transferencia inusual a servicio externo no autorizado desde el servidor académico.", "Destino: cloud no autorizado; volumen: 850 MB", Severity.CRITICAL, 96, EventStatus.SUSPICIOUS, fw, exfil));
            SecurityEvent e2 = eventRepository.save(event(LocalDateTime.now().minusHours(2), "AUTH", "Portal intranet escolar", "cuenta.sospechosa", "Múltiples intentos fallidos de autenticación sobre una cuenta institucional.", "15 intentos en 10 minutos desde IP no habitual", Severity.HIGH, 82, EventStatus.SUSPICIOUS, web, brute));
            SecurityEvent e3 = eventRepository.save(event(LocalDateTime.now().minusMinutes(95), "FILE", "Servidor académico", "usuario.demo", "Lectura masiva y compresión de archivos académicos antes de posible exfiltración.", "250 archivos comprimidos en carpeta temporal", Severity.HIGH, 88, EventStatus.SUSPICIOUS, srv, collect));
            SecurityEvent e4 = eventRepository.save(event(LocalDateTime.now().minusMinutes(70), "DATABASE", "Base de datos escolar", "admin.ti", "Consulta administrativa normal de respaldo programado.", "Backup programado de prueba", Severity.LOW, 25, EventStatus.PENDING, db, null));
            SecurityEvent e5 = eventRepository.save(event(LocalDateTime.now().minusMinutes(45), "WEB", "Portal intranet escolar", "docente.prueba", "Acceso normal a módulo académico con sesión válida.", "Navegación regular", Severity.LOW, 20, EventStatus.PENDING, web, null));
            SecurityEvent e6 = eventRepository.save(event(LocalDateTime.now().minusMinutes(22), "NETWORK", "Firewall perimetral", "usuario.demo", "Nuevo intento de transferencia inusual a servicio externo no autorizado.", "Destino externo repetido; volumen: 300 MB", Severity.HIGH, 92, EventStatus.SUSPICIOUS, fw, exfil));

            Alert a1 = alertRepository.save(alert("Posible exfiltración por servicio externo", Severity.CRITICAL, 96, e1, fw, exfil));
            Alert a2 = alertRepository.save(alert("Fuerza bruta sobre portal intranet", Severity.HIGH, 82, e2, web, brute));
            Alert a3 = alertRepository.save(alert("Recolección masiva de archivos académicos", Severity.HIGH, 88, e3, srv, collect));
            Alert a4 = alertRepository.save(alert("Transferencia externa repetida", Severity.HIGH, 92, e6, fw, exfil));

            if (notificationRepository.count() < 4) {
                notificationRepository.save(notification("Joao Adriano Bernabe Hidalgo", "whatsapp:+51998365520", NotificationChannel.WHATSAPP, NotificationStatus.SENT, "ALERTA CRÍTICA: posible filtración de datos", "Se detectó una transferencia inusual hacia un servicio externo no autorizado. Revisar logs, bloquear destino externo y validar permisos del usuario.", Severity.CRITICAL, a1, e1));
                notificationRepository.save(notification("Jorge Matías Galindo Yallico", "whatsapp:+51975957246", NotificationChannel.WHATSAPP, NotificationStatus.PENDING, "Riesgo alto: fuerza bruta sobre portal intranet", "Se detectaron múltiples intentos fallidos de autenticación. Aplicar bloqueo temporal y revisar actividad de la cuenta.", Severity.HIGH, a2, e2));
                notificationRepository.save(notification("Joao Adriano Bernabe Hidalgo", "whatsapp:+51998365520", NotificationChannel.WHATSAPP, NotificationStatus.SENT, "Riesgo alto: recolección masiva de archivos", "Se detectó lectura masiva y compresión de archivos académicos. Revisar permisos de carpetas y actividad del usuario.", Severity.HIGH, a3, e3));
                notificationRepository.save(notification("Joao Adriano Bernabe Hidalgo", "whatsapp:+51998365520", NotificationChannel.WHATSAPP, NotificationStatus.READ, "Resumen preventivo de ciberdefensa", "El sistema registró alertas preventivas y recomienda revisar el reporte de incidentes para evitar filtración de datos.", Severity.MEDIUM, a4, e6));
            }

            if (incidentRepository.count() < 3) {
                Incident inc1 = incident("Revisión de transferencia inusual de datos", a1, Severity.CRITICAL, IncidentStatus.IN_ANALYSIS, "Analista de Seguridad", "Evento simulado generado para validación académica.", "Se bloqueó destino externo y se revisaron permisos del usuario.");
                Incident inc2 = incident("Seguimiento de recolección masiva de archivos", a3, Severity.HIGH, IncidentStatus.OPEN, "Equipo TI", "Compresión de archivos detectada en servidor académico.", "Se inició revisión de logs y permisos de carpeta compartida.");
                incidentRepository.save(inc1); incidentRepository.save(inc2);
            }
        }

        if (failedAuthLogRepository.count() < 3) {
            failedAuthLogRepository.save(authLog("cuenta.sospechosa@colegio.edu.pe", "192.168.1.45", "WEB_APP", "Contraseña incorrecta"));
            failedAuthLogRepository.save(authLog("admin@colegio.edu.pe", "192.168.1.78", "WEB_APP", "Intento con credencial inválida"));
            failedAuthLogRepository.save(authLog("usuario.noexiste@colegio.edu.pe", "10.10.2.18", "WEB_APP", "Usuario no registrado"));
        }
    }

    private void ensureAsset(AssetRepository repo, String code, String name, String category, String owner, AssetCriticality criticality, String location) {
        repo.findByCode(code).orElseGet(() -> repo.save(asset(code, name, category, owner, criticality, location)));
    }

    private void ensureTechnique(MitreTechniqueRepository repo, String tacticId, String tacticName, String techniqueId, String techniqueName, String description, String recommendation) {
        repo.findByTechniqueId(techniqueId).orElseGet(() -> repo.save(technique(tacticId, tacticName, techniqueId, techniqueName, description, recommendation)));
    }

    private Asset asset(String code, String name, String category, String owner, AssetCriticality criticality, String location) {
        Asset asset = new Asset();
        asset.setCode(code); asset.setName(name); asset.setCategory(category); asset.setOwner(owner); asset.setCriticality(criticality); asset.setStatus(AssetStatus.ACTIVE); asset.setLogicalLocation(location);
        return asset;
    }

    private MitreTechnique technique(String tacticId, String tacticName, String techniqueId, String techniqueName, String description, String recommendation) {
        MitreTechnique t = new MitreTechnique();
        t.setTacticId(tacticId); t.setTacticName(tacticName); t.setTechniqueId(techniqueId); t.setTechniqueName(techniqueName); t.setDescription(description); t.setRecommendation(recommendation);
        return t;
    }

    private DetectionRule rule(String name, String eventType, String pattern, Severity severity, MitreTechnique technique) {
        DetectionRule rule = new DetectionRule();
        rule.setName(name); rule.setEventType(eventType); rule.setKeywordPattern(pattern); rule.setSeveritySuggested(severity); rule.setMitreTechnique(technique); rule.setRecommendation(technique.getRecommendation());
        return rule;
    }

    private SecurityEvent event(LocalDateTime timestamp, String type, String source, String username, String description, String payload, Severity severity, int risk, EventStatus status, Asset asset, MitreTechnique mitre) {
        SecurityEvent e = new SecurityEvent();
        e.setTimestamp(timestamp); e.setEventType(type); e.setSource(source); e.setUsername(username); e.setDescription(description); e.setRawPayload(payload); e.setSeverity(severity); e.setRiskScore(risk); e.setStatus(status); e.setAsset(asset); e.setMitreTechnique(mitre);
        return e;
    }

    private Alert alert(String title, Severity severity, int risk, SecurityEvent event, Asset asset, MitreTechnique mitre) {
        Alert a = new Alert();
        a.setTitle(title); a.setSeverity(severity); a.setRiskScore(risk); a.setEvent(event); a.setAsset(asset); a.setMitreTechnique(mitre);
        a.setRecommendation(mitre != null ? mitre.getRecommendation() : "Revisar el evento, validar el activo afectado y documentar la acción realizada.");
        return a;
    }

    private Incident incident(String title, Alert alert, Severity severity, IncidentStatus status, String responsible, String evidence, String actions) {
        Incident i = new Incident();
        i.setTitle(title); i.setAlert(alert); i.setSeverity(severity); i.setStatus(status); i.setResponsible(responsible); i.setEvidence(evidence); i.setActionsTaken(actions); i.setObservations("Incidente generado con datos simulados para OE3.");
        return i;
    }

    private SecurityNotification notification(String recipientName, String recipient, NotificationChannel channel, NotificationStatus status, String subject, String message, Severity severity, Alert alert, SecurityEvent event) {
        SecurityNotification notification = new SecurityNotification();
        notification.setRecipientName(recipientName);
        notification.setRecipient(recipient);
        notification.setChannel(channel);
        notification.setStatus(status);
        notification.setSubject(subject);
        notification.setMessage(message);
        notification.setSeverity(severity);
        notification.setAlert(alert);
        notification.setEvent(event);
        notification.setCreatedAt(LocalDateTime.now().minusMinutes(12));
        if (status == NotificationStatus.SENT || status == NotificationStatus.READ) {
            notification.setSentAt(LocalDateTime.now().minusMinutes(11));
        }
        return notification;
    }

    private FailedAuthLog authLog(String email, String ip, String source, String reason) {
        FailedAuthLog log = new FailedAuthLog();
        log.setEmail(email); log.setIpAddress(ip); log.setSource(source); log.setReason(reason); log.setUserAgent("Chrome / Windows - simulación académica");
        log.setAttemptedAt(LocalDateTime.now().minusMinutes(20));
        return log;
    }
}
