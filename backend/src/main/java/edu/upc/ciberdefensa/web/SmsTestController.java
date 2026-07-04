package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.NotificationChannel;
import edu.upc.ciberdefensa.domain.enums.NotificationStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.SecurityNotification;
import edu.upc.ciberdefensa.service.NotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/test/sms")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://127.0.0.1:*", "http://192.168.*.*:*"})
public class SmsTestController {

    private final NotificationService notificationService;

    public SmsTestController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> enviarSmsPrueba(@Valid @RequestBody SmsTestRequest request) {
        String mensaje = request.mensaje() == null || request.mensaje().isBlank()
                ? "ALERTA DE PRUEBA: SMS enviado desde el sistema de ciberdefensa MITRE ATT&CK."
                : request.mensaje().trim();

        SecurityNotification notification = notificationService.sendManual(
                request.destinatario(),
                NotificationChannel.SMS,
                Severity.HIGH,
                "Prueba SMS - Sistema de Ciberdefensa",
                mensaje,
                request.nombreDestinatario()
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", notification.getId());
        response.put("canal", notification.getChannel());
        response.put("estado", notification.getStatus());
        response.put("destinatario", notification.getRecipient());
        response.put("nombreDestinatario", notification.getRecipientName());
        response.put("fecha", notification.getCreatedAt());
        response.put("mensaje", notification.getStatus() == NotificationStatus.SENT
                ? "SMS enviado correctamente."
                : "SMS registrado, pero falló el envío. Revisa credenciales Twilio, número SMS o número destino verificado.");
        response.put("detalle", notification.getMessage());

        return ResponseEntity.ok(response);
    }

    public record SmsTestRequest(
            @NotBlank(message = "El destinatario SMS es obligatorio. Usa formato +51XXXXXXXXX")
            String destinatario,
            String mensaje,
            String nombreDestinatario
    ) {}
}
