package edu.upc.ciberdefensa.service;

import edu.upc.ciberdefensa.domain.enums.EventStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.FailedAuthLog;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import edu.upc.ciberdefensa.repository.FailedAuthLogRepository;
import edu.upc.ciberdefensa.repository.SecurityEventRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class CorrelationService {
    private final SecurityEventRepository eventRepository;
    private final FailedAuthLogRepository failedAuthLogRepository;

    public CorrelationService(SecurityEventRepository eventRepository, FailedAuthLogRepository failedAuthLogRepository) {
        this.eventRepository = eventRepository;
        this.failedAuthLogRepository = failedAuthLogRepository;
    }

    public Map<String, Object> summary() {
        List<SecurityEvent> events = eventRepository.findAll(Sort.by(Sort.Direction.DESC, "timestamp"));
        List<FailedAuthLog> failedLogs = failedAuthLogRepository.findAll(Sort.by(Sort.Direction.DESC, "attemptedAt"));
        List<Map<String, Object>> chains = detectChains(events, failedLogs);

        if (chains.isEmpty()) {
            chains = demoChains();
        }

        int max = chains.stream().mapToInt(chain -> (Integer) chain.get("score")).max().orElse(0);
        long critical = chains.stream().filter(chain -> "Crítico".equals(chain.get("level"))).count();
        long high = chains.stream().filter(chain -> "Alto".equals(chain.get("level"))).count();
        long totalSteps = chains.stream().mapToLong(chain -> ((List<?>) chain.get("steps")).size()).sum();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("module", "Motor de Correlación Preventiva de Exfiltración Escolar");
        response.put("innovation", "Relaciona intentos fallidos, accesos válidos sospechosos, recolección de archivos y transferencia externa para identificar cadenas de exfiltración antes de que se concrete una fuga de datos.");
        response.put("maxScore", max);
        response.put("criticalChains", critical);
        response.put("highChains", high);
        response.put("totalChains", chains.size());
        response.put("totalSteps", totalSteps);
        response.put("chains", chains);
        return response;
    }

    @Transactional
    public Map<String, Object> createDemoChain() {
        String user = "coordinador.academico@colegio.edu.pe";
        String ip = "190.12.44.8";
        String agent = "Chrome / Windows 10 - simulación académica";

        for (int i = 1; i <= 5; i++) {
            FailedAuthLog log = new FailedAuthLog();
            log.setEmail(user);
            log.setIpAddress(ip);
            log.setUserAgent(agent);
            log.setSource("WEB_APP");
            log.setReason("Contraseña incorrecta repetida. Intento " + i + " de posible fuerza bruta");
            log.setAttemptedAt(LocalDateTime.now().minusMinutes(28 - i));
            failedAuthLogRepository.save(log);
        }

        SecurityEvent access = new SecurityEvent();
        access.setTimestamp(LocalDateTime.now().minusMinutes(18));
        access.setEventType("AUTH");
        access.setSource("VPN institucional");
        access.setUsername(user);
        access.setSeverity(Severity.HIGH);
        access.setRiskScore(78);
        access.setStatus(EventStatus.SUSPICIOUS);
        access.setDescription("Acceso válido desde una IP no habitual después de múltiples intentos fallidos. Puede indicar uso de credenciales comprometidas.");
        eventRepository.save(access);

        SecurityEvent collection = new SecurityEvent();
        collection.setTimestamp(LocalDateTime.now().minusMinutes(11));
        collection.setEventType("FILE");
        collection.setSource("Servidor académico");
        collection.setUsername(user);
        collection.setSeverity(Severity.HIGH);
        collection.setRiskScore(86);
        collection.setStatus(EventStatus.SUSPICIOUS);
        collection.setDescription("Lectura masiva y descarga de reportes académicos con datos sensibles de estudiantes en un horario no habitual.");
        eventRepository.save(collection);

        SecurityEvent exfiltration = new SecurityEvent();
        exfiltration.setTimestamp(LocalDateTime.now().minusMinutes(4));
        exfiltration.setEventType("NETWORK");
        exfiltration.setSource("Firewall perimetral");
        exfiltration.setUsername(user);
        exfiltration.setSeverity(Severity.CRITICAL);
        exfiltration.setRiskScore(96);
        exfiltration.setStatus(EventStatus.SUSPICIOUS);
        exfiltration.setDescription("Transferencia inusual de archivos con datos de estudiantes hacia un servicio externo no autorizado. Coincide con posible exfiltración de información.");
        eventRepository.save(exfiltration);

        return summary();
    }

    private List<Map<String, Object>> detectChains(List<SecurityEvent> events, List<FailedAuthLog> failedLogs) {
        Map<String, ActorEvidence> evidenceByActor = new LinkedHashMap<>();

        for (FailedAuthLog log : failedLogs) {
            String key = actorKey(log.getEmail());
            if (key.isBlank()) continue;
            evidenceByActor.computeIfAbsent(key, ActorEvidence::new).failedLogs.add(log);
        }

        for (SecurityEvent event : events) {
            String key = actorKey(event.getUsername());
            if (key.isBlank()) continue;
            ActorEvidence evidence = evidenceByActor.computeIfAbsent(key, ActorEvidence::new);
            if (isValidAccess(event)) evidence.validAccessEvents.add(event);
            if (isCollection(event)) evidence.collectionEvents.add(event);
            if (isExfiltration(event)) evidence.exfiltrationEvents.add(event);
            if (isSensitiveData(event)) evidence.sensitiveEvents.add(event);
        }

        List<Map<String, Object>> chains = new ArrayList<>();
        for (ActorEvidence evidence : evidenceByActor.values()) {
            Map<String, Object> chain = toChain(evidence);
            if (chain != null) chains.add(chain);
        }
        chains.sort((a, b) -> Integer.compare((Integer) b.get("score"), (Integer) a.get("score")));
        return chains.stream().limit(20).toList();
    }

    private Map<String, Object> toChain(ActorEvidence evidence) {
        List<Map<String, Object>> steps = new ArrayList<>();
        int score = 0;
        LocalDateTime lastSeen = null;

        if (!evidence.failedLogs.isEmpty()) {
            FailedAuthLog log = evidence.failedLogs.get(0);
            int attempts = evidence.failedLogs.size();
            int points = attempts >= 5 ? 22 : attempts >= 3 ? 18 : 12;
            score += points;
            lastSeen = newer(lastSeen, log.getAttemptedAt());
            steps.add(step(1, "Intentos fallidos repetidos", "T1110", "Brute Force", points,
                    "Se detectaron " + attempts + " accesos fallidos del usuario desde la IP " + safe(log.getIpAddress(), "no identificada") + ".",
                    log.getAttemptedAt()));
        }

        if (!evidence.validAccessEvents.isEmpty()) {
            SecurityEvent event = evidence.validAccessEvents.get(0);
            score += 20;
            lastSeen = newer(lastSeen, event.getTimestamp());
            steps.add(step(2, "Acceso válido sospechoso", "T1078", "Valid Accounts", 20,
                    "Después de fallos o desde un origen no habitual se observa uso de cuenta válida.", event.getTimestamp()));
        }

        if (!evidence.collectionEvents.isEmpty()) {
            SecurityEvent event = evidence.collectionEvents.get(0);
            score += 25;
            lastSeen = newer(lastSeen, event.getTimestamp());
            steps.add(step(3, "Recolección o lectura masiva", "T1119", "Automated Collection", 25,
                    "El usuario realizó lectura masiva, descarga o recolección de documentos académicos.", event.getTimestamp()));
        }

        if (!evidence.exfiltrationEvents.isEmpty()) {
            SecurityEvent event = evidence.exfiltrationEvents.get(0);
            score += 32;
            lastSeen = newer(lastSeen, event.getTimestamp());
            steps.add(step(4, "Transferencia externa sospechosa", "T1567", "Exfiltration Over Web Service", 32,
                    "Se detecta salida de información hacia servicio externo o canal no autorizado.", event.getTimestamp()));
        }

        if (steps.size() < 2) {
            return null;
        }

        if (!evidence.sensitiveEvents.isEmpty()) score += 8;
        if (steps.size() >= 3) score += 8;
        if (steps.size() == 4) score += 10;
        score = Math.min(100, score);

        String level = level(score);
        Map<String, Object> chain = new LinkedHashMap<>();
        chain.put("id", "CPE-2026-" + String.format("%04d", Math.abs(evidence.actor.hashCode()) % 10000));
        chain.put("title", "Cadena preventiva de exfiltración detectada");
        chain.put("actor", evidence.actor);
        chain.put("user", displayUser(evidence.actor));
        chain.put("score", score);
        chain.put("level", level);
        chain.put("steps", steps);
        chain.put("lastSeen", lastSeen != null ? lastSeen.toString() : LocalDateTime.now().toString());
        chain.put("dataAtRisk", dataAtRisk(evidence));
        chain.put("status", score >= 85 ? "Atención inmediata" : "Seguimiento preventivo");
        chain.put("explanation", "El motor encontró una secuencia de eventos que no deberían evaluarse de forma aislada. La combinación de fallos de autenticación, uso de cuenta válida, recolección y posible salida externa aumenta la probabilidad de exfiltración.");
        chain.put("recommendation", recommendationFor(score, steps.size()));
        chain.put("directorSummary", "Se identificó una posible cadena de riesgo que puede comprometer datos académicos del colegio. El equipo de TI debe validar credenciales, permisos y conexiones externas asociadas al usuario " + displayUser(evidence.actor) + ".");
        return chain;
    }

    private Map<String, Object> step(int order, String name, String mitre, String technique, int points, String description, LocalDateTime timestamp) {
        Map<String, Object> step = new LinkedHashMap<>();
        step.put("order", order);
        step.put("name", name);
        step.put("mitre", mitre);
        step.put("technique", technique);
        step.put("points", points);
        step.put("description", description);
        step.put("timestamp", timestamp != null ? timestamp.toString() : LocalDateTime.now().toString());
        return step;
    }

    private boolean isValidAccess(SecurityEvent event) {
        String text = normalized(event.getEventType() + " " + event.getDescription() + " " + event.getSource());
        return containsAny(text, "auth", "acceso valido", "cuenta valida", "credenciales", "login exitoso", "vpn institucional", "ip no habitual");
    }

    private boolean isCollection(SecurityEvent event) {
        String text = normalized(event.getEventType() + " " + event.getDescription() + " " + event.getSource());
        return containsAny(text, "file", "lectura masiva", "recoleccion", "descarga masiva", "documentos", "archivos", "reportes academicos", "compresion");
    }

    private boolean isExfiltration(SecurityEvent event) {
        String text = normalized(event.getEventType() + " " + event.getDescription() + " " + event.getSource());
        return containsAny(text, "network", "web", "transferencia", "servicio externo", "externo no autorizado", "exfiltracion", "filtracion", "salida", "repositorio externo", "nube");
    }

    private boolean isSensitiveData(SecurityEvent event) {
        String text = normalized(event.getDescription() + " " + event.getRawPayload() + " " + event.getEventType());
        return containsAny(text, "estudiantes", "alumnos", "notas", "academico", "academica", "dni", "apoderados", "credenciales", "reportes");
    }

    private String dataAtRisk(ActorEvidence evidence) {
        String text = normalized(String.join(" ", evidence.sensitiveEvents.stream().map(SecurityEvent::getDescription).toList()));
        if (containsAny(text, "credenciales", "password", "contrasena")) return "Credenciales institucionales";
        if (containsAny(text, "notas", "calificaciones")) return "Notas y reportes académicos";
        if (containsAny(text, "estudiantes", "alumnos", "dni", "apoderados")) return "Datos de estudiantes";
        return "Información académica sensible";
    }

    private String recommendationFor(int score, int steps) {
        if (score >= 85 || steps >= 4) {
            return "Bloquear sesión activa, forzar cambio de contraseña, revisar permisos, detener conexiones externas y generar reporte ejecutivo para Dirección.";
        }
        if (score >= 65) {
            return "Validar identidad del usuario, aplicar MFA, revisar actividad del servidor académico y monitorear conexiones externas.";
        }
        return "Mantener seguimiento, documentar evidencia y revisar si el patrón se repite en las próximas horas.";
    }

    private String level(int score) {
        if (score >= 85) return "Crítico";
        if (score >= 65) return "Alto";
        if (score >= 40) return "Medio";
        return "Bajo";
    }

    private LocalDateTime newer(LocalDateTime current, LocalDateTime candidate) {
        if (candidate == null) return current;
        if (current == null || candidate.isAfter(current)) return candidate;
        return current;
    }

    private String actorKey(String value) {
        if (value == null) return "";
        String normalized = normalized(value.trim());
        if (normalized.contains("@")) normalized = normalized.substring(0, normalized.indexOf('@'));
        normalized = normalized.replaceAll("[^a-z0-9._-]", "");
        return normalized;
    }

    private String displayUser(String actor) {
        if (actor == null || actor.isBlank()) return "usuario no identificado";
        if (actor.contains("@")) return actor;
        return actor + "@colegio.edu.pe";
    }

    private boolean containsAny(String text, String... values) {
        for (String value : values) {
            if (text.contains(value)) return true;
        }
        return false;
    }

    private String normalized(String raw) {
        String value = raw == null ? "" : raw.toLowerCase(Locale.ROOT);
        return Normalizer.normalize(value, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }

    private String safe(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private List<Map<String, Object>> demoChains() {
        Map<String, Object> chain = new LinkedHashMap<>();
        chain.put("id", "CPE-2026-DEMO");
        chain.put("title", "Cadena preventiva de exfiltración detectada");
        chain.put("actor", "coordinador.academico");
        chain.put("user", "coordinador.academico@colegio.edu.pe");
        chain.put("score", 96);
        chain.put("level", "Crítico");
        chain.put("lastSeen", LocalDateTime.now().toString());
        chain.put("dataAtRisk", "Datos de estudiantes y reportes académicos");
        chain.put("status", "Atención inmediata");
        chain.put("explanation", "Caso demostrativo: el motor une eventos previos que, por separado, podrían parecer normales, pero en conjunto forman una posible cadena de exfiltración.");
        chain.put("recommendation", "Bloquear sesión, cambiar contraseña, revisar permisos y detener conexiones externas sospechosas.");
        chain.put("directorSummary", "Se detectó una cadena de riesgo que puede comprometer reportes académicos. Dirección debe solicitar seguimiento inmediato al Administrador TI.");
        chain.put("steps", List.of(
                step(1, "Intentos fallidos repetidos", "T1110", "Brute Force", 22, "Múltiples intentos fallidos contra una cuenta académica.", LocalDateTime.now().minusMinutes(30)),
                step(2, "Acceso válido sospechoso", "T1078", "Valid Accounts", 20, "La misma cuenta accede desde una ubicación no habitual.", LocalDateTime.now().minusMinutes(20)),
                step(3, "Recolección o lectura masiva", "T1119", "Automated Collection", 25, "Lectura masiva de reportes académicos.", LocalDateTime.now().minusMinutes(12)),
                step(4, "Transferencia externa sospechosa", "T1567", "Exfiltration Over Web Service", 32, "Salida hacia un servicio externo no autorizado.", LocalDateTime.now().minusMinutes(5))
        ));
        return List.of(chain);
    }

    private static class ActorEvidence {
        private final String actor;
        private final List<FailedAuthLog> failedLogs = new ArrayList<>();
        private final List<SecurityEvent> validAccessEvents = new ArrayList<>();
        private final List<SecurityEvent> collectionEvents = new ArrayList<>();
        private final List<SecurityEvent> exfiltrationEvents = new ArrayList<>();
        private final List<SecurityEvent> sensitiveEvents = new ArrayList<>();

        private ActorEvidence(String actor) {
            this.actor = actor;
        }
    }
}
