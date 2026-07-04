package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.NotificationChannel;
import edu.upc.ciberdefensa.domain.enums.NotificationStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.SecurityNotification;
import edu.upc.ciberdefensa.service.NotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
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
@RequestMapping("/api/test/email")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://127.0.0.1:*", "http://192.168.*.*:*"})
public class EmailTestController {

    private final NotificationService notificationService;

    public EmailTestController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> enviarCorreoPrueba(@Valid @RequestBody EmailTestRequest request) {
        String asunto = request.asunto() == null || request.asunto().isBlank()
                ? "Prueba correo - Sistema de Ciberdefensa"
                : request.asunto().trim();

        String mensaje = request.mensaje() == null || request.mensaje().isBlank()
                ? "ALERTA DE PRUEBA: correo enviado desde el sistema de ciberdefensa MITRE ATT&CK."
                : request.mensaje().trim();

        SecurityNotification notification = notificationService.sendManual(
                request.destinatario(),
                NotificationChannel.EMAIL,
                Severity.HIGH,
                asunto,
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
                ? "Correo enviado correctamente."
                : "Correo registrado, pero falló el envío. Revisa Gmail, contraseña de aplicación o SMTP.");
        response.put("detalle", notification.getMessage());

        return ResponseEntity.ok(response);
    }

    public record EmailTestRequest(
            @Email(message = "El destinatario debe ser un correo válido")
            @NotBlank(message = "El destinatario de correo es obligatorio")
            String destinatario,
            String asunto,
            String mensaje,
            String nombreDestinatario
    ) {}
}
