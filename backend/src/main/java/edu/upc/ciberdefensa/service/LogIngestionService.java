package edu.upc.ciberdefensa.service;

import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.Asset;
import edu.upc.ciberdefensa.domain.model.RawSecurityLog;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import edu.upc.ciberdefensa.repository.AssetRepository;
import edu.upc.ciberdefensa.repository.RawSecurityLogRepository;
import edu.upc.ciberdefensa.web.dto.LogIngestionRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class LogIngestionService {
    private final RawSecurityLogRepository rawLogRepository;
    private final AssetRepository assetRepository;
    private final DetectionEngineService detectionEngineService;
    private final TiChatbotService chatbotService;

    private static final Pattern IP_PATTERN = Pattern.compile("(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)");
    private static final Pattern USER_PATTERN = Pattern.compile("(?i)(?:user|usuario|account|email|cuenta)=?[: ]([a-zA-Z0-9._%+@-]+)");

    public LogIngestionService(RawSecurityLogRepository rawLogRepository,
                               AssetRepository assetRepository,
                               DetectionEngineService detectionEngineService,
                               TiChatbotService chatbotService) {
        this.rawLogRepository = rawLogRepository;
        this.assetRepository = assetRepository;
        this.detectionEngineService = detectionEngineService;
        this.chatbotService = chatbotService;
    }

    public List<RawSecurityLog> latestLogs() {
        return rawLogRepository.findTop80ByOrderByIngestedAtDesc();
    }

    @Transactional
    public Map<String, Object> ingest(LogIngestionRequest request) {
        String content = request.getLogContent() == null ? "" : request.getLogContent();
        String[] lines = content.split("\\R");
        List<RawSecurityLog> processed = new ArrayList<>();
        int critical = 0;
        int high = 0;
        int suspicious = 0;
        int ignored = 0;

        Optional<Asset> configuredAsset = request.getAssetCode() == null || request.getAssetCode().isBlank()
                ? Optional.empty()
                : assetRepository.findByCode(request.getAssetCode());

        for (String line : lines) {
            if (line == null || line.isBlank()) continue;
            Classification c = classify(line);

            // Requisito del proyecto: solo se almacenan en PostgreSQL los eventos que forman parte
            // de una posible cadena de exfiltración de datos: transferencia externa, recolección,
            // credenciales, proceso sospechoso o acceso no autorizado a datos sensibles.
            if (!c.exfiltrationRelated()) {
                ignored++;
                continue;
            }

            SecurityEvent event = new SecurityEvent();
            event.setTimestamp(LocalDateTime.now());
            event.setSource(firstNonBlank(extractIp(line), request.getSourceSystem(), "AGENTE_MONITOREO"));
            event.setUsername(extractUser(line));
            event.setEventType(c.eventType());
            event.setDescription(c.description());
            event.setSeverity(c.severity());
            event.setRawPayload(line);
            configuredAsset.ifPresent(event::setAsset);

            SecurityEvent analyzed = detectionEngineService.analyze(event);

            RawSecurityLog raw = new RawSecurityLog();
            raw.setSourceSystem(firstNonBlank(request.getSourceSystem(), "AGENTE_MONITOREO"));
            raw.setHostName(firstNonBlank(request.getHostName(), configuredAsset.map(Asset::getCode).orElse("NO_HOST")));
            raw.setRawLine(line);
            raw.setNormalizedMessage(c.description());
            raw.setEventType(analyzed.getEventType());
            raw.setUsername(analyzed.getUsername());
            raw.setIpAddress(extractIp(line));
            raw.setSeverity(analyzed.getSeverity());
            raw.setCreatedEvent(analyzed);
            RawSecurityLog savedRaw = rawLogRepository.save(raw);
            processed.add(savedRaw);

            if (analyzed.getSeverity() == Severity.CRITICAL) critical++;
            if (analyzed.getSeverity() == Severity.HIGH) high++;
            if (analyzed.getRiskScore() >= 60 || analyzed.getSeverity() == Severity.HIGH || analyzed.getSeverity() == Severity.CRITICAL) {
                suspicious++;
                chatbotService.recordLogClassification(analyzed, savedRaw);
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("processed", processed.size());
        result.put("ignored", ignored);
        result.put("suspicious", suspicious);
        result.put("critical", critical);
        result.put("high", high);
        result.put("logs", processed);
        result.put("message", "Agente de monitoreo procesó LOGS del sistema operativo, procesos y conexiones de red. Solo los eventos relacionados con posible exfiltración fueron almacenados en PostgreSQL; los eventos no relacionados fueron descartados. Las alertas HIGH o CRITICAL se notificaron al Administrador TI.");
        return result;
    }

    private Classification classify(String line) {
        String lower = line.toLowerCase(Locale.ROOT);
        if (containsAny(lower, "exfil", "transferencia inusual", "servicio externo", "subida masiva", "upload", "dropbox", "drive", "mega", "cloud no autorizado", "bytes_out", "data_out")) {
            return new Classification("NETWORK", Severity.CRITICAL, "Posible filtración de datos por transferencia hacia servicio externo no autorizado.", true);
        }
        if (containsAny(lower, "failed login", "intento fallido", "brute force", "credenciales incorrectas", "bloqueo de cuenta", "login failed", "auth_fail", "password spray")) {
            return new Classification("AUTH", Severity.HIGH, "Múltiples intentos fallidos de autenticación; posible fuerza bruta previa a exfiltración.", true);
        }
        if (containsAny(lower, "lectura masiva", "download", "descarga", "zip", "rar", "compres", "collection", "recolección", "archivo sensible", "base_datos_estudiantes")) {
            return new Classification("FILE", Severity.HIGH, "Actividad de recolección o descarga masiva de archivos sensibles antes de posible exfiltración.", true);
        }
        if (containsAny(lower, "malware", "powershell", "script", "cmd.exe", "suspicious process", "process", "proceso sospechoso", "rclone", "curl")) {
            return new Classification("PROCESS", Severity.HIGH, "Ejecución de proceso o script sospechoso que podría preparar salida no autorizada de datos.", true);
        }
        if (containsAny(lower, "denied", "blocked", "access denied", "permiso denegado", "unauthorized", "datos sensibles", "confidencial")) {
            return new Classification("ACCESS", Severity.MEDIUM, "Acceso no autorizado o denegado a información sensible vinculada a riesgo de filtración.", true);
        }
        return new Classification("INFO", Severity.LOW, "Registro informativo no relacionado con exfiltración; no se almacena como evento de seguridad.", false);
    }

    private boolean containsAny(String text, String... keywords) {
        for (String keyword : keywords) {
            if (text.contains(keyword)) return true;
        }
        return false;
    }

    private String extractIp(String line) {
        Matcher matcher = IP_PATTERN.matcher(line);
        return matcher.find() ? matcher.group() : null;
    }

    private String extractUser(String line) {
        Matcher matcher = USER_PATTERN.matcher(line);
        return matcher.find() ? matcher.group(1) : "usuario.log";
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) return value;
        }
        return "No especificado";
    }

    private record Classification(String eventType, Severity severity, String description, boolean exfiltrationRelated) {}
}
