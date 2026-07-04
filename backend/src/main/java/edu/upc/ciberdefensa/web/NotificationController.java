package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.NotificationChannel;
import edu.upc.ciberdefensa.domain.enums.NotificationStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.SecurityNotification;
import edu.upc.ciberdefensa.service.NotificationService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<SecurityNotification> list() {
        return notificationService.listLatest();
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        return notificationService.summary();
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public SecurityNotification updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        NotificationStatus status = NotificationStatus.valueOf(body.getOrDefault("status", "READ").toUpperCase());
        return notificationService.updateStatus(id, status);
    }

    @PostMapping("/chat-message")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public SecurityNotification sendChatMessage(@RequestBody Map<String, String> body) {
        String recipient = body.getOrDefault("recipient", "whatsapp:+51998365520");
        NotificationChannel channel = NotificationChannel.valueOf(body.getOrDefault("channel", "WHATSAPP").toUpperCase());
        String recipientName = body.get("recipientName");
        String message = body.getOrDefault("message", "Mensaje de seguimiento del Administrador TI.");
        String subject = body.getOrDefault("subject", "Seguimiento de alerta preventiva");
        return notificationService.sendManual(recipient, channel, Severity.HIGH, subject, message, recipientName);
    }

    @PostMapping("/manual")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public SecurityNotification sendManual(@RequestBody Map<String, String> body) {
        String recipient = body.getOrDefault("recipient", "admin@colegio.edu.pe");
        NotificationChannel channel = NotificationChannel.valueOf(body.getOrDefault("channel", "EMAIL").toUpperCase());
        Severity severity = Severity.valueOf(body.getOrDefault("severity", "HIGH").toUpperCase());
        String subject = body.getOrDefault("subject", "ALERTA DE CIBERDEFENSA");
        String message = body.getOrDefault("message", "Se detectó un evento preventivo relacionado con posible filtración de datos.");
        String recipientName = body.get("recipientName");
        return notificationService.sendManual(recipient, channel, severity, subject, message, recipientName);
    }
}
