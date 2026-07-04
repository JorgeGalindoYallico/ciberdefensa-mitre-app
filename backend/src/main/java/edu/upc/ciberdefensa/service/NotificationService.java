package edu.upc.ciberdefensa.service;

import edu.upc.ciberdefensa.domain.enums.NotificationChannel;
import edu.upc.ciberdefensa.domain.enums.NotificationStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.Alert;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import edu.upc.ciberdefensa.domain.model.SecurityNotification;
import edu.upc.ciberdefensa.repository.SecurityNotificationRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;

@Service
public class NotificationService {
    private final SecurityNotificationRepository notificationRepository;
    private final JavaMailSender mailSender;

    @Value("${app.notifications.internal-enabled:true}")
    private boolean internalEnabled;

    @Value("${app.notifications.email-enabled:false}")
    private boolean emailEnabled;

    @Value("${app.notifications.whatsapp-enabled:false}")
    private boolean whatsappEnabled;

    @Value("${app.notifications.sms-enabled:false}")
    private boolean smsEnabled;

    @Value("${app.notifications.default-email-recipient:admin@colegio.edu.pe}")
    private String defaultEmailRecipient;

    @Value("${app.notifications.default-whatsapp-recipient:whatsapp:+51999999999}")
    private String defaultWhatsappRecipient;

    @Value("${app.notifications.default-sms-recipient:+51999999999}")
    private String defaultSmsRecipient;

    @Value("${app.notifications.email-from:no-reply@colegio.edu.pe}")
    private String emailFrom;

    @Value("${app.notifications.whatsapp.account-sid:}")
    private String twilioAccountSid;

    @Value("${app.notifications.whatsapp.auth-token:}")
    private String twilioAuthToken;

    @Value("${app.notifications.whatsapp.from-number:whatsapp:+14155238886}")
    private String twilioWhatsappFromNumber;

    @Value("${app.notifications.sms.from-number:+15017122661}")
    private String twilioSmsFromNumber;

    private final HttpClient httpClient = HttpClient.newHttpClient();

    public NotificationService(SecurityNotificationRepository notificationRepository, JavaMailSender mailSender) {
        this.notificationRepository = notificationRepository;
        this.mailSender = mailSender;
    }

    public List<SecurityNotification> listLatest() {
        return notificationRepository.findTop50ByOrderByCreatedAtDesc();
    }

    public Map<String, Object> summary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("total", notificationRepository.count());
        summary.put("pending", notificationRepository.countByStatus(NotificationStatus.PENDING));
        summary.put("sent", notificationRepository.countByStatus(NotificationStatus.SENT));
        summary.put("read", notificationRepository.countByStatus(NotificationStatus.READ));
        summary.put("critical", notificationRepository.countBySeverity(Severity.CRITICAL));
        summary.put("byStatus", notificationRepository.countGroupedByStatus());
        summary.put("byChannel", notificationRepository.countGroupedByChannel());
        return summary;
    }

    @Transactional
    public SecurityNotification createPreventiveAlert(Alert alert) {
        List<SecurityNotification> created = new ArrayList<>();
        if (internalEnabled) {
            created.add(createAndDispatch(alert, NotificationChannel.INTERNAL, "Panel interno", "interno@plataforma.local"));
        }
        if (emailEnabled) {
            created.add(createAndDispatch(alert, NotificationChannel.EMAIL, "Administrador TI", defaultEmailRecipient));
        }
        if (whatsappEnabled) {
            created.add(createAndDispatch(alert, NotificationChannel.WHATSAPP, "Administrador TI", defaultWhatsappRecipient));
        }
        if (smsEnabled) {
            created.add(createAndDispatch(alert, NotificationChannel.SMS, "Administrador TI", defaultSmsRecipient));
        }
        if (created.isEmpty()) {
            created.add(createAndDispatch(alert, NotificationChannel.INTERNAL, "Panel interno", "interno@plataforma.local"));
        }
        return created.get(0);
    }


    @Transactional
    public SecurityNotification createPreventiveAlert(Alert alert, NotificationChannel channel, String recipient) {
        return createPreventiveAlert(alert, channel, recipient, null);
    }

    @Transactional
    public SecurityNotification createPreventiveAlert(Alert alert, NotificationChannel channel, String recipient, String recipientName) {
        if (channel == null || recipient == null || recipient.isBlank()) {
            return createPreventiveAlert(alert);
        }
        return createAndDispatch(alert, channel, displayRecipientName(recipientName, channel, recipient), recipient);
    }

    @Transactional
    public SecurityNotification recordIncomingWhatsapp(String from, String body) {
        String normalizedFrom = normalizeWhatsapp(from);
        SecurityNotification lastConversationMessage = notificationRepository
                .findFirstByRecipientOrderByCreatedAtDesc(normalizedFrom)
                .orElse(null);

        SecurityNotification notification = new SecurityNotification();
        notification.setRecipient(normalizedFrom);
        notification.setRecipientName(lastConversationMessage != null && !blank(lastConversationMessage.getRecipientName())
                ? lastConversationMessage.getRecipientName()
                : displayRecipientName(null, NotificationChannel.WHATSAPP, normalizedFrom));
        notification.setChannel(NotificationChannel.WHATSAPP);
        notification.setSeverity(lastConversationMessage != null ? lastConversationMessage.getSeverity() : Severity.LOW);
        notification.setStatus(NotificationStatus.READ);
        notification.setDirection("INBOUND");
        notification.setAlert(lastConversationMessage != null ? lastConversationMessage.getAlert() : null);
        notification.setEvent(lastConversationMessage != null ? lastConversationMessage.getEvent() : null);
        notification.setSubject("Respuesta recibida por WhatsApp");
        notification.setMessage(body == null || body.isBlank() ? "Mensaje recibido sin contenido." : body.trim());
        notification.setSentAt(LocalDateTime.now());
        return notificationRepository.save(notification);
    }


    @Transactional
    public SecurityNotification recordAutomaticRecommendation(Alert alert) {
        SecurityEvent event = alert != null ? alert.getEvent() : null;
        SecurityNotification notification = new SecurityNotification();
        notification.setRecipientName("Asistente de Recomendaciones TI");
        notification.setRecipient("asistente.recomendaciones@plataforma.local");
        notification.setChannel(NotificationChannel.INTERNAL);
        notification.setSeverity(alert != null && alert.getSeverity() != null ? alert.getSeverity() : Severity.HIGH);
        notification.setStatus(NotificationStatus.READ);
        notification.setDirection("INBOUND");
        notification.setAlert(alert);
        notification.setEvent(event);
        notification.setSubject("Recomendación automática del sistema");
        notification.setMessage(buildAutomaticRecommendation(alert));
        notification.setSentAt(LocalDateTime.now());
        return notificationRepository.save(notification);
    }

    @Transactional
    public SecurityNotification updateStatus(Long id, NotificationStatus status) {
        SecurityNotification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notificación no encontrada"));
        notification.setStatus(status);
        if (status == NotificationStatus.SENT && notification.getSentAt() == null) {
            notification.setSentAt(LocalDateTime.now());
        }
        return notificationRepository.save(notification);
    }

    @Transactional
    public SecurityNotification sendManual(String recipient, NotificationChannel channel, Severity severity, String subject, String message) {
        return sendManual(recipient, channel, severity, subject, message, null);
    }

    @Transactional
    public SecurityNotification sendManual(String recipient, NotificationChannel channel, Severity severity, String subject, String message, String recipientName) {
        SecurityNotification notification = new SecurityNotification();
        notification.setRecipientName(displayRecipientName(recipientName, channel, recipient));
        notification.setChannel(channel);
        notification.setRecipient(normalizeRecipient(channel, recipient));
        notification.setDirection("OUTBOUND");
        notification.setSeverity(severity);
        notification.setSubject(subject);
        notification.setMessage(message);
        return dispatch(notification);
    }

    private SecurityNotification createAndDispatch(Alert alert, NotificationChannel channel, String recipientName, String recipient) {
        SecurityEvent event = alert.getEvent();
        SecurityNotification notification = new SecurityNotification();
        notification.setRecipientName(recipientName);
        notification.setChannel(channel);
        notification.setRecipient(normalizeRecipient(channel, recipient));
        notification.setDirection("OUTBOUND");
        notification.setSeverity(alert.getSeverity());
        notification.setAlert(alert);
        notification.setEvent(event);
        notification.setSubject(buildSubject(alert));
        notification.setMessage(buildMessage(alert));
        return dispatch(notification);
    }

    private SecurityNotification dispatch(SecurityNotification notification) {
        try {
            switch (notification.getChannel()) {
                case EMAIL -> sendEmail(notification);
                case WHATSAPP -> sendWhatsapp(notification);
                case SMS -> sendSms(notification);
                case INTERNAL, TELEGRAM -> { /* Registro interno del sistema */ }
            }
            notification.setStatus(NotificationStatus.SENT);
            notification.setSentAt(LocalDateTime.now());
        } catch (Exception ex) {
            notification.setStatus(NotificationStatus.FAILED);
            String msg = notification.getMessage();
            String error = "\n\n[Detalle de envío: " + ex.getMessage() + "]";
            if (msg == null) msg = "";
            notification.setMessage((msg + error).substring(0, Math.min((msg + error).length(), 1750)));
        }
        return notificationRepository.save(notification);
    }

    private void sendEmail(SecurityNotification notification) {
        if (!emailEnabled) {
            throw new IllegalStateException("El canal de correo no está habilitado. Configure NOTIFY_EMAIL_ENABLED=true.");
        }
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(emailFrom);
        mail.setTo(notification.getRecipient());
        mail.setSubject(notification.getSubject());
        mail.setText(notification.getMessage());
        mailSender.send(mail);
    }

    private void sendWhatsapp(SecurityNotification notification) throws Exception {
        if (!whatsappEnabled) {
            throw new IllegalStateException("El canal de WhatsApp no está habilitado. Configure NOTIFY_WHATSAPP_ENABLED=true.");
        }
        if (blank(twilioAccountSid) || blank(twilioAuthToken) || blank(twilioWhatsappFromNumber)) {
            throw new IllegalStateException("Faltan credenciales de Twilio para WhatsApp.");
        }
        sendTwilioMessage(normalizeWhatsapp(notification.getRecipient()), normalizeWhatsapp(twilioWhatsappFromNumber), notification);
    }

    private void sendSms(SecurityNotification notification) throws Exception {
        if (!smsEnabled) {
            throw new IllegalStateException("El canal SMS no está habilitado. Configure NOTIFY_SMS_ENABLED=true.");
        }
        if (blank(twilioAccountSid) || blank(twilioAuthToken) || blank(twilioSmsFromNumber)) {
            throw new IllegalStateException("Faltan credenciales de Twilio para SMS.");
        }
        sendTwilioMessage(normalizePhone(notification.getRecipient()), normalizePhone(twilioSmsFromNumber), notification);
    }

    private void sendTwilioMessage(String to, String from, SecurityNotification notification) throws Exception {
        String outboundBody = notification.getChannel() == NotificationChannel.SMS
                ? buildSmsBody(notification)
                : notification.getSubject() + "\n\n" + notification.getMessage();

        String body = "To=" + enc(to) +
                "&From=" + enc(from) +
                "&Body=" + enc(outboundBody);
        String auth = Base64.getEncoder().encodeToString((twilioAccountSid + ":" + twilioAuthToken).getBytes(StandardCharsets.UTF_8));
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("https://api.twilio.com/2010-04-01/Accounts/" + twilioAccountSid + "/Messages.json"))
                .header("Authorization", "Basic " + auth)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Twilio respondió " + response.statusCode() + ": " + response.body());
        }
    }



    private String buildAutomaticRecommendation(Alert alert) {
        SecurityEvent event = alert != null ? alert.getEvent() : null;
        String eventType = event != null && event.getEventType() != null ? event.getEventType().toUpperCase() : "EVENTO";
        String severity = alert != null && alert.getSeverity() != null ? alert.getSeverity().name() : "HIGH";
        String risk = alert != null && alert.getRiskScore() != null ? String.valueOf(alert.getRiskScore()) : "sin puntaje";
        String user = event != null && !blank(event.getUsername()) ? event.getUsername() : "usuario no especificado";
        String asset = alert != null && alert.getAsset() != null ? alert.getAsset().getCode() + " - " + alert.getAsset().getName() : "activo no especificado";
        String mitre = alert != null && alert.getMitreTechnique() != null
                ? alert.getMitreTechnique().getTechniqueId() + " - " + alert.getMitreTechnique().getTechniqueName()
                : "técnica MITRE no asociada";

        List<String> actions = new ArrayList<>();
        String normalizedText = String.join(" ", eventType,
                event != null ? nullToBlank(event.getDescription()) : "",
                event != null ? nullToBlank(event.getSource()) : "",
                mitre).toLowerCase(Locale.ROOT);

        if (eventType.contains("AUTH") || normalizedText.contains("brute") || normalizedText.contains("login") || normalizedText.contains("credencial") || normalizedText.contains("t1110")) {
            actions.add("Bloquear temporalmente la IP o sesión que generó los intentos fallidos.");
            actions.add("Forzar cambio de contraseña del usuario afectado y revisar accesos recientes.");
            actions.add("Activar o reforzar doble factor de autenticación para cuentas críticas.");
            actions.add("Verificar si después de los intentos fallidos hubo un inicio de sesión válido.");
        } else if (eventType.contains("NETWORK") || normalizedText.contains("exfil") || normalizedText.contains("servicio externo") || normalizedText.contains("transferencia") || normalizedText.contains("t1567")) {
            actions.add("Bloquear temporalmente el destino externo no autorizado desde el firewall perimetral.");
            actions.add("Revisar registros de salida de red y volumen de transferencia del activo afectado.");
            actions.add("Validar si el usuario relacionado tiene permisos excesivos o sesión comprometida.");
            actions.add("Notificar al Director mediante reporte ejecutivo si hay datos académicos comprometidos.");
        } else if (eventType.contains("FILE") || normalizedText.contains("lectura masiva") || normalizedText.contains("archivo") || normalizedText.contains("t1119")) {
            actions.add("Suspender temporalmente descargas masivas desde el activo afectado.");
            actions.add("Revisar permisos de carpetas con datos de estudiantes y reportes académicos.");
            actions.add("Auditar los archivos consultados, copiados o descargados por el usuario relacionado.");
            actions.add("Mantener monitoreo reforzado durante las próximas 24 horas.");
        } else if (eventType.contains("WEB") || normalizedText.contains("script") || normalizedText.contains("portal")) {
            actions.add("Revisar sesiones activas y solicitudes sospechosas del portal institucional.");
            actions.add("Validar formularios, rutas y parámetros usados durante el evento.");
            actions.add("Bloquear patrones web maliciosos en WAF o firewall si corresponde.");
            actions.add("Revisar si hubo acceso a información académica sensible.");
        } else {
            actions.add("Revisar el evento en el panel de seguridad y validar si afecta información sensible.");
            actions.add("Confirmar el estado del activo afectado y documentar la acción realizada.");
            actions.add("Escalar al responsable TI si el riesgo se mantiene alto o crítico.");
            actions.add("Mantener seguimiento hasta cerrar la alerta.");
        }

        StringBuilder sb = new StringBuilder();
        sb.append("Asistente de Recomendaciones TI\n\n");
        sb.append("El sistema generó esta recomendación automáticamente según el tipo de evento, severidad, puntaje de riesgo y técnica MITRE asociada.\n\n");
        sb.append("Resumen analizado:\n");
        sb.append("- Evento: ").append(eventType).append("\n");
        sb.append("- Severidad: ").append(severity).append("\n");
        sb.append("- Riesgo: ").append(risk).append("/100\n");
        sb.append("- Usuario relacionado: ").append(user).append("\n");
        sb.append("- Activo afectado: ").append(asset).append("\n");
        sb.append("- MITRE: ").append(mitre).append("\n\n");
        sb.append("Acciones recomendadas:\n");
        for (int i = 0; i < actions.size(); i++) {
            sb.append(i + 1).append(". ").append(actions.get(i)).append("\n");
        }
        sb.append("\nSeguimiento sugerido: confirmar la acción aplicada en Chat de Alertas y actualizar el estado de la alerta cuando el riesgo quede controlado.");
        String result = sb.toString();
        return result.length() <= 1750 ? result : result.substring(0, 1750);
    }

    private String buildSmsBody(SecurityNotification notification) {
        Alert alert = notification.getAlert();
        SecurityEvent event = notification.getEvent();

        String severity = notification.getSeverity() != null ? notification.getSeverity().name() : "ALTA";
        String risk = "";
        String username = "usuario";

        if (alert != null && alert.getRiskScore() != null) {
            risk = " Riesgo: " + alert.getRiskScore() + ".";
        }
        if (event != null && event.getRiskScore() != null && risk.isBlank()) {
            risk = " Riesgo: " + event.getRiskScore() + ".";
        }
        if (event != null && event.getUsername() != null && !event.getUsername().isBlank()) {
            username = event.getUsername().trim();
        }

        String sms = "ALERTA " + severity + ": posible exfiltracion. Usuario: " + username + "." + risk + " Revise el sistema.";
        return sms.length() <= 155 ? sms : sms.substring(0, 155);
    }

    private String displayRecipientName(String recipientName, NotificationChannel channel, String recipient) {
        if (recipientName != null && !recipientName.isBlank()) {
            return recipientName.trim();
        }
        String normalized = normalizeRecipient(channel, recipient);
        if (normalized != null && normalized.contains("51975957246")) {
            return "Jorge Matías Galindo Yallico";
        }
        if (normalized != null && normalized.contains("51998365520")) {
            return "Joao Adriano Bernabe Hidalgo";
        }
        if (channel == NotificationChannel.INTERNAL) return "Panel interno";
        if (channel == NotificationChannel.EMAIL) return "Responsable TI - Correo";
        if (channel == NotificationChannel.WHATSAPP) return "Responsable TI - WhatsApp";
        if (channel == NotificationChannel.SMS) return "Responsable TI - SMS";
        return normalized == null || normalized.isBlank() ? "Responsable TI" : normalized;
    }

    private String normalizeRecipient(NotificationChannel channel, String recipient) {
        if (channel == NotificationChannel.WHATSAPP) return normalizeWhatsapp(recipient);
        if (channel == NotificationChannel.SMS) return normalizePhone(recipient);
        return recipient;
    }

    private String normalizeWhatsapp(String raw) {
        String value = normalizePhone(raw == null ? "" : raw.replace("whatsapp:", ""));
        return value.isBlank() ? "" : "whatsapp:" + value;
    }

    private String normalizePhone(String raw) {
        if (raw == null) return "";
        String value = raw.trim().replace("whatsapp:", "").replace(" ", "").replace("-", "").replace("(", "").replace(")", "");
        if (value.startsWith("+")) return value;
        if (value.matches("9\\d{8}")) return "+51" + value;
        if (value.matches("51\\d{9}")) return "+" + value;
        return value;
    }

    private String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private String nullToBlank(String value) {
        return value == null ? "" : value;
    }

    private String buildSubject(Alert alert) {
        if (alert.getSeverity() == Severity.CRITICAL) {
            return "ALERTA CRÍTICA: posible filtración de datos";
        }
        return "ALERTA DE CIBERDEFENSA: riesgo preventivo detectado";
    }

    private String buildMessage(Alert alert) {
        SecurityEvent event = alert.getEvent();
        String date = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss"));
        String asset = alert.getAsset() != null ? alert.getAsset().getCode() + " - " + alert.getAsset().getName() : "Sin activo asociado";
        String mitre = alert.getMitreTechnique() != null ? alert.getMitreTechnique().getTechniqueId() + " - " + alert.getMitreTechnique().getTechniqueName() : "Sin técnica MITRE asociada";
        String source = event != null ? event.getSource() : "No especificado";
        String username = event != null ? event.getUsername() : "No especificado";
        String eventType = event != null ? event.getEventType() : alert.getTitle();
        return "Se detectó un posible riesgo de filtración de datos en el entorno del colegio.\n\n" +
                "Evento: " + eventType + "\n" +
                "Activo afectado: " + asset + "\n" +
                "Usuario relacionado: " + username + "\n" +
                "Origen: " + source + "\n" +
                "Severidad: " + alert.getSeverity() + "\n" +
                "Técnica MITRE: " + mitre + "\n\n" +
                "Recomendación: " + alert.getRecommendation() + "\n\n" +
                "Fecha y hora: " + date;
    }
}
