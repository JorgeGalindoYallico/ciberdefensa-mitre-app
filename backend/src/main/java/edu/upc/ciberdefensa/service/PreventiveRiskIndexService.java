package edu.upc.ciberdefensa.service;

import edu.upc.ciberdefensa.domain.enums.AssetCriticality;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.Asset;
import edu.upc.ciberdefensa.domain.model.MitreTechnique;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import edu.upc.ciberdefensa.repository.SecurityEventRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class PreventiveRiskIndexService {
    private final SecurityEventRepository eventRepository;

    public PreventiveRiskIndexService(SecurityEventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    public Map<String, Object> summary() {
        List<SecurityEvent> events = eventRepository.findAll(Sort.by(Sort.Direction.DESC, "timestamp"));
        List<Map<String, Object>> items = events.stream()
                .filter(this::isPreventiveRiskCandidate)
                .map(this::toRiskItem)
                .sorted((a, b) -> Integer.compare((Integer) b.get("score"), (Integer) a.get("score")))
                .limit(50)
                .toList();

        if (items.isEmpty()) {
            items = demoItems();
        }

        int max = items.stream().mapToInt(item -> (Integer) item.get("score")).max().orElse(0);
        Map<String, Long> traffic = new LinkedHashMap<>();
        traffic.put("Crítico", items.stream().filter(i -> "Crítico".equals(i.get("level"))).count());
        traffic.put("Alto", items.stream().filter(i -> "Alto".equals(i.get("level"))).count());
        traffic.put("Medio", items.stream().filter(i -> "Medio".equals(i.get("level"))).count());
        traffic.put("Bajo", items.stream().filter(i -> "Bajo".equals(i.get("level"))).count());

        long sensitiveDataCount = items.stream().map(i -> String.valueOf(i.get("data"))).distinct().count();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("module", "Índice Preventivo de Filtración Escolar");
        response.put("description", "Calcula un puntaje preventivo para priorizar eventos con mayor probabilidad de derivar en filtración de datos.");
        response.put("formula", "IPFE = Severidad + Criticidad del activo + Sensibilidad del dato + Técnica MITRE + Frecuencia");
        response.put("maxScore", max);
        response.put("prioritizedEvents", items.size());
        response.put("sensitiveDataCount", sensitiveDataCount);
        response.put("suggestedActions", items.size());
        response.put("traffic", traffic);
        response.put("scale", List.of(
                Map.of("range", "0-39", "level", "Bajo"),
                Map.of("range", "40-69", "level", "Medio"),
                Map.of("range", "70-90", "level", "Alto"),
                Map.of("range", "91-100", "level", "Crítico")
        ));
        response.put("riskItems", items);
        return response;
    }

    private boolean isPreventiveRiskCandidate(SecurityEvent event) {
        String text = normalized(event.getDescription() + " " + event.getRawPayload() + " " + event.getEventType() + " " + event.getSource());
        boolean exfilKeywords = containsAny(text,
                "exfiltracion", "filtracion", "fuga", "salida", "transferencia", "servicio externo", "externo",
                "lectura masiva", "consulta masiva", "recoleccion", "descarga masiva", "datos sensibles",
                "estudiantes", "notas", "credenciales", "archivo", "archivos", "base de datos", "repositorio");
        boolean highSeverity = event.getSeverity() == Severity.HIGH || event.getSeverity() == Severity.CRITICAL;
        boolean mitreExfil = event.getMitreTechnique() != null && containsAny(normalized(event.getMitreTechnique().getTacticName() + " " + event.getMitreTechnique().getTechniqueId() + " " + event.getMitreTechnique().getTechniqueName()),
                "exfiltration", "collection", "t1567", "t1119", "t1005", "t1560", "t1110", "t1078");
        return exfilKeywords || (highSeverity && mitreExfil);
    }

    private Map<String, Object> toRiskItem(SecurityEvent event) {
        int severity = severityComponent(event.getSeverity());
        int asset = assetComponent(event.getAsset());
        int data = dataComponent(event);
        int mitre = mitreComponent(event);
        int frequency = frequencyComponent(event);
        int score = Math.min(100, severity + asset + data + mitre + frequency);
        if (event.getRiskScore() != null && event.getRiskScore() > 0) {
            score = Math.max(score, Math.min(100, event.getRiskScore()));
        }

        String dataLabel = dataLabel(event);
        String mitreId = mitreId(event);
        String tactic = tacticLabel(event, mitreId);
        String eventLabel = eventLabel(event);
        String action = actionFor(event, mitreId);
        String explanation = explanationFor(event, score, dataLabel, mitreId);
        String level = level(score);

        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", "IPFE-2026-" + String.format("%04d", event.getId() != null ? event.getId() : 0));
        item.put("eventId", event.getId());
        item.put("event", eventLabel);
        item.put("user", safe(event.getUsername(), "usuario no especificado"));
        item.put("asset", assetLabel(event.getAsset()));
        item.put("data", dataLabel);
        item.put("mitre", mitreId);
        item.put("tactic", tactic);
        item.put("severity", event.getSeverity() != null ? event.getSeverity().name() : "MEDIUM");
        item.put("score", score);
        item.put("level", level);
        item.put("frequency", frequency + " puntos por repetición reciente");
        item.put("channel", channelLabel(event));
        item.put("action", action);
        item.put("explanation", explanation);
        item.put("createdAt", event.getTimestamp() != null ? event.getTimestamp().toString() : LocalDateTime.now().toString());
        item.put("components", List.of(
                component("Severidad", severity, event.getSeverity() != null ? event.getSeverity().name() : "MEDIUM"),
                component("Activo", asset, event.getAsset() != null ? safe(event.getAsset().getName(), "Activo asociado") : "Sin activo crítico"),
                component("Dato sensible", data, dataLabel),
                component("MITRE", mitre, mitreId + " " + tactic),
                component("Frecuencia", frequency, "Repetición reciente")
        ));
        return item;
    }

    private Map<String, Object> component(String name, int value, String detail) {
        Map<String, Object> component = new LinkedHashMap<>();
        component.put("name", name);
        component.put("value", value);
        component.put("detail", detail);
        return component;
    }

    private int severityComponent(Severity severity) {
        if (severity == null) return 12;
        return switch (severity) {
            case CRITICAL -> 20;
            case HIGH -> 18;
            case MEDIUM -> 12;
            case LOW -> 5;
        };
    }

    private int assetComponent(Asset asset) {
        if (asset == null || asset.getCriticality() == null) return 8;
        AssetCriticality criticality = asset.getCriticality();
        return switch (criticality) {
            case CRITICAL -> 20;
            case HIGH -> 18;
            case MEDIUM -> 12;
            case LOW -> 6;
        };
    }

    private int dataComponent(SecurityEvent event) {
        String text = normalized(event.getDescription() + " " + event.getRawPayload() + " " + event.getEventType());
        if (containsAny(text, "estudiantes", "alumnos", "dni", "apoderados", "base de datos")) return 25;
        if (containsAny(text, "credenciales", "contrasena", "password", "cuenta administrativa")) return 23;
        if (containsAny(text, "notas", "calificaciones", "academicos", "academicas")) return 22;
        if (containsAny(text, "documentos", "archivo", "archivos", "carpeta")) return 18;
        return 12;
    }

    private int mitreComponent(SecurityEvent event) {
        String mitre = normalized(mitreId(event) + " " + tacticLabel(event, "") + " " + (event.getMitreTechnique() != null ? event.getMitreTechnique().getTechniqueName() : ""));
        String text = normalized(event.getDescription() + " " + event.getEventType());
        if (containsAny(mitre + " " + text, "t1567", "exfiltration", "exfiltracion", "filtracion", "transferencia", "servicio externo")) return 25;
        if (containsAny(mitre + " " + text, "t1119", "collection", "recoleccion", "lectura masiva", "descarga masiva")) return 20;
        if (containsAny(mitre + " " + text, "t1005", "local system", "base de datos")) return 18;
        if (containsAny(mitre + " " + text, "t1110", "brute force", "fuerza bruta", "intentos fallidos")) return 15;
        if (containsAny(mitre + " " + text, "t1078", "valid accounts", "cuenta valida")) return 14;
        return 10;
    }

    private int frequencyComponent(SecurityEvent event) {
        if (event.getUsername() == null || event.getEventType() == null) return 4;
        long repeats = eventRepository.countByUsernameAndEventTypeAndTimestampAfter(event.getUsername(), event.getEventType(), LocalDateTime.now().minusHours(24));
        return Math.min(10, Math.max(4, (int) repeats * 2));
    }

    private String dataLabel(SecurityEvent event) {
        String text = normalized(event.getDescription() + " " + event.getRawPayload() + " " + event.getEventType());
        if (containsAny(text, "estudiantes", "alumnos", "dni", "apoderados", "base de datos")) return "Datos de estudiantes";
        if (containsAny(text, "credenciales", "contrasena", "password", "cuenta administrativa")) return "Credenciales";
        if (containsAny(text, "notas", "calificaciones", "academicos", "academicas")) return "Notas académicas";
        if (containsAny(text, "documentos", "archivo", "archivos", "carpeta")) return "Documentos internos";
        return "Información institucional";
    }

    private String mitreId(SecurityEvent event) {
        if (event.getMitreTechnique() != null && event.getMitreTechnique().getTechniqueId() != null) {
            return event.getMitreTechnique().getTechniqueId();
        }
        String text = normalized(event.getDescription() + " " + event.getEventType());
        if (containsAny(text, "transferencia", "exfiltracion", "filtracion", "servicio externo", "salida")) return "T1567";
        if (containsAny(text, "lectura masiva", "recoleccion", "descarga masiva", "compresion")) return "T1119";
        if (containsAny(text, "base de datos", "datos locales")) return "T1005";
        if (containsAny(text, "intentos fallidos", "fuerza bruta", "login")) return "T1110";
        if (containsAny(text, "cuenta valida", "credenciales")) return "T1078";
        return "T1567";
    }

    private String tacticLabel(SecurityEvent event, String mitreId) {
        MitreTechnique technique = event.getMitreTechnique();
        if (technique != null && technique.getTechniqueName() != null) return technique.getTechniqueName();
        return switch (mitreId) {
            case "T1119" -> "Automated Collection";
            case "T1110" -> "Brute Force";
            case "T1078" -> "Valid Accounts";
            case "T1005" -> "Data from Local System";
            case "T1560" -> "Archive Collected Data";
            default -> "Exfiltration Over Web Service";
        };
    }

    private String eventLabel(SecurityEvent event) {
        String text = normalized(event.getDescription() + " " + event.getEventType());
        if (containsAny(text, "transferencia", "servicio externo", "salida")) return "Transferencia inusual hacia servicio externo";
        if (containsAny(text, "lectura masiva", "recoleccion", "descarga masiva")) return "Lectura masiva y recolección de archivos";
        if (containsAny(text, "intentos fallidos", "fuerza bruta")) return "Múltiples intentos fallidos de autenticación";
        if (containsAny(text, "base de datos", "consulta masiva")) return "Consulta masiva a base de datos escolar";
        return safe(event.getDescription(), event.getEventType());
    }

    private String actionFor(SecurityEvent event, String mitreId) {
        if ("T1567".equals(mitreId)) return "Bloquear destino externo, revisar permisos y generar incidente preventivo.";
        if ("T1119".equals(mitreId)) return "Limitar permisos de lectura, activar auditoría de archivos y revisar comportamiento anómalo.";
        if ("T1110".equals(mitreId)) return "Aplicar MFA, bloquear IP temporalmente y forzar cambio de contraseña.";
        if ("T1078".equals(mitreId)) return "Validar sesión con el usuario, revisar permisos y registrar evidencia.";
        return "Revisar el evento, validar el activo afectado y documentar la acción preventiva.";
    }

    private String explanationFor(SecurityEvent event, int score, String dataLabel, String mitreId) {
        return "El evento obtiene IPFE " + score + "/100 porque involucra " + dataLabel.toLowerCase(Locale.ROOT) +
                ", severidad " + (event.getSeverity() != null ? event.getSeverity().name() : "MEDIUM") +
                " y comportamiento asociado a " + mitreId + ". Debe priorizarse antes de que la información salga del entorno escolar.";
    }

    private String assetLabel(Asset asset) {
        if (asset == null) return "Sin activo asociado";
        return safe(asset.getCode(), "ACTIVO") + " - " + safe(asset.getName(), "Activo");
    }

    private String channelLabel(SecurityEvent event) {
        String text = normalized(event.getDescription() + " " + event.getRawPayload() + " " + event.getSource());
        if (containsAny(text, "servicio externo", "https", "web", "repositorio", "nube")) return "HTTPS externo no autorizado";
        if (containsAny(text, "vpn")) return "VPN fuera de horario";
        if (containsAny(text, "archivo", "carpeta")) return "Carpeta compartida interna";
        return safe(event.getSource(), "Canal no especificado");
    }

    private String level(int score) {
        if (score >= 91) return "Crítico";
        if (score >= 70) return "Alto";
        if (score >= 40) return "Medio";
        return "Bajo";
    }

    private boolean containsAny(String text, String... values) {
        for (String value : values) {
            if (text.contains(value)) return true;
        }
        return false;
    }

    private String normalized(String raw) {
        String value = raw == null ? "" : raw.toLowerCase(Locale.ROOT);
        value = Normalizer.normalize(value, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return value;
    }

    private String safe(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private List<Map<String, Object>> demoItems() {
        List<Map<String, Object>> items = new ArrayList<>();
        items.add(demoItem("IPFE-2026-0001", "Transferencia inusual hacia servicio externo", "secretaria@colegio.edu.pe", "SRV-ACA-01 - Servidor académico", "Datos de estudiantes", "T1567", "Exfiltration Over Web Service", "CRITICAL", 91, "Crítico"));
        items.add(demoItem("IPFE-2026-0002", "Lectura masiva y compresión de archivos", "usuario.log", "FW-EDGE-01 - Firewall perimetral", "Notas académicas", "T1119", "Automated Collection", "HIGH", 86, "Alto"));
        return items;
    }

    private Map<String, Object> demoItem(String id, String event, String user, String asset, String data, String mitre, String tactic, String severity, int score, String level) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", id);
        item.put("event", event);
        item.put("user", user);
        item.put("asset", asset);
        item.put("data", data);
        item.put("mitre", mitre);
        item.put("tactic", tactic);
        item.put("severity", severity);
        item.put("score", score);
        item.put("level", level);
        item.put("frequency", "Demo");
        item.put("channel", "HTTPS externo no autorizado");
        item.put("action", "Bloquear destino externo, revisar permisos y generar incidente preventivo.");
        item.put("explanation", "Caso de demostración del IPFE para eventos de posible filtración escolar.");
        item.put("components", List.of(
                component("Severidad", 20, severity),
                component("Activo", 20, asset),
                component("Dato sensible", 25, data),
                component("MITRE", 25, mitre + " " + tactic),
                component("Frecuencia", 10, "Demo")
        ));
        return item;
    }
}
