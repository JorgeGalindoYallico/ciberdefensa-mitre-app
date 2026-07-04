package edu.upc.ciberdefensa.service;

import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.RawSecurityLog;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import edu.upc.ciberdefensa.domain.model.TiChatbotMessage;
import edu.upc.ciberdefensa.repository.RawSecurityLogRepository;
import edu.upc.ciberdefensa.repository.SecurityEventRepository;
import edu.upc.ciberdefensa.repository.TiChatbotMessageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class TiChatbotService {
    private final TiChatbotMessageRepository chatbotRepository;
    private final SecurityEventRepository eventRepository;
    private final RawSecurityLogRepository rawLogRepository;

    public TiChatbotService(TiChatbotMessageRepository chatbotRepository,
                            SecurityEventRepository eventRepository,
                            RawSecurityLogRepository rawLogRepository) {
        this.chatbotRepository = chatbotRepository;
        this.eventRepository = eventRepository;
        this.rawLogRepository = rawLogRepository;
    }

    public List<TiChatbotMessage> latestMessages() {
        return chatbotRepository.findTop80ByOrderByCreatedAtDesc();
    }

    @Transactional
    public TiChatbotMessage recordLogClassification(SecurityEvent event, RawSecurityLog rawLog) {
        TiChatbotMessage message = new TiChatbotMessage();
        message.setSender("BOT");
        message.setSeverity(event.getSeverity());
        message.setChannel("INTERNAL");
        message.setEvent(event);
        message.setRawLog(rawLog);
        message.setMessage(buildClassificationMessage(event, rawLog));
        return chatbotRepository.save(message);
    }

    @Transactional
    public TiChatbotMessage ask(String question) {
        TiChatbotMessage admin = new TiChatbotMessage();
        admin.setSender("ADMIN_TI");
        admin.setSeverity(Severity.LOW);
        admin.setChannel("CHATBOT");
        admin.setMessage(question == null || question.isBlank() ? "Consulta sin texto" : question);
        chatbotRepository.save(admin);

        TiChatbotMessage bot = new TiChatbotMessage();
        bot.setSender("BOT");
        bot.setSeverity(Severity.MEDIUM);
        bot.setChannel("CHATBOT");
        bot.setMessage(buildBotAnswer(question));
        return chatbotRepository.save(bot);
    }

    private String buildClassificationMessage(SecurityEvent event, RawSecurityLog rawLog) {
        String mitre = event.getMitreTechnique() != null
                ? event.getMitreTechnique().getTechniqueId() + " - " + event.getMitreTechnique().getTechniqueName()
                : "Pendiente de relación MITRE";
        String asset = event.getAsset() != null ? event.getAsset().getCode() + " - " + event.getAsset().getName() : "Sin activo asociado";
        String date = event.getTimestamp() != null ? event.getTimestamp().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss")) : "Sin fecha";
        return "Alerta preventiva generada desde LOG del colegio.\n\n" +
                "Fecha: " + date + "\n" +
                "Tipo: " + event.getEventType() + "\n" +
                "Severidad: " + event.getSeverity() + "\n" +
                "Riesgo: " + event.getRiskScore() + "%\n" +
                "Activo: " + asset + "\n" +
                "Usuario: " + safe(event.getUsername()) + "\n" +
                "Origen/IP: " + safe(event.getSource()) + "\n" +
                "MITRE ATT&CK: " + mitre + "\n\n" +
                "Acción sugerida: revisar el evento, bloquear origen si corresponde, validar permisos y documentar el incidente.\n\n" +
                "LOG original: " + safe(rawLog.getRawLine());
    }

    private String buildBotAnswer(String question) {
        String q = question == null ? "" : question.toLowerCase(Locale.ROOT);
        List<SecurityEvent> events = eventRepository.findTop10ByOrderByTimestampDesc();
        List<RawSecurityLog> logs = rawLogRepository.findTop80ByOrderByIngestedAtDesc();
        long critical = events.stream().filter(e -> e.getSeverity() == Severity.CRITICAL).count();
        long high = events.stream().filter(e -> e.getSeverity() == Severity.HIGH).count();
        if (q.contains("crit") || q.contains("alto") || q.contains("riesgo")) {
            return "Resumen preventivo: en los últimos eventos registrados se identificaron " + critical +
                    " críticos y " + high + " altos. Recomiendo revisar primero Alertas, luego Incidentes y finalmente Reportes para documentar la acción preventiva.";
        }
        if (q.contains("log") || q.contains("registro")) {
            return "Actualmente el módulo de LOGS conserva " + logs.size() +
                    " registros recientes. Cada línea se normaliza, se convierte en evento de seguridad, se clasifica por severidad y se almacena en PostgreSQL.";
        }
        if (q.contains("mitre") || q.contains("exfil")) {
            return "El sistema relaciona los eventos sospechosos con MITRE ATT&CK. Para filtración de datos se priorizan técnicas como T1567 Exfiltration Over Web Service, T1110 Brute Force y T1119 Automated Collection.";
        }
        return "Soy el chatbot del Administrador TI. Puedo ayudarte a interpretar LOGS, eventos críticos, alertas altas, técnicas MITRE y acciones preventivas contra filtración de datos.";
    }

    private String safe(String value) {
        return value == null || value.isBlank() ? "No especificado" : value;
    }
}
